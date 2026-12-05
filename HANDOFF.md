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

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `c87c6d5`. Pushed; working tree clean after that commit.

## Done so far

- Text and model aligned on the lesson loop; all 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`).
- Sixth session cross-checked the text changes from the real-model runs with the model (owner chose both recommendations): the accept guard now asks the owner only to reject a waiting proposal (no withdrawal, which the model lacks); the model header states that a rung 1 prevention works and that a refusal to accept is not forever. Model change is comments only; TLC rerun, all 9 match. Recorded in `incubator/homeostat/evaluation.md`.
- Cases `accept-no-higher-rung` and `strong-to-accepted` rewritten so a guard in the text decides, not the owner's request. Their answers differ from run 4, so compare them separately.
- Work suite added (owner chose realistic artifacts over the five abstract choice fields): `work-grade.mjs` parses `File:` blocks and the `Report:`; `work-cases.json` has a small solo project and a large team project. The old loop suite stays for comparison.
- Four real-model runs (`.env.evaluation` holds the key and `NVIDIA_RPM=36`). Latest (run 4): 26/84 with the skill, 15/84 without; ten answers with the skill were not JSON.

## Next steps

1. **Owner decides two text ambiguities** (found while writing the work suite; do not change text or model before the owner agrees):
   - Accept prepared in the working tree: the accept row says "prepare this change, and the rules owner approves it or keeps the lesson `recurring`", but "The lesson's `State` stays `recurring` until the change takes effect". Does the prepared change already write `State: accepted` in `lessons.md`? Cases `weaker-rung-not-proposed` and `accept-no-higher-rung` in `work-cases.json` expect `accepted`; fix them to the owner's answer.
   - Notice after a loop-check `threshold-reached` signal: `harness-readme.md` Notices says the task that made the transition says it; `capture.md` "Tell people" says only the task that recorded the event. No case covers it yet; add one after the decision.
2. **Waits for owner approval:** real-model run of the new work suite (`incubator/homeostat/evals/work-suite.mjs`, 32 cases, small and large projects, graded from the changed lesson and registry sections and the report): `NVIDIA_REASONING_EFFORT=low EVAL_MAX_TOKENS=16384 npm run eval:model -- --suite incubator/homeostat/evals/work-suite.mjs --repeat 3` (192 calls). First check that replies follow the contract. Report pass rate per case and per check name, with and without the skill.
3. Classify each failure as a text defect, case defect or model limit. **Change the skill only for a text defect that the text itself shows**, never to raise a score. Tell the owner about any new misalignment with the model before changing text; never change model content without the owner.
4. Record each run in `incubator/homeostat/evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
