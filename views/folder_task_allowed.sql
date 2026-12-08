-- name: FolderTaskAllowed :many
-- Tasks allowed in a folder, not archived.
-- @anchor none
-- @permission any
select t.id, t.name, t.kind, t.billing, t.requires_validation, t.counts_hours
from folder_task ft
join task t on t.id = ft.task_id
where ft.folder_id = @folder_id and not t.archived
order by t.name;
