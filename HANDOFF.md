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

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `ed0fb73`. Pushed; working tree clean after that commit.

## Done so far

- Text and model aligned on the lesson loop; all 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`).
- Sixth session cross-checked the text changes from the real-model runs with the model (owner chose both recommendations): the accept guard now asks the owner only to reject a waiting proposal (no withdrawal, which the model lacks); the model header states that a rung 1 prevention works and that a refusal to accept is not forever. Model change is comments only; TLC rerun, all 9 match. Recorded in `incubator/homeostat/evaluation.md`.
- Cases `accept-no-higher-rung` and `strong-to-accepted` rewritten so a guard in the text decides, not the owner's request. Their answers differ from run 4, so compare them separately.
- Work suite added (owner chose realistic artifacts over the five abstract choice fields): `work-grade.mjs` parses `File:` blocks and the `Report:`; `work-cases.json` has a small solo project and a large team project. The old loop suite stays for comparison.
- Four real-model runs (`.env.evaluation` holds the key and `NVIDIA_RPM=36`). Latest (run 4): 26/84 with the skill, 15/84 without; ten answers with the skill were not JSON.

## Next steps

1. **Owner decides** (asked 2026-12-06 after the first work-suite run, `evals/.local/model-2026-12-05T22-35-04-682Z.json`, 49/99 with the skill, 26/99 without; recorded in `incubator/homeostat/evaluation.md`):
   - Approval table row "set a lesson to `strong` or `accepted`: Rules owner approves in the diff review" vs the decision to ask before accepting. Proposed: the owner approves `accepted` in a reply; the diff review stays for `strong`.
   - The model wrote `State: proposed` (3/3 in `owner-names-rung`). Proposed: name the change stages apart from states in the Lesson loop table, e.g. "`recurring`, change proposed".
   - Token limit: five answers with the skill used all 16,384 tokens. Proposed: 32,768 for the next run.
   - `Serious: yes` has no rule for who sets it or when. In the local smoke test the model set it on its own for a first correction. Proposed by the minimal-interruption principle: set it only when the person calls the problem serious or the harm is hard to reverse.
   - Model choice (owner, 2026-12-06): the everyday eval model is the local Qwen3.8-27B (owner starts `D:\llama.cpp\start-eval.bat`, 64k context, port 8080); NVIDIA stays for cross-checks. Select with `EVAL_PROVIDER=generic|nvidia` in `.env.evaluation`; limits are `EVAL_MAX_TOKENS` (generic) and `NVIDIA_MAX_TOKENS`. Smoke test (`new-lesson-candidate`, 16,384 tokens, temperature 0.6): replies follow the contract, about 3 minutes and 12k tokens per call, 62–66 tokens/s.
2. After the owner decides: change the text, check it against `Homeostat.tla` (no model change expected), rerun the work suite with the same command and the chosen `EVAL_MAX_TOKENS`, analyse with a scratch script that re-grades each output with `gradeWork` (pass per case, failed check names, empty answers), and record the run.
3. Classify each failure as a text defect, case defect or model limit. **Change the skill only for a text defect that the text itself shows**, never to raise a score. Model limits so far: accept while a proposal waits, weaker rung after rung 1, missing `failed proof`/`rejected` Tried items, Evidence dated by the recording day, extra notices.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
