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

### NVIDIA configuration smoke on 2026-12-18

The shared `eval:nvidia` runner loaded this skill's `eval-config.json` and ran existing clarification case S01 once per model with caching off. This is a connectivity and clarification smoke, not a seed-generation or diagram-quality comparison. GLM 5.3 Flash (`low`, 16384 tokens) returned non-JSON; Nemotron 3.5 Super VL (`none`, 16384) returned JSON but missed the expected Cognito recommendation; Nemotron 3 Ultra (`none`, 16384) chose to draw instead of raising the conflict. Kimi K3.1 Pro (`low`, 16384) and Mistral Large 4 (`none`, 16384) returned provider errors; the shared report did not expose a more specific cause. One attempt per model is insufficient to rank them. The original configuration remains in place.

At the time of this smoke, the clean scenario suite accepted Claude and Codex clients and did not consume the configured NVIDIA generation model to create seeds, run the compiler, render and judge images. The configured NVIDIA image judge existed as a shared provider, but this smoke did not invoke it.

### NVIDIA online-store seed smoke on 2026-12-18

The shared scenario runner gained an NVIDIA seed mode driven by this skill's configuration. On `aws-online-store`, GLM 5.3 Flash was stopped after two minutes without a seed. A trial of Nemotron 3.5 Super VL (`none`, 16384) returned a seed, and on a second run its third attempt compiled and rendered. The generated image failed the layout check: width 2800 against 1400, with 21 advisory findings including crossing routes; the image judge did not run. That run accepted two icon lookup warnings; the runner now requires warning-free seed validation too, which has not been re-evaluated. The image and local logs are under `evals/.local/scenario-architecture-diagram-K9AfOd/`. This is an infrastructure and model smoke, not a baseline comparison or evidence of diagram quality.

### Fixed-seed composition probes on 2026-12-18

The same online-store seed, compiler and router were held fixed; each probe changed only the stated placement. The unoptimized seed had 13 crossing pairs, 21 checks and width 2800. Moving only Stripe to the left reduced crossings to 9 and checks to 15 but increased width to 2960. Moving only the two standby nodes as a group below the primary reduced crossings to 7, checks to 12 and width to 2528, but introduced a connector over another connector's label and a longer detour. Neither is an acceptable final diagram; the seed's semantic issues remain. The diagrams and local scripts are in `evals/.local/control-*` and `evals/.local/layout-controlled.mjs`, not clean-session model evaluations.

Of 24 same-column, same-boundary swaps touching a crossing, the optimizer's main-flow direction signature excluded 22; the other two produced no accepted move. A diagnostic that relaxed only that signature tried 12 and still accepted none. With that diagnostic held fixed, treating an existing connector detour as improved when its numeric distance decreased accepted a Stripe/Datadog swap: crossings 13 to 11, checks 21 to 18, width unchanged. The displayed route still makes a long trip around the AWS boundary, and the result has two new crossing pairs; this is not sufficient evidence to adopt either relaxation. The exact-message comparator rejected the smaller detour as a new finding, which is a measurable limitation of the current acceptance rule. These probes are one-case geometry evidence, not a score or proof of general improvement.

Moving only ECR closer to the primary region reduced width from 2800 to 2672 but increased crossings from 13 to 15 and checks from 21 to 24. Adding the same ECR move to the standby-below probe reduced width from 2528 to 2480 but increased crossings from 7 to 8 and checks from 12 to 13. Both comparisons use the same compiler and show that compactness cannot be optimized in isolation.

The comparator now recognizes a shorter detour on the same connector as no worse; a longer detour or a detour on a different connector remains a new finding. A targeted test covers all three cases. Main-flow direction constraints were not relaxed. On the fixed online-store seed, the compiler still tries two candidates and emits a byte-identical diagram, so this correction has not improved that case by itself.

### Boundary transition probe on 2026-12-18

The online-store failover connector passed through the unrelated primary Region and VPC. Removing all other connectors and unrelated nodes left a six-node, one-connector reproducer in `evals/fixtures/boundary-endpoint.spec.json`. A grid step ending exactly on a boundary and the next step starting there were both omitted by the router's strict transition comparisons. Counting the transition when a step starts on the boundary removes both violations in the fixture and in the full fixed seed. The targeted regression failed before the change and passes after it.

On the full seed, the change introduces one new crossing pair (13 to 14) and increases the failover detour from 176 to 334 units; checks fall from 21 to 20 and page width remains 2800. Avoiding a misleading unrelated-boundary transit is a correctness improvement, not a claim of better overall layout. Compare `evals/.local/control-seed.drawio` with `evals/.local/control-seed-boundary-test.drawio`; no new model run or baseline-quality score was produced.

With that correction held fixed, increasing only the maximum number of conflicted connectors revisited from 8 to 13 removed the new crossing in this one seed without new checker findings; limits of 9, 10 and 12 did not. At 13, four other fixed local seeds produced the same checker findings as at 8. One run per seed does not establish runtime scaling or general visual quality, and the limit has not been changed in the package. The probe is `evals/.local/test-repair-budget.mjs` and the cross-case comparison is `evals/.local/compare-repair-budget.mjs`.

### Boundary-group feedback search on 2026-12-18

The compiler now tries bounded two-step candidates that translate a whole sibling boundary and its descendants, or move an external node to the opposite occupied outer column. Each candidate is validated, laid out and rerouted. A beam may retain an intermediate with geometry findings, but the final result must reduce crossings, or narrow an oversized page with crossings unchanged, without new errors or non-crossing findings and without increasing a previously excessive width; otherwise the compiler returns its input layout. Membership, nodes and edges are not changed. This is a limited beam search, not a global optimum or proof that all sensible compositions were tried.

On the frozen NVIDIA online-store seed, the full CLI tried 3 local and 16 group candidates in about 29 seconds and returned the same layout, still 14 crossings and width 2800. In a separate group-only probe on four saved local scenario seeds, support assistant improved from 2 to 1 crossing by moving Salesforce; Azure remained at 13, cross-cloud at 6 and the saved online-store seed at 14. The support images are `evals/.local/group-support-before.png` and `evals/.local/group-support-after.png`. These are local fixed-seed geometry observations, not a clean-session evaluation or owner image approval. Search cost and the lack of an improvement on the target seed remain open.

A fresh configured NVIDIA `aws-online-store` run after adding the group search made three seed attempts in 228 seconds. All failed validation; the final seed included unrelated members inside boundary rectangles and overlapping sibling boundaries. No diagram was generated and the image judge did not run. The local record is `evals/.local/scenario-architecture-diagram-1Bh6tO/`; this is a seed-generation failure, not a score for the new layout algorithm.

### Checkout boundary and source checks on 2026-12-19

Local `fixture` and `host-integration` checks covered [online-store checkout step 3](./evals/scenarios/c.md) in the uncommitted candidate based on `d940a8fa`. The SHA-256 prefixes of `compile.mjs` and `properties.mjs` were `9d8fb5295e8d` and `598667d321c5`. The host used Windows, Node.js 24.23.0 and the pinned draw.io 32.6.1 viewer with Chrome 159.0.8154.107. No model took part.

The author built a small seed in the current format. Checkout and Payments were in EKS inside private subnets. NAT was in public subnets of the same VPC. Stripe was outside the VPC. The three connectors were Checkout → Payments, Payments → NAT and NAT → Stripe. Only the first carried step 3. The first connector's ID was `charge` in this fixture. The [proposed example](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md#worked-example) calls that interaction `request`.

1. Compile, run `check-layout.mjs`, render and run `compile.mjs --verify` against the original seed. The initial drawing passed XML and viewer checks with four components, four boundaries and three connectors.
2. Force the first connector's `zones` to `["eks","private","eks"]` in a copy. Without evidence, validation returned `INVALID_ZONE_PATH`. With synthetic evidence, the copy compiled. Layout alone gave two advisories and zero errors. Against the original seed, both XML and viewer checks rejected the excursion with `ZONE_PATH` at segment 0.
3. Check the modified seed against the source excerpt and its own drawing. The synthetic statement was absent from the excerpt. Source-aware validation still returned no warnings or errors and the matching drawing passed. The current source check compares numbered steps. It cannot establish support for a route exception.

Local artifacts are under `evals/.local/seed-guide-example/`. This controlled probe demonstrates a limit of source checking. It used separate commands and does not establish automatic repair, support for the proposed format or superiority over the baseline.

## Remaining work

1. Close the open artwork grants and output attribution, or authorize a further exclusion.
2. Re-read the audit after each new revision and after any change to the published folder. Decide whether an audit of the first revision is acceptable for a README-only revision, or find a way to have the new revision audited.
3. The next revision, including PR #45's consumer icon libraries, needs its own regression against the same baseline.

The historical reviewer was a model, not independent human approval. A person must inspect notation and image changes. Earlier trials are recoverable from Git history, for example `facc1f1`; they are not a new baseline or current-release evidence.

### Seed-matched local and NVIDIA evidence on 2026-12-20

The current and previous local compiler records were compared by seed digest, not scenario label. The matched rows are `qcross` (`7b3b78ec05f6`), `7` (`5ccd4a19ca45`), `freshc2` (`070e86d59e06`) and `qstore` (`368a5a8c40a0`). The code identifiers are `b93d8d78a7e5` (current) and `67bb97757a59` (previous). These are local deterministic compiler measurements; they are not model scores or evidence that local-only runs produce better diagrams.

For the four matched seeds, crossing pairs were unchanged at 0, 0, 0 and 3 (current) versus 0, 0, 0 and 4 (previous). Advisories were 0, 0, 1 and 10 versus 0, 0, 8 and 10. Errors were zero throughout. Widths were 1440, 1424, 1360 and 1392 versus 1440, 1424, 512 and 1408; the `freshc2` previous output was 3520 high and had 8 advisories, while the current output was 1456 high with 1 advisory. `qstore` retained 10 advisories and 3 current crossings. The older `old` case (seed `737256fc80fb`) has no matching current row, so it is not compared. These counts describe checker output and geometry, not visual quality.

The files of this comparison and of the three local-only clean scenario runs were deleted on 2026-12-22, so these results cannot be checked again. The source findings of the clean runs include a support-assistant seed with an incorrect MCP path and a cross-cloud seed that places a DNS resolver on the HTTPS flow. Those issues affect semantic correctness and are reasons not to infer quality from layout metrics. The NVIDIA online-store attempt in `scenario-architecture-diagram-kZ532O/aws-online-store-1` ended with `review-error.txt` containing `timeout`; it produced no usable review result. NVIDIA baseline inputs differ from the local-only inputs, so those runs cannot be ranked against one another.

Recorded timings are individual observations, not estimates: for example, current matched compiler times were 1.429 s (`qcross`), 2.896 s (`7`), 6.734 s (`freshc2`) and 60.883 s (`qstore`), compared with 0.388 s, 1.566 s, 7.582 s and 80.492 s respectively in the previous log. Single samples do not establish typical runtime.

### Slim skill text on 2026-12-22

`SKILL.md` went from 10.4 kB to 6.4 kB: `--schema` alone holds the field formats, and `SKILL.md` holds the rules that need judgement. GLM 5.3 Flash wrote seeds for the four scenarios, three times per text, with the old text of `348b898` in the same run. A program scored each seed on listed source facts and clean validation. No image was drawn or judged.

| Scenario                | Old  | Slim |
| ----------------------- | ---- | ---- |
| aws-support-assistant   | 0.88 | 0.94 |
| azure-document-qa       | 0.94 | 0.92 |
| cross-cloud-private-api | 1.00 | 0.95 |
| aws-online-store        | 0.96 | 0.93 |
| Mean                    | 0.95 | 0.94 |

- The first slim text scored 0.84 against 0.93 (run `model-2026-12-22T02-45-18-361Z-a85155`). It drew DNS as main traffic in 3 of 3 runs, reversed the call from GitHub Actions to OpenAI in 3 of 3 and listed parallel calls as one spine. The final text states the line kinds, the arrow direction for calls that only read, and the spine rule. The table is from run `model-2026-12-22T04-09-24-136Z-796982`.
- The owner accepted the text on 2026-12-22. The rules were repaired on the same four scenarios, and twelve samples per text show only that it is not clearly worse. The model did not read `references/`.
- Still weak: the spine of the online store failed validation in 2 of 3 slim runs and 1 of 3 old runs.

### Spine repair on 2026-12-22

The compiler now connects `view.spine` itself: it adds skipped intermediaries of a main path and leaves out parallel calls of one caller and components with support hops only. A gap that points to a missing relationship is still an error.

- Replayed on 24 saved GLM answers to the committed text, answers with a validation finding fell from 20 to 17. Icon names cause 12 of the remaining findings.
- The spines of the 20 local seeds did not change, and their 60 drawings stayed byte-identical.
- A text without the spine rule was rejected (run `model-2026-12-22T05-08-15-421Z-8cc9a0`, 12 samples per text). It missed 4 source relationships against 0, wrote 4.1k output tokens against 3.2k and needed rework in 9 of 12 answers against 10. The committed text also gave one answer with invalid JSON.
- The same committed text averaged 3.9k output tokens in one run and 3.2k in the next, so token differences of this size are noise at 12 samples. No token saving of the slim text is shown.
- Five rules that the slim text had narrowed were restored from the text of `348b898`. The final combination was not evaluated on its own.

## Icon settling on 2026-12-22

The compiler now settles clear icon cases ([note 0009](../../research/diagrams/architecture-diagram/0009-accurate-icon-selection-from-long-catalogs.md#owner-decisions-2026-12-22-fewer-repair-rounds)). No instruction or schema text changed, so no model run was made.

- **Replay:** the 24 saved answers to the current text (12 each from `model-2026-12-22T04-09-24-136Z-796982` and `model-2026-12-22T05-08-15-421Z-8cc9a0`) needed a repair in 17 cases before and 11 after. Most of the remaining icon names were `Blob Storage`; with its alias to `Storage Accounts`, 8 cases are left, 3 of them icon names.
- **Drawings:** of the 60 drawings (20 seeds, 3 settings), 54 are byte-identical. The other six belong to `aws-booking-network` (GitHub Actions) and `k8s-gitops-service` (Argo CD and Prometheus), which gained product icons. An icon has another size than a box, so their layouts also moved. The owner accepted both on side-by-side images.
- **Limit:** a replay counts findings, not tokens. The saving in a real use is not measured.

## Generalized release-candidate evaluation on 2026-12-23/24

Measurements for the generalized release candidate prior to snapshot export:

| Check                              | Result          |
| ---------------------------------- | --------------- |
| `npm test`                         | 565/565 passing |
| `eval:scenario` (default suite)    | 8/8 passing     |
| `example-aws-order-platform`       | 7, 7            |
| `example-azure-knowledge-platform` | 7, 7            |
| `eval:trigger`                     | 18/18 passing   |

Owner visual scores:

| Example                    | Score |
| -------------------------- | ----- |
| `aws-order-platform`       | 6.5/5 |
| `azure-knowledge-platform` | 6.5/5 |
| `cross-cloud-private-api`  | 7/6   |

Updated unedited examples copied into `examples/` (with the previous published examples backed up in `evals/.local/initial-published-examples/`):

- `aws-order-platform`: `evals/.local/scenario-architecture-diagram-h5zzjP/example-aws-order-platform-1/work/` (33 nodes, 3 boundaries, 31 edges, 0 verify errors).
- `azure-knowledge-platform`: `evals/.local/scenario-architecture-diagram-myPV3r/example-azure-knowledge-platform-1/work/` (25 nodes, 7 boundaries, 26 edges, 0 verify errors).
- `cross-cloud-private-api`: `evals/.local/scenario-architecture-diagram-PgQnnR/cross-cloud-private-api-5/work/` (15 nodes, 10 boundaries, 18 edges, 0 verify errors).

## Release record (PR #95, 2026-12-25)

Published revision: [`skills/architecture-diagram/`](../../skills/architecture-diagram/README.md), merged in PR #95 (`dbb365f2bf402853335b219319c19b388e8e6267`), source commit `8fe21fcc0ea5475e424221638c44f1687b23e3dd` (sandboxed Chromium renderer from PR #94), snapshot digest `a1beaec17217afbd9a0ac17b48758d37e28648066d8676967b67465f00b048fb`.

- **GitHub install:** installed from GitHub with `NODE_USE_ENV_PROXY=1` (exit 0).
- **skills.sh audit** (read on 2026-12-25 from the partner pages under `/ClydeShen/skills/architecture-diagram/security/`):

| Partner             | Result                               | Analyzed (as displayed) |
| ------------------- | ------------------------------------ | ----------------------- |
| Gen Agent Trust Hub | Pass; risk `SAFE`                    | Dec 25, 2026, 09:01 AM  |
| Socket              | Pass                                 | Dec 25, 2026, 09:01 AM  |
| Snyk                | Pass; risk `LOW`; no issues detected | Dec 25, 2026, 09:01 AM  |

All three partner audits are refreshed and passing. Gen Agent Trust Hub lists three informational categories (`INDIRECT_PROMPT_INJECTION`, `COMMAND_EXECUTION`, `EXTERNAL_DOWNLOADS`); `DYNAMIC_EXECUTION` and the `--no-sandbox` note from the first revision are no longer listed. Socket reports package URL `pkg:socket/skills-sh/clydeshen%2Fskills%2Farchitecture-diagram%2F@2ac7302bae9240dfd0dfb7056cf4fc332d538a58c32abf01d6125419c633ca2b`. As before, binding to the exact commit or digest is inferred from the analysis timestamp rather than recorded by the provider.

## Latest release (2026-12-27)

Published revision: [`skills/architecture-diagram/`](../../skills/architecture-diagram/README.md), source commit `bc5bb189def384d7d57d9c8a25a2658a2ff47a75` (the merge of PR #97), snapshot digest `fbe0aae2573643c8744b0367bf3edbaa4e156a280ae0f9f33df8fc8aaae43acf`. Only `README.md` and `.publication.json` differ from the previous revision, compared by blob hash. `skill:publication verify` and the reference validator pass.

Owner decision on 2026-12-27: publish this snapshot without `eval:scenario` and `eval:trigger`, because the release only updates the README and does not change what the skill does.

skills.sh audit of this revision: **pending**.
