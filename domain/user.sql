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

-- name: UserLookup :many
-- Principals for choices: name, kind and whether archived.
-- @anchor none
-- @permission any
select u.id, u.name as label, u.kind, u.archived
from "user" u
order by u.name;
