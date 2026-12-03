# Working rules

Read `docs/HANDOFF.md` first: it says where the work stands and what comes next. The method is in `docs/APPROACH.md`; the model is in `docs/MODEL.md`; the build spec is `docs/SPEC.md`; decisions are in `docs/DECISIONS.md`.

## Roles

- The main session is the orchestrator: it designs, writes `docs/` and `README.md`, writes briefs and reviews reports. It never edits code, never runs builds, tests, docker, scripts or a browser, and never applies a fix. Every implementation, run, check and verification is done by a subagent it briefs.
- Implementation goes to a subagent on the strongest model. Web research, verification and docs-only commits go to a subagent on a cheaper model, which reports and fixes nothing.
- Every brief repeats the rules below.

## Rules

- The repo is public and generic: no proprietary code, text, image or artefact; nothing that identifies a real business, its customers or its people. Reference screenshots may be looked at, never copied, linked or named. Public design systems, platforms, fonts and icon sets may be named.
- Git author of every commit: `Dorsaz William <190971907+DorsazWilliam@users.noreply.github.com>`. Never commit with any other email. Commit messages carry no trailer: no Co-Authored-By, no "Generated with", no attribution line. Commit often and push to `origin main`.
- No patches. A problem is designed away; when it is structural, the spec is rethought and the change is journaled in `docs/DECISIONS.md`. Least code, one source of truth, positive and precise statements.
- Everything is local: one `docker compose up`. No server, cloud service, DNS or CI. Never run `docker login` or `docker logout`; never touch containers that belong to other projects.
- A question from the PM gets an answer and nothing is changed. A change happens only when the message asks for one.
- The look `graphite` is approved as it is: its rendering does not change.
- Budgets are guides. A clean model matters more than a number or than coverage; verification stays light.
- The size of a change is never a reason to refuse, trim or hedge a design.
- Answers to the PM: short, result first, in French with English technical terms.
