# Handoff: homeostat lesson loop eval (2026-12-06, sixth session)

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

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `8a54413`. Pushed; working tree clean after that commit.

## Done so far

- Text and model aligned on the lesson loop; all 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`).
- Sixth session cross-checked the text changes from the real-model runs with the model (owner chose both recommendations): the accept guard now asks the owner only to reject a waiting proposal (no withdrawal, which the model lacks); the model header states that a rung 1 prevention works and that a refusal to accept is not forever. Model change is comments only; TLC rerun, all 9 match. Recorded in `incubator/homeostat/evaluation.md`.
- Cases `accept-no-higher-rung` and `strong-to-accepted` rewritten so a guard in the text decides, not the owner's request. Their answers differ from run 4, so compare them separately.
- Four real-model runs (`.env.evaluation` holds the key and `NVIDIA_RPM=36`). Latest (run 4): 26/84 with the skill, 15/84 without; ten answers with the skill were not JSON.

## Next steps

1. **Waits for the owner's approval of a rerun.** The first reasoning run (`evals/.local/model-2026-12-05T11-51-24-902Z.json`) was invalid: reasoning was in the graded output (now fixed with `showThinking: false`) and the local `EVAL_MAX_TOKENS=4096` truncated 57 answers. Rerun with `NVIDIA_REASONING_EFFORT=low EVAL_MAX_TOKENS=16384 npm run eval:model -- --suite incubator/homeostat/evals/loop-suite.mjs --repeat 3` (168 calls under `NVIDIA_RPM=36`). Check first that answers are JSON. Compare per case and per field with run 4 (`evals/.local/model-2026-12-05T09-13-29-716Z.json`), the two rewritten cases apart; a scratch script for this is not in the repository: rewrite it if needed (parse the JSON, skip fields a case does not expect).
2. Classify each remaining failure as a text defect, case defect or model limit. **Change the skill only for a text defect that the text itself shows**, never to raise a score: a model limit stays. Before changing the text, tell the owner about any new misalignment with the model and agree first; do not change model content without the owner. Open leads: `accept-refused-with-proposal` (0/3), the `strong-event-*` notices and states, prose instead of JSON in `strong-to-recurring`.
3. Record each run in `incubator/homeostat/evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
