create table company (
    id bigint generated always as identity primary key check (id = 1),
    name text not null,
    address text not null default '',
    vat_no text not null default '',
    currency text not null default 'CHF' check (currency ~ '^[A-Z]{3}$')
);
comment on table company is 'The company using the system; a single row (id 1).';
comment on column company.name is 'Company name.';
comment on column company.address is 'Postal address, one line per line.';
comment on column company.vat_no is 'VAT number.';
comment on column company.currency is 'ISO 4217 currency of all amounts.';

create table period_lock (
    id bigint generated always as identity primary key,
    company_id bigint not null default 1 references company,
    date_from date not null,
    date_to date not null,
    user_id bigint references "user",
    constraint period_lock_dates check (date_from <= date_to)
);
comment on table period_lock is 'A period in which no activity or expense can be written, for one user or all.';
comment on column period_lock.company_id is 'Company (always 1); locking a period locks the company row.';
comment on column period_lock.date_from is 'First day locked.';
comment on column period_lock.date_to is 'Last day locked.';
comment on column period_lock.user_id is 'User locked; empty = all users.';

create view lock_user as
select u.id as user_id, range_agg(daterange(l.date_from, l.date_to, '[]')) as dates
from "user" u
join period_lock l on l.user_id is null or l.user_id = u.id
group by u.id;
comment on view lock_user is 'Dates locked for each user: the locks of all users and the user''s own.';
comment on column lock_user.dates is 'Locked dates.';
