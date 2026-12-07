# Handoff: homeostat Layer 3 real-agent trigger & project trials (2026-12-08)

## Read first

- `incubator/homeostat/evaluation.md` (especially the Wave 1, Wave 2a, Wave 2b revert, and Gate 3 final findings, plus "Limits and next step").
- `incubator/homeostat/candidate/homeostat/SKILL.md` and `assets/loop-check.mjs` (now includes 6 new deterministic checks + `--help`).
- `docs/prompt-evaluation.md` and `docs/HARNESS.md#skill-quality-governance`.

## Owner decisions

- **Primary goal:** Keep baseline accuracy non-regressing or steadily improving; prose shrinkage is a process and byproduct, never a target at the expense of pass rate, `Homeostat.tla` invariants, or `assets/` standalone usability.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`) even for cross-checks; invoke local `Qwen3.8-27B` (`npm run eval:model`) **only** on specific cases that fail frequently on cloud models (`--case <id> --repeat 3`).
- **Model calls & reporting:** Model calls only through `npm run eval:*`. Plain-language Chinese progress reports to owner; repository content in English.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `1f9e366`. Working tree clean after that commit.

## Findings

- **Incubator blind audit backlog:** Saved read-only blind audit of the 5 other incubator skills (`architecture-diagram`, `to-epic`, `tech-humanizer`, `intent-modeling`, `meta-thinking`) to `research/harness/skill-repository/0005-incubator-skills-blind-audit-findings-and-improvement-backlog.md` (outside all runtime skill packages) for future improvement passes.
- **Eval runner hardening:** Added per-`prompt_label` pass summaries and non-perfect case lists to `evals/run.mjs` and `evals/status.mjs`, fail-fast HTTP 401/403 auth circuit breaker, `--auto-retry-errors <n>` automatic retry rounds (`evals/lib.mjs`, `evals/manifest.mjs`, `evals/manifest.test.mjs`), and documented the cloud-first 2-tier workflow in `docs/prompt-evaluation.md`.
- **Skill authoring & harness hardening:** Added two zero-false-positive hard checks to `harness/repository.mjs` (`assets/` self-containment boundary and orphan `references/*.md` detection, with unit tests in `harness/repository.test.mjs`) and codified the first-draft authoring & safe-pruning lessons (disambiguation, script `--help` + unit tests, load-bearing inline cues vs mechanical duplication, do-not-prune invariants) into `knowledge/skill-design/skill-design-principles.md`.

- **Wave 2a (`8128457`, locked final anchor at `d3fdac4`):** Added 6 deterministic checks (`Class` kebab-case, `Signal` enum, `Serious` enum, `accepted` `; accepted:` suffix, `Exceptions` `approved by`, `Origin`/`Proof` format) + `--help` + 8 positive/negative unit test groups to `assets/loop-check.mjs`, deleted redundant `references/loop.md` (updated all 8 inbound links), and pruned restated format bullets (-64 lines net; `SKILL.md` 1,930 tokens, 19,003 with references).
- **Wave 2b (`f9fb3d9` -> cleanly reverted at `d3fdac4`):** Removing ~157 tokens of seemingly duplicated inline cues (`SKILL.md:38` `Take effect`, `retro.md:12,35`, `doctor.md:16`, `setup.md:101`) caused Gate 1 (`z-ai/glm-5.3-flash`) to drop from 20/22 to 17/22 (5 misses). Proved those inline cues are load-bearing; reverted cleanly.
- **Gate 3 Final (`d3fdac4`, cloud-first):**
  - `light` tier (`z-ai/glm-5.3-flash`, `--repeat 3`, `model-2026-12-07T12-59-40-735Z-5c66d0`): **60/66 (90.9%)** vs **25/66 (37.9%)** baseline (0 errors/timeouts; **22/22 majority >= 2/3**, 16 cases 3/3, 6 cases 2/3, 0 cases <= 1/3).
  - `hard` tier (`moonshotai/kimi-k3.1-pro`, `low`, `16384`): **10/11 (90.9%)** passing (`9/11` initial + `failed-proof-rung-allowed-again` passed on re-run).
  - Sole cloud-frequent-fail case `accept-no-higher-rung` verified on local `Qwen3.8-27B` (`--repeat 3`, `model-2026-12-07T14-06-42-884Z-f6fbdc`): **2/3 (66.7%)** (up from 1/3 pre-Wave 1, 0 rung-ordering errors).
  - **33/33 (100%)** cases verified passing with zero regressions.

## Next steps

1. **(Optional host check):** Run `node incubator/homeostat/evals/model/check.mjs` outside the sandbox (without competing local LLM load) to confirm all 9 `Homeostat.tla` configs pass with host Java 27.
2. **Layer 3 — Real-agent trigger & project trials:**
   - Run `npm run eval:trigger` for `homeostat` (after owner confirms real-agent SDK / model budget).
   - Run temporary real-project trials (`setup` → `doctor` → `retro`) on one non-Node project and one team project as listed in `incubator/homeostat/evaluation.md#limits-and-next-step`, with transcript audit of which `references/*.md` files are actually opened.
3. **Owner decision before release:** After Layer 3 trials pass, decide whether to cut a candidate snapshot for publication under `docs/REPOSITORY-STRUCTURE.md#release-sequence`.

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
