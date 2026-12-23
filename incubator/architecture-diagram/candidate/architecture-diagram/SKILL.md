---
name: architecture-diagram
description: Create an editable draw.io architecture diagram and a PNG for documents and wikis from a text scenario, or refine a generated diagram against its source. Use for request, event, authentication or cross-cloud flows with deployment and system boundaries. Not for general flowcharts, infrastructure inventories, code/IaC reverse engineering or image tracing.
license: MIT for original instructions and scripts; third-party artwork retains its own terms in assets/vendor-icons.json.
compatibility: Requires file access and Node.js 24. PNG export uses draw.io Desktop, or Git and Chromium or Chrome with network access on first use. With neither, it delivers the .drawio and a browser link for viewing and export. Targets draw.io v32.6.1. No model endpoint is required.
metadata:
  internal: true
---

# Architecture Diagram

Describe the source as a semantic seed, `spec.json`; scripts place, route, draw and check it. Deliver `spec.json`, `<diagram>.drawio`, `<diagram>.png` (per page) and `agent-report.md`. Most readers see only the PNG.

## 1. Establish the architecture

1. Extract actors, components, boundaries and interactions. Trace each interaction to its subject and verb; keep an intermediary only on the interaction whose clause names it. Expand lists of callees into separate relationships for main interactions; when every member of a runtime group shares the same supporting relationship (such as `secrets`, `telemetry`, `monitoring` or `deploy`), wrap them in a shared logical scope (for example, `Backends`) and attach one supporting edge to that scope boundary instead of repeating lines per member. Keep setup and support paths distinct from the interactions they enable.
2. For each numbered source step, put its number on the first interaction of that step's verb, not the setup path.
3. Do not invent topology, exposure, subnets, protocols or security. When the source conflicts with itself or vendor practice, state the conflict and recommended fix; wait if a central path depends on a choice.
4. In `agent-report.md`, separate facts, inferences, unspecified details and recommendations. Drop struck-out text; record omitted rules, schemas, sample data and unrelated alerting there.

## 2. Write `spec.json`

Run `node scripts/compile.mjs --schema` from the package directory; it defines every field. Set `view.spine` to the main system path in reading order, starting at the first system entry or workload and ending at the core system exit: each two neighbours share one `main` hop, so include every `via` intermediary, and do not include external actors (`role: "actor"`). Do not invent an unstated `use` edge between an actor and a web app or client; keep `via` intermediaries (such as `WAF` or `CloudFront`) on the interaction whose subject performs it (for example, the user loading the web app through them). Components that one caller uses in turn are branches; continue the spine through one of them. Describe one view per page, and [split the view](references/composition.md#split-the-view) only on the limits given there.

- **Icons**: name each managed service exactly as the provider does, even when the caption is abbreviated. A platform mark belongs on its boundary, not on the application it runs. Use `icon: null` for a product without a bundled icon; never substitute a related logo.
- **Containment**: nest real scopes and keep each stated distinction, such as public and private subnets or separately named endpoints. Workloads sit inside their cluster. Actors, third parties and global services stay outside regions and networks; managed messaging and control services stay outside private networks unless the source places them there. If uncertainty forces an unsupported membership, stop or coarsen the view.
- **Direction**: an arrow starts at the caller and points to the API, service or store it calls, even when the call only reads. Only messages, secrets, config, repositories and registries point to their reader (`resource -> reader`). Draw two one-way edges instead of a double-headed arrow.
- **Line kinds**: `main` for requests and data; `support` for DNS and other name resolution, secrets, deployment, telemetry and replication.
- **Paths**: show each named gateway, firewall or VPN as a component in `via` of the interaction that traverses it. A supporting flow that shares hops with application traffic, such as a DNS query, gets its own parallel `support` edges through every one of them. Omit `zones` unless the source states an [exceptional route](references/composition.md#connector-paths); record an unknown physical route in the report.
- **Repeated and standby**: describe a repeated deployment once. In a standby region use one “Same stack” component (`role: "workload"`, `icon: null`, no vendor) plus separate components for actual differences, each connected to its stated path, and keep the failover and replication paths. Never reduce the standby to a database alone.
- **Labels**: nouns on components, short verbs on edges, none for obvious forwarding. Do not use `·`, `→`, `->` or `•`. Keep prose in the report.

Read a reference when its topic is in the source:

- [composition.md](references/composition.md): splitting views, uncertain membership, exceptional routes.
- [relationships.md](references/relationships.md): how to draw network, data, event, identity and resilience relationships.
- [cloud-conventions.md](references/cloud-conventions.md): [boundaries](references/cloud-conventions.md#boundaries) and the AWS, Azure and Google Cloud hierarchies.
- [notation.md](references/notation.md): key, notes table, accessibility.
- [drawio.md](references/drawio.md): [icon lookup](references/drawio.md#exact-icon-lookup), Jenkins attribution, multi-page links.
- [design-system.md](references/design-system.md): typography, colours and custom colour checks.

## 3. Validate and deliver

Compare every step, endpoint, intermediary and scope in the seed with its source clause. Then resolve every validation error and warning; a suggested icon is a candidate, not proof.

```text
node scripts/compile.mjs --validate spec.json --semantic --source <source.md>
node scripts/deliver.mjs spec.json diagram.drawio --source <source.md>
node scripts/check-text.mjs diagram.drawio
node scripts/check-layout.mjs diagram.drawio
node scripts/check-steps.mjs <source.md> diagram.drawio
```

Run `check-steps.mjs` only when the source numbers its steps. Fix facts in the seed, never in the XML, and never drop a relationship, hop or scope to improve the layout. If no placement works, compare the reported relationship with the source, then split the view or report the blocker. Record unavoidable `Check` items in `agent-report.md`.

On exit 3 the previous good files remain. If a fallback is appropriate, compile XML only to a new filename, give the browser link and say that visual inspection was skipped.

## 4. Inspect

Inspect every delivered PNG at overview and readable scale, and compare it with the source, branch by branch: a verified diagram matches the seed, not the source. After an edit to the `.drawio`, run `node scripts/finalize.mjs diagram.drawio`, then `node scripts/compile.mjs --verify spec.json diagram.drawio --source <source.md>`. Deliver and verify each page of a split view with its own seed before merging. Record splits, assumptions, risks, deviations, checks and render status in `agent-report.md`.
