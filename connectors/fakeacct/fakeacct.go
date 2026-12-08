// Package fakeacct translates to and from the fake accounting system of cmd/fakeacct: the lines of an invoice to its
// CSV upload, its feeds of accounts and projects to commands. Bearer auth and cursor paging are its API's.
package fakeacct

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

var client = &http.Client{Timeout: 30 * time.Second}

// Out translates a delivery: the rows of the view invoice_line become a CSV posted to /invoices (separator ;, decimal
// point, ISO dates): a header, then a line per row.
func Out(view string, rows []byte) (path, contentType string, body []byte, err error) {
	if view != "invoice_line" {
		return "", "", nil, fmt.Errorf("fakeacct: no translation of %s", view)
	}
	var raw []map[string]any
	d := json.NewDecoder(bytes.NewReader(rows))
	d.UseNumber()
	if err := d.Decode(&raw); err != nil {
		return "", "", nil, err
	}
	var b strings.Builder
	b.WriteString("invoice;account;project;date;user;task;description;minutes;rate;amount\n")
	for _, l := range raw {
		fields := []string{plain(l["invoice_id"]), field(l["account_external_id"]), field(l["project_external_id"]), plain(l["date"]),
			field(l["user_name"]), field(l["task_name"]), field(l["description"]), plain(l["minutes"]), plain(l["rate"]), plain(l["amount"])}
		b.WriteString(strings.Join(fields, ";") + "\n")
	}
	return "/invoices", "text/csv; charset=utf-8", []byte(b.String()), nil
}

// plain is a value as text, empty for null.
func plain(v any) string {
	if v == nil {
		return ""
	}
	return fmt.Sprint(v)
}

// field is a text field: quoted, its quotes doubled, when it contains ;, a quote or a line break.
func field(v any) string {
	s := plain(v)
	if strings.ContainsAny(s, ";\"\n\r") {
		return `"` + strings.ReplaceAll(s, `"`, `""`) + `"`
	}
	return s
}

// feeds are pulled in order, each to its command: a project references its client.
var feeds = []struct{ name, command string }{
	{"accounts", "account.upsert_from_accounting"},
	{"projects", "project.upsert_from_accounting"},
}

// Pull reads the items of every feed changed since cursor, {"<feed>": "<cursor>"}, page by page, and gives each to
// apply with the command it maps to; it returns the new cursor. An error stops the pull, the cursor unchanged.
func Pull(ctx context.Context, endpoint, secret, cursor string, apply func(command string, item map[string]any) error) (string, error) {
	cursors := map[string]string{}
	if cursor != "" {
		json.Unmarshal([]byte(cursor), &cursors)
	}
	for _, f := range feeds {
		for {
			var page struct {
				Items  []map[string]any `json:"items"`
				Cursor string           `json:"cursor"`
			}
			if err := get(ctx, endpoint, secret, f.name+"?since="+url.QueryEscape(cursors[f.name]), &page); err != nil {
				return "", err
			}
			for _, item := range page.Items {
				if err := apply(f.command, item); err != nil {
					return "", fmt.Errorf("%s %v: %w", f.command, item["external_id"], err)
				}
			}
			if len(page.Items) == 0 || page.Cursor == cursors[f.name] {
				break
			}
			cursors[f.name] = page.Cursor
		}
	}
	b, _ := json.Marshal(cursors)
	return string(b), nil
}

func get(ctx context.Context, endpoint, secret, path string, dst any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, strings.TrimSuffix(endpoint, "/")+"/"+path, nil)
	if err != nil {
		return err
	}
	if secret != "" {
		req.Header.Set("Authorization", "Bearer "+secret)
	}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 500))
		return fmt.Errorf("GET %s: %s %s", path, res.Status, strings.TrimSpace(string(b)))
	}
	return json.NewDecoder(res.Body).Decode(dst)
}
