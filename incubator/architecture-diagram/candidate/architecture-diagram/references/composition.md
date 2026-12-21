# Composition

Describe the architecture in `spec.json`. The compiler owns every geometric decision.

## Split the view

Draw one view on one page (`main` solid + `support` dashed). Split pages in one `.drawio` only if folding boundaries and collapsing repeats leaves a breach: 3rd line/arrow kind, >3 nested outlines, crossing main directions, or `>1400` width at [design-system.md](./design-system.md#typography-scale-h1caption) scale.

| Axis    | Pages                                         | Fixes                     |
| ------- | --------------------------------------------- | ------------------------- |
| Concern | Main flow; ops (CI/CD, telemetry, secrets)    | 3rd line kind             |
| Zoom    | Overview (1 box/part); detail pages/subsystem | Deep nesting, >1400 width |
| Flow    | One page per scenario (e.g., DNS vs API)      | Crossing main directions  |

Multi-page rules: `Overview` first; identical names, icons, line meanings, and `Key` across pages; link overview boxes via `UserObject` `link`; show external peers by overview name; no 1-edge page; keep numbered flows whole on one page; record splits in `agent-report.md`.

## Membership

Specify each scope once with its true parent. Give every component its immediate `inside` scope or `null`, and record explicit exclusions and uncertainty with `outside` and `unknown`. Do not force unknown membership: stop or coarsen the view if the drawing requires a choice. Use a role such as `actor`, `entry`, `workload`, `service`, `data`, `messaging`, `operations`, `control` or `external` when it helps distinguish peers. Roles are independent of placement.

If a document does not establish membership, mark the uncertainty in the companion account. Ask when it affects the central path. Show independent overlapping systems in separate views when a single nesting tree cannot represent them. Never imply that one contains the other merely to fit a rectangle.

## View spine

`view.spine` lists 2 or more distinct component ids (never scope ids) in reading order; the layout reads them forward along `view.direction` (`"lr"` default, `"tb"`). Each consecutive pair needs a `main` hop in either direction, so list the named intermediaries of a `via` chain in the spine or use a main relationship. When omitted, the compiler derives the longest simple `main` path starting at an `actor` (else an `entry` without incoming main hops), or no spine if none has 2 nodes.

## Connector paths

A connector shows a directed interaction. Its default drawing crosses only the borders needed to get from the source scope to the target scope. This is a visual convention. It makes no claim about the physical network.

For example, two services inside `private` get the default path `["private"]`. A call to a node in sibling `public` under the same `vpc` gets `["private", "vpc", "public"]`. A connector between two root scopes passes through `null` outside both. A connector ending on a boundary means the whole scope and stops at its perimeter; model a gateway or member that acts as a component with its own relationship. When both ends are scopes, each path starts from the peer scope's parent, so sibling scopes and a scope with its direct child cross no border.

Omit `zones` and `evidence` for ordinary boundary crossings; `zones` is not destination ancestry. Use it only when the source requires a nonminimal path, specifying the full ordered sequence of immediate scopes. Each step enters a child or exits to the parent. A nonminimal route or deliberate exit and return needs a literal source quote in `evidence`. If the source names a gateway, firewall or other acting hop, model the component and its ordered hops in `via` for that interaction only. `via` holds components only; a scope can be only the first or last end, and each hop is checked separately. Preserve parallel support flows such as DNS through every stated hop.

## Layout and review

The compiler chooses positions, ports and label locations. It searches whole-scope and individual moves, then prioritizes connections that actually crossed or detoured. Check that the main flow reads at a glance and that every boundary and hop still conveys the original relationship. Do not resolve a conflict by dropping a hop, inventing a transit scope, adding coordinates, or editing the XML route.

## Check the same seed twice

Read each source sentence against the memberships and directed hops. Check inferred routes, omitted intermediaries and missing branches before compiling. The compiler can check a numbered sequence against a source file, but it cannot infer which call a sentence meant.

Run `node scripts/compile.mjs --verify spec.json diagram.drawio --source <source.md>` for each compiled view. The checker reads the finished cells, icons, text, line kinds, arrows and geometry. It derives the required memberships and ordered paths directly from the seed. A route that leaves and returns to a shared scope needs the same justification even if its endpoints did not move. When the browser produced a matching `.render.json`, the checker also reads the visible bounds and tracks. Regenerate stale metrics. Report any mismatch and keep the source constraints intact.
