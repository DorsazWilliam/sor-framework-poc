# Handoff

State of the work on 2026-12-02, written so it can be resumed from a fresh clone on another machine. The method is in [APPROACH.md](APPROACH.md); the standing rules are in `CLAUDE.md` at the root.

## Where things stand

The slice is built and runs (see `README.md`). The work in progress is the UI's looks: the app is getting four of them, `dense` (the existing one, approved, default), `mac`, `material` and `craft`.

| Step | State | Where |
|---|---|---|
| Spec: a look = values + form | done | `docs/SPEC.md` §20 Looks, `docs/DECISIONS.md` D44 |
| Foundation: typed look object, `dense` as its only look, earlier `glass` look removed, icon sets by name, palette Ctrl+K, `check-ds` in the build | done, on `main` | `ui/src/ds/lookdef.ts`, `ui/src/ds/looks/`, `ui/src/ds/look.svelte.ts`, `ui/src/ds/icons/`, `ui/dev/check-ds.ts` |
| Time entry header no longer clipped | done, on `main` | `ui/src/entry/` |
| Look `craft` | unfinished | branch `wip/craft` (see below) |
| Look `mac` | not started | |
| Look `material` | not started | |
| Review of the four looks in the app | not started | |
| Docs as built | not started | SPEC (values of each look), D44 ("Construit"), README (status, third-party assets) |
| History rewrite | not started | see below |

`main` builds and runs with `dense` only. The PM asked for nothing else on `main` to change in rendering: `dense` was compared pixel by pixel after the foundation and is identical, apart from the time entry header fix.

## The target

The PM chose the looks from a board of mockups. It is in the repo:

- `docs/looks/looks.pdf`: 22 pages. Pages 2–5 `dense` (real app), 6–10 `mac`, 11–15 `material`, 16–20 `craft`, 21 the matrix of what each look changes part by part, 22 how it holds together.
- `docs/looks/screens/`: the raw mockup screens. Prefix `fm` = `mac`, `fg` = `material`, `fi` = `craft`; suffix `A` list, `B` detail, `D` dashboard, `E` time entry, `K` component sheet (light and dark).
- `docs/looks/src/`: the scripts that generate the mockups. They hold the exact values (colours, sizes, radii, spacing) of each look: `fm.mjs`, `fg.mjs`, `fi.mjs`, with what they share.

The mockups invent a few fields the app does not have (a "Facturable" switch, some labels). The app's real data wins.

## Decisions the PM has taken

- Four looks. A look is values plus form; each form is written once in the component of its part; no component reads the look's name (SPEC §20).
- A "liquid glass" look and a "bold and colourful" look were rejected. Do not bring them back.
- Each look keeps its natural density: `mac` 24 px rows, `craft` 40 px, `material` 52 px (56 px header). No look is compressed to show more rows.
- Fonts are bundled: Inter for `craft`, Roboto for `material`. `mac` uses the system font of the machine: exact on a Mac, close elsewhere.
- One icon set per look, open licences only: Fluent (`dense`), Tabler (`mac`), Material Symbols (`material`), Lucide (`craft`).
- `material` paginates its lists (25 / 50 / 100, previous / next). The others keep virtual scroll. The grid's data source already reads by pages.
- Motion is part of a look: durations and curves as tokens, ripple in `material`.
- The size of this work is not a reason to trim any of it. A look that is `dense` with other colours is a failure.
- When the looks are done, the PM wants the history rewritten so the looks read as if they had been there from the start (see below).

## Remaining steps

Run them one after the other: they touch the same components.

### 1. Finish `craft`

Continue from branch `wip/craft` (one commit, `ec01e42`, on top of `main` at `ba83051`): bring it up to date with `main`, finish, then land it on `main` in coherent commits. Forms of `craft` (SPEC table): `primary: header`, `actions: floating`, `search: icon`, `filters: sentence`, `list: sections`, `selection: lead`, `labels: properties`, `field: bare`, `boolean: switch`, `menu: searchable`, `feedback: inline`, `tiles: sections`. Character: sober, airy, typographic; neutral greys and one accent; hairlines instead of cards and shadows; short ease-out motion.

State of the branch: every form above is written, the type check and the build (with `check-ds`) pass, and **nothing has been looked at in a browser**.

Written on the branch:

- `ui/src/ds/looks/craft.ts` (all tokens, light and dark, forms, icon set `lucide`), listed in `looks/index.ts`; about 30 new tokens in `lookdef.ts` with `dense` values meant to reproduce today's rendering
- Inter (`@fontsource-variable/inter`, `ds/fonts.css`), Lucide (`@iconify-json/lucide`, `ds/icons/lucide.ts`), labels fr / de / en
- How a component takes a form: `look.svelte.ts` sets `data-form-<part>` on `<html>` for every part. Where only styling differs, CSS selects on that attribute; where markup differs, the component branches on `look.form.<part>`. `check-ds` refuses both outside `ds/`, `shell/`, `grid/`, `screen/`
- `ds/feedback.svelte.ts` replaces `toast.svelte.ts`: a message names the region it came from; `ds/Callouts.svelte` shows a region's messages in place; a message without a region on screen goes to the toaster
- `grid/FilterPills.svelte` (one pill per column filter), `shell/BarEnd.svelte` (right end of a screen's top bar: search affordance, the screen's primary button, user menu)

Left to do:

- Look at `craft` in the app, light and dark, against the mockups; fix what differs
- Prove `dense` is pixel-identical: take baseline screenshots from `main` first, then compare with the branch. Places that could have moved `dense`: the `icon` class on every svg, the `--depth` variable replacing the inline padding of the check cell, the empty feedback region in the generic screen, the `:has()` rules that merge selected rows, the rewritten padding of nested params
- Contrast measured in the app (the accent was already deepened to `#c93b26` and muted text to `#737373` to hold 4.5:1), screenshots in `ui/dev/screenshots/` named `<screen>-<look>-<theme>.png`, smoke test, `THIRD_PARTY.md`
- Likely trouble: bare fields against the scoped styles of the time entry lines and of the grid filter cells; the hairlines between dashboard tiles; the menu's search field taking focus on open

Design points the branch raised, to settle in the SPEC before finishing:

- `primary: header` shortcut: a browser keeps Ctrl+N for itself; the branch uses a plain `N` typed outside a field
- `actions: floating`: the SPEC does not say how a command gets its shortcut; the branch takes the first free letter of its label
- `feedback: inline`: a message with no region on screen (time entry, run dialog, a form that remounts after a create) falls back to the toaster; the SPEC should state that rule
- `filters` spans three components (params, grid, pills), so "written once in the component of its part" does not hold for it as worded
- `menu: searchable`: does it cover selects? The branch applies it to both
- The mockup's component sheet draws framed fields at rest while the SPEC gives `craft` the form `bare`; the branch follows the SPEC
- The mockups show things no form covers yet: week navigation in the header of time entry, a subtitle under the screen title ("927 activités · total"), a breadcrumb in the detail, the user menu at the bottom of the sidebar, tinted icons per screen in the sidebar. Each needs a decision: a form, a feature for every look, or left out

### 2. `mac`

Forms: `search: field`, `selection: fill`, `detail: inspector`, `labels: right`, `dialog: alert`, `feedback: alert`, `tabs: segmented`; the other parts keep the form `dense` uses, with `mac` values. System font stack, Tabler icons (outline, stroke 1.5), 24 px rows. No window buttons, no translucency.

### 3. `material`

Forms: `nav: rail`, `primary: fab`, `actions: contextual`, `search: field`, `filters: chips`, `list: pages`, `labels: stacked`, `field: floating`, `boolean: switch`, `press: ripple`, `feedback: snackbar`. Roboto, Material Symbols (outlined), 52 px rows. Colours are a tonal scheme generated from the seed colour `#3567a8` (values in `docs/looks/src/`). Sizes, durations, easing and state-layer opacities follow the tokens of the `@material/web` package.

### For each look

- One file `ui/src/ds/looks/<look>.ts`, its icon set in `ui/src/ds/icons/`, its font in `ui/src/ds/fonts.css`, its name in the labels (fr, de, en), an entry in `THIRD_PARTY.md` for each bundled font and icon set.
- Adding a form = a name in that part's union in `lookdef.ts` and its anatomy in that part's component.
- The time entry screen and the charts read no form: they get the look through design-system components and tokens.
- Check: type check, `npm run build` (runs `check-ds`), screenshots of list, detail, refused command, dashboard, time entry, dialog and menu in light and dark, compared with the mockups; `dense` pixel-identical before and after; text on filled backgrounds at 4.5:1 or better.

### 4. Review

Look at the four looks in the running app against the mockups; list what differs.

### 5. Docs as built

- SPEC §20: the values of `mac`, `material`, `craft` as built, and any form whose definition changed while building.
- DECISIONS D44: a "Construit" line.
- README: the status paragraph on looks (it still describes two looks, `dense` and `glass`), the known limits, the bundled third-party assets.

### 6. History rewrite

Asked for by the PM. On `main`, the commits from `2f95e14` ("Spec: a look is a token set next to the theme, second look glass") onward are replaced by a clean series that never contains `glass`: spec, tokenisation, typed look with forms, one commit per look, the fixes, docs. The final tree must be identical to the tree before the rewrite. Keep a backup branch of the old history, then push with `--force-with-lease`. Do this once, at the end.

## Running it

```sh
docker compose up
```

App at http://localhost:8080; the mock login page takes a username: `admin` sees everything. The demo seed ends on the day it is loaded, so screens that open on the current month can be empty: pick the month of the seed.

UI checks, from `ui/`: `npm run build` (type check, `check-ds`, bundle).

## Known defects, found and left

- Grid: keyboard navigation is lost after a mouse click on a row once that row leaves the virtual window.
- Demo seed: it ends on the day it is loaded; the activities screen opens on today and can be empty; two smoke steps on activities ("sort", "saved views") fail for that reason. Two invoicing steps of the smoke test failed once and passed on the next run.
- Time entry: with the drawer open at 1280 px, the footer totals wrap onto two lines.
- Palette: on hand-made screens (time entry, dashboard) it lists screens only, not commands.
- Dashboard: the "hours by kind" donut totals everyone the user reaches (checked against the database: correct), while the tiles next to it are personal; nothing on screen says so.
- Analytic screens over the whole history are slow; declarative migration of stacked views failed in place a few times (D41).
- The change to the `/api/live` handler is not covered by a test that ran.

## Not in the repository

- The PM's original orchestration brief was given in chat. Its rules are restated in `CLAUDE.md` and `APPROACH.md`; paste the original again if its exact wording matters.
- Agent worktrees and their branches exist only on the first machine. They hold nothing that is needed.
