# Principles

Independent of any stack: the spec names concepts, not tables of the old system, classes or frameworks.

## Facts
1. Store inputs, derive the rest. Stored: what a human, a system or time decided or observed. Everything else (totals, remaining amounts, statuses, "billable", "locked") is computed, never stored beside its inputs.
2. One fact, one place. Every fact and every rule is written once; everything else reads it.
3. Time is an input. "Now" is fixed for the whole operation and can be pinned, so any decision can be replayed.
4. A decision leaves a stamp: validating, approving or invoicing records who, when and the values it saw, written only by that decision. Later changes to the inputs do not rewrite what was decided.
5. Registers only grow. Ledgers accept new entries, never edits; a correction is a new entry.

## Shape
6. Root (aggregate): the unit around which state is computed and change is serialized. Child records belong to exactly one root.
7. Roots nest. What governs a set of roots (a period lock, a closing, a budget) is a child of the upper root, never a flag scattered on each.
8. Projection: one derived record per root, with its stored facts and everything computed from them. The only place derived values exist.
9. Condition: a named yes/no value in a projection. The business rules of the system are its conditions.
10. Action: a name and a set of conditions; allowed when all are true. Variants and extensions add conditions to existing actions, never private branches.

## Relations between roots
Three kinds of edges, none may have a cycle; a cycle means a boundary is wrong.
- Child to root: a tree. A root's invariants are checked in its own change, under its own lock.
- Under: the only atomic consistency between roots. A rule over a set of roots lives on the upper root; changes on the roots below hold it shared, a change on it holds it exclusively.
- Reference: a root's projection reads the facts of roots upstream, never downstream. A downstream decision that constrains upstream writes a stamp on the upstream record.
- A rule that needs two independent roots consistent at the same instant means they are one root, or the rule lives on an upper root of both; otherwise consistency is deferred, through a reaction.

## Change
11. Every change is a named command. Nothing writes a fact any other way.
12. A command is: an action that must hold before, the effect, an action that must hold after (read on the new projection). If either is false, nothing changes and the refusal names the false conditions.
13. Input checks, workflow rules and invariants are all conditions on projections. No separate validation language.
14. Every change is recorded with its cause: command, who, on whose behalf, which record, values before and after.
15. Jobs, reactions, bulk runs and exchanges with external systems are deferred commands under a declared principal. An outgoing message is written in the same change, then sent; an incoming one is deduplicated and becomes a command.

## Access
16. Principal: whoever acts, human, agent or service. An agent acting for a human gets the intersection of both rights; both are recorded.
17. Permission: a named right a group grants; each command and view declares the permission it needs. Nothing is open by default.
18. Reach: which records a principal may see or act on, defined by data relations (themselves, the people they manage, their projects). A principal can have several named reaches.
19. Every view and command declares which reach filters it, or explicitly none. A record outside reach does not exist for that principal.
20. Sensitive data is separate: its own records, its own permission.

## Surfaces
21. Read through views, write through commands. A work queue is "the records where I can do X": a view filtered by an action.
22. The interface holds no rule. A button is enabled when action, reach and permission are true; disabled, it names its false conditions.
23. Customization uses the same parts: a custom field is a typed fact; a custom workflow is facts, conditions and commands.

## Code shape
24. No modules: one subject per file (an aggregate, a view whose row is no aggregate's row, a screen). Business flows are declared in the domain; services are plain functions; connectors translate one external system and own no job.

## Choosing entities
Draw a boundary around what is decided together; split where decisions, lifecycles or access differ.
1. Stored or derived? Derivable means a projection value, not an entity. Most status columns disappear: the decision is stored, the status derived.
2. Is something decided or observed about it on its own? Its own lifecycle and stamps make it an entity.
3. Can that decision happen more than once? Then it is child rows or a register, never overwritten columns.
4. Which rule must see it together with what? Facts one condition checks together belong to the same root.
5. Does it govern a set? Then it is a child of the upper root.
6. Different people, different rights? Split. Sensitive data always gets its own entity.
7. A real kind or a variant? Same facts, different rules: one entity, a column, conditions. Different facts: separate entities.
8. Does a relation carry facts? Then it is an entity, usually with a validity period.
9. Every behaviour of level 3 must be possible; one that needs an exception means a boundary is wrong.
