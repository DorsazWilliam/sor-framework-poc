-- name: Profitability :many
-- Per folder and its project, over the activities of a period: durations, services, expenses billed and reimbursed,
-- realized (services and expenses billed), invoiced, balance (realized minus invoiced). Invoiced activities use their frozen values.
-- @anchor none
-- @permission invoice
select f.project_id, r.*
from (
    select r.folder_id,
           sum(r.duration_min)::integer as duration_min, sum(r.billed_min)::integer as billed_min,
           sum(r.services_amount) as services_amount, sum(r.expense_billed_amount) as expense_billed_amount, sum(r.expense_user_amount) as expense_user_amount,
           sum(r.realized_amount) as realized_amount, sum(r.invoiced_amount) as invoiced_amount, sum(r.balance_amount) as balance_amount
    from activity_revenue r
    where r.date between @date_from and @date_to
    group by r.folder_id
) r
join folder f on f.id = r.folder_id;
