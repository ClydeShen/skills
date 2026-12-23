# Research: partial position constraints for architecture diagrams

Date: 2026-12-18. Subject: whether fixed, one-axis and free positions within boundaries can improve layout. Context: the owner wants the agent to state architecture while the algorithm chooses geometry.

Confidence: **[primary]** denotes material read in a primary paper or project documentation; **[inference]** is a proposal, not a measured result.

## Overview

| Question                          | Finding                                                                                                                      | Strength | Confidence  |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| Is partial placement established? | Yes: fixed anchors, alignment, separation, relative position and containment are researched graph-drawing constraints.       | Strong   | [primary]   |
| Does it improve this skill?       | It could give the optimizer a larger valid search space while retaining semantic composition; this has not been tested here. | Weak     | [inference] |

## 1. What the algorithms support

### Evidence

The [fCoSE paper](https://yoksis.bilkent.edu.tr/pdf/files/15807.pdf) describes compound graph layout with fixed positions, alignment and relative placement. Its fixed-position constraint specifies both coordinates; alignment and relative-placement constraints are separate. It does not establish that its fixed-node API independently pins one absolute axis. [primary]

[SetCoLa](https://jhoffswell.github.io/website/resources/papers/2018-SetCoLa-EuroVis.pdf) translates declarative axis alignment and relative-position constraints into WebCoLa constraints. The [separation-constraint graph-drawing paper](https://users.monash.edu/~mwybrow/papers/dwyer-gd-2006.pdf) describes axis-specific inequalities with alignment, page and non-overlap constraints. Fixing an absolute x while freeing y can be expressed in a constraint formulation, but support and behavior must be verified for each specific engine. [primary, inference]

[ELK Layered](https://eclipse.dev/elk/blog/posts/2025/25-08-21-layered.html) separates layer assignment, crossing reduction, placement and routing, and offers interactive strategies. Its [constraint guide](https://eclipse.dev/elk/blog/posts/2023/23-01-09-constraining-the-model.html) warns some constraints require application-side processing. ELK Fixed preserves an existing layout; it is not evidence that arbitrary partial pins are honored in Layered ([ELK Fixed](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-fixed.html)). [primary]

### Recommendation for the project

Prototype four freedoms: a hard anchor; one constrained axis with the other free; a relative relation such as same row or left-of; and an unpositioned node restricted to its actual boundary. Treat an initial coordinate as a soft hint unless explicitly marked fixed. Preserve containment, graph direction and user-specified requirements; report infeasible hard constraints instead of silently relaxing them. [inference]

### Relation to existing constraints

The current compiler requires a unique integer `cell` for every node and validates rectangular boundaries; a missing or partial coordinate is not currently accepted. A new interface and placement algorithm would be needed. The owner previously required no new package dependency and replacement of cells only when clearly better; compare rather than assume. [primary, inference]

## 2. Evaluation and risks

### Evidence

The [previous fixed-seed study](../../../incubator/architecture-diagram/evaluation.md#fixed-seed-composition-probes-on-2026-12-18) found that moving a standby group reduced crossings but introduced a label collision and increased a detour. The [earlier baseline analysis](./layout-root-cause-and-approaches-2026-12-16.md) found that composition, not graph topology alone, distinguishes the baseline. These observations do not measure partial constraints. [primary]

### Recommendation for the project

Hold the semantic graph, boundaries, model, router, and quality checks fixed. Compare exact cells, a smaller set of anchors plus partial constraints, and a minimal semantic-only seed. Measure constraint violations, crossings, labels, detours, page dimensions, latency, failures and side-by-side images over several scenarios. Route candidates and feed congestion back to placement; retain the best valid result, with explicit search limits and deterministic seeds. Include deliberate contradictory constraints and insufficient boundary space. [inference]

### Relation to existing constraints

Semantic membership and user intent are hard constraints; aesthetic anchors and compactness should not silently override them. A diagram can have no crossings and still misrepresent the architecture. Owner review and clean scenario evaluation remain necessary. [inference]

## Not verified

- No implementation, benchmark, model call or image comparison was performed for partial pins.
- No claim that a particular library provides independently fixed absolute x/y coordinates, solves hierarchical placement and routing together, or needs no runtime dependency.
- No proof that an existing solver meets this repository's runtime, license, portability or visual quality constraints.

## Sources

- [fCoSE paper](https://yoksis.bilkent.edu.tr/pdf/files/15807.pdf): compound graphs, fixed nodes and constraints.
- [SetCoLa paper](https://jhoffswell.github.io/website/resources/papers/2018-SetCoLa-EuroVis.pdf): declarative axis and positional constraints.
- [Dwyer et al.](https://users.monash.edu/~mwybrow/papers/dwyer-gd-2006.pdf): separation-constrained layout and edge-routing criteria.
- [ELK Layered overview](https://eclipse.dev/elk/blog/posts/2025/25-08-21-layered.html): phases and interactive placement.
- [ELK constraint guide](https://eclipse.dev/elk/blog/posts/2023/23-01-09-constraining-the-model.html): constraint-processing caveats.
- [ELK Fixed](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-fixed.html): preservation of existing layout.
