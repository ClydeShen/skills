# Handoff: homeostat interpretable context (routers)

Branch `work/homeostat-routers`, from `main` at `95de75f`. Written 2026-12-10. Nothing pushed; no PR.

## Goal

Bring the ideas of Interpretable Context Methodology (ICM, arXiv 2603.16021; reference implementation RinDig/icm-architect) into homeostat, so an agent knows what to read and what to skip before it opens a file, and the harness stops growing the project's root `AGENTS.md`.

## Owner decisions (keep; re-ask nothing here)

1. ICM goes into homeostat, not intent-modeling.
2. Scope: `harness/`, the entry files, `artifacts/`, and every agent-facing file (`docs/`, specs). Existing `docs/` and specs stay in place and are reached by router rows.
3. Routers are files named `AGENTS.md`. The root `AGENTS.md` gets exactly one line: agent work (rules, checks, hooks, lessons, INTENT, glossary) → `harness/AGENTS.md`; output for people to keep → `artifacts/AGENTS.md`. The capture pointer moves into `harness/AGENTS.md`; the user accepted that one root line is enough.
4. Router format: a decision table with columns When | Read (or Do) | Enough when; every matching row applies (DMN hit policy collect); last row "None of the above → read nothing here"; paths written as Markdown links.
5. `harness/README.md` is deleted; its content moves to its own files.
6. `artifacts/` presets no kinds. A kind folder is a plural kebab-case noun, created with its first file. Files are `YYYY-MM-DD-<slug>.md`. Replaced output moves to `<kind>/_superseded/`.
7. First principle: the agent must tell what to skip from the path, the file name or a router, never by reading the file. A status field is allowed if it serves this, but none was added.
8. Broken links (for example after a move to `_superseded/`) are found by a link check, not by agent search. Tool: `remark-validate-links` with `remark-cli` (homeostat projects already need Node for `loop-check.mjs`). New required part `links`.
9. Suggestions only; no enforcement beyond the link check.
10. NEW, not done yet: write ICM as its own named file in the skill, `references/interpretable-context.md`. It applies both to projects and to the skill package itself (SKILL.md routes; references and assets load on need).
11. The remaining design choices were delegated to the agent ("顺着这个概念和意图自行决断"). Taken: keep registry `## Removed` and closed lessons in place for now (splitting touches `loop-check.mjs`, `intent-check.mjs` and the TLA mapping); no per-task "declared inputs" (the router's Read column is the folder-level declaration).

## Done on this branch (uncommitted except this file's commit)

- `assets/harness-readme.md` split into `assets/approval.md`, `assets/lesson-loop.md`, `assets/maintain.md` (maintenance, decision order, prove a check) and `assets/parts-in-use.md`. In a project they sit flat in `harness/` beside `registry.md`, so relative links work in both places.
- New router templates `assets/harness-agents.md` and `assets/artifacts-agents.md`; the router itself is inside a ```markdown block so the repository link check skips project paths.
- `references/setup.md`: file table, step 1 copies the new files, step 8 capture row, Entry point step 3 adds the single root line.
- `references/checklist.md`: `entry`, `harness-map`, `artifacts` rewritten; new core part `links`.
- `references/parts.md`: new sections Routers and Link check (Routers moves to the new ICM file, see next steps).
- SKILL.md, capture, doctor, effect, retro links updated; no reference to `harness-readme` or `harness/README.md` remains.
- Evals: `work-suite.mjs` file list, `loop-cases.test.mjs` and `work-cases.test.mjs` read `assets/lesson-loop.md`, TLA comment, model README, evals README.
- New `evals/routing-suite.mjs` + `evals/routing-cases.json` (12 cases): which files an agent opens with only a file tree (baseline) versus with the root line and both routers (routers come from the asset templates). Not run yet.
- `npm run check` passed after the split (before the routing suite was added; Biome fixed the suite's format since).

## Results so far (glm via `npm run eval:nvidia`, repeat 2)

| Suite | main                 | this branch |
| ----- | -------------------- | ----------- |
| work  | 48/66 (73%)          | 44/66 (67%) |
| loop  | 20/56 (after PR #74) | 17/56       |

Both drops are within run-to-run noise (about ±5 points), but the misses cluster on lesson-state cases (`threshold-reached`, `recurring-to-proposed`, `strong-to-accepted`). The lesson loop text moved unchanged into `lesson-loop.md`; check whether splitting the file made the model join it with `capture.md` less well. Logs: `evals/.local/model-2026-12-09T10-02-20-800Z.json` (work main), `…T11-11-40-974Z.json` (work branch), `…T11-52-32-524Z.json` (loop branch).

## Next steps, in order

1. Write `references/interpretable-context.md`: source and first principle; routers (move the Routers section from `references/parts.md`, leave a link); layering entry → router → content within two hops; factory versus product; `_superseded/`; how it applies to the project and to this skill package. Add a Terms entry **Interpretable context** in SKILL.md linking to it; link it from checklist `entry`, `harness-map`, `artifacts`. Audit the skill package against it (can an agent tell from SKILL.md which reference to skip?).
2. Compare the failing cases of the work and loop runs above, main versus branch; fix a real regression in the text, or record it as noise.
3. Verify, as the user asked:
   - perception and triggering: `npm run eval:nvidia -- --suite incubator/homeostat/evals/routing-suite.mjs --repeat 2 --auto-retry-errors 2`; watch the capture cases, since capture left the root file;
   - consistency: no conflict or overlap in the skill text (terms, one source per rule, links, anchors). First pass found none; SKILL.md action contract (start/during/end table) not yet checked against the routers;
   - ICM ↔ skill ↔ TLA: run `node incubator/homeostat/evals/model/check.mjs` (needs Java), check the mapping table in `evals/model/README.md`; state that routers enable the model's Capture assumption.
4. Record results in `incubator/homeostat/evaluation.md`, run `npm run check`, report to the user. Commit, PR and merge only when the user asks ("push到main" means the PR flow).

## Working mode

Discuss before large design changes; the user delegated the details above. Evaluate only through `npm run eval:*`. Text that does not move eval scores is ineffective and may be cut (memory `prompt-ablation-rule`).
