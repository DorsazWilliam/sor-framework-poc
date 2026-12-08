-- name: FolderBudget :many
-- Folders having an estimate: estimated and spent (real) durations.
-- @anchor none
-- @permission any
select f.id as folder_id, f.project_id, f.estimated_min, s.spent_min
from folder f
left join folder_spent s on s.folder_id = f.id
where f.estimated_min is not null;
