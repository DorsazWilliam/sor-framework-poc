-- name: InvoiceRunCandidates :many
-- Projects with billable activities over a period and no draft invoice overlapping it: the invoices a run creates.
-- @anchor none
-- @permission invoice
select f.project_id, @date_from::date as date_from, @date_to::date as date_to
from billable_activity b
join folder f on f.id = b.folder_id
where b.date between @date_from::date and @date_to::date
  and not exists (select from invoice i
                  where i.project_id = f.project_id and i.invoiced_at is null
                    and i.date_from <= @date_to::date and i.date_to >= @date_from::date)
group by f.project_id
order by f.project_id;
