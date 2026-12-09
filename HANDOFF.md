# Handoff: homeostat interpretable context, after evaluation

Branch `work/homeostat-routers`. Written 2026-12-10. Read first: this file, then the 2026-12-09–10 entry in [`incubator/homeostat/evaluation.md`](incubator/homeostat/evaluation.md) and the 2026-12-10 entry in [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md).

## State

- On `main`: #76 (INTENT status is its least confirmed part, `b051c96`) and #77 (routers and the split of `harness-readme.md`, `3e91c04`). The owner is trying that version in another project.
- On this branch only, not yet in a PR: `references/interpretable-context.md`, its links from `SKILL.md` Terms and the checklist, the audit fixes, the model README note, both evaluation records and this handoff. `origin/main` is merged in; the diff to `main` is only this work.
- The commit that holds this handoff has the parent named in its own log; nothing is uncommitted after it.

## Owner decisions (keep)

1. ICM lives in homeostat; routers are files named `AGENTS.md`; the root `AGENTS.md` gets one routing line; router format When | Read (Do) | Enough when, every matching row applies, last row reads nothing.
2. `artifacts/` presets no kinds; `YYYY-MM-DD-<slug>.md`; replaced output moves to `<kind>/_superseded/`; broken links are found by `remark-validate-links`, not by search.
3. The first principle: an agent tells what to skip from the path, the file name or a router, never by reading the file.
4. Suggestions only; no enforcement beyond the link check. Details were delegated to the agent.
5. One change per PR; "push to main" means the PR flow (PR, CI on three platforms, squash merge).

## Findings

- No regression from the split or the new reference. Loop and work content scores are flat or up; the strict loop drop is fenced JSON as the prompt grows (see the evaluation entry).
- Routers work: routing 13/24 with routers against 7/24 without; capture is found through `harness/AGENTS.md`.
- Task B's rule did not move the verify score; it stays as a correctness fix.
- Pre-existing text issues and three routing case defects are listed in the homeostat evaluation entry.

## Next steps, in order

1. Report the evaluation to the owner and wait for their trial feedback from the other project. Fold that feedback in before any other text change.
2. Owner decides: should the shared choice grader (`evals/choice-suite.mjs`) accept one fenced JSON object? It changes measurement for every skill, so it is not the agent's call. If yes, rerun loop and routing through `npm run eval:nvidia`.
3. Fix the three routing case defects named in the evaluation entry (`find-current-plan`, `problem-and-failing-check`, `rename-glossary-term`) without lowering what they test; rerun routing.
4. Owner decides which pre-existing issues to fix now; each touches `capture.md` or `lesson-loop.md` and needs the loop tests and the TLA mapping kept in step.
5. Add a case that asks the agent to write or check a router, so `interpretable-context.md` and the new `SKILL.md` line get a score; by the ablation rule, cut text that does not move it.
6. Open the PR for this branch when the owner asks; delete this handoff in the final commit when no work remains.

## Working mode

Discuss before large design changes. Evaluate only through `npm run eval:*`, one suite at a time. Opus plans and verifies; Sonnet or Haiku executors do the reading and editing in separate scopes.
