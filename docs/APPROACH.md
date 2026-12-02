# Approach

How this repository was built: one human, one orchestrating agent, many short-lived subagents. Written so the method can be reused elsewhere.

## Roles

| Role | Does | Never does |
|---|---|---|
| PM (human) | States the goal, gives taste and decisions in short messages, validates what is shown | Reads code, writes specs |
| Orchestrator (one long session) | Designs, writes the spec and the decisions journal, writes briefs, reads reports critically, answers the PM | Edits code, runs builds, tests, docker or a browser, applies a fix |
| Implementer (strongest model, one per step) | Builds one step in the repo, commits, pushes, reports | Decides the design, widens its step |
| Verifier or researcher (cheaper model) | Checks, measures, searches the web, reports | Fixes anything |

The orchestrator's context is the scarce resource. It holds the model of the system and the PM's intent; everything that produces volume (code, logs, screenshots, search results) happens in a subagent and comes back as a short report.

## Documents are the memory

Subagents start with no memory, and the orchestrator's own context gets summarized. The repository carries everything that must survive.

| File | Holds |
|---|---|
| `docs/MODEL.md` | The idea, canonical and short |
| `docs/SLICE.md` | What is built on it |
| `docs/CASES.md` | Cases the build must replay |
| `docs/SPEC.md` | The build spec; rewritten to match what was built |
| `docs/DECISIONS.md` | One entry per decision: finding, decision, first and second order effects, what was set aside, what was built, what was found and left |
| `docs/PERF.md` | Measurements |
| `README.md` | Status and known limits, honest |
| `docs/HANDOFF.md` | Where the work stands, for whoever resumes |

A brief points at these files instead of restating them. A decision that is only in a chat does not exist.

## Rules of the work

- **No patches.** A problem is designed away. When it is structural, the spec is rethought and the change is journaled; no special case, workaround or flag is added.
- **Least code, one source of truth.** Every fact lives in one place; everything else derives from it.
- **Positive, precise statements.** The spec and the comments say what the system does.
- **The build enforces the rule.** A rule that matters fails the build when broken: a type that demands every token of a look, a check that refuses a query without its access filter. Conventions that depend on memory are replaced by a check.
- **What one case needs and all can use becomes a feature.** A variant never gets private behaviour.
- **Approved things are protected.** Once the PM validates something, later work proves it did not change it (for a UI: pixel comparison before and after).
- **Budgets are guides.** A clean model matters more than a number or than coverage. Verification is light and targeted.
- **The size of a change is not an argument.** With agents, implementation is cheap; an option is judged by the quality of the result and the cleanliness of the model. Costs are claimed only after reading the code.

## The loop

1. The PM writes a message. First question: is it a question or a request for change? **A question gets an answer and nothing is changed.**
2. For a change, the orchestrator designs it in the spec and journals the decision before any code exists.
3. It writes a brief and starts a subagent. Steps that touch the same files run one after the other; only independent or read-only work runs in parallel.
4. The subagent reports. The orchestrator reads the report as a claim, not as proof: it looks at a few artefacts itself (a screenshot, a diff summary, a number), and settles every point where the report says the spec was wrong.
5. The spec is updated to what was built; defects found on the way go to the README's known limits.
6. The orchestrator answers the PM: result first, short, in the PM's language, limits stated plainly.

## Anatomy of a brief

Each brief is self-contained, because the subagent knows nothing else.

1. **Rules that never bend**: what must not appear in the repo, git identity and commit form, no patches, what is local only, what is approved and must not change.
2. **Read first**: the spec sections and the files that matter.
3. **Where this is going**: the steps that come after, so the foundation fits them.
4. **Your step**: what to build, as outcomes and rules, with the reasons.
5. **Verification, kept light**: what to run, what is already known to fail and must be left alone.
6. **Report**: what was built by commit; every departure from the spec and every place where the spec is wrong; what was verified and what was not; defects noticed and not fixed.

Two lines in every brief carry most of the value: "do not silently adapt, say where the spec is wrong" and "defects you noticed and did not fix". They turn each subagent into a reviewer of the design, and they keep its step from growing.

## Taste before code

When the result depends on taste (a look, a layout), the orchestrator does not build from its own assumption. A subagent produces a board of clearly different takes as rendered mockups, the PM reacts, a second round refines, and only then is the spec written. The mockups then serve as the target for the implementers.

This was learned the hard way here: a first look was specified and built without a board, and it disappointed. Two rounds of mockups afterwards settled in an hour what the build had missed.

## Lessons from this build

- An orchestrator drifts toward caution: fewer variants, smaller scope, "drop it if it does not fit". Name these takes when asked, and remove them. The PM wants the best result, at full depth.
- Reading thirty lines of code corrected two confident claims about cost. Check before asserting.
- A variant defined by values alone gives the same product recoloured. What distinguishes two styles is the anatomy of their parts, so the model needs a notion for it.
- Reports are most useful when they separate sourced facts, guesses and things not verified.
- Honest status beats a green status: known failing checks are listed with their cause, never hidden or patched.

## Git

One fixed author identity for every commit, no trailer of any kind, small coherent commits, pushed as they are made. History is rewritten only when the PM asks for it, once, at the end of a piece of work, and with a backup of the previous history.
