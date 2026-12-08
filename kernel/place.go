package kernel

import (
	"io/fs"
	"path"
	"slices"
	"strings"
)

// root are the entries of the repository root (SPEC §3); entries named with a dot are not the build's.
var root = []string{"kernel", "platform", "domain", "views", "screens", "services", "connectors", "cmd", "test", "seed", "labels",
	"gen", "ui", "deploy", "perf", "docs", "gen.go", "go.mod", "go.sum", "compose.yaml", "sqlc.yaml", "README.md", "LICENSE",
	"THIRD_PARTY.md", "CLAUDE.md"}

// CheckPlacement lists the files of repo, the repository root, that are not at the place their subject gives (SPEC
// §3): an entry of the root outside root; in platform/ and domain/, a file other than x.sql and x.go, an x.sql without
// its x.go, a domain/x.sql that creates no table x; in views/, a file other than an x.sql creating the view x or
// declaring the query of the view x; in screens/, a file other than an x.go declaring the screen x, or nav.go; a file
// directly in services/ or connectors/, whose subjects are folders; a test/cases/x.sql of no subject x; a Go file of
// platform/, domain/ or screens/ declaring nothing, a subject declared elsewhere; a _test.go outside test/.
//
// The architecture tests of SPEC §3 check the rest: the root graph (Load), the stamps, the writes of effects and the
// imports (CheckArchitecture), the reads (CheckReads).
func (s *Static) CheckPlacement(repo fs.FS) []string {
	var p []string
	bad := func(name, why string) { p = append(p, name+": "+why) }
	subject := map[string]Subject{}
	for _, sub := range s.Subjects {
		subject[sub.key()] = sub
		if sub.Register != nil && !slices.Contains([]string{"kernel", "platform", "domain", "screens"}, sub.Place) {
			bad(sub.Place+"/"+sub.Name+".go", "declares a subject outside platform/, domain/ and screens/")
		}
	}
	entries, _ := fs.ReadDir(repo, ".")
	for _, e := range entries {
		if !strings.HasPrefix(e.Name(), ".") && !slices.Contains(root, e.Name()) {
			bad(e.Name(), "not a place of the repository")
		}
	}
	for _, place := range []string{"platform", "domain", "views", "screens", "services", "connectors"} {
		files, _ := fs.ReadDir(repo, place)
		for _, f := range files {
			name := path.Join(place, f.Name())
			ext := path.Ext(f.Name())
			sub, ok := subject[place+"/"+strings.TrimSuffix(f.Name(), ext)]
			switch {
			case place == "services" || place == "connectors":
				if !f.IsDir() {
					bad(name, "a "+place+" subject is a folder")
				}
			case f.IsDir():
				bad(name, "no folder in "+place+"/")
			case ext == ".go" && place != "views" && (!ok || sub.Register == nil):
				bad(name, "declares no subject (var _ = kernel.Declare(…))")
			case ext == ".go" && place == "screens" && sub.Name != "nav" && !slices.ContainsFunc(s.Screens, func(sc Screen) bool { return sc.ID == sub.Name }):
				bad(name, "declares no screen "+sub.Name)
			case ext == ".sql" && (place == "platform" || place == "domain") && sub.Register == nil:
				bad(name, "has no "+sub.Name+".go")
			case ext == ".sql" && place == "domain" && !createsName(sub, sub.Name):
				bad(name, "creates no table "+sub.Name)
			case ext == ".sql" && place == "views" && !createsName(sub, sub.Name) && !strings.Contains(sub.SQL, "-- name: "+camel(sub.Name)+" "):
				bad(name, "creates no view "+sub.Name+" and declares no query "+camel(sub.Name))
			case ext != ".go" && ext != ".sql", ext == ".sql" && place == "screens", ext == ".go" && place == "views":
				bad(name, "not a file of "+place+"/")
			}
		}
	}
	cases, _ := fs.Glob(repo, "test/cases/*")
	for _, c := range cases {
		name := strings.TrimSuffix(path.Base(c), ".sql")
		if path.Ext(c) != ".sql" || !slices.ContainsFunc(s.Subjects, func(sub Subject) bool { return sub.Name == name && sub.SQL != "" }) {
			bad(c, "names no subject with SQL")
		}
	}
	err := fs.WalkDir(repo, ".", func(name string, d fs.DirEntry, err error) error {
		switch {
		case err != nil:
			return err
		case d.IsDir() && name != "." && (strings.HasPrefix(d.Name(), ".") || d.Name() == "node_modules"):
			return fs.SkipDir
		case !d.IsDir() && strings.HasSuffix(name, "_test.go") && !strings.HasPrefix(name, "test/"):
			bad(name, "a Go test is in test/")
		}
		return nil
	})
	if err != nil {
		p = append(p, err.Error())
	}
	return p
}

// createsName reports whether the schema of sub creates a table, view, function or type named name.
func createsName(sub Subject, name string) bool {
	return slices.ContainsFunc(statements(sub.Schema()), func(st statement) bool {
		return st.Name == strings.ToLower(name) && slices.Contains([]string{"table", "view", "function", "type"}, st.Kind)
	})
}

// camel is the sqlc name of a registry name: activity_grid → ActivityGrid.
func camel(s string) string {
	var b strings.Builder
	for w := range strings.SplitSeq(s, "_") {
		if w != "" {
			b.WriteString(strings.ToUpper(w[:1]) + w[1:])
		}
	}
	return b.String()
}
