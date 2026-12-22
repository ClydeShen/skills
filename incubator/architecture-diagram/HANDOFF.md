# Architecture Diagram handoff

Updated 2026-12-22 in Auckland. Reply in Chinese and write repository content in English. The orchestrator plans and verifies; Sonnet (or Haiku for small tasks) subagents execute with disjoint write scopes. Tell executors never to run `npm run fix`, `git checkout` or `git restore`, and never to delete a `.local` directory: one reverted the orchestrator's edits.

## Resume here

Stay in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `d2fc1f9`.

**On 2026-12-22 the owner closed the drawing iterations and took the current drawings (`34dd621`) as the new baseline. Tasks 1 and 2 in "Work in order" are done; continue with task 3.** Do not reopen layout tuning without a new flaw from the owner or a trial. `compile.mjs --schema` owns the executable v2 format; [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) holds the accepted seed design.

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
- Actors are plain boxes: icon resolution skips them (`ACTOR_ICON_IGNORED` note).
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

## Work in order

The owner set tasks 1 to 5 on 2026-12-22. Only the measurements below are done.

1. **Icons: done.** Cloud titles that spell another product (`PROVIDER_NAME_ONLY` in `resolve-icon.mjs`) need the provider's name, so `Grafana`, `Prometheus` and `Git repository` no longer take cloud icons. `Amazon S3` and `Azure Managed Grafana` resolve, and the fixture compares the vendor. The seed `aws-support-assistant-2` had borrowed the Azure icon for Grafana Cloud; its local copy now has `icon: null`, so its drawings differ from `E1/`.
2. **Speed: done.** The router computes static costs on first use and filters obstacles, labels and scope rules per row and column. All 60 drawings of the 20 seeds are byte-identical. Compiling store-11 took 41.2 and 37.7 s before, 32.8 and 23.7 s after. Tried without enough gain: reused search buffers (4%), a direction-aware heuristic (3% fewer steps), skipping repeated layouts (rare). A further gain needs fewer routed layouts, which changes drawings. `evals/.local/speed/` has `sync.sh <name>`, which copies the package, and `bench.mjs <name> all all 14`, which compares all 60 drawings with `ref.json` in about one minute.
3. **Tokens: in progress.** The owner agreed to continue on 2026-12-22.
   - Written, not committed: a slim `SKILL.md` (10.4 kB to 6.0 kB, 1123 tokens by `skill:check`) and the matching link in `tools/README.md`. Field formats stay only in `--schema`, judgement rules only in `SKILL.md`. The 1555 and 11332 tokens quoted earlier were the released copy in `skills/`, not the candidate.
   - Running: run `model-2026-12-22T02-45-18-361Z-a85155`, log `evals/.local/seed-suite/run1.log`. It compares the arms `old` (text of `348b898`), `slim` and `schema-only` on 4 scenarios, 3 repeats each, with GLM seeds. `suite.mjs` there grades each seed by program: clean validation plus a list of facts per scenario. No image judge is needed. List results with `node evals/.local/seed-suite/table.mjs evals/.local/model-<end time>.json`. If the run was cut off, resume it by its run ID.
   - One trial of `slim` on `azure-document-qa` scored 0.82 (`INVALID_SPINE` and two missed facts). One sample decides nothing.
   - Known fault of the old text: older seeds draw reads as `Aurora -> Catalog`, `Pinecone -> Assistant` and `Salesforce -> MCP`, against the rule that queries point to the store.
   - Next: compare the arms in pairs. If `slim` is not worse, show the owner the text and the result before the commit. If it is worse, find the rule that was lost and put it back. Then remove repeated rules from `references/`; no evaluation reads those files, so keep each rule once and lose none. The direction rule, standby rule, `zones`/`via` rule and forbidden symbols are the main repeats.
4. **Review standard.** `evals/baseline/review-prompt.md` is behind the accepted standard. It asks about detours and crossings, but not about structure first (aligned areas, similar sizes, rows and columns), long loops, visible line beside labels, short dashed lines or clipped labels. Align it with "How a person reads a diagram", as concepts and without the owner's numbers. `baseline.json`, its scores and the reference images still describe `f7b7537`: the owner moved the baseline, so replace commit, scores and outputs together from new runs. A new prompt makes old scores incomparable, so settle the prompt before the runs. Rank on new scenarios: the present 20 have all been used.
5. **Clean `evals/.local`** (360 MB, 292 entries, ignored by Git, so deletion is final). The owner wants as much removed as possible; nothing is deleted yet. List what goes before deleting.
   - Keep: `case-design/` and `step2-snapshot/` (tech-humanizer stage B, only copies), `nvidia-rate.json` (shared rate limit), `eval-slot.mjs` (named in `.claude/settings.local.json`), `security*`, and the tech-humanizer runs that the root handoff names.
   - Reduce: from `select-r1/` keep the seeds, the tools, `owner-ranking.json` and `E1/` as the new reference; from `zone-r1/` the 12 seeds; from `order-r1/` the two rankings.
   - Remove: all `fixture-*`, the loose one-off scripts in the root, `adr-payment-example`, `demand-probe`, `demandcost-probe`, `sem-v14`, the `scenario-architecture-diagram-*` runs, `seed-r2`, `spine-r1`, `compare-r1`, `sep-r1`, `band-probe`, `grow-probe`, `profile-r1`, `self-r1`. Check `runs/` (38 MB) and the older `model-*` files first: `evaluation.md` of intent-modeling, homeostat and architecture-diagram cite some as evidence. Their results are in those documents, so either keep the cited files or mark the citation as removed.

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

Keep [the approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, flow-dependent hierarchy, explicit exposure and standby differences, and the [direction conventions](./candidate/architecture-diagram/references/relationships.md). Maintain editable draw.io and Lucidchart-compatible output, portable artwork, attribution and plain labelled fallbacks. See [the release record](./evaluation.md#release-record) and [open artwork rights](../../research/diagrams/architecture-diagram/0003-bundled-icon-rights-need-explicit-notices.md). The former consumer-library experiment, audit history and remaining release questions are preserved in `git show d940a8f:incubator/architecture-diagram/HANDOFF.md`. They are outside this continuation.
