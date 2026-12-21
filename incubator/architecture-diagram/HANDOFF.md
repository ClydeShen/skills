# Architecture Diagram handoff

Updated 2026-12-21 in Auckland (second session). Reply in Chinese and write repository content in English. The orchestrator plans and verifies; Sonnet (or Haiku for small tasks) subagents execute with disjoint write scopes.

## Resume here

Stay in `D:\Repos\skills` on `work/architecture-diagram-routing-research`. The spine round is committed on top of `40c021e`, not pushed; see the root handoff for what stays uncommitted. Inspect `git status --short --branch` and run `npm run git:check`. Preserve all work, published snapshots, other skills, unrelated worktrees and the baseline. Show content changes to the owner before a commit.

**The next session continues the design discussion with the owner.** Read [note 0008](../../research/diagrams/architecture-diagram/0008-c4-model-views-and-seed-structure.md) first, then [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) (accepted 2026-12-19). `compile.mjs --schema` owns the executable v2 format.

## Owner decisions of 2026-12-21

- Direction agreed: seed changes are **structural schema and data-contract changes**, not a growing vocabulary of verbs or labels. Balance abstraction against detail; closed enums only where the drawing depends on them.
- The professional reference is the **C4 model** (deployment plus dynamic diagrams, model and views). First principle: draw a professional architecture diagram. Note 0008 section 6 proposes five criteria.
- Agreed framing: model (multi-dimensional facts) → view (projection) → layout (solved geometry), with verification against model and view. The owner's analogies (orthographic projection; JSON Forms data versus UI schema) hold with the limits recorded in note 0008 section 1.
- Agreed priority: compare against the #90 agent-cell version first (done, below), then the view spine and relationship layers.
- Input stays technical documents plus user decisions; code or IaC reverse engineering stays out of scope.

## Owner decisions of 2026-12-21 (second session)

- **View spine accepted.** `view.spine` (ordered component ids) and `view.direction` (`lr` default, `tb`) are in the v2 seed; omitted spines are derived as the longest main path from an actor, else an entry. Spine monotonicity along the axis is a hard placement constraint; `properties.mjs` reports `SPINE_BACKWARD`. The owner judged the `spine-r1` images better than the previous algorithm and accepted them.
- **Relationship layers rejected for now.** `kind: main|support` and `key[]` stay: [notation.md](./candidate/architecture-diagram/references/notation.md) allows only solid and dashed lines and splits the view before a third kind.
- **Icons need research first.** The owner cannot judge the icon redesign alone; research note 0009 (accurate icon selection from long catalogs) is being written. Local audit of 24 agent specs: 455 components, 212 resolved, 85 named but unresolved (exact-title matching misses acronyms, plurals, product variants, ambiguous titles and scope vendor), 158 icon null or omitted although many assets exist. Unresolved icons are only warnings and fall back to plain boxes.

## Spine round results (verified by the orchestrator)

- `evals/.local/spine-r1/index.html` (not committed): 12 compare-r1 seeds × derived and explicit spine, all 24 deliveries with 0 errors. Spines no longer read backward, but they still climb as a staircase (store-11: entry chain at the bottom, core at the top; xcloud-7 turns up after the Transit Gateway). Crossings: 1 new in store-10, store-11 and docqa-5 explicit; the old algorithm had 0 everywhere. Derivation picked the upload path in docqa (staff → blob) and none in xcloud (no actor).

## Earlier results of 2026-12-21 (verified by the orchestrator)

- `incubator/architecture-diagram/evaluation.md` converted to LF. Full `npm run check`: 494/494 tests, 42/42 replay checks; `npm run skill:check` ok (unreferenced-script warnings only).
- Verifier independence: new [expected-zones.mjs](./candidate/architecture-diagram/scripts/expected-zones.mjs) derives zone paths and membership chains from the raw seed without importing `zoneModel`. `properties.mjs` reports `EXPECTATION_MISMATCH` when the normalizer disagrees. Twelve tests in [expected-zones.test.mjs](./evals/expected-zones.test.mjs), including injected corruption. No disagreement on existing fixtures.
- Same-facts comparison in `evals/.local/compare-r1/` (`index.html`, `NOTES.md`, `metrics.json`; not committed): the 12 #90 agent-cell specs (A, B, 02, C × 3) converted to v2 and laid out by the current algorithm. Agent cells: 62 crossings in total, up to 18 per diagram, several over-width pages. Algorithm: 0 crossings and 0 errors in all 12. On the online store (store-11) the algorithm lost the flow composition: the entry chain sits at the bottom and the main path reads bottom-up. Roles and the 02 step mapping were hand-modelled from the scenarios. The owner said the direction feels right but has not formally judged the images.
- Pipeline finding: placement is globally solved, not grown. `place.mjs` runs a deterministic multistart simulated annealer on grid ranks; `initial()` ignores flows and entry points; seed semantics act only as cost biases (`role`, main versus support weight, flow turns). Scope boxes are sized bottom-up after placement. Routing is sequential A* with limited rip-up, then a render-and-verify retry loop.

## Open questions for the owner

1. Icon design: decide after note 0009 (error instead of warning for unresolved icons with explicit `icon: null` as the escape; actors with a neutral User icon).
2. Note 0008: approve the order of the five structural adjustments and the terms for `GLOSSARY.md` (deployment node, infrastructure node, container instance, model, layer, spine, basis). `GLOSSARY.md` is unchanged.
3. Scope endpoints: when both ends of a relationship are scopes, `zoneModel` and `expected-zones.mjs` both test containment against the peer scope's parent. The contract does not state this; keep it, or treat the peer scope itself as the containment test. `via` hops that start or end at a scope have no explicit rule.

## Work in order

1. Keep the spine on one cross-axis band: penalize cross-axis offsets between consecutive spine nodes and the spine's total cross-axis span, allowing a staircase only where scope nesting forces it. Rerun `spine-r1` and show the owner side-by-side images.
2. Make an explicit `view.spine` the instructed default in `SKILL.md`; keep derivation as the fallback.
3. Icons: review note 0009 with the owner, then implement the chosen resolver design with an audit-based fixture.
4. Then the remaining adjustments in the approved order, one at a time, each with its own side-by-side review.
5. Later evaluation: local-only workflow smoke (`EVAL_LOCAL_ONLY=true`, `npm run eval:scenario -- --skill architecture-diagram --agent local`, Qwen4-35B-A3B, thinking off, temperature 0.6), then `--agent local` with NVIDIA review and `--agent nvidia --baseline f7b7537`, and a representative Codex `gpt-6.1-terra` trial. Record results in [evaluation.md](./evaluation.md). Release approval remains open.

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
