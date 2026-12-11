# Handoff: tech-humanizer (next session); architecture-diagram paused

Written 2026-12-12. Reply to the owner in Chinese; repository content stays in English. Resume with `carryon`.

## Read first

1. Memory `tech-humanizer-intent-level-rework` (items 0–10, the intent-rhythm model, the fidelity rule, the 0→A→B→B2 experiment). Also `skill-tuning-loop`, `prompt-ablation-rule`, `eval-size-stays-flat`, `real-agent-trials-by-owner`, `property-cases-on-hold`, `review-before-commit`, `decide-by-best-practice`.
2. `incubator/tech-humanizer/README.md`, `incubator/tech-humanizer/evaluation.md`, `incubator/tech-humanizer/evals/README.md`, and the authoring package `incubator/tech-humanizer/candidate/tech-humanizer/`.
3. Commit `87cbcd2` (cherry-picked from the owner's local `38aba78` on `work/release-posters`) already carries the intent-and-rhythm rework: the package, `references/intent-and-rhythm.md`, the scenario cases under `incubator/tech-humanizer/evals/scenarios/` and research notes in `research/tech-humanizer/intent-rhythm/`. Read its diff (`git show 87cbcd2 --stat`) before editing. The worktree `D:/Repos/skills-tech-humanizer` holds an older uncommitted copy of the same work; it is superseded, and the owner removes it.

## Owner decisions (keep)

- This session works on branch `work/tech-humanizer-rework`; the owner sets the exact goal at the start.
- Tune by the skill tuning loop: error analysis → writing-for-agents fix → slim-context `cut-*` ablation → paired comparison (`npm run eval:compare`) → flat eval → record in `evaluation.md`.
- Evals use the NVIDIA models already configured in `.env.evaluation` (generation `NVIDIA_MODEL`, judge `NVIDIA_JUDGE_MODEL`). Do not re-select or recalibrate models. Real Claude or Codex use is the owner's own trial.
- Property cases: designed in `research/harness/prompt-evaluation/0003-*.md` (on PR #83), not built until the owner confirms; no fast-check.
- Show user-facing content changes and wait for the owner's go before commit or PR. "Push to main" means PR, CI, squash merge.

## Git state

- Branch `work/tech-humanizer-rework`, created from `origin/main` at `c63132a`: `9c161bf` (first handoff), `87cbcd2` (humanizer rework), then the commit that updates this file, whose parent is `87cbcd2`. No uncommitted work after it.
- PR #83 (`work/eval-agent-no-background`): eval runner fix (hung agent units end as retryable timeouts) and research note 0003. CI was rerunning a cancelled macOS job. Merge it by squash when green (`gh pr merge 83 --squash --delete-branch`), then rebase this branch on `origin/main`.
- Merged local branches to delete after checking their PRs: `work/release-posters` (its extra commit `38aba78` now lives here as `87cbcd2`), `work/intent-durable-jev-trial`, `work/release-intent-modeling-homeostat`, `work/release-audit-records`; inspect `subagent-Eval-Manifest-Engineer-self-43680a39` first.

## Findings for tech-humanizer

- The rubric run (`incubator/tech-humanizer/evals/run.cjs`, its own promptfoo 0.124.1) bypasses the shared runner: no manifest, resume, progress, rate schedule, and its scores are not evidence under `docs/HARNESS.md` Skill Quality Governance. The deterministic suite `evals/suite.mjs` does use the shared runner.

## Next steps

1. Check PR #83; merge when green and rebase this branch.
2. Read `87cbcd2` and the two research notes it adds.
3. **Owner decides** the session goal (for example the intent-rhythm items, or folding the rubric run into `npm run eval:*` first so tuning has evidence). Recommended first: fold the rubric run into the shared runner.
4. Work by the tuning loop; show changes before committing.

## Paused: architecture-diagram (wait for PR #83)

Resume after #83 merges, on a new branch from `origin/main`.

- Decisions: NVIDIA runner by default, the Claude `eval:scenario --agent claude` runner for cross-checks; the Claude baseline (`f7b7537`) is not comparable with NVIDIA runs, and only the owner sets a baseline. Regression is a scenario mean below its baseline mean minus 0.5; progress is no scenario below its line and the targeted reviewer finding gone or clearly rarer; a person reviews images of notation changes.
- Results on 2026-12-11 (Claude `claude-sonnet-5-5`, local run `evals/.local/runs/model-2026-12-11T07-12-16-792Z-e69708/`): AWS support 7.5, 7.5; Azure 6, 7.5 (and 8 in a diagnostic run); cross-cloud 6, 7; online store 6.5, 6. Recurring low-score findings: one dashed style and key entry for secrets, telemetry, deploy and DNS; tangled routes; warm standby not shown as the same stack; small labels; step numbers and key disagree.
- Next, in order:
  1. Re-release intent-modeling, homeostat and architecture-diagram from #82's merge `c63132a` with `npm run skill:publication -- stage <skill> c63132a`. **Owner approves** each digest, then the release PR. Install once from GitHub in a clean temp folder. Architecture-diagram becomes its fifth revision. Rules: `docs/REPOSITORY-STRUCTURE.md#release-sequence`.
  2. Add `--agent nvidia` to `evals/scenario-suite.mjs`: a minimal tool loop (read, write, run a package script, view a PNG) on `NVIDIA_MODEL`, reviewer on `NVIDIA_JUDGE_MODEL` with `baseline/review-prompt.md`; check the loop once on one case.
  3. Run the current package with it (4 scenarios × 2). **Owner sets** the NVIDIA baseline.
  4. First tuning round: the dashed-line meaning issue in `references/notation.md` (recommended).
  5. Update `incubator/architecture-diagram/HANDOFF.md` (still dated 2026-11-11). Open: when to re-apply PR #45's icon libraries.

## Working mode

Opus plans and verifies; Sonnet or Haiku subagents execute with disjoint write scopes. Run `npm run check` before handing off. Brief progress reports; no running logs.

## Suggested skills

- `carryon` to resume from this file.
- `writing-for-agents` for `SKILL.md` and reference edits.
- `research` for the positive human corpus or linguistics sources (items 1 and 10).
- `code-review` before handing off eval-runner changes.
