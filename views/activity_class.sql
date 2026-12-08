create view activity_class as
select q.activity_id, q.user_id, q.hour_class_id, q.minutes as duration_min,
       coalesce(q.counted_min * q.minutes * q.hours_coef / nullif(sum(q.minutes * q.hours_coef) over w, 0), 0) as counted_min,
       coalesce(round(q.amount * q.minutes * q.rate_coef / nullif(sum(q.minutes * q.rate_coef) over w, 0), 2), 0) as amount
from (
    select p.id as activity_id, p.user_id, p.counted_min, p.amount, o.hour_class_id,
           case when o.hour_class_id is null then p.duration_min - coalesce(o.minutes, 0) else o.minutes end as minutes,
           coalesce(c.hours_coef, 1) as hours_coef, coalesce(c.rate_coef, 1) as rate_coef
    from activity_p p
    cross join lateral (
        select s.hour_class_id, sum(upper(s.span_tod * p.span_tod) - lower(s.span_tod * p.span_tod))::integer as minutes
        from hour_class_slot s
        where s.day_type = p.day_type and s.span_tod && p.span_tod
        group by rollup (s.hour_class_id)
    ) o
    left join hour_class c on c.id = o.hour_class_id
) q
where q.minutes > 0
window w as (partition by q.activity_id);
comment on view activity_class is 'Split of each activity by hour class touched, plus the part outside any class: its minutes, and its share of the counted minutes and of the amount of the activity, weighted by the coefficients of the class.';
comment on column activity_class.activity_id is 'Activity.';
comment on column activity_class.hour_class_id is 'Hour class; empty = outside any class.';
comment on column activity_class.duration_min is 'Real minutes in the class.';
comment on column activity_class.counted_min is 'Minutes counted, weighted by the hours coefficient.';
comment on column activity_class.amount is 'Share of the amount, weighted by the rate coefficient.';

-- name: ActivityClass :many
-- Split of an activity by hour class, plus the part outside any class.
-- @anchor user_id user
-- @permission activity
select c.*
from activity_class c
where c.activity_id = @activity_id and c.user_id = any(@reach::bigint[])
order by c.hour_class_id nulls first;
