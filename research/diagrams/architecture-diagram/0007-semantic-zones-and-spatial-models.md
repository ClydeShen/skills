# Research: semantic zones and spatial navigation models

Date: 2026-12-18. Subject: existing models for node membership and meaningful path transitions across architecture zones. Context: the owner asks whether game navigation, spatial topology and hierarchical design can inform architecture-diagram seeds.

Confidence: **[primary]** is documented by a primary source; **[inference]** is an untested project proposal.

## Overview

| Question                                  | Finding                                                                                                                               | Strength | Confidence  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| Is there a close spatial model?           | IndoorGML connects semantic spaces, boundaries and a state-transition graph, including multiple spatial layers.                       | Strong   | [primary]   |
| Does it model architecture automatically? | No: deployment, trust and information-flow meaning still require explicit architecture facts and a separate graphical interpretation. | Medium   | [inference] |
| What can games contribute?                | Navigation areas, transitions and path restrictions are useful mechanisms; a high cost alone does not prohibit passage.               | Strong   | [primary]   |

## 1. Models and their limits

[IndoorGML 2.0](https://docs.ogc.org/is/22-045r5/22-045r5.html) represents spaces and boundaries alongside a graph of nodes and transitions. Its navigation extension distinguishes navigable from non-navigable spaces, and space layers can represent different properties of the same space. This provides a useful analogy for zones, authorized transitions and multiple views. It is an indoor-navigation standard, not an architecture-diagram interchange specification. [primary, inference]

[OGC Simple Features](https://docs.ogc.org/is/99-050/99-050.pdf) defines interior, boundary and exterior and the DE-9IM topological relation matrix. Those geometric relations can check whether drawn paths enter or leave polygons; they do not establish a network path, security property, or whether a crossing is authorized. [primary, inference]

[Unreal Engine navigation areas](https://dev.epicgames.com/documentation/unreal-engine/navigation-components-in-unreal-engine) alter pathfinding costs within volumes. A high-cost area can still be used if it is the cheapest available path; a hard forbidden crossing requires a hard exclusion, not merely a penalty. [primary, inference]

For architecture itself, [C4 deployment diagrams](https://c4model.com/diagrams/deployment) model nested deployment nodes and deployed software instances. [Microsoft's architecture diagram guidance](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/design-diagrams) distinguishes data-flow diagrams and trust boundaries. Neither source proves that every drawn connector specifies an exhaustive physical route. [primary, inference]

## 2. Implication for the candidate

Represent separately: (1) zones with type and provenance; (2) component membership, including unknown; (3) directed relationships and any supported path facts; (4) boundary transitions, mandatory waypoints and forbidden transit when stated or justified; and (5) the rendered geometry. A 2D crossing is a visible claim that may mislead, not proof that the real flow transits a network. A zone hierarchy is not automatically a terrain elevation model: deployment, trust, ownership and logical groups may overlap rather than nest. [inference]

The existing seed stores nested boundaries, endpoint relationships and complete cells; its router and checker infer transitions from drawn geometry. It cannot express an independently specified ordered sequence of required/forbidden zones for each edge. Open-world unknowns must not become invented routes, guaranteed network facts or blanket permissions. A route that cannot satisfy confirmed constraints should report a conflict, not silently cross. [inference]

The next experiment can hold the same graph and router constant, compare current endpoint-derived boundary rules against explicit per-flow constraints, and check exact entry/exit order, mandatory gateways, false transit, crossing counts and rendered images. Treat user-directed mandatory constraints separately from inferred preferences; report unsupported or inconsistent inputs. This proposes no dependency or schema change. [inference]

## Not verified

- No candidate implementation or benchmark tests this model; no existing standard covers all project requirements without adaptation.
- The fit, runtime, licensing and portability of external tools have not been evaluated for this package.

## Sources

- [IndoorGML 2.0](https://docs.ogc.org/is/22-045r5/22-045r5.html): spaces, boundaries, navigation and layered graphs.
- [OGC Simple Features](https://docs.ogc.org/is/99-050/99-050.pdf): topology of interior, boundary and exterior.
- [Unreal Engine navigation areas](https://dev.epicgames.com/documentation/unreal-engine/navigation-components-in-unreal-engine): area costs and pathfinding.
- [C4 deployment](https://c4model.com/diagrams/deployment): nested deployment nodes.
- [Microsoft architecture design diagrams](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/design-diagrams): data-flow and trust-boundary diagrams.
