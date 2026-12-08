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

-- name: FolderLookup :many
-- Folders for choices, labelled "project / folder path", with whether activities can be entered.
-- @anchor none
-- @permission any
with recursive tree as (
    select f.id, p.name || ' / ' || f.name as label
    from folder f join project p on p.id = f.project_id
    where f.parent_id is null
    union all
    select f.id, t.label || ' / ' || f.name
    from tree t join folder f on f.parent_id = t.id
)
select t.id, t.label, f.project_id, f.entry_open
from tree t
join folder_p f on f.id = t.id
order by t.label;
