# Handoff: homeostat public stage & pre-release decision (2026-12-08)

## Read first

- `incubator/homeostat/README.md` (now at `public` stage with opt-in candidate installation and first-trial instructions).
- `incubator/homeostat/evaluation.md` (Wave 1–2b, Gate 3 final, 2026-12-08 Layer 3 trigger, real-project trials, host TLA+ 9/9, and `public` stage transition).
- `incubator/homeostat/candidate/homeostat/SKILL.md` and `assets/loop-check.mjs`.
- `docs/REPOSITORY-STRUCTURE.md#release-sequence` and `docs/HARNESS.md#skill-quality-governance`.

## Owner decisions

- **Stage:** Promoted `homeostat` to **`public`** on 2026-12-08 (opt-in candidate retaining `metadata.internal: true`, not yet a `release` snapshot in `skills/`).
- **Primary goal:** Keep baseline accuracy non-regressing or steadily improving; prose shrinkage is a process and byproduct, never a target at the expense of pass rate, `Homeostat.tla` invariants, or `assets/` standalone usability.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`) even for cross-checks; invoke local `Qwen3.8-27B` (`npm run eval:model`) **only** on specific cases that fail frequently on cloud models (`--case <id> --repeat 3`). No extra model-budget gating logic needed.
- **Model calls & reporting:** Model calls only through `npm run eval:*`. Plain-language Chinese progress reports to owner; repository content in English.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `f2e58b3`. Working tree clean after that commit.

## Findings

- **Stage `public` update (2026-12-08):** Updated `incubator/homeostat/README.md` (stage `public`, opt-in candidate installation with `DISABLE_TELEMETRY=1` + `INSTALL_INTERNAL_SKILLS=1`, and first-trial `setup` → `doctor` → `retro` guide) and `incubator/README.md` (`homeostat` row set to `public`). Verified local candidate discovery via `INSTALL_INTERNAL_SKILLS=1 npx skills add ./incubator/homeostat/candidate/homeostat --list`.
- **Unverified checks on Windows host:** `agnix` was unavailable; `npm run security:scan -- incubator/homeostat/candidate/homeostat` installed `cisco-ai-skill-scanner` via `uv` but exited 1 (`Unexpected end of JSON input`). Check Linux CI `skill-security` and `agnix` jobs on the PR.
- **Host TLA+ model re-check (`node incubator/homeostat/evals/model/check.mjs`, 23m 48s):** **9/9** configs matched.
- **Gate 3 Work Suite (`d3fdac4`, Wave 2a anchor):** **33/33 (100%)** cases verified passing with zero regressions.
- **Layer 3 Real-Agent Trigger Suite (`npm run eval:trigger -- --skill homeostat`):** **13/16** overall — Claude **8/8 (100%)**, Codex **5/8** (2 global `CODEX_HOME` interceptions + 1 legacy `"harness"` wording miss on `setup`).
- **Layer 3 Isolated Real-Project Trials (Python CLI + Team Node project):** All `setup` → `doctor` → `retro` stages and without-skill verification passed, with minimal on-demand `references/*.md` reads.
- **Concrete improvement lead surfaced by both trials:** `assets/loop-check.mjs` silently skips non-standard headings under `## Active` (e.g., `### L-01` instead of `## L-0001`), printing `0 lessons, 0 errors` instead of a format error.

## Next steps

1. **Owner decision (stop here):**
   - Review Linux CI `skill-security` and `agnix` results once a PR is opened/updated.
   - Decide whether to apply a small targeted hardening pass to `assets/loop-check.mjs` (emit an error on unrecognized lesson/registry headings under `## Active` / `## Entries`, plus unit tests) before cutting a `release` snapshot.
   - Decide when to start the formal `release` sequence under `docs/REPOSITORY-STRUCTURE.md#release-sequence` (add package-local `README.md` + `LICENSE`, land on `main`, stage/verify snapshot, owner approval of commit + digest, `skills/` snapshot + skills.sh audit).

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
