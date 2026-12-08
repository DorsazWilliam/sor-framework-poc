-- name: TimesheetDay :many
-- Days of a user over a period: minutes due and counted, public holiday, whether the day is locked.
-- @anchor user_id user
-- @permission activity
select @user_id::bigint as user_id, d.date, round(w.due_min)::integer as due_min, coalesce(s.done_min, 0)::integer as done_min,
       h.label as holiday, coalesce(d.date <@ l.dates, false) as locked
from generate_series(@date_from::date, @date_to::date, interval '1 day') g
cross join lateral (select g::date as date) d
cross join lateral work_due(@user_id::bigint, d.date, d.date) w
left join (
    select a.date, sum(a.counted_min) as done_min
    from activity_p a
    where a.user_id = @user_id::bigint and a.date between @date_from::date and @date_to::date
    group by a.date
) s on s.date = d.date
left join public_holiday h on h.date = d.date
left join lock_user l on l.user_id = @user_id::bigint
where @user_id::bigint = any(@reach::bigint[])
order by d.date;
