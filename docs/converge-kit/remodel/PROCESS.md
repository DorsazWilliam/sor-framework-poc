# Process

Agents read a bounded slice very well and in parallel. Beyond their context they lose the big picture and drift on vocabulary. So the work goes by zoom levels: each level fits in one context, reads only the level before it, and follows a fixed procedure. The PM reviews the split once; after that the orchestrator settles every ambiguity itself and nothing stops.

Only the main product is mapped. Specific (per-tenant or optional) modules are listed and set aside; they come later, as extensions of this spec.

Outputs live under `remodel/`:

```
remodel/
├── STATE.md
├── split.md                 level 0
├── slices/<slice>.yaml      level 1
├── glossary.md              level 2
├── merge.md                 level 2: areas, settings matrix, features, local needs
├── areas/<area>.md          level 3
├── specs/<area>.md          level 4
└── SPEC.md                  level 5
```

## Models and effort

| Level | Who | Model | Effort |
|---|---|---|---|
| Orchestrator | main session | fable | high |
| 0 Split | 1 agent | sonnet | medium |
| 1 Slices | 1 agent per slice, all in parallel | sonnet | high |
| 2 Open ends | 1 agent per batch of open ends | sonnet | high |
| 3 Areas | 1 agent per area, in parallel | opus | high |
| 4 Area specs | 1 agent per area, in parallel | fable | xhigh |
| 5 Spec | orchestrator, or 1 agent | fable | xhigh |

## 0. Split (one agent, then the PM reviews)

- The repositories of the main product, their folders, languages and sizes.
- Every file, including SQL scripts, triggers, stored procedures and configuration files, assigned to exactly one slice, sized for one agent's context. Generated code, vendored libraries and binaries are listed as excluded.
- The specific modules, listed and set aside.

Output `split.md`: one table (slice, repository, folders, files, size), then the excluded list, then the set-aside modules. The PM corrects it. From then on everything is automatic.

## 1. Slices (one agent per slice)

The same procedure for every file, in this order:

1. **Entry points**: what in this file can be triggered: route, job, cron, queue consumer, CLI, screen, menu, button, trigger, stored procedure.
2. **For each entry point, follow its path through the slice** and note: every branch with its condition; every read of a setting, a licence, a role or the time; every write (table and columns); every effect outside the database (external call, mail, file, job, notification, local machine); what it returns.
3. **Stored values that are computed**, and from what.
4. **Hidden code**: SQL built in strings, names resolved at runtime (reflection, dynamic dispatch, behaviour driven by configuration), with what they can resolve to.
5. **Domain words**, as written, with their meaning in one line.
6. **What it could not follow**, with `file:line` and why: a path leaving the slice, or code it does not understand.

Output `slices/<slice>.yaml`, every item with its `file:line`:

```yaml
behaviours:
  - entry_point:  name
    refused_when: [conditions, in the code's words]
    varies_with:  [settings, and what changes for each value]
    licence:      [tier, option or feature key that gates it]
    changes:      [{table, columns}]
    side_effects: [{kind: external_call|mail|file|job|notification|local, target}]
    returns:      what the caller gets
stored_computed: [{table, column, computed_from}]
access:          [{entry_point, check}]
settings:        [{key, where_read, values, effect}]
licences:        [{key, kind: tier|option|user_count|technical, values, read_at}]
local:           [{entry_point, touches: file|share|printer|local_db|office|registry|program|device, what}]
dynamic:         [{what, resolves_to}]
open_ends:       [{file_line, why}]
terms:           [{word, meaning_in_one_line}]
```

## 2. Merge (orchestrator, without reading code)

- Every open end that leaves a slice is joined to the slice where the path continues; each remaining open end goes to an agent with that code, until none is left.
- `glossary.md`: one word per concept, from every `terms`; synonyms and homonyms resolved.
- Every behaviour restated in glossary terms; duplicates across repositories merged.
- The areas, cut by which data each behaviour reads and changes together.
- The settings matrix: each setting, its values, the behaviours each value changes.
- The feature list: each feature with its behaviours, included in which tier, sold as which option, or technical and dropped.
- The local needs, each settled one way: the browser covers it (upload, download, print); a connector covers it (the external system has an API); it needs a local component.

Output `glossary.md` and `merge.md`.

## 3. Areas (one agent per area, with the glossary)

Each behaviour of the area read in full and written precisely, for every setting value that changes it: who, on what, under which licence, from where (web or local), when it is refused, what changes, what follows.

Output `areas/<area>.md`.

## 4. Area specs (one agent per area)

Designed from the behaviours of level 3, never from the legacy structure, with `PRINCIPLES.md` applied from scratch:

- aggregates: tables, children, stored inputs, stamps, nesting;
- projections: derived values, named conditions;
- actions and commands: before, effect, after;
- access: roles, capabilities, reach, anchors;
- views and screens;
- jobs, services, connectors;
- each setting: kept as data on the tenant's root and read by a condition or a projection, or unified, with its fate stated.

Every level-3 behaviour and every setting value is possible in the spec, or its drop is stated there.

Output `specs/<area>.md`.

## 5. Spec of the main product

The area specs merged into one document: one term per concept, each rule written once, no section contradicting another. Three cross-cutting sections:

- **Tenant configuration**: every kept setting, its values, where it lives, what it changes; the settings unified or dropped, with their fate.
- **Licensing**: each feature is a named set of commands, views and screens; the tenant's subscription (tier and options) is data on the tenant's root; a command, view or screen exists for a principal only if their role grants it and the subscription includes its feature, the same filter as capability; the user count is a condition on creating or activating a user, held on the tenant's root; dropped technical variants are listed, with nothing carried over.
- **Local component**, only if level 2 left needs that only it can meet: its shape (per user or per site), decided from that list; its principal (client credentials, like an agent); the commands and views it calls through the API; what it reads or does on the customer's side.

Output `SPEC.md`: one spec of the main product, buildable on the framework.
