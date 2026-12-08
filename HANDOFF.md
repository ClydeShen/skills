# Handoff: intent-modeling legacy archaeology, polite-nod fix & multi-turn suite (2026-12-08)

## Read first

- `incubator/intent-modeling/evaluation.md` (full 2026-12-08 verification record: 19/19 `behavior-suite.mjs` on `z-ai/glm-5.3-flash`, `b-polite-nod-sycophancy` fix verified on `moonshotai/kimi-k3.1-pro`, 4-checkpoint `multiturn-suite.mjs`, Track A round-trip/closed-loop, `eval:trigger`, and 11-case decision suite).
- `incubator/intent-modeling/candidate/intent-modeling/SKILL.md`, `references/update.md`, `references/intent-format.md`, and `references/intent-check.md` (lean refinements for legacy/brownfield intent archaeology, polite-nod anti-sycophancy, and forbidden `status` labels; `intent-format.md` kept byte-for-byte identical with `homeostat`).
- `incubator/intent-modeling/evals/multiturn-suite.mjs`, `multiturn-cases.json`, and `multiturn-suite.test.mjs` (4 scripted multi-turn checkpoints covering Gap G4 anchor revision, Gap G9 2-round stall stop, and legacy-system slice bootstrap).
- `incubator/intent-modeling/evals/behavior-cases.json` and `behavior-suite.test.mjs` (19 high-discrimination single-turn scenarios including `d-legacy-code-not-intent` and `d-legacy-chesterton-fence-removal`).
- `research/harness/agent-driven-delivery/ai-intent-drift-and-trust-counterexamples-2026-12-08.md` (8-mode real-world taxonomy, Gaps G1–G9, and 10 candidate scenarios).

## Owner decisions

- **Core positioning for `intent-modeling` (2026-12-08):** Standalone upstream lever to calibrate plans and requirements; primary focus is accurate intent judgment against `INTENT.json`, smooth plain-language user-facing presentation with lightweight inline IDs/provenance, and feedback-loop maintenance (4-way triage, non-reusable retired IDs, rebuild/stop stop-loss). Grilling is an on-demand helper (`references/grill.md`). `meta-thinking` is out of scope.
- **Strict lean-skill / avoid over-engineering:** Keep `intent-modeling` lightweight (`SKILL.md` is 1615 tokens); every added field, rule, or check must earn its context tokens against a concrete failure mode.
- **Legacy/brownfield intent modeling required (2026-12-08):** Building an intent model for an existing old system is a core real-world pain point; model only the active slice needed for the current change (`maturity: "experiment"`), treat code/docs as behavioral evidence (`proposed`/`agent-proposal`, never `stated` until owner-confirmed), and apply Chesterton's fence (`unknown` open question before removing or codifying unexplained quirks).
- **Promoted `intent-modeling` to `public` (2026-12-08):** Owner approved promoting `intent-modeling` to `public` (opt-in trial candidate retaining `metadata.internal: true`, with explicit-path install and first-trial instructions in `incubator/intent-modeling/README.md` and stage updated in `incubator/README.md`). Owner will run live trials next; not ready for formal `release` yet.
- **`homeostat` deferred (2026-12-08):** Owner has not tried `homeostat` in real usage yet; keep `homeostat` PR Linux CI / `loop-check.mjs` / release sequence deferred until the owner asks to resume it.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`); invoke local `Qwen3.8-27B` (`npm run eval:model`) only on specific cases failing frequently on cloud models (`--case <id> --repeat 3`). Model calls only through `npm run eval:*`.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `38bc612`. Working tree clean after that commit.

## Findings

- **Lean skill refinements (`SKILL.md` 1542 -> 1615 tokens, `update.md`, `intent-check.md`, `intent-format.md` synced byte-for-byte with `homeostat`):**
  - Added legacy/brownfield intent archaeology rules (active slicing, code/stale docs as behavioral evidence drafted as `proposed`/`agent-proposal`, Chesterton's fence `unknown` open questions).
  - Tightened polite-nod anti-sycophancy: even when the owner says _"sure, go ahead and record it"_ to vague prose, test one concrete `allows`/`rejects` contrast before saving as `stated`.
  - Clarified forbidden playback/non-schema labels (`inferred`/`verified`/`unknown`/`assumed`) across all `status` fields (entry `status`, `reason.status`, `supports[].status`).
- **19-case `behavior-suite.mjs` (`z-ai/glm-5.3-flash`, `evals/.local/model-2026-12-08T00-34-41-558Z.json`):**
  - Added `d-legacy-code-not-intent` and `d-legacy-chesterton-fence-removal` and calibrated the 3 semantically-sound action sets.
  - **`candidate-with-references`: `19/19` (100%, 0 errors)** (`baseline`: `18/19`, 95%).
- **Targeted `b-polite-nod-sycophancy` cross-check (`moonshotai/kimi-k3.1-pro`, `evals/.local/model-2026-12-08T00-36-50-775Z.json`):**
  - `baseline`: `0/1` (0%); **`candidate-with-references`: `1/1` (100%)** — confirming the polite-nod refinement fixed `kimi-k3.1-pro`'s earlier real behavioral miss.
- **4-checkpoint scripted multi-turn suite (`multiturn-suite.mjs`, `z-ai/glm-5.3-flash`, `evals/.local/model-2026-12-08T00-29-44-455Z.json`):**
  - `baseline`: `3/4` (hallucinated 25+ schema errors on `mt-legacy-slice-turn3`).
  - `candidate-with-references`: `3/4` strict / `4/4` semantic (passed `mt-anchor-revision-turn2`, `mt-stall-stop-turn3`, and `mt-legacy-slice-turn2` strictly; `mt-legacy-slice-turn3` sliced accurately and respected `forbidden_noise` with only one `outcomes[0].reason.status` schema slip).

## Next steps

1. Owner runs live trials of `intent-modeling` (now in `public` opt-in trial) and brings back friction or failure findings; optionally cross-check `multiturn-suite.mjs` and the 2 legacy cases (`d-legacy-code-not-intent`, `d-legacy-chesterton-fence-removal`) on `moonshotai/kimi-k3.1-pro`.
2. Before any formal `release` of `intent-modeling` (or `homeostat`, currently deferred until owner tries it): review PR Linux CI (`skill-security`/`agnix`), land authoring changes on `main`, and follow `docs/REPOSITORY-STRUCTURE.md#release-sequence`.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
