# Architecture Diagram handoff

Updated 2026-12-23 in Auckland. Reply in Chinese and write repository content in English. The orchestrator plans and verifies; Sonnet (or Haiku for small tasks) subagents execute with disjoint write scopes. Tell executors never to run `npm run fix`, `git checkout` or `git restore`, and never to delete a `.local` directory: one reverted the orchestrator's edits.

## Purpose (owner, 2026-12-23)

**The published skill draws very good diagrams, with a clearer structure than the new algorithm. Bring the new version back to that result.** The published version costs several times more, so the new one must reach it with scripts. The owner also wants the skill itself to know what a good diagram is, instead of judging every image.

## Resume here

Stay in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. Page shape does not matter to the owner.

**The owner said on 2026-12-23 that the new version can be prepared for release.** Release the package as it is on this branch, without the icon preview and `lanes.mjs`. The composition work below follows the release. A check of the committed versions found the package sound: `ded12b5` changed only the two large drawings of 22, and all 555 tests pass.

### What the new version lost

The published [composition.md](../../skills/architecture-diagram/references/composition.md) tells the agent how to compose. Commit `e7cb3f7` (#88, 2026-12-16) removed these rules from the candidate, and the scripts did not take them over:

| Published rule                                                                           | New version                                                                               |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| "Assign roles": origin on the left, core in the centre, data and downstream on the right | `place.mjs` exempts data, messaging and external targets from standing after their caller |
| Control and monitoring at the top, support at the bottom                                 | The seed has the roles `control` and `operations`; no script uses them for placement      |
| Each kind of flow has its own lane; the runtime path runs through the middle             | No lanes: a component goes where its lines are short                                      |
| A service that two flows share stands between them                                       | No such rule                                                                              |
| Peers align on shared lines with equal gaps                                              | Only in the narrow search of large drawings (`PEER_COST`)                                 |

The seed already holds a role for every component, so these rules need no new field and no positions from the agent. Two fresh runs of the published skill (`evals/.local/published-large/`, Azure 1 and AWS 1) show the same composition as the published examples, so it comes from the skill text and not only from the repeated refinement of the examples.

### After the release: composition rules (direction confirmed by the owner)

Put the published composition rules into placement as the starting structure, for every diagram and not for one page shape. Let the search and router only refine inside it. Compare Azure and AWS with the published images, and `azure-hub-spoke` with its present image. The first question is whether the overall structure matches the published one.

Do not extend `lanes.mjs` in `evals/.local/speed/tidy/`: it copies one page shape and does not fit AWS. Do not answer a flaw with one more cost in `place.mjs`; the search itself prefers the untidy result (a hand placement in the published style scores 2175, the search finds 1237, lower is better).

### Done on 2026-12-23, in `ded12b5`

- **Width.** The search estimated pages 100 to 300 px narrower than they are drawn, so 35 to 44 of 48 candidates of the two large seeds were refused at 1400 px and a poor fallback was drawn. When refusals outnumber routed candidates, `placeAndRoute` measures the error, narrows the search and searches again. The 1400 px limit is unchanged.
- **Aligned peers.** In that narrow search only, `PEER_COST` keeps three or more workloads or sub-scopes of one group in one row or column. Applied everywhere, it changed 10 accepted drawings.
- **Spine.** `spineOrder` in `zones.mjs` orders a workload that is reached again through a queue after its own group, not after the queue. The search and `properties.mjs` share it. The strict order made one column of functions illegal.
- Crossings/bends/advisories: AWS 0/22/1 to 0/15/3 and Azure 2/21/8 to 0/22/2. Tests: `evals/wide-layout.test.mjs`. The owner has seen these images and still finds them untidy.

### Icons

The owner asked why the new drawings show boxes where the published ones show icons. No artwork is missing; two rules cause it: actors are always boxes, and a custom workload never takes its host's icon. The preview in `evals/.local/speed/ico/scripts/compile.mjs` (end of `resolveIdentities`) gives actors the `Users` icon when the drawing has one cloud, and workloads directly inside Lambda, Function Apps or App Services the icon of that platform. The owner has seen it and has not objected or confirmed. Proposed and unconfirmed: workloads in Kubernetes clusters stay boxes; `Devices` takes its exact title; `Web app` stays a box. State the icon rule to the owner with the images. It changes the schema text, `SKILL.md`, `references/`, tests, and the earlier decision on actors below.

### Experiment and tools

All in the ignored `evals/.local/speed/`:

- `lane/` is `ico/` plus one rule in `place.mjs`: targets of a peer group share one column after the group. Azure improved clearly (0/20/2, seven services in one column); the line to Redis still leaves on the left. AWS got worse, from 17 to 30 bends. Drawings: `ab/lane/`, `ab/ico/`, `ab/now/`.
- `bash sync.sh now` copies the package; `V=1 node ab.mjs <pkgA> <pkgB> aws-orders,azure-knowledge` compares two copies in under a minute. Without seed names it takes all 22 and about two minutes. `base/` is the package at `99b0a8d`.
- `manual.mjs`, `why.mjs` and `peer1/azure.cells.json` score a hand placement and list refusals. Seeds: `style-cmp/`. Render one drawing at a time: parallel renders in different folders mixed up two images.

### Cost comparison

Published package, new review prompt, runs in `evals/.local/published-large/`: Azure 7 and 7, mean 3.13 USD and 817 s; AWS 7 and 7, mean 3.85 USD and 1027 s. New package at `8615390`, one run each: Azure 6; AWS 6.5, 0.68 USD and 190 s. So the published quality costs several times more; keep new work in scripts.

`compile.mjs --schema` owns the executable v2 format; [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) holds the accepted seed design.

## Owner decisions of 2026-12-21

- Direction agreed: seed changes are **structural schema and data-contract changes**, not a growing vocabulary of verbs or labels. Balance abstraction against detail; closed enums only where the drawing depends on them.
- The professional reference is the **C4 model** (deployment plus dynamic diagrams, model and views). First principle: draw a professional architecture diagram. Note 0008 section 6 proposes five criteria.
- Agreed framing: model (multi-dimensional facts) → view (projection) → layout (solved geometry), with verification against model and view. The owner's analogies (orthographic projection; JSON Forms data versus UI schema) hold with the limits recorded in note 0008 section 1.
- Agreed priority: compare against the #90 agent-cell version first (done, below), then the view spine and relationship layers.
- Input stays technical documents plus user decisions; code or IaC reverse engineering stays out of scope.

## Owner decisions of 2026-12-21 (second session)

- **View spine accepted.** `view.spine` (ordered component ids) and `view.direction` (`lr` default, `tb`) are in the v2 seed; omitted spines are derived as the longest main path from an actor, else an entry. Spine monotonicity along the axis is a hard placement constraint; `properties.mjs` reports `SPINE_BACKWARD`. The owner judged the `spine-r1` images better than the previous algorithm and accepted them.
- **Relationship layers rejected for now.** `kind: main|support` and `key[]` stay: [notation.md](./candidate/architecture-diagram/references/notation.md) allows only solid and dashed lines and splits the view before a third kind.
- **Icons: note 0009's recommended design accepted** (its "Owner decisions" section): the compiler resolves; family links only via the curated alias table; an omitted icon is tried by label only as a note on non-workload, non-actor roles; an unbundled product never borrows a cloud palette's same-name icon.

## Owner decisions of 2026-12-22

- The cramped look is a composition problem, not a line-gap problem. Fix the whole layout, not single gaps.
- Approved after two image rankings: remove the spine band cost, delete `grow.mjs`, lay out several settings per diagram and select by bends, and keep the run time bounded.
- Actors are plain boxes: icon resolution skips them (`ACTOR_ICON_IGNORED` note). Under review since 2026-12-23, see Icons above.
- [Note 0008](../../research/diagrams/architecture-diagram/0008-c4-model-views-and-seed-structure.md): the order of the five adjustments and seven glossary terms are approved.
- [Note 0010](../../research/diagrams/architecture-diagram/0010-relationships-with-scope-endpoints.md): scope endpoints keep the peer-parent test, a scope end means the whole scope, and `via` holds components only. The contract text is in `references/composition.md` and the schema.

- Accepted on images, later the same day: visible line beside labels (`6a50063`), no long loops (`40473b7`, even at two more crossings on store-11), and even areas.

- The code has no comments by default (homeostat's `none-in-code` policy). Reasons go into names, tests or [note 0012](../../research/diagrams/architecture-diagram/0012-reasons-behind-the-compiler-code.md); a test in `candidate.test.mjs` checks it.
- The skill keeps to cloud and system architecture. Software modules and processing flows stay out of scope for now.

## How a person reads a diagram (owner, 2026-12-22)

These are concepts that explain priorities. The owner's numbers in the discussion were intuition only: do not turn them into weights, thresholds or scores. Set each value by drawing it and letting the owner judge the images.

- **Structure comes first.** The eye takes in the blurred whole before any line. Good structure means aligned area edges with no area out of line, neighbouring areas of similar size, and components in rows or columns inside each area, not diagonal. Good lines rarely rescue a poor structure.
- **Then the eye follows a line from one end.** A bend slows it, a crossing slows it more, and one line that loops far around can lose the image at once.
- **Attention recovers at each component.** A long straight run through several components does not tire the reader.
- **Small flaws add up:** single jogs, lines too close together and short lines are minor, many of them spoil a drawing.
- **A dashed line is harder to follow than a solid one,** because it is not continuous. A short one is not recognised as dashed, so dashed lines need more length and few bends.
- **A label blocks its line but is the road sign: keep it on the line.** Make the line long enough to show on both sides of the label, and keep the label away from bends, crossings and arrowheads. Short dashed lines are the worst case, then short labelled lines.

## What the code holds now

- Line separation: `lineSeparation` in `check-layout.mjs` and `nudgeRoutes` in `ortho-layout.mjs`. Keep both as a last polish and a measurement.
- Icon resolver: `resolve-icon.mjs`, `assets/icon-aliases.json`, 72-row fixture.
- Demand spacing: `measureDemand` and `compactRanks(..., channels)` in `cell-layout.mjs`; `compilePlacement` routes, measures, compacts again and keeps the lower-scoring pass. Stacked sibling boundaries share edges.
- Three settings per diagram: `LAYOUT_SETTINGS`, `compareLayouts` and `layoutSettings` in `compile.mjs`. One runs on the main thread and two in `layout-worker.mjs`. The fewest bends plus 2.5 per crossing wins, the search score breaks ties and an error disqualifies. Only the chosen drawing is rendered; a refused one gives way to the next setting, with at most four renders.
- The spine band cost, `grow.mjs` and the `DIAGRAM_PLACER` and `DIAGRAM_PLACE_DEMAND` flags are gone; `git show 49121dd` has them.
- Label room: `LABEL_ROOM` in `routes.mjs` (20 px solid, 36 px dashed on each side) spaces neighbours in `compactRanks` and places labels in `scoreLabelOnRoute`. A page over the width limit gives up column room first. A drawing that reaches past the left edge moves right, and `check-layout.mjs` reports a label left of or above the page.
- Long loops: `LOOP` and `LOOP_COST` in `compile.mjs` count only when `placeAndRoute` picks among the drawings it found.
- Even areas: `evenOut` stretches two neighbouring areas to common edges when each covers 60% of the span and the space is empty. It runs once on the picked drawing and is dropped if crossings, bends, checks or loops grow.
- Profiling: `DIAGRAM_PROFILE=<file>` writes step times and counts; nothing goes to stdout.

## Findings behind the selection rule

All runs use the same 12 seeds. Files are under the ignored `evals/.local/order-r1/`.

- Totals as crossings/bends/advisories: before (`spine-r1`) 3/174/57, current 5/168/40, current without band 3/168/29, A 5/169/33, A without band 4/156/25. Without the band, store-11 still has 2 crossings against 1 before.
- No fixed setting wins. In the second ranking the owner's earlier favourite against current without band is 5-6-1, and against A without band 6-6.
- Fewest bends finds the owner's first choice among those three images in 10 of 12 cases; the other two tie on bends. Pairwise agreement is 72% in round 1 and 84% in round 2. In round 1 the best pick was weaker: bends + 2.5 per crossing gave 6 clear hits, 2 ties and 4 misses. Page area, spine cross-axis span and close line pairs do not predict the owner's choice.
- The compiler's score charges 900 per crossing and 6 to 18 per bend. The owner preferred 2 crossings with 16 bends over 1 crossing with 19 on store-10.
- Two byte-identical image pairs were ranked one place apart, so a one-place difference is noise.
- After the change, over the 12 old and 8 new seeds, as crossings/bends/advisories: chosen 6/185/27, spaced 5/219/39, tight 5/217/51, spread 5/204/32. The rule accepts one more crossing in total.
- Seven of the 8 new seeds give the same drawing for spaced and tight, so most new rows compare two images. Two of them tie at 0 bends and fall to the search score.
- Time: routing dominates. Over-wide placements were already refused before routing. Faster cost helpers cut one setting by about 26% with byte-identical drawings on all 8 new seeds and the 2 old ones compared. Full delivery of all three settings, three deliveries at once on 16 threads: store-11 41 s, store-10 32 s, booking and document-qa-5 19 s. A machine with fewer cores takes longer.
- Rankings: `owner-ranking.json`, `owner-ranking-2.json`. Analysis: `analyze.mjs`, `select.mjs`. `pkg-noband/` is a throwaway package copy with the band constants at 0.
- [Note 0011](../../research/diagrams/architecture-diagram/0011-route-first-layout-order.md) covers route-first ordering; B failed because a straight spine band exceeds the 1400 px page.

### Results of step 1 so far

- Chosen drawings of the 20 seeds as crossings/bends/advisories: before 6/185/27, with label room 5/173/14, without long loops and with even areas 8/165/16. Labels with too little line beside them fell from 106 to about 20 of 290.
- **Improve the picked drawing, not the search.** A new cost inside the search changes its course and made unrelated drawings worse (`azure-document-qa-5` and `-6` when loops were charged there). A choice or polish after the search changes only the drawings it is meant for.
- No area edges nearly match: every gap was a whole rank or more. Of 310 components, 16 share neither row nor column with a sibling.
- Still open: Datadog on store-11 detours 424 px. Azure Firewall to the file server in `azure-hub-spoke` detours only 251 px but goes around the HR area, so length does not find it.
- The skill also drew its own principle and code flow without errors (`evals/.local/self-r1/`). It has no decision shape and only two line kinds, and its description excludes general flowcharts.

### Ranking of the 8 new scenarios

- Rankings are in `evals/.local/select-r1/owner-ranking.json`; `judge.mjs` there compares rules on both sets. The rule picked an owner favourite in 4 of 8, one of them a tie, against 11 of 12 on the scenarios it was found on. It missed `aws-booking-network`, `azure-hub-spoke`, `hybrid-factory-telemetry` and `k8s-gitops-service`.
- Always choosing `spread` gives 7 of 8 new and 7 of 12 old. Weight 6.5 per crossing with ties to `spread` gives 6 of 8 and 10 of 12, but contradicts the store-10 ranking of 2 crossings with 16 bends over 1 with 19. No tested rule is clearly better over all 20.
- The owner's reasons for three misses: `aws-booking-network` 2 and 3 are about equal, 2 is more symmetric. `hybrid-factory-telemetry` differs little; its two zones look balanced, and equal zone sizes in the other image would make them tie. `azure-hub-spoke` 1 has few small jogs but loses at once on the line that loops around from Azure Firewall to the file server; 2 still has a small jog to the HR web app and a solid line too close to the dashed logs line. `k8s-gitops-service` has no reason yet.
- `reasons.mjs` adds the longest detour of one line and the size balance of sibling scopes to the rule. A detour term repairs `azure-hub-spoke` by a margin of 0.1 and loses `azure-document-qa-6`; balance repairs only `k8s-gitops-service`. Neither is adopted. So the clear miss is a drawing flaw to fix at its source, not a weight.
- The owner named one defect: labelled lines that are too short (`aws-video-transcoding`: "object created", "submit job", "video"). Straight labelled lines that show less than 32 px beside their label occur in about half of the 20 cases under every setting (22 to 24 of 290 labels), so selection cannot fix them.
- `aws-booking-network` under `spaced` clips the label "resolve name" at the left page edge (x = -21), and no check reports it.

## Open questions for the owner

- No bundled icon exists for Google Cloud Pub/Sub, Dataflow, Firestore, Cloud Scheduler and App Engine, so they stay plain boxes. Azure Container Apps also stays plain: the catalog has `Worker Container App`, but no source confirmed that it is the service's icon.
- [Agent awareness research](../../research/skill-design/agent-awareness/0001-api-surface-projections.md): its first experiment, a uniform `--help` and `--schema` per agent-facing script measured by a paired eval, waits until the five tasks are done (owner, 2026-12-22).

## Next: fewer repair rounds

- **Owner's goal (2026-12-22):** fewer total tokens in one real use (thinking and repair included, eval judge excluded), faster, and more accurate diagrams. Quality must not get worse, and the key content and drawing standards accepted in earlier sessions must not change.
- Most tokens go into writing `spec.json`, thinking included: 1.7k output for a simple source, 5k to 8k for a complex one. Reading `SKILL.md` and the schema costs about 3k. Shorter text shows no measured saving, so move work into scripts instead.
- Done: the compiler repairs the spine ([evaluation](./evaluation.md#spine-repair-on-2026-12-22)).
- Done: the compiler settles clear icon cases ([evaluation](./evaluation.md#icon-settling-on-2026-12-22), [note 0009](../../research/diagrams/architecture-diagram/0009-accurate-icon-selection-from-long-catalogs.md#owner-decisions-2026-12-22-fewer-repair-rounds)). Replayed answers that need a repair fell from 17 to 8 of 24. The owner accepted the images of the two scenarios that changed.
- To check a later change: `node evals/.local/seed-suite/rework.mjs <old package> <new package> <slim run> <accepted run>`, then `bash evals/.local/speed/sync.sh now` and `node bench.mjs now all all 12` in `evals/.local/speed`. Its `ref.json` predates the icon change, so six drawings of `aws-booking-network` and `k8s-gitops-service` differ.

## Work in order

The owner set tasks 1 to 5 on 2026-12-22.

1. **Icons: done.** Cloud titles that spell another product (`PROVIDER_NAME_ONLY` in `resolve-icon.mjs`) need the provider's name, so `Grafana`, `Prometheus` and `Git repository` no longer take cloud icons. `Amazon S3` and `Azure Managed Grafana` resolve, and the fixture compares the vendor. The seed `aws-support-assistant-2` had borrowed the Azure icon for Grafana Cloud; its local copy now has `icon: null`, so its drawings differ from `E1/`.
2. **Speed: done.** The router computes static costs on first use and filters obstacles, labels and scope rules per row and column. All 60 drawings of the 20 seeds are byte-identical. Compiling store-11 took 41.2 and 37.7 s before, 32.8 and 23.7 s after. Tried without enough gain: reused search buffers (4%), a direction-aware heuristic (3% fewer steps), skipping repeated layouts (rare). A further gain needs fewer routed layouts, which changes drawings. `evals/.local/speed/` has `sync.sh <name>`, which copies the package, and `bench.mjs <name> all all 14`, which compares all 60 drawings with `ref.json` in about one minute.
3. **Tokens: done.** The owner accepted the slim `SKILL.md` (10.4 kB to 6.4 kB) on 2026-12-22; [evaluation.md](./evaluation.md#slim-skill-text-on-2026-12-22) has the comparison. `references/` went from 19.1 kB to about 15.5 kB by removing rules that `SKILL.md` or `--schema` states. No evaluation reads `references/`. To compare texts again, use `evals/.local/seed-suite/suite2.mjs` (corrected fact patterns), and never `suite.mjs`.
   - Open: `BACKWARDS_STORE_READER_ARROW` also asks for bucket and blob reads to point to the reader, which `SKILL.md` does not say.
4. **Review standard: prompt done, runs open.** The owner accepted `evals/baseline/review-prompt.md` on 2026-12-22. `baseline.json`, its scores and the reference images still describe `f7b7537`. **The owner decides** which agent makes the new baseline runs and when; then replace commit, scores and outputs together. Rank on new scenarios: the present 20 have all been used.
5. **Clean `evals/.local`: done**, from 365 MB to 141 MB. Kept: the runs that documents cite, the tech-humanizer files, the 20 seeds, the tools, the rankings, `select-r1/E1/` (the reference drawings) and `select-r1/s1/` (the drawings behind the rankings), and `worktree-patches/`. Passages above that name other run folders describe deleted files.

After these: the remaining note 0008 adjustments, which change the seed format; the author proposes them for after the release. `SKILL.md` already makes an explicit `view.spine` the default. Later evaluation: local-only workflow smoke (`EVAL_LOCAL_ONLY=true`, `npm run eval:scenario -- --skill architecture-diagram --agent local`, Qwen4-35B-A3B, thinking off, temperature 0.6), then `--agent local` with NVIDIA review and `--agent nvidia --baseline f7b7537`, and a representative Codex `gpt-6.1-terra` trial. Record results in [evaluation.md](./evaluation.md). Release approval remains open.

Known drawing flaws, accepted for now: 16 components that stand alone, Azure Firewall to the file server around the HR area in `azure-hub-spoke`, and small jogs or close lines. If a trial brings them back, first move a component, then try negotiated rerouting (PathFinder) with bounded rounds, or route the main path first. Do not merge lines into a shared road or retry roads before components.

Show the owner side-by-side images for any later change that alters drawings.

## Evidence and limits

On 2026-12-22 all four gates of `npm run check` passed after the icon, comment and speed changes, run concurrently, with 549 tests. Before the 2026-12-19 changes, `npm run check` passed all 457 tests and 42 synthetic replay checks. The 92 focused skill and evaluation tests also passed. They do not exercise the new confirmation callback with an actual renderer. Synthetic replay provides no model quality evidence.

`npm run skill:check` passed with the optional agnix check unavailable. The reference validator passed with `$env:PYTHONUTF8='1'` on Windows. The CLI listed each of the three released skills once. The candidate renderer's [author review](../../harness/skill-security-reviews.json) was renewed after checking the process calls and the new XML digest. The released copy is unchanged.

The separate `npm run security:scan -- incubator/architecture-diagram/candidate/architecture-diagram` did not pass on Windows. The scanner reported three INFO findings. The wrapper rejected the reported path `scripts\render.mjs` against the reviewed path `scripts/render.mjs`. Recheck on Linux without relaxing the exact-path check. This author review grants no release approval.

Keep local runs under `evals/.local/` out of commits. Separate frozen-seed diagnostics from clean generation and judging.

- The old NVIDIA store seed had 14 crossing pairs after an unrelated-zone bug was corrected. Reusing the graph without coordinates reached zero crossings in some searches. In `sem-v14/old`, 19 of 27 edges were straight and the page was still tall. `sem-v14/sample` is an author-modeled diagnostic with 28 edges and one remaining crossing. The hardest cross-cloud seed in `sem-v14/freshc2` collapsed to a narrow column. Zero crossings alone is inadequate.
- Intermediate fresh store runs with GLM and Nemotron scored 7 and 6 in `scenario-architecture-diagram-JW5zq1` and `scenario-architecture-diagram-bLUMBL` respectively. The historical C scores are 7 and 6.5. Generation and judging differ from the historical client. The runs predate the final loop. No superiority or release approval follows from these scores.
- The Mistral judge returned HTTP 410. Nemotron VL later returned HTTP 503. The old GLM/Nemotron run `model-2026-12-18T18-32-12-225Z-885989` recorded four first-pass provider errors in `results.jsonl`. Automatic retries were stopped at handoff. Its manifest may still say `in_progress`. There is no valid four-case score. Start a fresh run after the local loop works.
- The earlier [configuration](./evals/eval-config.json) selected `z-ai/glm-5.3-flash` for the seed and `moonshotai/kimi-k3.1-pro` for judging. The Kimi reference trial returned HTTP 429. The notes describe an earlier Nemotron success. Reconcile them after a controlled trial. This selection is provisional.

## Reproduction

For step 1, `evals/.local/select-r1/` holds the tools. `run.mjs <out> <concurrency>` lays out all 20 seeds under each setting, about 2.5 minutes at 12, and `--one <seed> <setting> <out>` does one. It uses the package copy in `pkg/`: copy changed scripts there, but keep the `prepareInput` export at the end of its `compile.mjs`. `s1/` is the state before step 1, `L3/` has label room, `D3/` no long loops and `E1/` even areas. `sync.sh` copies the scripts to `pkg/`, `totals.mjs <dirs>` compares runs, `sides.mjs`, `detour.mjs` and `structure.mjs` measure labels, loops and areas, and `render-cmp.mjs <before> <after>` renders pairs into `cmp/`. A third argument to `run.mjs` limits the seeds; `defects.mjs` counts short lines and clipped labels in it, `page.mjs` builds the blind page from `s2/` and `img/`, and `judge.mjs` compares rules. The four gates of `npm run check` (`check:repo`, `check:static`, `test`, `eval`) can run concurrently, in about 15 seconds.

Use Node.js 24: in PowerShell `$env:PATH="$env:LOCALAPPDATA/nvm/v24.23.0;$env:PATH"`; in Git Bash `export PATH="/c/Users/Kuraido/AppData/Local/nvm/v24.23.0:$PATH"` (a `$LOCALAPPDATA` drive path breaks the Bash PATH). Run Prettier as `node node_modules/prettier/bin/prettier.cjs` if `npx prettier` fails. Run `node incubator/architecture-diagram/candidate/architecture-diagram/scripts/compile.mjs --schema` for the current example and commands. Keep scratch files under `evals/.local/` and supply only the matching excerpt for the ADR example. Use [the shared evaluation commands](../../docs/prompt-evaluation.md) for model calls; do not call NVIDIA directly. Preserve prior runs and do not publish, merge or change branches as part of this handoff.

## Design background

Read [placement and routing feedback](../../research/diagrams/architecture-diagram/0005-chip-placement-routing-feedback.md), [partial position constraints](../../research/diagrams/architecture-diagram/0006-partial-position-constraints.md), [semantic zones](../../research/diagrams/architecture-diagram/0007-semantic-zones-and-spatial-models.md) and [C4 model views and seed structure](../../research/diagrams/architecture-diagram/0008-c4-model-views-and-seed-structure.md). The earlier agent-chosen grid and prompt-only experiments are historical context in `git show d940a8f:HANDOFF.md`.

## Existing owner constraints

Keep [the approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, flow-dependent hierarchy, explicit exposure and standby differences, and the [direction conventions](./candidate/architecture-diagram/SKILL.md#2-write-specjson). Maintain editable draw.io and Lucidchart-compatible output, portable artwork, attribution and plain labelled fallbacks. See [the release record](./evaluation.md#release-record) and [open artwork rights](../../research/diagrams/architecture-diagram/0003-bundled-icon-rights-need-explicit-notices.md). The former consumer-library experiment, audit history and remaining release questions are preserved in `git show d940a8f:incubator/architecture-diagram/HANDOFF.md`. They are outside this continuation.
