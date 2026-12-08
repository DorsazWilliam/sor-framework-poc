package kernel

import (
	"context"
	"encoding/json"
	"slices"
	"time"

	"github.com/danielgtaylor/huma/v2"
)

// TableDecl is what the declarations say about a table beyond the SQL.
type TableDecl struct {
	Name       string
	DeclaredBy string // the subject that declares it first, <place>/<name>
	ChildOf    string // root table; "" = the table is a root
	ChildFK    string
	Under      string
	Anchor     *AnchorDecl
	Read       string
	Write      string
	Guarded    []string
	Label      string
	Subject    string // the column that says what a row is about; "" = its label
	AppendOnly bool
	NoCRUD     bool
	Group      string // nav group of its generic screen; "" = none
	Icon       string // icon of its generic screen
}

// AnchorDecl ties rows to a named reach of the principal.
type AnchorDecl struct {
	Column string `json:"column"`
	Reach  string `json:"reach"`
}

// CommandDecl declares a command.
type CommandDecl struct {
	Name       string
	On         string
	Rootless   bool
	When       string
	Ensure     string
	Effects    []string
	Permission *string // nil = the Write permission of its table
	Reach      string
	Run        *RunDecl
	Stamps     []StampDecl // the stamps it sets
	Clears     string      // the command whose stamps it clears
}

// StampDecl is a stamp (MODEL §1): columns of a table that a decision sets, written by its command alone and by the
// commands that clear it (SPEC §6). A stamp is the only write of an aggregate on another one.
type StampDecl struct {
	Table   string   `json:"table"`
	Columns []string `json:"columns"`
}

// RunDecl makes a command a run: perRoot executed for every row of candidates.
type RunDecl struct {
	Candidates string
	PerRoot    string
}

// JobDecl declares a job kind.
type JobDecl struct {
	Kind   string
	Fn     JobFunc
	As     string
	Every  time.Duration
	Unique bool
}

// ArchiveDecl declares that the partitions of an append-only table older than Hot become Parquet files, kept for Retain
// (SPEC §9 Archive). The table is partitioned by week on an instant and has the columns root_table and root_id: the rows
// of a file are sorted by root, then by Order, and each file covers a range of roots.
type ArchiveDecl struct {
	Table  string
	Hot    string // a Postgres interval; the tenant setting sor.<table>_hot replaces it
	Retain string // a Postgres interval; the tenant setting sor.<table>_retain replaces it
	Order  []string
}

// BudgetDecl is a performance budget of SPEC §23 as data (§26): the p95 over one hour of the histogram, for each of the
// registry keys Names, is held to MS milliseconds.
type BudgetDecl struct {
	ID        string
	MS        float64
	Histogram string // browser, command, view or job
	Names     []string
}

// Job is one execution of a job kind.
type Job struct {
	Kind     string          `json:"kind"`
	Args     json.RawMessage `json:"args"`     // ReactionArgs for a reaction; null for a periodic job
	Subjects []string        `json:"subjects"` // As(subject), or the subjects of the command that inserted it
	// Principal is resolved from Subjects before the job runs; nil without subjects.
	Principal *Principal `json:"-"`
}

// JobFunc runs a job; it calls views and commands through k as job.Principal. An error retries the job.
type JobFunc func(ctx context.Context, k *Kernel, job Job) error

// Screen is a node of the UI tree (SPEC §19).
type Screen struct {
	ID        string            `json:"id"`
	Group     string            `json:"group"`
	Icon      string            `json:"icon,omitempty" doc:"Name of a Fluent icon"`
	Views     []string          `json:"views"`
	Defaults  map[string]string `json:"defaults"`
	Table     string            `json:"table,omitempty"`
	Commands  []string          `json:"commands"`
	Wrap      *Wrap             `json:"wrap,omitempty"`
	Children  []Screen          `json:"children"`
	Link      map[string]string `json:"link,omitempty"`
	Component string            `json:"component,omitempty"`
	Tiles     []Tile            `json:"tiles"`
}

// Tile is a wrapped view drawn on a screen (SPEC §20 Dashboard): the first group of its wrap is the axis, the second the series.
type Tile struct {
	Title      string            `json:"title" doc:"Label key, else the text"`
	View       string            `json:"view"`
	Params     map[string]string `json:"params,omitempty"`
	Wrap       *Wrap             `json:"wrap,omitempty"`
	Form       string            `json:"form" enum:"number,bar,line,donut,progress,heatmap,table"`
	Stacked    bool              `json:"stacked,omitempty"`
	Horizontal bool              `json:"horizontal,omitempty"`
	Target     bool              `json:"target,omitempty" doc:"Its last series is a target (hours due, a budget)"`
	Span       int               `json:"span,omitempty" enum:"1,2,3,4" doc:"Width, over 4 columns"`
	Link       string            `json:"link,omitempty" doc:"Screen opened on click"`
}

// Wrap is the filter, sort, group, aggregate and page applied around a view.
type Wrap struct {
	Filter []Filter  `json:"filter,omitempty"`
	Sort   []Sort    `json:"sort,omitempty"`
	Group  []GroupBy `json:"group,omitempty"`
	Agg    []Agg     `json:"agg,omitempty"`
	Limit  int       `json:"limit,omitempty"`
	Offset int       `json:"offset,omitempty"`
}

// GroupBy is a group of a wrap: a column, or a date column by period ({col, by}), output as <col>_<by>.
type GroupBy struct {
	Col string `json:"col"`
	By  string `json:"by,omitempty"`
}

// Name is the output column of the group.
func (g GroupBy) Name() string {
	if g.By == "" {
		return g.Col
	}
	return g.Col + "_" + g.By
}

// MarshalJSON writes a column as its name.
func (g GroupBy) MarshalJSON() ([]byte, error) {
	if g.By == "" {
		return json.Marshal(g.Col)
	}
	type plain GroupBy
	return json.Marshal(plain(g))
}

func (g *GroupBy) UnmarshalJSON(b []byte) error {
	if json.Unmarshal(b, &g.Col) == nil {
		g.By = ""
		return nil
	}
	type plain GroupBy
	return json.Unmarshal(b, (*plain)(g))
}

// Schema is that of a column or of a column by period (SPEC §13).
func (GroupBy) Schema(huma.Registry) *huma.Schema {
	col := &huma.Schema{Type: huma.TypeString}
	return groupSchema(col, col)
}

var periods = []string{"day", "week", "month", "year"}

// groupSchema is col, or {col: date, by: period}; without date column, col.
func groupSchema(col, date *huma.Schema) *huma.Schema {
	if date == nil {
		return col
	}
	return &huma.Schema{OneOf: []*huma.Schema{col, object(map[string]*huma.Schema{"col": date, "by": enumOf(periods...)}, []string{"col", "by"})}}
}

// Filter is a condition on a column, or an action: the rows where every condition of the action is true.
type Filter struct {
	Col    string `json:"col,omitempty"`
	Op     string `json:"op,omitempty"`
	Value  any    `json:"value,omitempty"`
	Action string `json:"action,omitempty"`
}

// Schema is that of a filter on a column or by an action (SPEC §7).
func (Filter) Schema(huma.Registry) *huma.Schema {
	return filterSchema(&huma.Schema{Type: huma.TypeString})
}

func filterSchema(col *huma.Schema) *huma.Schema {
	return &huma.Schema{OneOf: []*huma.Schema{
		object(map[string]*huma.Schema{"col": col, "op": enumOf("eq", "ne", "lt", "le", "gt", "ge", "in", "contains", "null", "notnull"), "value": {}},
			[]string{"col", "op"}),
		object(map[string]*huma.Schema{"action": {Type: huma.TypeString}}, []string{"action"}),
	}}
}

type Sort struct {
	Col string `json:"col"`
	Dir string `json:"dir" enum:"asc,desc"`
}

type Agg struct {
	Col string `json:"col"`
	Fn  string `json:"fn" enum:"sum,count,min,max,avg"`
}

// Sum is the sum of each column, the totals of a screen's wrap.
func Sum(cols ...string) []Agg {
	aggs := make([]Agg, len(cols))
	for i, c := range cols {
		aggs[i] = Agg{Col: c, Fn: "sum"}
	}
	return aggs
}

// Registry collects the declarations of all subjects.
type Registry struct {
	Tables    map[string]*TableDecl
	tableSeq  []string
	Actions   map[string]map[string][]string // table → action → conditions
	Commands  []*CommandDecl
	Jobs      []*JobDecl
	Archives  []*ArchiveDecl
	Budgets   []*BudgetDecl
	Reactions map[string][]string // command → job kinds
	OnInserts map[string][]string // table → job kinds, a job per inserted row
	Screens   []Screen
	Refs      map[string]string // column name → referenced table, for columns that are not foreign keys
	Links     map[string]string // column name → screen its value opens
	Icons     map[string]string // screen group → its icon
	NavOrder  []string          // screen ids in the order of the navigation
	Outs      map[string]OutFunc
	subject   string // the subject registering, <place>/<name>
}

func newRegistry() *Registry {
	return &Registry{Tables: map[string]*TableDecl{}, Actions: map[string]map[string][]string{}, Reactions: map[string][]string{},
		OnInserts: map[string][]string{}, Refs: map[string]string{}, Links: map[string]string{}, Icons: map[string]string{},
		Outs: map[string]OutFunc{}}
}

// Ref gives every column named column a reference to table, like a foreign key column (stamps such as
// principal_id that carry no FK).
func (r *Registry) Ref(column, table string) { r.Refs[column] = table }

// Link makes a value of every column named column open screen, as its param of the same name (a call opens its trace).
func (r *Registry) Link(column, screen string) { r.Links[column] = screen }

// Budget declares the budget id: the p95 over one hour of histogram (browser, command, view or job) for each registry key
// of names stays within ms milliseconds.
func (r *Registry) Budget(id string, ms float64, histogram string, names ...string) {
	r.Budgets = append(r.Budgets, &BudgetDecl{ID: id, MS: ms, Histogram: histogram, Names: names})
}

type TableOpt func(*TableDecl)

// Table declares a table; declaring it again adds options.
func (r *Registry) Table(name string, opts ...TableOpt) {
	t := r.Tables[name]
	if t == nil {
		t = &TableDecl{Name: name, DeclaredBy: r.subject}
		r.Tables[name] = t
		r.tableSeq = append(r.tableSeq, name)
	}
	for _, o := range opts {
		o(t)
	}
}

func ChildOf(root, fk string) TableOpt { return func(t *TableDecl) { t.ChildOf, t.ChildFK = root, fk } }
func Under(root string) TableOpt       { return func(t *TableDecl) { t.Under = root } }
func Anchor(column, reach string) TableOpt {
	return func(t *TableDecl) { t.Anchor = &AnchorDecl{column, reach} }
}

// Any is the permission of every authenticated principal, said explicitly: nothing is open by default.
const Any = "any"

func Read(permission string) TableOpt  { return func(t *TableDecl) { t.Read = permission } }
func Write(permission string) TableOpt { return func(t *TableDecl) { t.Write = permission } }
func Guarded(columns ...string) TableOpt {
	return func(t *TableDecl) { t.Guarded = append(t.Guarded, columns...) }
}
func Label(column string) TableOpt { return func(t *TableDecl) { t.Label = column } }
func AppendOnly() TableOpt         { return func(t *TableDecl) { t.AppendOnly = true } }
func NoCRUD() TableOpt             { return func(t *TableDecl) { t.NoCRUD = true } }

// SubjectColumn names the column that says what a row is about (a reading order puts it after the person, in bold); by
// default the label.
func SubjectColumn(column string) TableOpt { return func(t *TableDecl) { t.Subject = column } }

// Group gives the table a generic screen in a nav group (SPEC §6 `Screen(group)`; renamed because Screen is the type of §19).
func Group(group string) TableOpt { return func(t *TableDecl) { t.Group = group } }

// Icon is the icon (a Fluent icon name) of the generic screen of the table.
func Icon(name string) TableOpt { return func(t *TableDecl) { t.Icon = name } }

// Action declares an action of a table as the AND of conditions of its projection.
func (r *Registry) Action(table, name string, conditions ...string) {
	if r.Actions[table] == nil {
		r.Actions[table] = map[string][]string{}
	}
	r.Actions[table][name] = conditions
}

type CommandOpt func(*CommandDecl)

// Command declares a command; declaring it again adds options.
func (r *Registry) Command(name string, opts ...CommandOpt) {
	i := slices.IndexFunc(r.Commands, func(c *CommandDecl) bool { return c.Name == name })
	if i < 0 {
		r.Commands, i = append(r.Commands, &CommandDecl{Name: name}), len(r.Commands)
	}
	for _, o := range opts {
		o(r.Commands[i])
	}
}

func On(table string) CommandOpt      { return func(c *CommandDecl) { c.On = table } }
func Rootless() CommandOpt            { return func(c *CommandDecl) { c.Rootless = true } }
func When(action string) CommandOpt   { return func(c *CommandDecl) { c.When = action } }
func Ensure(action string) CommandOpt { return func(c *CommandDecl) { c.Ensure = action } }
func Effect(queries ...string) CommandOpt {
	return func(c *CommandDecl) { c.Effects = append(c.Effects, queries...) }
}
func Permission(permission string) CommandOpt {
	return func(c *CommandDecl) { c.Permission = &permission }
}
func Reach(name string) CommandOpt { return func(c *CommandDecl) { c.Reach = name } }

// Stamps declares that the command sets the stamp columns of table: it alone sets them, the commands that Clears it
// reset them. The columns leave the generic CRUD, as Guarded.
func Stamps(table string, columns ...string) CommandOpt {
	return func(c *CommandDecl) { c.Stamps = append(c.Stamps, StampDecl{table, columns}) }
}

// Clears declares that the command resets the stamps of command.
func Clears(command string) CommandOpt { return func(c *CommandDecl) { c.Clears = command } }

// Run declares a run: perRootCommand executed for each row of candidatesView.
func (r *Registry) Run(name, candidatesView, perRootCommand string, opts ...CommandOpt) {
	r.Command(name, append([]CommandOpt{func(c *CommandDecl) { c.Run = &RunDecl{candidatesView, perRootCommand} }}, opts...)...)
}

type JobOpt func(*JobDecl)

// Job declares a job kind.
func (r *Registry) Job(kind string, fn JobFunc, opts ...JobOpt) {
	j := &JobDecl{Kind: kind, Fn: fn}
	for _, o := range opts {
		o(j)
	}
	r.Jobs = append(r.Jobs, j)
}

func As(subject string) JobOpt     { return func(j *JobDecl) { j.As = subject } }
func Every(d time.Duration) JobOpt { return func(j *JobDecl) { j.Every = d } }
func Unique() JobOpt               { return func(j *JobDecl) { j.Unique = true } }

// Archive declares the archive of table: its partitions older than hot become Parquet files sorted by root then by
// order, kept for retain (Postgres intervals).
func (r *Registry) Archive(table, hot, retain string, order ...string) {
	r.Archives = append(r.Archives, &ArchiveDecl{Table: table, Hot: hot, Retain: retain, Order: order})
}

// Reaction inserts a job of jobKind when command commits.
func (r *Registry) Reaction(command, jobKind string) {
	r.Reactions[command] = append(r.Reactions[command], jobKind)
}

// OnInsert inserts a job of jobKind for every row a command inserts in table, at its commit (as Reaction).
func (r *Registry) OnInsert(table, jobKind string) {
	r.OnInserts[table] = append(r.OnInserts[table], jobKind)
}

// Screen declares a screen.
func (r *Registry) Screen(s Screen) { r.Screens = append(r.Screens, s) }

// GroupIcon gives a group of screens its icon (the destination of a navigation rail, SPEC §20 Looks).
func (r *Registry) GroupIcon(group, icon string) { r.Icons[group] = icon }

// Nav orders the screens of the navigation (SPEC §19): the declared screens in the order of screens, those not named
// after them in their order of declaration; then the generic screens of tables, in the same way. A group comes where its
// first screen does.
func (r *Registry) Nav(screens ...string) { r.NavOrder = append(r.NavOrder, screens...) }

// OutFunc translates a delivery for the system of its connection (SPEC §12): from the path and body its command wrote
// (the name of a view and its rows, as JSON) to the path, content type and body the system takes.
type OutFunc func(path string, body []byte) (sysPath, contentType string, sysBody []byte, err error)

// Out declares the translation of the deliveries to the connections of kind.
func (r *Registry) Out(kind string, fn OutFunc) { r.Outs[kind] = fn }
