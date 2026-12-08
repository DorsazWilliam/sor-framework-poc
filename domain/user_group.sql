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

-- name: UserGroupTeam :many
-- Team reach each group grants to its members, one row per extent.
-- @anchor none
-- @permission master_data
select t.user_group_id, t.team
from user_group_team t
order by t.user_group_id, t.team;
