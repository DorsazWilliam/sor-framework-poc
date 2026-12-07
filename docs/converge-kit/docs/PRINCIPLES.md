# Principles of a system of record

The philosophy behind the model, independent of any language, database or framework. A system built on it can be implemented many ways; these statements must hold in every one.

## 1. Facts

1. **Store inputs, derive the rest.** Stored: what a human, a system or time decided or observed. Everything else (totals, remaining quantities, statuses, lateness, "billable", "locked") is computed, never stored beside its inputs.
2. **One fact, one place.** Every fact and every rule is written once; everything else reads it.
3. **Time is an input.** "Now" is fixed for the whole operation and can be pinned, so any decision can be replayed.
4. **A decision leaves a stamp.** When a decision is made (validate, approve, invoice), it records who, when, and the values it saw, written only by that decision. Later changes to the inputs do not rewrite what was decided.
5. **Registers only grow.** Ledgers (payments, movements, deliveries) accept new entries, never edits; a correction is a new entry.

## 2. Shape

6. **Root.** The unit around which state is computed and change is serialized: an order, a timesheet, a project. Child records belong to exactly one root.
7. **Roots nest.** A root can sit under another (a time entry under a period, a period under a contract). What governs a set of roots (a period lock, a closing) is a child of the upper root, not a flag scattered on each.
8. **Projection.** One derived record per root: its stored facts plus everything computed from them. It is the only place derived values exist.
9. **Condition.** A named yes/no value in a projection: `not_invoiced`, `within_budget`, `period_open`. The business rules of the system are its conditions.
10. **Action.** A name and a set of conditions; it is allowed when all of them are true. Extensions and variants add conditions to existing actions; they never add private branches.

## 3. Change

11. **Every change is a named command.** Nothing writes a fact any other way: not the UI, not an import, not a job, not an agent.
12. **A command is: before, effect, after.** An action that must hold before (read on the projection), the effect on the facts, and an action that must hold after (read on the new projection). If either is false, nothing happens and the refusal names the false conditions.
13. **Validation is not a second language.** Input checks, workflow rules and invariants are all conditions on projections, checked by the same two steps.
14. **Every change is recorded with its cause.** Which command, which principal, on whose behalf, which record, which values before and after; the record and the change cannot exist one without the other.
15. **Asynchronous work is a deferred command.** Jobs, reactions to a change, bulk runs and exchanges with external systems go through the same commands, under a declared principal. An outgoing message is a record written in the same change, then sent; an incoming one is deduplicated and becomes a command.

## 4. Access

16. **Principal.** Whoever acts: a human, an agent or a service. An agent acting for a human gets the intersection of both rights, and both are recorded.
17. **Capability.** Which commands and views a role may use. Nothing is open by default; "everyone" is declared.
18. **Reach.** Which records a principal may see or act on, defined by data relations (themselves, the people they manage, the projects they belong to). A reach is itself a derived view, and a principal can have several named reaches.
19. **Every view and command declares its anchor**: which reach filters it, or explicitly none. A record outside reach does not exist for that principal.
20. **Sensitive data is separate**: its own records, its own capability, never a hidden column.

## 5. Surfaces

21. **Read through views, write through commands.** A list, a grid, a pivot, a dashboard, a saved filter, a work queue are one view with parameters. A work queue is "the records where I can do X": a view filtered by an action.
22. **The interface holds no rule.** A button is enabled when action, reach and capability are all true; when disabled, it names its false conditions. Every surface (UI, API, agents, command line) derives from one registry of views and commands, with no code per operation.
23. **Customization uses the same parts.** A custom field is a typed fact; a custom workflow is facts, conditions and commands. Removing it removes only what it added.

## 6. Method

24. **A problem means the model is wrong.** No patch, no special case, no flag. Rethink the concept until the case disappears, rewrite where it lives, weigh first and second order effects, replay every reference case, journal the decision.
25. **The build enforces the rule.** A rule that matters fails the build when broken; conventions that depend on memory are replaced by a check.
