-- name: Balance :many
-- Hours and vacation balances per user in reach over [date_from, date_to], nothing after today, in minutes.
-- Carried = done minus due from the first work period of the user to date_from excluded.
-- @anchor user_id user
-- @permission activity
select u.id as user_id, k.carried_min, k.due_min, k.done_min, k.carried_min + k.done_min - k.due_min as balance_min,
       k.vac_carried_min, k.vac_available_min, k.vac_taken_min, k.vac_carried_min + k.vac_available_min - k.vac_taken_min as vac_balance_min
from "user" u
left join work_start s on s.user_id = u.id
left join (
    select x.user_id,
           sum(x.counted_min) filter (where x.date < cast(@date_from as date) and x.date >= ws.first_day) as done_before,
           sum(x.counted_min) filter (where x.date >= cast(@date_from as date)) as done,
           sum(x.duration_min) filter (where x.kind = 'vacation' and x.date < cast(@date_from as date) and x.date >= ws.first_day) as vac_before,
           sum(x.duration_min) filter (where x.kind = 'vacation' and x.date >= cast(@date_from as date)) as vac_taken
    from activity_p x
    left join work_start ws on ws.user_id = x.user_id
    where x.date <= least(cast(@date_to as date), sor_today()) and x.user_id = any(@reach::bigint[])
    group by x.user_id
) d on d.user_id = u.id
cross join lateral work_due(u.id, s.first_day, cast(@date_from as date) - 1) w0
cross join lateral work_due(u.id, cast(@date_from as date), least(cast(@date_to as date), sor_today())) w1
cross join lateral (
    select round(coalesce(d.done_before, 0) - w0.due_min)::integer as carried_min,
           round(w1.due_min)::integer as due_min,
           coalesce(d.done, 0)::integer as done_min,
           round(w0.vacation_min - coalesce(d.vac_before, 0))::integer as vac_carried_min,
           round(w1.vacation_min)::integer as vac_available_min,
           coalesce(d.vac_taken, 0)::integer as vac_taken_min
) k
where u.kind = 'human' and u.id = any(@reach::bigint[])
order by u.name;
