package kernel

import (
	"encoding/json"
	"slices"

	"github.com/danielgtaylor/huma/v2"
)

// The JSON contract of GET /api/meta (SPEC §13).

type Col struct {
	Name        string `json:"name"`
	Type        string `json:"type"`
	Format      string `json:"format" enum:",min,tod,pct,coef,money"`
	Nullable    bool   `json:"nullable"`
	Ref         string `json:"ref,omitempty"`
	Enum        string `json:"enum,omitempty"`
	Link        string `json:"link,omitempty" doc:"Screen a value of the column opens, as its param of the same name"`
	Description string `json:"description,omitempty"`
	required    bool
}

type TableCol struct {
	Col
	Guarded    bool   `json:"guarded"`
	Stamp      string `json:"stamp,omitempty" doc:"Command whose stamp the column is: it sets it, the commands that clear its stamps reset it, no other command writes it"`
	HasDefault bool   `json:"has_default"`
	generated  bool
	def        string // default expression
}

type Table struct {
	Name        string              `json:"name"`
	Root        string              `json:"root"`
	ChildFK     string              `json:"child_fk,omitempty"`
	Under       string              `json:"under,omitempty"`
	Anchor      *AnchorDecl         `json:"anchor,omitempty"`
	Read        string              `json:"read"`
	Write       string              `json:"write"`
	Label       string              `json:"label"`
	Subject     string              `json:"subject" doc:"Column that says what a row is about"`
	CRUD        bool                `json:"crud"`
	Columns     []TableCol          `json:"columns"`
	Conditions  []string            `json:"conditions"`
	Sources     map[string][]string `json:"condition_sources" doc:"Roots each condition reads, by condition: the relations Postgres reads for it in the projection"`
	Actions     map[string][]string `json:"actions"`
	Upstream    []string            `json:"upstream" doc:"Of a root: the roots upstream of it in the root graph, which its aggregate's SQL references or reads, and the root it is under"`
	Description string              `json:"description,omitempty"`

	decl     *TableDecl
	root     *Table
	source   string // projection view, or the table itself
	children []*Table
}

type View struct {
	Name        string      `json:"name"`
	Params      []Col       `json:"params"`
	Columns     []Col       `json:"columns"`
	Roots       []string    `json:"roots"`
	Permission  string      `json:"permission"`
	Anchor      *AnchorDecl `json:"anchor,omitempty"`
	Subject     string      `json:"subject" doc:"Subject whose file writes the view, <place>/<name>; a generic view, the subject declaring its table"`
	Owner       string      `json:"owner,omitempty" doc:"Root whose aggregate's rows the view lists, one row per row; empty when its row is no aggregate's"`
	Description string      `json:"description,omitempty"`

	sql     string
	params  []string            // by $n
	actions map[string][]string // actions of its roots whose conditions are columns of the view
	history bool
	source  *Source // where @source is read
	in, out *huma.Schema
}

type Command struct {
	Name        string        `json:"name"`
	Table       string        `json:"table"`
	Kind        string        `json:"kind" enum:"create,update,delete,custom,run"`
	IDs         bool          `json:"ids" doc:"Takes the ids of rows"`
	Rootless    bool          `json:"rootless"`
	Input       []Col         `json:"input"`
	When        string        `json:"when,omitempty"`
	Ensure      string        `json:"ensure,omitempty"`
	Reach       string        `json:"reach,omitempty"`
	Permission  string        `json:"permission"`
	Effects     []EffectWrite `json:"effects" doc:"What each statement of its effect writes, in order"`
	Stamps      []StampDecl   `json:"stamps" doc:"The stamps it sets"`
	Clears      string        `json:"clears,omitempty" doc:"The command whose stamps it clears"`
	Description string        `json:"description,omitempty"`

	table   *Table
	ensureT *Table // table whose touched roots Ensure reads
	ensureA string
	effects []*effect
	run     *RunDecl
	in      *huma.Schema
}

type Meta struct {
	Version     string              `json:"version" doc:"Fingerprint of the registry"`
	Tables      []*Table            `json:"tables"`
	Views       []*View             `json:"views"`
	Commands    []*Command          `json:"commands"`
	Screens     []Screen            `json:"screens"`
	Enums       map[string][]string `json:"enums"`
	Permissions []string            `json:"permissions"`
	Groups      []string            `json:"groups"`
	Icons       map[string]string   `json:"group_icons" doc:"Icon of a group, by group"`
}

// Permitted is the registry served to p (GET /api/meta, MCP): the views and commands its permissions permit,
// the tables it reads or those commands act on (with their roots), the screens left with a view.
func (k *Kernel) Permitted(p *Principal) Meta {
	m := k.Meta
	m.Views = slices.DeleteFunc(slices.Clone(m.Views), func(v *View) bool { return p.can(v.Permission) != nil })
	m.Commands = slices.DeleteFunc(slices.Clone(m.Commands), func(c *Command) bool { return p.can(c.Permission) != nil })
	used := map[*Table]bool{}
	for _, c := range m.Commands {
		if c.table != nil {
			used[c.table], used[c.table.root] = true, true
		}
	}
	m.Tables = slices.DeleteFunc(slices.Clone(m.Tables), func(t *Table) bool { return !used[t] && p.can(t.Read) != nil })
	m.Screens = permittedScreens(m.Screens, m.Views, m.Commands)
	m.Groups = slices.DeleteFunc(slices.Clone(m.Groups), func(g string) bool {
		return !slices.ContainsFunc(m.Screens, func(s Screen) bool { return s.Group == g })
	})
	m.Icons = map[string]string{}
	for _, g := range m.Groups {
		if i, ok := k.Meta.Icons[g]; ok {
			m.Icons[g] = i
		}
	}
	return m
}

// permittedScreens keeps the screens with a permitted view or tile, their permitted views, tiles and commands.
func permittedScreens(ss []Screen, views []*View, commands []*Command) []Screen {
	out := []Screen{}
	view := func(n string) bool { return slices.ContainsFunc(views, func(v *View) bool { return v.Name == n }) }
	for _, s := range ss {
		s.Views = slices.DeleteFunc(slices.Clone(s.Views), func(n string) bool { return !view(n) })
		s.Tiles = slices.DeleteFunc(slices.Clone(s.Tiles), func(t Tile) bool { return !view(t.View) })
		s.Commands = slices.DeleteFunc(slices.Clone(s.Commands), func(n string) bool {
			return !slices.ContainsFunc(commands, func(c *Command) bool { return c.Name == n })
		})
		if len(s.Views)+len(s.Tiles) > 0 {
			s.Children = permittedScreens(s.Children, views, commands)
			out = append(out, s)
		}
	}
	return out
}

// Me is the JSON of GET /api/me.
type Me struct {
	ID          int64              `json:"id"`
	Self        int64              `json:"self" doc:"The effective identity: the human an agent acts for"`
	Name        string             `json:"name"`
	Kind        string             `json:"kind"`
	Lang        string             `json:"lang" enum:"fr,de,en"`
	Permissions []string           `json:"permissions"`
	Reach       map[string][]int64 `json:"reach"`
	For         *MeFor             `json:"for,omitempty"`
}

type MeFor struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

// Problem is an RFC 9457 error body extended with the kernel codes.
type Problem struct {
	Status     int            `json:"status"`
	Title      string         `json:"title"`
	Code       string         `json:"code" enum:"unauthenticated,forbidden,not_found,rejected,constraint,invalid,internal"`
	Detail     string         `json:"detail,omitempty"`
	Permission string         `json:"permission,omitempty"`
	Action     string         `json:"action,omitempty"`
	Rejected   []Rejected     `json:"rejected,omitempty"`
	Constraint string         `json:"constraint,omitempty"`
	Errors     []ProblemError `json:"errors,omitempty"`
}

type Rejected struct {
	ID         int64           `json:"id"`
	Conditions []string        `json:"conditions"`
	Row        json.RawMessage `json:"row"`
}

type ProblemError struct {
	Message  string `json:"message"`
	Location string `json:"location,omitempty"`
	Value    any    `json:"value,omitempty"`
}

func (p *Problem) Error() string {
	if p.Detail != "" {
		return p.Code + ": " + p.Detail
	}
	return p.Code
}

func problem(status int, code, detail string) *Problem {
	titles := map[int]string{401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 422: "Unprocessable Entity"}
	return &Problem{Status: status, Title: titles[status], Code: code, Detail: detail}
}

// Result is the body of a successful command.
type Result struct {
	Call    string    `json:"call" format:"uuid" doc:"The e of the live keys of the command"`
	Changed []Changed `json:"changed"`
	IDs     []int64   `json:"ids"`
	Run     *int64    `json:"run,omitempty"`
}

type Changed struct {
	Table string  `json:"table"`
	IDs   []int64 `json:"ids"`
}
