# Architecture Diagram handoff

Updated 2026-12-23 in Auckland. Reply in Chinese and write repository content in English.

## Goal (owner)

**The published skill draws very good diagrams with a clear structure. Bring the new version to that result or better, at the low cost of the new version. Fix this first, then release.** The skill itself must know what a good architecture diagram is, so that the owner does not have to judge every image.

## Working mode (owner)

- The main session plans, assigns and verifies. **It does not run drawings and does not edit content itself: subagents do both.** Use Sonnet, or Haiku for small tasks, with separate write scopes.
- A drawing subagent returns the image paths, the counts and a short finding. The main session opens only the few images that a decision needs, and sends the owner side-by-side images with `SendUserFile`.
- Tell subagents never to run `npm run fix`, `git checkout` or `git restore`, and never to delete a `.local` directory.
- Work in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `b7cfc57`.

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

## The cause to fix

The published [composition.md](../../skills/architecture-diagram/references/composition.md) holds the rules that make its structure clear. Commit `e7cb3f7` (#88) removed them from the candidate when scripts took over the layout, and no script applies them:

| Published rule                                                               | Candidate now                                                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "Assign roles": origin left, core in the centre, data and downstream right   | `forward` in `place.mjs` exempts data, messaging and external targets from following their caller |
| Control and monitoring at the top, support at the bottom                     | The seed has the roles `control` and `operations`; no script places by them                       |
| Each kind of flow has its own lane; the runtime path runs through the middle | No lanes                                                                                          |
| A service that two flows share stands between them                           | No such rule                                                                                      |
| Peers align on shared lines with equal gaps                                  | Only in the narrow search of large drawings                                                       |

The seed already gives every component a role, so the rules need no new field. Fresh runs of the published skill show the same clear composition as its examples, so the rules cause it.

The area around `Chat front end` in the published Azure example shows what comfortable lines are: the caller stands at the middle of its targets, all its lines leave one side in the order of the targets, turns nest, and labels stand near one x.

## Work in order

1. **Restore the composition rules in the algorithm** as the starting structure of every diagram: "Choose one direction", "Assign roles", "Route" and "Align" of the published file. The search and the router refine inside that structure. Build it in a copy under `evals/.local/`; the package stays unchanged until step 3.
2. **Draw five scenarios together from the first attempt:** Azure knowledge platform, AWS order platform, AWS online store, `azure-hub-spoke` and cross-cloud private API. Compare the first two with the published images. The first question is whether the overall structure is as clear as the published one. **Show the owner the images.**
3. **Move it into the package** with tests after the owner accepts the structure. List every drawing of the 22 seeds that changes. Small diagrams must not get worse.
4. **Release** (below).

Two flaws to check in the new images: in the online store, the Datadog and `resolve` lines almost merge on the left edge and Route 53 stands far from the entry; in one Azure run the seed put only API Management inside the region. The second is a membership error in the seed, not a layout error.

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

After step 3, follow the [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence). Measure again, with `--case example-aws-order-platform` and `--case example-azure-knowledge-platform` in addition, because the default run leaves them out. Then update the package README and `examples/` from these runs: the images, the quoted reports, the claims about each image and "four files" (`spec.json` is new). The owner approves the exact source commit and digest.

## Decisions to keep (owner)

- [The approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, editable draw.io and Lucidchart-compatible output, zero runtime dependencies, plain boxes instead of borrowed icons.
- Input is technical documents plus user decisions; code and IaC reverse engineering, software modules and general flowcharts stay out of scope.
- `view.spine` and `view.direction` stay. Two line kinds, `main` and `support`.
- Area tints follow what a group holds (`references/design-system.md`).
- Seed changes are structural, not a growing vocabulary. The remaining adjustments of note 0008 follow the release.
- Code has no comments; reasons go into names, tests or [note 0012](../../research/diagrams/architecture-diagram/0012-reasons-behind-the-compiler-code.md).

**Open for the owner:** the icon rule. The owner asked why the published diagrams have icons where the new ones have boxes. Proposed: actors take the `Users` icon when the diagram has one cloud; workloads in Lambda, Function Apps or App Services take the icon of that platform; workloads in Kubernetes stay boxes. A preview is in `evals/.local/speed/ico/`.

## Tools

- Use Node.js 24: in Git Bash `export PATH="/c/Users/Kuraido/AppData/Local/nvm/v24.23.0:$PATH"`.
- In `evals/.local/speed/`: `bash sync.sh <name>` copies the package, and `V=1 node ab.mjs <copyA> <copyB> [seed,...]` compares two copies on the 22 seeds in about two minutes. It writes `.drawio` files to `ab/<copy>/`. The seeds of the two platforms are in `style-cmp/`.
- The gates of `npm run check` (`check:repo`, `check:static`, `test`, `eval`) can run at the same time.
- Results are in [evaluation.md](./evaluation.md). Earlier experiments are in the history of this file.
