package kernel

import (
	"context"
	"encoding/json"
	"fmt"
	"slices"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/exaring/otelpgx"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/riverqueue/river"
)

// Kernel is the registry bound to a database.
type Kernel struct {
	*Static
	Pool *pgxpool.Pool
	Meta Meta
	// Backend is the URL of the observability backend's Grafana, whose data sources tempo, prometheus and loki the
	// views with a @source read (SPEC §26); "" = none: they read no rows.
	Backend string

	tables    map[string]*Table
	views     map[string]*View
	commands  map[string]*Command
	jobs      map[string]*JobDecl
	types     map[uint32]pgType
	refs      map[string]string
	principal *Query
	hub       hub
	verify    func(ctx context.Context, raw string) ([]string, error)
	river     *river.Client[pgx.Tx]
	store     *store
}

// Row is one changed row, as returned by an effect.
type Row struct {
	Table     string
	ID        int64
	RootTable string
	RootID    int64
	Inserted  bool
}

// schemaRegistry holds the schemas of the contract; its lists are never null (SPEC §13).
var schemaRegistry = func() huma.Registry {
	huma.DefaultArrayNullable = false
	return huma.NewMapRegistry("#/components/schemas/", huma.DefaultSchemaNamer)
}()

// NewPool opens a pool set up for the kernel: statements prepared and cached per connection (a view
// opts out, see View), no ping on acquire, round trips counted per request, a span per statement named by its query
// (SPEC §26), the pool's stats as metrics.
func NewPool(ctx context.Context, url string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeCacheStatement
	cfg.ConnConfig.Tracer = dbTracer{otelpgx.NewTracer(otelpgx.WithSpanNameCtxFunc(dbSpanName), otelpgx.WithDisableAcquireTracer())}
	cfg.ShouldPing = func(context.Context, pgxpool.ShouldPingParams) bool { return false }
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err == nil {
		err = otelpgx.RecordStats(pool)
	}
	return pool, err
}

// dbSettings are the settings the model relies on (SPEC §7): the time zone of dates, joins in written
// order, parallel scans from small sizes, no JIT.
var dbSettings = []string{"timezone = 'Europe/Zurich'", "jit = off", "join_collapse_limit = 1", "from_collapse_limit = 1",
	"min_parallel_table_scan_size = '1MB'", "min_parallel_index_scan_size = '64kB'"}

// Configure sets dbSettings on the database of url; sessions opened afterwards have them.
func Configure(ctx context.Context, url string) error {
	conn, err := pgx.Connect(ctx, url)
	if err != nil {
		return err
	}
	defer conn.Close(ctx)
	for _, s := range dbSettings {
		if _, err := conn.Exec(ctx, "do $$ begin execute format("+literal("alter database %I set "+s)+", current_database()); end $$"); err != nil {
			return err
		}
	}
	return nil
}

// Timing counts the database round trips and time of a request.
type Timing struct {
	RT atomic.Int64
	DB atomic.Int64 // nanoseconds
}

type timingKey struct{}
type startKey struct{}

// WithTiming returns a context whose database round trips are counted in the returned Timing.
func WithTiming(ctx context.Context) (context.Context, *Timing) {
	t := &Timing{}
	return context.WithValue(ctx, timingKey{}, t), t
}

func start(ctx context.Context) context.Context {
	t, _ := ctx.Value(timingKey{}).(*Timing)
	if t == nil {
		return ctx
	}
	t.RT.Add(1)
	return context.WithValue(ctx, startKey{}, time.Now())
}

func end(ctx context.Context) {
	t, _ := ctx.Value(timingKey{}).(*Timing)
	if s, ok := ctx.Value(startKey{}).(time.Time); ok && t != nil {
		t.DB.Add(int64(time.Since(s)))
	}
}

// dbTracer counts the round trips of a request and gives each its span.
type dbTracer struct{ *otelpgx.Tracer }

func (d dbTracer) TraceQueryStart(ctx context.Context, c *pgx.Conn, data pgx.TraceQueryStartData) context.Context {
	return d.Tracer.TraceQueryStart(start(ctx), c, data)
}
func (d dbTracer) TraceQueryEnd(ctx context.Context, c *pgx.Conn, data pgx.TraceQueryEndData) {
	end(ctx)
	d.Tracer.TraceQueryEnd(ctx, c, data)
}
func (d dbTracer) TraceBatchStart(ctx context.Context, c *pgx.Conn, data pgx.TraceBatchStartData) context.Context {
	return d.Tracer.TraceBatchStart(start(ctx), c, data)
}
func (d dbTracer) TraceBatchEnd(ctx context.Context, c *pgx.Conn, data pgx.TraceBatchEndData) {
	end(ctx)
	d.Tracer.TraceBatchEnd(ctx, c, data)
}

// Principal is the authenticated caller, merged with the human it acts for.
type Principal struct {
	ID          int64
	Kind        string
	Name        string
	Lang        string
	Permissions []string
	Reach       map[string][]int64
	Self        int64
	For         *MeFor
	Subjects    []string
}

type principalRow struct {
	Subject     string             `json:"subject"`
	ID          int64              `json:"id"`
	Kind        string             `json:"kind"`
	Name        string             `json:"name"`
	Lang        string             `json:"lang"`
	Permissions []string           `json:"permissions"`
	Reach       map[string][]int64 `json:"reach"`
}

// Principal resolves subjects ([sub] or [sub, act_for]) in one round trip; an agent acting for a human
// gets the intersection of both permissions and reaches, and @self is the human. Reach self is the
// kernel's: the effective identity.
func (k *Kernel) Principal(ctx context.Context, subjects []string) (*Principal, error) {
	var raw []byte
	err := k.Pool.QueryRow(ctx, mark(principalQuery, "select coalesce(json_agg(p), '[]') from ("+k.principal.Text+") p"), pgArray(subjects)).Scan(&raw)
	if err != nil {
		return nil, err
	}
	var rows []principalRow
	if err := json.Unmarshal(raw, &rows); err != nil {
		return nil, err
	}
	find := func(s string) *principalRow {
		for i := range rows {
			if rows[i].Subject == s {
				return &rows[i]
			}
		}
		return nil
	}
	a := find(subjects[0])
	if a == nil {
		return nil, problem(403, "forbidden", "unknown subject "+subjects[0])
	}
	p := &Principal{ID: a.ID, Kind: a.Kind, Name: a.Name, Lang: a.Lang, Permissions: a.Permissions, Reach: a.Reach, Self: a.ID, Subjects: subjects}
	if len(subjects) > 1 {
		h := find(subjects[1])
		if h == nil {
			return nil, problem(403, "forbidden", "unknown subject "+subjects[1])
		}
		p.Self, p.Lang, p.For = h.ID, h.Lang, &MeFor{h.ID, h.Name}
		p.Permissions = slices.DeleteFunc(slices.Clone(a.Permissions), func(f string) bool { return !slices.Contains(h.Permissions, f) })
		p.Reach = map[string][]int64{}
		for name, ids := range a.Reach {
			p.Reach[name] = slices.DeleteFunc(slices.Clone(ids), func(id int64) bool { return !slices.Contains(h.Reach[name], id) })
		}
	}
	if p.Permissions == nil {
		p.Permissions = []string{}
	}
	if p.Reach == nil {
		p.Reach = map[string][]int64{}
	}
	p.Reach["self"] = []int64{p.Self}
	return p, nil
}

// Me is the principal as served by GET /api/me.
func (p *Principal) Me() Me {
	return Me{ID: p.ID, Self: p.Self, Name: p.Name, Kind: p.Kind, Lang: p.Lang, Permissions: p.Permissions, Reach: p.Reach, For: p.For}
}

// reach resolves the rows reachable through anchor a: the ids of its named reach, or of name when given (a
// command's Reach); nil for no anchor. Views, commands, history and live resolve reach through it.
func (p *Principal) reach(a *AnchorDecl, name string) []int64 {
	if a == nil {
		return nil
	}
	if name == "" {
		name = a.Reach
	}
	return p.Reach[name]
}

func (p *Principal) can(permission string) *Problem {
	if permission == Any || permission != "" && slices.Contains(p.Permissions, permission) {
		return nil
	}
	pr := problem(403, "forbidden", "missing permission "+permission)
	pr.Permission = permission
	return pr
}

func (p *Principal) forID() *int64 {
	if p.For == nil {
		return nil
	}
	return &p.For.ID
}

// pgArray renders a Postgres array literal of text elements.
func pgArray[T any](xs []T) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		s := fmt.Sprint(x)
		parts[i] = `"` + strings.NewReplacer(`\`, `\\`, `"`, `\"`).Replace(s) + `"`
	}
	return "{" + strings.Join(parts, ",") + "}"
}

func ints(ids []int64) string {
	parts := make([]string, len(ids))
	for i, id := range ids {
		parts[i] = strconv.FormatInt(id, 10)
	}
	return "{" + strings.Join(parts, ",") + "}"
}

// CommandByName returns the registry command name, or nil.
func (k *Kernel) CommandByName(name string) *Command { return k.commands[name] }
