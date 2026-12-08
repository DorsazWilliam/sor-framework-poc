package main

import (
	"bytes"
	"context"
	"embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/jackc/pgx/v5/pgxpool"
)

// docsPage is the documentation site (SPEC §3 `sor docs`): one HTML page; its script derives every page from the data
// that replaces /*DATA*/null. Its fonts replace /*FONTS*/, so the file needs nothing else.
//
//go:embed docs.html
var docsPage []byte

//go:embed fonts/*.woff2
var docsFonts embed.FS

// fontFaces is the @font-face of Geist and Geist Mono, each a variable font inlined.
func fontFaces() []byte {
	var b bytes.Buffer
	for _, f := range [][2]string{{"Geist", "Geist-Variable.woff2"}, {"Geist Mono", "GeistMono-Variable.woff2"}} {
		data, _ := docsFonts.ReadFile("fonts/" + f[1])
		fmt.Fprintf(&b, "@font-face{font-family:%q;src:url(data:font/woff2;base64,%s) format(\"woff2\");font-weight:100 900;font-display:swap}\n",
			f[0], base64.StdEncoding.EncodeToString(data))
	}
	return b.Bytes()
}

// docsData is what the site reads: the registry as the kernel serves it, the declarations the meta does not carry and
// the groups of the database.
type docsData struct {
	Meta      kernel.Meta         `json:"meta"`
	Places    map[string]string   `json:"places"` // subject that declares each table, <place>/<name>
	Jobs      []docsJob           `json:"jobs"`
	Reactions map[string][]string `json:"reactions"` // job kinds a command inserts at its commit, by command
	OnInsert  map[string][]string `json:"on_insert"` // job kinds inserted for each row inserted in a table, by table
	Effects   map[string]string   `json:"effects"`   // description of each effect statement, by query
	Principal string              `json:"principal"` // description of the query that resolves principals and their reaches
	Roles     []docsRole          `json:"roles"`
}

type docsJob struct {
	Kind   string `json:"kind"`
	As     string `json:"as,omitempty"`
	Every  string `json:"every,omitempty"`
	Unique bool   `json:"unique,omitempty"`
}

// docsRole is a group: the permissions it grants and the extents of the team reach it grants (user_group_team).
type docsRole struct {
	Name        string   `json:"name"`
	Admin       bool     `json:"admin"`
	Permissions []string `json:"permissions"`
	Team        []string `json:"team"`
}

// docs writes the documentation site to path.
func docs(ctx context.Context, path string) error {
	k, pool, err := boot(ctx)
	if err != nil {
		return err
	}
	defer pool.Close()
	d := docsData{Meta: k.Meta, Places: map[string]string{}, Reactions: k.Reactions, OnInsert: k.OnInserts, Effects: map[string]string{},
		Jobs: []docsJob{}}
	for name, t := range k.Tables {
		d.Places[name] = t.DeclaredBy
	}
	for _, j := range k.Jobs {
		dj := docsJob{Kind: j.Kind, As: j.As, Unique: j.Unique}
		if j.Every > 0 {
			dj.Every = j.Every.String()
		}
		d.Jobs = append(d.Jobs, dj)
	}
	for _, c := range k.Meta.Commands {
		for _, e := range c.Effects {
			if q := k.Queries[e.Query]; q != nil {
				d.Effects[e.Query] = q.Description
			}
		}
	}
	if q := k.Queries["Principal"]; q != nil {
		d.Principal = q.Description
	}
	if d.Roles, err = roles(ctx, pool); err != nil {
		return err
	}
	b, err := json.Marshal(d)
	if err != nil {
		return err
	}
	b = bytes.ReplaceAll(b, []byte("</"), []byte(`<\/`))
	page := bytes.Replace(bytes.Replace(docsPage, []byte("/*FONTS*/"), fontFaces(), 1), []byte("/*DATA*/null"), b, 1)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, page, 0o644)
}

// roles reads the groups, their permissions and the team extents they grant.
func roles(ctx context.Context, pool *pgxpool.Pool) ([]docsRole, error) {
	rows, err := pool.Query(ctx, `
select g.name, g.admin,
       array(select p.permission::text from user_group_permission p where p.user_group_id = g.id order by p.permission),
       array(select t.team::text from user_group_team t where t.user_group_id = g.id order by t.team)
from user_group g order by g.admin desc, g.name`)
	if err != nil {
		return nil, err
	}
	out := []docsRole{}
	for rows.Next() {
		var r docsRole
		if err := rows.Scan(&r.Name, &r.Admin, &r.Permissions, &r.Team); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}
