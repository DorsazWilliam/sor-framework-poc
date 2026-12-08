package kernel

import (
	"context"
	"fmt"
	"go/parser"
	"go/token"
	"io/fs"
	"path"
	"slices"
	"strconv"
	"strings"
)

// The architecture tests of SPEC §3 and the declarations they read: the root graph is checked by Load (order), the
// stamps, the writes of effects and the imports by CheckArchitecture, the reads by CheckReads.

// rootOf is the root of the aggregate of table: its root, or itself.
func (r *Registry) rootOf(table string) string {
	if t := r.Tables[table]; t != nil && t.ChildOf != "" {
		return t.ChildOf
	}
	return table
}

// stampOf is the command whose stamp each column is, by table then column.
func (r *Registry) stampOf() map[string]map[string]string {
	out := map[string]map[string]string{}
	for _, c := range r.Commands {
		for _, st := range c.Stamps {
			if out[st.Table] == nil {
				out[st.Table] = map[string]string{}
			}
			for _, col := range st.Columns {
				if out[st.Table][col] == "" {
					out[st.Table][col] = c.Name
				}
			}
		}
	}
	return out
}

// aggregate is the root whose aggregate a subject of domain/ or platform/ is (its name); "" for the others.
func aggregate(subjectKey string) string {
	place, name, _ := strings.Cut(subjectKey, "/")
	if place == "domain" || place == "platform" {
		return name
	}
	return ""
}

// querySubject is the key of the subject whose SQL declares the query name; the kernel's otherwise (kernel/queries.sql).
func (s *Static) querySubject(name string) string {
	for k, stmts := range s.stmts {
		if slices.ContainsFunc(stmts, func(st statement) bool { return st.Kind == "query" && st.Name == name }) {
			return k
		}
	}
	return Core.key()
}

// Upstream is the root graph (MODEL §2) by reference: for each root, the roots upstream of it, those whose names the
// SQL of its aggregate uses (a foreign key, a read of their projection, a view or a function of theirs), and the root
// it is under. A stamp's foreign key is written in the file of the aggregate that stamps (SPEC §3): it is a use of the
// stamped root, upstream. The kernel's tables are attributed by the statement creating or altering them.
func (s *Static) Upstream() map[string][]string {
	up := map[string][]string{}
	add := func(root, other string) {
		if other != "" && other != root && !slices.Contains(up[root], other) {
			up[root] = append(up[root], other)
		}
	}
	for key, stmts := range s.stmts {
		for _, st := range stmts {
			root := aggregate(key)
			if key == Core.key() && (st.Kind == "table" || st.Kind == "alter") && s.Tables[st.Name] != nil {
				root = s.rootOf(st.Name)
			}
			if s.Tables[root] == nil {
				continue
			}
			for _, n := range st.uses() {
				switch {
				case s.Tables[n] != nil:
					add(root, s.rootOf(n))
				case s.Tables[aggregate(s.creator[n])] != nil:
					add(root, aggregate(s.creator[n]))
				}
			}
		}
	}
	for _, t := range s.Tables {
		if t.ChildOf == "" {
			add(t.Name, t.Under)
		}
	}
	for _, v := range up {
		slices.Sort(v)
	}
	return up
}

// imports are the places of the repository each place may import (SPEC §3): the dependencies go one way, kernel ←
// platform ← domain ← screens; the platform calls the connectors, the domain the services; services and connectors
// import nothing of the repository.
var imports = map[string][]string{"kernel": {}, "platform": {"kernel", "connectors"}, "domain": {"kernel", "platform", "services"},
	"screens": {"kernel", "platform", "domain"}, "services": {}, "connectors": {}}

// CheckArchitecture lists the violations of the architecture tests of SPEC §3 seen without a database, in repo, the
// repository root:
//   - the tables of an aggregate are declared by the subject of its root;
//   - a stamp is a column of a declared table, set by one command only, by one of its effects; Clears names a command
//     with stamps;
//   - an effect writes the tables of its command's aggregate, the stamps its command sets or clears, or appends to a
//     register (an append-only table) of another aggregate; no other command writes a stamp column;
//   - the Go files of each place import only the places imports allows.
func (s *Static) CheckArchitecture(repo fs.FS) []string {
	var p []string
	for _, name := range s.tableSeq {
		if t := s.Tables[name]; t.ChildOf != "" && s.Tables[t.ChildOf] != nil && t.DeclaredBy != s.Tables[t.ChildOf].DeclaredBy {
			p = append(p, fmt.Sprintf("table %s: child of %s, declared by %s, not by %s", name, t.ChildOf, t.DeclaredBy, s.Tables[t.ChildOf].DeclaredBy))
		}
	}
	stamp := s.stampOf()
	command := map[string]*CommandDecl{}
	for _, c := range s.Commands {
		command[c.Name] = c
	}
	for _, c := range s.Commands {
		for _, st := range c.Stamps {
			if s.Tables[st.Table] == nil {
				p = append(p, fmt.Sprintf("command %s: Stamps(%s): not a declared table", c.Name, st.Table))
			}
			for _, col := range st.Columns {
				if o := stamp[st.Table][col]; o != c.Name {
					p = append(p, fmt.Sprintf("command %s: Stamps(%s, %s): already the stamp of %s", c.Name, st.Table, col, o))
				}
			}
		}
		if c.Clears != "" && (command[c.Clears] == nil || len(command[c.Clears].Stamps) == 0) {
			p = append(p, fmt.Sprintf("command %s: Clears(%s): not a command with stamps", c.Name, c.Clears))
		}
		if c.On == "" || s.Tables[c.On] == nil {
			continue
		}
		agg := s.rootOf(c.On)
		set := map[string]bool{} // table.column of its stamps that its effects write
		for _, e := range c.Effects {
			q := s.Queries[e]
			if q == nil {
				continue
			}
			w, ok := parseWrite(e, q.Text)
			if !ok || w.Op == "lock" || s.Tables[w.Table] == nil {
				continue // Boot says why
			}
			owned := true
			for _, col := range w.Columns {
				switch o := stamp[w.Table][col]; {
				case o == c.Name:
					set[w.Table+"."+col] = true
				case o != "" && o == c.Clears:
				case o != "":
					p = append(p, fmt.Sprintf("command %s: effect %s writes %s.%s, the stamp of %s, which it neither sets nor clears", c.Name, e, w.Table, col, o))
				default:
					owned = false
				}
			}
			switch other := s.rootOf(w.Table); {
			case other == agg:
			case w.Op == "insert" && s.Tables[w.Table].AppendOnly:
			case w.Op == "update" && owned && len(w.Columns) > 0:
			default:
				p = append(p, fmt.Sprintf("command %s: effect %s %ss %s, of the aggregate %s: an effect writes its own aggregate, "+
					"the stamps its command sets or clears, or appends to a register (append-only)", c.Name, e, w.Op, w.Table, other))
			}
		}
		for _, st := range c.Stamps {
			for _, col := range st.Columns {
				if !set[st.Table+"."+col] {
					p = append(p, fmt.Sprintf("command %s: stamp %s.%s is set by none of its effects", c.Name, st.Table, col))
				}
			}
		}
	}
	return append(p, checkImports(repo)...)
}

// checkImports lists the Go files of repo importing a place of the repository their place may not import.
func checkImports(repo fs.FS) []string {
	var p []string
	mod, err := fs.ReadFile(repo, "go.mod")
	if err != nil {
		return []string{"go.mod: " + err.Error()}
	}
	module := strings.TrimSpace(strings.TrimPrefix(strings.SplitN(string(mod), "\n", 2)[0], "module"))
	for _, place := range sortedKeys(imports) {
		fs.WalkDir(repo, place, func(name string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || path.Ext(name) != ".go" {
				return err
			}
			src, err := fs.ReadFile(repo, name)
			if err != nil {
				return err
			}
			f, err := parser.ParseFile(token.NewFileSet(), name, src, parser.ImportsOnly)
			if err != nil {
				p = append(p, err.Error())
				return nil
			}
			for _, im := range f.Imports {
				pkg, _ := strconv.Unquote(im.Path.Value)
				rel, ok := strings.CutPrefix(pkg, module+"/")
				if top, _, _ := strings.Cut(rel, "/"); ok && top != place && !slices.Contains(imports[place], top) {
					allowed := "nothing of the repository"
					if len(imports[place]) > 0 {
						allowed = "only " + strings.Join(imports[place], ", ")
					}
					p = append(p, fmt.Sprintf("%s imports %s: %s/ imports %s", name, rel, place, allowed))
				}
			}
			return nil
		})
	}
	return p
}

// CheckReads lists the reads of an aggregate in another that do not go through its projection (SPEC §3, MODEL §2): a
// view or a registry view of an aggregate, or of views/, reads a table of another aggregate that has a projection only
// in the columns the projection passes through unchanged, or in the stamps the reading aggregate's commands set. A table
// without projection is its projection; a view or a function an aggregate's file creates is published by it. Postgres
// says what each reads, by column (pg_depend; a registry view through a temporary view, its params null), and where
// each column of a projection comes from (the origin of the columns of its definition).
func (k *Kernel) CheckReads(ctx context.Context) ([]string, error) {
	tx, err := k.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	cols := map[uint32]map[int16]string{} // table oid → attnum → column
	oid := map[uint32]string{}            // table oid → name
	rows, err := tx.Query(ctx, `select c.oid, c.relname, a.attnum, a.attname from pg_class c join pg_attribute a on a.attrelid = c.oid
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var o uint32
		var rel, col string
		var n int16
		if err := rows.Scan(&o, &rel, &n, &col); err != nil {
			return nil, err
		}
		if cols[o] == nil {
			cols[o] = map[int16]string{}
		}
		cols[o][n], oid[o] = col, rel
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	pass := map[string]map[string]bool{} // table → columns its projection passes through
	for _, t := range k.Meta.Tables {
		if t.source == t.Name {
			continue
		}
		var def string
		if err := tx.QueryRow(ctx, "select pg_get_viewdef($1::regclass)", t.source).Scan(&def); err != nil {
			return nil, err
		}
		sd, err := tx.Conn().PgConn().Prepare(ctx, "", def, nil)
		if err != nil {
			return nil, fmt.Errorf("%s: %w", t.source, err)
		}
		pass[t.Name] = map[string]bool{}
		for _, f := range sd.Fields {
			if oid[f.TableOID] == t.Name {
				pass[t.Name][cols[f.TableOID][int16(f.TableAttributeNumber)]] = true
			}
		}
	}
	stamps := map[string]bool{} // aggregate.table.column: the stamps its commands set
	for _, c := range k.Static.Commands {
		for _, st := range c.Stamps {
			for _, col := range st.Columns {
				stamps[k.rootOf(c.On)+"."+st.Table+"."+col] = true
			}
		}
	}
	var p []string
	for _, sub := range k.Static.Subjects {
		if sub.Place != "domain" && sub.Place != "platform" && sub.Place != "views" {
			continue
		}
		agg := aggregate(sub.key())
		for _, st := range k.stmts[sub.key()] {
			rel := st.Name
			switch q := k.Queries[st.Name]; {
			case st.Kind == "view":
			case st.Kind == "query" && q != nil && q.isView():
				sd, err := tx.Conn().PgConn().Prepare(ctx, "", q.Text, nil)
				if err != nil {
					return nil, fmt.Errorf("query %s: %w", q.Name, err)
				}
				text := q.Text
				for i := len(sd.ParamOIDs); i > 0; i-- {
					text = strings.ReplaceAll(text, "$"+strconv.Itoa(i), "null::"+k.types[sd.ParamOIDs[i-1]].name)
				}
				rel = "sor_read_" + strings.ToLower(q.Name)
				if _, err := tx.Exec(ctx, "create temp view "+rel+" as "+text); err != nil {
					return nil, fmt.Errorf("query %s: %w", q.Name, err)
				}
			default:
				continue
			}
			rows, err := tx.Query(ctx, `select d.refobjid::oid, d.refobjsubid::int2 from pg_depend d join pg_rewrite r on r.oid = d.objid
where d.classid = 'pg_rewrite'::regclass and r.ev_class = $1::regclass and d.refclassid = 'pg_class'::regclass and d.refobjsubid > 0
order by 1, 2`, rel)
			if err != nil {
				return nil, err
			}
			for rows.Next() {
				var o uint32
				var n int16
				if err := rows.Scan(&o, &n); err != nil {
					return nil, err
				}
				t, col := k.tables[oid[o]], cols[o][n]
				if t == nil || t.Root == agg || pass[t.Name] == nil || pass[t.Name][col] || stamps[agg+"."+t.Name+"."+col] {
					continue
				}
				reader := "view " + st.Name
				if st.Kind == "query" {
					reader = "view " + viewName(st.Name)
				}
				p = append(p, fmt.Sprintf("%s: %s reads %s.%s, which %s does not pass through: read %s", sub.key(), reader, t.Name, col, t.source, t.source))
			}
			if err := rows.Err(); err != nil {
				return nil, err
			}
		}
	}
	return p, nil
}
