# sor-framework-poc

Toy project. A proof of concept for a super lightweight, performant internal framework for systems of record (Go + Postgres), built to see whether such a framework is vibe-codable.

The slice built on it: time entry, expenses, validation, hour and vacation balances, invoicing and profitability for a services firm.

## Big ideas

- **Tables are the truth, commands change them.** Only inputs are stored. Everything else is computed in one SQL view per root table (its *projection*): amounts, remaining quantities, and named boolean *conditions*.
- **A command is `When` + SQL effect + `Ensure`.** An *action* is a named set of conditions. The command locks its roots, reads the projection, checks `When` before the effect and `Ensure` after it. A refusal names the false conditions; the same data greys out the button in the UI.
- **Locks between roots are structural.** A table is a root or a child of a root; a root can live *under* another root. Writers of the lower root hold the upper one shared, so a period lock and a time entry cannot interleave.
- **The effect writes its own event.** Each effect statement runs as `with eff as (… returning old, new) insert into event …`: one history row per changed row, impossible to forget.
- **Access is data.** Permission = a named right a group grants; each command and view declares the permission it needs. Reach = rows related to the principal by data, resolved once per request. An anchored query without `@reach` fails the build. An agent acting for a human gets the intersection.
- **The registry is data, not generated code.** Static SQL compiled by sqlc, types read from Postgres, a few Go declarations per aggregate. HTTP + OpenAPI, MCP, CLI, live updates and the generic UI all derive from that one registry.
- **Live is invalidation.** A commit notifies (root table, ids); clients re-run the views that read those roots.

The canonical description is [docs/MODEL.md](docs/MODEL.md); the build spec is [docs/SPEC.md](docs/SPEC.md); choices are in [docs/DECISIONS.md](docs/DECISIONS.md); measurements in [docs/PERF.md](docs/PERF.md).

## Run

Needs Docker.

```sh
docker compose up
```

The first run builds the images (about a minute). Then open http://localhost:8080. The login page of the mock identity provider asks for a username: `admin`, `manager`, `finance` or `user`.

| Service | URL |
|---|---|
| App (UI, API, MCP at `/mcp`) | http://localhost:8080 |
| OpenAPI | http://localhost:8080/openapi.json |
| Mock OIDC provider | http://localhost:8090 |
| Object storage (S3) | http://localhost:8333 |
| Fake accounting server | http://localhost:8070 |
| Grafana (traces, metrics, logs) | http://localhost:3000 |

The documentation site, one HTML file built from the registry and the groups of the database: [gen/docs.html](gen/docs.html) (open it in a browser; no network). `sor docs` boots the registry against the database, so it runs against the stack:

```sh
docker compose exec app sor docs --out /tmp/docs.html && docker compose cp app:/tmp/docs.html gen/docs.html
```

Load the performance dataset (200 users, 600k activities):

```sh
docker compose exec app sor seed perf
```

## Status

Works end to end on a fresh `docker compose up`: keyboard time entry, expenses with receipt OCR, validation, balances, profitability, invoicing (run, PDF, CSV export to the fake accounting server with retry), period locks, master data, history, live updates, MCP.

Also: a dashboard made of tiles (a tile is a wrapped view drawn as a number, bars, a donut, progress bars or a calendar heatmap; hand-made SVG), and a client-side view cache invalidated by the live stream, so navigation and page reloads paint at once.

The UI has four looks, chosen in the user menu next to the theme (light, dark): `graphite` (default; dense, flat, Fluent icons), `aluminium` (desktop conventions: accent-filled selection, inspector column, alert sheets; Tabler icons, system font), `ceramic` (Material Design 3: navigation rail, contextual bar, pages, floating labels, ripple, snackbars; Roboto, Material Symbols) and `linen` (sober and typographic: floating command bar with letter shortcuts, filters as a sentence, sections, inline messages; Inter, Lucide). A look is one typed object (`ui/src/ds/looks/`): token values for light and dark, a named form per part of the UI, an icon set; components read tokens and forms, never the look's name. Screenshots of every look in [ui/dev/screenshots](ui/dev/screenshots); the mockups they were built from in [docs/looks](docs/looks). Bundled fonts and icon sets are listed with their licences in [THIRD_PARTY.md](THIRD_PARTY.md). Ctrl+K opens a palette of the screens and of the current screen's commands.

How the project was built, as a method: [docs/APPROACH.md](docs/APPROACH.md).

Known limits (D-numbers are entries of [docs/DECISIONS.md](docs/DECISIONS.md)):

- Tests: the smoke test runs in the look `graphite` only (its selectors assume it). Looks were checked on a 1440 px screen in French; German, English and narrower screens were not looked at. `aluminium` asks for the machine's system font: exact on a Mac, close elsewhere. The change to the `/api/live` handler is not covered by a test that ran.
- Demo seed: it ends on the day it is loaded; screens that open on the current month are empty the month after, and two smoke steps on activities ("sort", "saved views") fail for that reason. Two invoicing smoke steps failed once and passed on the next run.
- Performance: analytic screens over the whole history are slow (0.8 to 1.9 s on 600k activities): rows and totals are two full computations, and balances carry over from the first entry. See [docs/PERF.md](docs/PERF.md).
- Migration (pgschema): a change to a view or function that other views depend on can fail in place; a fresh database always applies (D41). pgschema does not rename: a database made before D60 needs the view `invoice_csv` dropped by hand, one made before D61 needs the renames of D61 run by hand before `sor migrate`; otherwise start from a fresh database. pgschema does not apply comments on view columns, so an OpenAPI built from a migrated database lacks those descriptions (D60).
- Architecture checks: `sor check` does not read the body of a SQL function (Postgres keeps no dependencies for it), nor the columns of a whole-row read (`to_jsonb(t)`); the root graph reads the names in the SQL by words, so an unqualified column named like a table counts as a use (D60).
- Documentation site: `sor docs` needs the database and is not part of `go generate`; `gen/docs.html` is regenerated by hand. Lifecycle states are named by the commands whose stamps are set; the reach `user` is named, not drawn; `personal` columns are not shown (D60).
- Observability: "Trace d'un appel" shows spans flat and log attributes as raw JSON; `call_events` does not read archived events; a job span does not carry River's status. The history of a rarely changed root over 10 years would open ~520 archive files: an index root → periods is missing (D58, D59).
- UI: `ViewScreen` draws its own primary action instead of `ds/Primary.svelte` (D56). `linen`: a bare field in a popover is barely visible at rest. `ceramic`: search field 320 px (720 in the mockup); calendar "Fin" cell 1 px off its row. `graphite`: a row's check box sits 6 px left of the header's (left as is: `graphite` does not change). With the drawer open at 1280 px the calendar footer totals wrap. The palette lists only screens on hand-made screens (calendar, dashboard). The dashboard's "hours by kind" donut totals everyone the user reaches while the tiles beside it are personal; nothing on screen says so. `ui/dev/screenshots/dashboard-user-light.png` predates the looks, and no committed screenshot shows a refusal with conditions. Further look defects found and left are in the "Trouvé, non corrigé" lines of D44–D56.
- Not built: erasure of a person, extensions, incoming webhooks, multi-tenancy, session replay, the tile editor.
- No human has reviewed the code; no security review; no load test.

## Layout

One file per subject, at the place its subject gives; no modules. The layout and the boundaries `sor check` enforces are in [docs/SPEC.md](docs/SPEC.md) §3.

## License

[The Unlicense](LICENSE).
