create type export_state as enum ('none', 'created', 'exported', 'failed');
comment on type export_state is 'State of an export to an external system: none, created (not yet accepted), exported, failed (last attempt).';

create view delivery_state as
select q.delivery_id, q.connection_id, q.root_table, q.root_id, q.created_at,
       (case when q.ok then 'exported' when q.last_at is not null then 'failed' else 'created' end)::export_state as state,
       q.attempts, q.last_at, q.last_status, q.last_detail
from (
    select d.id as delivery_id, d.connection_id, d.root_table, d.root_id, d.created_at,
           (select count(*) from delivery_result x where x.delivery_id = d.id) as attempts,
           exists (select from delivery_result x where x.delivery_id = d.id and x.ok) as ok,
           (select max(x.at) from delivery_result x where x.delivery_id = d.id) as last_at,
           (select x.status from delivery_result x where x.delivery_id = d.id order by x.at desc, x.id desc limit 1) as last_status,
           (select x.detail from delivery_result x where x.delivery_id = d.id order by x.at desc, x.id desc limit 1) as last_detail
    from delivery d
) q;
comment on view delivery_state is 'State of each delivery, from its results.';
comment on column delivery_state.state is 'Exported once accepted; failed if the last attempt failed; created before any attempt.';
comment on column delivery_state.attempts is 'Number of attempts.';
comment on column delivery_state.last_at is 'Instant of the last attempt.';
comment on column delivery_state.last_status is 'HTTP status of the last attempt.';
comment on column delivery_state.last_detail is 'Detail of the last attempt.';

-- name: ConnectionDelivery :many
-- Deliveries with their connection and state; a connection lists its own by a filter on connection_id.
-- @anchor none
-- @permission master_data
select s.delivery_id as id, s.connection_id, s.root_table, s.root_id, s.created_at, s.state, s.attempts, s.last_at, s.last_status, s.last_detail
from delivery_state s;
