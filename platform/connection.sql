-- name: ConnectionAdvance :exec
-- Records a pull of connections: its cursor (kept when empty), the instant and the error if any.
update connection set cursor = coalesce(sqlc.narg(cursor)::text, cursor), pulled_at = sor_now(), pull_error = sqlc.narg(pull_error)::text
where id = any(@ids::bigint[]);
