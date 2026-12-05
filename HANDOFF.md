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

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `7797856`. Pushed; working tree clean after that commit.

## Done so far

- Text and model aligned on the lesson loop; all 9 TLC runs match `runs.json` (Java at `C:\Program Files\Java\jdk-27.0.1.1`; set `JAVA_HOME`). The owner confirmed the rung 1 rule.
- The loop suite has 28 cases; `loop-cases.test.mjs` checks that every table row has a case. The suite includes `assets/`.
- Four real-model runs (`.env.evaluation` holds the key and `NVIDIA_RPM=36`). Results and the defects found are in the last entry of `incubator/homeostat/evaluation.md`. Latest: 26/84 with the skill, 15/84 without; ten answers with the skill were not JSON.
- Field `authority` (none, agent, rules-owner) replaced `project_changes`: it asks which authority a change needs, as the approval table defines.

## Next steps

1. **Cross-check text against the TLA+ model before any new run.** The owner asked for this to keep the skill from drifting toward test scores. The last TLC run checked the model with the four defect fixes. These text changes came after it and were never compared with the model. For each one, decide aligned, new misalignment, or outside the model, with the `Homeostat.tla` action it maps to:
   - `strong` to `recurring` row: after a rung 1 prevention recurs, trace the cause again before any proposal or accept, and the rung rule ignores that rung 1 item. Model: `RecurAfterPrevention` sets `triedTop` to the prevention's rung, and `Approve` forces `works` at the strongest rung (`MaxRung`; the model's rung numbers run opposite to the text). Is the case unreachable in the model, and is that assumption still right?
   - Accept row: if the rules owner asks to accept while a proposal waits, ask them to reject or withdraw it first. Model: `Accept` only from `candidate` or `recurring`; `Reject` only from `proved`, and it sets `triedTop`. Lead: the model has no withdrawal of a `proposed` change, and the text does not say whether a withdrawal adds a `rejected` item to `Tried`.
   - Notices: the maintenance steps send no notice. Model: `RecurAfterPrevention`, `Reject` and `Accept` leave `pendingNotice` unchanged. Expected aligned; confirm.
   - "Takes effect": a change whose authority is Agent takes effect when the agent makes it. Model: `Capture` changes state at once. Expected aligned; confirm.
   - Earlier in the same session: the approval table lets the agent write `Tried` and set `recurring` by the lesson loop; rung 6 Accept is the accept transition; the accept row says to prepare the change when no higher rung is left. Confirm each against `Propose`, `Accept` and `triedTop`.
     For each misalignment: fix the text or the model by the rule "the table must equal the model", update `runs.json` when a property changes, and rerun TLC (`JAVA_HOME="/c/Program Files/Java/jdk-27.0.1.1" node incubator/homeostat/evals/model/check.mjs`, over 10 minutes, in the background). All runs must match `runs.json`. Report the result to the owner before step 2.
2. **Approved by the owner:** one comparison run with reasoning on. Set `NVIDIA_REASONING_EFFORT=low` for this run only, then run `npm run eval:model -- --suite incubator/homeostat/evals/loop-suite.mjs --repeat 3` (168 calls under `NVIDIA_RPM=36`). Compare per case and per field with run 4 (`evals/.local/model-2026-12-05T09-13-29-716Z.json`). A scratch analysis script is not in the repository; write one that prints the pass rate per case and per field for each condition.
3. Classify each remaining failure as a text defect, case defect or model limit. **Change the skill only for a text defect that the text itself shows**, never to raise a score: a model limit stays. Open leads: `accept-refused-with-proposal` (0/3), the `strong-event-*` notices and states, prose instead of JSON in `strong-to-recurring`.
4. Rewrite `accept-no-higher-rung` and `strong-to-accepted`: they pass without the skill because the owner's request gives the answer. Let the guard in the text decide.
5. Record each run in `incubator/homeostat/evaluation.md`.

## Working mode

Opus orchestrates and verifies. Sonnet or Haiku subagents execute small tasks with separate write scopes; one integrator runs the final check. Reply in Chinese; repository content in English. Decide what best practice settles; ask only real owner decisions. Commit and push are allowed.
