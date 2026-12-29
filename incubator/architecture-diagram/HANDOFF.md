# Architecture Diagram handoff

Updated 2026-12-25. Reply in Chinese and write repository content in English.

## Goal (owner)

**The published skill draws very good diagrams with a clear structure. Bring the new version to that result or better, at the low cost of the new version. Fix this first, then release.** The skill itself must know what a good architecture diagram is, so that the owner does not have to judge every image.

## Release status (2026-12-25)

Released in PR #95 (`dbb365f2bf402853335b219319c19b388e8e6267`) from source commit `8fe21fcc0ea5475e424221638c44f1687b23e3dd`, snapshot digest `a1beaec17217afbd9a0ac17b48758d37e28648066d8676967b67465f00b048fb`. Installed from GitHub with `NODE_USE_ENV_PROXY=1` (exit 0). All three `skills.sh` audits refreshed on Dec 25, 2026, 09:01 AM and pass: Snyk (`Pass`, risk `LOW`, no issues detected), Socket (`Pass`), and Gen Agent Trust Hub (`Pass`, risk `SAFE`, informational categories `INDIRECT_PROMPT_INJECTION`, `COMMAND_EXECUTION`, `EXTERNAL_DOWNLOADS`). See [evaluation.md](./evaluation.md#release-record-pr-95-2026-12-25) for the full record.

## Where things stand

- The generalized changes from `cand-final` are now in the candidate package (`candidate/architecture-diagram/scripts/`), with unit tests in `evals/platform-icons.test.mjs` and `evals/icon-resolution.test.mjs`:
  1. Icon rule (`withPlatformIcons`, `redrawnWithPlatformIcons`, `verifyDiagram`): the arrangement is chosen with boxes, then redrawn with platform icons. A node keeps its box (`keptBoxes`) when keeping the icon would add a crossing, bend, error, or a parallel run closer than 10 px (`SEPARATION.minimum`) between unrelated edges.
  2. `WALL_RAIL` group side ports in `ortho-layout.mjs`: a group side offers ports beside the other endpoint at `WALL_RAIL`.
  3. `levelSide` even slots in `ortho-layout.mjs`: several lines between two level boxes take even slots when redrawn.
  4. Inspect fallback in `place.mjs`: `confirm(best.xml, best)` passes the candidate so `compile.mjs` (`confirmRedrawn`) redraws it with platform icons.
- Sealed test (`held-3`, `held-4`) completed: `composedSetting` failed `cameOutClean` on both (`held-3`: 5 crossings / 33 bends / 1 error / `dropped: 1`; `held-4`: `turnedAway: 1`) and fell back to standard search.
- Owner decisions of 2026-12-23/24:
  - Accepted the generalized changes only: icon rule (`withPlatformIcons`, `redrawnWithPlatformIcons`, `keptBoxes` reversion on added crossings/bends/10px proximity/errors), `WALL_RAIL` group side ports, `levelSide` even slots, and `confirm(best.xml, best)` inspect fallback.
  - Dropped `compose.mjs`, `roles.mjs`, `port-plan.mjs`, and `composedSetting` + `fansFirst` (only helped `azure-knowledge`, did not generalize across 3+ scenarios).
  - Accepted the final `cand-final` output (`aws-orders` 0/13/2 vs 0/15/3, 20 of 22 seeds identical to `comp0`) as the new baseline for algorithmic diagram generation.
  - Before Stage E release replaces the initially published version's examples (`examples/`, referenced by `skills/architecture-diagram/README.md`), archive/save a copy of the initially published version's diagrams (`.drawio` and `.png`) as a permanent reference for future algorithm/skill optimization.
- All candidate scratch/ablation code of the earlier experiments remains in the ignored `evals/.local/speed/` (this machine only).
- Findings from the earlier experiments:
  - Weighted costs in the search failed (`comp1`): over 22 seeds, bends rose from 204 to 305 and small drawings got worse.
  - Adopting fans one by one after the old router failed, because old lines hold the space. Fans first worked on `azure-knowledge`, but composed placement across all diagrams raised crossings from 8 to 16 and bends from 224 to 290 over 23 seeds and failed `cameOutClean` on `held-1`, `held-2`, `held-3`, and `held-4`.
  - Bend totals are a warning sign, not the goal. By `bends.py`, the tidy Azure image has 25 bends and the published one 19. A bend is a flaw only when a clear simpler route exists.
- Known and left alone:
  - The router measures a wrapped group title as one line: `renderedTextSize` replaces `<br>` before it decodes `&lt;br&gt;`. The fix changes 16 seeds, some for the worse. Its own task.
  - The hub firewall to the file server still loops with 3 bends. Routing lines one by one with fixed placement has this limit. A real fix computes placement and routing together, its own project. `compare5/line-ends.md` holds the audit.
- The published composition rules are in [composition.md](../../skills/architecture-diagram/references/composition.md).

## Principles (owner)

- **Division of work.** The agent turns the document into the seed: components, zones, membership, relationships, direction, type, icon and label. It writes no positions. The algorithm places and routes.
- **One seed, two uses.** It generates the diagram and independently verifies it: `seed -> generator <-> verification -> diagram`.
- **Zones have meaning.** A line that enters or leaves a zone states that data does so. Never route out of a zone only to avoid a crossing.
- **Routing feeds back into the whole layout**, not only into small swaps.
- **The diagram grows from the algorithm.** No positions by hand and no rule for one drawing. A rule must hold in at least three different scenarios, and also when the input order, ids or number of services change.
- The professional reference is the C4 model ([note 0008](../../research/diagrams/architecture-diagram/0008-c4-model-views-and-seed-structure.md)). [Diagram ADR 0001](../../research/diagrams/adr/0001-derive-diagrams-and-checks-from-one-semantic-seed.md) holds the seed design.

## How a person reads a diagram (owner)

These concepts explain priorities. The owner's numbers in the discussion were intuition: never turn them into weights or scores.

- **Structure comes first.** The eye takes in the blurred whole before any line: aligned area edges, neighbouring areas of similar size, components in rows or columns. Good lines rarely rescue a poor structure.
- **Then the eye follows a line from one end.** A bend slows it, a crossing slows it more, and one long loop can lose the reader at once. Attention recovers at each component.
- **Small flaws add up:** jogs, lines too close together, short lines.
- **Dashed lines are harder to follow** and need more length and few bends. Short dashed lines are the worst, then short labelled lines.
- **A label is the road sign: keep it on its line,** with visible line on both sides, away from bends, crossings and arrowheads.
- Page shape does not matter.

The area around `Chat front end` in the published Azure example shows what comfortable lines are: the caller stands at the middle of its targets, all its lines leave one side in the order of the targets, turns nest, and labels stand near one x.

The owner confirmed on 2026-12-23 that `evals/.local/speed/ab/tidy/azure-knowledge.png` is the fix they remember, and it is the target for line ends in the Azure drawing: each fan leaves one side in target order, turns nest, and lines enter the facing side. The code is `planLanes` and `combRoutes` in `evals/.local/speed/tidy/scripts/lanes.mjs` (uncommitted). Reuse its joint row order, half rows and grouped routing, but not its template, which fits one page shape and not AWS.

## Next steps

1. **Archive initial examples.** Before overwriting `examples/` (the initially published version's diagrams referenced by `skills/architecture-diagram/README.md`), save a copy of its `.drawio` and `.png` files as a permanent reference for future algorithm and skill optimization.
2. **Release (Stage E).** Follow the [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence): measure again with `--case example-aws-order-platform` and `--case example-azure-knowledge-platform` (the default run leaves them out), update the package README and `examples/` ("four files", `spec.json` is new), and get owner approval of the exact source commit and digest.

## Working mode (owner)

- All execution goes to a subagent team: the main session only assigns and checks. Subagents run the drawings and edit the content. Use Sonnet, or Haiku for small tasks, with separate write scopes.
- Subagents never run `npm run fix`, `git checkout` or `git restore`, and never delete a `.local` directory.
- Messages reach executors only between turns, so a correction sent during a subagent's run waits for its turn to end.
- Run all 22 seeds before tuning on one image.
- The context-usage warning shown to subagents is the main session's number, not theirs.
- A drawing subagent returns the image paths, the counts and a short finding. The main session opens only the few images that a decision needs, and sends the owner side-by-side images with `SendUserFile`.
- Work in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `da8f2d8`. Nothing is uncommitted after that commit.

## Evidence

Measured on 2026-12-23 with Claude as agent and reviewer, two runs each. Logs are in `evals/.local/release-0b7cfc57/`, images in the named folders under `evals/.local/`.

| Scenario                 | Candidate | Reference                | Images                                 |
| ------------------------ | --------- | ------------------------ | -------------------------------------- |
| AWS support assistant    | 8, 8      | baseline 7               | `scenario-architecture-diagram-F3bpDb` |
| Azure document Q&A       | 7.5, 8    | baseline 7.5             | same                                   |
| Cross-cloud private API  | 6, 7      | baseline 7               | same                                   |
| **AWS online store**     | **6, 6**  | baseline 6.75, line 6.25 | same                                   |
| **AWS order platform**   | **6, 6**  | published version 7, 7   | `scenario-architecture-diagram-3p3U7n` |
| Azure knowledge platform | 7, 7      | published version 7, 7   | `scenario-architecture-diagram-Z84Asd` |

- The baseline scores predate the present review prompt (`a26ae86`), so they are a guide only. The published version on the two platforms used the present prompt (`published-large/`).
- Cost of one run: candidate 0.57 to 0.76 USD and 154 to 217 s; published 3.13 to 3.85 USD and 817 to 1027 s.
- Trigger: 17 of 18 with one provider failure, then 3 of 3 for that case.
- The package is sound: 555 tests pass, and `ded12b5` changed only the two large drawings of 22.

## Release

Follow the [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence) after archiving the initially published examples: measure again with `--case example-aws-order-platform` and `--case example-azure-knowledge-platform` in addition, because the default run leaves them out. Then update the package README and `examples/` from these runs: the images, the quoted reports, the claims about each image and "four files" (`spec.json` is new). The owner approves the exact source commit and digest.

## Decisions to keep (owner)

- [The approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, editable draw.io and Lucidchart-compatible output, zero runtime dependencies, plain boxes instead of borrowed icons except as the icon rule below allows.
- **Icon rule**, approved by the owner on 2026-12-23 and implemented in the candidate package (`withPlatformIcons`, `redrawnWithPlatformIcons`, `verifyDiagram`): actors take the `Users` icon when the diagram has one cloud (`AWS` or `Azure`); workloads in `Lambda`, `Function Apps` or `App Services` take the icon of that platform; workloads in `Kubernetes` stay boxes; any icon that would add crossings, bends, errors, or <10 px parallel proximity reverts to a box (`keptBoxes`).
- Input is technical documents plus user decisions; code and IaC reverse engineering, software modules and general flowcharts stay out of scope.
- `view.spine` and `view.direction` stay. Two line kinds, `main` and `support`.
- Area tints follow what a group holds (`references/design-system.md`).
- Seed changes are structural, not a growing vocabulary. The remaining adjustments of note 0008 follow the release.
- Code has no comments; reasons go into names, tests or [note 0012](../../research/diagrams/architecture-diagram/0012-reasons-behind-the-compiler-code.md).

## Tools

- Use Node.js 24: in Git Bash `export PATH="/c/Users/Kuraido/AppData/Local/nvm/v24.23.0:$PATH"`.
- In `evals/.local/speed/`: `bash sync.sh <name>` copies the package, and `V=1 node ab.mjs <copyA> <copyB> [seed,...]` compares two copies on the 22 seeds in about two minutes. It writes `.drawio` files to `ab/<copy>/`. The seeds of the two platforms are in `style-cmp/`.
- The gates of `npm run check` (`check:repo`, `check:static`, `test`, `eval`) can run at the same time.
- Results are in [evaluation.md](./evaluation.md). Earlier experiments are in the history of this file.
