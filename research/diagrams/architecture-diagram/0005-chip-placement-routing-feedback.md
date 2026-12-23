# Research: placement and routing feedback for architecture diagrams

Date: 2026-12-18. Subject: whether chip physical design offers useful approaches for the candidate diagram skill. Context: the owner observed that node positions, connector endpoints and routes interact, and asked whether the current algorithm closes that loop.

Confidence markers: **[official]** means primary documentation was read; **[inference]** is project judgment; **[measured]** refers to recorded project measurements, not a new experiment.

## Overview

| Question                  | Finding                                                                                                                        | Strength of evidence | Confidence              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------- | ----------------------- |
| Is chip design analogous? | Yes: placement, access points, routing and congestion interact; diagram semantics and readability impose different objectives. | strong               | [official], [inference] |
| Is there a feedback loop? | Routing has local repair and the agent can revise cells after checks; automatic route-to-placement optimization is absent.     | strong               | [official], [inference] |
| What should be tried?     | Evaluate bounded node swaps and port alternatives with rerouting, guarded by semantic and visual constraints.                  | medium               | [inference]             |

## 1. Placement and routing feedback

### Evidence

OpenROAD global placement uses the RePlAce analytic placer and has a routability-driven mode. It estimates congestion with RUDY by default or, at greater runtime cost, FastRoute; its documented inflation parameters and thresholds steer placement away from congested regions ([global placement](https://openroad.readthedocs.io/en/latest/main/openroad/gpl/README.html)). Its detailed router has pin access analysis, track assignment, initial detailed routing, search and repair, and design-rule checking ([detailed routing](https://openroad.readthedocs.io/en/latest/main/openroad/drt/README.html)). These are cooperating stages, not evidence that a single algorithm globally solves every placement and routing choice. [official]

Graph drawing research directly addresses ports, crossing reduction and hierarchical diagrams ([Schulze thesis](https://rtsys.informatik.uni-kiel.de/~biblio/downloads/theses/cds-dt.pdf)). Architecture diagrams differ from chips: connections have direction and meaning, boundaries represent real containment, and a reader must understand flows. A multilayer chip can route across layers; a diagram cannot conceal crossings that way. Short wires and high density alone are inappropriate quality targets. [official], [inference]

### Recommendation for the project

Keep the agent's semantic composition, then experiment with a bounded feedback loop: compile and route; identify conflict participants; propose a legal same-boundary swap or move and alternative endpoint assignments; reroute affected links; evaluate the whole diagram; accept only a guarded improvement and otherwise restore the best candidate. Rerouting only affected links is an optimization to verify, since changed geometry can affect other paths. Maintain a limit, deterministic tie-breaking and a best-known snapshot. [inference]

Separate hard constraints (architecture fidelity, containment, valid routes) from ranked quality criteria (crossings, text collisions, detours, bends, compactness and flow readability). Avoid trading semantic damage for a smaller crossing count. Render and compare with owner-approved baseline images. [inference]

### Relation to existing constraints

This proposes an experiment, not a new dependency or decision to replace cells. The owner previously required no new package dependency, preservation of composition, and side-by-side image review; see [handoff](../../../HANDOFF.md). A relational solver should only replace cells if clearly better.

## 2. The present loop and its limits

### Evidence

The agent supplies grid cells; `cell-layout.mjs` sizes rows and columns; `compile.mjs` validates cells and calls routing. `ortho-layout.mjs` considers endpoint candidates and routes with a search, commits routes in order, revisits conflicted connectors, and refines labels. The checker reports geometric problems and the agent can change the specification and repeat. Thus there is route repair and an agent-driven feedback loop, but no automatic search over node swaps after routing. [official]

The [handoff](../../../HANDOFF.md) records that fan-out connectors remain on one side in a known case, and that the previous automatic lane placement search was removed. The [prior root-cause study](./layout-root-cause-and-approaches-2026-12-16.md) records that baseline-derived cells gave zero crossings on scene C, while an agent cell probe gave five crossings on B; these are limited geometry probes, not full skill quality scores. The [evaluation](../../../incubator/architecture-diagram/evaluation.md) records a tuning regression where fixing checker findings damaged the owner's preferred layout. [measured]

### Recommendation for the project

Start with fixed inputs and compare: current routing; endpoint reassignment alone; then legal node swaps plus endpoint reassignment. Record crossings, label collisions, bends, page shape, semantic constraint violations, runtime and side-by-side images. Include cases where a swap fixes a crossing and where minimizing crossings makes composition worse. Compare full fresh sessions separately through the shared scenario runner. [inference]

### Relation to existing constraints

Never move a node across its actual boundary, delete a node or change relationship meaning to satisfy a geometric check. Improvements on fixed specs do not establish model quality or release readiness.

## Not verified

- No prototype or new benchmark was run; effectiveness, runtime and robustness of the proposed loop are unknown.
- No claim is made that all crossings are avoidable or that an optimum is unique.
- No full clean-session comparison or owner image judgment was performed for this research.

## Decisions for the owner

- Judge the experimental diagrams against the baseline if a prototype is subsequently built; no adoption decision follows from this research alone.

## Sources

- https://openroad.readthedocs.io/en/latest/main/openroad/gpl/README.html: global placement and routability options.
- https://openroad.readthedocs.io/en/latest/main/openroad/drt/README.html: detailed routing phases.
- https://rtsys.informatik.uni-kiel.de/~biblio/downloads/theses/cds-dt.pdf: port-aware layered drawing and crossing reduction.
