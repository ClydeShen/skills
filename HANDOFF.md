# Handoff: intent-modeling, measured round by round

Branch `work/homeostat-routers`. Updated 2026-12-10. Read first: this file, then [Purpose and success](knowledge/intent-model/intent-modeling-principles.md#purpose-and-success), the [eval design note](research/harness/prompt-evaluation/0002-a-five-point-two-run-prune-rule-is-near-noise-with-49-items-so-compare-paired-and-retire-items-by-evidence.md), and the 2026-12-10 sections of [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md).

## Goal

Make intent-modeling deliver its purpose: an agent reasoning with INTENT predicts unstated intent, next steps and blast radius accurately and far ahead. Prove each round's change with credible evidence, not feel.

**Done when** both lines are complete:

1. **The skill.** On the change, verify and derive suites the skill clearly beats no skill by the paired comparison; every kept passage has evidence that it helps, or is recorded as unproven harmless; the known weaknesses are fixed or recorded as open: new ID on changed meaning (fixed), no trade-off drafted while asking (fixed), extra questions, the verify regression, derivation of which intents a changed rule constrains and reliance on an assumption.
2. **The measurement.** An ablation round gives a verdict in under about two hours on the NVIDIA endpoint; case counts stay flat; verdicts use the paired table (`npm run eval:compare`); the core behaviors hold as properties across domains: no unconfirmed save (P1), no edit when none is due (P2), a question bound (P3), a new ID on changed meaning (P4), with metamorphic consistency reported.

## State

- Nothing pushed; no PR. The commit that holds this handoff names its parent in `git log`.
- Uncommitted at writing: `update.md` fixes (new ID rule at the draft step; nothing drafted that depends on a pending answer; a correction continues to drafting), change cases (2 dropped, 4 fixed, 2 replaced for I10 and B2, 6 metamorphic variants added: 55 now, 6 to retire), `cut-*` ablations in change and verify suites, `skill-no-vocab` in verify, runner `--case a,b` and `--prompt`, `evals/compare.mjs`, retired behavior and multiturn suites, `suite.mjs`/`cases.json` repointed to the change suite, research note 0002, the eval rule in `docs/HARNESS.md`.
- Running at writing: ablation round 1, run `model-2026-12-10T09-06-19-819Z-e59aad` (candidate and three cuts, 49 cases, once). Resume with `--resume <run id>` if it stopped.

## Owner decisions (keep)

1. INTENT is the agent's reasoning reference; success is prediction accuracy and horizon. The agent reasons; the script only retrieves; an OWL reasoner is a test oracle. Relation meanings stay in the shared format.
2. Schema unchanged; contributions are offered as one batch at task end; Turtle export auxiliary.
3. Eval fixtures from durable-jev live in this repo; after the upgrade the owner rebuilds durable-jev's INTENT with the new skill. No TLA+ for intent-modeling.
4. Eval models: NVIDIA GLM for regression, Kimi for hard cases.
5. Every skill round follows the tuning loop: error analysis, a writing-for-agents fix, a slim-context `cut-*` ablation (also for added text), a paired verdict, a flat eval. Cutting and adding both serve the skill's final effect across all suites the text touches.
6. Eval case counts stay flat (`docs/HARNESS.md`, Skill Quality Governance): a new case replaces a no-signal, duplicate or broken case; run only the needed conditions; baseline at milestones; repeat only discordant cases, at least three times. A within-noise cut is dropped and recorded as unproven harmless.
7. One change per PR; "push to main" means the PR flow; open the PR when the owner asks.

## Next steps, in order

1. When round 1 finishes: `npm run eval:compare -- --a candidate --b <cut> <run dir>` for each cut; repeat the discordant cases three times with `--case` and `--prompt`; apply the verdicts and record them in `evaluation.md`.
2. Retire 6 change cases (no signal in round 1 or a duplicate property; never a stable skill-value case); show the list to the owner first.
3. Apply the two questioning fixes (a proposal carries other open decisions as recommendations; reported evidence is a finding, not a request to adopt), each with its own `cut-*` condition; run, compare, keep or drop.
4. Verify regression: run the verify suite with `candidate`, `skill-no-vocab` and the cuts; change only what the paired table shows.
5. Derivation weaknesses: read the failing answers for the two weak families, fix the misleading wording, re-run `derive-suite.mjs` (analyze per request: 18 units).
6. Run the three unprompted scenarios once without the skill.
7. Setup path for the durable-jev rebuild (round-trip reconstruct; `origin`/`derivedFrom` and quality thresholds explained). **The owner decides when to run the trial.**
8. History-replay prediction; homeostat items (repeat `complexity-suite.mjs`, fenced JSON in the shared grader); promote the eval principles to `knowledge/` after this loop proves them.
9. Open the PR when the owner asks; delete this handoff when no work remains.

## Working mode

Reply to the owner in Chinese. Opus plans and verifies; Sonnet or Haiku executors edit in disjoint scopes. Evaluate only through `npm run eval:*`, one model run at a time, `--cache off` for repeats. Read the run ID from the run's own log, not the newest folder.
