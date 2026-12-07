package kernel

import (
	"context"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// Source is where a view of the kernel reads its rows beyond the database (SPEC §26): a query of the observability
// backend, declared by the view's annotation `@source <kind> <query>`. The kernel runs it and binds the rows read, as
// a JSON array, to the view's param @source; the view's SQL types them (jsonb_to_recordset) and the wrap applies as
// to any view. ${name} in the query is the value of the view's param name; a uuid is written as a trace id.
type Source struct {
	Kind  string // trace, traces, metrics or logs
	Query string
}

// sourceKinds read, from the backend's data sources: trace, the spans of one trace (Tempo, by trace id); traces, the
// spans matched by a TraceQL query; metrics, the series of a PromQL instant query (Prometheus); logs, the lines of a
// LogQL query (Loki).
var sourceKinds = map[string]func(k *Kernel, ctx context.Context, query string) ([]map[string]any, error){
	"trace": (*Kernel).traceSpans, "traces": (*Kernel).searchSpans, "metrics": (*Kernel).series, "logs": (*Kernel).logLines,
}

// sourceWindow is how far back traces and logs are searched.
const sourceWindow = 7 * 24 * time.Hour

var placeholder = regexp.MustCompile(`\$\{([a-z_][a-z0-9_]*)\}`)

// fetch runs the source s of a view with its params and returns the rows as a JSON array; without a backend, none.
func (k *Kernel) fetch(ctx context.Context, s *Source, values map[string]any, params map[string]Col) (string, error) {
	if k.Backend == "" {
		return "[]", nil
	}
	query := placeholder.ReplaceAllStringFunc(s.Query, func(m string) string {
		name := m[2 : len(m)-1]
		v := fmt.Sprint(values[name])
		if params[name].Type == "uuid" {
			return strings.ReplaceAll(v, "-", "")
		}
		return strings.NewReplacer(`\`, `\\`, `"`, `\"`).Replace(v)
	})
	rows, err := sourceKinds[s.Kind](k, ctx, query)
	if err != nil {
		return "", fmt.Errorf("source %s: %w", s.Kind, err)
	}
	b, err := json.Marshal(rows)
	return string(b), err
}

// get reads JSON from a data source of the backend, through its Grafana proxy.
func (k *Kernel) get(ctx context.Context, source, path string, q url.Values, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, strings.TrimSuffix(k.Backend, "/")+"/api/datasources/proxy/uid/"+source+path+"?"+q.Encode(), nil)
	if err != nil {
		return err
	}
	req.Header.Set("X-Loki-Response-Encoding-Flags", "categorize-labels")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusNotFound {
		return nil
	}
	if res.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 512))
		return fmt.Errorf("%s: %s %s", source, res.Status, b)
	}
	return json.NewDecoder(res.Body).Decode(out)
}

// otlpAttr is an attribute in OTLP JSON.
type otlpAttr struct {
	Key   string    `json:"key"`
	Value otlpValue `json:"value"`
}

type otlpValue struct {
	String *string  `json:"stringValue"`
	Int    *string  `json:"intValue"`
	Double *float64 `json:"doubleValue"`
	Bool   *bool    `json:"boolValue"`
	Array  *struct {
		Values []otlpValue `json:"values"`
	} `json:"arrayValue"`
}

func (v otlpValue) value() any {
	switch {
	case v.String != nil:
		return *v.String
	case v.Int != nil:
		n, _ := strconv.ParseInt(*v.Int, 10, 64)
		return n
	case v.Double != nil:
		return *v.Double
	case v.Bool != nil:
		return *v.Bool
	case v.Array != nil:
		xs := make([]any, len(v.Array.Values))
		for i, x := range v.Array.Values {
			xs[i] = x.value()
		}
		return xs
	}
	return nil
}

func attrs(as []otlpAttr) map[string]any {
	m := make(map[string]any, len(as))
	for _, a := range as {
		m[a.Key] = a.Value.value()
	}
	return m
}

// instant is a time in Unix nanoseconds (a decimal string) as RFC 3339.
func instant(ns string) string {
	n, _ := strconv.ParseInt(ns, 10, 64)
	return time.Unix(0, n).UTC().Format(time.RFC3339Nano)
}

func millis(ns string) float64 {
	n, _ := strconv.ParseInt(ns, 10, 64)
	return float64(n) / 1e6
}

// b64hex writes an id of OTLP JSON (base64) in hex.
func b64hex(s string) string {
	b, _ := base64.StdEncoding.DecodeString(s)
	return hex.EncodeToString(b)
}

// traceSpans are the spans of the trace whose id is query: span_id, parent_id, name, start, ms, status, status_message,
// attributes.
func (k *Kernel) traceSpans(ctx context.Context, query string) ([]map[string]any, error) {
	var t struct {
		Trace struct {
			ResourceSpans []struct {
				ScopeSpans []struct {
					Spans []struct {
						SpanID, ParentSpanID, Name, StartTimeUnixNano, EndTimeUnixNano string
						Attributes                                                     []otlpAttr
						Status                                                         struct{ Code, Message string }
					}
				}
			}
		}
	}
	if err := k.get(ctx, "tempo", "/api/v2/traces/"+url.PathEscape(query), nil, &t); err != nil {
		return nil, err
	}
	rows := []map[string]any{}
	for _, rs := range t.Trace.ResourceSpans {
		for _, ss := range rs.ScopeSpans {
			for _, s := range ss.Spans {
				status := map[string]string{"STATUS_CODE_OK": "ok", "STATUS_CODE_ERROR": "error"}[s.Status.Code]
				rows = append(rows, map[string]any{"span_id": b64hex(s.SpanID), "parent_id": b64hex(s.ParentSpanID), "name": s.Name,
					"start": instant(s.StartTimeUnixNano), "ms": millis(s.EndTimeUnixNano) - millis(s.StartTimeUnixNano),
					"status": status, "status_message": s.Status.Message, "attributes": attrs(s.Attributes)})
			}
		}
	}
	return rows, nil
}

// searchSpans are the spans a TraceQL query matches over sourceWindow: call (its trace id), span_id, name, start, ms,
// attributes (those the query selects).
func (k *Kernel) searchSpans(ctx context.Context, query string) ([]map[string]any, error) {
	var r struct {
		Traces []struct {
			TraceID  string
			SpanSets []struct {
				Spans []struct {
					SpanID, Name, StartTimeUnixNano, DurationNanos string
					Attributes                                     []otlpAttr
				}
			}
		}
	}
	now := time.Now()
	q := url.Values{"q": {query}, "limit": {"200"}, "spss": {"20"},
		"start": {strconv.FormatInt(now.Add(-sourceWindow).Unix(), 10)}, "end": {strconv.FormatInt(now.Add(time.Minute).Unix(), 10)}}
	if err := k.get(ctx, "tempo", "/api/search", q, &r); err != nil {
		return nil, err
	}
	rows := []map[string]any{}
	for _, t := range r.Traces {
		call := uuidOf(fmt.Sprintf("%032s", t.TraceID))
		for _, set := range t.SpanSets {
			for _, s := range set.Spans {
				rows = append(rows, map[string]any{"call": call, "span_id": s.SpanID, "name": s.Name, "start": instant(s.StartTimeUnixNano),
					"ms": millis(s.DurationNanos), "attributes": attrs(s.Attributes)})
			}
		}
	}
	return rows, nil
}

// series are the series of a PromQL instant query: one row per series, its labels and value (null when not a number).
func (k *Kernel) series(ctx context.Context, query string) ([]map[string]any, error) {
	var r struct {
		Data struct {
			Result []struct {
				Metric map[string]string
				Value  [2]any
			}
		}
	}
	if err := k.get(ctx, "prometheus", "/api/v1/query", url.Values{"query": {query}}, &r); err != nil {
		return nil, err
	}
	rows := []map[string]any{}
	for _, s := range r.Data.Result {
		row := map[string]any{}
		for l, v := range s.Metric {
			row[l] = v
		}
		str, _ := s.Value[1].(string)
		if f, err := strconv.ParseFloat(str, 64); err == nil && !math.IsNaN(f) && !math.IsInf(f, 0) {
			row["value"] = f
		}
		rows = append(rows, row)
	}
	return rows, nil
}

// logLines are the lines of a LogQL query over sourceWindow, oldest first: at, level, message, attributes (labels and
// structured metadata).
func (k *Kernel) logLines(ctx context.Context, query string) ([]map[string]any, error) {
	var r struct {
		Data struct {
			Result []struct {
				Stream map[string]string
				Values [][]json.RawMessage
			}
		}
	}
	now := time.Now()
	q := url.Values{"query": {query}, "limit": {"1000"}, "direction": {"forward"},
		"start": {strconv.FormatInt(now.Add(-sourceWindow).UnixNano(), 10)}, "end": {strconv.FormatInt(now.Add(time.Minute).UnixNano(), 10)}}
	if err := k.get(ctx, "loki", "/loki/api/v1/query_range", q, &r); err != nil {
		return nil, err
	}
	rows := []map[string]any{}
	for _, s := range r.Data.Result {
		for _, v := range s.Values {
			var ts, line string
			var meta struct {
				StructuredMetadata map[string]string `json:"structuredMetadata"`
			}
			if len(v) < 2 || json.Unmarshal(v[0], &ts) != nil || json.Unmarshal(v[1], &line) != nil {
				continue
			}
			if len(v) > 2 {
				json.Unmarshal(v[2], &meta)
			}
			a := map[string]any{}
			for l, x := range s.Stream {
				a[l] = x
			}
			for l, x := range meta.StructuredMetadata {
				a[l] = x
			}
			rows = append(rows, map[string]any{"at": instant(ts), "level": a["severity_text"], "message": line, "attributes": a})
		}
	}
	return rows, nil
}
