-- name: Principal :many
-- Principals of the given identity-provider subjects: subject, id, kind, name, language, functions
-- (union of their groups; an admin group grants all) and named reaches (self is the kernel's):
-- team = direct reports (scope_direct), the whole subtree (scope_tree) or every other human (scope_all),
-- user = self and team. Archived principals are absent.
-- @anchor none
with recursive p as (
    select u.id, u.subject, u.kind, u.name, u.lang,
           case when bool_or(g.admin) then enum_range(null::fn)
                else coalesce(array_agg(distinct gf.fn) filter (where gf.fn is not null), '{}') end as functions
    from "user" u
    left join user_group_member m on m.user_id = u.id
    left join user_group g on g.id = m.user_group_id
    left join user_group_fn gf on gf.user_group_id = g.id
    where u.subject = any(@subjects::text[]) and not u.archived
    group by u.id
), tree as (
    select p.id as root_id, u.id from p join "user" u on u.manager_id = p.id
    where 'scope_tree' = any(p.functions)
    union
    select t.root_id, u.id from tree t join "user" u on u.manager_id = t.id
)
select p.subject, p.id, p.kind, p.name, p.lang, p.functions,
       jsonb_build_object('team', to_jsonb(t.ids), 'user', to_jsonb(p.id || t.ids)) as reach
from p
cross join lateral (
    select coalesce(array_agg(u.id order by u.id), '{}') as ids
    from "user" u
    where u.id <> p.id
      and ('scope_all' = any(p.functions) and u.kind = 'human'
           or 'scope_direct' = any(p.functions) and u.manager_id = p.id
           or u.id in (select tree.id from tree where tree.root_id = p.id))
) t;
