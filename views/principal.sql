-- name: Principal :many
-- Principals of the given identity-provider subjects: subject, id, kind, name, language, permissions
-- (union of their groups; an admin group grants all) and named reaches (self is the kernel's):
-- team = the union of the extents their groups grant (user_group_team), user = self and team. Archived principals are absent.
-- @anchor none
with recursive p as (
    select u.id, u.subject, u.kind, u.name, u.lang,
           case when bool_or(g.admin) then enum_range(null::permission)
                else coalesce(array_agg(distinct gp.permission) filter (where gp.permission is not null), '{}') end as permissions,
           coalesce(array_agg(distinct gt.team) filter (where gt.team is not null), '{}') as team
    from "user" u
    left join user_group_member m on m.user_id = u.id
    left join user_group g on g.id = m.user_group_id
    left join user_group_permission gp on gp.user_group_id = g.id
    left join user_group_team gt on gt.user_group_id = g.id
    where u.subject = any(@subjects::text[]) and not u.archived
    group by u.id
), tree as (
    select p.id as root_id, u.id from p join "user" u on u.manager_id = p.id
    where 'tree' = any(p.team)
    union
    select t.root_id, u.id from tree t join "user" u on u.manager_id = t.id
)
select p.subject, p.id, p.kind, p.name, p.lang, p.permissions,
       jsonb_build_object('team', to_jsonb(t.ids), 'user', to_jsonb(p.id || t.ids)) as reach
from p
cross join lateral (
    select coalesce(array_agg(u.id order by u.id), '{}') as ids
    from "user" u
    where u.id <> p.id
      and ('all' = any(p.team) and u.kind = 'human'
           or 'direct' = any(p.team) and u.manager_id = p.id
           or u.id in (select tree.id from tree where tree.root_id = p.id))
) t;
