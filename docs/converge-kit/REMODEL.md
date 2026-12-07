First message to paste in a new session, at the root of the repository whose model is to be rethought, once `CLAUDE.md`, `docs/APPROACH.md` and `docs/PRINCIPLES.md` are copied there:

---

This product has a powerful model, built up over years without a clear design: the business logic is spread across the database, the backend and the interface, rules are implicit, and the concepts do not say what the system really is. We rethink the model before any code moves. Read `CLAUDE.md`, `docs/APPROACH.md` and `docs/PRINCIPLES.md`, and follow them to the letter: you are the orchestrator, you never touch the code yourself, and this phase changes no code at all.

`docs/PRINCIPLES.md` is the philosophy the target must follow. It is independent of any stack: the target model names concepts, not tables, classes or frameworks.

1. **Map (read-only, in parallel).** One mapper per area (schema, backend logic, interface, jobs and integrations, permissions). Each reports facts with file and line: every entity and its relations; every stored value that is derived from others; every rule, wherever it lives (constraint, trigger, service, controller, interface condition, hidden button, query filter); every access check and how it is expressed; every place one rule is written twice or differently; every workaround and special case. Compile `docs/MAP.md`.

2. **Remodel.** Write `docs/MODEL.md` in the terms of the principles:
   - roots, their children and how roots nest;
   - stored inputs versus derived values, and the stamps decisions leave;
   - registers that only grow;
   - per root, its projection and its named conditions;
   - actions as sets of conditions, and commands as before, effect, after;
   - principals, capabilities, named reaches, and the anchor of each view and command;
   - views, including work queues as views filtered by an action.

   Then `docs/RULES.md`: one row per business or access rule found in the map, with where it lives today, the condition, action, reach or capability it becomes, and the root it belongs to. A rule that fits no principle is a finding: either the model is wrong and is rethought, or the rule is, and you say which.

3. **Cases.** `docs/CASES.md`: the real scenarios the target must replay (enter time, correct it, validate it, lock a period, re-invoice, credit, change a rate after the fact, a manager seeing their team, an agent acting for a person), each written against the target model.

4. **Show me** in 15 lines: the 3 to 5 root causes of today's mess, the target's roots and main conditions, and the current behaviours you doubt are intended. I decide which to keep before anything is designed further.
