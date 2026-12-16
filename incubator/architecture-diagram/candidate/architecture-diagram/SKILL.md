---
name: architecture-diagram
description: Create an editable draw.io architecture diagram and a PNG for documents and wikis from a text scenario, or refine a generated diagram against its source. Use for request, event, authentication or cross-cloud flows with deployment and system boundaries. Not for general flowcharts, infrastructure inventories, code/IaC reverse engineering or image tracing.
license: MIT for original instructions and scripts; third-party artwork retains its own terms in assets/vendor-icons.json.
compatibility: Requires file access and Node.js 24. PNG export uses draw.io Desktop, or Git and Chromium or Chrome with network access on first use. With neither, it delivers the .drawio and a browser link for viewing and export. Targets draw.io v32.6.1. No model endpoint is required.
metadata:
  internal: true
---

# Architecture Diagram

Deliver `<diagram>.drawio`, `<diagram>.png` (per page), and `agent-report.md`. Most readers see only the PNG: communicate via alignment, nested boundaries, exact vendor icons, and short labels.

You decide what the diagram says; the scripts decide where it goes. Do your part fully and leave theirs to them.

| You decide (in `spec.json`)                                                                                                                | Scripts decide                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Facts, assumptions and open questions; what to ask the user                                                                                | —                                                                 |
| Every element, boundary, nesting and relationship, its direction and whether it is main or support                                         | —                                                                 |
| Each element's identity, from `find-icon.mjs`; a plain box when none fits                                                                  | Icon artwork, size and embedding                                  |
| Where each node sits: its `cell` `[col, row]`, by the rules in [composition.md](references/composition.md#place-cells); labels and the key | Coordinates, spacing, routing, label positions                    |
| Fixes to what `--validate` and `check-layout.mjs` report in your spec; the image review and report                                         | Layout and geometry checks; never edit XML geometry to clear them |

## 1. Establish the architecture

1. Extract instances, roles, boundaries, interactions, and conditions before asking; ask which scenario if multiple.
2. Drop struck-out text; record omitted rules, schemas, sample data, and unrelated alerting in `agent-report.md`.
3. Separate **facts**, **inferences**, **unspecified details**, and **recommendations**. Never present inferred paths or recommended infra as facts.
4. User intent beats vendor practice. State conflicts and a recommended fix before drawing (wait only if a central path depends on an open choice). Never invent exposure, subnets, protocols, or security.

## 2. Discover icons and schema

Run scripts from the package directory; **never read `.mjs` source or catalog JSON**.

1. Batch lookup every service and boundary by its source name, before shortening the display caption. Group known providers with `--vendor <v>`:
   ```text
   node scripts/find-icon.mjs --batch "Service1,Service2,..."
   node scripts/find-icon.mjs --boundary --batch "Boundary1,Boundary2,..."
   ```
   Copy `match.vendor` to `vendor` and `match.title` to `iconTitle`. If an identity stays unresolved, use a plain box; a suggestion is not an icon match.
2. Inspect the schema once: `node scripts/compile.mjs --schema`.

## 3. Compose via `spec.json` (default)

Lay out one view on one page (`main` solid, `support` dashed). Split pages only on limits in [composition.md](references/composition.md#split-the-view).

References (read when needed):

- [design-system.md](references/design-system.md): Blur Test, prose-on-canvas ban, WCAG tokens, `--presets`.
- [composition.md](references/composition.md): [Split the view](references/composition.md#split-the-view), 3×3 grid, nesting, routing.
- [notation.md](references/notation.md): standby rules, WCAG 2.2 AA & SC 1.4.1, directionality, `Key`, labels.
- [relationships.md](references/relationships.md): network, DNS, data, events, identity, resilience.
- [cloud-conventions.md](references/cloud-conventions.md): [Boundaries](references/cloud-conventions.md#boundaries) (corner markers), AWS/Azure/GCP, review.
- [drawio.md](references/drawio.md): [Exact icon lookup](references/drawio.md#exact-icon-lookup), Jenkins attribution, manual XML fallback.

Core invariants:

- **Blur Test & cells**: place every node in a `cell` so the flows read at a glance ([Place cells](references/composition.md#place-cells)); no prose on canvas.
- **Nested boundaries**: model every Cloud, Account, Region, VPC, VNet, Subnet, and Cluster as nested `boundaries[]` (`parent` chain). NEVER flatten boundary names into node captions or use `·`, `→`, `->`, `•` inside labels.
- **Direction & path fidelity**: calls → callee; reads/pulls/polls/syncs from a store (queue, secret, config, repo, registry) → reader (`store -> reader`). No double-headed arrows. Connect supporting flows (e.g., DNS) traversing shared network hops (Firewall, VPN Gateway, Site-to-Site VPN, Transit Gateway) as parallel `support` edges through those hops — never shortcut past them.
- **Repeated & standby**: draw identical repeated stacks once (`×3: dev, test, prod`; `Standby: same stack`); never draw a lonely single-DB standby box without its active counterpart and boundary context.
- **Resource & label fidelity**: separate named endpoints/resources; attach rules to resources/notes, not hop boxes. Nouns on nodes; verbs on edges.

Write `spec.json` (cells, never pixel coordinates, XML, or styles). Fix **every `--validate` error AND warning** before compiling:

```text
node scripts/compile.mjs --validate spec.json
node scripts/compile.mjs spec.json diagram.drawio
```

`--validate` reports cells that share a cell or break a boundary rectangle; compiling runs the same check first. After compiling, fix crossings and page shape that `check-layout.mjs` reports by moving cells.

## Check the file

After every edit, run from the package directory:

1. `node scripts/finalize.mjs <diagram.drawio>`
2. `node scripts/check-text.mjs <diagram.drawio>`
3. `node scripts/check-layout.mjs <diagram.drawio>`
4. `node scripts/check-steps.mjs <source> <diagram.drawio>` (if source numbers steps)

Fix every `Error` via `spec.json` (cells, boundaries)—never by deleting, relabelling, or moving nodes out of boundaries. Record unavoidable `Check` items in `agent-report.md`.

## 5. Inspect and deliver

Run `node scripts/render.mjs <diagram.drawio>` and inspect every PNG at overview and readable scale after every fix (exit 3: deliver `.drawio`, pass on the browser link, note visual check skipped).

Verify flow clarity, path traceability, branch vs broadcast clarity, and pruned labels. Record scope/splits, facts vs assumptions/unconfirmed claims/risks/deviations, and checks + render status in `agent-report.md`.
