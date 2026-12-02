# Approach: converging a generated codebase

The code exists, it mostly works, and it was built without a model: duplicated logic, several sources of truth, workarounds stacked on workarounds, names that drift. Fixing it bug by bug produces an endless write, review, fix loop, because every fix lands on top of the cause instead of removing it.

The method here runs the other way: first write what the system should be, then move the code toward it in steps, each one deleting a cause. One human, one orchestrating agent, many short-lived subagents.

## Roles

| Role | Does | Never does |
|---|---|---|
| PM (human) | States the goal, gives taste and decisions in short messages, validates what is shown | Reads code, writes specs |
| Orchestrator (one long session) | Designs the target, writes the spec and the decisions journal, writes briefs, reads reports critically, answers the PM | Edits code, runs builds, tests or a browser, applies a fix |
| Mapper (cheaper model, read-only) | Reads one area of the code and reports what is there | Judges the design, fixes anything |
| Implementer (strongest model, one per step) | Builds one convergence step, commits, pushes, reports | Decides the design, widens its step |
| Verifier (cheaper model) | Checks baselines, measures, reports | Fixes anything |

The orchestrator's context is the scarce resource. It holds the model of the system and the PM's intent; everything that produces volume (code, logs, screenshots, search results) stays in a subagent and comes back as a short report.

## Documents are the memory

| File | Holds |
|---|---|
| `docs/MODEL.md` | The idea of the system, canonical and short: its concepts and how they relate |
| `docs/SPEC.md` | The target: how the system is built once converged. Rewritten to match what was built |
| `docs/CASES.md` | Behaviour that must survive: the cases the baselines replay |
| `docs/MAP.md` | The code as found, area by area, with its findings. Shrinks as the code converges |
| `docs/DECISIONS.md` | One entry per decision: finding, decision, first and second order effects, what was set aside, what was built, what was found and left |
| `README.md` | Status and known limits, honest |
| `docs/HANDOFF.md` | Where the work stands and the next steps, for whoever resumes |

A brief points at these files instead of restating them. A decision that is only in a chat does not exist.

## Phases

### 0. Freeze what works

Tag the current state. A verifier records baselines for the behaviour the PM accepts today: test outputs, API responses, screenshots of the main screens, the data a migration must preserve. These baselines are the contract for every later step. The PM says which current behaviours are wrong; those are listed in `CASES.md` as "to change", never baselined.

### 1. Map the code (read-only)

Mappers run in parallel, one per area. Each reports facts, not opinions:

- what the area does and through which entry points;
- every place a fact is defined (a type, a constant, a rule, a query); every fact defined more than once;
- workarounds, special cases, flags, `if` branches for a single caller, commented-out or dead code;
- naming that differs for the same concept;
- tests: what they cover, what fails today and why.

The orchestrator compiles this into `docs/MAP.md`. It reads a few files itself where a claim drives a decision.

### 2. Write the target

From the map and the PM's intent, the orchestrator writes `MODEL.md` (the concepts the code was groping for), then `SPEC.md` (how the converged system is built), with one source of truth per fact. Each gap between `MAP.md` and `SPEC.md` becomes a `DECISIONS.md` entry. When a question is one of taste, the PM decides on rendered options, not on a description.

The target is designed as if from scratch; what exists is input, not a constraint. The size of the gap is not an argument against the target.

### 3. Plan the convergence

The gaps are cut into steps, ordered from the foundation up: data model and sources of truth first, then the logic that reads them, then the surface. Each step:

- leaves the system running and the baselines identical, unless a decision says otherwise;
- removes the old way in the same step it adds the new one: no parallel paths, no compatibility flag;
- deletes the workarounds its cause made necessary;
- turns its rule into a check that fails the build when broken, where it can.

Steps that touch the same files run one after the other; only independent or read-only work runs in parallel.

### 4. Converge (the loop)

1. The PM writes a message. First question: is it a question or a request for change? **A question gets an answer and nothing is changed.**
2. For a change, the orchestrator designs it in the spec and journals the decision before any code moves.
3. It writes a brief and starts an implementer.
4. The implementer reports. The orchestrator reads the report as a claim, not as proof: it looks at a few artefacts itself (a baseline diff, a screenshot, a number), and settles every point where the report says the spec was wrong, in the spec.
5. A verifier replays the baselines. A difference is either named by a decision or is a regression; a regression goes back to the design, not to a patch.
6. `SPEC.md`, `MAP.md`, `README.md` and `HANDOFF.md` are updated to what was built.
7. The orchestrator answers the PM: result first, short, limits stated plainly.

The work is done when `MAP.md` has no open finding left: the code and the spec describe the same system.

## Anatomy of a brief

Each brief is self-contained, because the subagent knows nothing else.

1. **Rules that never bend**: what must not appear in the repo, git identity and commit form, no patches, what is approved and must not change.
2. **Read first**: the spec sections, the decisions and the map entries that matter, and the files.
3. **Where this is going**: the steps that come after, so this one fits them.
4. **Your step**: the outcome, the rules, the reasons; **what to delete** (the old path, the workarounds) as explicitly as what to build.
5. **Verification, kept light**: which baselines to replay, what is already known to fail and must be left alone.
6. **Report**: what was built by commit; what was deleted; every departure from the spec and every place where the spec is wrong; what was verified and what was not; defects noticed and not fixed.

Two lines in every brief carry most of the value: "do not silently adapt, say where the spec is wrong" and "defects you noticed and did not fix". They turn each subagent into a reviewer of the design, and they keep its step from growing. Review happens once, at the level of the design, instead of in a loop at the level of the code.

## Why this avoids the write, review, fix loop

- **Problems are fixed in the design.** A fix on top of a cause leaves the cause to produce the next bug; a cause removed in the spec does not come back.
- **The target exists before the code.** The implementer has nothing to guess, and guessing is what produces work to review and redo.
- **The report replaces the review.** The implementer flags instead of improvising; the orchestrator decides once, in the spec.
- **Machines check what can be checked.** Baselines, types and build checks guard the rules, so nobody re-reviews them at every pass.

## Lessons carried over

- An orchestrator drifts toward caution: smaller scope, a compatibility layer "for safety", "drop it if it does not fit". Name these takes when asked, and remove them. The PM wants the clean result, at full depth.
- In generated code, comments and names lie more often than the code: claims are checked by reading the lines, not the docstrings.
- Reading thirty lines of code corrects confident claims about cost. Check before asserting.
- What one caller needs and all can use becomes a feature; a special case never gets private behaviour.
- Reports are most useful when they separate sourced facts, guesses and things not verified.
- Honest status beats a green status: a failing check is listed with its cause, never skipped or patched.
- When the result depends on taste, show rendered options to the PM before writing the spec.

## Git

One fixed author identity, small coherent commits, pushed as they are made. A tag before phase 0 and before each phase. History is rewritten only when the PM asks for it, once, at the end, with a backup of the previous history.
