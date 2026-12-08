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
