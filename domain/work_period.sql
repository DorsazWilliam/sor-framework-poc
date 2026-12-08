create table work_period (
    id bigint generated always as identity primary key,
    user_id bigint not null references "user",
    valid_from date not null,
    week_min integer[] not null check (array_length(week_min, 1) = 7 and 0 <= all (week_min) and 1440 >= all (week_min)),
    vacation_days numeric(5,2) not null check (vacation_days >= 0),
    activity_pct numeric(5,2) not null default 100 check (activity_pct > 0 and activity_pct <= 100),
    unique (user_id, valid_from)
);
comment on table work_period is 'Working terms of a user from a date until the next period.';
comment on column work_period.user_id is 'User.';
comment on column work_period.valid_from is 'First day of the period.';
comment on column work_period.week_min is 'Full-time minutes per ISO weekday, Monday to Sunday.';
comment on column work_period.vacation_days is 'Vacation days per full year.';
comment on column work_period.activity_pct is 'Activity rate applied to the minutes due and the vacation.';

create view work_period_span as
select w.id, w.user_id, w.valid_from, coalesce(min(n.valid_from), 'infinity') as valid_to,
       w.week_min, w.vacation_days, w.activity_pct
from work_period w
left join work_period n on n.user_id = w.user_id and n.valid_from > w.valid_from
group by w.id, w.user_id;
comment on view work_period_span is 'Work periods with their end: the start of the next period of the user (excluded).';
comment on column work_period_span.valid_to is 'First day after the period.';

create view work_start as
select w.user_id, min(w.valid_from) as first_day
from work_period w
group by w.user_id;
comment on view work_start is 'First day of the first work period of each user: where balances start.';
comment on column work_start.first_day is 'First day worked.';

create function work_due(user_id bigint, date_from date, date_to date, out due_min numeric, out vacation_min numeric)
language sql stable parallel safe as $$
  select coalesce(sum((d.week_total - d.holiday_total) * s.activity_pct / 100), 0),
         coalesce(sum((s.e - s.s + 1)::numeric / s.year_days * s.vacation_days * s.week_sum / 5 * s.activity_pct / 100), 0)
  from (
    select w.week_min, w.vacation_days, w.activity_pct,
           (select sum(m) from unnest(w.week_min) m) as week_sum,
           greatest(w.valid_from, make_date(y, 1, 1), work_due.date_from) as s,
           least(w.valid_to - 1, make_date(y, 12, 31), work_due.date_to) as e,
           make_date(y + 1, 1, 1) - make_date(y, 1, 1) as year_days
    from work_period_span w
    cross join generate_series(extract(year from greatest(w.valid_from, work_due.date_from))::integer,
                               extract(year from least(w.valid_to - 1, work_due.date_to))::integer) y
    where w.user_id = work_due.user_id and w.valid_from <= work_due.date_to and w.valid_to > work_due.date_from
  ) s
  cross join lateral (
    select (select sum(s.week_min[k] * ((s.e - s.s + 1) / 7 + case when (k - extract(isodow from s.s)::integer + 7) % 7 < (s.e - s.s + 1) % 7 then 1 else 0 end))
            from generate_series(1, 7) k) as week_total,
           (select coalesce(sum(least(coalesce(h.deducted_min, s.week_min[extract(isodow from h.date)::integer]), s.week_min[extract(isodow from h.date)::integer])), 0)
            from public_holiday h where h.date between s.s and s.e) as holiday_total
  ) d
  where s.s <= s.e $$;
comment on function work_due(bigint, date, date) is 'Minutes due and vacation minutes earned by a user over [date_from, date_to]: weekdays counted in closed form per work period and year, public holidays deducted, prorated by the activity rate.';
