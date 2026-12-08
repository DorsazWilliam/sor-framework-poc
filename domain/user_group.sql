create type fn as enum ('activity', 'expense', 'invoice', 'invoice_state', 'period_lock', 'validation', 'cost',
    'master_data', 'scope_direct', 'scope_tree', 'scope_all', 'accounting_sync', 'ocr', 'system');
comment on type fn is 'A function (right) granted by a group.';

create table user_group (
    id bigint generated always as identity primary key,
    name text not null unique,
    admin boolean not null default false
);
comment on table user_group is 'A group of principals; its functions are granted to its members.';
comment on column user_group.name is 'Group name.';
comment on column user_group.admin is 'Members have every function.';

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

create table user_group_fn (
    id bigint generated always as identity primary key,
    user_group_id bigint not null references user_group,
    fn fn not null,
    unique (user_group_id, fn)
);
comment on table user_group_fn is 'A function granted to the members of a group.';
comment on column user_group_fn.user_group_id is 'Group.';
comment on column user_group_fn.fn is 'Function granted.';
