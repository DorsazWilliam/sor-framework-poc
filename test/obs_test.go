package test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/modelcontextprotocol/go-sdk/mcp"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/metric/metricdata"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	"go.opentelemetry.io/otel/sdk/trace/tracetest"
)

// The spans and metrics of the tests, in memory: the kernel's tracer and meter follow the first provider set.
var (
	telemetryOnce sync.Once
	exported      = tracetest.NewInMemoryExporter()
	metrics       = sdkmetric.NewManualReader()
)

func telemetry() {
	telemetryOnce.Do(func() {
		otel.SetTracerProvider(sdktrace.NewTracerProvider(sdktrace.WithSyncer(exported)))
		otel.SetMeterProvider(sdkmetric.NewMeterProvider(sdkmetric.WithReader(metrics)))
	})
}

// spansOf are the spans of the trace whose id is call (a UUID), by name.
func spansOf(call string) map[string][]tracetest.SpanStub {
	m := map[string][]tracetest.SpanStub{}
	for _, s := range exported.GetSpans() {
		if s.SpanContext.TraceID().String() == strings.ReplaceAll(call, "-", "") {
			m[s.Name] = append(m[s.Name], s)
		}
	}
	return m
}

func names(m map[string][]tracetest.SpanStub) []string {
	var ns []string
	for n := range m {
		ns = append(ns, n)
	}
	slices.Sort(ns)
	return ns
}

func attr(s tracetest.SpanStub, key string) attribute.Value {
	for _, a := range s.Attributes {
		if string(a.Key) == key {
			return a.Value
		}
	}
	return attribute.Value{}
}

// do posts body to path with the token of sub and a traceparent of trace.
func do(t *testing.T, srv *httptest.Server, path, sub, trace, body string) *http.Response {
	t.Helper()
	req, _ := http.NewRequest("POST", srv.URL+path, strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+jwt(t, sub))
	req.Header.Set("traceparent", "00-"+trace+"-00f067aa0ba902b7-01")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	return res
}

// The entry points: a span each, named by the registry key, with the common attributes; a received traceparent gives
// the call; the statements are named by their query.
func TestTraceEntryPoints(t *testing.T) {
	telemetry()
	k := setup(t)
	srv := server(t, k)
	alice := principal(t, k, "user")

	// HTTP and command: the call is the trace id of the traceparent, and its events carry it
	res := do(t, srv, "/api/c/entry.update", "user", "4bf92f3577b34da6a3ce929d0e0e4736", `{"ids":[2],"note":"traced"}`)
	var out kernel.Result
	json.NewDecoder(res.Body).Decode(&out)
	res.Body.Close()
	if out.Call != "4bf92f35-77b3-4da6-a3ce-929d0e0e4736" {
		t.Fatalf("call %q, want the trace id of the traceparent", out.Call)
	}
	if n := count(t, k, "select count(*) from event where call = $1::uuid and row_id = 2", out.Call); n != 1 {
		t.Fatalf("events of the call: %d", n)
	}
	spans := spansOf(out.Call)
	h, c := spans["POST /api/c/entry.update"], spans["command entry.update"]
	if len(h) != 1 || len(c) != 1 || h[0].Parent.SpanID().String() != "00f067aa0ba902b7" || c[0].Parent.SpanID() != h[0].SpanContext.SpanID() {
		t.Fatalf("http and command spans: %v", names(spans))
	}
	if attr(c[0], "sor.call").AsString() != out.Call || attr(c[0], "sor.name").AsString() != "command entry.update" ||
		attr(c[0], "sor.principal").AsInt64() != alice.ID || attr(c[0], "sor.rt").AsInt64() != 3 {
		t.Fatalf("command attributes: %v", c[0].Attributes)
	}

	// without a traceparent the call is a trace id of the kernel; effects of the manifest name their statements
	r := call(t, k, principal(t, k, "boss"), "entry.validate", `{"ids":[1]}`)
	if s := spansOf(r.Call); len(s["command entry.validate"]) != 1 || len(s["EntryLockRows"]) != 1 || len(s["EntryValidate"]) != 1 {
		t.Fatalf("command without traceparent: %v", names(s))
	}

	// view: its span within the request's, its query named by the manifest
	if res := do(t, srv, "/api/v/entry_grid", "user", "0af7651916cd43dd8448eb211c80319c", `{}`); res.StatusCode != 200 {
		t.Fatalf("view: %d", res.StatusCode)
	}
	vs := spansOf("0af76519-16cd-43dd-8448-eb211c80319c")
	if v := vs["view entry_grid"]; len(v) != 1 || attr(v[0], "sor.rt").AsInt64() != 1 || attr(v[0], "sor.principal").AsInt64() != alice.ID ||
		len(vs["EntryGrid"]) != 1 {
		t.Fatalf("view spans: %v", names(vs))
	}

	// MCP: a span per tool call, the view's under it
	ctx := context.Background()
	cl := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil)
	s, err := cl.Connect(ctx, &mcp.StreamableClientTransport{Endpoint: srv.URL + "/mcp", HTTPClient: &http.Client{Transport: bearer(jwt(t, "user"))}}, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if _, err := s.CallTool(ctx, &mcp.CallToolParams{Name: "entry_grid", Arguments: map[string]any{}}); err != nil {
		t.Fatal(err)
	}
	var tool *tracetest.SpanStub
	for _, x := range exported.GetSpans() {
		if x.Name == "mcp entry_grid" {
			tool = &x
		}
	}
	if tool == nil || attr(*tool, "sor.principal").AsInt64() != alice.ID {
		t.Fatal("no span mcp entry_grid")
	}
	if v := spansOf(attr(*tool, "sor.call").AsString())["view entry_grid"]; len(v) != 1 || v[0].Parent.SpanID() != tool.SpanContext.SpanID() {
		t.Fatal("the view of the tool call is not under its span")
	}
}

// A job runs in its own trace, hence its own call, linked to the command that inserted it; the commands of the job
// share its call.
func TestTraceJob(t *testing.T) {
	telemetry()
	k := setup(t)
	start(t, k)
	r := call(t, k, principal(t, k, "user"), "entry.ping", `{"ids":[2]}`)
	var job string
	eventually(t, 5*time.Second, "the job's update", func() bool {
		k.Pool.QueryRow(context.Background(), "select call::text from event where command = 'entry.update' and row_id = 2").Scan(&job)
		return job != ""
	})
	ping := spansOf(r.Call)["command entry.ping"]
	js := spansOf(job)
	j := js["job entry.mark"]
	if len(ping) != 1 || len(j) != 1 || job == r.Call || len(j[0].Links) != 1 || j[0].Links[0].SpanContext.SpanID() != ping[0].SpanContext.SpanID() ||
		len(js["command entry.update"]) != 1 || attr(j[0], "sor.attempt").AsInt64() != 1 {
		t.Fatalf("job spans: ping %d, job %v", len(ping), names(js))
	}
}

// A refused command is counted by command, kind and false condition.
func TestRefusalMetric(t *testing.T) {
	telemetry()
	k := setup(t)
	call(t, k, principal(t, k, "boss"), "entry.validate", `{"ids":[1]}`)
	alice := principal(t, k, "user")
	pr := callErr(t, k, alice, "entry.update", `{"ids":[1],"worked_min":900}`, "rejected")
	callErr(t, k, alice, "entry.validate", `{"ids":[1]}`, "forbidden")
	var rm metricdata.ResourceMetrics
	if err := metrics.Collect(context.Background(), &rm); err != nil {
		t.Fatal(err)
	}
	got := map[string]int64{}
	for _, sm := range rm.ScopeMetrics {
		for _, m := range sm.Metrics {
			if sum, ok := m.Data.(metricdata.Sum[int64]); ok && m.Name == "sor.refusal" {
				for _, dp := range sum.DataPoints {
					c, _ := dp.Attributes.Value("command")
					kd, _ := dp.Attributes.Value("kind")
					cond, _ := dp.Attributes.Value("condition")
					got[c.AsString()+" "+kd.AsString()+" "+cond.AsString()] += dp.Value
				}
			}
		}
	}
	for _, cond := range pr.Rejected[0].Conditions {
		if got["entry.update rejection "+cond] == 0 {
			t.Fatalf("refusal of condition %s not counted: %v", cond, got)
		}
	}
	if got["entry.validate permission validate"] == 0 {
		t.Fatalf("refusal by permission not counted: %v", got)
	}
}

// The views of the backend read it through its Grafana: rows typed by the view's SQL; without a backend, none.
func TestSourceViews(t *testing.T) {
	telemetry()
	k := setup(t)
	execSQL(t, k.Pool, "update person set permissions = permissions || '{system}' where subject = 'boss'")
	boss := principal(t, k, "boss")
	const call = "0af76519-16cd-43dd-8448-eb211c80319c"
	if rows := view(t, k, boss, "call_spans", `{"params":{"call":"`+call+`"}}`); len(rows) != 0 {
		t.Fatalf("rows without a backend: %v", rows)
	}
	grafana := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/datasources/proxy/uid/tempo/api/v2/traces/0af7651916cd43dd8448eb211c80319c":
			w.Write([]byte(`{"trace":{"resourceSpans":[{"scopeSpans":[{"spans":[{"spanId":"t61rcWkgMzE=","name":"command entry.update",
"startTimeUnixNano":"1796646128686396016","endTimeUnixNano":"1796646128926396016","status":{"code":"STATUS_CODE_ERROR","message":"boom"},
"attributes":[{"key":"sor.rt","value":{"intValue":"4"}},{"key":"sor.code","value":{"stringValue":"rejected"}},
{"key":"sor.conditions","value":{"arrayValue":{"values":[{"stringValue":"short"},{"stringValue":"not_locked"}]}}}]}]}]}]}}`))
		case "/api/datasources/proxy/uid/prometheus/api/v1/query":
			w.Write([]byte(`{"data":{"result":[{"metric":{"budget":"B1","histogram":"browser","sor_name":"screen calendar"},"value":[1,"100"]},
{"metric":{"histogram":"browser","sor_name":"screen calendar"},"value":[1,"130.5"]}]}}`))
		default:
			http.NotFound(w, r)
		}
	}))
	defer grafana.Close()
	k.Backend = grafana.URL
	spans := view(t, k, boss, "call_spans", `{"params":{"call":"`+call+`"}}`)
	if len(spans) != 1 || spans[0]["name"] != "command entry.update" || spans[0]["ms"] != 240.0 || spans[0]["rt"] != 4.0 ||
		spans[0]["outcome"] != "rejected" || spans[0]["span_id"] != "b7ad6b7169203331" || spans[0]["call"] != call {
		t.Fatalf("spans: %v", spans)
	}
	if conds := view(t, k, boss, "call_conditions", `{"params":{"call":"`+call+`"},"sort":[{"col":"condition","dir":"asc"}]}`); len(conds) != 2 ||
		conds[0]["condition"] != "not_locked" || conds[1]["refusal"] != nil {
		t.Fatalf("conditions: %v", conds)
	}
	budgets := view(t, k, boss, "budgets", `{}`)
	if len(budgets) != 1 || budgets[0]["budget"] != "B1" || budgets[0]["p95_ms"] != 130.5 || budgets[0]["exceeded"] != true {
		t.Fatalf("budgets: %v", budgets)
	}
	if rows := view(t, k, boss, "call_logs", `{"params":{"call":"`+call+`"}}`); len(rows) != 0 {
		t.Fatalf("logs of a backend without them: %v", rows)
	}
	if _, err := k.View(context.Background(), principal(t, k, "user"), "budgets", nil); err == nil {
		t.Fatal("budgets read without the permission system")
	}
}
