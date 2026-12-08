create table public_holiday (
    id bigint generated always as identity primary key,
    date date not null unique,
    label text not null,
    deducted_min integer check (deducted_min > 0 and deducted_min <= 1440)
);
comment on table public_holiday is 'A public holiday, full or partial.';
comment on column public_holiday.date is 'Date.';
comment on column public_holiday.label is 'Name of the holiday.';
comment on column public_holiday.deducted_min is 'Minutes deducted from the day; empty = the whole day.';
