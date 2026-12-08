package kernel

import (
	"cmp"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// principalQuery is the access contract of the module owning principals (SPEC §8); it is not a view.
const principalQuery = "Principal"

type pgType struct {
	name   string
	kind   byte
	elem   uint32
	labels []string
}

type catCol struct {
	name               string
	typ                uint32
	notNull, generated bool
	hasDefault         bool
	desc, def          string
}

type relation struct {
	kind byte
	desc string
	cols []catCol
}

type booter struct {
	*Kernel
	conn     *pgxpool.Conn
	rels     map[string]*relation
	attrs    map[[2]uint32]catCol // (rel oid, attnum)
	problems []string
}

func (b *booter) fail(format string, args ...any) {
	b.problems = append(b.problems, fmt.Sprintf(format, args...))
}

// Boot binds the static registry to the database: catalog, prepared queries, derived views and commands.
// The error lists every violation found.
func Boot(ctx context.Context, pool *pgxpool.Pool, s *Static) (*Kernel, error) {
	k := &Kernel{Static: s, Pool: pool, tables: map[string]*Table{}, views: map[string]*View{}, commands: map[string]*Command{},
		types: map[uint32]pgType{}, refs: map[string]string{},
		Meta: Meta{Tables: []*Table{}, Views: []*View{}, Commands: []*Command{}, Enums: map[string][]string{}}}
	conn, err := pool.Acquire(ctx)
	if err != nil {
		return nil, err
	}
	defer conn.Release()
	b := &booter{Kernel: k, conn: conn, rels: map[string]*relation{}, attrs: map[[2]uint32]catCol{}}
	if err := b.catalog(ctx); err != nil {
		return nil, err
	}
	b.bootTables()
	b.bootSources(ctx)
	b.bootViews(ctx)
	b.bootCommands(ctx)
	b.bootJobs(ctx)
	b.meta()
	if len(b.problems) > 0 {
		return k, errors.New(strings.Join(b.problems, "\n"))
	}
	return k, nil
}

func (b *booter) catalog(ctx context.Context) error {
	rows, err := b.conn.Query(ctx, `
select t.oid, t.typname, t.typtype, t.typelem, t.typnamespace = 'public'::regnamespace,
       coalesce((select array_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid), '{}')
from pg_type t`)
	if err != nil {
		return err
	}
	for rows.Next() {
		var oid, elem uint32
		var name, kind string
		var public bool
		var labels []string
		if err := rows.Scan(&oid, &name, &kind, &elem, &public, &labels); err != nil {
			return err
		}
		b.types[oid] = pgType{name, kind[0], elem, labels}
		if kind == "e" && public {
			b.Meta.Enums[name] = labels
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}
	rows, err = b.conn.Query(ctx, `
select c.oid, c.relname, c.relkind, coalesce(obj_description(c.oid, 'pg_class'), ''), a.attnum, a.attname, a.atttypid,
       a.attnotnull, a.attidentity <> '' or a.attgenerated <> '', a.atthasdef, coalesce(col_description(c.oid, a.attnum), ''), coalesce(pg_get_expr(d.adbin, d.adrelid), '')
from pg_class c join pg_attribute a on a.attrelid = c.oid left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v') and a.attnum > 0 and not a.attisdropped
order by c.relname, a.attnum`)
	if err != nil {
		return err
	}
	for rows.Next() {
		var oid, typ uint32
		var rel, kind, rdesc string
		var attnum int16
		var c catCol
		if err := rows.Scan(&oid, &rel, &kind, &rdesc, &attnum, &c.name, &typ, &c.notNull, &c.generated, &c.hasDefault, &c.desc, &c.def); err != nil {
			return err
		}
		c.typ = typ
		r := b.rels[rel]
		if r == nil {
			r = &relation{kind: kind[0], desc: rdesc}
			b.rels[rel] = r
		}
		r.cols = append(r.cols, c)
		b.attrs[[2]uint32{oid, uint32(attnum)}] = c
	}
	if err := rows.Err(); err != nil {
		return err
	}
	// a column is a ref when a foreign key, single or composite, pairs it with the id of the referenced table
	rows, err = b.conn.Query(ctx, `
select a.attname, f.relname
from pg_constraint c
cross join lateral unnest(c.conkey, c.confkey) k(col, fcol)
join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.col
join pg_attribute fa on fa.attrelid = c.confrelid and fa.attnum = k.fcol and fa.attname = 'id'
join pg_class f on f.oid = c.confrelid
where c.contype = 'f' and c.connamespace = 'public'::regnamespace
group by 1, 2 order by 1, 2`)
	if err != nil {
		return err
	}
	for rows.Next() {
		var col, ref string
		if err := rows.Scan(&col, &ref); err != nil {
			return err
		}
		if prev, ok := b.refs[col]; ok {
			b.fail("FK column name %s is ambiguous: it references %s and %s", col, prev, ref)
			continue
		}
		b.refs[col] = ref
	}
	if err := rows.Err(); err != nil {
		return err
	}
	for col, ref := range b.Refs {
		switch prev, ok := b.refs[col]; {
		case b.rels[ref] == nil:
			b.fail("Ref(%s, %s): %s is not a table", col, ref, ref)
		case ok && prev != ref:
			b.fail("Ref(%s, %s): %s is a foreign key to %s", col, ref, col, prev)
		default:
			b.refs[col] = ref
		}
	}
	return nil
}

// formats is the format of a column by the last word of its name (SPEC §4); dates and instants go by their type.
var formats = map[string]string{"min": "min", "tod": "tod", "pct": "pct", "coef": "coef",
	"amount": "money", "rate": "money", "cost": "money", "price": "money"}

func (k *Kernel) col(name string, oid uint32, nullable bool, desc string) Col {
	t := k.types[oid]
	c := Col{Name: name, Type: t.name, Format: formats[name[strings.LastIndex(name, "_")+1:]], Nullable: nullable, Description: desc,
		Ref: k.refs[name], Link: k.Links[name]}
	if name == "id" {
		c.Ref = ""
	}
	if t.kind == 'e' {
		c.Enum = t.name
	} else if e, ok := k.types[t.elem]; ok && e.kind == 'e' {
		c.Enum = e.name
	}
	return c
}

func (b *booter) bootTables() {
	stamp, up := b.stampOf(), b.Upstream()
	for _, name := range b.tableSeq {
		d := b.Tables[name]
		r := b.rels[name]
		if r == nil || r.kind == 'v' {
			b.fail("table %s: declared but not a table of schema public", name)
			continue
		}
		t := &Table{Name: name, Read: d.Read, Write: d.Write, Label: d.Label, CRUD: !d.NoCRUD, Under: d.Under,
			Anchor: d.Anchor, ChildFK: d.ChildFK, Description: r.desc, Actions: map[string][]string{}, Conditions: []string{},
			Sources: map[string][]string{}, Upstream: nonNil(up[name]), decl: d, source: name}
		for _, c := range r.cols {
			s := stamp[name][c.name]
			t.Columns = append(t.Columns, TableCol{Col: b.col(c.name, c.typ, !c.notNull, c.desc), Guarded: slices.Contains(d.Guarded, c.name) || s != "",
				Stamp: s, HasDefault: c.hasDefault || c.generated, generated: c.generated, def: c.def})
		}
		for col := range stamp[name] {
			if t.column(col) == nil {
				b.fail("command %s: Stamps(%s, %s): no column %s", stamp[name][col], name, col, col)
			}
		}
		if t.Label == "" && t.column("name") != nil {
			t.Label = "name"
		}
		t.Subject = cmp.Or(d.Subject, t.Label)
		cols := append([]string{t.Label, d.Subject, d.ChildFK}, d.Guarded...)
		if d.Anchor != nil {
			cols = append(cols, d.Anchor.Column)
		}
		for _, c := range cols {
			if c != "" && t.column(c) == nil {
				b.fail("table %s: column %s does not exist", name, c)
			}
		}
		if p := b.rels[name+"_p"]; p != nil && p.kind == 'v' {
			t.source = name + "_p"
			for _, c := range p.cols {
				if b.types[c.typ].name == "bool" && t.column(c.name) == nil {
					t.Conditions = append(t.Conditions, c.name)
				}
			}
		}
		b.tables[name] = t
		b.Meta.Tables = append(b.Meta.Tables, t)
	}
	for _, t := range b.Meta.Tables {
		t.root = t
		if t.decl.ChildOf != "" {
			r := b.tables[t.decl.ChildOf]
			if r == nil || r.decl.ChildOf != "" {
				b.fail("table %s: ChildOf %s, which is not a declared root", t.Name, t.decl.ChildOf)
				continue
			}
			if t.decl.ChildFK == "" {
				b.fail("table %s: ChildOf without FK column", t.Name)
			}
			t.root = r
			r.children = append(r.children, t)
		}
		t.Root = t.root.Name
		if u := b.tables[t.Under]; t.Under != "" && (u == nil || u.decl.ChildOf != "") {
			b.fail("table %s: Under %s, which is not a declared root", t.Name, t.Under)
		}
	}
	for _, t := range b.Meta.Tables {
		acts := b.Actions[t.Name]
		if t.root != t {
			if len(acts) > 0 {
				b.fail("table %s: actions are declared on its root %s", t.Name, t.Root)
			}
			continue
		}
		for a, conds := range acts {
			for _, c := range conds {
				if !slices.Contains(t.Conditions, c) {
					b.fail("action %s.%s: condition %s is not a boolean column of %s_p", t.Name, a, c, t.Name)
				}
			}
			t.Actions[a] = conds
		}
		for _, a := range []string{"editable", "deletable"} {
			if _, ok := t.Actions[a]; !ok {
				t.Actions[a] = []string{}
			}
		}
	}
	for table := range b.Actions {
		if b.tables[table] == nil {
			b.fail("actions declared on unknown table %s", table)
		}
	}
}

// bootSources derives the roots each condition reads: the relations of the plan of the condition alone on the
// projection, the planner leaving out the joins it does not need (SPEC §4).
func (b *booter) bootSources(ctx context.Context) {
	for _, t := range b.Meta.Tables {
		for _, c := range t.Conditions {
			res, err := b.conn.Conn().PgConn().Exec(ctx, "explain (generic_plan, format json) select "+ident(c)+" from "+ident(t.source)).ReadAll()
			if err != nil {
				b.fail("condition %s.%s: explain: %v", t.Name, c, err)
				continue
			}
			var tree any
			json.Unmarshal(res[0].Rows[0][0], &tree)
			roots := []string{}
			for _, rel := range relations(tree) {
				if r := b.tables[rel]; r != nil && !slices.Contains(roots, r.Root) {
					roots = append(roots, r.Root)
				}
			}
			slices.Sort(roots)
			t.Sources[c] = roots
		}
	}
}

func (t *Table) column(name string) *TableCol {
	for i := range t.Columns {
		if t.Columns[i].Name == name {
			return &t.Columns[i]
		}
	}
	return nil
}

// reachFilter is the SQL restricting rows of t (alias r) to the anchor of its root, $n being the reach.
func (t *Table) reachFilter(n int) string {
	a := t.root.Anchor
	switch {
	case a == nil:
		return "true"
	case t.root == t:
		return fmt.Sprintf("r.%s = any($%d)", ident(a.Column), n)
	default:
		return fmt.Sprintf("r.%s in (select id from %s where %s = any($%d))", ident(t.ChildFK), ident(t.Root), ident(a.Column), n)
	}
}

func (b *booter) describe(ctx context.Context, sql string) (*pgconn.StatementDescription, error) {
	return b.conn.Conn().PgConn().Prepare(ctx, "", sql, nil)
}

func (b *booter) bootViews(ctx context.Context) {
	for _, t := range b.Meta.Tables {
		var params []string
		where := ""
		if t.root.Anchor != nil {
			params, where = []string{"reach"}, " where "+t.reachFilter(1)
		}
		b.view(ctx, &View{Name: t.Name, Permission: t.Read, Anchor: t.root.Anchor, Description: t.Description, Subject: t.decl.DeclaredBy,
			Owner: t.Root, sql: mark(t.Name, "select * from "+ident(t.source)+" r"+where), params: params}, nil, t)
		if b.Queries[pascal(t.Name)+"Lookup"] == nil {
			label := "r.id::text"
			if t.Label != "" {
				label = "r." + ident(t.Label) + "::text"
			}
			b.view(ctx, &View{Name: t.Name + ".lookup", Permission: t.Read, Anchor: t.root.Anchor, Subject: t.decl.DeclaredBy, Owner: t.Root,
				sql: mark(t.Name+".lookup", "select r.id, "+label+" as label from "+ident(t.Name)+" r"+where), params: params}, []bool{true, false}, nil)
		}
	}
	for _, name := range sortedKeys(b.Queries) {
		q := b.Queries[name]
		if name == principalQuery {
			b.principal = q
			if _, err := b.describe(ctx, q.Text); err != nil {
				b.fail("query %s: %v", name, err)
			}
			continue
		}
		if !q.isView() {
			continue
		}
		sub := b.querySubject(name)
		v := &View{Name: viewName(name), Permission: q.Permission, Anchor: q.Anchor, Description: q.Description, Subject: sub, Owner: aggregate(sub),
			sql: mark(name, q.Text), params: q.Params, history: name == "History", source: q.Source}
		if b.views[v.Name] != nil {
			b.fail("query %s: view name %s already taken by a generic view", name, v.Name)
			continue
		}
		b.view(ctx, v, q.NotNull, nil)
	}
	if b.principal == nil {
		b.fail("query %s(@subjects) is missing from the manifest", principalQuery)
	}
}

// view describes v and derives its params, columns and roots. Nullability comes from notNull, or from table t.
func (b *booter) view(ctx context.Context, v *View, notNull []bool, t *Table) {
	sd, err := b.describe(ctx, v.sql)
	if err != nil {
		b.fail("view %s: %v", v.Name, err)
		return
	}
	v.Params, v.Columns, v.Roots = []Col{}, []Col{}, []string{}
	for i, oid := range sd.ParamOIDs {
		switch name := v.params[i]; {
		case name == "reach", v.history && name == "archived", v.source != nil && name == "source":
		case kernelParams[name]:
			b.fail("view %s: @%s is a param of commands; a view reads its rows through @reach", v.Name, name)
		default:
			v.Params = append(v.Params, b.col(name, oid, true, ""))
		}
	}
	for i, f := range sd.Fields {
		nullable := !(i < len(notNull) && notNull[i])
		if t != nil {
			tc := t.column(f.Name)
			nullable = tc == nil || tc.Nullable
		}
		v.Columns = append(v.Columns, b.col(f.Name, f.DataTypeOID, nullable, b.attrs[[2]uint32{f.TableOID, uint32(f.TableAttributeNumber)}].desc))
	}
	res, err := b.conn.Conn().PgConn().Exec(ctx, "explain (generic_plan, format json) "+v.sql).ReadAll()
	if err != nil {
		b.fail("view %s: explain: %v", v.Name, err)
		return
	}
	plan := res[0].Rows[0][0]
	var tree any
	if err := json.Unmarshal(plan, &tree); err != nil {
		b.fail("view %s: explain: %v", v.Name, err)
		return
	}
	for _, rel := range relations(tree) {
		if t := b.tables[rel]; t != nil && !slices.Contains(v.Roots, t.Root) {
			v.Roots = append(v.Roots, t.Root)
		}
	}
	slices.Sort(v.Roots)
	// the actions of the roots whose rows the view lists (it carries some of their conditions), when it carries all
	// their conditions: a filter by action expands to them
	v.actions = map[string][]string{}
	isCol := func(c string) bool { return slices.ContainsFunc(v.Columns, func(x Col) bool { return x.Name == c }) }
	for _, r := range v.Roots {
		if t := b.tables[r]; slices.ContainsFunc(t.Conditions, isCol) {
			for a, conds := range t.Actions {
				if !slices.ContainsFunc(conds, func(c string) bool { return !isCol(c) }) {
					v.actions[a] = append(v.actions[a], conds...)
				}
			}
		}
	}
	b.views[v.Name] = v
	b.Meta.Views = append(b.Meta.Views, v)
}

func relations(n any) []string {
	var out []string
	switch n := n.(type) {
	case map[string]any:
		if r, ok := n["Relation Name"].(string); ok {
			out = append(out, r)
		}
		for _, c := range n {
			out = append(out, relations(c)...)
		}
	case []any:
		for _, c := range n {
			out = append(out, relations(c)...)
		}
	}
	return out
}

func pascal(s string) string {
	var b strings.Builder
	for p := range strings.SplitSeq(s, "_") {
		if p != "" {
			b.WriteString(strings.ToUpper(p[:1]) + p[1:])
		}
	}
	return b.String()
}

// effect is one :exec statement of a command, run wrapped with its event insert.
type effect struct {
	sql    string
	params []string
	table  *Table
}

func (b *booter) bootCommands(ctx context.Context) {
	for _, t := range b.Meta.Tables {
		if !t.CRUD {
			continue
		}
		writable := []Col{}
		for _, c := range t.Columns {
			if c.Name != "id" && !c.generated && !c.Guarded {
				c.required = !c.Nullable && !c.HasDefault
				writable = append(writable, c.Col)
			}
		}
		optional := make([]Col, len(writable))
		for i, c := range writable {
			c.required = false
			optional[i] = c
		}
		child := t.root != t
		add := func(kind, when, ensure string, input []Col) {
			if child {
				when, ensure = "editable", "editable"
			}
			b.addCommand(&Command{Name: t.Name + "." + kind, Table: t.Name, Kind: kind, Input: input, When: when, Ensure: ensure,
				Permission: t.Write, Effects: []EffectWrite{}, Stamps: []StampDecl{}, table: t, ensureT: t.root, ensureA: ensure})
		}
		add("create", "", "editable", writable)
		if !t.decl.AppendOnly {
			add("update", "editable", "editable", optional)
			add("delete", "deletable", "", []Col{})
		}
	}
	for _, d := range b.Static.Commands {
		c := &Command{Name: d.Name, Kind: "custom", Rootless: d.Rootless, When: d.When, Ensure: d.Ensure, Reach: d.Reach, Input: []Col{},
			Effects: []EffectWrite{}, Stamps: nonNil(d.Stamps), Clears: d.Clears}
		if d.On != "" {
			c.table = b.tables[d.On]
			if c.table == nil {
				b.fail("command %s: On(%s) is not a declared table", d.Name, d.On)
				continue
			}
			c.Table = d.On
			c.Permission = c.table.Write
		}
		if d.Permission != nil {
			c.Permission = *d.Permission
		}
		if c.table == nil && (c.When != "" || c.Ensure != "" || !c.Rootless && d.Run == nil) {
			b.fail("command %s: When, Ensure and ids need On(table)", d.Name)
			continue
		}
		if c.Rootless && c.When != "" {
			b.fail("command %s: Rootless has no state before its effect for When(%s)", d.Name, c.When)
		}
		if c.When != "" && c.table.root.Actions[c.When] == nil {
			b.fail("command %s: When(%s) is not an action of %s", d.Name, c.When, c.table.Root)
		}
		if c.Ensure != "" {
			c.ensureT, c.ensureA = c.table.root, c.Ensure
			if tn, a, ok := strings.Cut(c.Ensure, "."); ok {
				if t := b.tables[tn]; t != nil {
					c.ensureT = t.root
				} else {
					c.ensureT = nil
				}
				c.ensureA = a
			}
			if c.ensureT == nil || c.ensureT.Actions[c.ensureA] == nil {
				b.fail("command %s: Ensure(%s) is not an action", d.Name, c.Ensure)
			}
		}
		if d.Reach != "" && (c.table == nil || c.table.root.Anchor == nil) {
			b.fail("command %s: Reach(%s) on a table without anchor", d.Name, d.Reach)
		}
		if d.Run != nil {
			c.Kind, c.run = "run", d.Run
			v := b.views[d.Run.Candidates]
			if v == nil {
				b.fail("run %s: candidates view %s does not exist", d.Name, d.Run.Candidates)
			} else {
				c.Input = v.Params
			}
		}
		var desc []string
		for _, name := range d.Effects {
			q := b.Queries[name]
			if q == nil || q.isView() {
				b.fail("command %s: effect %s is not an :exec query of the manifest", d.Name, name)
				continue
			}
			if q.Description != "" {
				desc = append(desc, q.Description)
			}
			e := b.effect(ctx, q, c)
			if e == nil {
				continue
			}
			locks := slices.ContainsFunc(c.effects, func(x *effect) bool { return x.table == nil })
			switch {
			case e.table == nil && len(c.effects) > 0 && c.effects[len(c.effects)-1].table != nil:
				b.fail("command %s: lock statement %s after a write", d.Name, name)
			case slices.Contains(e.params, "locked") && (e.table == nil || !locks):
				b.fail("command %s: %s uses @locked without a lock statement before it", d.Name, name)
			}
			c.effects = append(c.effects, e)
		}
		c.Description = strings.Join(desc, " ")
		b.addCommand(c)
	}
	for cmd := range b.Reactions {
		if b.commands[cmd] == nil {
			b.fail("reaction on unknown command %s", cmd)
		}
	}
	for t := range b.OnInserts {
		if b.tables[t] == nil {
			b.fail("OnInsert on undeclared table %s", t)
		}
	}
}

func (b *booter) addCommand(c *Command) {
	c.IDs = !c.Rootless && c.Kind != "create" && c.Kind != "run"
	if b.commands[c.Name] != nil {
		b.fail("command %s declared twice", c.Name)
		return
	}
	b.commands[c.Name] = c
	b.Meta.Commands = append(b.Meta.Commands, c)
}

func (b *booter) effect(ctx context.Context, q *Query, c *Command) *effect {
	if strings.Contains(strings.ToLower(q.Text), "returning") || strings.HasPrefix(strings.ToLower(strings.TrimSpace(q.Text)), "with") {
		b.fail("effect %s: must be a simple DML statement (no leading with, no returning)", q.Name)
		return nil
	}
	w, ok := parseWrite(q.Name, q.Text)
	if !ok {
		b.fail("effect %s: not a select, insert, update or delete", q.Name)
		return nil
	}
	var t *Table // nil: a lock statement (select … for update), run as is
	if w.Op != "lock" {
		if t = b.tables[w.Table]; t == nil {
			b.fail("effect %s: table %s is not declared", q.Name, w.Table)
			return nil
		}
	}
	c.Effects = append(c.Effects, w)
	sd, err := b.describe(ctx, q.Text)
	if err != nil {
		b.fail("effect %s: %v", q.Name, err)
		return nil
	}
	if t == nil && (len(sd.Fields) != 1 || b.types[sd.Fields[0].DataTypeOID].name != "int8") {
		b.fail("effect %s: a lock statement returns the ids it locks, one bigint column", q.Name)
		return nil
	}
	for i, oid := range sd.ParamOIDs {
		name := q.Params[i]
		if kernelParams[name] || slices.ContainsFunc(c.Input, func(x Col) bool { return x.Name == name }) {
			continue
		}
		col := b.col(name, oid, q.ParamNull[i], "")
		col.required = !q.ParamNull[i]
		c.Input = append(c.Input, col)
	}
	return &effect{sql: mark(q.Name, q.Text), params: q.Params, table: t}
}

func (b *booter) meta() {
	b.Meta.Permissions = nonNil(b.Meta.Enums["permission"])
	rank := func(s Screen) int {
		if i := slices.Index(b.NavOrder, s.ID); i >= 0 {
			return i
		}
		return len(b.NavOrder)
	}
	byNav := func(x, y Screen) int { return rank(x) - rank(y) }
	all := slices.SortedStableFunc(slices.Values(b.Screens), byNav)
	var generic []Screen
	for _, t := range b.Meta.Tables {
		if t.decl.Group != "" {
			generic = append(generic, tableScreen(t))
		}
	}
	all = append(all, slices.SortedStableFunc(slices.Values(generic), byNav)...)
	b.Meta.Screens = screens(all)
	for _, id := range b.NavOrder {
		if findScreen(b.Meta.Screens, id) == nil {
			b.fail("nav: no screen %s", id)
		}
	}
	b.Meta.Groups = []string{}
	ids := map[string]bool{}
	for _, s := range b.Meta.Screens {
		if ids[s.ID] {
			b.fail("screen %s declared twice", s.ID)
		}
		ids[s.ID] = true
		if s.Group != "" && !slices.Contains(b.Meta.Groups, s.Group) {
			b.Meta.Groups = append(b.Meta.Groups, s.Group)
		}
	}
	b.Meta.Icons = map[string]string{}
	for g, i := range b.Icons {
		if !slices.Contains(b.Meta.Groups, g) {
			b.fail("icon of group %s, which has no screen", g)
		}
		b.Meta.Icons[g] = i
	}
	slices.SortFunc(b.Meta.Views, func(x, y *View) int { return strings.Compare(x.Name, y.Name) })
	slices.SortFunc(b.Meta.Commands, func(x, y *Command) int { return strings.Compare(x.Name, y.Name) })
	for _, v := range b.Meta.Views {
		b.viewSchemas(v)
	}
	for _, c := range b.Meta.Commands {
		b.commandSchema(c)
	}
	b.tiles(b.Meta.Screens)
	for col, screen := range b.Links {
		if findScreen(b.Meta.Screens, screen) == nil {
			b.fail("Link(%s, %s): %s is not a screen", col, screen, screen)
		}
	}
	b.budgets()
	raw, _ := json.Marshal(b.Meta)
	sum := sha256.Sum256(raw)
	b.Meta.Version = hex.EncodeToString(sum[:8])
}

// tiles checks the tiles of ss: a view, a wrap valid on it, a form, a screen to link to.
func (b *booter) tiles(ss []Screen) {
	for _, s := range ss {
		for _, t := range s.Tiles {
			at := fmt.Sprintf("screen %s: tile %s", s.ID, t.Title)
			if !slices.Contains([]string{"number", "bar", "line", "donut", "progress", "heatmap", "table"}, t.Form) {
				b.fail("%s: unknown form %q", at, t.Form)
			}
			if t.Link != "" && findScreen(b.Meta.Screens, t.Link) == nil {
				b.fail("%s: link %s is not a screen", at, t.Link)
			}
			v := b.views[t.View]
			if v == nil {
				b.fail("%s: view %s does not exist", at, t.View)
				continue
			}
			w := Wrap{}
			if t.Wrap != nil {
				w = *t.Wrap
			}
			raw, _ := json.Marshal(w)
			var x any
			json.Unmarshal(raw, &x)
			p := v.validate(x)
			if p == nil {
				_, _, p = v.wrap(w, nil, b.tables)
			}
			if p != nil {
				for _, e := range p.Errors {
					p.Detail += "; " + e.Location + " " + e.Message
				}
				b.fail("%s: wrap on %s: %s", at, t.View, p.Detail)
			}
		}
		b.tiles(s.Children)
	}
}

// tableScreen is the generated screen of a table declared with Group (SPEC §19): its list view, its CRUD and a
// tab per child table, read by its foreign key.
func tableScreen(t *Table) Screen {
	s := Screen{ID: t.Name, Group: t.decl.Group, Icon: t.decl.Icon, Views: []string{t.Name}, Table: t.Name}
	for _, c := range t.children {
		s.Children = append(s.Children, Screen{ID: c.Name, Views: []string{c.Name}, Table: c.Name, Link: map[string]string{c.ChildFK: "id"}})
	}
	return s
}

// screens copies ss with the lists and maps of the contract never null.
func screens(ss []Screen) []Screen {
	out := make([]Screen, len(ss))
	for i, s := range ss {
		s.Views, s.Commands, s.Tiles, s.Children = nonNil(s.Views), nonNil(s.Commands), nonNil(s.Tiles), screens(s.Children)
		if s.Defaults == nil {
			s.Defaults = map[string]string{}
		}
		out[i] = s
	}
	return out
}

func nonNil[T any](s []T) []T {
	if s == nil {
		return []T{}
	}
	return s
}

// ident quotes an SQL identifier.
func ident(s string) string { return `"` + strings.ReplaceAll(s, `"`, `""`) + `"` }
