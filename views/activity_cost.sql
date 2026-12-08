create view activity_cost as
select q.*, q.services_amount - q.cost_amount as services_margin_amount, q.balance_amount - q.cost_amount as balance_margin_amount
from (
    select r.*, c.hourly_cost, coalesce(round(r.counted_min * c.hourly_cost / 60.0, 2), 0) as cost_amount
    from activity_revenue r
    left join cost_rate_span c on c.user_id = r.user_id and r.date >= c.valid_from and r.date < c.valid_to
) q;
comment on view activity_cost is 'Revenue lines with the cost of each activity: counted minutes times the hourly cost in force at its date (0 on expense lines). Sensitive.';
comment on column activity_cost.hourly_cost is 'Hourly cost of the user at the date.';
comment on column activity_cost.cost_amount is 'Cost of the activity.';
comment on column activity_cost.services_margin_amount is 'Services minus cost.';
comment on column activity_cost.balance_margin_amount is 'Balance minus cost.';
