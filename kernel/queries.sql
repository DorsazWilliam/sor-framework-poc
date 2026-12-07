-- name: History :many
-- Events of a root, newest first: those of the partitions, then those the kernel read from the archive files (@archived).
-- Served after the root is read through its list view.
-- @anchor none
-- @needs any
select e.at, e.command, e.principal_id, e.for_id, e.tbl, e.row_id, e.changes
from (select h.id, h.at, h.command, h.principal_id, h.for_id, h.tbl, h.row_id, h.changes
      from event h where h.root_table = @root_table and h.root_id = @root_id
      union all
      select a.id, a.at, a.command, a.principal_id, a.for_id, a.tbl, a.row_id, a.changes
      from jsonb_populate_recordset(null::event, @archived::jsonb) a) e
order by e.at desc, e.id desc;

-- name: RunCancel :exec
-- Asks a run to stop between two roots.
update run set cancel_requested = true where id = any(@ids::bigint[]);

-- name: DeliveryResult :exec
-- Records the outcome of a delivery attempt.
insert into delivery_result (delivery_id, ok, status, detail)
select d.id, @ok::boolean, sqlc.narg(status)::integer, sqlc.narg(detail)::text from delivery d where d.id = any(@ids::bigint[]);
