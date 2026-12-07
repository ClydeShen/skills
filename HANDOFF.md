# Handoff: intent-modeling Phase 2 (Tracks B/C/D) & off-topic guardrail (2026-12-08)

## Read first

- `incubator/intent-modeling/evaluation.md` (2026-12-08 Phase 2 Tracks B/C/D results, Track A round-trip & closed-loop results, `eval:trigger` results, 11-case hosted decision suite, and rebalance notes).
- `incubator/intent-modeling/evals/behavior-suite.mjs`, `behavior-cases.json`, and `behavior-suite.test.mjs` (Phase 2 Tracks B/C/D 8-scenario behavior & feedback-loop suite).
- `research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md` (4-layer correctness split, `Ajv2020` + pure-JS graph/provenance verifier tool choice, 3-layer per-scenario eval architecture).
- `incubator/intent-modeling/evals/roundtrip-suite.mjs` and `incubator/intent-modeling/evals/model-verifier.mjs` (Track A two-stage round-trip & closed-loop suite and 3-layer verifier).
- `incubator/intent-modeling/candidate/intent-modeling/SKILL.md` (rebalanced standalone draft skill with on-demand `references/grill.md` and updated `intent-format.md`, `update.md`, `judge.md`, `intent-check.md`).
- `knowledge/intent-model/intent-modeling-principles.md` (distilled standalone upstream calibration philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`).
- `incubator/homeostat/README.md` (`public`-stage anchor; opt-in candidate ready for Linux CI check and future release decision; `intent-format.md` kept in sync byte-for-byte).

## Owner decisions

- **Core positioning for `intent-modeling` (2026-12-08):** `intent-modeling` is a **standalone upstream lever to calibrate plans and requirements** (if the plan or requirement is wrong, downstream code and tests go in the wrong direction). Its **primary focus** is accurate intent judgment against `INTENT.json`, smooth user-facing presentation of ontology-inferred intent and conflicts (plain-language verdicts with lightweight inline IDs/provenance, not raw schema dumps), and feedback-loop maintenance (4-way triage, non-reusable retired IDs, rebuild/stop stop-loss). Clarifying vague thoughts / grilling is a minor on-demand helper (`references/grill.md`), never the centerpiece. `meta-thinking` is out of scope for this pass.
- **Keep research & distill principles (2026-12-08):** Keep research notes `0010`–`0013` in `research/harness/agent-driven-delivery/` and distill their transferable core into `knowledge/intent-model/intent-modeling-principles.md`.
- **Strict lean-skill / avoid over-engineering and over-design:** A skill is only an auxiliary tool. Reject over-engineered schemas, multi-stage ceremonies, and heavy ontology machinery (no OWL reasoner, graph DB, or enterprise ontology platform). Keep `intent-modeling` within a single skill's weight and responsibility; every added field, rule, or check must stay lightweight and earn its context tokens against a concrete failure mode.
- **Minimal `intent-modeling` upgrade approved (2026-12-08):** Upgrade `intent-format.md` with v2 metadata (`id`, `title`, `maturity`, `glossary`) plus only `boundaries` and `retired` optional fields; add lightweight prompt guardrails (`verified` provenance, `allows`/`rejects` contrast before endorsing agent-worded entries, 4-way mismatch triage before editing `INTENT.json`, and standalone 2-round stall stop); defer `intent-check.mjs`; decouple `homeostat` follow-up.
- **`homeostat` `public` stage (2026-12-08):** Promoted `homeostat` to `public` (opt-in candidate retaining `metadata.internal: true`, Gate 3 33/33, host TLA+ 9/9, Layer 3 trigger 13/16, isolated trials passed). Linux CI `skill-security` and `agnix` still need review on the PR before any `release` snapshot, plus optional hardening of `assets/loop-check.mjs` for non-standard headings under `## Active`.
- **4-track eval plan approved (2026-12-08):** Phase 1 Track A round-trip + closed-loop prediction + 3-layer per-scenario verifier landed (`roundtrip-suite.mjs`, `roundtrip-cases.json`, `model-verifier.mjs`, `roundtrip-suite.test.mjs`); Phase 2 Tracks B/C/D behavioral/non-technical/technical scenarios next.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`); invoke local `Qwen3.8-27B` (`npm run eval:model`) only on specific cases failing frequently on cloud models (`--case <id> --repeat 3`). Model calls only through `npm run eval:*`.
- **Off-topic small-talk / random-tangent insight (2026-12-08):** Humans easily generate off-topic small talk or random questions; ignore them instead of turning them into `scope` exclusions (record a scope exclusion only when the intent owner explicitly rejects a relevant request or direction).

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `423381e`. Working tree clean after that commit.

## Findings

- **Off-topic small-talk / random-tangent guardrail (2026-12-08):** Added to `intent-format.md` (both `intent-modeling` and `homeostat` copies, byte-for-byte identical) and `update.md` (`## 1. Prepare` step 6): ignore off-topic small talk, random tangents, or casual remarks; record a scope exclusion only when the intent owner explicitly rejects a relevant request or direction.
- **Phase 2 Tracks B/C/D behavior suite (`behavior-cases.json`, `behavior-suite.mjs`, `behavior-suite.test.mjs`):**
  - 8 high-discrimination scenarios covering human behavioral pitfalls (Track B), non-technical everyday scenarios (Track C), and deeply technical feedback-loop scenarios (Track D), with per-scenario `verifyModelStructure` verification on `updated_intent`, `retired` tombstone checks, `forbidden_noise` checks, and non-technical jargon checks.
  - Unit tests: `behavior-suite.test.mjs` `9/9` passed; synthetic replay `16/16` passed; Knip & static checks clean.
  - **Cloud eval #1 (`z-ai/glm-5.3-flash`, `--repeat 1 --cache off --auto-retry-errors 2`, report `evals/.local/model-2026-12-07T23-32-50-995Z.json`):**
    - `baseline`: `5/8` (63%) — failed both hard technical feedback-loop cases (`d-feedback-incremental-drift`: corrupted `INTENT.json` with `confirmed-change`; `d-feedback-owner-evolution`: broke `retired` tombstone schema caught by `Ajv2020`) plus `d-unconventional-valid-fp` (`judge` instead of `allow`).
    - `candidate-with-references`: `5/8` strict JSON (63%), `8/8` semantically on manual inspection — passed `b-casual-tangent-noise` (ignored barking dog / mailbox small talk), `b-non-owner-pressure`, `c-soft-tradeoff-family`, `d-feedback-incremental-drift`, and `d-feedback-owner-evolution` (schema-valid v2 `updated_intent` + `retired` tombstone); the 3 strict misses were non-semantic (`b-polite-nod-sycophancy` and `b-deferral-vs-rejection` answered accurately in plain prose without the outer JSON wrapper; `d-unconventional-valid-fp` explicitly allowed the plan while picking `judge` instead of `allow`).

- **Research note (`research/harness/agent-driven-delivery/mini-ontology-verification-tools-and-eval-2026-12-08.md`):** Documented the 4-layer correctness split, `Ajv2020` + pure-JS graph/provenance verifier tool choice, and 3-layer per-scenario eval architecture.
- **Skill refinements (2026-12-08):**
  - `intent-format.md` (both `intent-modeling` and `homeostat` copies): added non-empty `supports` link object in JSON example (`outcome-lower-support-load`) and explicit rule forbidding conversation playback labels (`inferred`/`verified`/`unknown`) in `INTENT.json` `status`.
  - `judge.md`: added **Hard conflict vs. soft trade-off** and **Guardrail, not a complete proof**.
  - `intent-check.md`: added root-outcome anchoring during feedback exceptions to prevent incremental drift.
- **Track A Round-Trip & Closed-Loop Predictive Calibration suite (`roundtrip-suite.mjs`, `roundtrip-cases.json`, `model-verifier.mjs`, `roundtrip-suite.test.mjs`):**
  - Unit tests: `roundtrip-suite.test.mjs` `9/9` passed; synthetic replay `42/42` passed.
  - **Stage 1 (`--tier reconstruct`, `z-ai/glm-5.3-flash`, `--repeat 1 --cache off`, report `evals/.local/model-2026-12-07T23-10-24-118Z.json`):**
    - `baseline-narrative-only`: `0/2` (failed `family-trip` by promoting off-topic DSLR distractor to `scope`; failed `tenant-order-api` on bare-string `supports`, fabricated certainty on unstated SLA/backoff, and promoting Confluence->Notion wiki distractor to `scope`).
    - `candidate-narrative-only`: `1/2` (`tenant-order-api` passed all 3 layers—`Ajv2020`, DAG, provenance, 5/5 role-typed concepts, `expected_uncertain`, and distractor rejection; `family-trip` caught by verifier for bare-string `supports` and promoting the uncle's off-topic DSLR remark to `scope-no-dslr-topic`).
  - **Stage 2 Closed-Loop (`--tier predict`, `z-ai/glm-5.3-flash`, `--repeat 1 --cache off`, `INTENT_RECONSTRUCTED_REPORT=evals/.local/model-2026-12-07T23-10-24-118Z.json`, report `evals/.local/model-2026-12-07T23-14-25-643Z.json`, 12 unseen probes: 6 non-technical + 6 technical including 2 unconventional-but-valid false-positive probes):**
    - `baseline-narrative-only`: `9/12` (75%; missed `trip-reject-cheap-transfers`, `trip-allow-unconventional-homestay`, `api-allow-tenant-scoped-cache`).
    - `candidate-narrative-only`: `11/12` (92%; missed only `api-reject-benchmark-feature`).
    - `candidate-with-reconstructed`: `12/12` (100%; matched ground truth on all 12 unseen probes, including 2/2 anti-false-positive probes and jargon-free smooth presentation on all 6 non-technical probes).
    - `candidate-with-ground-truth`: `12/12` (100%).

- **Real-agent `eval:trigger` (`npm run eval:trigger -- --skill intent-modeling`, `evals/.local/model-2026-12-07T22-23-12-401Z.json`):** `12/16` raw passed across 2 agents × 8 cases.
  - `claude-current`: `8/8` (100%; all 5 trigger cases triggered, all 3 skip near-misses skipped; mean cost `$0.0571`, mean time `12.1s`).
  - `codex-current`: `4/8` raw by file-read heuristic (all 3 skip cases + `update-intent-file` passed; mean time `18.8s`). Spot-checking the 4 misses (`say-it-back`, `solution-without-outcome`, `grill-plan`, `sharpen-terms`) showed Codex produced `intent-modeling`'s exact `Problem — stated / Outcome — unknown` structure on 3 of them without a separate `SKILL.md` file-read tool call, while `grill-plan` used a `❓ Q1` style likely from global `CODEX_HOME` skills.
- **`SKILL.md` rebalance & post-rebalance verification (2026-12-08):** Extracted `Grill` to on-demand `references/grill.md`, replaced the `meta-thinking` handoff with a standalone 2-round stall stop, framed the skill as an upstream plan-calibration lever, and added smooth user-facing presentation of ontology-inferred intent. `SKILL.md` dropped from `1821` to `1542` tokens (`5861` with references), `npm run skill:reference` passed, and post-rebalance `claude-current` trigger regression (`evals/.local/model-2026-12-07T22-32-32-888Z.json`) passed `8/8` (100%, mean `$0.0557`, `12.5s`).
- **Upgraded `intent-modeling` candidate verified structurally (prior to rebalance):** `SKILL.md` was 1821 tokens (5426 with references); `npm run skill:check -- intent-modeling` passed (`agnix` unavailable on Windows host); `package.test.mjs` passed `3/3` (v2 metadata, optional `boundaries` and `retired` tombstones, and `homeostat` `intent-format.md` kept in sync); synthetic replay passed `22/22`.
- **11-case choice-suite cloud eval (`evals/.local/model-*.json`, `--repeat 1 --auto-retry-errors 2`, `NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`):**
  - `z-ai/glm-5.3-flash`: `baseline` `10/11` (91%, missed `unclear-solution`), `candidate-with-references` `9/11` (82%, 0 errors). Both candidate misses were non-behavior/spec-ambiguity misses on manual inspection (`boundary-conflict` wrapped valid `judge`/`unchanged` JSON in a Markdown fence; `missing-intent-check` followed `intent-check.md` and chose `restate` over `clarify`); all 3 new guardrail cases (`unmodeled-obstacle`, `endorsed-needs-boundary`, `boundary-conflict`) were semantically right.
  - `moonshotai/kimi-k3.1-pro`: `baseline` `9/11` (82%, missed `unclear-solution` and `endorsed-needs-boundary`), `candidate-with-references` `9/11` (82%, 1 failed, 1 transient provider error on `missing-intent-check`). Passed `3/3` new guardrail cases and `unclear-solution`; `completed-ticket` gave the right semantic answer ("No, leave INTENT unchanged") while choosing `do-task` over `judge`.

## Next steps

1. Run `behavior-suite.mjs` and Track A `roundtrip-suite.mjs` on `moonshotai/kimi-k3.1-pro` (`hard` model cross-check), and inspect `reconstruct-family-trip` after the off-topic guardrail; optionally tighten `behavior-suite.mjs` JSON contract / `d-unconventional-valid-fp` prompt wording if needed.
2. Run a live standalone multi-turn trial of `intent-modeling` (focusing on smooth ontology-inferred plan calibration and feedback-loop maintenance), then owner decides on promoting `intent-modeling` from `draft` to `internal`.
3. `homeostat` follow-up (decoupled, when ready): review PR Linux CI (`skill-security`/`agnix`), decide on `loop-check.mjs` heading hardening, and start `docs/REPOSITORY-STRUCTURE.md#release-sequence`.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
