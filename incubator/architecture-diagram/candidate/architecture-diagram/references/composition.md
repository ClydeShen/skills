# Composition

Plan on a 3×3 grid; real boundary membership overrides grid placement on conflict. You place nodes in cells; `compile.mjs` handles spacing, padding, `Key` placement, and orthogonal routing.

## Split the view

Draw one view on one page (`main` solid + `support` dashed). Split pages in one `.drawio` only if folding boundaries and collapsing repeats leaves a breach: 3rd line/arrow kind, >3 nested outlines, crossing main directions, or `>1400` width at [design-system.md](./design-system.md#typography-scale-h1caption) scale.

| Axis    | Pages                                         | Fixes                     |
| ------- | --------------------------------------------- | ------------------------- |
| Concern | Main flow; ops (CI/CD, telemetry, secrets)    | 3rd line kind             |
| Zoom    | Overview (1 box/part); detail pages/subsystem | Deep nesting, >1400 width |
| Flow    | One page per scenario (e.g., DNS vs API)      | Crossing main directions  |

Multi-page rules: `Overview` first; identical names, icons, line meanings, and `Key` across pages; link overview boxes via `UserObject` `link`; show external peers by overview name; no 1-edge page; keep numbered flows whole on one page; record splits in `agent-report.md`.

## Direction & 3×3 role grid

Default **Left → Right** (Top → Bottom for tiers, Bottom → Top for layers/IoT, Right → Left for geography).

|                     | Left: origin          | Center: core          | Right: destination           |
| ------------------- | --------------------- | --------------------- | ---------------------------- |
| **Top: control**    | DNS, identity         | Control plane, config | Monitoring, audit            |
| **Middle: spine**   | **Clients and entry** | **Core processing**   | **Primary data, downstream** |
| **Bottom: support** | CDN, static entry     | Queues, async work    | Backup, standby, recovery    |

Start from the initiator (note inferred hops in `agent-report.md`). Lay out by role ignoring step numbers; number after layout ([notation.md](./notation.md#step-numbers)). Place shared services between flows.

## Boundaries

Model every Cloud, Account, Region, VPC, VNet, Subnet, and Cluster as nested `boundaries[]` (`parent` chain); never flatten boundaries into node captions. Order: (1) user intent, (2) vendor practice (note inference), (3) outside if unsettled. Deployment contains logical, never reverse. Attach edges to acting elements (to a boundary only when all members act).

## Place cells

Give every node `cell: [col, row]` (integers; columns grow right, rows grow down; one node per cell). Each boundary's members, with its child boundaries' members, fill a rectangle of cells that holds no other node; sibling boundaries never overlap.

- **Flows**: find each separate flow, from its user or trigger to its stores; each flow runs one direction. Two flows that share services may face each other and meet at a column of shared services.
- **Neighbours**: a service and the data store only it uses sit side by side in one row.
- **Edges of the page**: an external party sits on the side where its connection crosses the outer boundary; egress to an external party may run back towards it.
- **Bands**: build and deploy above; telemetry, secrets and shared support above or below the column they serve; a standby region below the primary. Draw boundaries solid ([cloud-conventions.md](./cloud-conventions.md#boundaries)).
- **Straight lines**: put a connector's two ends in one row or column when the rules allow.
- **Page**: at most 7 columns, wider than tall, at most 1400 wide.

## Network path fidelity

- **Real network path fidelity**: when a supporting flow (e.g., DNS) traverses shared network hops (Firewall, VPN Gateway, Site-to-Site VPN, Transit Gateway), connect parallel `support` edges through those hops — never shortcut past them.
- **Fit**: keep distinct edge meanings unmerged; mirror parallel zones; target ~16:9–3:2 (`<=1400` wide).
