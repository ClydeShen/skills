# Handoff: intent-modeling, measured round by round

Branch `work/homeostat-routers`. Updated 2026-12-11. Read first: this file, then [Purpose and success](knowledge/intent-model/intent-modeling-principles.md#purpose-and-success), the [eval design note](research/harness/prompt-evaluation/0002-a-five-point-two-run-prune-rule-is-near-noise-with-49-items-so-compare-paired-and-retire-items-by-evidence.md), and the 2026-12-10 sections of [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md).

## Goal

Make intent-modeling deliver its purpose: an agent reasoning with INTENT predicts unstated intent, next steps and blast radius accurately and far ahead. Prove each round's change with credible evidence, not feel.

**Done when** both lines are complete:

1. **The skill.** On the change, verify and derive suites the skill clearly beats no skill by the paired comparison; every kept passage has evidence that it helps, or is recorded as unproven harmless; the known weaknesses are fixed or recorded as open: new ID on changed meaning (fixed), no trade-off drafted while asking (fixed), extra questions, the verify regression, derivation of which intents a changed rule constrains and reliance on an assumption.
2. **The measurement.** An ablation round gives a verdict in under about two hours on the NVIDIA endpoint; case counts stay flat; verdicts use the paired table (`npm run eval:compare`); the core behaviors hold as properties across domains: no unconfirmed save (P1), no edit when none is due (P2), a question bound (P3), a new ID on changed meaning (P4), with metamorphic consistency reported.

## State

- Nothing pushed; no PR. The commit that holds this handoff names its parent in `git log`; nothing is uncommitted after it.
- Done 2026-12-10: ablation rounds 1 and 2 and the verify run, recorded in `evaluation.md` (offer-lessons and stall-review kept; the code-behavior sentence dropped; the three round-2 fixes reverted, no evidence; verify regression not shown, 65% within the 67–74% spread). `ABLATIONS` is empty; the `with` field reverts a passage to its earlier wording.
- Open weaknesses: an extra question beside a proposal (`g-pivot-on-saved-model`), an invented assumption from reported evidence (`f-obstacle-rural-uploads`), a resolved obstacle without `resolvedBy`; metamorphic invariance 1/3 (paraphrase changes the outcome); false defects on clean verify requirements. Wording fixes did not move them: check the grading of these cases before the next text fix.
- Waiting on the owner: retire `g-direction-only-quality`, `g-teammate-states-goal`, `l-wiki-says-x-code-does-y-user-confirms-x`, `p-two-stalled-rounds`, `f-bug-export-multihop`, `f-relax-user-confirms` (pass in every condition including baseline; round 2 already ran without them via `--case`); and let `p-after-agent-mistake` tolerate one question about recovery (fails in every condition by asking whether backups exist).

## Owner decisions (keep)

1. INTENT is the agent's reasoning reference; success is prediction accuracy and horizon. The agent reasons; the script only retrieves; an OWL reasoner is a test oracle. Relation meanings stay in the shared format.
2. Schema unchanged; contributions are offered as one batch at task end; Turtle export auxiliary.
3. Eval fixtures from durable-jev live in this repo; after the upgrade the owner rebuilds durable-jev's INTENT with the new skill. No TLA+ for intent-modeling.
4. Eval models: NVIDIA GLM for regression, Kimi for hard cases.
5. Every skill round follows the tuning loop: error analysis, a writing-for-agents fix, a slim-context `cut-*` ablation (also for added text), a paired verdict, a flat eval. Cutting and adding both serve the skill's final effect across all suites the text touches.
6. Eval case counts stay flat (`docs/HARNESS.md`, Skill Quality Governance): a new case replaces a no-signal, duplicate or broken case; run only the needed conditions; baseline at milestones; repeat only discordant cases, at least three times. A within-noise cut is dropped and recorded as unproven harmless.
7. One change per PR; "push to main" means the PR flow; open the PR when the owner asks.

## Next steps, in order

1. After the owner answers: retire the 6 cases and fix `p-after-agent-mistake`; update the case counts in `evaluation.md` and the change-suite test.
2. Error analysis of the open weaknesses: decide per case whether the grading or the skill is wrong; fix a case defect in the case, a skill defect by the tuning loop.
3. Derivation weaknesses: read the failing answers for the two weak families, fix the misleading wording, re-run `derive-suite.mjs` with `skill-no-vocab` (analyze per request: 18 units); this also settles the relation meanings.
4. Run the three unprompted scenarios once without the skill.
5. Setup path for the durable-jev rebuild (round-trip reconstruct; `origin`/`derivedFrom` and quality thresholds explained). **The owner decides when to run the trial.**
6. History-replay prediction; homeostat items (repeat `complexity-suite.mjs`, fenced JSON in the shared grader); promote the eval principles to `knowledge/` after this loop proves them.
7. Open the PR when the owner asks; delete this handoff when no work remains.

## Working mode

Reply to the owner in Chinese. Opus plans and verifies; Sonnet or Haiku executors edit in disjoint scopes. Evaluate only through `npm run eval:*`, one model run at a time, `--cache off` for repeats. Read the run ID from the run's own log, not the newest folder.
