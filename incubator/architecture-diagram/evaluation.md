# Architecture Diagram evaluation

Date: 2026-11-10. Status: published at the revision recorded below. The baseline is fixed; every change to the package is checked against it.

## Scope and target

- Mode: model, with a clean agent session for each run. Existing baseline runs used Claude Code; future runs may use another configured agent and must record that difference.
- Package target: [candidate/architecture-diagram](./candidate/architecture-diagram/SKILL.md).
- Target identity: the baseline is commit `f7b7537`. The [baseline](./evals/baseline/README.md) records its scores and how a change is judged.
- Cases: the four scenarios that [scenarios.json](./evals/scenarios.json) names, and the trigger cases in [trigger.json](./evals/trigger.json).

## Execution

- Environment: Node.js 24, the Claude Code CLI, and a network that reaches the Anthropic API.
- Command: `npm run eval:trigger -- --skill architecture-diagram --agent claude --repeat 3 --baseline <ref>` checks that the skill triggers when it should and skips when it should not. `npm run eval:scenario -- --skill architecture-diagram --agent claude --repeat 2` runs the four scenarios as [the baseline](./evals/baseline/README.md#how-a-run-is-made) describes: each in a clean session, scored by a reviewer that has only the scenario and the images.
- Model and parameters: the default model of the Claude Code CLI, which `EVAL_CLAUDE_MODEL` overrides. The reviewer uses the same model.
- Evidence: the output of each run stays in the ignored `evals/.local/`. The pull request of a change carries its result. The folder holds only the baseline.

## Findings

The baseline scores, from clean runs with a context-free review, are A 7/10, B 7.5/10, 02 7/10 and C 7 and 6.5/10. The same scenario on the same package scored up to one point apart between runs, so a comparison uses the mean of at least two runs, and the owner judges it.

## Release record

Date: 2026-11-11. Published revision: [`skills/architecture-diagram/`](../../skills/architecture-diagram/README.md), source commit `534e2496b49705f7a5f1f1a1a231624dac4ffea4`, snapshot digest `97f51d5933865246d4e8787221059517f804a65244b7506a26f4c2dc4c7e9f4d`, 27 files. Its `.publication.json` records the digest method, the file inventory and the one export transformation (the candidate's internal marker is removed). Regenerate it with `npm run skill:publication -- stage architecture-diagram 534e2496b49705f7a5f1f1a1a231624dac4ffea4`.

This is the fourth revision. The third (source `67afa05c7e9fea8d97572aff1667b62126eef007`, digest `91afbc8012b1cdef6cfbf1c60f0ca660c2f9ab3f20c5d97e7032198773e221e6`), the second (source `eacf45065a0700a0fb1c58feb0a3ddfc15dbff73`, digest `7f6b2a6adb18347a4d2efcef6fab9f0fc25f10fb0e732519dc7d7f53e2ca4276`) and the first (source `fd453ea34a46b250c0e70a53969f7f95eac1b2fe`, digest `4224ee3cda065cfa5cc676c2ef8a36f1a32b80cf3d0f93c98f2e40715113c218`) are earlier published revisions. The four differ only in `README.md` and `.publication.json`; every script, reference and asset is identical, so the regression and trigger results below, measured on source `92872b0`, describe all of them. The fourth README keeps the install command first with one command and describes only the skill, in plain wording: it no longer uses the repository's internal test terms. For this revision: `skill:publication verify` matches the digest, `skills-ref` at `83021e2be457a9b6679148719c1f6074f0ad975e` reports a valid skill, `npx skills add . --list` lists one skill, and clean `--copy` installs for Claude Code and Codex are identical to the snapshot. This verifies delivery, not activation.

Owner approval of the fourth revision: on 2026-11-12 the owner approved the snapshot of source commit `534e2496b49705f7a5f1f1a1a231624dac4ffea4` (digest `97f51d5933865246d4e8787221059517f804a65244b7506a26f4c2dc4c7e9f4d`) for merge, after being told that it differs from the third revision only in `README.md` and `.publication.json` and that skills.sh has not audited the later revisions itself.

Owner approval of the third revision: on 2026-11-11 the owner approved the snapshot of source commit `67afa05c7e9fea8d97572aff1667b62126eef007` (digest `91afbc8012b1cdef6cfbf1c60f0ca660c2f9ab3f20c5d97e7032198773e221e6`) for merge, after being told that it differs from the second revision only in `README.md` and `.publication.json` and that skills.sh has not audited the later revisions itself.

Owner approval of the second revision: on 2026-11-11 the owner approved the snapshot of source commit `eacf45065a0700a0fb1c58feb0a3ddfc15dbff73` (digest `7f6b2a6adb18347a4d2efcef6fab9f0fc25f10fb0e732519dc7d7f53e2ca4276`) for merge, after being told that it differs from the first revision only in `README.md` and `.publication.json`.

Owner approval of the first revision: on 2026-11-10 the owner approved the snapshot of source commit `92872b042a6856ed782e6248ae0d774d7751be19` (digest `facc8d18d5a280f6996963888540ad78b1dc8901db0d78565bbc7c286c4e79d6`) and directed that its README, which still described the package as unreleased, be corrected. The published revision differs from the approved one only in `README.md` and `THIRD-PARTY-NOTICES.md`; every script, reference and asset is identical.

### Behavioral regression

Command: `npm run eval:scenario -- --skill architecture-diagram --agent claude --repeat 2`, against source `92872b0`, whose scripts and references the published revision shares. Agent and reviewer: Claude Code with `claude-sonnet-5-5`, each run in a clean session. A run interrupted by the usage limit has no score and was rerun.

| Scenario                | Baseline | Runs | Mean | Baseline mean minus 0.5 |
| ----------------------- | -------- | ---- | ---- | ----------------------- |
| AWS support assistant   | 7        | 8, 7 | 7.5  | 6.5                     |
| Azure document Q&A      | 7.5      | 7, 7 | 7.0  | 7.0                     |
| Cross-cloud private API | 7        | 7, 6 | 6.5  | 6.5                     |
| AWS online store        | 7, 6.5   | 7, 6 | 6.5  | 6.25                    |

No mean is below its tolerance line; three are below the baseline mean, two of them exactly on the line. All eight runs had no layout error. The reviewers' recurring findings were small connector labels and key text at 900 pixels, long supporting (dashed) connectors in the two largest scenarios, and an incomplete standby region in the online store. The owner reviewed the eight images and accepted the comparison.

Trigger check: `npm run eval:trigger -- --skill architecture-diagram --agent claude --repeat 3 --baseline f7b7537`. Current 17 of 18 and baseline 17 of 18; the failing run of each was a provider request failure, not a trigger error. A rerun of that case gave current 2 of 3 and baseline 3 of 3, the failing one again a provider request failure. Every completed run triggered or skipped as its case expects.

### Checks

| Check            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository       | `npm run check`: tests and 42 synthetic assertions passed; they are not quality scores                                                                                                                                                                                                                                                                                                                                                         |
| Reference format | Official `skills-ref` at `83021e2be457a9b6679148719c1f6074f0ad975e`: valid skill                                                                                                                                                                                                                                                                                                                                                               |
| Snapshot         | `npm run skill:publication -- verify skills/architecture-diagram` matches the digest above; formatters ignore `skills/` so the files stay byte-identical                                                                                                                                                                                                                                                                                       |
| Security         | Cisco scanner 2.3.2 on `skills/architecture-diagram`: highest severity LOW (the provenance file `.publication.json`) and three INFO findings for `scripts/render.mjs`, reviewed from CRITICAL. The file is byte-identical to the one reviewed on 2026-11-06, so the review registry now covers the snapshot path too; renderer SHA-256 `8c5637a3022599ec1a69d5d43232cd36603d1b1fb8f699e320ecb1791da3742c`. This is not external audit evidence |
| Discovery        | skills CLI 1.7.4, `npx skills add . --list` from the repository root: one skill, `architecture-diagram`, listed once                                                                                                                                                                                                                                                                                                                           |
| Clean install    | skills CLI 1.7.4 into a new project for Claude Code and for Codex with `--copy`: both installed trees are identical to the snapshot. This verifies delivery, not activation or Windows and macOS execution                                                                                                                                                                                                                                     |
| Package README   | The package carries its own first-use README with the install command                                                                                                                                                                                                                                                                                                                                                                          |
| Artwork          | 75 bundled entries; the 19 with unclear rights are excluded and draw as plain labelled boxes. Exact grants for the Azure and Google Cloud provider marks and Jenkins output attribution remain open in [the rights research](../../research/diagrams/architecture-diagram/0003-bundled-icon-rights-need-explicit-notices.md)                                                                                                                   |

### skills.sh audit

The table is for the first revision. Read on 2026-11-11 from [the skill's page](https://www.skills.sh/clydeshen/skills/architecture-diagram) and the partner pages under its `/security/` path, after an installation of the published repository whose report reached skills.sh. [The skills.sh API documentation](https://www.skills.sh/docs/api) says audits are generated automatically after a skill is installed for the first time, with a delay of a few minutes.

| Partner             | Result                               | Analyzed (UTC)   |
| ------------------- | ------------------------------------ | ---------------- |
| Gen Agent Trust Hub | Pass; risk `SAFE`                    | 2026-11-11 06:28 |
| Socket              | Pass                                 | 2026-11-11 06:29 |
| Snyk                | Pass; risk `LOW`; no issues detected | 2026-11-11 06:28 |

Status for the first revision: **all three partners pass, with no adverse finding**. Later revisions have no audit result of their own. The second revision was installed from GitHub on 2026-11-11 after its merge (skills CLI 1.7.4 with `NODE_USE_ENV_PROXY=1`, `--copy`, files identical to its snapshot). The skill page and the three partner pages were read straight after, and again about fifty minutes later, and still showed the analysis times above (06:28 and 06:29 UTC). [The skills.sh documentation](https://www.skills.sh/docs/api) says audits are generated after a skill is first installed, so a new revision may never be re-audited by this route. The third revision was installed from GitHub on 2026-11-11 after its merge, about twelve hours after the first audit, and the pages still showed the same analysis times (06:28 and 06:29 UTC). The audit is therefore not bound to the third revision, and its result for the third revision is unknown, not a pass.

- Gen Agent Trust Hub lists four informational categories that describe documented behavior: `COMMAND_EXECUTION` (Node `spawn` and `execFileSync` without a shell, for Git and Chromium), `EXTERNAL_DOWNLOADS` (the first run clones the pinned draw.io viewer from GitHub), `INDIRECT_PROMPT_INJECTION` (user scenarios are untrusted input, checked by `check-text.mjs` and `check-layout.mjs`) and `DYNAMIC_EXECUTION` (a headless browser renders the diagram, served locally with name resolution limited to `127.0.0.1`). It notes that rendering runs Chromium with its sandbox disabled (`--no-sandbox`); that is a candidate for the next revision.
- **Binding to the snapshot is inferred, not recorded by the provider.** An audit entry has a timestamp and no revision or digest, and the install report names only the repository and skill. The audits ran after the last commit to `skills/architecture-diagram/` (`651266e`, 2026-11-11 02:42 UTC), so they cover the current folder if skills.sh read the default branch when it audited. Socket's page shows a package hash (`4ddcd775ccd2fc91cca690347c24be9ebf5f188a9927befd45e7b4c4a30deac3`) that the CLI's folder-hash algorithm does not reproduce for this folder under any of 55 variants tried, so it is not used as evidence.
- The legacy endpoint `https://www.skills.sh/tele/audit?source=clydeshen%2Fskills&skills=architecture-diagram` returned only the Snyk entry. It is not a complete record: read the skill page or the partner pages.

### Tuning round of 2026-12-15, reverted

The owner reverted the package to `e690001`, including the text-size change of 2026-12-14 (#85), after judging the images.

- Changes tried: text sizes by page width and 14-point labels; a layout check for small text, collapse buttons and text in key rows; conflicts resolved between notation, relationships and composition; a shorter `SKILL.md`; a key row sample.
- Method, an owner exception outside `npm run eval:*`: Codex `gpt-6.1-terra` drew the four baseline scenarios in clean folders, one run each, and a context-free Codex review scored them. The scores are not evidence.
- Three versions: the old text, the new text with the shorter `SKILL.md` and two rows reverted, and the old text with only the new `check-layout.mjs`. Codex review: 20, 20 and 22 of 40. **The owner: 80, 65 and 40 of 100**, the opposite order.
- The owner's reasons: the old version has a clear layout, few bends, every logo, clear boundaries and no tangled lines. The others have unclear boundary outlines, crowded lines, many crossings and labels piled on each other; with only the new check, lines and text tangle so that the diagram can hardly be read. New layout errors made the agent move elements to clear them, at the cost of the layout.
- Free NVIDIA models did not draw at a comparable quality: `z-ai/glm-5.3-flash` spent its output on thinking and wrote no diagram; `nvidia/nemotron-3-ultra-550b-a55b` drew a cluttered diagram and timed out.
- Next time: change one thing at a time and show the owner the old and new images side by side before any merge. Keep the owner's points as the review list.

### Fixed-input layout tuning on 2026-12-16

The owner approved tuning compiler placement and ordering separately from scenario generation, semantic validation and routing. Compare the two fixed inputs in [the candidate tests](./evals/candidate.test.mjs) against `fa44b14`.

- **Order processing and alert delivery:** place a lone external spine node below the boundary when its links are all support links to lower-lane nodes and that side is closer and clear. The delivery link no longer crosses the primary flow and retains visible dashes. The page grew from 768 × 864 to 768 × 880 for dash clearance; both layouts have zero errors, and advisory checks fell from three to two.
- **Layered order paths:** measure candidate crossings at the ends of the links' common span in occupied columns. The prior ordering compared endpoint rows even when the endpoints were in different columns. The checker went from one crossing to zero, with no layout errors in either output; the regression also covers sparse column numbers.

These are compiler geometry results, not model-quality scores. The fixed inputs isolate the layout changes; the owner still judges the diagrams, and the four-scenario baseline above is unchanged.

Root-cause round on 2026-12-16, on frozen specs of the four baseline scenarios (one NVIDIA generation each, then held fixed):

- **Missing icons came from the specs, not the renderer.** Most nodes had no `iconTitle` or an inexact one. Batch lookup now scopes to the provider, resolves a short list of same-service aliases, and refuses an unscoped name that several providers share.
- **Crossings came mostly from placement.** The router cannot move a node, so `compile.mjs` now searches lanes and columns for supporting nodes and keeps a move only when it adds no error, crossing or text collision and keeps the page within 10% of its area. An earlier version that could also move main-flow nodes reached zero crossings on the support scenario but almost doubled the page height; the guards exist because the checker counts could not see that.
- **Results, old compiler on the original spec against the candidate on the spec with resolved icons:** crossings 7 → 2, 10 → 1, 0 → 0 and 7 → 5; advisory checks 9 → 5, 12 → 2, 4 → 2 and 11 → 8. Lazy grid costs make the router about ten times faster with identical output.
- **One definition of a crossing.** `scripts/crossings.mjs` now holds when two connectors cross and when they share a port side; the router, its repair search and `check-layout.mjs` use it, and the checker returns crossing pairs as data for the placement search. Moving the definitions left all 30 compared outputs byte-identical. Unifying the same-side rule (the checker had compared two of the four end pairings) added no error in any scenario; reading pairs as data instead of message text let the search clear three more Azure crossings.
- **Open:** a few connector labels still cover other text; two scenarios exceed the page width, which needs a split view; a fresh full skill run is not yet measured.

### Cell placement and swing tuning, 2026-12-16

`52e8a25` replaced the lane grid and the placement search above with agent-written cells (`cell: [col, row]`) and content-sized spacing. The [root-cause note](../../research/diagrams/architecture-diagram/layout-root-cause-and-approaches-2026-12-16.md) gives the evidence: fed the baseline's own cells, the router reached zero crossings, so placement, not routing, was the gap.

Swing tuning (owner, 2026-12-16) alternates a cut of agent-facing text with a rewording of it, one condition at a time. Prune rule, written before any run: cut a passage when no scenario gets worse with it cut, over three runs each, on the scenario score and the geometry (`check-layout.mjs` errors, crossings, straight edges, page size). A cut that changes nothing is reworded once before it is deleted. Each condition is one commit, so any cut can be reverted.

| Condition | Commit    | Change                                                                                                                                                                                                                                                                                                                                                           | Tokens (with references) | Result      |
| --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------- |
| A         | `52e8a25` | Cell contract and the placement guidance of the Terra probe                                                                                                                                                                                                                                                                                                      | 5,593                    | Not yet run |
| B         | this      | Round 1, enforce and prune: deleted restated script behaviour (stroke styles, Key placement, palette hex codes, icon sizing, 16-unit snapping, "compile handles"), prose the checks fully decide (forbidden symbols, the 1400 width), and duplicates (nested boundaries, store → reader, network hops, repeated stacks, icon lookup, page shape, Blur Test axes) | 4,798                    | Not yet run |

Rules that `--validate` decides only in part (flattened boundary names, verbs in captions, store → reader) keep one sentence in `SKILL.md`; a candidate test shows that each check still fires.

## Remaining work

1. Close the open artwork grants and output attribution, or authorize a further exclusion.
2. Re-read the audit after each new revision and after any change to the published folder. Decide whether an audit of the first revision is acceptable for a README-only revision, or find a way to have the new revision audited.
3. The next revision, including PR #45's consumer icon libraries, needs its own regression against the same baseline.

The historical reviewer was a model, not independent human approval. A person must inspect notation and image changes. Earlier trials are recoverable from Git history, for example `facc1f1`; they are not a new baseline or current-release evidence.
