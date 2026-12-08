package kernel

import (
	"context"
	_ "embed"
	"time"
)

//go:embed schema.sql
var coreSchema string

// Core is the kernel's own subject; it comes first. The rows of run and saved_view are their owner's; the capabilities
// on file, connection, delivery and delivery_result are the application's (platform/), declaring the table again
// (options add up), as it adds options to a command by declaring it again.
var Core = Subject{Place: "kernel", Name: "kernel", SQL: coreSchema, Register: func(r *Registry) {
	r.Table("file", NoCRUD())
	r.Table("run", Anchor("owner_id", "self"), Read(Any), Write(Any), NoCRUD())
	r.Table("saved_view", Anchor("owner_id", "self"), Read(Any), Write(Any))
	r.Table("connection", NoCRUD())
	r.Table("delivery", AppendOnly(), NoCRUD(), Label("path"))
	r.Table("delivery_result", ChildOf("delivery", "delivery_id"), AppendOnly(), NoCRUD(), Label("status"))
	r.Command("run.cancel", On("run"), Effect("RunCancel"))
	r.Command("delivery.result", On("delivery"), Effect("DeliveryResult"))
	r.Command("delivery.retry", On("delivery"))
	r.Reaction("delivery.retry", "delivery.send")
	r.OnInsert("delivery", "delivery.send")
	r.Job("run.execute", runExecute)
	r.Job("delivery.send", deliverySend)
	r.Job("event.partition", func(ctx context.Context, k *Kernel, _ Job) error { return EnsurePartitions(ctx, k.Pool) },
		Every(24*time.Hour), Unique())
	r.Archive("event", "4 weeks", "10 years", "at", "id")
	r.Job("archive", archiveJob, Every(24*time.Hour), Unique())
	r.Job("file.gc", fileGC, Every(24*time.Hour), Unique())
}}

// system declares the kernel's screens of observability (SPEC §26): the views of the backend, a screen each, and the
// trace of a call, which a call opens. Load registers them after the subjects: the nav starts with the application's screens.
func system(r *Registry) {
	r.Link("call", "call")
	byDesc := func(col string) *Wrap { return &Wrap{Sort: []Sort{{Col: col, Dir: "desc"}}} }
	r.Screen(Screen{ID: "slow_calls", Group: "system", Icon: "time", Views: []string{"slow_calls"}, Wrap: byDesc("start")})
	r.Screen(Screen{ID: "refusals", Group: "system", Icon: "refused", Views: []string{"refusals"}, Wrap: byDesc("refusals")})
	r.Screen(Screen{ID: "failed_jobs", Group: "system", Icon: "error", Views: []string{"failed_jobs"}, Wrap: byDesc("start")})
	r.Screen(Screen{ID: "budgets", Group: "system", Icon: "scales", Views: []string{"budgets"},
		Wrap: &Wrap{Sort: []Sort{{Col: "exceeded", Dir: "desc"}, {Col: "budget", Dir: "asc"}, {Col: "name", Dir: "asc"}}}})
	byStart := &Wrap{Sort: []Sort{{Col: "start", Dir: "asc"}}}
	byAt := &Wrap{Sort: []Sort{{Col: "at", Dir: "asc"}}}
	r.Screen(Screen{ID: "call", Group: "system", Icon: "details", Component: "dashboard", Tiles: []Tile{
		{Title: "tile.call_spans", View: "call_spans", Form: "table", Span: 4, Wrap: byStart},
		{Title: "tile.call_conditions", View: "call_conditions", Form: "table", Span: 2},
		{Title: "tile.call_events", View: "call_events", Form: "table", Span: 2, Wrap: byAt},
		{Title: "tile.call_logs", View: "call_logs", Form: "table", Span: 4, Wrap: byAt},
	}})
}
