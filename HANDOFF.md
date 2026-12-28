# Handoff: release tech-humanizer

Updated 2026-12-28 for the `tech-humanizer` Stage B completion checkpoint. Reply to the owner in Chinese and keep repository content in English. Resume with `carryon`. The long history of earlier rounds is in `git show 26e56b3:HANDOFF.md`.

**Resume `tech-humanizer` on `work/tech-humanizer-clean`.** `homeostat` and `intent-modeling` are released (PR #91, `0df75eb`), and `architecture-diagram` is released (PR #95, `dbb365f`); all 3 `skills.sh` audits passed on Dec 25, 2026. Preserve untracked files, other skills, published snapshots, and `stash@{0}`.

## Goal and order of work (owner, 2026-12-15)

**Tune `homeostat`, `intent-modeling`, `tech-humanizer` and `architecture-diagram`, then release all four.** Three skills are released; only `tech-humanizer` remains before Stage E release.

| Stage | Work                                                                                        | Done when                                                                                    |
| ----- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| A ✅  | `homeostat` and `intent-modeling`: tuned and released in PR #91 (`0df75eb`)                 | Done; `skills.sh` audits passed Dec 25, 2026                                                 |
| B ✅  | `tech-humanizer`: Stage B optimization completed on `work/tech-humanizer-clean` (section 3) | Ready for Stage D real trial and Stage E first release                                       |
| C ✅  | `architecture-diagram`: tuned and released in PR #95 (`dbb365f`)                            | Done; `skills.sh` audit passed Dec 25, 2026                                                  |
| D     | Real trials by the owner for `tech-humanizer` (Claude Code and Codex)                       | Owner reports no blocking problem                                                            |
| E     | Release `tech-humanizer` (section 2)                                                        | Verified snapshot is in `skills/`, installed once from GitHub, with `skills.sh` audit passed |

Not in this goal: `to-epic` (draft) and `meta-thinking` (internal, its effect against no skill is not measured).

## 1. Released skills (done)

- `homeostat` and `intent-modeling`: released in PR #91 (`0df75eb`), `skills.sh` audits passed Dec 25, 2026.
- `architecture-diagram`: released in PR #95 (`dbb365f`), `skills.sh` audit passed Dec 25, 2026.

## 2. Release `tech-humanizer`

After stages B and D, follow [`docs/REPOSITORY-STRUCTURE.md#release-sequence`](docs/REPOSITORY-STRUCTURE.md#release-sequence). `tech-humanizer` is a first release and needs its first-use README, license and security review. **The owner approves** the exact source commit and digest.

## 3. tech-humanizer

### Owner decisions (keep)

- Purpose: AI text reads as AI because every sentence carries the same weight and the output wears assistant habits. The skill re-shapes the text (main point leads, support steps back, redundancy goes) without losing information, then applies the user's evidenced voice.
- Music concepts stay in `research/`. In the skill each becomes an executable instruction in ASD-STE100 style.
- The total stays 31 cases. Rewrite cases have at least 50 words; memory and instruction cases and `team-message` may be short. Client email stays covered by long cases.
- References are human writing with a usable license, or text the owner supplied (`supplied_by`). Three emails of unknown origin were removed from the repository files; copies remain in ignored `evals/.local/case-design/` and must never be committed.
- **When a case does not move whatever the skill text says, report it to the owner and review the case together** (memory `report-no-signal-cases`).
- Generation stays at low reasoning. The owner runs the real Claude and Codex trials.
- Show content changes and wait for the go before a commit or PR. "Push to main" means PR, CI, squash merge.

### Current checkpoint (2026-12-28)

- **Stage B optimization completed on `work/tech-humanizer-clean`:**
  - **Neutral AB:** `28-21-1`.
  - **Universal invariants:** `10/10`.
  - **Drift suite:** `4/4 (100%)` on `S0 -> S4` (`incubator/tech-humanizer/evals/drift-suite.mjs`).
  - **Profile:** `v3` `concept + fact` profile integrated.
  - **Synthetic suite:** `suite.mjs` `87/93`, with `asd-ste100-explicit` now aligned to the silent `Strict STE` rule (no `ASD-STE100-inspired` header or label emitted).
- **Docs:** both `incubator/tech-humanizer/README.md` and `incubator/tech-humanizer/candidate/tech-humanizer/README.md` are humanized.
- **Open items in `cases.json` for owner review:**
  - `uncertainty-and-safety`: `pattern_example` check.
  - `doc-pipsi-readme` and `doc-q-design-tradeoffs`: literal source phrase checks.
  - `team-message`: `3/3` in both arms (no-signal case).

### Next

1. Stage D real trial (Claude Code and Codex).
2. Stage E first release following `docs/REPOSITORY-STRUCTURE.md#release-sequence` (owner approves exact source commit and digest).

## Git state

- Active checkout: `D:\Repos\skills` on `work/tech-humanizer-clean`.
- Do not drop `stash@{0}`, do not delete any `.local` directory, and leave excluded `confluence/` and `research/harness/formal-verification/` directories untouched. Keep `evals/.local/` and credentials out of commits.

## Working mode

The main session is orchestrator and verifier: delegate editing and execution to subagents and verify outputs. Make model calls only through the project evaluation commands. Integrate verified work through a PR, CI and squash merge only when the owner asks.
