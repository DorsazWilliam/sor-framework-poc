create function sor_now() returns timestamptz language sql stable parallel safe as
$$ select coalesce(nullif(current_setting('sor.now', true), '')::timestamptz, transaction_timestamp()) $$;
comment on function sor_now() is 'The instant of the request: transaction timestamp, pinnable by the setting sor.now.';

create function sor_today() returns date language sql stable parallel safe as $$ select sor_now()::date $$;
comment on function sor_today() is 'The date of sor_now() in the database time zone.';

create function sor_diff(o jsonb, n jsonb) returns jsonb language sql immutable as
$$ select coalesce(jsonb_object_agg(k, jsonb_build_array(o->k, n->k)), '{}'::jsonb)
   from jsonb_object_keys(coalesce(n, o)) k where (o->k) is distinct from (n->k) $$;
comment on function sor_diff(jsonb, jsonb) is 'Changed columns of a row: {column: [before, after]}.';

create function sor_append_only() returns trigger language plpgsql as
$$ begin
  raise exception '% is append-only', tg_table_name using errcode = '23514';
end $$;
comment on function sor_append_only() is 'Refuses update and delete on an append-only table.';

create function sor_partitions(tbl regclass) returns table (part regclass, lo timestamptz, hi timestamptz)
language sql stable as
$$ select p.relid::regclass, b[1]::timestamptz, b[2]::timestamptz
   from pg_partition_tree(tbl) p join pg_class c on c.oid = p.relid,
        regexp_match(pg_get_expr(c.relpartbound, c.oid), $re$FROM \('([^']+)'\) TO \('([^']+)'\)$re$) b
   where p.isleaf $$;
comment on function sor_partitions(regclass) is 'The range partitions of a table on an instant, with their bounds.';

create type root_ref as (root_table text, root_id bigint);
comment on type root_ref is 'A root: its table and id; ordered as the rows of an archive file.';

create type run_state as enum ('queued', 'running', 'done', 'cancelled', 'failed');
comment on type run_state is 'Lifecycle of a run.';

create table file (
    id bigint generated always as identity primary key,
    hash text not null unique check (hash ~ '^[0-9a-f]{64}$'),
    size bigint not null check (size >= 0),
    type text not null,
    name text not null,
    created_at timestamptz not null default sor_now()
);
comment on table file is 'A content-addressed blob of the object storage.';
comment on column file.hash is 'SHA-256 of the content, hex; the blob key.';
comment on column file.size is 'Size in bytes.';
comment on column file.type is 'Media type.';
comment on column file.name is 'File name.';
comment on column file.created_at is 'When the file was registered.';

create table archive (
    id bigint generated always as identity primary key,
    tbl text not null,
    period daterange not null,
    part integer not null check (part >= 1),
    file_id bigint not null references file,
    rows bigint not null check (rows > 0),
    first_root root_ref not null,
    last_root root_ref not null,
    created_at timestamptz not null default sor_now(),
    unique (tbl, period, part)
);
comment on table archive is 'A Parquet file of the rows of an archived partition, its rows sorted by root; a partition is one or several files.';
comment on column archive.tbl is 'Table whose partition the file holds.';
comment on column archive.period is 'Period of the partition, in UTC dates.';
comment on column archive.part is 'Rank of the file in the partition, from 1.';
comment on column archive.file_id is 'The Parquet file.';
comment on column archive.rows is 'Number of rows of the file.';
comment on column archive.first_root is 'Root of the first row of the file.';
comment on column archive.last_root is 'Root of the last row of the file.';
comment on column archive.created_at is 'When the file was archived.';

create table event (
    id bigint generated always as identity,
    at timestamptz not null default sor_now(),
    call uuid not null,
    command text not null,
    principal_id bigint not null,
    for_id bigint,
    tbl text not null,
    row_id bigint not null,
    root_table text not null,
    root_id bigint not null,
    changes jsonb not null,
    primary key (id, at)
) partition by range (at);
comment on table event is 'One row per row changed by a command, written by the effect statement itself.';
comment on column event.at is 'Instant of the command.';
comment on column event.call is 'Groups the events of one command invocation.';
comment on column event.command is 'Command name.';
comment on column event.principal_id is 'Principal who ran the command.';
comment on column event.for_id is 'Human the principal acted for, if any.';
comment on column event.tbl is 'Table of the changed row.';
comment on column event.row_id is 'Id of the changed row.';
comment on column event.root_table is 'Root table of the changed row.';
comment on column event.root_id is 'Root id of the changed row.';
comment on column event.changes is 'Changed columns: {column: [before, after]}.';
create index event_root on event (root_table, root_id, at);
create index event_call on event (call, id);

create table run (
    id bigint generated always as identity primary key,
    name text not null,
    input jsonb not null default '{}',
    owner_id bigint not null,
    principal_id bigint not null,
    for_id bigint,
    state run_state not null default 'queued',
    total integer not null default 0,
    done integer not null default 0,
    rejected jsonb not null default '[]',
    error text,
    cancel_requested boolean not null default false,
    created_at timestamptz not null default sor_now(),
    finished_at timestamptz
);
comment on table run is 'A command executed over a set of roots, in one job and one transaction.';
comment on column run.name is 'Run name.';
comment on column run.input is 'Params of the candidates view.';
comment on column run.owner_id is 'Effective identity who started the run (the human an agent acted for); the run is theirs.';
comment on column run.principal_id is 'Principal who started the run.';
comment on column run.for_id is 'Human the principal acted for, if any.';
comment on column run.state is 'Lifecycle state.';
comment on column run.total is 'Number of candidate roots.';
comment on column run.done is 'Number of roots processed.';
comment on column run.rejected is 'Roots refused: [{input, code, id, conditions, row, constraint}].';
comment on column run.error is 'Failure message.';
comment on column run.cancel_requested is 'Set by run.cancel; read by the run between two roots.';
comment on column run.created_at is 'When the run was queued.';
comment on column run.finished_at is 'When the run ended.';

create table saved_view (
    id bigint generated always as identity primary key,
    owner_id bigint not null,
    screen text not null,
    name text not null,
    state jsonb not null default '{}',
    unique (owner_id, screen, name)
);
comment on table saved_view is 'A named state (params, wrap, columns) of a screen, owned by a principal.';
comment on column saved_view.owner_id is 'Principal owning the saved view.';
comment on column saved_view.screen is 'Screen id.';
comment on column saved_view.name is 'Name.';
comment on column saved_view.state is 'Params, wrap and columns.';

create table connection (
    id bigint generated always as identity primary key,
    kind text not null,
    name text not null,
    endpoint text not null,
    secret_name text,
    subject text not null,
    cursor text,
    pulled_at timestamptz,
    pull_error text
);
comment on table connection is 'An external system.';
comment on column connection.kind is 'Kind of system.';
comment on column connection.name is 'Name.';
comment on column connection.endpoint is 'Base URL.';
comment on column connection.secret_name is 'Name of the secret in the vault.';
comment on column connection.subject is 'Subject of the principal acting for the connection.';
comment on column connection.cursor is 'Cursor of the last pull.';
comment on column connection.pulled_at is 'Instant of the last pull.';
comment on column connection.pull_error is 'Error of the last pull.';

create table delivery (
    id bigint generated always as identity primary key,
    connection_id bigint not null references connection,
    path text not null,
    content_type text not null,
    body text not null,
    root_table text not null,
    root_id bigint not null,
    principal_id bigint not null,
    created_at timestamptz not null default sor_now()
);
comment on table delivery is 'An outgoing message to an external system: any content, posted to the endpoint of the connection plus its path by a job.';
comment on column delivery.connection_id is 'Target connection.';
comment on column delivery.path is 'Path appended to the endpoint of the connection.';
comment on column delivery.content_type is 'Media type of the body.';
comment on column delivery.body is 'Body sent.';
comment on column delivery.root_table is 'Root table of the delivered row.';
comment on column delivery.root_id is 'Root id of the delivered row.';
comment on column delivery.principal_id is 'Principal who caused the delivery.';
comment on column delivery.created_at is 'When the delivery was written.';
create index delivery_root on delivery (root_table, root_id);
create trigger delivery_append_only before update or delete on delivery
    for each row execute function sor_append_only();

create table delivery_result (
    id bigint generated always as identity primary key,
    delivery_id bigint not null references delivery,
    at timestamptz not null default sor_now(),
    ok boolean not null,
    status integer,
    detail text
);
comment on table delivery_result is 'Outcome of one delivery attempt.';
comment on column delivery_result.delivery_id is 'Delivery attempted.';
comment on column delivery_result.at is 'Instant of the attempt.';
comment on column delivery_result.ok is 'Whether the system accepted it.';
comment on column delivery_result.status is 'HTTP status.';
comment on column delivery_result.detail is 'Response or error detail.';
create index delivery_result_delivery on delivery_result (delivery_id);
create trigger delivery_result_append_only before update or delete on delivery_result
    for each row execute function sor_append_only();

create type export_state as enum ('none', 'created', 'exported', 'failed');
comment on type export_state is 'State of an export to an external system: none, created (not yet accepted), exported, failed (last attempt).';

create view delivery_state as
select q.delivery_id, q.connection_id, q.root_table, q.root_id, q.created_at,
       (case when q.ok then 'exported' when q.last_at is not null then 'failed' else 'created' end)::export_state as state,
       q.attempts, q.last_at, q.last_status, q.last_detail
from (
    select d.id as delivery_id, d.connection_id, d.root_table, d.root_id, d.created_at,
           (select count(*) from delivery_result x where x.delivery_id = d.id) as attempts,
           exists (select from delivery_result x where x.delivery_id = d.id and x.ok) as ok,
           (select max(x.at) from delivery_result x where x.delivery_id = d.id) as last_at,
           (select x.status from delivery_result x where x.delivery_id = d.id order by x.at desc, x.id desc limit 1) as last_status,
           (select x.detail from delivery_result x where x.delivery_id = d.id order by x.at desc, x.id desc limit 1) as last_detail
    from delivery d
) q;
comment on view delivery_state is 'State of each delivery, from its results.';
comment on column delivery_state.state is 'Exported once accepted; failed if the last attempt failed; created before any attempt.';
comment on column delivery_state.attempts is 'Number of attempts.';
comment on column delivery_state.last_at is 'Instant of the last attempt.';
comment on column delivery_state.last_status is 'HTTP status of the last attempt.';
comment on column delivery_state.last_detail is 'Detail of the last attempt.';


create table account (
    id bigint generated always as identity primary key,
    external_id text not null unique,
    name text not null,
    address text not null default '',
    archived boolean not null default false
);
comment on table account is 'A client; imported from the accounting system.';
comment on column account.external_id is 'Id in the accounting system.';
comment on column account.name is 'Client name.';
comment on column account.address is 'Billing address, one line per line.';
comment on column account.archived is 'Archived clients are hidden from choices.';


create type expense_mode as enum ('both', 'user_only', 'billing_only');
comment on type expense_mode is 'Who an expense concerns: reimbursed to the user and billed, user only, or billing only.';

create table expense_type (
    id bigint generated always as identity primary key,
    name text not null,
    by_quantity boolean not null default false,
    unit_price numeric(10,2) check (unit_price >= 0),
    billing_unit_price numeric(10,2) check (billing_unit_price >= 0),
    mode expense_mode not null default 'both',
    archived boolean not null default false,
    constraint expense_type_prices check (not by_quantity or (unit_price is not null and billing_unit_price is not null))
);
comment on table expense_type is 'A type of expense, entered by amount or by quantity.';
comment on column expense_type.name is 'Name of the type.';
comment on column expense_type.by_quantity is 'Entered as a quantity priced by the type, instead of an amount.';
comment on column expense_type.unit_price is 'Price of one unit reimbursed to the user.';
comment on column expense_type.billing_unit_price is 'Price of one unit billed to the client.';
comment on column expense_type.mode is 'Default mode of its expenses.';
comment on column expense_type.archived is 'Archived types are hidden from choices.';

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

create type task_kind as enum ('service', 'absence', 'vacation');
comment on type task_kind is 'Kind of task: a service rendered, an absence, or vacation.';
create type billing_mode as enum ('always', 'sometimes', 'never');
comment on type billing_mode is 'How a task is billed: always the real duration, sometimes an entered duration, never.';

create table task (
    id bigint generated always as identity primary key,
    name text not null,
    kind task_kind not null default 'service',
    billing billing_mode not null default 'always',
    requires_validation boolean not null default false,
    counts_hours boolean not null default true,
    rate numeric(10,2) check (rate >= 0),
    archived boolean not null default false
);
comment on table task is 'A type of task, from a global catalog, allowed folder by folder.';
comment on column task.name is 'Task name.';
comment on column task.kind is 'Service, absence or vacation.';
comment on column task.billing is 'Billed duration: always the real duration, sometimes an entered duration, never.';
comment on column task.requires_validation is 'Its activities must be validated by the manager.';
comment on column task.counts_hours is 'Its activities count in the hours done.';
comment on column task.rate is 'Hourly rate of the task, used when neither the folder nor the project has one.';
comment on column task.archived is 'Archived tasks are hidden from choices.';

create type principal_kind as enum ('human', 'agent', 'service');
comment on type principal_kind is 'Kind of principal.';
create type lang as enum ('fr', 'de', 'en');
comment on type lang is 'UI language.';

create table "user" (
    id bigint generated always as identity primary key,
    kind principal_kind not null default 'human',
    subject text not null unique,
    name text not null,
    manager_id bigint references "user",
    lang lang not null default 'fr',
    archived boolean not null default false,
    check (manager_id <> id)
);
comment on table "user" is 'A principal: a human, an agent acting for humans, or a service.';
comment on column "user".kind is 'Human, agent or service.';
comment on column "user".subject is 'Subject (sub) of the identity provider.';
comment on column "user".name is 'Display name.';
comment on column "user".manager_id is 'Manager of a human; validates the activities of the team.';
comment on column "user".lang is 'UI language.';
comment on column "user".archived is 'Archived principals cannot sign in.';
create index user_manager on "user" (manager_id);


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

create table project (
    id bigint generated always as identity primary key,
    external_id text not null unique,
    account_id bigint not null references account,
    name text not null,
    rate numeric(10,2) check (rate >= 0),
    entry_closed boolean not null default false,
    archived boolean not null default false,
    lead_user_id bigint references "user"
);
comment on table project is 'A project of a client; activities are entered in its folders.';
comment on column project.external_id is 'Id in the accounting system.';
comment on column project.account_id is 'Client billed for the project.';
comment on column project.name is 'Project name.';
comment on column project.rate is 'Hourly rate of the project, used when the folder has none.';
comment on column project.entry_closed is 'No activity can be entered in the project.';
comment on column project.archived is 'Archived projects accept no activity.';
comment on column project.lead_user_id is 'User responsible for the project.';
create index project_account on project (account_id);

create view project_p as
select p.*, not p.entry_closed and not p.archived as entry_open
from project p;
comment on view project_p is 'Projection of project.';
comment on column project_p.entry_open is 'Activities can be entered: the project is open and not archived.';


create table folder (
    id bigint generated always as identity primary key,
    project_id bigint not null references project,
    parent_id bigint,
    name text not null,
    rate numeric(10,2) check (rate >= 0),
    estimated_min integer check (estimated_min >= 0),
    entry_closed boolean not null default false,
    unique (project_id, id),
    foreign key (project_id, parent_id) references folder (project_id, id),
    check (parent_id <> id)
);
comment on table folder is 'A node of the folder tree of a project; activities are entered on a folder.';
comment on column folder.project_id is 'Project of the folder.';
comment on column folder.parent_id is 'Parent folder, in the same project.';
comment on column folder.name is 'Folder name.';
comment on column folder.rate is 'Hourly rate of the folder; its own value, not inherited.';
comment on column folder.estimated_min is 'Estimated duration; activities of a folder whose real total exceeds it must be validated.';
comment on column folder.entry_closed is 'No activity can be entered in the folder.';

create view folder_p as
select f.*, not f.entry_closed and p.entry_open as entry_open
from folder f
left join project_p p on p.id = f.project_id;
comment on view folder_p is 'Projection of folder.';
comment on column folder_p.entry_open is 'Activities can be entered: the folder is open and so is its project.';

create table folder_task (
    id bigint generated always as identity primary key,
    folder_id bigint not null references folder,
    task_id bigint not null references task,
    unique (folder_id, task_id)
);
comment on table folder_task is 'A task allowed in a folder.';
comment on column folder_task.folder_id is 'Folder.';
comment on column folder_task.task_id is 'Task allowed.';


create type permission as enum ('activity', 'expense', 'invoice', 'invoice_state', 'period_lock', 'validation', 'cost',
    'master_data', 'scope_direct', 'scope_tree', 'scope_all', 'accounting_sync', 'ocr', 'system');
comment on type permission is 'A permission (named right) granted by a group.';

create table user_group (
    id bigint generated always as identity primary key,
    name text not null unique,
    admin boolean not null default false
);
comment on table user_group is 'A group of principals; its permissions are granted to its members.';
comment on column user_group.name is 'Group name.';
comment on column user_group.admin is 'Members have every permission.';

create table user_group_member (
    id bigint generated always as identity primary key,
    user_group_id bigint not null references user_group,
    user_id bigint not null references "user",
    unique (user_group_id, user_id)
);
comment on table user_group_member is 'Membership of a principal in a group.';
comment on column user_group_member.user_group_id is 'Group.';
comment on column user_group_member.user_id is 'Member.';
create index user_group_member_user on user_group_member (user_id);

create table user_group_permission (
    id bigint generated always as identity primary key,
    user_group_id bigint not null references user_group,
    permission permission not null,
    unique (user_group_id, permission)
);
comment on table user_group_permission is 'A permission granted to the members of a group.';
comment on column user_group_permission.user_group_id is 'Group.';
comment on column user_group_permission.permission is 'Permission granted.';

create type team_scope as enum ('direct', 'tree', 'all');
comment on type team_scope is 'Extent of a team reach: the direct reports, the whole subtree of reports, every other human.';

create view user_group_team as
select p.user_group_id, (case p.permission when 'scope_direct' then 'direct' when 'scope_tree' then 'tree' else 'all' end)::team_scope as team
from user_group_permission p
where p.permission in ('scope_direct', 'scope_tree', 'scope_all')
union
select g.id, unnest(enum_range(null::team_scope))
from user_group g
where g.admin;
comment on view user_group_team is 'Team reach each group grants, one row per extent: scope_direct grants the direct reports, scope_tree the whole subtree, scope_all every other human; an admin group grants all three.';
comment on column user_group_team.user_group_id is 'Group.';
comment on column user_group_team.team is 'Extent of the team reach it grants.';


create table user_task_rate (
    id bigint generated always as identity primary key,
    user_id bigint not null references "user",
    task_id bigint not null references task,
    rate numeric(10,2) not null check (rate >= 0),
    unique (user_id, task_id)
);
comment on table user_task_rate is 'Hourly rate of a user for a task; replaces every other rate.';
comment on column user_task_rate.user_id is 'User.';
comment on column user_task_rate.task_id is 'Task.';
comment on column user_task_rate.rate is 'Hourly rate.';

create table activity (
    id bigint generated always as identity primary key,
    user_id bigint not null references "user",
    date date not null,
    start_tod smallint not null check (start_tod between 0 and 1439),
    duration_min smallint not null check (duration_min > 0),
    billed_min smallint check (billed_min >= 0),
    folder_id bigint not null references folder,
    task_id bigint not null references task,
    description text not null default '',
    validated_by bigint references "user",
    validated_at timestamptz,
    invoice_id bigint,
    frozen_rate numeric(10,2),
    frozen_billed_min smallint,
    frozen_amount numeric(12,2),
    constraint activity_end check (start_tod + duration_min <= 1440),
    constraint activity_validation check ((validated_by is null) = (validated_at is null)),
    constraint activity_invoiced check ((invoice_id is null) = (frozen_amount is null))
);
comment on table activity is 'Time spent by a user on a task in a folder, on a date.';
comment on column activity.user_id is 'User who did the work.';
comment on column activity.date is 'Date of the work.';
comment on column activity.start_tod is 'Start, minute of the day.';
comment on column activity.duration_min is 'Real duration.';
comment on column activity.billed_min is 'Billed duration entered, for a task billed sometimes; empty = the real duration.';
comment on column activity.folder_id is 'Folder worked on.';
comment on column activity.task_id is 'Task done.';
comment on column activity.description is 'What was done.';
comment on column activity.validated_by is 'Manager who validated the activity.';
comment on column activity.validated_at is 'When the activity was validated.';
comment on column activity.invoice_id is 'Invoice the activity is billed on; stamped when the invoice is marked invoiced.';
comment on column activity.frozen_rate is 'Rate of its projection when invoiced.';
comment on column activity.frozen_billed_min is 'Billed duration of its projection when invoiced.';
comment on column activity.frozen_amount is 'Amount of its projection when invoiced.';
create index activity_user_date on activity (user_id, date) include (start_tod, duration_min, task_id);
create index activity_date on activity (date, id);
create index activity_folder on activity (folder_id, date) include (duration_min);
create index activity_invoice on activity (invoice_id) where invoice_id is not null;

create table expense (
    id bigint generated always as identity primary key,
    activity_id bigint not null references activity,
    expense_type_id bigint not null references expense_type,
    quantity numeric(10,2) check (quantity >= 0),
    amount numeric(10,2) check (amount >= 0),
    mode expense_mode,
    receipt_file_id bigint references file,
    ocr_amount numeric(10,2),
    frozen_user_amount numeric(10,2),
    frozen_billed_amount numeric(10,2)
);
comment on table expense is 'An expense line of an activity.';
comment on column expense.activity_id is 'Activity the expense belongs to.';
comment on column expense.expense_type_id is 'Type of expense.';
comment on column expense.quantity is 'Quantity, for a type by quantity.';
comment on column expense.amount is 'Amount paid, for a type by amount.';
comment on column expense.mode is 'Mode of the expense; empty = the mode of its type.';
comment on column expense.receipt_file_id is 'Receipt (scan or photo).';
comment on column expense.ocr_amount is 'Amount read on the receipt by OCR.';
comment on column expense.frozen_user_amount is 'Amount reimbursed to the user of its projection when invoiced.';
comment on column expense.frozen_billed_amount is 'Amount billed of its projection when invoiced.';
create index expense_activity on expense (activity_id);

create view folder_spent as
select f.id as folder_id, f.estimated_min,
       (select coalesce(sum(b.duration_min), 0) from activity b where b.folder_id = f.id) as spent_min
from folder f
where f.estimated_min is not null;
comment on view folder_spent is 'Real duration spent in each folder having an estimate.';
comment on column folder_spent.spent_min is 'Sum of the real durations of the folder.';

create view activity_p as
select q.id, q.user_id, q.date, q.start_tod, q.duration_min, q.folder_id, q.task_id, q.description,
       q.validated_by, q.validated_at, q.invoice_id,
       q.project_id, q.day_type, q.span_tod, q.kind, q.billed_min, q.rate,
       coalesce(q.frozen_amount, round(q.rate * q.billed_min / 60.0
           * case when q.span_tod && dp.classed then (q.duration_min + hour_class_extra(q.span_tod, dp.slots, dp.rate_extra)) / q.duration_min else 1 end, 2)) as amount,
       case when not q.counts_hours then 0
            when q.span_tod && dp.classed then round(q.duration_min + hour_class_extra(q.span_tod, dp.slots, dp.hours_extra))::integer
            else q.duration_min::integer end as counted_min,
       q.requires_validation or coalesce(q.span_tod && dp.validating, false) or coalesce(fs.spent_min > fs.estimated_min, false) as to_validate,
       q.not_locked, q.not_invoiced, q.not_validated, q.is_validated, q.entry_open, q.task_allowed
from (
    select a.id, a.user_id, a.date, a.start_tod, a.duration_min, a.folder_id, a.task_id, a.description,
           a.validated_by, a.validated_at, a.invoice_id, a.frozen_rate, a.frozen_billed_min, a.frozen_amount,
           f.project_id, f.entry_open, t.kind, t.counts_hours, t.requires_validation,
           case when h.id is not null then 8 else extract(isodow from a.date)::integer end as day_type,
           int4range(a.start_tod, a.start_tod + a.duration_min) as span_tod,
           coalesce(a.frozen_billed_min, case t.billing when 'always' then a.duration_min
                                                        when 'sometimes' then coalesce(a.billed_min, a.duration_min) else 0 end) as billed_min,
           coalesce(a.frozen_rate, ur.rate, f.rate, p.rate, t.rate, 0) as rate,
           not coalesce(a.date <@ lu.dates, false) as not_locked,
           a.invoice_id is null as not_invoiced,
           a.validated_at is null as not_validated,
           a.validated_at is not null as is_validated,
           ft.id is not null as task_allowed
    from activity a
    left join task t on t.id = a.task_id
    left join folder_p f on f.id = a.folder_id
    left join project p on p.id = f.project_id
    left join user_task_rate ur on ur.user_id = a.user_id and ur.task_id = a.task_id
    left join public_holiday h on h.date = a.date and h.deducted_min is null
    left join folder_task ft on ft.folder_id = a.folder_id and ft.task_id = a.task_id
    left join lock_user lu on lu.user_id = a.user_id
) q
left join day_profile dp on dp.day_type = q.day_type
left join folder_spent fs on fs.folder_id = q.folder_id;
comment on view activity_p is 'Projection of activity: rates, amounts, counted minutes and conditions, computed; frozen values once invoiced.';
comment on column activity_p.project_id is 'Project of the folder.';
comment on column activity_p.day_type is 'ISO weekday 1 to 7, or 8 on a full public holiday.';
comment on column activity_p.span_tod is 'Minutes of the day worked: from the start, for the duration.';
comment on column activity_p.kind is 'Kind of the task.';
comment on column activity_p.billed_min is 'Billed duration: frozen, else the real duration (always), the entered one or the real one (sometimes), 0 (never).';
comment on column activity_p.rate is 'Hourly rate: frozen, else user and task, folder, project, task, 0.';
comment on column activity_p.amount is 'Amount: frozen, else rate times billed hours, weighted by the rate coefficients of the hour classes touched.';
comment on column activity_p.counted_min is 'Minutes counted in the hours done: 0 for a task not counting hours, else weighted by the hours coefficients of the hour classes touched.';
comment on column activity_p.to_validate is 'Needs a manager validation: the task, an hour class touched, or the folder estimate exceeded.';
comment on column activity_p.not_locked is 'The date is in no locked period of the user or of all.';
comment on column activity_p.not_invoiced is 'Not stamped with an invoice.';
comment on column activity_p.not_validated is 'Not validated.';
comment on column activity_p.is_validated is 'Validated.';
comment on column activity_p.entry_open is 'The folder and its project accept activities.';
comment on column activity_p.task_allowed is 'The task is allowed in the folder.';

create view expense_p as
select q.id, q.activity_id, q.expense_type_id, q.quantity, q.amount, q.mode, q.receipt_file_id, q.ocr_amount, q.user_id, q.effective_mode,
       coalesce(q.frozen_user_amount, case when q.effective_mode = 'billing_only' then 0
                                           when q.by_quantity then round(q.quantity * q.unit_price, 2)
                                           else coalesce(q.amount, 0) end) as user_amount,
       coalesce(q.frozen_billed_amount, case when q.effective_mode = 'user_only' then 0
                                             when q.by_quantity then round(q.quantity * q.billing_unit_price, 2)
                                             else coalesce(q.amount, 0) end) as billed_amount
from (
    select e.*, a.user_id, t.by_quantity, t.unit_price, t.billing_unit_price, coalesce(e.mode, t.mode) as effective_mode
    from expense e
    left join activity a on a.id = e.activity_id
    left join expense_type t on t.id = e.expense_type_id
) q;
comment on view expense_p is 'Projection of expense: effective mode and amounts reimbursed and billed; frozen values once invoiced.';
comment on column expense_p.user_id is 'User of the activity.';
comment on column expense_p.effective_mode is 'Mode of the expense, else of its type.';
comment on column expense_p.user_amount is 'Amount reimbursed to the user: frozen, else 0 (billing only), quantity times unit price, or the amount.';
comment on column expense_p.billed_amount is 'Amount billed: frozen, else 0 (user only), quantity times billing unit price, or the amount.';


create type invoice_state as enum ('draft', 'invoiced');
comment on type invoice_state is 'State of an invoice: draft (its activities are candidates) or invoiced (its activities and their expenses stamped).';

create table invoice (
    id bigint generated always as identity primary key,
    project_id bigint not null references project,
    date_from date not null,
    date_to date not null,
    invoiced_at timestamptz,
    invoiced_by bigint references "user",
    pdf_file_id bigint references file,
    constraint invoice_dates check (date_from <= date_to),
    constraint invoice_invoiced check ((invoiced_at is null) = (invoiced_by is null))
);
comment on table invoice is 'An invoice of a project over a period.';
comment on column invoice.project_id is 'Project invoiced; the client is the account of the project.';
comment on column invoice.date_from is 'First day of the period.';
comment on column invoice.date_to is 'Last day of the period.';
comment on column invoice.invoiced_at is 'When the invoice was marked invoiced.';
comment on column invoice.invoiced_by is 'Who marked the invoice invoiced.';
comment on column invoice.pdf_file_id is 'Last PDF rendered.';
create index invoice_project on invoice (project_id, date_from);

alter table activity add constraint activity_invoice_id_fkey foreign key (invoice_id) references invoice;

create view billable_activity as
select a.id as activity_id, a.folder_id, a.date
from activity a
where a.invoice_id is null and a.task_id = any(array(select t.id from task t where t.billing <> 'never'));
comment on view billable_activity is 'Activities an invoice can take: not invoiced, their task billed (not never). One relation, so that a join drives it by its keys.';
comment on column billable_activity.activity_id is 'Activity.';
comment on column billable_activity.folder_id is 'Folder of the activity.';
comment on column billable_activity.date is 'Date of the activity.';

create view invoice_item as
select a.invoice_id, a.id as activity_id
from activity a
where a.invoice_id is not null
union all
select i.id, b.activity_id
from invoice i
join folder f on f.project_id = i.project_id
join billable_activity b on b.folder_id = f.id and b.date between i.date_from and i.date_to
where i.invoiced_at is null;
comment on view invoice_item is 'Activities of an invoice: those stamped with it once invoiced; while draft, the billable activities of its project and period.';
comment on column invoice_item.invoice_id is 'Invoice.';
comment on column invoice_item.activity_id is 'Activity.';

create view invoice_p as
select q.id, q.project_id, q.date_from, q.date_to, q.invoiced_at, q.invoiced_by, q.pdf_file_id, q.account_id,
       (case when q.invoiced_at is null then 'draft' else 'invoiced' end)::invoice_state as state,
       q.activity_count, q.billed_min, q.services_amount, q.expenses_amount,
       q.services_amount + q.expenses_amount as total_amount,
       coalesce(q.last_export, 'none') as export_state,
       q.invoiced_at is null as is_draft,
       q.invoiced_at is not null as is_invoiced,
       q.activity_count > 0 as has_activities,
       q.last_export is null as not_exported
from (
    select i.*, p.account_id, t.activity_count, t.billed_min, t.services_amount, t.expenses_amount,
           (select s.state from delivery_state s where s.root_table = 'invoice' and s.root_id = i.id order by s.delivery_id desc limit 1) as last_export
    from invoice i
    left join project p on p.id = i.project_id
    left join lateral (
        select count(*) as activity_count, coalesce(sum(x.billed_min), 0) as billed_min, coalesce(sum(x.amount), 0) as services_amount,
               coalesce(sum(x.expenses_amount), 0) as expenses_amount
        from (
            select a.frozen_billed_min as billed_min, a.frozen_amount as amount,
                   (select sum(e.frozen_billed_amount) from expense e where e.activity_id = a.id) as expenses_amount
            from activity a
            where a.invoice_id = i.id
            union all
            select a.billed_min, a.amount, (select sum(e.billed_amount) from expense_p e where e.activity_id = a.id)
            from activity_p a
            where i.invoiced_at is null and a.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
        ) x
    ) t on true
) q;
comment on view invoice_p is 'Projection of invoice: client, state, totals of its activities and expenses, export state and conditions.';
comment on column invoice_p.account_id is 'Client: the account of the project.';
comment on column invoice_p.state is 'Draft or invoiced.';
comment on column invoice_p.activity_count is 'Number of activities: stamped with it once invoiced (their frozen values summed), candidates while draft.';
comment on column invoice_p.billed_min is 'Billed duration of its activities.';
comment on column invoice_p.services_amount is 'Amount of its activities.';
comment on column invoice_p.expenses_amount is 'Amount billed of the expenses of its activities.';
comment on column invoice_p.total_amount is 'Services plus expenses.';
comment on column invoice_p.export_state is 'State of the last export to the accounting system.';
comment on column invoice_p.is_draft is 'Draft.';
comment on column invoice_p.is_invoiced is 'Invoiced.';
comment on column invoice_p.has_activities is 'Has at least one activity.';
comment on column invoice_p.not_exported is 'Never sent to the accounting system.';

create view invoice_document as
select i.id as invoice_id,
       jsonb_build_object(
           'epoch', extract(epoch from coalesce(i.invoiced_at, i.date_to::timestamptz))::bigint,
           'invoice', jsonb_build_object('id', i.id, 'state', i.state, 'date_from', i.date_from, 'date_to', i.date_to,
                                         'invoiced_on', i.invoiced_at::date),
           'company', jsonb_build_object('name', c.name, 'address', c.address, 'vat_no', c.vat_no, 'currency', c.currency),
           'account', jsonb_build_object('external_id', a.external_id, 'name', a.name, 'address', a.address),
           'project', jsonb_build_object('external_id', p.external_id, 'name', p.name),
           'lines', (select coalesce(jsonb_agg(jsonb_build_object('date', x.date, 'user', u.name, 'task', t.name, 'folder', f.name,
                                                                  'description', x.description, 'minutes', x.billed_min, 'rate', x.rate, 'amount', x.amount)
                                               order by x.date, x.start_tod, x.id), '[]')
                     from activity_p x
                     join "user" u on u.id = x.user_id
                     join task t on t.id = x.task_id
                     join folder f on f.id = x.folder_id
                     where x.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))),
           'expenses', (select coalesce(jsonb_agg(jsonb_build_object('date', x.date, 'user', u.name, 'type', et.name, 'quantity', e.quantity,
                                                                     'amount', e.billed_amount)
                                                  order by x.date, e.id), '[]')
                        from expense_p e
                        join activity x on x.id = e.activity_id
                        join expense_type et on et.id = e.expense_type_id
                        join "user" u on u.id = x.user_id
                        where e.activity_id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id)) and e.billed_amount <> 0),
           'totals', jsonb_build_object('minutes', i.billed_min, 'services', i.services_amount, 'expenses', i.expenses_amount,
                                        'total', i.total_amount)
       ) as document
from invoice_p i
left join project p on p.id = i.project_id
left join account a on a.id = p.account_id
left join company c on c.id = 1;
comment on view invoice_document is 'The document of an invoice, as JSON: company, client, project, period, activity lines, expense lines and totals. Input of the PDF.';
comment on column invoice_document.invoice_id is 'Invoice.';
comment on column invoice_document.document is 'The document.';

create view invoice_line as
select i.id as invoice_id, l.id, l.expense, l.date, a.external_id as account_external_id, p.external_id as project_external_id,
       l.user_name, l.task_name, l.description, l.minutes, l.rate, l.amount
from invoice i
left join project p on p.id = i.project_id
left join account a on a.id = p.account_id
cross join lateral (
    select x.id, false as expense, x.date, u.name as user_name, t.name as task_name, x.description, x.billed_min as minutes, x.rate, x.amount
    from activity_p x
    join "user" u on u.id = x.user_id
    join task t on t.id = x.task_id
    where x.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
    union all
    select x.id, true, y.date, u.name, et.name, null as description, null as minutes, null as rate, x.billed_amount
    from expense_p x
    join activity y on y.id = x.activity_id
    join "user" u on u.id = y.user_id
    join expense_type et on et.id = x.expense_type_id
    where x.activity_id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
) l;
comment on view invoice_line is 'Lines of an invoice: one per activity, then one per expense of its activities; what an external system takes of it.';
comment on column invoice_line.invoice_id is 'Invoice.';
comment on column invoice_line.id is 'Activity, or expense.';
comment on column invoice_line.expense is 'An expense line.';
comment on column invoice_line.date is 'Date of the activity.';
comment on column invoice_line.account_external_id is 'Id of the client in the accounting system.';
comment on column invoice_line.project_external_id is 'Id of the project in the accounting system.';
comment on column invoice_line.user_name is 'Name of the user of the activity.';
comment on column invoice_line.task_name is 'Name of the task, or of the type of expense.';
comment on column invoice_line.description is 'Description of the activity.';
comment on column invoice_line.minutes is 'Billed duration of the activity.';
comment on column invoice_line.rate is 'Hourly rate of the activity.';
comment on column invoice_line.amount is 'Amount of the activity, or amount billed of the expense.';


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

