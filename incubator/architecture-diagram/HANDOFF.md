# Architecture Diagram handoff

Updated 2026-12-19 in Auckland. The owner asked to capture this direction before continuing implementation. Reply in Chinese and write repository content in English.

## Resume here

Stay in `D:\Repos\skills` on `work/architecture-diagram-routing-research`. HEAD and the last observed `origin/main` were `d940a8fa30ac329cb9ce5b00846c7598b8656429` (#90). **The work is uncommitted.** Run `git status --short --branch` and `npm run git:check`. Preserve tracked and untracked changes. A fresh checkout of HEAD has the old grid-cell implementation. Work only in the [authoring package](./candidate/architecture-diagram/SKILL.md) and its associated research and checks. Leave published snapshots, other skills, unrelated worktrees and the baseline unchanged.

**Read [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) first.** The owner accepted the design direction on 2026-12-19. The [worked example](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md#worked-example) and [acceptance experiments](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md#acceptance-experiments) describe the intended behavior. The field names and `2.0` marker are provisional. The existing `--schema` and `--verify` commands use the earlier format. Do not feed the ADR example directly to them.

**Start with one testable case.** Use [checkout step 3](./evals/scenarios/c.md) to represent two business relationships and three visible connectors through NAT. Derive the expected properties from the seed before placement. Accept equivalent layouts and reject an unsupported departure from EKS. The [controlled test](./evaluation.md#checkout-boundary-and-source-checks-on-2026-12-19) shows why an internally consistent drawing can still misrepresent the document.

The agent interprets the document once. The installed skill must generate, verify, repair and deliver locally, with all geometry chosen by the algorithm. Keep source review separate. Use NVIDIA only through external evaluation. Preserve the existing work while replacing assumptions that conflict with the decision.

## Current implementation and gaps

- [Seed validation and compilation](./candidate/architecture-diagram/scripts/compile.mjs) expose the coordinate-free schema, semantic-only validation and a standalone `--verify`. Existing complete `cell` grids remain readable for old fixtures. New seeds use `--semantic`. The current model takes a direct `boundary` or `null` and an optional exact `zones` sequence. It lacks the ADR's distinction between unknown membership and freedom of placement. `--source` checks numbering only.
- [Boundary transitions](./candidate/architecture-diagram/scripts/zones.mjs) derive minimal paths through the common ancestor. [Routing](./candidate/architecture-diagram/scripts/ortho-layout.mjs) considers ports, orthogonal candidates, visibility-grid A*, ordered transit and rerouting. [Placement](./candidate/architecture-diagram/scripts/place.mjs) searches deterministic global arrangements. [Rank compaction](./candidate/architecture-diagram/scripts/cell-layout.mjs) fits content and scope titles. Real crossings, bends, detours and failed routes drive another round of moves and routing. Do not fall back to unverified geometry or silently remove a difficult edge.
- [Verification](./candidate/architecture-diagram/scripts/properties.mjs) snapshots expected properties before placement. It reads the resulting cells and uses continuous segment clipping independently of the router's grid. A candidate no longer carries an answer key for boundary checks. [Rendering](./candidate/architecture-diagram/scripts/render.mjs) saves viewer metrics with an input digest when Chromium is used. The standalone verifier reads the adjacent `.render.json` if present. Desktop can return only a PNG. Distinguish XML checks, viewer checks and visual review in the report.
- **Unfinished** — static verification runs inside compilation. The optional `inspect(xml) -> { xml, render }` hook and bounded retry code exist. No normal command yet renders a staged candidate, reads it back, retries on viewer findings and writes only the accepted outputs. The current separate render/verify commands can detect a failure after export. Keep this gap in scope when connecting the new seed to the runtime.

## Work in order

1. **Test the proposed meaning first.** Read [the current schema and compiler](./candidate/architecture-diagram/scripts/compile.mjs), [the verifier](./candidate/architecture-diagram/scripts/properties.mjs) and [regression tests](./evals/semantic-layout.test.mjs). Use the ADR example to test relationships, flow order, compulsory hops and partial membership. Include missing NAT, a false exception with invented evidence and an unknown subnet. Keep the source check and the drawing check independently testable.
2. **Derive both inputs from the same facts.** Validate and freeze the new format, then derive permissible geometry and independent obligations. Use the existing placement and routing code where possible. Preserve legacy fixtures and reject unsupported constraints explicitly. Check that repairs cannot change the seed, invent membership or silently omit a call.
3. **Complete the runtime loop.** Connect `compileSpine(spec, { inspect })` to staged local rendering in one package command. Return actual read-back XML and fresh viewer metrics. Feed violations into [placement and routing](./candidate/architecture-diagram/scripts/place.mjs), including changes to whole groups. Test a viewer-only error that forces a different candidate, stale metrics, retry exhaustion, the documented renderer fallback and relocation without new dependencies. Deliver only matching accepted outputs. Preserve prior good files on failure.
4. **Use the same command in the skill and trials.** Update [the skill instructions](./candidate/architecture-diagram/SKILL.md) and [scenario configuration](./evals/scenarios.json) together. Review the uncommitted runner changes for seed generation, isolated image review and frozen-reference review. Remove duplication and keep the shared runner generic. Select models in [the skill configuration](./evals/eval-config.json).
5. **Control one variable at a time.** Freeze a seed to compare placement or routing. Freeze the algorithm to compare extraction from the document. Then run fresh end-to-end scenarios. Use [the baseline](./evals/baseline/README.md) only for evaluation. Compare all four cases side by side, especially `aws-online-store` at wiki width. The owner judges the final images. Exceeding the baseline remains open.

## Evidence and limits

`npm run check` passed all 457 tests and 42 synthetic replay checks. The 92 focused skill and evaluation tests also passed. They do not exercise the new confirmation callback with an actual renderer. Synthetic replay provides no model quality evidence.

`npm run skill:check` passed with the optional agnix check unavailable. The reference validator passed with `$env:PYTHONUTF8='1'` on Windows. The CLI listed each of the three released skills once. The candidate renderer's [author review](../../harness/skill-security-reviews.json) was renewed after checking the process calls and the new XML digest. The released copy is unchanged.

The separate `npm run security:scan -- incubator/architecture-diagram/candidate/architecture-diagram` did not pass on Windows. The scanner reported three INFO findings. The wrapper rejected the reported path `scripts\render.mjs` against the reviewed path `scripts/render.mjs`. Recheck on Linux without relaxing the exact-path check. This author review grants no release approval.

Keep local runs under `evals/.local/` out of commits. Separate frozen-seed diagnostics from clean generation and judging.

- The old NVIDIA store seed had 14 crossing pairs after an unrelated-zone bug was corrected. Reusing the graph without coordinates reached zero crossings in some searches. In `sem-v14/old`, 19 of 27 edges were straight and the page was still tall. `sem-v14/sample` is an author-modeled diagnostic with 28 edges and one remaining crossing. The hardest cross-cloud seed in `sem-v14/freshc2` collapsed to a narrow column. Zero crossings alone is inadequate.
- Intermediate fresh store runs with GLM and Nemotron scored 7 and 6 in `scenario-architecture-diagram-JW5zq1` and `scenario-architecture-diagram-bLUMBL` respectively. The historical C scores are 7 and 6.5. Generation and judging differ from the historical client. The runs predate the final loop. No superiority or release approval follows from these scores.
- The Mistral judge returned HTTP 410. Nemotron VL later returned HTTP 503. The old GLM/Nemotron run `model-2026-12-18T18-32-12-225Z-885989` recorded four first-pass provider errors in `results.jsonl`. Automatic retries were stopped at handoff. Its manifest may still say `in_progress`. There is no valid four-case score. Start a fresh run after the local loop works.
- The current [configuration](./evals/eval-config.json) selects `z-ai/glm-5.3-flash` for the seed and `moonshotai/kimi-k3.1-pro` for judging. The Kimi reference trial returned HTTP 429. The notes describe an earlier Nemotron success. Reconcile them after a controlled trial. This selection is provisional.

## Reproduction

Use Node.js 24. The local installation used here is `$env:LOCALAPPDATA/nvm/v24.23.0`. These are the existing low-level commands, pending the integrated runtime entry point. Run from the repository root. Put a copy of the semantic seed and the matching source in a fresh scratch directory as `spec.json` and `scenario.md`. Leave previous runs intact.

```powershell
$src = 'incubator/architecture-diagram/candidate/architecture-diagram/scripts'
$work = 'evals/.local/diagram-scratch'
node --test 'incubator/architecture-diagram/evals/*.test.mjs'
node --test evals/scenario-suite.test.mjs evals/vision-judge.test.mjs
node "$src/compile.mjs" --schema
node "$src/compile.mjs" --validate "$work/spec.json" --semantic --source "$work/scenario.md"
node "$src/compile.mjs" "$work/spec.json" "$work/diagram.drawio"
node "$src/render.mjs" "$work/diagram.drawio"
node "$src/compile.mjs" --verify "$work/spec.json" "$work/diagram.drawio"
node "$src/check-layout.mjs" "$work/diagram.drawio"
```

Use only [the shared evaluation commands](../../docs/prompt-evaluation.md) for model calls. Do not call NVIDIA directly. Start with one store run. The `--baseline` command below is the work-in-progress NVIDIA re-review of the stored image only. It must not be reported as fresh generation.

```powershell
npm run eval:scenario -- --skill architecture-diagram --agent nvidia --case aws-online-store --repeat 1 --cache off
npm run eval:scenario -- --skill architecture-diagram --agent nvidia --case aws-online-store --baseline f7b7537 --cache off
npm run eval:scenario -- --skill architecture-diagram --agent nvidia --repeat 2 --cache off
```

Run [the repository checks](../../AGENTS.md) before delivery. Preserve the model, settings, failures, isolation and sample counts in [evaluation.md](./evaluation.md). Do not publish, merge or change branches as part of this handoff.

## Design background

Read [placement and routing feedback](../../research/diagrams/architecture-diagram/0005-chip-placement-routing-feedback.md), [partial position constraints](../../research/diagrams/architecture-diagram/0006-partial-position-constraints.md) and [semantic zones](../../research/diagrams/architecture-diagram/0007-semantic-zones-and-spatial-models.md). The earlier agent-chosen grid and prompt-only experiments are historical context in `git show d940a8f:HANDOFF.md`.

## Existing owner constraints

Keep [the approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, flow-dependent hierarchy, explicit exposure and standby differences, and the [direction conventions](./candidate/architecture-diagram/references/relationships.md). Maintain editable draw.io and Lucidchart-compatible output, portable artwork, attribution and plain labelled fallbacks. See [the release record](./evaluation.md#release-record) and [open artwork rights](../../research/diagrams/architecture-diagram/0003-bundled-icon-rights-need-explicit-notices.md). The former consumer-library experiment, audit history and remaining release questions are preserved in `git show d940a8f:incubator/architecture-diagram/HANDOFF.md`. They are outside this continuation.
