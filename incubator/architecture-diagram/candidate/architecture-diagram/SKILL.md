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
| Facts, assumptions and open questions; what to ask the user                                        | —                                                                        |
| Every element, boundary, nesting and relationship, its direction and whether it is main or support | —                                                                        |
| Each component's role, service identity, caption and boundary membership                           | Exact icon lookup, fallback shapes, sizing and embedding                 |
| Directed hops, line kinds, labels, steps, the key and any required zone transitions                | Group placement, ordering, spacing, ports, routing and label positions   |
| Check the seed against the source, review the image and report uncertainties                       | Read back the diagram and check it against the seed, then check geometry |

## 1. Establish the architecture

1. Extract instances, roles, boundaries, interactions and conditions. Trace each sentence back to its subject. Expand a list of callees into one edge per callee. A single numbered step can contain several calls. Preserve every stated call and each actor, including intermediaries and repositories. Put each original step number on the first new interaction of that step only. Preserve established entry paths when a later step names the actor again. Check that every edge can be traced to the source or to a stated inference.
2. Drop struck-out text; record omitted rules, schemas, sample data, and unrelated alerting in `agent-report.md`.
3. Separate **facts**, **inferences**, **unspecified details**, and **recommendations**. Never present inferred paths or recommended infra as facts.
4. User intent beats vendor practice. State conflicts and a recommended fix before drawing (wait only if a central path depends on an open choice). Never invent exposure, subnets, protocols, or security.

## 2. Identify the components

Run `node scripts/compile.mjs --schema` from the package directory. Use only the public commands. Set `icon` to the service identity before shortening a caption. Include `vendor` when known. Use a user symbol for people. For an application running on a platform, use `role: "workload"`, `icon: null` and omit vendor. The platform mark belongs on its boundary. Resolve ambiguous identities using [exact lookup](references/drawio.md#exact-icon-lookup). Never substitute a suggested logo for an unknown one.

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

- **Containment**: use nested boundaries for real scopes. Choose the exact kind, including `region`, `subnet` and `cluster`. Each node names its immediate `boundary` or `null` outside every drawn scope. Keep actors and third parties outside cloud boundaries. A cluster contains its workloads. Preserve explicitly different public and private subnets. Global services belong outside regions. Managed messaging and control services stay outside private networks unless the source places them there.
- **Zone paths**: the default connector stays inside all shared scopes and outside all unrelated ones. Supply `zones` only to assert an exact sequence of scopes, with `evidence` for deliberate transit or re-entry. Show each named gateway as a real node and split the flow into directed hops. An unknown physical route remains unknown. Record it in the report.
- **Direction & path fidelity**: calls → callee; reads/pulls/polls/syncs from a store (queue, secret, config, repo, registry) → reader (`store -> reader`). No double-headed arrows. Connect supporting flows (e.g., DNS) traversing shared network hops (Firewall, VPN Gateway, Site-to-Site VPN, Transit Gateway) as parallel `support` edges through those hops — never shortcut past them.
- **Repeated & standby**: describe a repeated deployment in full only once. In a standby region use a single “Same stack” node for the repeated components and separate nodes for differences such as a read replica. Keep the region, failover and replication paths. Do not clone the stack or reduce it to a database alone.
- **Resource & label fidelity**: separate named endpoints/resources. Use nouns on nodes, short verbs on edges, and omit obvious forwarding labels. Explain solid requests/data and dashed support in two short key rows. Reserve `notesTable` for repeated policy rules. Keep prose, redundancy explanations and implementation notes in the report. Do not use `·`, `→`, `->` or `•` inside labels.

Write `spec.json` without cells, coordinates, waypoints, port choices, XML or styles. Resolve every validation error and warning before compiling. Supply `--source` for a document with numbered interactions. Omit it for an unnumbered prompt.

```text
node scripts/compile.mjs --validate spec.json --semantic --source <source.md>
node scripts/compile.mjs spec.json diagram.drawio
```

The compiler explores alternative placements, routes each finalist, and uses actual congestion to rearrange components and boundaries. It rejects forbidden zone transitions. If no placement works, check the reported relationship against the source and apply the view limits below.

## Check the file

The compiler verifies the editable file against the original seed before it writes the result. Run the following checks after an edit.

1. `node scripts/finalize.mjs <diagram.drawio>`
2. `node scripts/check-text.mjs <diagram.drawio>`
3. `node scripts/check-layout.mjs <diagram.drawio>`
4. `node scripts/check-steps.mjs <source> <diagram.drawio>` (if source numbers steps)

Fix factual errors in the seed. Preserve the source graph and all scope constraints during layout repairs. If geometry still fails a hard limit, [split the view](references/composition.md#split-the-view) or report the blocker. Record unavoidable `Check` items in `agent-report.md`.

## 5. Inspect and deliver

Run `node scripts/render.mjs <diagram.drawio>` and inspect every PNG at overview and readable scale after every fix (exit 3: deliver `.drawio`, pass on the browser link, note visual check skipped).

Run `node scripts/compile.mjs --verify spec.json diagram.drawio` again after export. It also checks the viewer’s `diagram.render.json` when present. Record XML-only verification if the renderer produced no metrics. A match establishes fidelity to the seed. Compare the seed and final image with the source separately, including the path of each branch. Record scope/splits, facts vs assumptions/unconfirmed claims/risks/deviations, and checks + render status in `agent-report.md`.
