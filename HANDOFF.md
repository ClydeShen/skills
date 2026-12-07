# Handoff: intent-modeling lean upgrade & first cloud evals (2026-12-08)

## Read first

- `incubator/intent-modeling/evaluation.md` (2026-12-08 11-case choice-suite cloud eval results and remaining verification gaps).
- `incubator/intent-modeling/candidate/intent-modeling/SKILL.md` (upgraded draft skill: 1821 tokens, 5426 with references).
- `knowledge/intent-model/intent-modeling-principles.md` (distilled lean-skill philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`).
- `incubator/homeostat/README.md` (`public`-stage anchor; opt-in candidate ready for Linux CI check and future release decision).

## Owner decisions

- **Keep research & distill principles (2026-12-08):** Keep research notes `0010`–`0013` in `research/harness/agent-driven-delivery/` and distill their transferable core into `knowledge/intent-model/intent-modeling-principles.md`.
- **Strict lean-skill / avoid over-engineering and over-design:** A skill is only an auxiliary tool. Reject over-engineered schemas, multi-stage ceremonies, and heavy ontology machinery (no OWL reasoner, graph DB, or enterprise ontology platform). Keep `intent-modeling` within a single skill's weight and responsibility; every added field, rule, or check must stay lightweight and earn its context tokens against a concrete failure mode.
- **Minimal `intent-modeling` upgrade approved (2026-12-08):** Upgrade `intent-format.md` with v2 metadata (`id`, `title`, `maturity`, `glossary`) plus only `boundaries` and `retired` optional fields; add 4 lightweight prompt guardrails (`verified` provenance, `allows`/`rejects` contrast before endorsing agent-worded entries, 4-way mismatch triage before editing `INTENT.json`, and 2-round stall handoff to `meta-thinking`); defer `intent-check.mjs`; decouple `homeostat` follow-up.
- **`homeostat` `public` stage (2026-12-08):** Promoted `homeostat` to `public` (opt-in candidate retaining `metadata.internal: true`, Gate 3 33/33, host TLA+ 9/9, Layer 3 trigger 13/16, isolated trials passed). Linux CI `skill-security` and `agnix` still need review on the PR before any `release` snapshot, plus optional hardening of `assets/loop-check.mjs` for non-standard headings under `## Active`.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`); invoke local `Qwen3.8-27B` (`npm run eval:model`) only on specific cases failing frequently on cloud models (`--case <id> --repeat 3`). Model calls only through `npm run eval:*`.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `e1c2560`. Working tree clean after that commit.

## Findings

- **Upgraded `intent-modeling` candidate verified structurally:** `SKILL.md` is 1821 tokens (5426 with references); `npm run skill:check -- intent-modeling` passed (`agnix` unavailable on Windows host); `package.test.mjs` passed `3/3` (v2 metadata, optional `boundaries` and `retired` tombstones, and `homeostat` `intent-format.md` kept in sync); synthetic replay passed `22/22`.
- **11-case choice-suite cloud eval (`evals/.local/model-*.json`, `--repeat 1 --auto-retry-errors 2`, `NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`):**
  - `z-ai/glm-5.3-flash`: `baseline` `10/11` (91%, missed `unclear-solution`), `candidate-with-references` `9/11` (82%, 0 errors). Both candidate misses were non-behavior/spec-ambiguity misses on manual inspection (`boundary-conflict` wrapped valid `judge`/`unchanged` JSON in a Markdown fence; `missing-intent-check` followed `intent-check.md` and chose `restate` over `clarify`); all 3 new guardrail cases (`unmodeled-obstacle`, `endorsed-needs-boundary`, `boundary-conflict`) were semantically right.
  - `moonshotai/kimi-k3.1-pro`: `baseline` `9/11` (82%, missed `unclear-solution` and `endorsed-needs-boundary`), `candidate-with-references` `9/11` (82%, 1 failed, 1 transient provider error on `missing-intent-check`). Passed `3/3` new guardrail cases and `unclear-solution`; `completed-ticket` gave the right semantic answer ("No, leave INTENT unchanged") while choosing `do-task` over `judge`.

## Next steps

1. Run real-agent trigger eval (`npm run eval:trigger -- --skill intent-modeling`) and optionally a 1-case retry of `missing-intent-check` on `kimi-k3.1-pro`, plus decide whether to clarify `cases.json` grading on `missing-intent-check`/`completed-ticket` or keep as-is.
2. Run a live multi-turn trial of `intent-modeling` (and boundary test with `meta-thinking`) before owner decides on promotion from `draft` to `internal`.
3. **`homeostat` follow-up (when ready):** Review Linux CI `skill-security`/`agnix` on the PR, decide on `loop-check.mjs` heading-validation hardening, and start `docs/REPOSITORY-STRUCTURE.md#release-sequence` when ready for `release`.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
