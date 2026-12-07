# Handoff: homeostat cautious 2-wave prose pruning & verification (2026-12-07)

## Read first

- `incubator/homeostat/candidate/homeostat/assets/harness-readme.md`, sections "Approval", "Decision order", and "Lesson loop", and `assets/capture.md`: single source for expected answers.
- `incubator/homeostat/evals/work-suite.mjs`, `work-grade.mjs`, and `work-cases.json`: 33 realistic cases tagged `tier: "light"` (22 cases) and `tier: "hard"` (11 cases).
- The last four entries under "Findings" in `incubator/homeostat/evaluation.md`.
- `research/harness/prompt-evaluation/nvidia-hosted-models-2026-12-07.md`: active NVIDIA free models and parameters.

## Owner decisions & long-task rules

- **Overall goal:** Shrink `homeostat` prose by ~25%–31% while preserving 100% of `Homeostat.tla` invariants and standalone usability of `assets/` (for projects without the skill), pushing `work-suite` toward **~95%** without inflating prompt size.
- **Pruning principles (strict):**
  1. Delete only: (a) prose restating code/templates, (b) cross-file duplicates (keep one source of truth + 1-line link; keep `assets/` self-contained), and (c) format/enum prose **only after** moving the check into `assets/loop-check.mjs` with positive/negative unit tests.
  2. Never delete irreducible judgment calls or TLA+ guards (approval authority, rungs 1–6, waiting-proposal accept guard, read-only doctor, date/notice rules).
  3. Never weaken `work-grade.mjs` or `work-cases.json` assertions during pruning. Prefer replacing ambiguous wording (net negative tokens) over adding warning prose.
  4. Stop and ask the owner before changing rule semantics or `Homeostat.tla`.
- **Two-tier verification gates & pre-registered pass rules:**
  - **Offline gate:** `npm run check:repo`, `npm run check:static`, `npm run skill:check -- homeostat`, `node --import ./harness/test-setup.mjs --test evals/*.test.mjs incubator/homeostat/evals/*.test.mjs`, fixture `--tier light` (44/44) and `--tier hard` (22/22), `git diff --check`.
  - **Gate 1 (NVIDIA fast light regression, ~15m):** `npm run eval:nvidia -- --suite incubator/homeostat/evals/work-suite.mjs --tier light --repeat 1` using `z-ai/glm-5.3-flash` (`NVIDIA_REASONING_EFFORT=low`, `NVIDIA_MAX_TOKENS=16384`, already active in `.env.evaluation`). Baseline is **22/22**; require **>= 21/22** (re-run any single miss with `--case <id> --repeat 3` to confirm it is not a systematic regression).
  - **Gate 2 (Local strong hard verification, ~1.5–2h):** `npm run eval:model -- --suite incubator/homeostat/evals/work-suite.mjs --tier hard --repeat 3` using local `Qwen3.8-27B` (`EVAL_PROVIDER=generic`, `http://127.0.0.1:8080/v1`, started by owner via `D:\llama.cpp\start-eval.bat`). Require total pass rate >= previous anchor and no 3/3 case dropping to <= 1/3.
  - **Gate 3 (Final milestone):** Full 33-case `--repeat 3` on local `Qwen3.8-27B` (target ~95%).
- **4-step regression playbook (if any stage drops):**
  1. Retry any `error`/`timeout`/`empty` via `--resume <run-id> --retry-errors` first; verify any single-repeat miss with `--case <id> --repeat 3`.
  2. Inspect failed model outputs against `git diff HEAD~1`.
  3. If a genuinely helpful local cue was pruned, restore only that minimal sentence; if a new rule-semantics ambiguity surfaced, stop and ask the owner; if the batch causes broad regression, `git revert` cleanly and record the lesson in `evaluation.md`.
  4. Re-verify before locking the commit as the new anchor.
- **Model calls & reporting:** Model calls only through `npm run eval:*` (manifest runner writes live progress to `evals/.local/runs/<run-id>/manifest.json`; monitor via `npm run eval:status` and a cancelable timer). Plain-language Chinese progress reports to owner; repository content in English.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `dd7ccc7`. Working tree clean after that commit.

## Findings

- Full local `Qwen3.8-27B` pre-pruning baseline (`e094e60`, 14 MD files ~20k tok): **80/99 (80.8%)** with skill (**80/90 = 88.9%** answered; 8 HTTP 5-min timeouts + 1 empty) vs **28/99 (28.3%)** without.
- Wave 1 (`1068a21`): scoped `work-suite.mjs` to 7 work-relevant MD files (-44.3% tokens) + fixed 2 text defects (tombstones only for entries that had taken effect; `strictly stronger (smaller rung number)`). Partial local run (`model-2026-12-06T19-10-45-859Z-9cbcfa`, paused at 121/198): baseline 29/99 (avg 151s), Wave 1 candidate **21/22 (95.5%, avg 155s vs 393s, 0 timeouts)**.
- Shared eval runner (`06ed5ff`, `dd7ccc7`): provider-agnostic live manifest (`evals/manifest.mjs`, `evals/status.mjs`), `--resume`, `--retry-errors`, and `--tier <name>` filtering.
- NVIDIA 2026-12-07 research & live probes (`744d99a`, `dd7ccc7`): `z-ai/glm-5.3-flash` (`low`, `16384`) scored **22/33 (66.7%)** with skill vs **6/33 (18.2%)** without in 22m 57s (0 errors, 0 timeouts). `work-cases.json` is now split into **22 `light`** (GLM-5.3-Flash) and **11 `hard`** (local Qwen3.8-27B).

## Next steps

1. **Wave 2a (mechanical prune, independent commit):**
   - Add 6 deterministic checks + positive/negative unit tests to `assets/loop-check.mjs` (`Class` kebab-case, `Signal` enum, `Serious` enum, `accepted` `Cause` `; accepted:` suffix, `Exceptions` `approved by`, `Origin`/`Proof` format) and `--help` output.
   - Delete redundant `references/loop.md` (fold 2-line CLI invocation into `SKILL.md`/`assets/registry.md` and update inbound links) and prune restated format bullets in `assets/capture.md`, `assets/registry.md`, `references/doctor.md`, `references/retro.md` while keeping `assets/` self-contained.
   - Pass Offline gate → commit checkpoint → run Gate 1 (NVIDIA `--tier light`) → run Gate 2 (local Qwen `--tier hard --repeat 3`) → record scorecard in `incubator/homeostat/evaluation.md` and commit.
2. **Wave 2b (cross-file dedup, independent commit):**
   - Deduplicate remaining repeated blocks across `SKILL.md`, `assets/harness-readme.md`, `references/effect.md`, `references/retro.md`, `references/doctor.md`, and `references/setup.md` (keeping `assets/` self-contained and all TLA+ guards intact).
   - Pass Offline gate → commit checkpoint → run Gate 1 → run Gate 2 → record scorecard in `incubator/homeostat/evaluation.md` and commit.
3. **Gate 3 (final milestone):** Run full 33-case `--repeat 3` on local `Qwen3.8-27B` (target ~95%), record full ablation scorecard (baseline → 2a → 2b → final) in `incubator/homeostat/evaluation.md`, and commit.
4. **(Optional host check):** Run `node incubator/homeostat/evals/model/check.mjs` outside the sandbox to confirm all 9 TLA+ configs pass with host Java 27.
5. **After eval stabilizes (Layer 3):** Real-agent `eval:trigger` + temporary real-project trials (`setup` → `doctor` → `retro`) with transcript audit of which `references/*.md` files are actually opened.

## Working mode

Act as orchestrator and verifier. Use standard subagents for simple/bounded tasks (separate write scopes) and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Use `agentmemory` for durable decisions, and commit at natural checkpoints for easy rollback. Reply in Chinese; repository content in English. Commit and push are allowed.
