# Handoff: tune four skills, then release them

Written 2026-12-14, updated 2026-12-16 (third session, worktree `../skills-architecture-diagram` on `work/architecture-diagram-placement`). Reply to the owner in Chinese; repository content stays in English. Resume with `carryon`. The long history of the tech-humanizer rounds is in `git show 26e56b3:HANDOFF.md`.

**Owner focus now (2026-12-16): improve `architecture-diagram` until its output reaches the baseline images in `incubator/architecture-diagram/evals/baseline/{a,b,02,c}/diagram.png`.** tech-humanizer may run in parallel but is not this session's work; do not change other skills now.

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

Read first: [the root-cause research note](research/diagrams/architecture-diagram/layout-root-cause-and-approaches-2026-12-16.md) and the context inventory below.

### Owner decisions (2026-12-16)

- Work order **1 → 2 → 3**: (1) spacing compaction, (2) the agent writes grid cells, (3) swing tuning of the agent-facing text. Step 1 images were shown; the owner judged the oracle comparison acceptable.
- **Swing tuning** (the owner's term): alternate `slim-context` ablation (cut a passage; keep the record so it can be reverted) with `writing-for-agents` rewording. A passage whose presence or absence changes nothing is either useless or badly worded: reword it once as a `reword-*` condition before deleting. Improve quality and tokens together.
- **Prune rule** (approved): delete a passage when, with it cut, none of the four scenes gets worse over 3 runs each, on the geometry metrics and the blind side-by-side judge.
- Relations or a constraint solver in the spec: only if clearly better than cells; otherwise do not add them (save tokens and time). Cells won so far.
- No new dependency in the skill package. Eval tooling bump approved: promptfoo 0.128.0, `@openai/codex-sdk` 0.172.0 (promptfoo 0.128 accepts `>=0.156.1 <0.173.0`; 0.156.1's CLI cannot call `gpt-6.1-terra` on this ChatGPT account).
- **Do not use Claude** for generation or review runs (owner, 2026-12-16). Run conditions with Codex `gpt-6.1-terra` only, and wait for the Codex quota when it runs out.

### Findings

- Root cause: the baseline composes by flows and roles (facing flows in B, egress back to Stripe in C, stores beside their users); crossings, straight edges and compactness follow from that. The lane grid could not express it, and no graph algorithm infers it.
- Oracle (baseline cells through our pixel stage and router): C 0 crossings and 17/27 straight edges. Placement is most of the gap; spacing was the rest.
- Terra writing cells (probe via `codex exec`, not an eval score): C 0 errors, 0 crossings, the baseline's composition; A 0/0; 02 0 crossings but 784 × 2400 (guidance then lacked "wider than tall"); B 5 crossings (Key Vault and Application Insights put on the bottom row).
- Compaction on oracle cells: C 2272 → 1792 tall, B 1280 → 1040, A 1152 → 1056, all 0 crossings. The C oracle stays 1792 wide only because converting baseline coordinates to cells made 12 columns.
- First Codex eval through `npm run eval:scenario` on the old lane package: A scored 7 (baseline 7); B, 02 and C hit the Codex usage limit.

### State of the branch (uncommitted on top of `bf177f3`)

- `scripts/cell-layout.mjs` (new): cells → geometry with content-sized gaps (rows 24, columns 16; labelled links get label room; dashed links ≥ 96 incl. links ending on a boundary outline).
- `scripts/ortho-layout.mjs`: `layoutDiagram` and the lane logic in `buildHierarchy` deleted; nodes carry `c`/`r` from `cell`. `scripts/optimize-placement.mjs` and `--no-optimize` deleted.
- `scripts/compile.mjs`: schema `cell: [col, row]`; `--validate` adds `INVALID_CELL`, `DUPLICATE_CELL`, `EMPTY_BOUNDARY`, `BOUNDARY_NOT_RECTANGLE`, `BOUNDARY_OVERLAP`; compiling validates first; `process.exit()` removed from the CLI (piped `--schema` output was cut at 512 bytes). `find-icon.mjs` `--presets`/`--preset` still exit early (short output; not fixed).
- `SKILL.md` and `references/composition.md` (**Place cells**): cell contract and the probe's composition guidance plus "wider than tall".
- Tests updated in `incubator/architecture-diagram/evals/candidate.test.mjs`. `npm run check` passed: 442/442 tests, 42/42 synthetic.
- Not done: fan-out connectors from one node onto several sides (C's Storefront `e5` bends twice).

### Next steps

1. Run **condition A** in this worktree (`52e8a25`): `EVAL_CODEX_MODEL=gpt-6.1-terra npm run eval:scenario -- --skill architecture-diagram --agent codex --repeat 3`; record scores, geometry (`evals/.local/prototype-growth/metrics.mjs` on each run's `work/diagram.drawio`), tokens; build side-by-side images against the baseline. The Codex quota may need several windows; accumulate runs per condition.
2. Run **condition B** the same way in worktree `../skills-arch-swing-b` (branch `work/architecture-diagram-swing-b`, commit `e986a96`: round 1 enforce and prune, 4,798 tokens). Apply the prune rule; fill the table in `incubator/architecture-diagram/evaluation.md`. If B holds, rebase it onto this branch; if not, revert the cuts that caused the loss.
3. Swing rounds 2+: ablate one judgment passage at a time (J1…J10 in the inventory); no effect → `reword-*` once → delete if still no effect.
4. Fan-out ports, then the owner judges the final images; PR only when the owner asks.

### Context inventory (2026-12-16)

Agent-facing text: `SKILL.md` 7,428 bytes plus references (composition 3,994, cloud-conventions 3,909, relationships 3,497, notation 3,120, drawio 2,229, design-system 1,419); `skill:check` 1,395 / 5,593 tokens.

- Cache (delete): notation stroke/arrowhead and Key placement; design-system hex palette, Z-depth and 16-unit snap; drawio icon sizing and embedding; composition's "compile handles".
- Already enforced (delete prose after confirming a failing test): forbidden symbols, flattened boundary names, actors in boundaries, verbs in captions, store → reader (partial), width ≤ 1400, cell rules.
- Duplicates (merge to one source): nested boundaries ×3, repeated/standby ×4, network path through hops ×3, find-icon usage ×4, never read `.mjs` ×2, page shape ×2, 3×3 role grid vs Place cells bands vs Blur Test axes.
- Judgment to ablate: J1 Place cells bullets, J2 role grid, J3 Blur Test, J4 facts/inferences, J5 per-cloud hierarchies, J6 fold levels, J7 engineering review, J8 relationship tables, J9 label rules, J10 split the view.
- Load-bearing (remove only on evidence): the responsibility table; never read `.mjs`/catalog; fix errors via spec, never by deleting or moving nodes out of boundaries (#87); never invent exposure; render and inspect every PNG; corner markers and WCAG (owner standards 2026-11-06).

**Aids (git-ignored, `evals/.local/prototype-growth/`):** `grow2.mjs` (prototype with `ORACLE=<cells.json>`), `fit2.sh`, `metrics.mjs` / `layers.mjs` / `pitch.mjs` (geometry), `agent-cells-prompt.md` (the Terra probe), `*.oracle-cells.json`, `*.agent-cells.json`, comparison PNGs. Rendering: `node scripts/render.mjs` works here (pinned viewer in `~/.cache/architecture-diagram/`). Image composites: `/tmp/pilvenv` Pillow venv (recreate with `python3 -m venv` + `pip install pillow`).

**Constraints (keep):** zero npm dependencies in the skill package; open-world; the owner's view of side-by-side images is the final gate.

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

- `origin/main` at `fa44b14` (#89 handoff). This session's work: worktree `../skills-architecture-diagram`, branch `work/architecture-diagram-placement` (`bf177f3` placement search, `52e8a25` cell cutover with tooling bump, research note and handoff; not pushed). Worktree `../skills-arch-swing-b`, branch `work/architecture-diagram-swing-b` at `e986a96` (condition B, from `52e8a25`; own `node_modules` from `npm ci`).
- Original checkout `skills/` is on a clean `main` at `origin/main`. `confluence/` and `research/harness/formal-verification/` exist there only locally; `.git/info/exclude` ignores both (owner, 2026-12-16: never commit them). The research note links to the local Confluence copies.
- The empty tech-humanizer worktree and branch were removed. Finding kept for stage B: remote `work/tech-humanizer-trial` (`5f4b8bb`) holds only the 12-path package delta (valid under `skills-ref`); final cases/suite and the 60/93 run are not recoverable without the stash, which this environment does not have.
- Local branch `work/diagram-professional-layout` predates this session; it was not inspected or changed.
- NVIDIA reachable here (`npm run eval:nvidia`, key in `skills/.env.evaluation`).

## Working mode

The assistant orchestrates and verifies; use `reviewer` subagents for independent review of non-trivial diffs (`task`-agent models may be denied by the Copilot plan; `scout` and `reviewer` worked). The owner wants complete results: fix what checks and images reveal yourself, then show final side-by-side images; no zips or extra packaging. Herdr is not available in this environment (`HERDR_ENV` unset). Codex runs use the ChatGPT account quota, which hit its limit on 2026-12-16 (reset 17:52 local). Model calls share one NVIDIA schedule (`evals/.local/nvidia-rate.json`). Integrate verified work through PR -> CI -> squash merge only when the owner asks.
