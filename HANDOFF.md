# Handoff: intent-modeling as the agent's reasoning reference

Branch `work/homeostat-routers`. Written 2026-12-10. Read first: this file, then [Purpose and success in the intent modeling principles](knowledge/intent-model/intent-modeling-principles.md#purpose-and-success), then the 2026-12-10 sections of [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md) (derivation suite, unprompted use, regression checks).

## State

- On `main`: #76 and #77. On this branch only, not yet in a PR: homeostat interpretable context, weight and complexity checks; the intent-modeling Turtle export; the prediction redesign of intent-modeling (use path, directional `query` paths, relation meanings in the shared format, derivation suite, unprompted scenarios); both evaluation records and this handoff.
- The commit that holds this handoff has parent `91a3771`; nothing is uncommitted after it. Nothing is pushed.

## Owner decisions (keep)

1. INTENT is the reference an agent reasons with to predict unstated intent, next steps and the blast radius of changes. Success is prediction accuracy and horizon. Loop: setup, consume, contribute, maintain.
2. The agent is the reasoner; no runtime engine. The script only retrieves (`query` now returns `paths` up, sideways and down). An OWL reasoner is a test oracle only.
3. Relation meanings in words are part of the skill, in the shared format's **Relation meanings** section (approved 2026-12-10 after the derivation suite: 63% no skill, 80% skill, 92% skill with meanings). Keep the `skill-no-vocab` ablation and delete any line that stops moving the score.
4. Schema unchanged; no drafts file; contributions are offered as one batch at task end. Turtle export auxiliary; JSON-LD deferred.
5. Eval fixtures may derive from durable-jev's INTENT but live in this repo (`evals/derive-fixture.json`). After the upgrade the owner will delete durable-jev's INTENT and build a fresh one with the new skill to test it.
6. No TLA+ for intent-modeling: its lifecycle is linear and `check` covers the invariants. Revisit only with cross-session state or concurrent editors.
7. No pre-change baseline was needed: the owner's trial had already failed the old skill.
8. Eval models stay as they are: NVIDIA GLM for regression, Kimi for hard cases. `meta/muse-ember-1.1` (free on OpenRouter until 2026-12-15, 50 requests a day) scored 11/11 on homeostat hard cases but is not adopted; `EVAL_REASONING_EFFORT` now exists for generic endpoints.
9. Complexity, homeostat ICM and PR decisions from earlier stand. One change per PR; "push to main" means the PR flow.

## Findings

- Unprompted scenarios (Claude Code, AGENTS.md names INTENT, task never mentions it): 8, 8, 9; replies cited the right entries. Skill loading is inferred from reply format; no run without the skill exists.
- Verify suite dropped from about 16/23 to 12 and 14/23 (false conflicts up). Cause unknown: `use.md`, the relation meanings or noise. Run model repeats with `--cache off`; the cache silently returns old answers.
- Derivation still weak on which intents a changed rule constrains (12/18) and reliance on an assumption (9/12).
- Earlier round-trip reconstruct failed on `origin`/`derivedFrom` and quality-threshold schema errors; the owner's fresh build in durable-jev exercises exactly that setup path.

## Next steps, in order

1. Fix the two change-suite skill weaknesses (actor correction reworded in place instead of new ID plus retirement; an unaccepted trade-off drafted) and re-run `change-suite.mjs` with `--cache off`. Cover more catalogue IDs in `evals/intent-expressions.md` by replacing cases that do not discriminate.
2. Find the verify regression: add a `skill-no-vocab` ablation to `verify-suite.mjs` (as in `derive-suite.mjs`) and run both conditions with `--cache off`; then change only what causes it.
3. Read the failing derivation answers for the two weak families and fix the wording that misleads, re-run `derive-suite.mjs`.
4. Run the three unprompted scenarios once without the skill to show what the skill adds.
5. Check the setup path for the owner's fresh durable-jev build: a round-trip reconstruct run, and whether the format explains `origin`/`derivedFrom` and quality thresholds clearly. Then the owner runs the trial; the owner decides when.
6. Abductive prediction: history replay with a model rebuilt from pre-replay sources, against no-model and documents-only baselines.
7. Homeostat items still open: repeat `complexity-suite.mjs`; owner decides on fenced JSON in the shared grader and on the pre-existing text issues; measure the `SKILL.md` "open another file" line.
8. Open the PR when the owner asks; delete this handoff when no work remains.

## Working mode

Discuss before large design changes, and design from all known constraints (check research and memory first). Evaluate only through `npm run eval:*`, one suite at a time, repeats with `--cache off`. Opus plans and verifies; Sonnet or Haiku executors edit in separate scopes. Reply to the owner in Chinese.
