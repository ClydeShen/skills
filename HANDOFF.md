# Handoff: intent-modeling positioning rebalance & eval:trigger results (2026-12-08)

## Read first

- `incubator/intent-modeling/evaluation.md` (2026-12-08 `eval:trigger` results, 11-case hosted decision suite, and rebalance notes).
- `incubator/intent-modeling/candidate/intent-modeling/SKILL.md` (rebalanced standalone draft skill with on-demand `references/grill.md`).
- `knowledge/intent-model/intent-modeling-principles.md` (distilled standalone upstream calibration philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`).
- `incubator/homeostat/README.md` (`public`-stage anchor; opt-in candidate ready for Linux CI check and future release decision).

## Owner decisions

- **Core positioning for `intent-modeling` (2026-12-08):** `intent-modeling` is a **standalone upstream lever to calibrate plans and requirements** (if the plan or requirement is wrong, downstream code and tests go in the wrong direction). Its **primary focus** is accurate intent judgment against `INTENT.json`, smooth user-facing presentation of ontology-inferred intent and conflicts (plain-language verdicts with lightweight inline IDs/provenance, not raw schema dumps), and feedback-loop maintenance (4-way triage, non-reusable retired IDs, rebuild/stop stop-loss). Clarifying vague thoughts / grilling is a minor on-demand helper (`references/grill.md`), never the centerpiece. `meta-thinking` is out of scope for this pass.
- **Keep research & distill principles (2026-12-08):** Keep research notes `0010`–`0013` in `research/harness/agent-driven-delivery/` and distill their transferable core into `knowledge/intent-model/intent-modeling-principles.md`.
- **Strict lean-skill / avoid over-engineering and over-design:** A skill is only an auxiliary tool. Reject over-engineered schemas, multi-stage ceremonies, and heavy ontology machinery (no OWL reasoner, graph DB, or enterprise ontology platform). Keep `intent-modeling` within a single skill's weight and responsibility; every added field, rule, or check must stay lightweight and earn its context tokens against a concrete failure mode.
- **Minimal `intent-modeling` upgrade approved (2026-12-08):** Upgrade `intent-format.md` with v2 metadata (`id`, `title`, `maturity`, `glossary`) plus only `boundaries` and `retired` optional fields; add lightweight prompt guardrails (`verified` provenance, `allows`/`rejects` contrast before endorsing agent-worded entries, 4-way mismatch triage before editing `INTENT.json`, and standalone 2-round stall stop); defer `intent-check.mjs`; decouple `homeostat` follow-up.
- **`homeostat` `public` stage (2026-12-08):** Promoted `homeostat` to `public` (opt-in candidate retaining `metadata.internal: true`, Gate 3 33/33, host TLA+ 9/9, Layer 3 trigger 13/16, isolated trials passed). Linux CI `skill-security` and `agnix` still need review on the PR before any `release` snapshot, plus optional hardening of `assets/loop-check.mjs` for non-standard headings under `## Active`.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`); invoke local `Qwen3.8-27B` (`npm run eval:model`) only on specific cases failing frequently on cloud models (`--case <id> --repeat 3`). Model calls only through `npm run eval:*`.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `155c140`. Working tree clean after that commit.

## Findings

- **Real-agent `eval:trigger` (`npm run eval:trigger -- --skill intent-modeling`, `evals/.local/model-2026-12-07T22-23-12-401Z.json`):** `12/16` raw passed across 2 agents × 8 cases.
  - `claude-current`: `8/8` (100%; all 5 trigger cases triggered, all 3 skip near-misses skipped; mean cost `$0.0571`, mean time `12.1s`).
  - `codex-current`: `4/8` raw by file-read heuristic (all 3 skip cases + `update-intent-file` passed; mean time `18.8s`). Spot-checking the 4 misses (`say-it-back`, `solution-without-outcome`, `grill-plan`, `sharpen-terms`) showed Codex produced `intent-modeling`'s exact `Problem — stated / Outcome — unknown` structure on 3 of them without a separate `SKILL.md` file-read tool call, while `grill-plan` used a `❓ Q1` style likely from global `CODEX_HOME` skills.
- **`SKILL.md` rebalance & post-rebalance verification (2026-12-08):** Extracted `Grill` to on-demand `references/grill.md`, replaced the `meta-thinking` handoff with a standalone 2-round stall stop, framed the skill as an upstream plan-calibration lever, and added smooth user-facing presentation of ontology-inferred intent. `SKILL.md` dropped from `1821` to `1542` tokens (`5861` with references), `npm run skill:reference` passed, and post-rebalance `claude-current` trigger regression (`evals/.local/model-2026-12-07T22-32-32-888Z.json`) passed `8/8` (100%, mean `$0.0557`, `12.5s`).
- **Upgraded `intent-modeling` candidate verified structurally (prior to rebalance):** `SKILL.md` was 1821 tokens (5426 with references); `npm run skill:check -- intent-modeling` passed (`agnix` unavailable on Windows host); `package.test.mjs` passed `3/3` (v2 metadata, optional `boundaries` and `retired` tombstones, and `homeostat` `intent-format.md` kept in sync); synthetic replay passed `22/22`.
- **11-case choice-suite cloud eval (`evals/.local/model-*.json`, `--repeat 1 --auto-retry-errors 2`, `NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`):**
  - `z-ai/glm-5.3-flash`: `baseline` `10/11` (91%, missed `unclear-solution`), `candidate-with-references` `9/11` (82%, 0 errors). Both candidate misses were non-behavior/spec-ambiguity misses on manual inspection (`boundary-conflict` wrapped valid `judge`/`unchanged` JSON in a Markdown fence; `missing-intent-check` followed `intent-check.md` and chose `restate` over `clarify`); all 3 new guardrail cases (`unmodeled-obstacle`, `endorsed-needs-boundary`, `boundary-conflict`) were semantically right.
  - `moonshotai/kimi-k3.1-pro`: `baseline` `9/11` (82%, missed `unclear-solution` and `endorsed-needs-boundary`), `candidate-with-references` `9/11` (82%, 1 failed, 1 transient provider error on `missing-intent-check`). Passed `3/3` new guardrail cases and `unclear-solution`; `completed-ticket` gave the right semantic answer ("No, leave INTENT unchanged") while choosing `do-task` over `judge`.

## Next steps

1. Run a standalone multi-turn trial of `intent-modeling` verifying smooth ontology-inferred plan calibration and feedback-loop maintenance (and optionally re-run the 11-case choice suite / `claude` trigger regression after the rebalance if desired).
2. Owner decides whether to promote `intent-modeling` from `draft` to `internal`.
3. `homeostat` follow-up (decoupled, when ready): review PR Linux CI (`skill-security`/`agnix`), decide on `loop-check.mjs` heading hardening, and start `docs/REPOSITORY-STRUCTURE.md#release-sequence`.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
