package kernel

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"slices"
	"strings"
	"time"

	"go.opentelemetry.io/contrib/bridges/otelslog"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/exporters/otlp/otlplog/otlploghttp"
	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
	"go.opentelemetry.io/otel/log/global"
	"go.opentelemetry.io/otel/metric"
	"go.opentelemetry.io/otel/propagation"
	sdklog "go.opentelemetry.io/otel/sdk/log"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	sdkresource "go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	"go.opentelemetry.io/otel/trace"
)

// Observability (SPEC §26): the kernel observes itself at its entry points (HTTP, command, view, job, MCP), and
// names every span and every measure by the registry key of what it runs. Nothing is written per operation.

var (
	tracer = otel.Tracer("sor")
	meter  = otel.Meter("sor")
	// traceContext reads and writes the W3C traceparent header, whatever the global propagator.
	traceContext = propagation.TraceContext{}
)

// durationBuckets bound the duration histograms (seconds), dense around the budgets of SPEC §23.
var durationBuckets = []float64{.001, .0025, .005, .0075, .01, .015, .02, .03, .05, .075, .1, .12, .15, .2, .25, .3, .4, .5,
	.75, .9, 1, 1.5, 2.5, 5, 10, 30}

func histogram(name, desc string) metric.Float64Histogram {
	h, _ := meter.Float64Histogram(name, metric.WithUnit("s"), metric.WithDescription(desc), metric.WithExplicitBucketBoundaries(durationBuckets...))
	return h
}

// durations are the duration histograms by kind of entry point, and the browser's (POST /api/telemetry); their
// attribute sor.name is a registry key, so the registry bounds their cardinality.
var durations = map[string]metric.Float64Histogram{
	"command": histogram("sor.command.duration", "Duration of a command, by registry key."),
	"view":    histogram("sor.view.duration", "Duration of a view read, by registry key."),
	"job":     histogram("sor.job.duration", "Duration of a job attempt, by registry key."),
	"browser": histogram("sor.browser.duration", "Duration measured in the browser, from a user action to its marker, by registry key."),
}

var (
	refusals, _    = meter.Int64Counter("sor.refusal", metric.WithDescription("Refused commands: by command, kind and false condition."))
	liveKeys, _    = meter.Int64Counter("sor.live.keys", metric.WithDescription("Live keys published, by registry key of their command."))
	archiveRows, _ = meter.Int64Counter("sor.archive.rows", metric.WithDescription("Rows archived, by table."))
)

type callKey struct{}

// callOf is the call of ctx: the one an entry point gave it, else the trace id of its span as a UUID; "" for neither.
func callOf(ctx context.Context) string {
	if c, ok := ctx.Value(callKey{}).(string); ok {
		return c
	}
	if sc := trace.SpanContextFromContext(ctx); sc.HasTraceID() {
		return uuidOf(sc.TraceID().String())
	}
	return ""
}

// uuidOf writes a trace id (32 hex digits) as a UUID.
func uuidOf(h string) string {
	return h[0:8] + "-" + h[8:12] + "-" + h[12:16] + "-" + h[16:20] + "-" + h[20:]
}

// randomCall is a call without a trace: 16 random bytes, a valid W3C trace id written as a UUID.
func randomCall() string {
	var b [16]byte
	rand.Read(b[:])
	return uuidOf(fmt.Sprintf("%x", b))
}

// span starts the span of an entry point, named by its registry key (kind name), with the common attributes; ctx then
// carries its call (SPEC §26: the trace id, received in a traceparent or generated). The returned end records the
// round trips, the duration, the refusal of a command and the failure, then ends the span.
func (k *Kernel) span(ctx context.Context, kind, name string, p *Principal, opts ...trace.SpanStartOption) (context.Context, func(error)) {
	key := kind + " " + name
	t, _ := ctx.Value(timingKey{}).(*Timing)
	if t == nil {
		ctx, t = WithTiming(ctx)
	}
	rt := t.RT.Load()
	began := time.Now()
	ctx, s := tracer.Start(ctx, key, opts...)
	call, ok := ctx.Value(callKey{}).(string)
	if !ok {
		if call = callOf(ctx); call == "" {
			call = randomCall()
		}
		ctx = context.WithValue(ctx, callKey{}, call)
	}
	info(ctx).call = call
	s.SetAttributes(attribute.String("sor.name", key), attribute.String("sor.call", call))
	stamp(ctx, p)
	return ctx, func(err error) {
		s.SetAttributes(attribute.Int64("sor.rt", t.RT.Load()-rt))
		var pr *Problem
		switch {
		case errors.As(err, &pr) && kind == "command":
			if how, conds := refused(ctx, name, pr); how != "" {
				s.SetAttributes(attribute.String("sor.refusal", how), attribute.StringSlice("sor.conditions", conds))
			}
		case err != nil && (kind == "job" || pr == nil):
			s.RecordError(err)
			s.SetStatus(codes.Error, err.Error())
		}
		if pr != nil {
			s.SetAttributes(attribute.String("sor.code", pr.Code))
		}
		if h := durations[kind]; h != nil {
			h.Record(ctx, time.Since(began).Seconds(), metric.WithAttributes(attribute.String("sor.name", key)))
		}
		s.End()
	}
}

// stamp sets the principal attributes on the span of ctx (a job knows its principal once its span runs).
func stamp(ctx context.Context, p *Principal) {
	if p == nil {
		return
	}
	s := trace.SpanFromContext(ctx)
	s.SetAttributes(attribute.Int64("sor.principal", p.ID))
	if p.For != nil {
		s.SetAttributes(attribute.Int64("sor.for", p.For.ID))
	}
}

// refusalKinds are the kinds of a refusal by problem code.
var refusalKinds = map[string]string{"forbidden": "permission", "not_found": "not_found", "rejected": "rejection"}

// refused counts a refused command once per false condition (the permission it needs, for a missing permission): the single
// point where refusals are measured. It returns the kind of the refusal and its conditions; "" when pr is no refusal.
func refused(ctx context.Context, command string, pr *Problem) (string, []string) {
	kind := refusalKinds[pr.Code]
	if kind == "" {
		return "", nil
	}
	conds := []string{}
	if pr.Permission != "" {
		conds = append(conds, pr.Permission)
	}
	for _, r := range pr.Rejected {
		conds = append(conds, r.Conditions...)
	}
	slices.Sort(conds)
	conds = slices.Compact(conds)
	count := func(c string) {
		refusals.Add(ctx, 1, metric.WithAttributes(attribute.String("command", command), attribute.String("kind", kind), attribute.String("condition", c)))
	}
	for _, c := range conds {
		count(c)
	}
	if len(conds) == 0 {
		count("")
	}
	return kind, conds
}

// logHandler stamps every log line with the trace_id and the call of its context.
type logHandler struct{ slog.Handler }

func (h logHandler) Handle(ctx context.Context, r slog.Record) error {
	if sc := trace.SpanContextFromContext(ctx); sc.HasTraceID() {
		r.AddAttrs(slog.String("trace_id", sc.TraceID().String()))
	}
	call := callOf(ctx)
	if i, ok := ctx.Value(infoKey{}).(*reqInfo); ok && i.call != "" {
		call = i.call
	}
	if call != "" {
		r.AddAttrs(slog.String("call", call))
	}
	return h.Handler.Handle(ctx, r)
}

func (h logHandler) WithAttrs(as []slog.Attr) slog.Handler {
	return logHandler{h.Handler.WithAttrs(as)}
}
func (h logHandler) WithGroup(g string) slog.Handler { return logHandler{h.Handler.WithGroup(g)} }

// Telemetry sets up the export (SPEC §26): traces, metrics and logs in OTLP to $OTEL_EXPORTER_OTLP_ENDPOINT, log lines on
// stdout too, every line stamped with its trace_id and call. Without the endpoint nothing is exported and the lines go
// to stdout alone. The returned function flushes and stops the export.
func Telemetry(ctx context.Context) (func(context.Context) error, error) {
	stdout := slog.NewTextHandler(os.Stdout, nil)
	if os.Getenv("OTEL_EXPORTER_OTLP_ENDPOINT") == "" {
		slog.SetDefault(slog.New(logHandler{stdout}))
		return func(context.Context) error { return nil }, nil
	}
	res := sdkresource.NewSchemaless(attribute.String("service.name", "sor"))
	te, err1 := otlptracehttp.New(ctx)
	me, err2 := otlpmetrichttp.New(ctx)
	le, err3 := otlploghttp.New(ctx)
	if err := errors.Join(err1, err2, err3); err != nil {
		return nil, err
	}
	tp := sdktrace.NewTracerProvider(sdktrace.WithBatcher(te), sdktrace.WithResource(res))
	mp := sdkmetric.NewMeterProvider(sdkmetric.WithResource(res),
		sdkmetric.WithReader(sdkmetric.NewPeriodicReader(me, sdkmetric.WithInterval(10*time.Second))))
	lp := sdklog.NewLoggerProvider(sdklog.WithResource(res), sdklog.WithProcessor(sdklog.NewBatchProcessor(le)))
	otel.SetTracerProvider(tp)
	otel.SetMeterProvider(mp)
	global.SetLoggerProvider(lp)
	slog.SetDefault(slog.New(logHandler{slog.NewMultiHandler(stdout, otelslog.NewHandler("sor", otelslog.WithLoggerProvider(lp)))}))
	return func(ctx context.Context) error {
		return errors.Join(tp.Shutdown(ctx), mp.Shutdown(ctx), lp.Shutdown(ctx))
	}, nil
}

// dbSpanName names the span of a statement: the registry query it runs (its mark), else its first word.
func dbSpanName(_ context.Context, sql string) string {
	if i := strings.Index(sql, "/*sor "); i >= 0 {
		if j := strings.Index(sql[i:], "*/"); j > 0 {
			return sql[i+6 : i+j]
		}
	}
	w, _, _ := strings.Cut(strings.TrimSpace(sql), " ")
	return strings.ToUpper(w)
}

// mark prefixes the SQL of a registry query with its name, which names its spans (and shows in pg_stat_activity).
func mark(name, sql string) string { return "/*sor " + name + "*/ " + sql }

// registered tells whether key is a registry key: screen, saved (a row shown as saved on a screen), command, view or
// job, then its name.
func (k *Kernel) registered(key string) bool {
	kind, name, _ := strings.Cut(key, " ")
	switch kind {
	case "screen", "saved":
		return findScreen(k.Meta.Screens, name) != nil
	case "command":
		return k.commands[name] != nil
	case "view":
		return k.views[name] != nil
	case "job":
		return k.jobs[name] != nil
	}
	return false
}

// budgets checks the budgets (an id may be declared by several modules, each for its keys) and exports each as the gauge sor.budget (milliseconds; attributes budget, histogram,
// sor.name): the objective the backend and the view budgets compare the p95 of the histograms with.
func (b *booter) budgets() {
	for _, d := range b.Budgets {
		if durations[d.Histogram] == nil || len(d.Names) == 0 {
			b.fail("budget %s: without names, or histogram %q is not browser, command, view or job", d.ID, d.Histogram)
		}
		for _, n := range d.Names {
			kind, _, _ := strings.Cut(n, " ")
			if !b.registered(n) || d.Histogram != "browser" && kind != d.Histogram {
				b.fail("budget %s: %q is not a registry key of the histogram %s", d.ID, n, d.Histogram)
			}
		}
	}
	budgets := b.Budgets
	meter.Float64ObservableGauge("sor.budget", metric.WithUnit("ms"), metric.WithDescription("Budget of a registry key: its p95 over one hour stays within it."),
		metric.WithFloat64Callback(func(_ context.Context, o metric.Float64Observer) error {
			for _, d := range budgets {
				for _, n := range d.Names {
					o.Observe(d.MS, metric.WithAttributes(attribute.String("budget", d.ID), attribute.String("histogram", d.Histogram), attribute.String("sor.name", n)))
				}
			}
			return nil
		}))
}

// telemetry records the measures of the browser (SPEC §26), {"measures": [{"name", "ms"}]}, in sor.browser.duration:
// each from a user action to the marker that shows its result, named by a registry key (screen, saved or command).
func (k *Kernel) telemetry(w http.ResponseWriter, r *http.Request) {
	info(r.Context()).name = "telemetry"
	if _, err := k.authenticate(r); err != nil {
		writeProblem(w, r, err)
		return
	}
	var body struct {
		Measures []struct {
			Name string  `json:"name"`
			MS   float64 `json:"ms"`
		} `json:"measures"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&body); err != nil {
		writeProblem(w, r, problem(422, "invalid", err.Error()))
		return
	}
	for _, m := range body.Measures {
		if kind, _, _ := strings.Cut(m.Name, " "); kind != "view" && kind != "job" && k.registered(m.Name) && m.MS >= 0 && m.MS < 600e3 {
			durations["browser"].Record(r.Context(), m.MS/1e3, metric.WithAttributes(attribute.String("sor.name", m.Name)))
		}
	}
	w.WriteHeader(http.StatusNoContent)
}
