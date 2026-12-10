# Handoff: homeostat interpretable context, after evaluation

Branch `work/homeostat-routers`. Written 2026-12-10. Read first: this file, then the 2026-12-09–10 entry in [`incubator/homeostat/evaluation.md`](incubator/homeostat/evaluation.md) and the 2026-12-10 entry in [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md).

## State

- On `main`: #76 (INTENT status is its least confirmed part, `b051c96`) and #77 (routers and the split of `harness-readme.md`, `3e91c04`). The owner is trying that version in another project.
- On this branch only, not yet in a PR: the intent-modeling Turtle export, the complexity part and its suite, `references/interpretable-context.md`, its links from `SKILL.md` Terms and the checklist, the audit fixes, the model README note, both evaluation records and this handoff. `origin/main` is merged in; the diff to `main` is only this work.
- The commit that holds this handoff has the parent named in its own log; nothing is uncommitted after it.

## Owner decisions (keep)

1. ICM lives in homeostat; routers are files named `AGENTS.md`; the root `AGENTS.md` gets one routing line; router format When | Read (Do) | Enough when, every matching row applies, last row reads nothing.
2. `artifacts/` presets no kinds; `YYYY-MM-DD-<slug>.md`; replaced output moves to `<kind>/_superseded/`; broken links are found by `remark-validate-links`, not by search.
3. The first principle: an agent tells what to skip from the path, the file name or a router, never by reading the file.
4. Suggestions only; no enforcement beyond the link check. Details were delegated to the agent.
5. Complexity: one limit at the tool's official default for new, old and renovated code; a baseline holds old debt; split by responsibility, never for the score; no file-length limit by default; the limit changes only from retro evidence.
6. INTENT export: a Turtle snapshot in the system temp folder under the INTENT file's name; never in the project or Git.
7. One change per PR; "push to main" means the PR flow (PR, CI on three platforms, squash merge).

## Findings

- No regression from the split or the new reference. Loop and work content scores are flat or up; the strict loop drop is fenced JSON as the prompt grows (see the evaluation entry).
- Routers work: routing 13/24 with routers against 7/24 without; capture is found through `harness/AGENTS.md`.
- Task B's rule did not move the verify score; it stays as a correctness fix.
- Pre-existing text issues are listed in the homeostat evaluation entry. Of three routing misses, one was a suite defect (fixed); two are model misses against correct cases.

## Next steps, in order

1. Trial feedback so far: the complexity part is done (see the 2026-12-10 complexity entry). Ask the owner for any further trial feedback and fold it in before other text changes. Install problems in the trial project that the skill does not cause are out of scope (owner, 2026-12-10).
2. Repeat `complexity-suite.mjs` (repeat 2 or more) before cutting any line of `parts.md#complexity`.
3. Owner decides: should the shared choice grader (`evals/choice-suite.mjs`) accept one fenced JSON object? It changes measurement for every skill, so it is not the agent's call. If yes, rerun loop and routing through `npm run eval:nvidia`.
4. Owner decides which pre-existing issues to fix now; each touches `capture.md` or `lesson-loop.md` and needs the loop tests and the TLA mapping kept in step.
5. Measure the `SKILL.md` line "open another file only when the text you follow links it" (for example, which reference an agent opens per action from `SKILL.md` alone); cut it if it moves nothing.
6. Open the PR for this branch when the owner asks; delete this handoff in the final commit when no work remains.

Also done: the weight check in doctor and retro (research 0014, weight suite 24/24 with the references). Its open items: no loop-check signal computes weight yet; Cursor rule loading is unverified.

Done since the last handoff: the routing contract fix and case review, and the new router suite; results are in the homeostat evaluation entry.

## Working mode

Discuss before large design changes. Evaluate only through `npm run eval:*`, one suite at a time. Opus plans and verifies; Sonnet or Haiku executors do the reading and editing in separate scopes.
