create view activity_revenue as
select q.*, q.realized_amount - q.invoiced_amount as balance_amount
from (
    select r.*, r.services_amount + r.expense_billed_amount as realized_amount,
           case when r.invoice_id is null then 0 else r.services_amount + r.expense_billed_amount end as invoiced_amount
    from (
        select a.id as activity_id, a.user_id, a.date, a.project_id, a.folder_id, a.invoice_id,
               a.duration_min::integer as duration_min, a.billed_min::integer as billed_min, a.counted_min,
               a.amount as services_amount, 0::numeric as expense_billed_amount, 0::numeric as expense_user_amount
        from activity_p a
        union all
        select a.id, a.user_id, a.date, a.project_id, a.folder_id, a.invoice_id,
               0, 0, 0, 0::numeric, e.billed_amount, e.user_amount
        from expense_p e
        join activity_p a on a.id = e.activity_id
    ) r
) q;
comment on view activity_revenue is 'Revenue lines of the activities: one line per activity (services) and one per expense (expenses billed and reimbursed); realized, invoiced and balance per line.';
comment on column activity_revenue.activity_id is 'Activity of the line.';
comment on column activity_revenue.duration_min is 'Real duration (activity line).';
comment on column activity_revenue.billed_min is 'Billed duration (activity line).';
comment on column activity_revenue.counted_min is 'Counted duration (activity line).';
comment on column activity_revenue.services_amount is 'Amount of the activity (activity line).';
comment on column activity_revenue.expense_billed_amount is 'Expense billed (expense line).';
comment on column activity_revenue.expense_user_amount is 'Expense reimbursed to the user (expense line).';
comment on column activity_revenue.realized_amount is 'Services plus expenses billed.';
comment on column activity_revenue.invoiced_amount is 'Realized amount of a line of an invoiced activity, else 0.';
comment on column activity_revenue.balance_amount is 'Realized minus invoiced.';
