-- name: History :many
-- Events of a root, newest first, each with its call: those of the partitions, then those the kernel read from the
-- archive files (@archived). Served after the root is read through its list view.
-- @anchor none
-- @permission any
select e.at, e.command, e.principal_id, e.for_id, e.tbl, e.row_id, e.changes, e.call
from (select h.id, h.at, h.command, h.principal_id, h.for_id, h.tbl, h.row_id, h.changes, h.call
      from event h where h.root_table = @root_table and h.root_id = @root_id
      union all
      select a.id, a.at, a.command, a.principal_id, a.for_id, a.tbl, a.row_id, a.changes, a.call
      from jsonb_populate_recordset(null::event, @archived::jsonb) a) e
order by e.at desc, e.id desc;

-- name: RunCancel :exec
-- Asks a run to stop between two roots.
update run set cancel_requested = true where id = any(@ids::bigint[]);

-- name: DeliveryResult :exec
-- Records the outcome of a delivery attempt.
insert into delivery_result (delivery_id, ok, status, detail)
select d.id, @ok::boolean, sqlc.narg(status)::integer, sqlc.narg(detail)::text from delivery d where d.id = any(@ids::bigint[]);

-- name: SlowCalls :many
-- Calls of the kernel slower than 100 ms over the last week, from the tracing backend: the registry key, when, how long,
-- the principal and the database round trips.
-- @anchor none
-- @permission system
-- @source traces { name =~ "(command|view|job|mcp) .+" && duration > 100ms } | select(span.sor.principal, span.sor.rt)
select (s.value->>'call')::uuid as call, s.value->>'name' as name, (s.value->>'start')::timestamptz as start,
       round((s.value->>'ms')::numeric, 1) as ms, (s.value->'attributes'->>'sor.principal')::bigint as principal_id,
       (s.value->'attributes'->>'sor.rt')::int as rt
from jsonb_array_elements(@source::jsonb) s;

-- name: FailedJobs :many
-- Job attempts that failed over the last week, from the tracing backend: the job, when, its attempt and its error.
-- @anchor none
-- @permission system
-- @source traces { name =~ "job .+" && status = error } | select(span.sor.attempt, statusMessage)
select (s.value->>'call')::uuid as call, s.value->>'name' as name, (s.value->>'start')::timestamptz as start,
       round((s.value->>'ms')::numeric, 1) as ms, (s.value->'attributes'->>'sor.attempt')::int as attempt,
       s.value->'attributes'->>'statusMessage' as error
from jsonb_array_elements(@source::jsonb) s;

-- name: Refusals :many
-- Commands refused over the last day, from the metrics backend: by command, kind (permission, not_found, rejection)
-- and false condition.
-- @anchor none
-- @permission system
-- @source metrics sum by (command, kind, condition) (increase(sor_refusal_total[1d]))
select r.value->>'command' as command, r.value->>'kind' as kind, r.value->>'condition' as condition,
       round((r.value->>'value')::numeric)::bigint as refusals
from jsonb_array_elements(@source::jsonb) r
where round((r.value->>'value')::numeric) > 0;

-- name: Budgets :many
-- The budgets of the registry and the p95 over one hour of their histogram, from the metrics backend; exceeded when the
-- p95 is over the budget.
-- @anchor none
-- @permission system
-- @source metrics max by (budget, histogram, sor_name) (sor_budget_milliseconds) or label_replace(1000 * histogram_quantile(0.95, sum by (le, sor_name) (rate(sor_browser_duration_seconds_bucket[1h]))), "histogram", "browser", "", "") or label_replace(1000 * histogram_quantile(0.95, sum by (le, sor_name) (rate(sor_command_duration_seconds_bucket[1h]))), "histogram", "command", "", "") or label_replace(1000 * histogram_quantile(0.95, sum by (le, sor_name) (rate(sor_view_duration_seconds_bucket[1h]))), "histogram", "view", "", "") or label_replace(1000 * histogram_quantile(0.95, sum by (le, sor_name) (rate(sor_job_duration_seconds_bucket[1h]))), "histogram", "job", "", "")
select b.value->>'budget' as budget, b.value->>'histogram' as histogram, b.value->>'sor_name' as name,
       (b.value->>'value')::float8 as budget_ms, round((p.value->>'value')::numeric, 1) as p95_ms,
       coalesce((p.value->>'value')::float8 > (b.value->>'value')::float8, false) as exceeded
from jsonb_array_elements(@source::jsonb) b
left join jsonb_array_elements(@source::jsonb) p
  on not p.value ? 'budget' and p.value->>'histogram' = b.value->>'histogram' and p.value->>'sor_name' = b.value->>'sor_name'
where b.value ? 'budget';

-- name: CallSpans :many
-- Spans of a call, from the tracing backend: what ran, when, how long, its database round trips and how it ended.
-- @anchor none
-- @permission system
-- @source trace ${call}
select @call::uuid as call, s.value->>'span_id' as span_id, s.value->>'parent_id' as parent_span_id, s.value->>'name' as name,
       (s.value->>'start')::timestamptz as start, round((s.value->>'ms')::numeric, 1) as ms, (s.value->'attributes'->>'sor.rt')::int as rt,
       coalesce(s.value->'attributes'->>'sor.code', nullif(s.value->>'status', '')) as outcome,
       nullif(s.value->>'status_message', '') as message
from jsonb_array_elements(@source::jsonb) s;

-- name: CallConditions :many
-- False conditions of the commands a call refused, from the tracing backend: the command, the kind of refusal, the
-- condition.
-- @anchor none
-- @permission system
-- @source trace ${call}
select @call::uuid as call, s.value->>'name' as name, s.value->'attributes'->>'sor.refusal' as refusal,
       jsonb_array_elements_text(s.value->'attributes'->'sor.conditions') as condition
from jsonb_array_elements(@source::jsonb) s
where s.value->'attributes' ? 'sor.conditions';

-- name: CallLogs :many
-- Log lines of a call, from the logs backend.
-- @anchor none
-- @permission system
-- @source logs {service_name="sor"} | trace_id="${call}"
select @call::uuid as call, (l.value->>'at')::timestamptz as at, l.value->>'level' as level, l.value->>'message' as message,
       l.value->'attributes' as attributes
from jsonb_array_elements(@source::jsonb) l;

-- name: CallEvents :many
-- Rows a call changed: its events.
-- @anchor none
-- @permission system
select e.call, e.at, e.command, e.principal_id, e.for_id, e.tbl, e.row_id, e.root_table, e.root_id, e.changes
from event e
where e.call = @call::uuid;
