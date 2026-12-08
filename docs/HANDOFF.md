# Handoff

State of the work on 2026-12-08, written so it can be resumed from a fresh clone on another machine. The method is in [APPROACH.md](APPROACH.md); the standing rules are in `CLAUDE.md` at the root.

## Latest (2026-12-08)

The work after `8ef46f7` is seven commits on `main`; the history it replaced is on the tag `backup/pre-cleanup-2026-12-08`.

- Principle (`0db841a`): the business roots form a graph, child, under and reference, without cycles (MODEL §2).
- D60, step 1 (`dde03a2`): no modules; one file per subject (`domain/`, `views/`, `screens/`, `platform/`, `services/`, `connectors/fakeacct/`), the schema order computed, `sor check` checks the place of every file; behaviour unchanged. Departures and findings are in D60: the kernel keeps its aggregates' tables, the nav order is `screens/nav.go`, an existing database does not migrate in place (drop the view `invoice_csv` by hand, or start from a fresh one).
- D60, step 2 (`f9d72ea`): architecture tests in `sor check` (`kernel/arch.go`): root graph without cycle (the schema order, cycle named edge by edge), writes of effects and stamps, imports, and against the database the reads through projections (`CheckReads`, column by column). Declarations: `Stamps`/`Clears` on commands; derived and in `/api/meta`: effect writes, condition sources, view subject and owner, `upstream` per root; team reach per group as the view `user_group_team`, read by `Principal`. Three departures from D60 as written are journaled there; MODEL §1 and §2 still say the stricter rule.
- D60, step 3 (`687d2a5`): `sor docs [--out <file>]` writes the documentation site, one HTML file without network (`gen/docs.html`, committed like `gen/openapi.json`), from the booted registry, the declarations `/api/meta` does not carry and the groups of the database; its overview is a layered graph of the business roots, or cards (SPEC §14). It needs the database.
- D61 (`a2a2e9b`): `fn`, function and capability are renamed permission everywhere. An existing database does not migrate in place: run the renames of D61 by hand before `sor migrate`, or start from a fresh one; else the groups lose their permissions.
- `00d3125`: `sor migrate` is idempotent; `invoice_line` names its null columns, which pgschema re-planned on every run otherwise.
- `ed8eb05`: `RunJob` (and `sor job`) waits for a run of a unique kind that began before the call, then inserts its own; the archive test once failed on the periodic run started with the workers.
- The remodel kit is gone; `docs/converge-kit/` keeps `CLAUDE.md`, `KICKOFF.md` and `docs/APPROACH.md`.

Verified on 2026-12-08, in a fresh compose project beside the PM's stack: `go build`, `go vet`, the test suite, `sor check --static` and `sor check`, `docker compose up` (app serves), `sor migrate` twice (no change), `sor seed demo` on a fresh database, `sor openapi` and `sor docs` (no diff), `svelte-check` and `npm run build`.

Next: none planned on D60 and D61; their open findings are in DECISIONS; the list under 2026-12-07 still holds.

## 2026-12-07

Done since the looks: looks renamed `graphite`, `aluminium`, `ceramic`, `linen` (D53); each look reproduces its mockups (D49–D52, D54); the calendar replaces the time entry screen (D55); live is a long-poll with a cursor (D56); one canonical module layout with `adapters/`, `assets/`, `cases.sql`, Go tests in `test/` (D57, replaced by D60); archive of the event log by ISO week to Parquet (D58); observability first lot: traces, metrics, logs, Système screens, `grafana/otel-lgtm` (D59).

Next, by the PM's last requests and the open findings:
- Archive: an index root → periods so a 10-year history stays fast (D58, D59 findings)
- Observability: span waterfall and readable log attributes in « Trace d'un appel »; `call_events` over archived events; job spans carry River's status; second lot = session replay (SPEC §26)
- The PM reviews the app through a Cloudflare quick tunnel (overrides in the session scratchpad; not in the repo)
- The repo's local git config sets the noreply identity; a rebase once used the machine's global email and history had to be rewritten

## Where things stand

The slice is built and runs (see `README.md`). The work in progress is the UI's looks: the app is getting four of them, `graphite` (the existing one, approved, default), `aluminium`, `ceramic` and `linen`.

| Step | State | Where |
|---|---|---|
| Spec: a look = values + form | done | `docs/SPEC.md` §20 Looks, `docs/DECISIONS.md` D44 |
| Foundation: typed look object, icon sets by name, palette Ctrl+K, `check-ds` in the build | done, on `main` | `ui/src/ds/lookdef.ts`, `ui/src/ds/looks/`, `ui/src/ds/look.svelte.ts`, `ui/src/ds/icons/`, `ui/dev/check-ds.ts` |
| Time entry header no longer clipped | done, on `main` | `ui/src/entry/` |
| Look `linen` | done, on `main`, `graphite` pixel-identical | `ui/src/ds/looks/linen.ts`, D45 |
| Look `aluminium` | done, on `main` | `ui/src/ds/looks/aluminium.ts`, D46 |
| Look `ceramic` | done, on `main` | `ui/src/ds/looks/ceramic.ts`, D47 |
| Review of the four looks in the app | done, fixes on `main` | D48 |
| Docs as built | done | SPEC §20, D45–D47, README |
| History rewrite | done | `main` from `808388e`; old history on `backup/pre-rewrite` |

`main` builds and runs with the four looks. The running container serves the UI baked into its image: `docker compose up --build` after a UI change. The PM asked for nothing else on `main` to change in rendering: `graphite` was compared pixel by pixel after the foundation and is identical, apart from the time entry header fix.

## The target

The PM chose the looks from a board of mockups. It is in the repo:

- `docs/looks/looks.pdf`: 22 pages. Pages 2–5 `graphite` (real app), 6–10 `aluminium`, 11–15 `ceramic`, 16–20 `linen`, 21 the matrix of what each look changes part by part, 22 how it holds together.
- `docs/looks/screens/`: the raw mockup screens. Prefix `fm` = `aluminium`, `fg` = `ceramic`, `fi` = `linen`; suffix `A` list, `B` detail, `D` dashboard, `E` time entry, `K` component sheet (light and dark).
- `docs/looks/src/`: the scripts that generate the mockups. They hold the exact values (colours, sizes, radii, spacing) of each look: `fm.mjs`, `fg.mjs`, `fi.mjs`, with what they share.

The mockups invent a few fields the app does not have (a "Facturable" switch, some labels). The app's real data wins.

## Decisions the PM has taken

- Four looks. A look is values plus form; each form is written once in the component of its part; no component reads the look's name (SPEC §20).
- A translucent look and a "bold and colourful" look were rejected. Do not bring them back.
- Each look keeps its natural density: `aluminium` 24 px rows, `linen` 40 px, `ceramic` 52 px (56 px header). No look is compressed to show more rows.
- Fonts are bundled: Inter for `linen`, Roboto for `ceramic`. `aluminium` uses the system font of the machine: exact on a Mac, close elsewhere.
- One icon set per look, open licences only: Fluent (`graphite`), Tabler (`aluminium`), Material Symbols (`ceramic`), Lucide (`linen`).
- `ceramic` paginates its lists (25 / 50 / 100, previous / next). The others keep virtual scroll. The grid's data source already reads by pages.
- Motion is part of a look: durations and curves as tokens, ripple in `ceramic`.
- The size of this work is not a reason to trim any of it. A look that is `graphite` with other colours is a failure.
- When the looks are done, the PM wants the history rewritten so the looks read as if they had been there from the start (see below).

## Remaining steps

Run them one after the other: they touch the same components.

### 1. `linen`: done

On `main` (`75152b8..4e3c9fd`), screenshots in `ui/dev/screenshots/*-linen-*.png`. How a component takes a form: `look.svelte.ts` sets `data-form-<part>` on `<html>`; CSS selects on it where only styling differs, the component branches on `look.form.<part>` where markup differs; `check-ds` refuses both outside `ds/`, `shell/`, `grid/`, `screen/`. Feedback: `ds/feedback.svelte.ts`, a message names its region (list, detail, dialog), `ds/Callouts.svelte` shows it there, else the toaster. The Select opens the Menu. How `graphite` was proven identical: Playwright, 1440×900, reduced motion, baseline from `main`, canvas comparison of 16 scenes; do the same for each next look.

Not verified: the smoke test in `linen` (its selectors assume `graphite`), `linen` in de and en, 1280 px. On the first machine port 8333 was taken by another project; S3 was moved by an uncommitted override.

### 2. `aluminium`: done

On `main` (`bee7ae7..26c61a1`), screenshots `ui/dev/screenshots/*-aluminium-*.png`. Not verified: a refusal from a list (no list command is refused with the demo data; checked with an injected message), smoke test in `aluminium`, en, 1280 px, a real Mac.

### 3. `ceramic`: done

On `main` (`99d457a..237aef5`), screenshots `ui/dev/screenshots/*-ceramic-*.png`. Not verified: smoke test in `ceramic`, de and en, 1280 px, a refusal from a list or detail region.

### For each look

- One file `ui/src/ds/looks/<look>.ts`, its icon set in `ui/src/ds/icons/`, its font in `ui/src/ds/fonts.css`, its name in the labels (fr, de, en), an entry in `THIRD_PARTY.md` for each bundled font and icon set.
- Adding a form = a name in that part's union in `lookdef.ts` and its anatomy in that part's component.
- The time entry screen and the charts read no form: they get the look through design-system components and tokens.
- Check: type check, `npm run build` (runs `check-ds`), screenshots of list, detail, refused command, dashboard, time entry, dialog and menu in light and dark, compared with the mockups; `graphite` pixel-identical before and after; text on filled backgrounds at 4.5:1 or better.

### 4. Review: done (D48)

The PM chose, on a before/after, that number tiles share their row (the one change to `graphite`). The colon of `ui.rejected` is right in `graphite`; the snackbar joins without it.


Look at the four looks in the running app against the mockups; list what differs.

### 5. Docs as built

- SPEC §20: the values of `aluminium`, `ceramic`, `linen` as built, and any form whose definition changed while building.
- DECISIONS D44: a "Construit" line.
- README: the status paragraph on looks, the known limits, the bundled third-party assets.

### 6. History rewrite: done

The looks work is seven commits on top of `2fac1ed` (mockups, foundation with `graphite`, `linen`, `aluminium`, `ceramic`, screenshots, docs); the tree is identical to the one before the rewrite. The previous history is on branch `backup/pre-rewrite`. Review fixes are folded into the foundation and look commits.

## Side work: the converge kit

The PM plans to reuse this method on another repository, one generated fast and without a method: let it reach a working state, then converge it to clean code afterwards. `docs/converge-kit/` holds a generic kit for that: `CLAUDE.md` (rules), `docs/APPROACH.md` (freeze and baselines, read-only map, target spec, convergence steps that delete the old path) and `KICKOFF.md` (the first message to paste, in French). When the PM brings it up again, start from there and adapt it to what the first pass on that repository produced.

## Running it

```sh
docker compose up
```

App at http://localhost:8080; the mock login page takes a username: `admin` sees everything. The demo seed ends on the day it is loaded, so screens that open on the current month can be empty: pick the month of the seed.

UI checks, from `ui/`: `npm run build` (type check, `check-ds`, bundle).

## Known defects, found and left

- `linen`: a bare field in a popover (filter editor) is barely visible at rest.
- `ui/dev/screenshots/dashboard-user-light.png` is older than the looks (English labels, other user).
- No committed screenshot shows a refusal with conditions.
- `graphite`: a row's check box sits 6 px left of the header's (left: `graphite` does not change).
- `ceramic`: search field 320 px (720 in the mockup); time entry "Fin" cell 1 px off its row.
- The smoke test's selectors assume `graphite`; it does not run in the other looks.

- Demo seed: it ends on the day it is loaded; the activities screen opens on today and can be empty; two smoke steps on activities ("sort", "saved views") fail for that reason. Two invoicing steps of the smoke test failed once and passed on the next run.
- Time entry: with the drawer open at 1280 px, the footer totals wrap onto two lines.
- Palette: on hand-made screens (time entry, dashboard) it lists screens only, not commands.
- Dashboard: the "hours by kind" donut totals everyone the user reaches (checked against the database: correct), while the tiles next to it are personal; nothing on screen says so.
- Analytic screens over the whole history are slow; declarative migration of stacked views failed in place a few times (D41).
- The change to the `/api/live` handler is not covered by a test that ran.

## Not in the repository

- The PM's original orchestration brief was given in chat. Its rules are restated in `CLAUDE.md` and `APPROACH.md`; paste the original again if its exact wording matters.
- Agent worktrees and their branches exist only on the first machine. They hold nothing that is needed.
