# Handoff: tune four skills, then release them

Updated 2026-12-25 to record the `architecture-diagram` release (PR #95) and shift focus to `tech-humanizer` (Stage B). The other skill notes are from 2026-12-16 to 2026-12-24. Reply to the owner in Chinese and keep repository content in English. Resume with `carryon`. The long history of the tech-humanizer rounds is in `git show 26e56b3:HANDOFF.md`.

**Active focus: `tech-humanizer` (Stage B) on `work/tech-humanizer-rework`.** `homeostat` and `intent-modeling` were already released in PR #91 (`0df75eb`), and `architecture-diagram` was released in PR #95 (`dbb365f`) with all three `skills.sh` audits passing on Dec 25, 2026, 09:01 AM. Preserve untracked files, other skills, `stash@{0}`, and published snapshots.

## Goal and order of work (owner, 2026-12-15)

**Tune `homeostat`, `intent-modeling`, `tech-humanizer` and `architecture-diagram`, then release all four.** `homeostat`, `intent-modeling`, and `architecture-diagram` are released; **`tech-humanizer` (Stage B)** is now the active focus, followed by its Stage E release.

| Stage | Work                                                                                                             | Done when                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A ✅  | `homeostat` and `intent-modeling`: paired runs and fixes, merged in #85 and #86; released in PR #91 (`0df75eb`)  | Done 2026-12-15; released in PR #91                                                              |
| B ▶   | **`tech-humanizer` (active focus)**: bring the final text and cases to a clean branch (section 4)                | The owner has decided on the fixed-phrase checks, and one full run of the final text is recorded |
| C ✅  | `architecture-diagram`: generalized icon rule, routing fixes, sealed test, and `cand-final` baseline (section 2) | Done 2026-12-24; released in PR #95 (`dbb365f`)                                                  |
| D     | Real trials by the owner, with the trial branches, while A to C run                                              | The owner reports no blocking problem for each skill                                             |
| E     | Release the four skills (section 3): 3/4 released (`homeostat`, `intent-modeling`, `architecture-diagram`)       | Four verified snapshots are in `skills/`, installed once from GitHub, with the audits recorded   |

Not in this goal: `to-epic` (draft) and `meta-thinking` (internal, its effect against no skill is not measured).

## 1. homeostat and intent-modeling: done

- On `main`: plan 0015 and the naming rules (#85), the narrowed homeostat rules and the reverted intent verdict rule (#86). Results are in both `evaluation.md` files: homeostat work suite 82/99 against 67/99 for the old text, routing 37/45; intent-modeling change suite 71/96 (no skill 28/96) with fewer questions, verify suite 36/46 (no skill 7/46).
- Do not tune the link wording again without a new failure: five runs settled it.
- Still weak: homeostat `recurring-to-proposed` and `problem-and-failing-check`; intent-modeling `g-pivot-on-saved-model`, `f-constraint-resolves-obstacle` and `internal-plain-http`.
- **The owner runs** the Claude Code and Codex trials (stage D): homeostat alone, intent-modeling alone, both in either order. Check that an agent searches for and updates every reference of a change, and that INTENT is confirmed once.

## 2. architecture-diagram

Follow [the skill handoff](incubator/architecture-diagram/HANDOFF.md#next-steps).

- **Sealed test (`held-3`, `held-4`) completed:** `composedSetting` failed `cameOutClean` on both (`held-3`: 5 crossings / 33 bends / 1 error / `dropped: 1`; `held-4`: `turnedAway: 1`) and fell back to standard search.
- **Owner decisions (2026-12-23/24):**
  - Accepted the generalized changes only (now in `incubator/architecture-diagram/candidate/architecture-diagram/scripts/` with tests in `evals/platform-icons.test.mjs` and `evals/icon-resolution.test.mjs`): icon rule (`withPlatformIcons`, `redrawnWithPlatformIcons`, `keptBoxes` reversion on added crossings/bends/10px proximity/errors), `WALL_RAIL` group side ports, `levelSide` even slots, and `confirm(best.xml, best)` inspect fallback.
  - Dropped `compose.mjs`, `roles.mjs`, `port-plan.mjs`, and `composedSetting` + `fansFirst` (only helped `azure-knowledge`, did not generalize across 3+ scenarios).
  - Accepted the final `cand-final` output (`aws-orders` 0/13/2 vs 0/15/3, 20 of 22 seeds identical to `comp0`) as the new baseline for algorithmic diagram generation.
  - Before Stage E release replaces the initially published version's examples (`incubator/architecture-diagram/examples/`, referenced by `skills/architecture-diagram/README.md`), archive a copy of the initially published version's diagrams (`.drawio` and `.png`) as a permanent reference for future algorithm/skill optimization.
- **Released in PR #95 (2026-12-25):** merged `dbb365f2bf402853335b219319c19b388e8e6267`, source commit `8fe21fcc0ea5475e424221638c44f1687b23e3dd` (sandboxed Chromium renderer from PR #94), snapshot digest `a1beaec17217afbd9a0ac17b48758d37e28648066d8676967b67465f00b048fb`. Installed from GitHub with `NODE_USE_ENV_PROXY=1` (exit 0). All three `skills.sh` audits refreshed on Dec 25, 2026, 09:01 AM and pass: Snyk (`Pass`, risk `LOW`, no issues detected), Socket (`Pass`), and Gen Agent Trust Hub (`Pass`, risk `SAFE`). See [`incubator/architecture-diagram/evaluation.md`](incubator/architecture-diagram/evaluation.md#release-record-pr-95-2026-12-25).

## 3. Release the four skills

After stages A to D, by `docs/REPOSITORY-STRUCTURE.md#release-sequence`. `homeostat` and `intent-modeling` were released in PR #91 (`0df75eb`), and `architecture-diagram` was released in PR #95 (`dbb365f`). `tech-humanizer` is a first release and needs its first-use README, license and security review. **The owner approves** each source commit and digest.

## 4. tech-humanizer

### Owner decisions (keep)

- Purpose: AI text reads as AI because every sentence carries the same weight and the output wears assistant habits. The skill re-shapes the text (main point leads, support steps back, redundancy goes) without losing information, then applies the user's evidenced voice.
- Music concepts stay in `research/`. In the skill each becomes an executable instruction in ASD-STE100 style.
- The total stays 31 cases. Rewrite cases have at least 50 words; memory and instruction cases and `team-message` may be short. Client email stays covered by long cases.
- References are human writing with a usable license, or text the owner supplied (`supplied_by`). Three emails of unknown origin were removed from the repository files. Copies remain in the ignored `evals/.local/case-design/`; never commit them.
- **When a case does not move whatever the skill text says, report it to the owner and review the case together** (memory `report-no-signal-cases`).
- Generation stays at low reasoning. The owner runs the real Claude and Codex trials.
- Show content changes and wait for the go before a commit or PR. "Push to main" means PR, CI, squash merge.

### Controlled order of the evaluation (owner agreed, 2026-12-14)

Change one variable at a time. A change to a case, rubric, check, judge or harness voids old scores and returns to step 1. Compare arms only inside one run.

| Step | Only this changes                                                             | State                                   |
| ---- | ----------------------------------------------------------------------------- | --------------------------------------- |
| 1    | Answers of known quality, to calibrate the judge                              | Done                                    |
| 2    | Skill or no skill, to see which cases show the skill's effect                 | Run done; decisions open                |
| 3    | Nothing: freeze cases and judge, record the baseline                          | Next                                    |
| 4    | Core idea: weight first, old `intent-and-rhythm` (`7ef02bf`), or intent first | Arms not written                        |
| 5    | Loaded files: full or `slim`                                                  | `slim` is in `ABLATIONS`                |
| 6    | One rule at a time                                                            | Split `slim-rules` into its three rules |
| 7    | The model: real Claude and Codex, by the owner                                |                                         |

Scores before 2026-12-14, such as 64/93, are not comparable with the new cases.

### Results

- Step 1, runs `model-2026-12-13T23-32-29-432Z-1c1dd8` (126 units) and `model-2026-12-14T01-01-07-564Z-1d3ae0` (42 units, after three rubrics were tightened): good answers accepted 59/60, bad answers rejected 59/66, then 42/42. Seven memory and instruction cases have no calibration answers.
- Step 2, run `model-2026-12-14T01-25-34-903Z-bf1337` (`--prompt candidate,no-skill --repeat 3 --cache off`, 0 errors): with the skill 54/93, without it 17/93. With the relaxed checks below, scored again on the saved answers: 62/93 against 17/93.
- Both arms at 0/3 after the relaxed checks: `email-destination-market-position`, `client-email-integration-questions`, `client-email-project-status`, `doc-pipsi-readme`, `uncertainty-and-safety`, `asd-ste100-explicit`. The causes are mostly the skill, not the cases:
  - The skill patches sentences and does not move or re-shape content. In `doc-pipsi-readme` the notice that the project is no longer maintained stays last in 3/3. The client emails keep the equation rows and the repeated "Activity" label.
  - It loses certainty: "may fail" goes in 3/3 of `uncertainty-and-safety`, "usually" in `doc-browserify-ignore` (1/3 with the skill, 3/3 without it), "almost certainly" in two of three `doc-pipsi-readme` answers.
  - `asd-ste100-explicit` omits the "ASD-STE100-inspired" label, because Output 1 in `SKILL.md` (only the text) beats `references/asd-ste100.md`. An exception is proposed.
- No difference because both arms pass 3/3: `personal-punctuation`, `flat-reference-stays-flat`.
- The judge passed some real losses that only the program checks caught: the dropped "may", the dropped lesson in `incident-summary`, the dropped plain-text denial in `legitimate-passive`.

### Round of 2026-12-15 (text not yet on a branch)

Fixes: order the whole text first, move a decision-changing notice under the title; protect doubt words with their verb ("may time out if" is not "times out when") and safety lines word for word; rewrite list rows that repeat a label or chain symbols (examples in `SKILL.md` Rewrite step 6); the ASD-STE100 label and numbered steps; leave clean human text unchanged; one short sentence after a saved preference, and a sample goes to `candidates`.

- Full run, old text (`HEAD` of the rework branch) against the first fixed text: 53/93 against 57/93 (`model-2026-12-14T12-59-17-978Z`). Judge-only passes: old 69, final round 74.
- Final text full NVIDIA run (`model-2026-12-15T04-24-13-642Z.json`, `candidate,no-skill --repeat 3 --cache off --auto-retry-errors 2`, 0 timeouts, 0 errors, unrelaxed checks): **`candidate` 60/93 (65%)** (`behavior 64/93`, `quality judge 76/93`, new all-time high!) vs **`no-skill` 16/93 (17%)** (`behavior 20/93`, `quality 52/93`).
- Final text, targeted reruns: 15/15 on preference and sample cases; `uncertainty-and-safety` 3/3, `asd-ste100-explicit` 3/3 in one rerun.
- Still 0/3 after the fixes: `doc-pipsi-readme` (notice placement and fixed-phrase check "in that order"), `client-email-integration-questions` (equation rows kept). Several cases fail only on fixed phrases while the judge passes them.
- **Where the text is:** `git stash list` on this repo, entry "tech-humanizer final text after the 2026-12-15 evaluation", made on `work/tech-humanizer-rework`. The package alone is on the remote branch `work/tech-humanizer-trial` for the owner's trial; do not push the rework branch, whose history may hold the removed emails.

### Next

1. **The owner decides** on the relaxed checks. They are written in `evals/.local/case-design/rescore.mjs` and not applied to `cases.json`: accept "a business day"; drop the bans on "put the severity in perspective", "where I land", "correct as it stands", "two faces" and "genuinely"; ban "underlying principle" only as a heading; accept any wording of the two certificate sentences that keeps their force. Also state in the `project-terminology` rubric that "personal voice" means the saved user profile, not the reply.
2. Review the six 0/3 cases and the two always-passing ones with the owner.
3. Then step 3. Run `npm run check` first.

Tools in the ignored `evals/.local/case-design/`: `table.mjs <run> table`, `table.mjs <run> candidate <case...>` (failure reasons), `show.mjs <run> <case>#<arm>#<repeat>` (answers), `rescore.mjs <run>`. `evals/.local/step2-snapshot/` holds the files of the step 2 run.

## Git state

- The active checkout is `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `da8f2d8`. Nothing is uncommitted after that commit.
- The former grid placement work was merged in #90. On 2026-12-22 the owner had all other worktrees removed; the unsaved edits of two are in `evals/.local/worktree-patches/`, and the swing experiment remains only as branch `work/architecture-diagram-swing-b`. Leave the owner's excluded `confluence/` and `research/harness/formal-verification/` directories untouched. Keep `evals/.local/` and credentials out of commits.
- The empty tech-humanizer worktree and branch were removed. Finding kept for stage B: remote `work/tech-humanizer-trial` (`5f4b8bb`) holds only the 12-path package delta (valid under `skills-ref`); final cases/suite and the 60/93 run are not recoverable without the stash. The stash is present in this checkout (`stash@{0}` on 2026-12-22): do not drop it.
- See the active skill handoff for the latest NVIDIA trials and limits.

## Working mode

The main session is orchestrator and verifier: it does not run drawings or edit content itself, and gives both to subagents. Show the owner side-by-side images for each change of a drawing. Make model calls only through the project evaluation commands. Integrate verified work through a PR, CI and squash merge only when the owner asks.
