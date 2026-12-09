# Handoff

Where the work stands on 2026-12-09, written so it can be resumed from a fresh clone. What the system is and does: [README.md](../README.md); the method: [APPROACH.md](APPROACH.md); the standing rules: `CLAUDE.md` at the root.

## Where it stands

The proof of concept is complete. The slice of [SLICE.md](SLICE.md) is built and runs on one `docker compose up`, as [SPEC.md](SPEC.md) describes it; every choice is journaled in [DECISIONS.md](DECISIONS.md), up to D61. The known limits are listed once, in the README.

The last pieces of work, in order:

- Looks: four looks, `graphite` (default, approved, its rendering does not change), `aluminium`, `ceramic`, `linen`, each reproducing its mockups (D44–D54); the calendar replaces the time entry screen (D55).
- Live as a long-poll with a cursor (D56); archive of the event log by ISO week to Parquet (D58); observability derived from the registry (D59).
- No modules: one file per subject, architecture tests in `sor check`, the documentation site `sor docs` (D60).
- One word for the named right a group grants: permission (D61).
- `sor migrate` is idempotent (`00d3125`); `RunJob` waits for a running job of a unique kind (`ed8eb05`).
- Documentation refreshed on 2026-12-09: every document describes the system as built.

Last verified on 2026-12-08, in a fresh compose project: `go build`, `go vet`, the test suite, `sor check --static` and `sor check`, `docker compose up`, `sor migrate` twice (no change), `sor seed demo` on a fresh database, `sor openapi` and `sor docs` (no diff), `svelte-check` and `npm run build`.

## What comes next

The next phase continues in a separate private repository: building a real application from this framework. This repository stays the public reference of the framework and its method; it takes no further feature work.

Open threads a later pass on this framework would start from: the "Ouvert" section of [MODEL.md](MODEL.md) and the known limits of the README.

## History and branches

- `main` is the history; the tag `backup/pre-cleanup-2026-12-08` and the branch `backup/pre-rewrite` keep the histories that were rewritten.
- Agent worktrees and their branches exist only on the first machine; they hold nothing that is needed.
- The repository's local git config sets the noreply identity of `CLAUDE.md`; a rebase once used the machine's global email and history had to be rewritten.

## The converge kit

`docs/converge-kit/` is a generic kit for reusing this method on another repository, one generated fast and without a method: `CLAUDE.md` (rules), `docs/APPROACH.md` (freeze and baselines, read-only map, target spec, convergence steps that delete the old path) and `KICKOFF.md` (the first message to paste, in French). Start from there and adapt it to what the first pass on that repository produced.

## Not in the repository

- The PM's original orchestration brief was given in chat. Its rules are restated in `CLAUDE.md` and `APPROACH.md`.
- The PM reviewed the app through a quick tunnel; its overrides lived in a session scratchpad, not in the repo.
