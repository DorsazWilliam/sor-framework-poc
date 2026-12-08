package kernel

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"slices"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
)

const defaultLimit, maxLimit = 200, 5000

// ViewRequest is the body of POST /api/v/{view}.
type ViewRequest struct {
	Params map[string]any `json:"params,omitempty"`
	Wrap
}

// decode validates body against s and decodes it into dst.
func decode(s interface{ validate(any) *Problem }, body []byte, dst any) *Problem {
	if len(bytes.TrimSpace(body)) == 0 {
		body = []byte("{}")
	}
	var v any
	if err := json.Unmarshal(body, &v); err != nil {
		return problem(422, "invalid", err.Error())
	}
	if p := s.validate(v); p != nil {
		return p
	}
	if err := json.Unmarshal(body, dst); err != nil {
		return problem(422, "invalid", err.Error())
	}
	return nil
}

func (v *View) validate(x any) *Problem    { return validate(v.in, x) }
func (c *Command) validate(x any) *Problem { return validate(c.in, x) }

// View runs a wrapped view and returns the JSON array produced by Postgres (one round trip), in its span (SPEC §26).
func (k *Kernel) View(ctx context.Context, p *Principal, name string, body []byte) (out []byte, err error) {
	ctx, end := k.span(ctx, "view", name, p)
	defer func() { end(err) }()
	return k.view(ctx, k.Pool, p, name, body)
}

type querier interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

func (k *Kernel) view(ctx context.Context, q querier, p *Principal, name string, body []byte) ([]byte, error) {
	v := k.views[name]
	if v == nil {
		return nil, problem(404, "not_found", "no view "+name)
	}
	if pr := p.can(v.Permission); pr != nil {
		return nil, pr
	}
	var req ViewRequest
	if pr := decode(v, body, &req); pr != nil {
		return nil, pr
	}
	params := map[string]Col{}
	for _, c := range v.Params {
		params[c.Name] = c
	}
	var args []any
	archived := -1 // the index of @archived in args
	for _, name := range v.params {
		switch {
		case name == "reach":
			args = append(args, ints(p.reach(v.Anchor, "")))
		case v.history && name == "archived":
			archived = len(args)
			args = append(args, "[]")
		case v.source != nil && name == "source":
			rows, err := k.fetch(ctx, v.source, req.Params, params)
			if err != nil {
				return nil, err
			}
			args = append(args, rows)
		default:
			args = append(args, pgValue(req.Params[name], params[name].Type))
		}
	}
	sql, args, pr := v.wrap(req.Wrap, args, k.tables)
	if pr != nil {
		return nil, pr
	}
	sql = "select coalesce(json_agg(t), '[]') from (" + sql + ") t"
	// an unnamed statement: planned with its values at every execution
	args = append([]any{pgx.QueryExecModeExec}, args...)
	if !v.history {
		var out []byte
		return out, q.QueryRow(ctx, sql, args...).Scan(&out)
	}
	t := k.tables[fmt.Sprint(req.Params["root_table"])]
	if t == nil || t.root != t {
		return nil, problem(404, "not_found", "no root table")
	}
	if pr := p.can(t.Read); pr != nil {
		return nil, pr
	}
	rootID, err := strconv.ParseInt(fmt.Sprint(pgValue(req.Params["root_id"], "int8")), 10, 64)
	if err != nil {
		return nil, problem(422, "invalid", "root_id")
	}
	query, n := sql, len(args)
	args = append(args, rootID, t.Name)
	guard := fmt.Sprintf("select exists(select 1 from %s r where r.id = $%d::bigint and %s)", ident(t.Name), n, t.reachFilter(n+2))
	if t.Anchor != nil {
		args = append(args, ints(p.reach(t.Anchor, "")))
	}
	// the archive files whose range of roots holds the root, newest first
	files := fmt.Sprintf(`select coalesce(json_agg(json_build_object('hash', f.hash, 'size', f.size, 'period', a.period::text)
  order by a.period desc, a.part), '[]')
from archive a join file f on f.id = a.file_id
where a.tbl = %s and row($%d::text, $%d::bigint)::root_ref between a.first_root and a.last_root`, literal(eventTable), n+1, n)
	var ok bool
	var out, list []byte
	if err := q.QueryRow(ctx, "select ("+guard+"), ("+sql+"), ("+files+")", args...).Scan(&ok, &out, &list); err != nil {
		return nil, err
	}
	if !ok {
		return nil, problem(404, "not_found", "")
	}
	var archive []archiveFile
	if err := json.Unmarshal(list, &archive); err != nil || len(archive) == 0 {
		return out, err
	}
	// past the partitions: the archive, newest first; for the contract's page (newest first, no filter or group) only
	// as far as the page reaches
	need := -1
	if len(req.Filter)+len(req.Group)+len(req.Agg) == 0 && (len(req.Sort) == 0 || len(req.Sort) == 1 && req.Sort[0] == Sort{"at", "desc"}) {
		limit := req.Limit
		if limit <= 0 {
			limit = defaultLimit
		}
		var page []json.RawMessage
		if err := json.Unmarshal(out, &page); err != nil || len(page) == min(limit, maxLimit) {
			return out, err
		}
		need = max(req.Offset, 0) + min(limit, maxLimit)
	}
	rows, err := k.archivedRows(ctx, archive, t.Name, rootID, need)
	if err != nil || len(rows) == 0 {
		return out, err
	}
	b, err := json.Marshal(rows)
	if err != nil {
		return nil, err
	}
	args[archived+1] = string(b)
	return out, q.QueryRow(ctx, query, args[:n]...).Scan(&out)
}

// wrap builds filter, sort, group, aggregate and page around the view query; values become params.
// Sorting on a column with a ref sorts on the label of the referenced row, of one of tables.
func (v *View) wrap(w Wrap, args []any, tables map[string]*Table) (string, []any, *Problem) {
	cols := map[string]Col{}
	for _, c := range v.Columns {
		cols[c.Name] = c
	}
	arg := func(x any) string {
		args = append(args, x)
		return fmt.Sprintf("$%d", len(args))
	}
	var where []string
	ops := map[string]string{"eq": "=", "ne": "<>", "lt": "<", "le": "<=", "gt": ">", "ge": ">="}
	for _, f := range w.Filter {
		if f.Action != "" {
			conds, ok := v.actions[f.Action]
			if !ok {
				return "", nil, problem(422, "invalid", "no action "+f.Action+" of the roots of the view")
			}
			for _, c := range conds {
				where = append(where, "v."+ident(c))
			}
			continue
		}
		c, ok := cols[f.Col]
		if !ok {
			return "", nil, problem(422, "invalid", "unknown column "+f.Col)
		}
		col := "v." + ident(f.Col)
		switch f.Op {
		case "null":
			where = append(where, col+" is null")
		case "notnull":
			where = append(where, col+" is not null")
		case "in":
			if _, ok := f.Value.([]any); !ok {
				return "", nil, problem(422, "invalid", "in needs an array value")
			}
			where = append(where, col+" = any("+arg(pgValue(f.Value, "_"+c.Type))+")")
		case "contains":
			s := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(fmt.Sprint(f.Value))
			where = append(where, col+"::text ilike '%' || "+arg(s)+" || '%'")
		default:
			if f.Value == nil {
				return "", nil, problem(422, "invalid", f.Op+" needs a value")
			}
			where = append(where, col+" "+ops[f.Op]+" "+arg(pgValue(f.Value, c.Type)))
		}
	}
	whereSQL := ""
	if len(where) > 0 {
		whereSQL = " where " + strings.Join(where, " and ")
	}
	grouped := len(w.Group)+len(w.Agg) > 0
	out := slices.Collect(func(yield func(string) bool) {
		for _, c := range v.Columns {
			yield(c.Name)
		}
	})
	sel := "v.*"
	var keys []string // the group expressions
	if grouped {
		var list []string
		out = nil
		for _, g := range w.Group {
			c, ok := cols[g.Col]
			if !ok {
				return "", nil, problem(422, "invalid", "unknown column "+g.Col)
			}
			expr := "v." + ident(g.Col)
			if g.By != "" {
				if !slices.Contains(periods, g.By) || c.Type != "date" && c.Type != "timestamptz" {
					return "", nil, problem(422, "invalid", "cannot group "+g.Col+" by "+g.By)
				}
				// ISO weeks: date_trunc starts them on Monday
				expr = fmt.Sprintf("date_trunc('%s', %s::timestamp)::date", g.By, expr)
			}
			keys, list, out = append(keys, expr), append(list, expr+" as "+ident(g.Name())), append(out, g.Name())
		}
		for _, a := range w.Agg {
			if a.Fn == "count" {
				list, out = append(list, `count(*) as "count"`), append(out, "count")
				continue
			}
			if _, ok := cols[a.Col]; !ok {
				return "", nil, problem(422, "invalid", "unknown column "+a.Col)
			}
			n := a.Fn + "_" + a.Col
			list, out = append(list, fmt.Sprintf("%s(v.%s) as %s", a.Fn, ident(a.Col), ident(n))), append(out, n)
		}
		sel = strings.Join(list, ", ")
	}
	var order, labels []string
	joins := ""
	for _, s := range w.Sort {
		if !slices.Contains(out, s.Col) {
			return "", nil, problem(422, "invalid", "cannot sort on "+s.Col)
		}
		dir := "asc"
		if s.Dir == "desc" {
			dir = "desc"
		}
		expr := "v." + ident(s.Col)
		if grouped {
			expr = ident(s.Col)
		}
		if t := tables[cols[s.Col].Ref]; t != nil && t.Label != "" && (!grouped || slices.Contains(keys, "v."+ident(s.Col))) {
			a := fmt.Sprintf("l%d", len(labels))
			joins += fmt.Sprintf(" left join %s %s on %s.id = v.%s", ident(t.Name), a, a, ident(s.Col))
			expr = a + "." + ident(t.Label)
			labels = append(labels, expr)
		}
		order = append(order, expr+" "+dir)
	}
	_, hasID := cols["id"]
	byID := !grouped && hasID
	if byID && !slices.ContainsFunc(w.Sort, func(s Sort) bool { return s.Col == "id" }) {
		order = append(order, `v."id" asc`)
	}
	orderSQL := ""
	if len(order) > 0 {
		orderSQL = " order by " + strings.Join(order, ", ")
	}
	limit := w.Limit
	if limit <= 0 {
		limit = defaultLimit
	}
	page := " limit " + arg(strconv.Itoa(min(limit, maxLimit))) + " offset " + arg(strconv.Itoa(max(w.Offset, 0)))
	q := "(" + v.sql + ") v"
	switch {
	case grouped:
		groupSQL := ""
		if len(keys) > 0 {
			groupSQL = " group by " + strings.Join(append(keys, labels...), ", ")
		}
		return "select " + sel + " from " + q + joins + whereSQL + groupSQL + orderSQL + page, args, nil
	case byID:
		return "with k as materialized (select v.id from " + q + joins + whereSQL + orderSQL + page + ") select v.* from " + q + joins +
			` where v."id" = any(array(select id from k))` + orderSQL, args, nil
	default:
		return "select v.* from " + q + joins + whereSQL + orderSQL + page, args, nil
	}
}

// pgValue renders a JSON value as the text form Postgres parses for type typ; nil stays NULL.
func pgValue(v any, typ string) any {
	if v == nil {
		return nil
	}
	if typ == "json" || typ == "jsonb" {
		b, _ := json.Marshal(v)
		return string(b)
	}
	switch v := v.(type) {
	case string:
		return v
	case bool:
		return strconv.FormatBool(v)
	case float64:
		return strconv.FormatFloat(v, 'f', -1, 64)
	case []any:
		return arrayLiteral(v)
	default:
		b, _ := json.Marshal(v)
		return string(b)
	}
}

func arrayLiteral(xs []any) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		switch x := x.(type) {
		case nil:
			parts[i] = "NULL"
		case []any:
			parts[i] = arrayLiteral(x)
		default:
			parts[i] = pgArray([]any{pgValue(x, "")})[1:]
			parts[i] = parts[i][:len(parts[i])-1]
		}
	}
	return "{" + strings.Join(parts, ",") + "}"
}
