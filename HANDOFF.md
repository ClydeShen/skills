# Handoff: homeostat post-Layer-3 review & pre-release decision (2026-12-08)

## Read first

- `incubator/homeostat/evaluation.md` (Wave 1–2b, Gate 3 final, and 2026-12-08 Layer 3 trigger, real-project trials, and host TLA+ 9/9 results).
- `incubator/homeostat/candidate/homeostat/SKILL.md` and `assets/loop-check.mjs`.
- `docs/REPOSITORY-STRUCTURE.md#release-sequence` and `docs/HARNESS.md#skill-quality-governance`.

## Owner decisions

- **Primary goal:** Keep baseline accuracy non-regressing or steadily improving; prose shrinkage is a process and byproduct, never a target at the expense of pass rate, `Homeostat.tla` invariants, or `assets/` standalone usability.
- **Cloud-first eval policy:** Prefer NVIDIA hosted models (`z-ai/glm-5.3-flash` for `light`, `moonshotai/kimi-k3.1-pro` for `hard`) even for cross-checks; invoke local `Qwen3.8-27B` (`npm run eval:model`) **only** on specific cases that fail frequently on cloud models (`--case <id> --repeat 3`). No extra model-budget gating logic needed.
- **Release timing:** Do **not** cut a candidate publication snapshot yet; wait for explicit owner go-ahead.
- **Model calls & reporting:** Model calls only through `npm run eval:*`. Plain-language Chinese progress reports to owner; repository content in English.

## Git state

- Branch `work/harness-intent-concept`. The commit that holds this handoff has parent `a305e74`. Working tree clean after that commit.

## Findings

- **Host TLA+ model re-check (`node incubator/homeostat/evals/model/check.mjs`, 23m 48s):** **9/9** configs matched (`text.cfg`, `text-two-classes.cfg`, `setup-and-retro-only.cfg` pass; all 6 `without-*.cfg` fail as expected).
- **Gate 3 Work Suite (`d3fdac4`, Wave 2a anchor):** **33/33 (100%)** cases verified passing with zero regressions — `light` tier (`z-ai/glm-5.3-flash`, `--repeat 3`): 60/66 (90.9%, 22/22 majority); `hard` tier (`moonshotai/kimi-k3.1-pro`): 10/11 (90.9%); sole cloud-frequent-fail case `accept-no-higher-rung` on local `Qwen3.8-27B` (`--repeat 3`): 2/3 (66.7%).
- **Layer 3 Real-Agent Trigger Suite (`npm run eval:trigger -- --skill homeostat`, `evals/.local/model-2026-12-07T18-46-41-398Z.json`):** **13/16** overall (`0` timeouts, `0` errors).
  - **Claude (`claude-current`, project-isolated):** **8/8 (100%)** passed (all 5 triggers + all 3 near-miss skips; mean 18.6s).
  - **Codex (`codex-current`):** **5/8** passed (`doctor`, `retro`, 3 skips). Misses: `pre-commit-hooks` and `risky-command-guardrail` were intercepted by host global `CODEX_HOME` skills/settings; `setup` used the legacy term `"harness"` and Codex answered without reading `SKILL.md`.
- **Layer 3 Temporary Real-Project Trials (isolated Claude Agent SDK sessions, `settingSources: ['project']`):**
  - **Trial A — Non-Node Python CLI (`evals/.local/trial-python-report.json`):** `setup` -> without-skill red-green verification -> `doctor` (clean + planted bugs) -> `retro` all passed. Transcript audit confirmed minimal on-demand file reads (`setup` opened only `references/{setup,effect,proof,parts}.md` + needed `assets/*`; `doctor` opened only `doctor.md`/`checklist.md` and stayed strictly read-only; `retro` opened only `retro.md`). `doctor` also caught a real stale `__pycache__/*.pyc` bytecode mismatch from same-second equal-size proof edits.
  - **Trial B — Team Node project with existing tools & unrelated local edits (`evals/.local/trial-team-report.json`):** `setup` retained `npm test`/`.editorconfig` and preserved Bob's uncommitted `src/notes.txt` and untracked `scratch-todo.txt` untouched; `doctor` stayed strictly read-only and caught both planted bugs (unwired `.githooks/pre-commit` + exit-0-swallowing `check.mjs`); `retro` merged duplicate class (flagging Alice's approval), kept useful `strong` lesson `L-0002`, proved new check `R-0004`, and passed `loop-check`.
- **Concrete improvement lead surfaced by both trials:** `assets/loop-check.mjs` silently skips non-standard headings under `## Active` (e.g., `### L-01` instead of `## L-0001`), printing `0 lessons, 0 errors` instead of a format error. Both `retro` agents caught and fixed this manually.

## Next steps

1. **Owner decision (stop here):**
   - Decide whether to apply a small targeted hardening pass to `assets/loop-check.mjs` (emit an error on unrecognized lesson/registry headings under `## Active` / `## Entries`, plus unit tests) before release, OR keep the locked Wave 2a anchor (`d3fdac4`) unchanged.
   - Decide whether to cut a candidate snapshot for publication under `docs/REPOSITORY-STRUCTURE.md#release-sequence` (and whether to run `npx skills add . --list` + release checks).

## Working mode

Act as orchestrator and verifier. Delegate bounded tasks to `flash` / `flash_lite` subagents with disjoint write scopes and advise the owner on `/swarm` vs `/teamwork` for larger parallel work. Verify every result yourself. Reply in Chinese; repository content in English. Commit and push are allowed.
