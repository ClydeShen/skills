# Research: why compiled layouts stay below the baseline, and which approaches were missed

Date: 2026-12-16. Subject: the root cause of the gap between compiled `architecture-diagram` layouts and the [baseline images](../../../incubator/architecture-diagram/evals/baseline/README.md), and the layout approaches the project has not tried. Context: the owner asked for a deeper analysis after the lane grid, growth placement and boundary-first placement all fell short; the answer feeds the choice of the next placement design.

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, a tool's README, or a paper page was read.
- **[official · summary only]**: only an abstract or overview was read, or the page does not cover the detail.
- **[secondhand]**: a third-party description, such as a search result summary; not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command run on the stated date.

## Overview

| Question                                     | Recommendation                                                                                                                     | Strength of evidence | Confidence |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ---------- |
| 1. What does the baseline do that we do not? | It composes by flows and roles. Crossings, straight edges and compactness follow from that composition; they are not its objective | strong               | [measured] |
| 2. Why can our pipeline not reproduce it?    | The spec has no words for that composition, and graph algorithms cannot infer it from topology                                     | strong               | [measured] |
| 3. Are the comparisons sound?                | No. Each comparison changed the generator and the pipeline together                                                                | medium               | [official] |
| 4. Does an existing engine solve it?         | No. Hierarchical engines do not align across boundaries; constraint layout on leaf nodes can                                       | medium               | [official] |
| 5. Which untried approach fits best?         | The agent writes integer grid cells with a check loop; scripts compact spacing. A relational solver is not needed so far           | medium               | [measured] |

## 1. What the baseline does that compiled layouts do not

### Evidence

All four baseline diagrams came from package `f7b7537`. That package has no compiler: the agent writes the draw.io XML itself, renders the PNG, inspects it and fixes it ([baseline README](../../../incubator/architecture-diagram/evals/baseline/README.md), `git ls-tree f7b7537`). [official]

Geometry measured on 2026-12-16 with `check-layout.mjs` and a script over the absolute cell boxes. "Straight" means that the connector has no waypoints and its end centres share a row or a column. [measured]

| Scene | Version                        | Crossings | Straight edges | Page        | Area per node |
| ----- | ------------------------------ | --------- | -------------- | ----------- | ------------- |
| A     | baseline                       | 0         | 9/14           | 1260 × 882  | 79k           |
| A     | growth prototype               | 0         | 7/14           | 1224 × 1000 | 87k           |
| 02    | baseline                       | 0         | 15/16          | 1392 × 796  | 100k          |
| 02    | lane grid (frozen NVIDIA spec) | 0         | 12/13          | 1788 × 896  | 114k          |
| 02    | boundary-first prototype       | 0         | 8/13           | 1040 × 1888 | 151k          |
| C     | baseline                       | 0         | 19/28          | 1360 × 1438 | 72k           |
| C     | lane grid (frozen NVIDIA spec) | 5         | 7/26           | 1646 × 2784 | 170k          |
| C     | boundary-first prototype       | 11        | 10/27          | 2000 × 1984 | 147k          |

- In the small scenes the prototypes come close to the baseline. In the two deeply nested scenes the baseline gets zero crossings, mostly straight edges and half the area per node at the same time; no compiled version gets all three. [measured]
- A count of node pairs in different boundaries that share a row or a column did not separate the baseline from the compiled versions (for example C: 34/272 against 42/278). Cross-boundary alignment as such is not the distinguishing trait. [measured]
- Direction of solid connectors in the baseline, by the larger of the horizontal and vertical offset between end centres [measured]:
  - A and 02: all solid connectors run right or vertically.
  - B: 4 right, 4 left. Employees → chat web app runs right; Staff → Blob → ingestion function → AI Search and Azure OpenAI runs left. The two flows face each other and meet at one middle column of shared services; Key Vault and Application Insights sit in that column, so the dashed connectors from both sides mirror each other.
  - C: 11 right, 3 left. Checkout → Payments → NAT gateway → Stripe runs back towards the column of external parties, so egress leaves through the same side as ingress.
- Other traits visible in the baseline images [inference]:
  - Data stores sit beside the service that uses them: OpenSearch next to Search, Redis next to Cart.
  - Build and deploy sit above the region; observability and secrets sit below or above the shared column.
  - The standby region sits below the primary.

### Recommendation for the project

Treat zero crossings, straight edges and compactness as consequences of a composition. Do not use them as the objective. The composition decisions are:

- which flows exist, and the direction of each;
- which nodes several flows share, and where they sit (the middle);
- the side of the page that each external party is on;
- the band of each auxiliary role (build above, telemetry below);
- which data store sits next to which user.

### Relation to existing constraints

This is the "abstraction boundary" finding in `HANDOFF.md`, but in the opposite direction. That finding moved pixel geometry from the agent to code, which was correct. The move also took the composition decisions away from the agent, and nothing in the code makes them.

## 2. Why the current pipeline cannot reproduce it

### Evidence

- The lane-grid spec has three bands per node (`upper`, `spine`, `lower`), a column number and a stack order within one cell (`scripts/ortho-layout.mjs`, `lane` and `stackOrder` handling). It cannot state two facing flows (B), a main flow on two rows with free row order per column (C), or a flow that runs back (C). [official]
- The semantic spec of the growth prototypes removes `lane` and `col` and keeps one `flow` list. That list is a single path in one direction, so B and C are still not expressible. [official]
- Every placement cost tried (crossings, distance, L2 variance, page area, rigid blocks) reads only the graph. Role, which path is main, and the side an external party belongs on are not in the topology. [inference]
- User studies agree that minimising crossings is not enough:
  - Dwyer et al. (2009): the orthogonal layout "was particularly difficult for users, even though it had the fewest edge crossings of all the layouts". [official]
  - In the HOLA study, users preferred gridiness, symmetry, compactness and trees placed on the outside. [secondhand]

### Recommendation for the project

Change what the agent states, not only how the code searches. The agent states composition as relations, for example: flow F2 runs leftward; this node sits in the middle column; this node is in the same row as that one; this node is in the top band. Code turns the relations into geometry.

### Relation to existing constraints

This agrees with the agreed principle of agent awareness (`knowledge/skill-design/skill-design-principles.md` section 7): judgment goes to the agent, arithmetic goes to scripts. Composition is judgment; coordinates are arithmetic. The lane grid made the agent supply arithmetic (columns); the semantic spec took away its judgment (composition).

## 3. Whether the comparisons are sound

### Evidence

- The baseline runs used Claude Code, and the later reruns used `claude-sonnet-5-5` (`evaluation.md`). [official]
- The compiler path was compared with `gpt-6-luna`, NVIDIA one-shot specs or hand-written specs. `HANDOFF.md` records that a fresh full skill run of the compiler path "is not yet measured". [official]
- On 2026-12-15 Codex `gpt-6.1-terra` with the old package (the agent writes the XML) scored 80/100 from the owner (`evaluation.md`, "owner: 80, 65 and 40"). [official]

### Recommendation for the project

Separate generator and pipeline in the next comparison: the same model, the baseline package against the compiler package, through `npm run eval:scenario`. Until then, "the compiler is below the baseline" may partly measure the weaker generator. [inference]

### Relation to existing constraints

`npm run eval:scenario -- --skill architecture-diagram --agent claude --repeat 2` spends the owner's Claude quota; ask first (`HANDOFF.md`).

## 4. Whether an existing engine solves it

### Evidence

- ELK Layered `hierarchyHandling=INCLUDE_CHILDREN` lays out the whole hierarchy in one run. [official] A maintainer states that it "only considers the whole hierarchy for edge crossings but not for the placement of nodes and the direction of edges", that layer constraints are not honoured across groups, and that ELK Layered does not support swimlanes (elkjs issue 327). [official]
- elkjs 0.12.2, `EPL-2.0 OR GPL-3.0-or-later`, unpacked size 8,246,066 bytes, no runtime dependencies (`npm view elkjs`, 2026-12-16). [measured]
- Graphviz dot does not honour `rank=same` across clusters without `newrank`. [secondhand]
- yFiles has a partition grid with swimlanes, but it is commercial. [official · summary only]
- fCoSE constraints (fixed position, alignment, relative placement) apply to leaf nodes whatever their group. [official]
- Mermaid's v13 research measured a deterministic grid placer with each group as a rigid block. Rigid blocks broke 2 of 9 facing edges on deeply nested fixtures, because a block is placed by its first link. This is the same failure as the boundary-first prototype. [official]
- D2 TALA is open source (MPL-2.0) since D2 v0.9.0. It accepts pinned coordinates from a model and routes them, and it picks the best of three seeds. It is written in Go. [official]
- awslabs diagram-as-code has no graph layout: containers have a direction, children keep list order, and stacks and compass link sides do the rest. [official]
- HOLA (libdialect in Adaptagrams) is C++ under LGPL-2.1+. [official]

### Recommendation for the project

Do not adopt a hierarchical engine as the fix; none aligns across boundaries. elkjs is usable as a measured comparison point, at 8 MB. [inference]

### Relation to existing constraints

The zero-dependency rule allows vendoring MIT code; EPL-2.0 vendoring is possible, but the size is a cost for the owner to accept.

## 5. The best untried approach

### Evidence

- Holodeck (CVPR 2024), human ranking (mean reciprocal rank, MRR): an LLM gives relational constraints and a solver places objects, MRR 0.706. LLM absolute coordinates score 0.364, the same as random placement (0.369). [official]
- Visual feedback helps most when it is specific and actionable. A strong model gains mainly because a verifier stops it from accepting too early (TikZ visual-verification study, 2026). [official]
- WebCoLa is MIT TypeScript. It has a separation-constraint solver (`vpsc.ts`), stress majorization (`descent.ts`), alignment and groups. [official]
- **Oracle test, 2026-12-16.** The baseline's own node centres were turned into integer grid cells and fed to the growth prototype's pixel stage and the package's router, with no placement code. [measured]
  - C: 0 crossings, 17/27 straight edges (baseline 19/28), but the page is 1872 × 2272 (baseline 1360 × 1438), which is over the 1400 width limit.
  - B: 0 crossings, page 1026 × 1280 (baseline 1360 × 830).
  - 02 is not a valid oracle: the spec and the baseline do not have the same nodes, and the grid conversion merged columns across Azure and AWS.
  - Placement explains most of the gap. The pixel stage spends about 1.5 to 2 times the baseline's area, because it gives every row and column a fixed generous pitch.
- **Agent writes cells, 2026-12-16.** `codex exec` with `gpt-6.1-terra` got each semantic spec, short composition guidance and the prototype's check output, and wrote integer cells `[col, row]` (at most three check rounds, 71 seconds for all four). [measured]
  - C: 0 errors, 0 crossings, 15/27 straight edges, page 1232 × 2288. The composition matches the baseline, including the payment chain back to Stripe.
  - A: 0 errors, 0 crossings, 7/14 straight edges, page 1344 × 1152.
  - 02: 0 errors, 0 crossings, but 4 columns and a 784 × 2400 page; the guidance asked for at most 7 columns and did not ask for a landscape page.
  - B: 0 errors, 5 crossings: Key Vault and Application Insights went to the bottom row.
  - This is a probe outside `npm run eval:*`, so it is geometry evidence, not a quality score.

### Recommendation for the project

Ranked:

1. **The agent writes integer grid cells, with a check loop.** This replaces the three bands and the column number with free `[col, row]` cells. The compiler checks boundary rectangles and reports errors, crossings and page shape back to the agent. The probe above reached the oracle's crossings in three of four scenes without any placement code. [measured]
2. **Scripts compact the spacing.** Each row and column takes only the space its content and boundary edges need, and fan-out ports use more than one side. The oracle shows this as the remaining gap after placement. Deterministic; no agent judgment. [measured]
3. **Relational spec plus constraint solver.** Use it only if 1 and 2 fall clearly short of the baseline. The probe gives no sign of that so far. [inference]

A render, critique and edit loop and elkjs stay unranked: the check loop in option 1 already gives specific feedback, and elkjs does not align across boundaries.

### Relation to existing constraints

- Options 1 and 2 are deterministic once the cells are written, and add no dependency.
- They are open-world: cells and guidance, not platform templates.
- Option 1 replaces the lane/col contract, so it is a clean cutover of `compile.mjs --schema`, `SKILL.md` and the lane-grid path after the owner accepts images.

## Not verified

- The HOLA small-network results: only course slides were read; the paper PDF and the IEEE page were not reachable.
- The yFiles partition grid API: the documentation pages render client-side and returned no text.
- WebCoLa's constraint API documentation: the homepage returned HTTP 403; only the source tree was read.
- Whether the full skill path with the baseline's model reaches the baseline score: not run. `npm run eval:scenario --agent codex` fails on this machine: promptfoo 0.125.0 accepts only Codex CLI 0.156.1, and that CLI cannot use `gpt-6.1-terra` with the ChatGPT account (HTTP 400 `model_not_in_accessible_catalog`). promptfoo 0.128.0 takes the supported version from the installed SDK (read in its `dist` source); the bump to it and to `@openai/codex-sdk@0.178.0` is not tried.
- Whether option 2 closes the area gap: not built.

## Decisions for the owner

- Whether to bump promptfoo to 0.128.0 and the Codex SDK pin to 0.178.0, so that `npm run eval:scenario` can run Codex with the current model.

## Sources

- https://eclipse.dev/elk/reference/options/org-eclipse-elk-hierarchyHandling.html: ELK hierarchy handling option.
- https://github.com/kieler/elkjs/issues/327: maintainer statement on INCLUDE_CHILDREN limits and swimlanes.
- https://eclipse.dev/elk/reference/options/org-eclipse-elk-partitioning-activate.html: ELK partitioning semantics.
- https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html: ELK Layered options and defaults.
- https://registry.npmjs.org/elkjs/latest: elkjs version, license and size.
- https://graphviz.org/docs/attrs/compound/: Graphviz edges between clusters.
- https://forum.graphviz.org/t/failed-to-place-nodes-from-different-clusters-in-the-same-rank/3321: `rank=same` across clusters.
- https://www.cs.ubc.ca/~tmm/courses/547-15/slides/emily-hola.pdf: slides on the HOLA paper and its user study.
- https://github.com/mjwybrow/adaptagrams: libdialect, libcola, libavoid and their license.
- https://github.com/tgdwyer/WebCola: WebCoLa source tree and license.
- https://ivis-at-bilkent.github.io/cytoscape.js-fcose: fCoSE constraint types.
- https://github.com/mermaid-js/mermaid/blob/develop/v13/docs/research/architecture-layout.md: Mermaid grid placer and its rigid-block measurements.
- https://d2lang.com/blog/tala-is-open-source: TALA license, objectives and pinned coordinates.
- https://github.com/awslabs/diagram-as-code/blob/main/doc/introduction.md: container direction, stacks and link positions.
- https://github.com/mingrammer/diagrams: Graphviz-based diagrams library.
- https://github.com/structurizr/structurizr/blob/main/structurizr-dsl/src/main/java/com/structurizr/dsl/AutoLayoutParser.java: Structurizr autoLayout parameters.
- https://petra.isenberg.cc/publications/papers/Dwyer_2009_ACO.pdf: Dwyer et al. 2009 user study on layouts.
- https://arxiv.org/html/2312.09067: Holodeck, relational constraints against absolute coordinates.
- https://arxiv.org/html/2310.12128v2: DiagrammerGPT plan and audit loop.
- https://arxiv.org/html/2508.15222v2: critic VLM with relational edits.
- https://arxiv.org/html/2606.15693: imperfect visual verification on TikZ.
- https://arxiv.org/html/2506.15860: UGGLY sketch to fCoSE constraints.
