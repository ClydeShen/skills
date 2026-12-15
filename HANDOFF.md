# Handoff: tune four skills, then release them

Written 2026-12-14, plan updated 2026-12-15. Reply to the owner in Chinese; repository content stays in English. Resume with `carryon`. The long history of the tech-humanizer rounds is in `git show 26e56b3:HANDOFF.md`.

## Goal and order of work (owner, 2026-12-15)

**Goal: tune `homeostat`, `intent-modeling`, `tech-humanizer` and `architecture-diagram`, then release all four.** Do the stages in order; each ends at its **done when**.

| Stage | Work                                                                                                                                 | Done when                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A     | `homeostat` and `intent-modeling`: finish the paired runs, fix what the failed answers show, run the changed cases again (section 1) | No stable case is lost against the old text, and the results are in both `evaluation.md` files   |
| B     | `tech-humanizer`: bring the final text and cases to a clean branch (section 4)                                                       | The owner has decided on the fixed-phrase checks, and one full run of the final text is recorded |
| C     | `architecture-diagram`: remove conflicts and repeats, build the NVIDIA runner, then run the ablations (section 2)                    | No scenario is below its line, each cut has a verdict, and the owner has reviewed the images     |
| D     | Real trials by the owner, with the trial branches, while A to C run                                                                  | The owner reports no blocking problem for each skill                                             |
| E     | Release the four skills (section 3)                                                                                                  | Four verified snapshots are in `skills/`, installed once from GitHub, with the audits recorded   |

Not in this goal: `to-epic` (draft) and `meta-thinking` (internal, its effect against no skill is not measured).

## 1. Plan 0015 and names: implemented, in a PR

- Branch `work/linked-intents`, on `origin/main` at `e690001`. The plan's section "Result, 2026-12-14" says what was built and where it differs from the proposal. The evidence is in the two `evaluation.md` files.
- The owner approved the commit and the PR on 2026-12-14, and the swap of the change case `p-angry-user-demands-agreement` for the flat-model case, which is done. **The owner decides** the merge.
- **The owner runs** the Claude Code and Codex trials, in the three modes of the plan: homeostat alone, intent-modeling alone, both in either order.
- Do not tune the link wording again without a new failure: five runs settled it.
- **Also on this branch: names and places in homeostat** (owner, 2026-12-14). Folders, paths, files and identifiers are designed as one vocabulary: down to find the place, across to find each reference. The rules are in `assets/naming.md`; the result and what was dropped are in homeostat's `evaluation.md`. The owner's trial should check that an agent really searches for and updates every reference.
- **Stage A is measured** (2026-12-15). Homeostat's work suite: 82/99 against 67/99 for the old text; routing 37/45. intent-modeling: change suite 71/96 (no skill 28/96) with fewer questions; verify suite 36/46 (no skill 7/46). Details are in both `evaluation.md` files.

## 2. architecture-diagram

The review of 2026-12-11 and its tuning plan stopped for tech-humanizer. Only the text size is fixed so far. Use the standing loop: fix with writing-for-agents, measure with slim-context `cut-*` conditions, judge paired. The owner calls this the mutation test.

Last Claude run (2026-12-11, Sonnet, 4 scenarios × 2): 7.5, 6.75, 6.5, 6.25. **Azure is below its line of 7.0**; two others are on their line.

1. **Remove conflicts.** No model run is needed to start.
   - Standby region: `notation.md` says to draw an identical structure once, labeled "Standby: same stack"; `relationships.md` says to draw the same icons in their own boundary with a dashed line between them. Reviewers found incomplete standby regions.
   - Dashed lines stand for secrets, telemetry, deployment and DNS, while the key has one row, "supporting flow". An AWS Region outline is dashed too.
   - The key does not say what an arrowhead or a step number means.
2. **Remove repeats.** The check and inspect parts of `SKILL.md` overlap `composition.md` and `notation.md`, and rules that `check-layout.mjs` decides are also in the text. Keep one full text for each.
3. **Build the runner:** `--agent nvidia` in `evals/scenario-suite.mjs`, a minimal tool loop on the skill's configured generation model, with its configured image judge. It must install a different package text for each condition. Check the loop and the judge `mistral-large-4` on one case; as a text judge it hung for 5 to 15 minutes.
4. **Set the baseline:** 4 scenarios × 2 on the published text. **The owner sets** it; the Claude baseline (`f7b7537`) is not comparable.
5. **Ablate by large section, not by sentence.** Four scenarios with about one point of noise show large effects only, so also compare script counts: layout errors, small text, crossings, missing steps. A cut without evidence of harm is recorded as "unproven harmless".
6. **The owner reviews the images** for each change of notation.
7. Update `incubator/architecture-diagram/HANDOFF.md`, which is dated 2026-11-11.

Open before the release: the Azure and Google Cloud icon grants and the Jenkins attribution, listed in `incubator/architecture-diagram/evaluation.md`. Not in this round unless the owner asks: the consumer icon libraries of PR #45.

## 3. Release the four skills

After stages A to D, by `docs/REPOSITORY-STRUCTURE.md#release-sequence`. `homeostat`, `intent-modeling` and `architecture-diagram` are new versions of released skills; `tech-humanizer` is a first release and needs its first-use README, license and security review. **The owner approves** each source commit and digest.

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

### Next

1. **The owner decides** on the relaxed checks. They are written in `evals/.local/case-design/rescore.mjs` and not applied to `cases.json`: accept "a business day"; drop the bans on "put the severity in perspective", "where I land", "correct as it stands", "two faces" and "genuinely"; ban "underlying principle" only as a heading; accept any wording of the two certificate sentences that keeps their force. Also state in the `project-terminology` rubric that "personal voice" means the saved user profile, not the reply.
2. Review the six 0/3 cases and the two always-passing ones with the owner.
3. Then step 3. Run `npm run check` first.

Tools in the ignored `evals/.local/case-design/`: `table.mjs <run> table`, `table.mjs <run> candidate <case...>` (failure reasons), `show.mjs <run> <case>#<arm>#<repeat>` (answers), `rescore.mjs <run>`. `evals/.local/step2-snapshot/` holds the files of the step 2 run.

## Git state

- `work/linked-intents` is the current branch: `e690001`, `91d0f27` and the commit that holds this file, plan 0015 and the naming rules. Pushed, with an open PR to `main`. The working tree is clean after that commit.
- `work/tech-humanizer-rework` (`f6c6b1a`) holds all tech-humanizer work, merged with `origin/main`. Nothing is uncommitted. Its commit `e2206fd` is a checkpoint of the skill rewrite (round 6 text), the redesigned cases and the calibration: **the owner has not approved the skill text yet**. It is **local only**; `origin/work/tech-humanizer-rework` is an old copy from before a rebase. Switch to this branch for item 4. This file replaces the older `HANDOFF.md` there.
- Merged branches and the extra worktree are removed. No stash.
- Local only, not in Git: run results and tools in `evals/.local/`, and the status line hook in `.claude/settings.local.json`, which runs `evals/.local/eval-slot.mjs`.

## Working mode

Opus plans and verifies. Use subagents only when the owner asks. Report briefly. During a long run, set a timer that reports progress in one line, and do not edit case, suite or skill files.
