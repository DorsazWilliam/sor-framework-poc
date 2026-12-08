# Working rules

This workspace holds the repositories of an existing product. The work: map the main product and write one spec of it, re-engineered on the framework's principles. The code of the product is never changed.

These rules apply to this work only; the workspace's own AGENTS.md / CLAUDE.md stay as they are. Read `remodel/PROCESS.md` (the process, followed to the letter), `remodel/PRINCIPLES.md` (the principles the spec applies) and `remodel/STATE.md` (where the work stands; create it at the start).

## Roles

- The main session is the orchestrator. It splits, briefs agents, merges their outputs and writes the spec. It never reads product code itself, except a few lines to settle a doubt in a merge.
- Every reading of code is done by an agent it briefs, with the model and effort set in PROCESS.md.
- Every brief is self-contained: the agent knows nothing else. It repeats the rules below, the procedure of its level, the output format and the paths it writes to.

## Rules

- Read-only on every product repository: no edit, no commit, no branch, no build, no run of the product.
- All outputs go under `remodel/` at the workspace root, never inside a product repository.
- After the PM's review of the split (level 0), nothing stops for validation: the orchestrator settles every ambiguity itself and goes on.
- The spec is designed from the product's behaviour, never ported from its structure. Every behaviour the code has is possible in the spec, or its drop is stated in the spec.
- One term per concept, from the glossary, everywhere after level 2.
- `remodel/STATE.md` is updated at the end of every level: what is done, what runs, what comes next. A new session resumes from it.
- Answers to the PM: short, result first, no explanations unless asked.
