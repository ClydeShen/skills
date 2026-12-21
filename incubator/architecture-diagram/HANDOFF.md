# Architecture Diagram handoff

Updated 2026-12-22 in Auckland. Reply in Chinese and write repository content in English. The orchestrator plans and verifies; Sonnet (or Haiku for small tasks) subagents execute with disjoint write scopes. Tell executors never to run `npm run fix`, `git checkout` or `git restore`, and never to delete a `.local` directory: one reverted the orchestrator's edits.

## Resume here

Stay in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `7c46a21` and contains all layout, icon, profiling and experiment work up to 2026-12-22. See the root handoff for the files left uncommitted.

**The next session implements the four approved layout changes under "Work in order", step 1.** Read `scripts/compile.mjs` (`compileSpine`, `compilePlacement`, `placeOnce`) and `scripts/place.mjs` (`placeAndRoute`, `placementGraph`) first. `compile.mjs --schema` owns the executable v2 format; [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) holds the accepted seed design.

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

## What the code holds now

- Line separation: `lineSeparation` in `check-layout.mjs` and `nudgeRoutes` in `ortho-layout.mjs`. Keep both as a last polish and a measurement.
- Icon resolver: `resolve-icon.mjs`, `assets/icon-aliases.json`, 72-row fixture.
- Demand spacing: `measureDemand` and `compactRanks(..., channels)` in `cell-layout.mjs`; `compilePlacement` routes, measures, compacts again and keeps the lower-scoring pass. Stacked sibling boundaries share edges.
- Spine band cost: `SPINE_STEP`, `SPINE_SPAN` and `ROUTED_BAND` in `place.mjs`. To be removed.
- Experiment A: `DIAGRAM_PLACE_DEMAND=1` adds `demandCost` to the annealer. Experiment B: `DIAGRAM_PLACER=grow` selects `grow.mjs`. To be deleted.
- Profiling: `DIAGRAM_PROFILE=<file>` writes step times and counts; nothing goes to stdout.

## Findings that decide the next step

All runs use the same 12 seeds. Files are under the ignored `evals/.local/order-r1/`.

- Totals as crossings/bends/advisories: before (`spine-r1`) 3/174/57, current 5/168/40, current without band 3/168/29, A 5/169/33, A without band 4/156/25. Without the band, store-11 still has 2 crossings against 1 before.
- No fixed setting wins. In the second ranking the owner's earlier favourite against current without band is 5-6-1, and against A without band 6-6.
- Fewest bends finds the owner's first choice among those three images in 10 of 12 cases; the other two tie on bends. Pairwise agreement is 72% in round 1 and 84% in round 2. In round 1 the best pick was weaker: bends + 2.5 per crossing gave 6 clear hits, 2 ties and 4 misses. Page area, spine cross-axis span and close line pairs do not predict the owner's choice.
- The compiler's score charges 900 per crossing and 6 to 18 per bend. The owner preferred 2 crossings with 16 bends over 1 crossing with 19 on store-10.
- Two byte-identical image pairs were ranked one place apart, so a one-place difference is noise.
- Routing takes 84-92% of the wall time and the demand second pass can double it. Runs on 2026-12-22 took 3 to 50 seconds each.
- Rankings: `owner-ranking.json`, `owner-ranking-2.json`. Analysis: `analyze.mjs`, `select.mjs`. `pkg-noband/` is a throwaway package copy with the band constants at 0.
- [Note 0011](../../research/diagrams/architecture-diagram/0011-route-first-layout-order.md) covers route-first ordering; B failed because a straight spine band exceeds the 1400 px page.

## Open questions for the owner

- Gold icon labels, reviewed without web lookup (`evals/.local/gold-review-2026-12-22.md`): add the Grafana rows and compare vendors in the test? Does AWS "Git Repository" for `Git repository` count as borrowing? Not checked: whether the compiler's `needVendor` guard stops `Grafana` in an Azure scope from taking the Azure icon.
- [Agent awareness research](../../research/skill-design/agent-awareness/0001-api-surface-projections.md): run its first experiment, a uniform `--help` and `--schema` per agent-facing script measured by a paired eval?

## Work in order

1. Make the four approved changes, one at a time, with `npm run check` after each:
   1. Remove the band cost and its tests in `spine-band.test.mjs`. Keep the hard rule that the spine only moves forward.
   2. Delete `grow.mjs`, `grow.test.mjs`, the `DIAGRAM_PLACER` branch and the `probe` argument. They stay recoverable from this commit.
   3. Lay out each diagram with three settings without the band: before (no demand pass), current, and current with `demandCost`. Select by fewest bends with a moderate crossing weight, about 2.5 bends per crossing. Errors still disqualify a result.
   4. Bound the time: run the settings in parallel and reject over-wide placements before routing. Measure with `DIAGRAM_PROFILE`.
2. Test the selection rule on new scenarios that took no part in the two rankings, and show the owner side-by-side images. The rule was found on these 12 cases and may be fitted to them.
3. Fix the gold-label findings the owner accepts.
4. Make an explicit `view.spine` the instructed default in `SKILL.md`; keep derivation as the fallback.
5. Continue with the remaining note 0008 adjustments in the approved order, one at a time, each with its own side-by-side review.
6. Later evaluation: local-only workflow smoke (`EVAL_LOCAL_ONLY=true`, `npm run eval:scenario -- --skill architecture-diagram --agent local`, Qwen4-35B-A3B, thinking off, temperature 0.6), then `--agent local` with NVIDIA review and `--agent nvidia --baseline f7b7537`, and a representative Codex `gpt-6.1-terra` trial. Record results in [evaluation.md](./evaluation.md). Release approval remains open.

The owner decides at step 2, on the images.

## Evidence and limits

Before the 2026-12-19 uncommitted changes, `npm run check` passed all 457 tests and 42 synthetic replay checks. The 92 focused skill and evaluation tests also passed. They do not exercise the new confirmation callback with an actual renderer. Synthetic replay provides no model quality evidence.

`npm run skill:check` passed with the optional agnix check unavailable. The reference validator passed with `$env:PYTHONUTF8='1'` on Windows. The CLI listed each of the three released skills once. The candidate renderer's [author review](../../harness/skill-security-reviews.json) was renewed after checking the process calls and the new XML digest. The released copy is unchanged.

The separate `npm run security:scan -- incubator/architecture-diagram/candidate/architecture-diagram` did not pass on Windows. The scanner reported three INFO findings. The wrapper rejected the reported path `scripts\render.mjs` against the reviewed path `scripts/render.mjs`. Recheck on Linux without relaxing the exact-path check. This author review grants no release approval.

Keep local runs under `evals/.local/` out of commits. Separate frozen-seed diagnostics from clean generation and judging.

- The old NVIDIA store seed had 14 crossing pairs after an unrelated-zone bug was corrected. Reusing the graph without coordinates reached zero crossings in some searches. In `sem-v14/old`, 19 of 27 edges were straight and the page was still tall. `sem-v14/sample` is an author-modeled diagnostic with 28 edges and one remaining crossing. The hardest cross-cloud seed in `sem-v14/freshc2` collapsed to a narrow column. Zero crossings alone is inadequate.
- Intermediate fresh store runs with GLM and Nemotron scored 7 and 6 in `scenario-architecture-diagram-JW5zq1` and `scenario-architecture-diagram-bLUMBL` respectively. The historical C scores are 7 and 6.5. Generation and judging differ from the historical client. The runs predate the final loop. No superiority or release approval follows from these scores.
- The Mistral judge returned HTTP 410. Nemotron VL later returned HTTP 503. The old GLM/Nemotron run `model-2026-12-18T18-32-12-225Z-885989` recorded four first-pass provider errors in `results.jsonl`. Automatic retries were stopped at handoff. Its manifest may still say `in_progress`. There is no valid four-case score. Start a fresh run after the local loop works.
- The earlier [configuration](./evals/eval-config.json) selected `z-ai/glm-5.3-flash` for the seed and `moonshotai/kimi-k3.1-pro` for judging. The Kimi reference trial returned HTTP 429. The notes describe an earlier Nemotron success. Reconcile them after a controlled trial. This selection is provisional.

## Reproduction

Use Node.js 24: in PowerShell `$env:PATH="$env:LOCALAPPDATA/nvm/v24.23.0;$env:PATH"`; in Git Bash `export PATH="/c/Users/Kuraido/AppData/Local/nvm/v24.23.0:$PATH"` (a `$LOCALAPPDATA` drive path breaks the Bash PATH). Run Prettier as `node node_modules/prettier/bin/prettier.cjs` if `npx prettier` fails. Run `node incubator/architecture-diagram/candidate/architecture-diagram/scripts/compile.mjs --schema` for the current example and commands. Keep scratch files under `evals/.local/` and supply only the matching excerpt for the ADR example. Use [the shared evaluation commands](../../docs/prompt-evaluation.md) for model calls; do not call NVIDIA directly. Preserve prior runs and do not publish, merge or change branches as part of this handoff.

## Design background

Read [placement and routing feedback](../../research/diagrams/architecture-diagram/0005-chip-placement-routing-feedback.md), [partial position constraints](../../research/diagrams/architecture-diagram/0006-partial-position-constraints.md), [semantic zones](../../research/diagrams/architecture-diagram/0007-semantic-zones-and-spatial-models.md) and [C4 model views and seed structure](../../research/diagrams/architecture-diagram/0008-c4-model-views-and-seed-structure.md). The earlier agent-chosen grid and prompt-only experiments are historical context in `git show d940a8f:HANDOFF.md`.

## Existing owner constraints

Keep [the approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, flow-dependent hierarchy, explicit exposure and standby differences, and the [direction conventions](./candidate/architecture-diagram/references/relationships.md). Maintain editable draw.io and Lucidchart-compatible output, portable artwork, attribution and plain labelled fallbacks. See [the release record](./evaluation.md#release-record) and [open artwork rights](../../research/diagrams/architecture-diagram/0003-bundled-icon-rights-need-explicit-notices.md). The former consumer-library experiment, audit history and remaining release questions are preserved in `git show d940a8f:incubator/architecture-diagram/HANDOFF.md`. They are outside this continuation.
