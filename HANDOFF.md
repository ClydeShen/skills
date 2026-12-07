# Handoff: intent-modeling principles & next steps (2026-12-08)

## Read first

- `knowledge/intent-model/intent-modeling-principles.md` (distilled lean-skill philosophy, anti-bloat guardrails, and links to research notes `0010`–`0013`).
- `incubator/intent-modeling/README.md` and `incubator/intent-modeling/candidate/intent-modeling/SKILL.md` (current draft skill; untouched in this pass).
- `knowledge/intent-model/INTENT.json` and `incubator/intent-modeling/candidate/intent-modeling/references/intent-format.md`.
- `incubator/homeostat/README.md` (`public`-stage anchor; opt-in candidate ready for Linux CI check and future release decision).

## Owner decisions

- **Keep research & distill principles (2026-12-08):** Keep research notes `0010`–`0013` in `research/harness/agent-driven-delivery/` and distill their transferable core into `knowledge/intent-model/intent-modeling-principles.md`.
- **Strict lean-skill / avoid over-engineering and over-design:** A skill is only an auxiliary tool. Reject over-engineered schemas, multi-stage ceremonies, and heavy ontology machinery (no OWL reasoner, graph DB, or enterprise ontology platform). Keep `intent-modeling` within a single skill's weight and responsibility; every added field, rule, or check must stay lightweight and earn its context tokens against a concrete failure mode.
- **`homeostat` `public` stage (2026-12-08):** Promoted `homeostat` to `public` (opt-in candidate retaining `metadata.internal: true`, Gate 3 33/33, host TLA+ 9/9, Layer 3 trigger 13/16, isolated trials passed). Linux CI `skill-security` and `agnix` still need review on the PR before any `release` snapshot, plus optional hardening of `assets/loop-check.mjs` for non-standard headings under `## Active`.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`); invoke local `Qwen3.8-27B` (`npm run eval:model`) only on specific cases failing frequently on cloud models (`--case <id> --repeat 3`). Model calls only through `npm run eval:*`.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `d9cfc23`. Working tree clean after that commit.

## Findings

- **Research notes `0010`–`0013` verified (`npm run check:repo` 0 errors):**
  - `0010`: cloud/agentic inception pitfalls (underspecificity, sycophancy, test gaming, runtime drift) and upstream validation economics.
  - `0011`: fast mini-ontology construction (TOVE/101 CQs, NeOn NOR reuse, eXtreme Design, KAOS/iStar 2.0, DDD Bounded Contexts, Alloy small-scope counterexamples, LLM OE studies) and 7 concrete gaps in current `INTENT.json` / `intent-format.md`.
  - `0012`: non-prioritized belief-base evolution, 4-way mismatch triage before editing `INTENT.json`, OBO non-reusable ID tombstones, and read-only mechanical checker split.
  - `0013`: `intent-modeling` vs. `meta-thinking` boundary (2-round stall escalation seam) and low-fatigue Human-LLM Trust Contract protocol.
- **Distilled summary landed:** `knowledge/intent-model/intent-modeling-principles.md` created and linked from `knowledge/intent-model/README.md` and `incubator/intent-modeling/README.md`. `incubator/intent-modeling/candidate/` was intentionally not modified yet.

## Next steps

1. **Decide minimal `intent-modeling` candidate upgrade scope** (strictly respecting the lean-skill guardrail in `knowledge/intent-model/intent-modeling-principles.md`):
   - Sync `references/intent-format.md` to `INTENT.json` v2 metadata (`id`, `title`, `maturity`, `glossary` pointer) and choose which _optional_ fields earn inclusion (e.g., `competencyQuestions`, `tensions`, `boundaries`, `openQuestions`, `retired`).
   - Tighten `SKILL.md` / `references/update.md` / `references/judge.md` with only the highest-leverage lean additions: provenance labels (`stated`/`verified`/`inferred`/`unknown`), 1 concrete `allows`/`rejects` contrast before endorsing agent-worded entries, 4-way mismatch triage before editing `INTENT.json`, and the 2-round stall seam to `meta-thinking`.
   - Decide whether to add a tiny optional read-only `intent-check.mjs` (shape/unique-ID/reference check) now or defer until trials show need.
2. **Design & run `intent-modeling` evals** (`npm run eval:*`) on the upgraded candidate before promoting past `draft`.
3. **`homeostat` follow-up (when ready):** Review Linux CI `skill-security`/`agnix` on the PR, decide on the small `loop-check.mjs` heading-validation hardening pass, and start `docs/REPOSITORY-STRUCTURE.md#release-sequence` when ready to cut a `release` snapshot.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
