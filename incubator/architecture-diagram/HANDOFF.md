# Architecture Diagram handoff

Updated 2026-12-23. Reply in Chinese and write repository content in English.

## Goal (owner)

**The published skill draws very good diagrams with a clear structure. Bring the new version to that result or better, at the low cost of the new version. Fix this first, then release.** The skill itself must know what a good architecture diagram is, so that the owner does not have to judge every image.

## Where things stand

- The package and the published snapshot are unchanged. All candidate code of this work is in the ignored `evals/.local/speed/` (this machine only):
  - `comp0/`: the package before this work.
  - `comp4-final/`: the merged result, a frozen copy of `comp4/` (identical). Use it for the images and the tests.
  - `comp4-noicons/`: the result before the icon rule.
  - `comp1/`, `comp2/`, `comp3/`, `comp5/`: superseded. Their notes are `comp1-notes.md`, `comp2-notes.md` and `comp3-notes.md`.
- What `comp4` adds to the package code:
  1. Composed placement (`compose.mjs`, `roles.mjs`), used only when the graph has the platform shape: a group with 3+ workloads that send main lines outside it, at least one on the spine, and one outside node that sends main lines to 3+ of them. The composition is kept only if the drawing comes out clean: no dropped fan, no hub line leaving away from its target, 0 crossings, 0 errors. Otherwise the old search runs unchanged.
  2. Fans first (`port-plan.mjs`, `ortho-layout.mjs`): in composed drawings, grouped lines are routed before all others. This fixed the line ends in Azure.
  3. Icon rule: the arrangement is chosen with boxes, then drawn again with icons. A node keeps its box when the icon would add a bend or a crossing. In that comparison only, parallel runs closer than 10 px count as a crossing.
  4. A group side offers a port beside the other end (orders "logs, metrics": 3 bends to 1). Several lines between two level boxes take even slots. The inspect fallback in `deliver.mjs` is fixed (one line in `place.mjs`).
- Findings:
  - Weighted costs in the search failed (`comp1`): over 22 seeds, bends rose from 204 to 305 and small drawings got worse.
  - Adopting fans one by one after the old router failed, because old lines hold the space. Fans first worked.
  - Composed placement for all diagrams failed: over 23 seeds, crossings rose from 8 to 16 and bends from 224 to 290. It helps only `azure-knowledge`. The unseen seeds `held-1` and `held-2` (`speed/held/`) fall back to the old search, so the evidence for composition is one drawing.
  - Azure takes about 1 s against about 23 s for the search. A failed composition costs 1 to 5 s extra.
  - `comp4` against `comp4-noicons` on 23 seeds: no seed has more crossings or bends, except the store after the last correction (one visible crossing instead of a hidden one).
  - Bend totals are a warning sign, not the goal. By `bends.py`, the tidy Azure image has 25 bends and the published one 19. A bend is a flaw only when a clear simpler route exists.
- Known and left alone:
  - The router measures a wrapped group title as one line: `renderedTextSize` replaces `<br>` before it decodes `&lt;br&gt;`. The fix changes 16 seeds, some for the worse. Its own task.
  - The hub firewall to the file server still loops with 3 bends. Routing lines one by one with fixed placement has this limit. A real fix computes placement and routing together, its own project. `compare5/line-ends.md` holds the audit.
- Owner decisions of 2026-12-23:
  - `aws-orders`: the old placement (targets on both sides of the Lambda group, Shopper on top) is better than the new one ("图2更好").
  - Freeze the code. No more detail tuning: one final test, then the owner decides on the images.
- The published composition rules are in [composition.md](../../skills/architecture-diagram/references/composition.md). The candidate does not yet apply them as a whole; composed placement covers only the platform shape above.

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

## Work in order

The code is frozen. The next step is the owner's decisions.

1. **Check the candidate.** Confirm that `comp4-final` is frozen, and look at the five images `compare5/<name>-new.png`: `azure-knowledge`, `aws-orders`, `aws-online-store`, `azure-hub-spoke` and `cross-cloud-private-api`. `compare5/index.html` shows each beside the published and the former version. The store must show the Shopper icon and two separate lines at the left edge.
2. **Final test.** Draw the two sealed seeds, `held/sealed/held-3` and `held-4`, with `comp0` and `comp4-final`. Record the result. Do not tune on them.
3. **Send the owner the side-by-side images and stop for three decisions:**
   - (a) accept the five images;
   - (b) keep composed placement and fans first (about 1,200 lines that so far help one diagram shape), or drop them and ship only the icon rule and the small line fixes. Without them, Azure returns to the `comp0` line ends. The owner's principle "a rule must hold in at least three different scenarios" is not met by composed placement yet (one scenario so far), so the sealed test in step 2 matters for this decision;
   - (c) `check-layout.mjs` (about line 666) warns about the turns of fans, in the style the owner approved, and an agent that follows it would undo them. If (b) is keep, exempt fan lines from that check.
4. **After acceptance,** move into the package with tests: fans, the shape condition, the clean check, the ranking, the icon rule and the inspect fallback. Rename `port-plan.mjs`. Check that the result does not depend on input order or ids. Run `npm run check` and `npm run skill:check`. List every drawing of the 22 seeds that changes.
5. **Release** (below).

Two flaws to check in the new images: in the online store, Route 53 still stands far from the entry; in one Azure run the seed put only API Management inside the region, a membership error in the seed, not a layout error.

## Working mode (owner)

- All execution goes to a subagent team: the main session only assigns and checks. Subagents run the drawings and edit the content. Use Sonnet, or Haiku for small tasks, with separate write scopes.
- Subagents never run `npm run fix`, `git checkout` or `git restore`, and never delete a `.local` directory.
- Messages reach executors only between turns, so a correction sent during a subagent's run waits for its turn to end.
- Run all 22 seeds before tuning on one image.
- The context-usage warning shown to subagents is the main session's number, not theirs.
- A drawing subagent returns the image paths, the counts and a short finding. The main session opens only the few images that a decision needs, and sends the owner side-by-side images with `SendUserFile`.
- Work in `D:\Repos\skills` on `work/architecture-diagram-routing-research`, not pushed. The commit that holds this handoff has parent `024fcad`.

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

After step 4, follow the [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence). Measure again, with `--case example-aws-order-platform` and `--case example-azure-knowledge-platform` in addition, because the default run leaves them out. Then update the package README and `examples/` from these runs: the images, the quoted reports, the claims about each image and "four files" (`spec.json` is new). The owner approves the exact source commit and digest.

## Decisions to keep (owner)

- [The approved visual standards](./evals/baseline/README.md#owner-approved-baseline-standards), one view by default, editable draw.io and Lucidchart-compatible output, zero runtime dependencies, plain boxes instead of borrowed icons except as the icon rule below allows.
- **Icon rule**, approved by the owner on 2026-12-23 and not in the package yet: actors take the `Users` icon when the diagram has one cloud; workloads in Lambda, Function Apps or App Services take the icon of that platform; workloads in Kubernetes stay boxes. A preview is in `evals/.local/speed/ico/`.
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
