-- name: AccountingExport :many
-- Exports of an invoice to the accounting system: state, attempts and last detail.
-- @anchor none
-- @permission invoice
select s.delivery_id as id, s.connection_id, s.created_at, s.state, s.attempts, s.last_at, s.last_status, s.last_detail
from delivery_state s
where s.root_table = 'invoice' and s.root_id = @invoice_id
order by s.delivery_id desc;
