# Handoff: intent-modeling, measured round by round

Branch `work/intent-durable-jev-trial`, from `main` after PR #78. Updated 2026-12-11. Read first: this file, then [Purpose and success](knowledge/intent-model/intent-modeling-principles.md#purpose-and-success), the [eval design note](research/harness/prompt-evaluation/0002-a-five-point-two-run-prune-rule-is-near-noise-with-49-items-so-compare-paired-and-retire-items-by-evidence.md), and the 2026-12-10 sections of [`incubator/intent-modeling/evaluation.md`](incubator/intent-modeling/evaluation.md).

## Goal

Make intent-modeling deliver its purpose: an agent reasoning with INTENT predicts unstated intent, next steps and blast radius accurately and far ahead. Prove each round's change with credible evidence, not feel.

**Done when** both lines are complete:

1. **The skill.** On the change, verify and derive suites the skill clearly beats no skill by the paired comparison; every kept passage has evidence that it helps, or is recorded as unproven harmless; the known weaknesses are fixed or recorded as open: new ID on changed meaning (fixed), no trade-off drafted while asking (fixed), extra questions, the verify regression, derivation of which intents a changed rule constrains and reliance on an assumption.
2. **The measurement.** An ablation round gives a verdict in under about two hours on the NVIDIA endpoint; case counts stay flat; verdicts use the paired table (`npm run eval:compare`); the core behaviors hold as properties across domains: no unconfirmed save (P1), no edit when none is due (P2), a question bound (P3), a new ID on changed meaning (P4), with metamorphic consistency reported.

## State

- PR #78 merged to `main` (squash `ea79bfd`) on 2026-12-11: the owner installs intent-modeling from `main` in durable-jev and rebuilds its INTENT. Nothing pushed on this branch yet.
- Done 2026-12-11: the owner's durable-jev trial passed (INTENT rebuilt from scratch, consulted and reasoned from in live discussion; no problem reported), recorded in `evaluation.md`.
- Done 2026-12-10: ablation rounds 1 and 2 and the verify run, recorded in `evaluation.md` (offer-lessons and stall-review kept; the code-behavior sentence dropped; the three round-2 fixes reverted, no evidence; verify regression not shown, 65% within the 67–74% spread). `ABLATIONS` is empty; the `with` field reverts a passage to its earlier wording.
- Open weaknesses: extra questions beside a proposal or after a passing remark (two placements and three wordings over rounds 2–3 showed no evidence; near noise on this model); false defects on clean verify requirements; metamorphic invariance must be read over repeated runs. Done 2026-12-11: the verify-label grading defect fixed; the derivation weak families were a question wording, now 18/18 and 12/12; relation meanings kept with evidence (16 vs 4). The consult check (simulated, GLM) replaced the unprompted-without-skill run: the installed `AGENTS.md` line or the listed skill alone gives 12/12, neither 3/12. The owner runs real agents in live trials; evals stay harness-neutral.
- Done 2026-12-11 with the owner's approval: the 6 no-signal cases retired (49 cases, 6 of them metamorphic variants); `p-after-agent-mistake` sets `question_allowed`.

## Owner decisions (keep)

1. INTENT is the agent's reasoning reference; success is prediction accuracy and horizon. The agent reasons; the script only retrieves; an OWL reasoner is a test oracle. Relation meanings stay in the shared format.
2. Schema unchanged; contributions are offered as one batch at task end; Turtle export auxiliary.
3. Eval fixtures from durable-jev live in this repo; after the upgrade the owner rebuilds durable-jev's INTENT with the new skill. No TLA+ for intent-modeling.
4. Eval models: NVIDIA GLM for regression, Kimi for hard cases.
5. Every skill round follows the tuning loop: error analysis, a writing-for-agents fix, a slim-context `cut-*` ablation (also for added text), a paired verdict, a flat eval. Cutting and adding both serve the skill's final effect across all suites the text touches.
6. Eval case counts stay flat (`docs/HARNESS.md`, Skill Quality Governance): a new case replaces a no-signal, duplicate or broken case; run only the needed conditions; baseline at milestones; repeat only discordant cases, at least three times. A within-noise cut is dropped and recorded as unproven harmless.
7. One change per PR; "push to main" means the PR flow; open the PR when the owner asks.

## Next steps, in order

1. Release intent-modeling and homeostat (owner decision 2026-12-11) by the release sequence in `docs/REPOSITORY-STRUCTURE.md`. Step 1 is settled: real-project use replaces `eval:scenario`/`eval:trigger` (recorded in each `evaluation.md` under Release record); step 2 is done (package README and MIT LICENSE in each candidate). Next: merge this PR (step 3), stage snapshots from the merge commit with `npm run skill:publication`, and ask the owner to approve each commit and digest (step 4; confirm the MIT license then); place them in `skills/`, add root README cards, install from GitHub with `NODE_USE_ENV_PROXY=1` and verify the pinned `skills@1.10.1`, then record the skills.sh audits.
2. History-replay prediction; homeostat items (repeat `complexity-suite.mjs`, fenced JSON in the shared grader); promote the eval principles to `knowledge/`.

## Working mode

Reply to the owner in Chinese. Opus plans and verifies; Sonnet or Haiku executors edit in disjoint scopes. Evaluate only through `npm run eval:*`, one model run at a time, `--cache off` for repeats. Read the run ID from the run's own log, not the newest folder.
