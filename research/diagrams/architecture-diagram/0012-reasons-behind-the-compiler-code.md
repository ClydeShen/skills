# Reasons behind the compiler code

Date: 2026-12-22. The skill's code carries no comments. This note keeps the reasons that a name or a test does not show and that a later change could undo by mistake. Look up the function or constant before changing it. Paths are in `incubator/architecture-diagram/candidate/architecture-diagram/scripts/`.

## Choice of drawing (`compile.mjs`, `place.mjs`)

| Code                                 | Reason                                                                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LAYOUT_SETTINGS`                    | No single setting wins on every diagram, so each is laid out in full and the results compete.                                                                         |
| `CROSSING_BENDS`                     | Owner rankings follow the number of bends. A crossing weighs a few bends here, not the 50 or more of the search score.                                                |
| `score` in `placeOnceTimed`          | A crossing can read as a connection; a bend only changes a shape. The search therefore accepts a bounded detour to avoid a crossing.                                  |
| `LOOP_COST`, `evenOut`               | They act only on the drawings that the search has found. Inside the search they change its course and spoil unrelated drawings.                                       |
| `compilePlacement`                   | Spacing is decided before routing. The first routes are measured and the grid is compacted again; the second result counts only if it fits the page and scores lower. |
| `labelRoom` steps 1, 0.5, 0          | Room beside labels is worth less than a good placement, so a page that would be too wide gives it up first.                                                           |
| `layoutSettings`                     | `compileSpine` is synchronous, so workers answer through ports that are read after `Atomics.wait`. The timeout only catches a crashed worker.                         |
| `confirm`, `MAX_RENDERS`             | The viewer can wrap text or route a port differently from the XML. Only finalists are rendered, each once, and a refusal feeds the next search.                       |
| `groups` in `placeAndRoute`          | Candidates are kept for three aims (compact connections, flow, page shape), because a placement cost is only a shortlist; full routing decides.                       |
| second start (`second`), `reorder`   | They stop the first winner from trapping the search in a local minimum. Routing competing connectors in both orders can move a third one.                             |
| `demandCost` constants               | One track over capacity costs about one rank of wire, two about one crossing. Support connectors count half because they reroute more freely.                         |
| no `evidence` in the generator input | Only the source audit uses it. The generator must not see source prose, reference images, scores or expected geometry.                                                |
| `process.exitCode` in the CLI        | `process.exit()` truncates output written to a pipe.                                                                                                                  |

## Spacing and routing (`cell-layout.mjs`, `ortho-layout.mjs`, `routes.mjs`, `crossings.mjs`)

| Code                                      | Reason                                                                                                                                                               |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compactRanks`                            | Each axis is packed by actual neighbours, so the widest caption or the deepest stack of borders is not charged to unrelated rows. Measured demand only widens a gap. |
| `evenOut` threshold                       | Both areas must already cover most of the common span; a bigger stretch adds a void.                                                                                 |
| `adjustTablesAndPageAfterRouting`         | The key moves only after routing. Moving it earlier can close a channel and force a long bypass.                                                                     |
| `nudgeRoutes`                             | It follows the nudging step of Wybrow, Marriott and Stuckey (GD 2009), but keeps the order of runs and tries both orders where runs coincide. Each move is checked.  |
| lazy step costs in `runVisibilityAStar`   | A\* visits a small part of the grid, and each cost scans every obstacle and committed route. The lazy values equal the eager ones.                                   |
| layered search state                      | With an explicit zone path, the same grid point in a later zone is a different state. The state limit prevents an unbounded dense allocation.                        |
| port coordinates are not rounded coarsely | On a large container, rounding to thousandths makes a subpixel dogleg in the viewer and splits the label's segment.                                                  |
| `LABEL_ROOM`                              | The reader must follow the line into and out of the text. The arrowhead takes part of it, and less than about two dashes does not read as dashed.                    |
| `runsCross`                               | Lines cross only where they meet strictly inside both. The one-unit margin absorbs rounding in draw.io coordinates.                                                  |
| `stepArrivesAtCrossing`                   | A run of many collinear steps must pay for a crossing once. Final routes are judged by `routeContact`.                                                               |
| default route in `edgeRoute`              | draw.io draws ends within about two units as straight, and steps halfway between facing ports that are not level.                                                    |

## Checks (`check-layout.mjs`, `properties.mjs`, `expected-zones.mjs`)

- `errors` are faults in any design, and each has a fix that keeps the meaning. `checks` ask a person or agent to look.
- `MINIMUM` line separation is a check, not an error: a dense view can leave no room, and the fix is a design choice.
- A detour around another element's caption is reasonable; a detour around a connector label or free text is not, because that text can move.
- `properties.mjs` derives expected facts from the seed alone and measures real rectangles and polylines. `expected-zones.mjs` shares no code with `zones.mjs`. Reusing the router's data would make the check confirm itself.

## Icons (`resolve-icon.mjs`, `icons.mjs`, `render.mjs`)

- Rules run in the order exact title, normalized title, acronym, curated alias, and stop at the first single match. There is no score or prefix fallback; see [note 0009](0009-accurate-icon-selection-from-long-catalogs.md).
- `PROVIDER_NAME_ONLY` lists cloud titles that spell another maker's product or a generic thing. They need the provider's own prefix or an alias, so `Grafana` in an Azure scope is not taken for Azure Managed Grafana.
- `drawio-format.mjs` writes draw.io's own file layout, because importers such as Lucidchart reject other valid XML.
- `render.mjs` never runs a renderer through a shell, because the paths come from the caller. It skips draw.io Desktop in the Codex sandbox, where macOS reports a crash to the user.
