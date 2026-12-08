// Package testmod is the fixture subject of the kernel tests in test/.
package testmod

import (
	"context"
	_ "embed"
	"encoding/json"
	"sync/atomic"
	"time"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
)

//go:generate docker run --rm -v $PWD/../..:/src -w /src/test/testmod sqlc/sqlc:1.31.1 generate -f sqlc.yaml

//go:embed schema.sql
var schema string

// Manifest is the sqlc manifest of the kernel and this subject.
//
//go:embed sqlc.json
var Manifest []byte

// Ticks counts the runs of the periodic job tick; TickBy is the principal it ran as.
var Ticks, TickBy atomic.Int64

// Subject is the fixture: a small domain of entries, its schema and its declarations.
var Subject = kernel.Subject{Place: "domain", Name: "testmod", SQL: schema, Register: func(r *kernel.Registry) {
	anyone, admin := kernel.Read(kernel.Any), kernel.Write("admin")
	r.Table("org", anyone, admin, kernel.Group("setup"))
	r.Table("person", anyone, admin)
	r.Table("org_lock", kernel.ChildOf("org", "org_id"), anyone, admin)
	r.Table("entry", kernel.Under("org"), kernel.Anchor("person_id", "user"), kernel.Read("entry"), kernel.Write("entry"), kernel.Guarded("validated"), kernel.Label("note"))
	r.Table("entry_line", kernel.ChildOf("entry", "entry_id"), kernel.Read("entry"), kernel.Write("entry"), kernel.Label("label"))
	for _, t := range []string{"file", "connection", "delivery", "delivery_result"} {
		r.Table(t, kernel.Read("admin"), kernel.Write("validate"))
	}
	r.Command("delivery.retry", kernel.Permission("admin"))
	for _, c := range []string{"principal_id", "for_id", "owner_id"} {
		r.Ref(c, "person")
	}
	r.Action("entry", "editable", "not_locked", "not_validated", "short")
	r.Action("entry", "deletable", "not_locked", "not_validated")
	r.Action("entry", "validatable", "not_validated")
	r.Command("entry.validate", kernel.On("entry"), kernel.When("validatable"), kernel.Effect("EntryLockRows", "EntryValidate"),
		kernel.Permission("validate"), kernel.Reach("team"))
	r.Command("entry.ping", kernel.On("entry"), kernel.When("editable"))
	r.Reaction("entry.ping", "entry.mark")
	r.Command("entry.export", kernel.On("entry"), kernel.Effect("EntryExport"))
	r.Run("entry.run", "entry_run_candidates", "entry.create", kernel.Permission("admin"))
	r.Job("entry.mark", mark)
	r.Job("tick", tick, kernel.Every(250*time.Millisecond), kernel.As("agent-user"))
	r.Screen(kernel.Screen{ID: "entries", Group: "time", Views: []string{"entry_grid"}, Table: "entry", Commands: []string{"entry.validate"},
		Children: []kernel.Screen{{ID: "entry_lines", Views: []string{"entry_line"}, Table: "entry_line", Link: map[string]string{"entry_id": "id"}}}})
	deliveries := kernel.Tile{Title: "tile.deliveries", View: "delivery", Form: "number", Wrap: &kernel.Wrap{Agg: []kernel.Agg{{Col: "id", Fn: "count"}}}}
	r.Screen(kernel.Screen{ID: "board", Group: "time", Tiles: []kernel.Tile{
		{Title: "tile.weeks", View: "entry_grid", Form: "bar", Link: "entries", Params: map[string]string{"day_from": "$year_start"},
			Wrap: &kernel.Wrap{Group: []kernel.GroupBy{{Col: "day", By: "week"}}, Agg: []kernel.Agg{{Col: "worked_min", Fn: "sum"}, {Col: "id", Fn: "count"}}}},
		deliveries}})
	r.Screen(kernel.Screen{ID: "admin_board", Group: "time", Tiles: []kernel.Tile{deliveries}})
}}

// mark notes on the entries of an entry.ping, as the principal who pinged.
func mark(ctx context.Context, k *kernel.Kernel, job kernel.Job) error {
	var a kernel.ReactionArgs
	if err := json.Unmarshal(job.Args, &a); err != nil {
		return err
	}
	body, _ := json.Marshal(map[string]any{"ids": a.IDs, "note": "marked " + a.Call})
	_, err := k.Call(ctx, job.Principal, "entry.update", body)
	return err
}

func tick(_ context.Context, _ *kernel.Kernel, job kernel.Job) error {
	Ticks.Add(1)
	TickBy.Store(job.Principal.ID)
	return nil
}
