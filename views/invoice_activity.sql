-- name: InvoiceActivity :many
-- Activities of an invoice: attached once invoiced, candidates while draft.
-- @anchor none
-- @permission invoice
select a.*
from activity_p a
where a.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = @invoice_id))
order by a.date, a.start_tod, a.id;
