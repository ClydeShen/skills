---
name: architecture-diagram
description: Create an editable draw.io architecture diagram and a PNG for documents and wikis from a text scenario, or refine a generated diagram against its source. Use for request, event, authentication or cross-cloud flows with deployment and system boundaries. Not for general flowcharts, infrastructure inventories, code/IaC reverse engineering or image tracing.
license: MIT for original instructions and scripts; third-party artwork retains its own terms in assets/vendor-icons.json.
compatibility: Requires file access and Node.js 24. PNG export uses draw.io Desktop, or Git and Chromium or Chrome with network access on first use. With neither, it delivers the .drawio and a browser link for viewing and export. Targets draw.io v32.6.1. No model endpoint is required.
metadata:
  internal: true
---

# Architecture Diagram

Keep the semantic seed `spec.json` alongside the output. Deliver `<diagram>.drawio`, `<diagram>.png` (per page), and `agent-report.md`. Most readers see only the PNG: communicate via alignment, nested boundaries, exact vendor icons, and short labels.

You extract the architecture from the source. The same seed drives the drawing and the independent check of its contents. Scripts decide where everything goes.

| You decide (in `spec.json`)                                                                        | Scripts decide                                                           |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Facts, assumptions and open questions in the report; what to ask the user                          | —                                                                        |
| Every element, boundary, nesting and relationship, its direction and whether it is main or support | —                                                                        |
| Each component's role, service identity, caption and boundary membership                           | Exact icon lookup, fallback shapes, sizing and embedding                 |
| Directed hops, line kinds, labels, steps, the key and any required zone transitions                | Group placement, ordering, spacing, ports, routing and label positions   |
| Check the seed against the source, review the image and report uncertainties                       | Read back the diagram and check it against the seed, then check geometry |

## 1. Establish the architecture

1. Extract actors, components, boundaries and interactions. Trace each interaction to its subject and verb; keep an intermediary only on the interaction whose clause names it. Expand lists of callees into separate relationships. Keep setup and support paths distinct from the interactions they enable.
2. For each numbered source step, put its number on the first interaction of that step's verb, not the setup path. List its new relationship IDs in order in one `flows` entry; a relationship may occur in only one flow, so omit shared prefixes. Use `flows: []` for unnumbered sources unless an ordered main path helps placement.
3. Set `view.spine` to the components of the main path in reading order, including each named `via` intermediary, and `view.direction` to `"lr"` (default) or `"tb"`. Omit the spine to derive the longest main path from an actor, else from an entry component.
4. Before returning the seed, compare every step, endpoint, intermediary and scope with its source clause. Do not invent topology, exposure, subnets, protocols or security. Keep DNS and other resolution paths separate from application traffic. When the source conflicts with itself or vendor practice, state the conflict and recommended fix; wait if a central path depends on a choice.
5. Separate facts, inferences, unspecified details and recommendations in `agent-report.md`. Drop struck-out text; record omitted rules, schemas, sample data and unrelated alerting there.

## 2. Identify the components

Run `node scripts/compile.mjs --schema` from the package directory. Use only the public commands. Name each managed service in `icon` exactly as the provider does, even when the caption is abbreviated; the compiler resolves it to the bundled icon and prints a fix for anything ambiguous or unknown. Include `vendor` when known. Use `role: "actor"` for people; actors are drawn as plain boxes and need no icon. For an application running on a platform, use `role: "workload"`, `icon: null` and omit vendor. The platform mark belongs on its boundary. Use `icon: null` for a product without a bundled icon; never substitute a related logo. See [icon lookup](references/drawio.md#exact-icon-lookup).

## 3. Describe the view in `spec.json`

Describe one view per page (`main` solid, `support` dashed). Split pages only on limits in [composition.md](references/composition.md#split-the-view).

References (read when needed):

- [design-system.md](references/design-system.md): Blur Test, prose-on-canvas ban, WCAG tokens, `--presets`.
- [composition.md](references/composition.md): [Split the view](references/composition.md#split-the-view), membership and permitted routes.
- [notation.md](references/notation.md): standby rules, WCAG 2.2 AA & SC 1.4.1, directionality, `Key`, labels.
- [relationships.md](references/relationships.md): network, DNS, data, events, identity, resilience.
- [cloud-conventions.md](references/cloud-conventions.md): [Boundaries](references/cloud-conventions.md#boundaries) (corner markers), AWS/Azure/GCP, review.
- [drawio.md](references/drawio.md): [Exact icon lookup](references/drawio.md#exact-icon-lookup), Jenkins attribution and multi-page links.

Core invariants:

- **Containment**: use nested boundaries for real scopes. Choose the exact kind, including `region`, `subnet` and `cluster`. Each component names its immediate `inside` scope or `null`; use `outside` and `unknown` for explicitly excluded and uncertain scopes. If uncertainty forces an unsupported membership, stop or coarsen the view. Keep actors and third parties outside cloud boundaries. A cluster contains its workloads. Preserve explicitly different public and private subnets. Global services belong outside regions. Managed messaging and control services stay outside private networks unless the source places them there.
- **Zone paths**: the default connector stays inside all shared scopes and outside all unrelated ones. Omit `zones` and `evidence` by default, including ordinary boundary crossings; they are not destination ancestry. Specify `zones` only for an explicitly required nonminimal route, with a literal source quote in `evidence`. Show each named gateway as a real component and preserve its ordered hops in `via` for the interaction that actually traverses it. An unknown physical route remains unknown. Record it in the report.
- **Direction & path fidelity**: calls and queries → callee or database; message, secret, config and repository pulls → reader (`resource -> reader`). No double-headed arrows. Connect supporting flows (e.g., DNS) traversing shared network hops (Firewall, VPN Gateway, Site-to-Site VPN, Transit Gateway) as parallel `support` edges through those hops — never shortcut past them.
- **Repeated & standby**: describe a repeated deployment in full only once. In a standby region use one “Same stack” component with `role: "workload"`, `icon: null`, and no vendor, plus separate components for actual differences. Keep the region, failover and replication paths, and connect any separately shown difference to its stated path. Do not clone the stack or reduce it to a database alone.
- **Resource & label fidelity**: separate named endpoints/resources. Use nouns on nodes, short verbs on edges, and omit obvious forwarding labels. Explain solid requests/data and dashed support in two short key rows. Reserve `notesTable` for repeated policy rules. Keep prose, redundancy explanations and implementation notes in the report. Do not use `·`, `→`, `->` or `•` inside labels.

Write `spec.json` without cells, coordinates, waypoints, port choices, XML or styles. Resolve every validation error and warning before compiling. Check the indicated entity and use exact lookup to confirm an icon identity; suggestions are candidates, not proof. Supply `--source` whenever a source file is available, including unnumbered prompts.

```text
node scripts/compile.mjs --validate spec.json --semantic --source <source.md>
node scripts/deliver.mjs spec.json diagram.drawio --source <source.md>
```

Delivery stages each candidate, renders and verifies it, and retries when needed. It preserves previous good output on failure and writes coverage in `diagram.report.json` and viewer metrics in `diagram.render.json` when available. If no placement works, check the reported relationship against the source and apply the view limits below.

## Check the file

Run the following checks after an edit, in addition to seed verification:

1. `node scripts/finalize.mjs <diagram.drawio>`
2. `node scripts/check-text.mjs <diagram.drawio>`
3. `node scripts/check-layout.mjs <diagram.drawio>`
4. `node scripts/check-steps.mjs <source> <diagram.drawio>` (if source numbers steps)

Fix factual errors in the seed. Preserve the source graph and all scope constraints during layout repairs. If geometry still fails a hard limit, [split the view](references/composition.md#split-the-view) or report the blocker. Record unavoidable `Check` items in `agent-report.md`.

## 5. Inspect and deliver

Inspect every delivered PNG at overview and readable scale. On exit 3, previous good files remain untouched; if appropriate, explicitly compile an XML-only fallback to a new filename and provide the browser link, noting that visual inspection was skipped. Desktop PNG export has XML-only verification when viewer metrics are unavailable.

After edits, run `node scripts/compile.mjs --verify spec.json diagram.drawio --source <source.md>`. For split views, deliver and verify each page with its own seed and metrics before merging. A match establishes fidelity to the seed; separately compare the seed and final image with the source, including each branch. Record scope/splits, facts vs assumptions/unconfirmed claims/risks/deviations, and checks + render status in `agent-report.md`.
