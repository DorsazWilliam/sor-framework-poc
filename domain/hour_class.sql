create table hour_class (
    id bigint generated always as identity primary key,
    label text not null,
    hours_coef numeric(4,2) not null default 1 check (hours_coef >= 0),
    rate_coef numeric(4,2) not null default 1 check (rate_coef >= 0),
    requires_validation boolean not null default false
);
comment on table hour_class is 'A class of hours (night, week-end) weighting the hours counted and the rate.';
comment on column hour_class.label is 'Name of the class.';
comment on column hour_class.hours_coef is 'Coefficient on the minutes counted.';
comment on column hour_class.rate_coef is 'Coefficient on the rate.';
comment on column hour_class.requires_validation is 'Activities touching the class must be validated by the manager.';

create table hour_class_slot (
    id bigint generated always as identity primary key,
    hour_class_id bigint not null references hour_class,
    day_type smallint not null check (day_type between 1 and 8),
    span_tod int4range not null check (not isempty(span_tod) and lower(span_tod) >= 0 and upper(span_tod) <= 1440),
    constraint hour_class_slot_overlap exclude using gist (day_type with =, span_tod with &&)
);
comment on table hour_class_slot is 'A time slot of an hour class; a minute belongs to one class at most.';
comment on column hour_class_slot.hour_class_id is 'Hour class.';
comment on column hour_class_slot.day_type is 'ISO weekday 1 to 7, or 8 for a full public holiday.';
comment on column hour_class_slot.span_tod is 'Minutes of the day covered, half-open.';
create index hour_class_slot_class on hour_class_slot (hour_class_id);

create view day_profile as
select s.day_type,
       range_agg(s.span_tod) as classed,
       coalesce(range_agg(s.span_tod) filter (where c.requires_validation), '{}') as validating,
       array_agg(s.span_tod order by s.span_tod) as slots,
       array_agg(c.rate_coef - 1 order by s.span_tod) as rate_extra,
       array_agg(c.hours_coef - 1 order by s.span_tod) as hours_extra
from hour_class_slot s
join hour_class c on c.id = s.hour_class_id
group by s.day_type;
comment on view day_profile is 'Per day type: minutes covered by an hour class, by a class requiring validation, and the slots with their coefficients.';
comment on column day_profile.day_type is 'ISO weekday 1 to 7, or 8 for a full public holiday.';
comment on column day_profile.classed is 'Minutes of the day in some hour class.';
comment on column day_profile.validating is 'Minutes of the day in a class requiring validation.';
comment on column day_profile.slots is 'Slots of the day, in order.';
comment on column day_profile.rate_extra is 'Rate coefficient minus one of each slot.';
comment on column day_profile.hours_extra is 'Hours coefficient minus one of each slot.';

create function hour_class_extra(span int4range, slots int4range[], extra numeric[]) returns numeric
language plpgsql immutable parallel safe as $$
declare
  r numeric := 0;
begin
  for i in 1 .. coalesce(array_length(slots, 1), 0) loop
    if slots[i] && span then
      r := r + (upper(slots[i] * span) - lower(slots[i] * span)) * extra[i];
    end if;
  end loop;
  return r;
end $$;
comment on function hour_class_extra(int4range, int4range[], numeric[]) is 'Extra weighted minutes of a span: its overlap with each slot times the slot''s coefficient minus one.';
