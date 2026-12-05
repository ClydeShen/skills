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

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `aa7a2e8`. Pushed; working tree clean after that commit.

## Done so far

- Text and model aligned on the lesson loop; all 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`). The owner confirmed the rung 1 rule.
- The loop suite has 28 cases; `loop-cases.test.mjs` checks that every table row has a case. The suite includes `assets/`.
- Four real-model runs (`.env.evaluation` holds the key and `NVIDIA_RPM=36`). Results and the defects found are in the last entry of `incubator/homeostat/evaluation.md`. Latest: 26/84 with the skill, 15/84 without; ten answers with the skill were not JSON.
- Field `authority` (none, agent, rules-owner) replaced `project_changes`: it asks which authority a change needs, as the approval table defines.

## Next steps

1. **Owner decides** how to separate model limits from skill defects: one comparison run with `NVIDIA_REASONING_EFFORT=low` (same suite, `--repeat 3`), or another model.
2. Classify the remaining failures by the acceptance rule. Open leads: `accept-refused-with-proposal` (0/3, the model accepts anyway), `strong-event-*` (notice and state), `recurred-signal-in-daily-work`, prose instead of JSON in `strong-to-recurring`.
3. Reconsider `accept-no-higher-rung` and `strong-to-accepted`: they pass without the skill, so they do not measure it. Make the owner's request less explicit so the guard decides.
4. Fix text defects in `assets/` (and the model when a transition changes, then rerun TLC). Record each run in `evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
