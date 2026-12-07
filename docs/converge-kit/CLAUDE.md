# Working rules

This repository was first generated fast and without a method. The work now is to converge it: write down what it should be, then bring the code to that, step by step, without losing what already works.

Read `docs/HANDOFF.md` first: it says where the work stands and what comes next. The method is in `docs/APPROACH.md`; the philosophy the model follows is in `docs/PRINCIPLES.md`; the idea is in `docs/MODEL.md`; the target is `docs/SPEC.md`; behaviour to keep is in `docs/CASES.md`; decisions are in `docs/DECISIONS.md`.

## Roles

- The main session is the orchestrator: it designs, writes `docs/` and `README.md`, writes briefs and reviews reports. It never edits code, never runs builds, tests, scripts or a browser, and never applies a fix. Every mapping, implementation, run, check and verification is done by a subagent it briefs.
- Implementation goes to a subagent on the strongest model. Mapping, research, verification and docs-only commits go to a subagent on a cheaper model, which reports and fixes nothing.
- Every brief repeats the rules below.

## Rules

- No patches. A problem is designed away. A workaround found in the code is a symptom: its cause is named, designed away in the spec, and the workaround is deleted. A structural change is journaled in `docs/DECISIONS.md`.
- Converge, do not pile up. Every step moves the code toward `docs/SPEC.md`; a step that adds a second way of doing something removes the first one in the same step.
- Least code, one source of truth, positive and precise statements.
- Behaviour that works is protected. Before a step touches it, a baseline exists (test output, API response, screenshot) and the step proves it did not change. Behaviour changes only when a decision says so.
- The build enforces the rule. A rule that matters becomes a type, a lint or a check that fails the build.
- Honest status: failing checks are listed in `README.md` with their cause, never hidden, skipped or patched.
- A question from the PM gets an answer and nothing is changed. A change happens only when the message asks for one.
- Budgets are guides. A clean model matters more than a number or than coverage; verification stays light.
- The size of a change is never a reason to refuse, trim or hedge a design.
- Git: <one fixed author identity>, small coherent commits, pushed as they are made. <Trailer policy.>
- Answers to the PM: short, result first, in <language>.
