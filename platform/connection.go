// Package platform declares what the application says on the kernel's aggregates (connection, delivery, file): their
// permissions, projections and views, and the generic pull of connections, a connector translating.
package platform

import (
	"context"
	"encoding/json"
	"os"
	"time"

	"github.com/DorsazWilliam/sor-framework-poc/connectors/fakeacct"
	"github.com/DorsazWilliam/sor-framework-poc/kernel"
)

// connectors are the systems of the connections, by kind (SPEC §12): pull reads what changed since a cursor, out
// translates a delivery.
var connectors = map[string]struct {
	pull func(ctx context.Context, endpoint, secret, cursor string, apply func(command string, item map[string]any) error) (string, error)
	out  kernel.OutFunc
}{
	"accounting": {fakeacct.Pull, fakeacct.Out},
}

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("connection", kernel.Read("accounting_sync"), kernel.Write("master_data"))
	r.Command("connection.pull", kernel.On("connection"), kernel.Permission("master_data"))
	r.Job("connection.pull", pull, kernel.As("svc-accounting"), kernel.Every(5*time.Minute), kernel.Unique())
	r.Reaction("connection.pull", "connection.pull")
	r.Command("connection.advance", kernel.On("connection"), kernel.Effect("ConnectionAdvance"), kernel.Permission("accounting_sync"))
	for kind, c := range connectors {
		r.Out(kind, c.out)
	}
})

type connection struct {
	ID         int64   `json:"id"`
	Kind       string  `json:"kind"`
	Endpoint   string  `json:"endpoint"`
	SecretName *string `json:"secret_name"`
	Cursor     *string `json:"cursor"`
}

// pull is the job pulling the connections of a kind with a connector (all, or those of a connection.pull): each item
// changed since the cursor → its command, with the item's fields of the command's input; then connection.advance
// records the new cursor, or the error with the cursor unchanged.
func pull(ctx context.Context, k *kernel.Kernel, job kernel.Job) error {
	var a kernel.ReactionArgs
	json.Unmarshal(job.Args, &a) // null for the periodic job
	var kinds []string
	for kind := range connectors {
		kinds = append(kinds, kind)
	}
	filter := []kernel.Filter{{Col: "kind", Op: "in", Value: kinds}}
	if len(a.IDs) > 0 {
		filter = append(filter, kernel.Filter{Col: "id", Op: "in", Value: a.IDs})
	}
	body, _ := json.Marshal(map[string]any{"filter": filter, "limit": 5000})
	out, err := k.View(ctx, job.Principal, "connection", body)
	if err != nil {
		return err
	}
	var conns []connection
	if err := json.Unmarshal(out, &conns); err != nil {
		return err
	}
	apply := func(command string, item map[string]any) error {
		in := map[string]any{}
		for _, c := range k.CommandByName(command).Input {
			in[c.Name] = item[c.Name]
		}
		body, _ := json.Marshal(in)
		_, err := k.Call(ctx, job.Principal, command, body)
		return err
	}
	for _, c := range conns {
		var secret, cursor string
		if c.SecretName != nil {
			secret = os.Getenv("SECRET_" + *c.SecretName)
		}
		if c.Cursor != nil {
			cursor = *c.Cursor
		}
		advance := map[string]any{"ids": []int64{c.ID}}
		if next, err := connectors[c.Kind].pull(ctx, c.Endpoint, secret, cursor, apply); err != nil {
			advance["pull_error"] = err.Error()
		} else {
			advance["cursor"] = next
		}
		body, _ := json.Marshal(advance)
		if _, err := k.Call(ctx, job.Principal, "connection.advance", body); err != nil {
			return err
		}
	}
	return nil
}
