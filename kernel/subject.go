package kernel

import (
	"fmt"
	"io/fs"
	"path"
	"regexp"
	"runtime"
	"slices"
	"strings"
)

// Subject is one subject of the build (SPEC §3): its place (kernel, platform, domain, views, screens), its name (the
// name of its files: a root, a view, a screen), its SQL (x.sql: the schema, then the queries from the first
// "-- name:") and its declarations (x.go).
type Subject struct {
	Place    string
	Name     string
	SQL      string
	Register func(r *Registry)
}

// places are the places of subjects, in schema order.
var places = []string{"kernel", "platform", "domain", "views", "screens"}

func (s Subject) key() string { return s.Place + "/" + s.Name }

// Schema is the part of the subject's SQL before its first query.
func (s Subject) Schema() string {
	if i := strings.Index(s.SQL, "\n-- name:"); i >= 0 {
		return s.SQL[:i+1]
	}
	if strings.HasPrefix(s.SQL, "-- name:") {
		return ""
	}
	return s.SQL
}

// declared are the subjects of the Go files that called Declare.
var declared []Subject

// Declare records the declarations of the Go file that calls it: the file's directory and name are the subject's place
// and name, for the file's name is its subject. Call it as var _ = kernel.Declare(…).
func Declare(register func(r *Registry)) bool {
	_, file, _, _ := runtime.Caller(1)
	dir, name := path.Split(strings.TrimSuffix(file, ".go"))
	declared = append(declared, Subject{Place: path.Base(dir), Name: name, Register: register})
	return true
}

// Subjects are the subjects of a build: the SQL files <place>/<name>.sql of fsys, joined to the declarations of the
// Go files of the same name.
func Subjects(fsys fs.FS) []Subject {
	out := slices.Clone(declared)
	files, _ := fs.Glob(fsys, "*/*.sql")
	for _, f := range files {
		b, _ := fs.ReadFile(fsys, f)
		s := Subject{Place: path.Dir(f), Name: strings.TrimSuffix(path.Base(f), ".sql"), SQL: string(b)}
		if i := slices.IndexFunc(out, func(d Subject) bool { return d.key() == s.key() }); i >= 0 {
			out[i].SQL = s.SQL
		} else {
			out = append(out, s)
		}
	}
	return out
}

var noise = regexp.MustCompile(`--[^\n]*|'(?:[^']|'')*'`)

// sqlOf reads the SQL of the subjects: the statements of each, by subject key, and the subject creating each name
// (table, view, function, type).
func sqlOf(subjects []Subject) (map[string][]statement, map[string]string) {
	stmts, creator := map[string][]statement{}, map[string]string{}
	for _, s := range subjects {
		stmts[s.key()] = statements(s.SQL)
		for _, st := range stmts[s.key()] {
			if st.Kind == "table" || st.Kind == "view" || st.Kind == "function" || st.Kind == "type" {
				creator[st.Name] = s.key()
			}
		}
	}
	return stmts, creator
}

// order sorts the subjects into schema order (SPEC §3): the kernel, then each place in turn, a place in the topological
// order of the names its SQL uses (tables, views, functions and types created by another subject) and of Under, ties by
// name. A subject using what a later place creates is a problem; so is a cycle, which is a cycle of the root graph
// (MODEL §2: child, under, reference), named with the name each subject uses.
func order(subjects []Subject, tables map[string]*TableDecl, stmts map[string][]statement, creator map[string]string) ([]Subject, []string) {
	rank := func(s Subject) int { return slices.Index(places, s.Place) }
	after := map[string]map[string]string{} // subject → subjects it comes after → the name it uses of each
	byKey := map[string]Subject{}
	var problems []string
	need := func(s Subject, k, why string) {
		if k == "" || k == s.key() {
			return
		}
		if rank(byKey[k]) > rank(s) {
			problems = append(problems, fmt.Sprintf("%s uses %s, which comes after it", s.key(), k))
			return
		}
		if after[s.key()][k] == "" {
			after[s.key()][k] = why
		}
	}
	for _, s := range subjects {
		byKey[s.key()], after[s.key()] = s, map[string]string{}
	}
	for _, s := range subjects {
		for _, st := range stmts[s.key()] {
			for _, n := range st.uses() {
				need(s, creator[n], n)
			}
		}
	}
	for _, t := range tables {
		if t.Under != "" && tables[t.Under] != nil {
			need(byKey[t.DeclaredBy], tables[t.Under].DeclaredBy, "under "+t.Under)
		}
	}
	var out []Subject
	done := map[string]bool{}
	for len(out) < len(subjects) {
		var ready []Subject
		for _, s := range subjects {
			if !done[s.key()] && !slices.ContainsFunc(sortedKeys(after[s.key()]), func(k string) bool { return !done[k] }) {
				ready = append(ready, s)
			}
		}
		if len(ready) == 0 {
			return out, append(problems, "root graph: cycle "+cycle(after, done))
		}
		first := slices.MinFunc(ready, func(x, y Subject) int {
			if d := rank(x) - rank(y); d != 0 {
				return d
			}
			return strings.Compare(x.Name, y.Name)
		})
		done[first.key()] = true
		out = append(out, first)
	}
	return out, problems
}

// cycle names a cycle among the subjects not done, each of which comes after another of them: "a uses x of b, b uses
// y of a".
func cycle(after map[string]map[string]string, done map[string]bool) string {
	next := func(k string) string {
		i := slices.IndexFunc(sortedKeys(after[k]), func(n string) bool { return !done[n] })
		return sortedKeys(after[k])[i]
	}
	var path []string
	for _, k := range sortedKeys(after) {
		if !done[k] {
			for at := k; !slices.Contains(path, at); at = next(at) {
				path = append(path, at)
			}
			path = path[slices.Index(path, next(path[len(path)-1])):]
			break
		}
	}
	var b []string
	for i, k := range path {
		n := path[(i+1)%len(path)]
		b = append(b, fmt.Sprintf("%s uses %s of %s", k, after[k][n], n))
	}
	return strings.Join(b, ", ")
}

// Schema is the schema of the build: that of every subject, in schema order.
func (s *Static) Schema() string {
	var b strings.Builder
	for _, sub := range s.Subjects {
		if sc := sub.Schema(); sc != "" {
			b.WriteString(sc)
			b.WriteString("\n")
		}
	}
	return b.String()
}
