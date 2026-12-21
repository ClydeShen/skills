# Research: can lines be laid out before nodes, and regions last?

Date: 2026-12-22. Subject: whether the pipeline order (place nodes on a rank grid, convert to pixels and shrink-wrap boundaries, route, nudge) can be reversed to lines first, nodes second and regions last; whether an established algorithm does this; whether maze generation is relevant. Context: the demand re-measurement and gap widening of [`cell-layout.mjs`](../../../incubator/architecture-diagram/candidate/architecture-diagram/scripts/cell-layout.mjs) (`measureDemand`, `compactRanks`) helped only a little and the composition stays cramped. Feeds the choice of the next prototype after [note 0005](./0005-chip-placement-routing-feedback.md), [note 0006](./0006-partial-position-constraints.md) and the [root-cause note](./layout-root-cause-and-approaches-2026-12-16.md).

Confidence markers:

- **[official]**: the relevant part of official docs, a paper or a chapter was read on this date.
- **[official · summary only]**: only an abstract or overview was read.
- **[secondhand]**: a search result or course slides; not traced to the primary paper.
- **[inference]**: the author's judgment, with no direct evidence.

## Overview

| Question                                         | Finding                                                                                                                                                           | Strength | Confidence               |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------ |
| 1. Is there an established "lines first" method? | Yes in part: topology-shape-metrics fixes edge topology and bends before any coordinate, but it is not "lines before nodes": it needs an embedding of nodes first | Strong   | [official]               |
| Does it handle nested rectangular scopes?        | Only for c-planar, c-connected graphs; heavy, and the documented OGDF modules give no size or label guarantees                                                    | Medium   | [official]               |
| 2. Does routing-aware placement exist elsewhere? | VLSI estimates routing demand inside placement; it does not route first. Layered engines route last, as we do                                                     | Strong   | [secondhand], [official] |
| 3. Are regions-last methods usable here?         | Set visualisation draws regions after nodes, but its regions are irregular curves and may include non-members; user studies favour sets first                     | Medium   | [official]               |
| 4. Is maze generation relevant?                  | No as an algorithm. A spanning-tree skeleton plus attach appears in HOLA, Bubble Sets and network simplex, none of which is maze generation                       | Medium   | [official], [secondhand] |
| 5. What to prototype?                            | A: demand-aware placement cost (routing estimate inside the search). B: spine-first growth where each node is placed by routing its lines                         | Weak     | [inference]              |

## 1. Topology-shape-metrics: how close to "lines first"

### Evidence

- Tamassia's network-flow method draws an **embedded** 4-planar graph with the minimum number of bends in two phases: first the orthogonal shape (bends and angles per edge, a min-cost flow over faces), then compaction to coordinates. Bend minimisation is polynomial (O(n^3/2 log n), Cornelsen and Karrenbauer) only for a given embedding; deciding whether a bend-free drawing exists is NP-hard for 4-planar graphs in general. [official] (Handbook chapter 7, sections 7.3.2 and 7.5.)
- The classical limits: maximum degree four for point vertices; "the introduction of rectangular regions for vertices allows for larger graph degrees". [official]
- So the full order is: embedding (planarization, crossings turned into dummy nodes) then shape then metrics. Edge topology is fixed before coordinates, but the embedding is a graph property of node adjacency. No coordinates of nodes exist, yet nodes are not "placed after the lines"; the lines are placed relative to each other and the nodes fall out of the same solution. [inference]
- Vertices of prescribed size were added to compaction (Eiglsperger and Kaufmann, GD 2001, Kandinsky model with given vertex sizes). [secondhand]
- Clusters: Eades, Feng and Nagamochi draw clustered graphs with every cluster as a rectangle on an orthogonal grid: O(n) time, O(n^2) area, at most 3 bends per edge, for c-planar clustered graphs of maximum degree 4; the bound is tight. A connected clustered graph is c-planar when no edge crosses another edge or a cluster region. [official] (JGAA 3(4), 1999.)
- Di Battista, Didimo and Marcandalli (GD 2001) planarize a clustered graph by taking a maximal c-planar sub-clustered graph and inserting the remaining edges, then run a full topology-shape-metrics pipeline. [secondhand]
- OGDF `ClusterPlanarizationLayout` "implements the planarization approach for drawing clustered graphs"; its default planar layouter `ClusterOrthoLayout` is "a planar orthogonal drawing algorithm for c-planar, c-connected clustered graphs", with separate modules for c-connectivity (added edges when `simpleCConnect`) and for packing connected components. `OrthoLayout` requires an embedded planarized input and offers `separation`, `bendBound`, `margin` and `progressive`. [official] (OGDF class pages, read on the netlify mirror.)
- The OGDF pages say nothing about node sizes beyond corner overhang, edge labels or runtime. [official]
- HOLA's slides call yFiles' orthogonal layout topology-shape-metrics with the strategy "minimise crossings, then bends, then maximise compactness" and say it ignores symmetry and edge-length regularity. [secondhand]

### Recommendation for the project

Do not implement topology-shape-metrics. Its useful ideas are cheap to borrow without it: decide per-edge topology (which side of a node, which scope gate, which side of a neighbour) before geometry. Our pipeline already decides the crossing topology implicitly through the annealer's crossing cost. [inference]

### Relation to existing constraints

Cost for us: a planarity test and embedding, a min-cost flow and a compaction solver in plain `.mjs`, plus handling of non-planar seeds (cross-scope flows, shared services touch many scopes), degree above four, labels on lines, and icons with text. Our graphs routinely have hubs above degree 4, and c-connectivity (each scope induces a connected subgraph) fails whenever a scope holds unconnected components such as a standby stack; OGDF adds arbitrary edges for that case. [inference]

## 2. Other edge-first or routing-aware placement

### Evidence

- ELK Layered arranges nodes in layers, reorders them to minimise crossings, then computes node coordinates and bend points. Its option groups include `cycleBreaking`, `nodePlacement` and `edgeRouting`; the page does not state the order of cycle breaking and routing. [official · summary only] `hierarchyHandling=INCLUDE_CHILDREN` lays out a node and its descendants "in a single layout run". [official] Limits on cross-boundary alignment are in the [root-cause note](./layout-root-cause-and-approaches-2026-12-16.md), section 4.
- Graphviz dot: ranking by network simplex on a feasible (tight) spanning tree, then ordering, then positioning, then splines. [official] (Gansner et al., TSE 1993, section 2.) Routing is last.
- VLSI: routability-driven placement uses a fast congestion estimate during placement (RUDY, probabilistic L-shaped models, or a fast global router such as FastRoute, which is made fast because running a full global router repeatedly during placement is impractical); detailed placement may swap cells to relieve congestion. [secondhand] OpenROAD documents RUDY by default and a FastRoute alternative with congestion-driven inflation ([note 0005](./0005-chip-placement-routing-feedback.md)). [official] No chip flow routes first; the order is place, estimate demand, adjust, route.
- HOLA decomposes the graph into a "core" and subtrees, lays out the core first, then places the subtrees, then fine-tunes; users "like trees placed on outside". It starts with a force-directed untangling and uses incremental improvements. Its users prefer compactness, gridiness and symmetry, and dislike crossings, bends and long edges. [secondhand] (course slides; the paper itself was not read.)
- Metro-map and schematic layout and "flow-first" layouts were not read. They are not evidence here.

### Recommendation for the project

The honest summary is that the field does the reverse of the owner's proposal only at one level: placement is guided by a routing estimate, never by finished routes. Our `measureDemand` round re-measures after routing and then widens gaps, which is a feedback step; what the VLSI flow adds is demand as a cost inside the placement search, so that the search prefers placements with low peak demand, not only low crossing count. [inference]

### Relation to existing constraints

This is the estimator idea already named in [note 0005](./0005-chip-placement-routing-feedback.md) (swaps plus rerouting); the proposal below changes the cost function, not the move set. Both stay deterministic and dependency-free.

## 3. Regions last

### Evidence

- Bubble Sets, LineSets and KelpFusion all start from an already drawn graph. Bubble Sets routes closed curves around set members. It aims to enclose all members and to exclude non-members "if possible", so it can produce incorrect visualisations: non-members may sit inside a curve, and the regions can be disconnected. LineSets can pass through non-members. [official] (Rodgers et al., "A Task-Based Evaluation of Combined Set and Network Visualization", sections 3.2 to 3.4.)
- The same study found that techniques that draw the sets first (EulerView, SetNet) gave significantly faster user responses than those that draw the network first (Bubble Sets, KelpFusion, LineSets). [official] The study measured set-membership tasks on overlapping sets, not nested cloud scopes. [inference]
- Bubble Sets builds a potential field from spanning trees over the member points and takes isocontours. [secondhand] (search summaries of Collins, Penn and Carpendale, TVCG 2009; the paper was not read.) Nothing read says it can produce rectangles.
- Clustered orthogonal drawing treats each cluster as a rectangle that contains exactly its members and crossed only by edges that belong to the nesting (Eades et al. above). [official]

### Recommendation for the project

Regions-last is only valid if the members of a scope form a contiguous block before the rectangle is drawn, because a rectangle that contains a non-member is a false statement about the architecture ([note 0008](./0008-c4-model-views-and-seed-structure.md), "true and honest"). The annealer already moves each scope as a unit, and shrink-wrapping is regions-last at pixel level. The remaining opportunity is a smaller one: let scope padding be derived from the lines that cross its border (gates), after routing, rather than from a fixed pitch. Curved set-visualisation regions do not apply. [inference]

### Relation to existing constraints

Strict rectangular containment (ADR 0001, the verifier) rules out Bubble Sets style outputs. The set study also argues against treating regions as decoration: it supports keeping scopes as structure in the placement search, as now.

## 4. Maze generation versus maze routing

### Evidence and answer

- Lee, Hadlock and A* are maze **routing**: find a path between given terminals on a grid with obstacles. The pipeline already uses A* with rip-up. [inference]
- Maze **generation** (randomised DFS, Prim, Kruskal, Wilson) builds a random spanning tree of a grid so that every cell is reachable by exactly one path. Our problem has given terminals, directions, labels and a meaning for every line; a random spanning tree of the grid answers none of them. Not relevant as an algorithm. [inference]
- Loose analogy, with published layouts that use a spanning-tree skeleton: network simplex in Graphviz ranks nodes through a feasible tight spanning tree [official]; Bubble Sets uses spanning trees over member points [secondhand]; HOLA lays out a core and attaches trees around it [secondhand]. Eades et al. also lean on spanning structure for c-connectivity (a clustered graph is c-planar iff it is a sub-clustered graph of a connected c-planar one). [official] None of these is maze generation, and none lays out lines before nodes.
- A second, weaker analogy: scope borders as maze walls and gates as doors. Assigning each cross-scope line to one gate is a door-assignment problem on a graph of scopes. This is the author's reading, with no source. [inference]

### Recommendation for the project

Tell the owner: maze generation is not the tool; the useful part of the instinct is "skeleton first, then attach". The seed already supplies the skeleton: the view spine and the main relationships. Support relationships and leaf nodes attach to it, as HOLA does with subtrees. [inference]

## 5. Ranked experiments

Both keep seeds, scopes, router and verifier fixed, and compare against the committed state (7c46a21) on the same seeds. Judge by the owner's side-by-side images, with the numbers below as screens. [inference]

1. **A. Demand-aware placement cost (cheapest, route estimate inside the search).**
   - Change: in the `placement` cost of `place.mjs`, add a per-gap demand estimate on the rank grid: for each edge, count the rank gaps its L-shaped (or bounding-box) route crosses, as RUDY does, and add a convex penalty on gap demand above the available tracks (the same `TRACK` unit as `cell-layout.mjs`). Keep `compactRanks` as it is; it will then receive less lopsided demand.
   - Why first: one function and one weight, no new move set, the VLSI-proven step, and it addresses the cramped gaps at their source. Risk: demand can be traded against the spine band cost (`SPINE_STEP`, `SPINE_SPAN`), so tune the weight against the band constants. [inference]
   - Measure on the 12 same-facts seeds of the `compare-r1` set plus the large online-store scene: page width (limit 1400 px) and area per node; the maximum and 90th percentile of gap demand divided by gap width; crossings; bends; total routed length; spine direction preserved; runtime. Accept when width and area per node drop on most seeds with 0 crossings kept and no new spine reversal.
2. **B. Spine-first growth with routed insertion ("nodes follow their lines").**
   - Change: place the spine nodes in order on one band, then insert each remaining node, most-connected-to-placed first, at the candidate cell in its own scope that minimises the cost of its **actually routed** lines to already placed neighbours (routed length plus bends plus crossings plus a page-growth term), using the existing A* with rip-up on the partial layout. Scope blocks stay contiguous (cells only inside the scope's current rectangle, or the one cell row that extends it). Ties break by a fixed order, so it is deterministic. This is the closest buildable version of "lines first, nodes second, regions shrink-wrapped last". Related: the growth prototype of the [root-cause note](./layout-root-cause-and-approaches-2026-12-16.md) used graph costs only, and [note 0008](./0008-c4-model-views-and-seed-structure.md) lists "does spine-first grown placement beat annealing" as unverified; this adds routed cost to the insertion. [inference]
   - Cost: a routed evaluation per candidate. Bound it to at most 8 candidates per node, and route only the new node's edges.
   - Measure: as in A, plus runtime against the annealer and the count of seeds where the main flow reads forward (left to right or top to bottom) on all spine steps. Accept only if it beats A on the owner's images; otherwise keep A.
3. **Not recommended now: planarisation and clustered topology-shape-metrics.** The cost in section 1 is large and the benefit (bends) is not what the owner judges; try only if A and B leave crossings or bends as the main defect. [inference]

Run order: A, then B with A's cost reused as the tie-breaker for candidate cells. Real-agent trials stay with the owner.

## Not verified

- The primary HOLA paper (TVCG 2016): the Springer and IEEE pages did not return an abstract and the Monash PDF returned 403; only course slides were read. The yFiles description comes from those slides; the yFiles documentation page returned 404.
- Bubble Sets primary paper: the host timed out; spanning-tree construction is from search summaries. KelpFusion's and MapSets' papers were not opened.
- Di Battista et al. (GD 2001) and Eiglsperger and Kaufmann (GD 2001): Springer returned a redirect; only search summaries were read.
- How OGDF represents cluster boundaries inside the planarization, whether rectangular clusters survive compaction in `ClusterOrthoLayout`, runtime on graphs with hundreds of nodes, and handling of labels: not stated on the class pages.
- ELK Layered's exact phase order: the algorithm page lists only layering, crossing reduction and placement. The ELK layout-process documentation URL returned 404.
- Metro-map layout, "flow-first" layouts, and the Handbook of Algorithms for Physical Design Automation chapter on congestion (only its search snippet).
- Maze-generation algorithm properties are the author's general knowledge, not read on this date.
- Whether experiments A and B improve the owner's judgment: nothing was built or run.

## Decisions for the owner

- Whether to prototype A first (cost only, lowest risk) or go straight to B (a larger change that matches "lines first" more closely).
- Whether a cramped but crossing-free result is judged worse than a slightly wider one, which sets the weight between page width and gap demand in A.

## Sources

All opened on 2026-12-22 unless marked.

- https://ogdf.netlify.app/classogdf_1_1_cluster_planarization_layout.html: `ClusterPlanarizationLayout` modules and defaults (redirect target of ogdf.uos.de).
- https://ogdf.netlify.app/classogdf_1_1_cluster_ortho_layout.html: `ClusterOrthoLayout`, c-planar, c-connected graphs, options.
- https://ogdf.netlify.app/classogdf_1_1_ortho_layout.html: `OrthoLayout`, embedded planar input, options.
- https://www.cs.brown.edu/people/rtamassi/gdhandbook/chapters/orthogonal.pdf: Handbook of Graph Drawing and Visualization chapter 7, network-flow bend minimisation, degree limit, rectangular vertices.
- https://jgaa.info/index.php/jgaa/article/download/paper16/2948: Eades, Feng, Nagamochi, drawing clustered graphs on an orthogonal grid.
- https://www.graphviz.org/documentation/TSE93.pdf: Gansner et al., dot, network simplex on a feasible tree (text extracted locally).
- https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html: ELK Layered description and option groups.
- https://eclipse.dev/elk/reference/options/org-eclipse-elk-hierarchyHandling.html: `INCLUDE_CHILDREN`.
- https://www.cs.kent.ac.uk/people/staff/pjr/SetNetPostPrint.pdf: Rodgers et al., Bubble Sets, LineSets, KelpFusion analysis and the sets-first result.
- https://www.cs.ubc.ca/~tmm/courses/547-15/slides/emily-hola.pdf: course slides on HOLA (secondhand).
- https://openroad.readthedocs.io/en/latest/main/openroad/gpl/README.html: routability-driven global placement (read for [note 0005](./0005-chip-placement-routing-feedback.md)).
- Search results only (secondhand): Collins, Penn and Carpendale, Bubble Sets (https://dblp.uni-trier.de/rec/journals/tvcg/CollinsPC09.html); Di Battista, Didimo and Marcandalli, GD 2001 (https://rd.springer.com/content/pdf/10.1007/3-540-45848-4_5.pdf); Eiglsperger and Kaufmann, GD 2001 (https://link.springer.com/doi/10.1007/3-540-45848-4_11); routability-driven placement summaries (https://web.eecs.umich.edu/~imarkov/pubs/conf/iccad11-simplr.pdf).
