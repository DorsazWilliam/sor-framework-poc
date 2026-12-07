# Remodel a large application, session by session

Prompts to paste, one session after the other, at the root of the repository whose model is to be rethought. Each session leaves its work in `docs/remodel/` and ends on a checkpoint where the PM decides; the next session starts from what is written there. No session changes code.

Order: 1 Ground → 2 Skeleton → 3 one session per area, in the order session 1 fixed → 4 Access → 5 Consolidation.

---

## Session 1: Ground

This product has a powerful model for time entry, billing and task management, built up over 10 to 15 years without a clear design. Its business logic is spread across the database, the backend and the interface, rules are implicit, and the concepts do not say what the system really is. We will rethink its model in several sessions, one after the other; this first one prepares the ground. No code changes in any of them.

Working mode, for this session and all the next: you are the orchestrator. Subagents read the code in parallel, one per area, and report facts with file and line, not opinions. You write the documents in `docs/remodel/`. You end by updating `docs/remodel/STATE.md` (where the work stands, what comes next, open questions) and showing me a summary of 15 lines at most, then you stop.

1. Write `docs/remodel/PRINCIPLES.md` with the text between the two lines below, verbatim. It is the reference for every later session.
2. **Inventory** in `docs/remodel/INVENTORY.md`: the layers and technologies; every entity (table, class) with one line on what it means; the entry points (screens, APIs, jobs, imports, integrations); for each functional area, roughly where its logic lives (database, backend, interface) and its size.
3. **Glossary** in `docs/remodel/GLOSSARY.md`: one term per concept; every synonym (two names, one concept) and every homonym (one name, two concepts) found in code, schema and interface.
4. **Areas**: cut the application into areas, as many as it has. An area is the smallest set of entities that can be modelled without deciding anything about another area:
   - two entities that one rule involves together (a check, a workflow step, a computed value, a decision) are in the same area;
   - an area may read the facts of another area, never decide in its place; that reading is a dependency;
   - dependencies go one way; a cycle between two areas means they are one area.

   Order the areas from the foundation up: an area comes after every area it depends on. Write the areas, their entities, their dependencies and their order in `STATE.md`. An area too large for one session keeps its boundary and is modelled over several sessions, one group of roots at a time.

Checkpoint: show me the areas, their dependencies and their order, the glossary terms in doubt, and anything that surprised you.

────────────────────────

# Principles

Independent of any stack: the model names concepts, not tables, classes or frameworks.

## Facts
1. Store inputs, derive the rest. Stored: what a human, a system or time decided or observed. Everything else (totals, remaining amounts, statuses, "billable", "locked") is computed, never stored beside its inputs.
2. One fact, one place. Every fact and every rule is written once; everything else reads it.
3. Time is an input. "Now" is fixed for the whole operation and can be pinned, so any decision can be replayed.
4. A decision leaves a stamp: validating, approving or invoicing records who, when and the values it saw, written only by that decision. Later changes to the inputs do not rewrite what was decided.
5. Registers only grow. Ledgers accept new entries, never edits; a correction is a new entry.

## Shape
6. Root: the unit around which state is computed and change is serialized (a timesheet, a project, an invoice). Child records belong to exactly one root.
7. Roots nest (a time entry under a period, a period under a contract). What governs a set of roots (a period lock, a closing) is a child of the upper root, never a flag scattered on each.
8. Projection: one derived record per root, with its stored facts and everything computed from them. The only place derived values exist.
9. Condition: a named yes/no value in a projection (`not_invoiced`, `within_budget`, `period_open`). The business rules of the system are its conditions.
10. Action: a name and a set of conditions; allowed when all are true. Variants and extensions add conditions to existing actions, never private branches.

## Relations between roots
Roots form a graph with three kinds of edges, none of which may have a cycle; a cycle means a boundary is wrong.
- Child to root: a tree. A root's invariants are checked in its own change, under its own lock.
- Under: the only atomic consistency between roots. A rule over a set of roots (lock, closing, budget) lives on the upper root; changes on the roots below hold it shared, a change on it holds it exclusively.
- Reference: a root's projection reads the facts of roots upstream, never downstream. A downstream decision that constrains upstream writes a stamp on the upstream record ("invoiced", written on the time entry by invoicing).
- A rule that needs two independent roots consistent at the same instant means they are one root, or the rule lives on an upper root of both; otherwise consistency is deferred, through a reaction.

So a rule between roots takes one of four forms: it reads upstream, it governs a set through under, it is a stamp written by downstream, or it is a reaction.

## Change
11. Every change is a named command. Nothing writes a fact any other way: not the interface, an import, a job or an agent.
12. A command is: an action that must hold before, the effect, an action that must hold after (read on the new projection). If either is false, nothing changes and the refusal names the false conditions.
13. Input checks, workflow rules and invariants are all conditions on projections, checked by those same two steps. No separate validation language.
14. Every change is recorded with its cause: command, who, on whose behalf, which record, values before and after.
15. Jobs, reactions to a change, bulk runs and exchanges with external systems are deferred commands under a declared principal. An outgoing message is written in the same change, then sent; an incoming one is deduplicated and becomes a command.

## Access
16. Principal: whoever acts, human, agent or service. An agent acting for a human gets the intersection of both rights; both are recorded.
17. Capability: which commands and views a role may use. Nothing is open by default; "everyone" is declared.
18. Reach: which records a principal may see or act on, defined by data relations (themselves, the people they manage, their projects). A reach is itself a derived view; a principal can have several named reaches.
19. Every view and command declares which reach filters it, or explicitly none. A record outside reach does not exist for that principal.
20. Sensitive data is separate: its own records, its own capability.

## Surfaces
21. Read through views, write through commands. Lists, grids, pivots, dashboards and saved filters are one view with parameters. A work queue is "the records where I can do X": a view filtered by an action.
22. The interface holds no rule. A button is enabled when action, reach and capability are true; disabled, it names its false conditions.
23. Customization uses the same parts: a custom field is a typed fact; a custom workflow is facts, conditions and commands.

## Method
24. A problem means the model is wrong. No patch, no special case, no flag: rethink the concept until the case disappears, weigh first and second order effects.

# Choosing entities

Draw a boundary around what is decided together; split where decisions, lifecycles or access differ. For each candidate:

1. Stored or derived? If it can be computed from other facts, it is a value in a projection, not an entity. Most status columns disappear: what is stored is the decision ("approved by X at T"); the status is derived.
2. Is something decided or observed about it on its own? Its own lifecycle, its own moments, its own stamps make it an entity. A time entry is observed, its approval is a decision, its invoicing another: three moments, three facts.
3. Can that decision happen more than once? Then it is child rows or a register, never columns that get overwritten.
4. Which rule must see it together with what? Facts that one condition must check together, at the same instant, belong to the same root. Facts no rule checks together are separate roots. The root is the consistency boundary.
5. Does it govern a set? A lock, a closing or a budget over many roots is a child of the upper root.
6. Different people, different rights? Facts seen or decided by different roles or reaches are split. Sensitive data always gets its own entity.
7. A real kind or a variant? Same facts, different rules: one entity, a column, and conditions. Different facts: separate entities. No subtypes for behaviour alone.
8. Does a relation carry facts? Then it is an entity, usually with a validity period (a rate for a person on a project over a period).
9. Replay the cases. Write the real scenarios against the model; one that needs an exception means a boundary is wrong.

────────────────────────

---

## Session 2: Skeleton

We continue rethinking this application's model; read `docs/remodel/STATE.md`, then `PRINCIPLES.md`, `INVENTORY.md` and `GLOSSARY.md` in `docs/remodel/`. Same working mode as written in `STATE.md`: you are the orchestrator, no code changes, subagents read and report facts.

This session draws the skeleton of the target for the whole application, coarse on purpose. Areas will refine it one by one; it must be right in its boundaries, not complete in its details.

1. Apply "Choosing entities" to every entity of the inventory. Write `docs/remodel/SKELETON.md`:
   - the roots, their children and how they nest;
   - what disappears because it is derived (stored statuses, totals, flags);
   - the decisions and the stamps they leave; the registers;
   - the relations that carry facts, with their validity;
   - for each choice, the reason and a confidence (sure, likely, to check).
2. List in `docs/remodel/CASES.md` 10 to 20 end-to-end scenarios by name and one line each (enter time, correct it, approve it, lock a period, invoice, re-invoice, credit, change a rate after the fact, a manager sees their team, an agent acts for a person, ...). They are written in full later, area by area.
3. Start `docs/remodel/DECISIONS.md`: one entry per structural choice (finding, decision, effects, what was set aside).

Checkpoint: show me the roots and their nesting, what disappears, the choices you are least sure of, and the questions only I can answer.

---

## Session 3: one area (repeat for each area, in the order of `STATE.md`)

We continue rethinking this application's model. Read `docs/remodel/STATE.md`, then `PRINCIPLES.md`, `SKELETON.md`, `GLOSSARY.md`, `DECISIONS.md` and what earlier areas wrote in `docs/remodel/areas/`. Same working mode. This session models one area in depth: **<area>**.

1. **Deep map** in `docs/remodel/areas/<area>/MAP.md`, from subagents reading in parallel: every rule wherever it lives (constraint, trigger, service, controller, interface condition, hidden or disabled button, query filter); every stored value that is derived; every rule written twice or differently; every workaround and special case; every access check, recorded as found (designed in a later session). File and line for each.
2. **Target model of the area** in `MODEL.md` of the same folder, against the skeleton: per root, its projection and named conditions; the actions; the commands (before, effect, after); the stamps and registers; the views, including work queues.
3. **Rule table** in `RULES.md`: one row per rule of the map, where it lives today, what it becomes (condition, action, or access item for later) and its root. A rule that fits no principle is a finding: say whether the model or the rule is wrong.
4. **Cases**: write in full, in `docs/remodel/CASES.md`, the scenarios this area takes part in, against the target.
5. When the area contradicts the skeleton, do not bend the area to fit: rethink, propose the change to `SKELETON.md` as an entry in `DECISIONS.md`, and flag it to me.

Checkpoint: show me the area's roots and main conditions, the rules that did not fit, any proposed change to the skeleton, and the current behaviours you doubt are intended.

---

## Session 4: Access

We continue rethinking this application's model. Read `docs/remodel/STATE.md`, then `PRINCIPLES.md`, `SKELETON.md`, `DECISIONS.md` and every `docs/remodel/areas/*/MAP.md` and `RULES.md`. Same working mode. This session designs access for the whole application, from the access checks the areas recorded.

1. In `docs/remodel/ACCESS.md`: the principals (humans, agents, services); the roles and their capabilities; the named reaches, each defined by data relations; for every view and command of the area models, which reach filters it or explicitly none; the sensitive data and its separate capability; how an agent acts for a person.
2. Map every access check found to what replaces it; a check that fits nothing is a finding.
3. Write in full the access cases of `CASES.md`.

Checkpoint: show me the roles, the reaches, the checks that did not fit, and the behaviours you doubt are intended.

---

## Session 5: Consolidation

We finish rethinking this application's model. Read everything in `docs/remodel/`. Same working mode.

1. Write `docs/remodel/MODEL.md`: the single, canonical model of the whole application, from the skeleton, the areas and access. One term per concept, each rule written once, conditions that cross areas placed on the right root.
2. Check: every rule of every `RULES.md` has its home; every case of `CASES.md` replays without an exception; no section contradicts another. A failure goes back to the model, not to a special case.
3. List what disappears from today's code: stored derived values, duplicated rules, rules held by the interface, workarounds.

Checkpoint: show me the model in 15 lines, what disappears, and what remains open. The convergence of the code toward this model is the next piece of work.
