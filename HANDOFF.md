# Handoff: tune four skills, then release them

Written 2026-12-14, updated 2026-12-16 after PR #88 (`e7cb3f7`). Reply to the owner in Chinese; repository content stays in English. Resume with `carryon`. The long history of the tech-humanizer rounds is in `git show 26e56b3:HANDOFF.md`.

## Goal and order of work (owner, 2026-12-15)

**Goal: tune `homeostat`, `intent-modeling`, `tech-humanizer` and `architecture-diagram`, then release all four.** Do the stages in order; each ends at its **done when**.

| Stage  | Work                                                                                                      | Done when                                                                                        |
| ------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A ✅   | `homeostat` and `intent-modeling`: paired runs and fixes, merged in #85 and #86 (section 1)               | Done 2026-12-15                                                                                  |
| B next | `tech-humanizer`: bring the final text and cases to a clean branch (section 4)                            | The owner has decided on the fixed-phrase checks, and one full run of the final text is recorded |
| C      | `architecture-diagram`: one change at a time, each judged by the owner on side-by-side images (section 2) | The owner accepts the images of the released text, or of each change                             |
| D      | Real trials by the owner, with the trial branches, while A to C run                                       | The owner reports no blocking problem for each skill                                             |
| E      | Release the four skills (section 3)                                                                       | Four verified snapshots are in `skills/`, installed once from GitHub, with the audits recorded   |

Not in this goal: `to-epic` (draft) and `meta-thinking` (internal, its effect against no skill is not measured).

## 1. homeostat and intent-modeling: done

- On `main`: plan 0015 and the naming rules (#85), the narrowed homeostat rules and the reverted intent verdict rule (#86). Results are in both `evaluation.md` files: homeostat work suite 82/99 against 67/99 for the old text, routing 37/45; intent-modeling change suite 71/96 (no skill 28/96) with fewer questions, verify suite 36/46 (no skill 7/46).
- Do not tune the link wording again without a new failure: five runs settled it.
- Still weak: homeostat `recurring-to-proposed` and `problem-and-failing-check`; intent-modeling `g-pivot-on-saved-model`, `f-constraint-resolves-obstacle` and `internal-plain-http`.
- **The owner runs** the Claude Code and Codex trials (stage D): homeostat alone, intent-modeling alone, both in either order. Check that an agent searches for and updates every reference of a change, and that INTENT is confirmed once.

## 2. architecture-diagram

**Landed on `main` at `e7cb3f7` (PR #88, 2026-12-16):**

- Unified Draw.io Diagram Design System (`scripts/design-tokens.mjs`, `references/design-system.md`): 16px spatial grid, `h1`–`caption` type scale, WCAG 2.2 AA palette, fixed 8px corners on logical groups, Blur Test + invisible alignment rails, prose-on-canvas anti-pattern.
- 100% zero-dependency 2D orthogonal layout & visibility-grid A* compiler (`scripts/compile.mjs`, `scripts/ortho-layout.mjs`): Sugiyama Barycenter crossing minimization, Brandes–Köpf L2 hub centering, `>= 16px` perpendicular arrow stubs, fallback box auto-sizing, and recursive AABB boundary/node collision separation.
- Agent-Aware Seams: `find-icon.mjs --batch` (prefix/plural normalization), `compile.mjs --schema` and `--validate` (`did_you_mean`, `MISSING_SERVICE_ICON`, `REDUNDANT_VERB_IN_NODE`, `FLATTENED_BOUNDARY`, `ACTOR_INSIDE_BOUNDARY`).
- Slimmed `SKILL.md` + 6 `references/*.md` from `10,937` to **`5,142` tokens (-53%)**. `npm run check` PASS (438/438 tests, 42/42 synthetic replay, 0 dependency violations).
- Autonomous `gpt-6-luna` blind-judge baseline (`gpt-6.2-sol` side-by-side vs Claude Baseline `88.5`): mean **`70.8`** (`a: 76 vs 94`, `b: 74 vs 86`, `02: 72 vs 88`, `c: 61 vs 86`), up from ~20–30 unusable before the compiler.

**Diagnosed root causes & standard algorithms (keep context; do not regress to ad-hoc patches):**

- **Abstraction boundary (why hand-written XML failed):** LLMs are poor 2D pixel/routing calculators; adding stricter `check-layout.mjs` errors caused whack-a-mole XML edits that destroyed layouts (#87: owner `80 -> 40`). Solved by decoupling declarative `spec.json` (LLM) from deterministic `compile.mjs` + `ortho-layout.mjs` (code) + self-describing Agent-Aware Seams (`--schema`, `--validate` with `did_you_mean`, `find-icon.mjs --batch`).
- **Algorithms already in `ortho-layout.mjs` (`e7cb3f7`):**
  - _Sugiyama Barycenter + adjacent-exchange_ (vertical ordering within columns; eliminated 4 EKS crossings in `c`).
  - _Brandes–Köpf L2 quadratic hub centering_ (minimizes variance $\sum \Delta y^2$ rather than L1 mean distance so fan-out hubs center symmetrically).
  - _Simplified `libavoid` orthogonal visibility-grid A\* router_ (bend/crossing/border-graze weighted cost, track reservation, `>= 16px` perpendicular entry/exit stubs eliminating folded arrowheads).
  - _Game-engine AABB rigid-body collision separation_ (recursive sibling boundary separation, cross-boundary node non-overlap, `boundary: null` push-out, auto-sized fallback boxes, fixed `8px` logical corners via `absoluteArcSize=1;arcSize=8`).
- **Remaining layout/crossing root causes & algorithms to finish next:**
  - _Suboptimal LLM `col`/`lane` slots & naive AABB push-out_ (autonomous Luna `b` had `19 checks` because `Azure DevOps` pushed top-right and slashed through 8 edges while `Conversation store` sat stranded at col 3; `c` stretched tall and skinny): solve with **`optimizeLayout2D`** (horizontal + vertical Barycenter & crossing-aware **2-Opt node swap** minimizing `crossings * 1000 + L2_squared_distance`), **global iterative L2 variance centering**, **proximity- & aspect-ratio-aware AABB external placement**, plus **VLSI Pin Assignment** (side selection + monotonic port ordering) and **Rip-up & Reroute** for residual crossings.
  - _Small-model semantic omissions_ (the `-17.7` gap vs Baseline: dropped `Staff`/EKS/Subnets, `Subscription` inside `Region`, reversed `ECR`/`SQS` pull arrows): solve via `--validate` checks and a source-entity completeness step, not by bloating prose.
  - _Future high-value algorithms (optional)_: orthogonal bus/Steiner fan-out routing; aspect-ratio-aware row/col/`2×2` packing; `--orientation portrait|landscape`.
  - _Judge discipline_: single-image LLM scoring lacked anchor and inverted #87; use **blind side-by-side `gpt-6.2-sol` Judge** + `check-layout.mjs` as autonomous pre-screen before asking the owner to inspect.

**Owner's North Star & Next Steps (in order):**

1. **Finish 2D layout crossing/balance upgrade in `ortho-layout.mjs`** (in progress in `D:\Repos\skills-arch-tuning` on `scripts/ortho-layout.mjs`): `optimizeLayout2D` (horizontal + vertical Barycenter & 2-Opt node swap), full iterative L2 hub centering, proximity-aware AABB external placement, and (if crossings remain) Pin Assignment / Rip-up & Reroute. Self-verify autonomously with `check-layout.mjs` + `gpt-6.2-sol` blind Judge before presenting to the owner, then PR + squash-merge to `main`.
2. **Close small-model semantic gaps**: add `--validate` cloud-hierarchy inversion check (e.g., `Subscription` inside `Region`), extend pull/poll reverse-arrow check to `ECR`/`SQS`, and add source-entity completeness verification so lightweight models stop dropping actors/endpoints/boundaries.
3. **NVIDIA-as-New-Baseline**: test free NVIDIA models (`z-ai/glm-5.3-flash`, `nemotron-3-ultra`) via `npm run eval:*` (using `work/nvidia-scenario-runner`, sharing `evals/.local/nvidia-rate.json`) generating `spec.json` -> `compile.mjs` -> PNG, aiming to match Claude Baseline and establish a new reproducible baseline without the Codex exception.
4. **Release snapshot**: after final `main` merge, stage `skills/architecture-diagram/` via `npm run skill:publication -- stage architecture-diagram <main-commit>` per `docs/REPOSITORY-STRUCTURE.md#release-sequence` (owner approves exact commit + SHA-256 digest). Open before release: Azure and Google Cloud icon grants and Jenkins attribution.

**Constraints (keep):** 100% zero external npm dependencies in the skill package; stay open-world (no rigid `depth 1/2/3` platform lock-in); **the owner's view of side-by-side images remains the final gate** (with `gpt-6.2-sol` blind side-by-side Judge as autonomous pre-screen).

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

- `origin/main` at `e7cb3f7` (#88, `architecture-diagram` design system + ortho compiler + agent-aware seams).
- Main worktree `D:\Repos\skills` is on `work/handoff-stage-b` (parent `16a44ce`) with updated `HANDOFF.md` uncommitted; rebase/pull `origin/main` (`e7cb3f7`) before committing `HANDOFF.md`.
- Worktree `D:\Repos\skills-arch-tuning` (`work/architecture-diagram-tuning`, merged as `e7cb3f7`) has in-progress `ortho-layout.mjs` 2D layout optimization edits from `2D Global Layout Optimizer` (`pro`); rebase onto `origin/main` (`e7cb3f7`) before opening the next PR.
- Detached worktree `D:\Repos\skills-th-eval` (`work/tech-humanizer-rework` + `stash@{0}`, junctions for `node_modules` and `evals/.local`): used for the completed `model-2026-12-15T04-24-13-642Z.json` NVIDIA run; remove junctions (not targets!) before removing this worktree.
- Local only: `work/tech-humanizer-rework` (`f6c6b1a`) with `stash@{0}` ("tech-humanizer final text after the 2026-12-15 evaluation"); for stage B make a new branch from `origin/main`, bring over the package, cases and suite, and check for removed emails before pushing.
- Remote `work/tech-humanizer-trial`: package only, for trials; delete it after stage B lands.
- Local only, not in Git: run results and prototypes in `evals/.local/` (`arch-gen-luna/`, `arch-gen-test/`, `arch-r2-luna-s02/`, `model-2026-12-15T04-24-13-642Z.json`), and `.claude/settings.local.json`.

## Working mode

The assistant orchestrates and verifies; default subagent executor is `flash` (Hydrogen), with `pro` for deep architecture/algorithm work. For Codex tasks on Herdr, ALWAYS open a **visible foreground interactive pane** via `herdr-app do pane.split` (never hidden background jobs): `gpt-6.2-sol` = Orchestrator/Verifier/Judge, `gpt-6-luna` = Executor. Model calls share one NVIDIA schedule (`evals/.local/nvidia-rate.json`). Integrate each verified step into `main` (PR -> CI -> squash merge) and keep `HANDOFF.md` ready at all times.
