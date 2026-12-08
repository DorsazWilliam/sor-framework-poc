package kernel

import (
	"encoding/json"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"unicode"
)

// Query is a query of the sqlc manifest with its annotations.
type Query struct {
	Name        string // sqlc name
	Text        string
	Cmd         string
	Params      []string // param names, index = $n - 1
	ParamNull   []bool   // per param: sqlc.narg
	NotNull     []bool   // per output column, from sqlc
	Anchor      *AnchorDecl
	AnchorNone  bool
	Permission  string
	Source      *Source // @source <kind> <query>
	Description string
	File        string
}

type manifest struct {
	Queries []struct {
		Text   string `json:"text"`
		Name   string `json:"name"`
		Cmd    string `json:"cmd"`
		Params []struct {
			Number int `json:"number"`
			Column struct {
				Name    string `json:"name"`
				NotNull bool   `json:"not_null"`
			} `json:"column"`
		} `json:"params"`
		Columns []struct {
			NotNull bool `json:"not_null"`
		} `json:"columns"`
		Comments []string `json:"comments"`
		Filename string   `json:"filename"`
	} `json:"queries"`
}

// kernel params are bound by the kernel, never by the caller.
var kernelParams = map[string]bool{"reach": true, "self": true, "ids": true, "locked": true}

func parseManifest(data []byte) (map[string]*Query, []string, error) {
	var m manifest
	if err := json.Unmarshal(data, &m); err != nil {
		return nil, nil, fmt.Errorf("manifest: %w", err)
	}
	qs := map[string]*Query{}
	var problems []string
	for _, mq := range m.Queries {
		q := &Query{Name: mq.Name, Text: mq.Text, Cmd: mq.Cmd, File: mq.Filename}
		for _, p := range mq.Params {
			for len(q.Params) < p.Number {
				q.Params = append(q.Params, "")
				q.ParamNull = append(q.ParamNull, true)
			}
			q.Params[p.Number-1] = p.Column.Name
			q.ParamNull[p.Number-1] = !p.Column.NotNull
		}
		for _, c := range mq.Columns {
			q.NotNull = append(q.NotNull, c.NotNull)
		}
		var desc []string
		for _, line := range mq.Comments {
			f := strings.Fields(line)
			switch {
			case len(f) == 2 && f[0] == "@anchor" && f[1] == "none":
				q.AnchorNone = true
			case len(f) == 3 && f[0] == "@anchor":
				q.Anchor = &AnchorDecl{f[1], f[2]}
			case len(f) == 2 && f[0] == "@permission":
				q.Permission = f[1]
			case len(f) > 2 && f[0] == "@source":
				query := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(line), "@source"))
				q.Source = &Source{Kind: f[1], Query: strings.TrimSpace(strings.TrimPrefix(query, f[1]))}
			case len(f) > 0 && strings.HasPrefix(f[0], "@"):
				problems = append(problems, fmt.Sprintf("query %s: malformed annotation %q", q.Name, strings.TrimSpace(line)))
			default:
				desc = append(desc, strings.TrimSpace(line))
			}
		}
		q.Description = strings.TrimSpace(strings.Join(desc, " "))
		if qs[q.Name] != nil {
			problems = append(problems, fmt.Sprintf("query %s declared twice", q.Name))
		}
		qs[q.Name] = q
	}
	return qs, problems, nil
}

func (q *Query) isView() bool { return q.Cmd == ":many" || q.Cmd == ":one" }

// snake converts a sqlc name to a registry name: ActivityGrid → activity_grid.
func snake(s string) string {
	var b strings.Builder
	for i, r := range s {
		if unicode.IsUpper(r) {
			if i > 0 {
				b.WriteByte('_')
			}
			r = unicode.ToLower(r)
		}
		b.WriteRune(r)
	}
	return b.String()
}

var permissionEnum = regexp.MustCompile(`(?is)create\s+type\s+(?:public\.)?permission\s+as\s+enum\s*\(([^)]*)\)`)

// schemaPermissions reads the permissions: the values of enum permission in the schemas of the subjects.
func schemaPermissions(subjects []Subject) []string {
	var permissions []string
	for _, sub := range subjects {
		for _, g := range permissionEnum.FindAllStringSubmatch(sub.Schema(), -1) {
			for v := range strings.SplitSeq(g[1], ",") {
				permissions = append(permissions, strings.Trim(strings.TrimSpace(v), "'"))
			}
		}
	}
	return permissions
}

// Static is the registry known without a database: declarations and manifest.
type Static struct {
	*Registry
	Subjects    []Subject // in schema order
	Queries     map[string]*Query
	Permissions []string
	problems    []string
	stmts       map[string][]statement // by subject key
	creator     map[string]string      // name created → subject key
}

// Load registers Core then the subjects, by place then by name, then the kernel's screens; it orders the subjects in
// schema order, which fails on a cycle, and parses the manifest.
func Load(manifestJSON []byte, subjects ...Subject) (*Static, error) {
	subjects = append([]Subject{Core}, subjects...)
	slices.SortStableFunc(subjects, func(x, y Subject) int {
		if d := slices.Index(places, x.Place) - slices.Index(places, y.Place); d != 0 {
			return d
		}
		return strings.Compare(x.Name, y.Name)
	})
	r := newRegistry()
	for _, sub := range subjects {
		if sub.Register != nil {
			r.subject = sub.key()
			sub.Register(r)
		}
	}
	r.subject = Core.key()
	system(r)
	stmts, creator := sqlOf(subjects)
	subjects, problems := order(subjects, r.Tables, stmts, creator)
	if len(problems) > 0 {
		return nil, fmt.Errorf("schema order: %s", strings.Join(problems, "; "))
	}
	qs, problems, err := parseManifest(manifestJSON)
	if err != nil {
		return nil, err
	}
	return &Static{Registry: r, Subjects: subjects, Queries: qs, Permissions: schemaPermissions(subjects), problems: problems, stmts: stmts,
		creator: creator}, nil
}

// CheckStatic lists the violations visible without a database. labels is labels/fr.json, or nil.
func (s *Static) CheckStatic(labels map[string]string) []string {
	p := slices.Clone(s.problems)
	permission := func(where, what, f string) {
		switch {
		case f == "":
			p = append(p, fmt.Sprintf("%s: missing %s (a value of enum permission, or any)", where, what))
		case f != Any && !slices.Contains(s.Permissions, f):
			p = append(p, fmt.Sprintf("%s: permission %q is not a value of enum permission", where, f))
		}
	}
	used := map[string]bool{} // the :exec queries referenced by commands
	for _, c := range s.Commands {
		for _, e := range c.Effects {
			used[e] = true
		}
	}
	for _, name := range sortedKeys(s.Queries) {
		q := s.Queries[name]
		if !q.isView() {
			if !used[name] {
				p = append(p, fmt.Sprintf("query %s: :exec query referenced by no command", name))
			}
			continue
		}
		if name == principalQuery {
			continue
		}
		switch {
		case q.Anchor == nil && !q.AnchorNone:
			p = append(p, fmt.Sprintf("query %s: missing @anchor (@anchor <column> <reach> or @anchor none)", name))
		case q.Anchor != nil && !slices.Contains(q.Params, "reach"):
			p = append(p, fmt.Sprintf("query %s: anchored on %s but has no @reach param", name, q.Anchor.Column))
		}
		permission("query "+name, "@permission", q.Permission)
		if s := q.Source; s != nil {
			if sourceKinds[s.Kind] == nil {
				p = append(p, fmt.Sprintf("query %s: @source %s is not a kind of source (trace, traces, metrics, logs)", name, s.Kind))
			}
			if !slices.Contains(q.Params, "source") {
				p = append(p, fmt.Sprintf("query %s: @source without a param @source", name))
			}
			for _, m := range placeholder.FindAllStringSubmatch(s.Query, -1) {
				if !slices.Contains(q.Params, m[1]) {
					p = append(p, fmt.Sprintf("query %s: @source names ${%s}, which is not a param", name, m[1]))
				}
			}
		}
	}
	for _, c := range s.Commands {
		for _, e := range c.Effects {
			if q := s.Queries[e]; q == nil {
				p = append(p, fmt.Sprintf("command %s: effect query %s is not in the manifest", c.Name, e))
			} else if q.isView() {
				p = append(p, fmt.Sprintf("command %s: effect query %s is %s, not :exec", c.Name, e, q.Cmd))
			}
		}
		if c.Permission != nil || c.On == "" {
			permission("command "+c.Name, "Permission", deref(c.Permission))
		}
		if c.On == "" && !c.Rootless && c.Run == nil {
			p = append(p, fmt.Sprintf("command %s: needs On(table) or Rootless()", c.Name))
		}
		if c.On != "" && s.Tables[c.On] == nil {
			p = append(p, fmt.Sprintf("command %s: table %s is not declared", c.Name, c.On))
		}
	}
	for _, name := range s.tableSeq {
		t := s.Tables[name]
		permission("table "+name, "Read", t.Read)
		permission("table "+name, "Write", t.Write)
	}
	if labels != nil {
		for _, k := range s.labelKeys() {
			if labels[k] == "" {
				p = append(p, fmt.Sprintf("labels/fr.json: missing %q", k))
			}
		}
	}
	return p
}

// labelKeys are the registry keys that need a label.
func (s *Static) labelKeys() []string {
	keys := map[string]bool{}
	for _, name := range s.tableSeq {
		t := s.Tables[name]
		keys["t."+name] = true
		keys["v."+name] = true
		if !t.NoCRUD {
			keys["cmd."+name+".create"] = true
			if !t.AppendOnly {
				keys["cmd."+name+".update"] = true
				keys["cmd."+name+".delete"] = true
			}
		}
		if t.Group != "" {
			keys["g."+t.Group] = true
		}
	}
	for name, q := range s.Queries {
		if q.isView() && name != principalQuery {
			keys["v."+viewName(name)] = true
		}
	}
	for _, c := range s.Commands {
		keys["cmd."+c.Name] = true
	}
	for _, acts := range s.Actions {
		for _, conds := range acts {
			for _, c := range conds {
				keys["cond."+c] = true
			}
		}
	}
	for _, f := range s.Permissions {
		keys["permission."+f] = true
	}
	var walk func([]Screen)
	walk = func(ss []Screen) {
		for _, sc := range ss {
			if sc.Table == "" {
				keys["s."+sc.ID] = true
			}
			if sc.Group != "" {
				keys["g."+sc.Group] = true
			}
			for _, t := range sc.Tiles {
				keys[t.Title] = true
			}
			walk(sc.Children)
		}
	}
	walk(s.Screens)
	return sortedKeys(keys)
}

// viewName is the registry name of a view query; <T>Lookup replaces t.lookup.
func viewName(sqlcName string) string {
	n := snake(sqlcName)
	if t, ok := strings.CutSuffix(n, "_lookup"); ok {
		return t + ".lookup"
	}
	return n
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func sortedKeys[V any](m map[string]V) []string {
	ks := make([]string, 0, len(m))
	for k := range m {
		ks = append(ks, k)
	}
	slices.Sort(ks)
	return ks
}
