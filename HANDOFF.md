# Handoff: homeostat lesson loop eval (2026-12-05, fifth session)

## Read first

- `incubator/homeostat/candidate/homeostat/assets/harness-readme.md`, section "Lesson loop": the single source for the expected answers.
- `incubator/homeostat/evals/loop-suite.mjs` and `loop-cases.json`: 28 cases, one correct answer each.
- The last entry under "Findings" in `incubator/homeostat/evaluation.md`.

## Owner decisions

- Three layers, in order: the TLA+ model proves the loop in theory; a choice eval checks that a model given the skill text makes the decisions the loop defines; real-project trials come only after the eval decisions are stable and correct.
- Expected answers come only from the Lesson loop table, which must equal the model. If a case has more than one correct answer under the text, fix the text. Never widen the expected values.
- Acceptance for real runs: compare without the skill and with it, `--repeat 3`, pass rate per case. Pass rate must be high with the skill and clearly lower without it; a case that passes without the skill does not measure the skill. Spot-check the explanations. Classify each failure as a text defect, case defect or model limit, and change the skill only for text defects.
- Real-model runs only through `npm run eval:model ...` (shared NVIDIA rate limit), and only after the owner approves.
- `carryon` is a local development tool: `skills-lock.json` records it as `source: local`. `HANDOFF.md` sits in the repository root and is committed with the work.

## Git state

- Branch `work/harness-intent-concept`. The commit that adds this handoff has parent `98b777c`. Pushed; working tree clean after that commit.
- `c517c3e`: the loop eval work. `28f0222`, `be8b05a`, `98b777c` and the handoff commit: carryon.

## Done in the fourth and fifth sessions

- Text fixes: a serious lesson's at-once notice replaces the end-of-task line; only capture notifies; new row `strong` to `accepted` (prevention removed, `Prevention: none`); the agent writes `Tried`; rung 6 Accept is the accept transition, not a proposal; after a rung 1 prevention recurs, trace the cause again before any proposal or accept, and the rung rule ignores that rung 1 item.
- Model: `RemovePrevention` added without fairness. All 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`).
- `evals/choice-suite.mjs`: optional `cases` and `folders`. The loop suite includes `assets/`, so the model sees the Lesson loop table.
- `project_changes` and `proposed_rung` count only what the response itself does.
- `loop-cases.test.mjs` checks that every table row has a case.
- Checks: replay 56/56, `npm test` 231/231, `skill:check` ok (agnix unavailable), `check:repo` 0 errors.

## Next steps

1. Owner confirms the rung 1 rule above. If rejected, change the `strong` to `recurring` row and the cases `rung-one-recurred` and `strong-to-recurring`.
2. **Stop here until the owner approves the real-model run.** Then run `npm run eval:model -- --suite incubator/homeostat/evals/loop-suite.mjs --repeat 3` (check the flags in `evals/run.mjs` and `docs/prompt-evaluation.md` first).
3. Classify each failure by the acceptance rule. Fix text defects in `assets/` and the model together, then rerun TLC.
4. Record the result in `incubator/homeostat/evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
