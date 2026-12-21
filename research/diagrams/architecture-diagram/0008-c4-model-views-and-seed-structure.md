# Research: C4 model views as the reference for the seed structure

Date: 2026-12-21. Subject: what the C4 model and Structurizr contribute to the structure of the architecture-diagram seed, and what stays this skill's own work. Context: the owner accepted [ADR 0001](../adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) and directed that the next seed changes be structural schema and data-contract changes, not a growing vocabulary of verbs, aimed at professional diagrams in the sense of the C4 model.

Confidence markers:

- **[official]**: the relevant part of the named official page was read on this date.
- **[inference]**: the author's judgment, a project proposal or an unverified analogy. Nothing here is accepted.

Local comparison, described only: a same-facts run on scenarios A, B, 02 and C (12 seeds converted from the agent-cell specs of #90, local run `evals/.local/compare-r1`, not committed) gave 62 crossings in total for agent-placed cells (up to 18 in one diagram) and some over-width pages. The current algorithm gave 0 crossings and 0 errors in all 12. On the large online-store scenario it lost the flow-oriented composition: the entry chain sat at the bottom and the main flow read bottom-up and right-to-left. The baseline composes by flows and roles. Roles and the 02 step mapping were modelled by hand, and the owner has not judged the images. [measured, local]

## Overview

| Question                                           | Finding                                                                                                                                           | Strength | Confidence              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------- |
| Does C4 separate facts from drawings?              | Structurizr keeps `model` and `views` in separate blocks; one model feeds many views.                                                             | Strong   | [official]              |
| Where do our scenarios sit in C4?                  | Deployment diagram (nested deployment nodes, infrastructure nodes, instances) plus dynamic diagram (numbered interactions).                       | Strong   | [official]              |
| Does C4 solve layout or boundary-crossing meaning? | No. C4 is notation independent; Structurizr's automatic layout is documented as imperfect on nested diagrams.                                     | Medium   | [official]              |
| What should change in the seed?                    | Five structural adjustments, each gated by an error class, a generator use, a verifier check and the owner's side-by-side review.                 | Weak     | [inference]             |
| What is a professional diagram?                    | One question for one audience, one abstraction level, only true statements, explicit notation, a readable main path; most are C4 checklist items. | Medium   | [official], [inference] |

## 1. Three layers and two analogies

Separate three layers. The **model** holds complete, multi-dimensional facts. A **view** projects it: which elements appear, which dimension nests, which flow is the focus, for which question and audience. The **layout** is the geometry that the algorithm solves. Verification then checks the drawing against both model and view. ADR 0001 already splits seed, generator and verifier; this note adds the model/view split inside the seed. [inference]

C4 states the same idea for diagrams. Its FAQ suggests treating the architecture model as a data structure that can be visualised in different ways and says a complex diagram should be split into several simpler ones "at the same level of abstraction". [official]

**Analogy (a), orthographic projection.** Views are projections of one model, and one projection admits many layouts. Two limits apply. Dimensions such as network, availability zone, trust and ownership are classification hierarchies, not spatial axes, so a view must choose which one nests, which one becomes a grid axis and which one becomes an annotation. A view also selects and abstracts; a projection in drafting only drops depth. The drafting convention of drawing hidden lines dashed is the useful part: an omission must not imply a false fact, so a view that hides a boundary or an instance must not draw a line or position that claims the opposite. The drafting convention was not checked against a drafting standard. [inference]

**Analogy (b), JSON Forms.** JSON Forms uses a data schema and a UI schema; the UI schema "describes the general layout of a form", and a Control binds to data through `scope`, a JSON schema reference such as `#/properties/name`. Layouts (`HorizontalLayout`, `VerticalLayout`, `Group`, `Categorization`) contain `elements`. [official] Our view is a UI schema without coordinates: it references model facts by id, groups and orders them, and carries no geometry. The renderer plays the role of a layout solver. The difference is read-back verification: a form needs none, because the framework renders what the schema says. We check the drawn file against the seed because a layout search can break facts. [inference]

## 2. Where our scenarios sit in C4

C4's deployment diagram shows instances of software systems or containers in a deployment environment. Deployment nodes "can be nested". Infrastructure nodes are supporting elements such as DNS services, load balancers and firewalls. Software system and container instances sit inside nodes. The page permits cloud-provider icons and asks that they appear in the key. [official] The container diagram "says very little about deployment aspects" such as clustering, load balancers, replication and failover, and the C4 site points to separate deployment diagrams, one per environment. [official] The dynamic diagram shows how elements "collaborate at runtime" for one story or use case. Interactions are numbered "to indicate ordering", the layout is free-form, and the level is the author's choice. C4 recommends it only sparingly. [official]

Our scenarios (cloud networks, subnets, gateways, standby stacks, numbered steps from a source document) therefore combine a deployment diagram with a dynamic diagram. Mapping to the current v2 seed, whose `--schema` is authoritative:

| C4 / Structurizr term (not project terms)    | Current v2 seed                                                         |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| Deployment node, nested                      | `scopes` with `parent`, `kind` (cloud, network, subnet, cluster, ...)   |
| Infrastructure node                          | A component whose `role` is service or entry (the role mixes functions) |
| Container instance, software system instance | A component; there is no instance mechanism                             |
| Relationship (description, technology)       | `relationships` with `label`; no technology field                       |
| Dynamic interactions with `order`            | `flows` with `step` and a linear `sequence`                             |
| Deployment environment                       | None; one seed is one view of one environment                           |

Structurizr's DSL fits the same shape: `deploymentEnvironment`, nestable `deploymentNode`, `infrastructureNode`, `containerInstance` and `softwareSystemInstance`; `deploymentNode` takes an optional `instances` argument that is "a static number, or a range" such as `"1..N"`. [official]

## 3. What C4 and Structurizr contribute

1. **Model and view separation.** A workspace has a required `model` block and an optional `views` block. View types include system context, container, component, dynamic, deployment, filtered and custom. `include` adds elements and also the relationships between them; `exclude` removes elements or a named relationship. [official] Our seed has one `view` object with a title and mixes model facts with drawing decisions.
2. **Abstraction separate from technology and description.** C4 abstractions are person, software system, container, component and code; every element should show its type, a short description and, for containers and components, a technology. [official] Our `role` mixes abstraction (actor, external) with function (data, messaging, control). Keep abstraction as a small field and move function into the label or technology text. [inference]
3. **Element and instance.** Structurizr places instances of one container in several nodes, and deployment groups stop instances in different groups from being linked ("restrict how relationships are created between them"). [official] A warm standby with the same stack is one element in two places, not two unrelated components. The seed cannot say so today. [inference]
4. **Relationships as free text plus technology.** The DSL syntax is `source -> destination [description] [technology] [tags]`. C4 asks that every line be unidirectional, labelled consistently with its direction and specific rather than "Uses", with the protocol on container-to-container lines. [official] This supports free-text labels, not a verb enumeration.
5. **Diagram hygiene as checkable rules.** C4 asks for a title with diagram type and scope, a key explaining the notation, element types, short descriptions, technology, consistent colour coding that survives black-and-white printing and colour blindness, and acronyms explained. Its review checklist adds meaning of every shape, icon, border style, element size, arrowhead and line style. [official] Most items are mechanical and suit the verifier.

## 4. What C4 does not solve

- **Layout and composition.** C4 is "notation independent" and does not prescribe one. [official] Structurizr uses the Dagre library for automatic layout, which "generally does a good job, but isn't perfect and may fail on diagrams that include lots of nested elements". Layout cannot be edited in the editor while automatic layout is enabled. `autoLayout [tb|bt|lr|rl]` accepts only a direction and two separations. [official] Composition by flow, spine and role remains this skill's work.
- **What a line crossing a boundary means.** None of the C4 pages read define a crossing's meaning, so the zone path rules from [note 0007](./0007-semantic-zones-and-spatial-models.md) stay ours.
- **Vendor icon and boundary conventions.** C4 lets the author use provider icons if they are in the key and gives no vendor rules. Those stay with [the vendor notes](./vendor-diagram-conventions-2026-10-28.md).

## 5. Five proposed structural adjustments

All are proposals, not accepted decisions. They change structure, not vocabulary. A closed enum has at most four values and exists only where the drawing depends on it. Gate for each: it removes a class of errors, the generator consumes it, the verifier checks it, and the owner's side-by-side image review confirms an improvement. [inference]

1. **Model and views.** Facts live once; each view declares its question, inclusion, collapse rules and focus or spine.
2. **Scopes in several dimensions.** Each scope names its dimension (network, availability zone, trust, ownership). Each view chooses nesting, grid axis or annotation per dimension. Membership is inside, outside or unknown per dimension.
3. **Membership mode `inside` or `on`.** `on` attaches a gateway, load balancer or endpoint to the boundary perimeter.
4. **Relationships and flows.** A relationship names its initiator and its data direction (with or against the call), which drives the arrowhead. A layer reference carries names and treatment declared by the view; main and support is the two-layer case, and the key is derived. Flows become a small graph (`after`) for branches, parallel and error paths. Structurizr's parallel dynamic sequences, with limited support documented, show the demand. [official]
5. **Uniform `basis` envelope and `repeat`.** Any fact may carry a source locator and a status: explicit, derived, assumed, unknown or user-confirmed. A generic `repeat` or instance mechanism covers multiplicity, replicas and mirrored stacks.

Proposed order: view spine and layers first, because they address the comparison's composition loss; then 4 (direction), 3, 2; then 1 and 5 for complex projects. [inference]

## 6. A professional architecture diagram, from first principles

Use these as review and verifier categories. [inference, with C4 checklist items as support]

1. **One question for one audience.** The title states diagram type and scope (C4 asks for both). [official]
2. **One abstraction level.** Do not mix an application with a subnet in one role.
3. **True and honest.** Everything drawn is a fact in the seed; an omission implies nothing false, such as a missing boundary implying a public route.
4. **Explicit notation.** A key names each line, end, border and icon; element types and technology are shown; vendor conventions are followed. [official]
5. **Readable main path.** A clear spine reads in the expected direction, with no tangle. C4 does not cover this; it is the local check that the comparison failed on the large scenario.

## Not verified

- The orthographic-projection and hidden-line analogy, and the claim that Structurizr's `include` semantics match our collapse rules.
- Whether hand-assigned roles and the 02 step mapping biased the comparison; the owner has not judged the images.
- Whether a spine-first grown placement beats annealing, and the layout cost of several dimensions.
- The extraction burden of the new structure for the agent.
- Structurizr's documented autolayout page (`/ui/diagrams/automatic-layout`) and `docs.structurizr.com/dsl` overview returned 404 or no relevant text; limits above come from the editor page and the DSL language reference only. Graphviz limits were not confirmed in an official page.
- Whether the C4 FAQ or other pages state that all drawings must stay at one abstraction level; only the FAQ's "same level of abstraction" phrase for split diagrams was found.

## Decisions for the owner

Decided 2026-12-22: the owner approved the order of the adjustments in section 5 and the terms deployment node, infrastructure node, container instance, model, layer, spine and basis, now in [`GLOSSARY.md`](../../../GLOSSARY.md#architecture-diagrams). Relationship layers beyond main and support stay rejected for now (2026-12-21). The glossary keeps scope for the architecture fact, boundary for its drawing, and Key rather than legend.

## Sources

All opened on 2026-12-21.

- [C4 abstractions](https://c4model.com/abstractions): person, software system, container, component, code.
- [C4 diagrams](https://c4model.com/diagrams): static and supporting diagram types; levels of zoom.
- [C4 system context](https://c4model.com/diagrams/system-context): scope, audience, omitted detail.
- [C4 container](https://c4model.com/diagrams/container): scope; deployment aspects left to deployment diagrams.
- [C4 component](https://c4model.com/diagrams/component): scope and audience.
- [C4 dynamic](https://c4model.com/diagrams/dynamic): numbered interactions, free layout, sparing use.
- [C4 deployment](https://c4model.com/diagrams/deployment): nested deployment nodes, infrastructure nodes, instances, icons in the key.
- [C4 notation](https://c4model.com/diagrams/notation): title, key, types, technology, labels, colours.
- [C4 review checklist](https://c4model.com/diagrams/checklist): general, element and relationship questions.
- [C4 FAQ](https://c4model.com/faq): splitting diagrams; model as data structure.
- [Structurizr DSL language reference](https://docs.structurizr.com/dsl/language): model and views blocks, deployment keywords, `instances`, relationships, views, `include`, `autoLayout`.
- [Structurizr deployment view cookbook](https://docs.structurizr.com/dsl/cookbook/deployment-view/): environment, nested nodes, container instances.
- [Structurizr deployment groups](https://docs.structurizr.com/dsl/cookbook/deployment-groups/): restricting links between instances.
- [Structurizr parallel dynamic view](https://docs.structurizr.com/dsl/cookbook/dynamic-view-parallel/): nested blocks for concurrent interactions.
- [Structurizr diagram editor](https://docs.structurizr.com/server/diagrams/editor): Dagre automatic layout and its limits.
- [JSON Forms](https://jsonforms.io/docs/): data schema and UI schema.
- [JSON Forms UI schema](https://jsonforms.io/docs/uischema/): the UI schema describes the layout.
- [JSON Forms controls](https://jsonforms.io/docs/uischema/controls/): `scope` binding.
- [JSON Forms layouts](https://jsonforms.io/docs/uischema/layouts/): layouts contain elements.
