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
