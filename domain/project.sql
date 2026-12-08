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

-- name: ProjectLookup :many
-- Projects for choices, labelled "client / project", with their own name and whether activities can be entered.
-- @anchor none
-- @permission any
select p.id, a.name || ' / ' || p.name as label, p.name, p.account_id, p.entry_open
from project_p p
join account a on a.id = p.account_id
order by label;

-- name: ProjectUpsertFromAccounting :exec
-- Creates or updates a project from the accounting system, by its external id and the external id of its client.
insert into project (external_id, account_id, name)
select @external_id, a.id, @name from account a where a.external_id = @account_external_id
on conflict (external_id) do update set name = excluded.name, account_id = excluded.account_id;
