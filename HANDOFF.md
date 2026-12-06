# Handoff: homeostat work-suite eval on the local model (2026-12-06)

## Read first

- `incubator/homeostat/candidate/homeostat/assets/harness-readme.md`, sections "Approval" and "Lesson loop", and `assets/capture.md`: the only source for expected answers.
- `incubator/homeostat/evals/work-suite.mjs`, `work-grade.mjs` and `work-cases.json`: 33 realistic cases (small solo project, large team project), graded from the changed lesson and registry sections and the report.
- The last three entries under "Findings" in `incubator/homeostat/evaluation.md`.

## Owner decisions

- Three layers: the TLA+ model (`incubator/homeostat/evals/model/`) proves the loop; the eval checks that a model given the skill text makes the loop's decisions; real-project trials come only after the eval is stable.
- Expected answers come only from the text, which must equal the model. A case with two correct answers means a text defect: fix the text, never widen the expected values.
- Before changing skill text or the model, tell the owner about the text question or misalignment and agree first.
- Principle for text choices: record accurately, save tokens, interrupt people as little as possible.
- Acceptance: with and without the skill, `--repeat 3`, pass rate per case; high with the skill, clearly lower without. Classify each failure as a text defect, case defect or model limit; change the skill only for a text defect that the text itself shows, never to raise a score.
- Everyday eval model: local Qwen3.8-27B, started by the owner with `D:\llama.cpp\start-eval.bat` (64k context, port 8080). NVIDIA stays for cross-checks. `.env.evaluation` selects with `EVAL_PROVIDER=generic|nvidia`; limits are `EVAL_MAX_TOKENS` (generic, set to 32768, `EVAL_TEMPERATURE=0.6`) and `NVIDIA_MAX_TOKENS`. Model calls only through `npm run eval:*`.
- The owner wants plain-language reports in Chinese, and a cancelable timer (CronCreate) to check long runs.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `056414d`. Pushed; working tree clean after that commit.

## Findings

- NVIDIA run of the work suite (`evals/.local/model-2026-12-05T22-35-04-682Z.json`, reasoning low, 16,384 tokens): 49/99 with the skill, 26/99 without. It predates three text changes (accept in a reply, change stages named apart from states, a rule for `Serious: yes`) and two case fixes, so compare per case with care.
- Local smoke test (`new-lesson-candidate`): replies follow the contract; about 3 minutes and 12k tokens per call at 62–66 tokens/s.
- Model limits seen so far: accepting while a proposal waits (0/3 in every run), a weaker rung after rung 1, missing `failed proof` and `rejected` Tried items, Evidence dated by the recording day, extra notices.

## Next steps

1. Ask the owner to start `start-eval.bat`; confirm with `curl -s http://127.0.0.1:8080/health`. Then run in the background: `npm run eval:model -- --suite incubator/homeostat/evals/work-suite.mjs --repeat 3` (198 calls, about 5–10 hours). Set a cancelable CronCreate timer to report progress.
2. Analyse with a scratch script (not in the repository) that re-grades each output with `gradeWork`: pass per case with and without the skill, failed check names, empty answers. Compare with the NVIDIA run.
3. Classify each failure. Report text questions to the owner with a recommendation before changing anything.
4. Record the run in `incubator/homeostat/evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute tasks with separate write scopes; one integrator runs `npm run check`. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
