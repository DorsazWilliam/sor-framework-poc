create table cost_rate (
    id bigint generated always as identity primary key,
    user_id bigint not null references "user",
    valid_from date not null,
    hourly_cost numeric(10,2) not null check (hourly_cost >= 0),
    unique (user_id, valid_from)
);
comment on table cost_rate is 'Hourly cost of a user from a date until the next one. Sensitive.';
comment on column cost_rate.user_id is 'User.';
comment on column cost_rate.valid_from is 'First day of the cost.';
comment on column cost_rate.hourly_cost is 'Cost of one hour of the user.';

create view cost_rate_span as
select c.id, c.user_id, c.valid_from, coalesce(min(n.valid_from), 'infinity') as valid_to, c.hourly_cost
from cost_rate c
left join cost_rate n on n.user_id = c.user_id and n.valid_from > c.valid_from
group by c.id, c.user_id;
comment on view cost_rate_span is 'Cost rates with their end: the start of the next cost rate of the user (excluded). Sensitive.';
comment on column cost_rate_span.valid_to is 'First day after the cost rate.';
