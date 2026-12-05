# To Epic evaluation

Date: 2026-12-02. Status: partially verified. The script and package format were checked. Agent behavior was not tested.

## Scope and target

- Mode: fixture. The tests and replay use made-up tickets and do not call a model or tracker.
- Package target: [candidate/to-epic/](./candidate/to-epic/SKILL.md), the uncommitted working files on 2026-12-02.
- Script and grader tests: [order.test.mjs](./evals/order.test.mjs) and [suite.test.mjs](./evals/suite.test.mjs).
- Model cases: eight in [cases.json](./evals/cases.json), used by [suite.mjs](./evals/suite.mjs). Nine trigger cases are in [trigger.json](./evals/trigger.json). Neither set has been run with a model or agent.

## Execution

- Environment: Windows 11, Node.js 26.12.0. The order example also ran with Node.js 24.23.0 in Kali Linux on WSL 2. The other checks did not run there. macOS was not tested.
- Commands: `node --test incubator/to-epic/evals/*.test.mjs`, `npm run eval -- --suite incubator/to-epic/evals/suite.mjs`, `npm run skill:check -- to-epic`, and `npm run skill:reference -- incubator/to-epic/candidate/to-epic`.
- Other check: a temporary script parsed three generated diagrams with Mermaid's own parser. One used the order example. One had a conflict with outside work in progress. The other had a loop, an outside blocker, every ticket state and special characters in a title. The script and its dependencies are not stored in the repository.

## Findings

- All 15 script tests and 4 grader tests passed. The script tests cover order, parallel work, priorities, conflicts, work in progress, loops, outside blockers and conflicts, invalid input, unusual ticket text and command exit codes.
- The first run had one failure. The test expected the wrong order for two tickets with different priorities. The expected result was corrected, and the script was not changed for this failure. Automatic formatting later changed the layout of both files, and all tests passed again.
- The synthetic replay passed all 14 checks: seven cases in each of two conditions. Its answers come from the expected results, so it tests only the runner and grader.
- The order example gave the expected result: create and read first, then filter and change.
- After the changes from the root-cause review, Mermaid's parser accepted all three generated diagrams. They were not rendered or checked by eye.
- The skill and reference format checks passed. `agnix` was not available, so that check did not run.
- On 2026-12-02, the owner asked for a writing pass with the `writing-for-agents` skill and useful ideas from ASD-STE100. The instructions now have clearer steps and **Done when** conditions, fixed terms and separate files for different paths. Each path has its own files. The suite now includes those files. No test shows that agents follow the new text better.
- On 2026-12-02, a review from a first-time user's view led to a root-cause review. The owner then approved the direction of the changes. The skill now uses live links and does not guess why a link is missing. Advice leaves the tracker unchanged. During publication, it reads the links back before it calculates and writes the generated section. The script now handles conflicts with outside work in progress. Recalculation loads only its conflict check, calculation and write rules unless tickets or links must change. The cases were updated, but no model has run them. The reviewer was an agent with some project context. It did not use the skill. See [section 11.4 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#114-root-causes-found-in-review).

- On 2026-12-02, the first clean trial ran all three draft skills in one new project with an enterprise-size PRD. The agent ran on Sonnet, and the trial log took the view of a typical user. `to-epic` refused to split the PRD and pointed to another skill. After the owner chose that path, it wrote three epics and 21 tickets with a calculated order. Every dependency was a block, because the analysis removed each relation that was not a block. The owner then asked for four changes: split a spec into epics and tickets; tell hard dependencies from suggested orders, which never block and appear as dashed arrows; use the definitions of ready, blocked and done; and give each ticket a context cost in context windows, with a split above 6 CW. The defaults for the cost come from the owner's earlier projects, and [research note 0005](../../research/harness/agent-driven-delivery/0005-size-stories-by-peak-context-tokens-with-half-window-headroom.md) holds the evidence. After the changes, all 17 script tests and 5 grader tests passed, and the synthetic replay passed all 16 checks. A new case covers an order that a fixed contract and a mock make parallel. No model has run it, and no case checks the spec split or the context cost.
- On 2026-12-02, the owner asked each skill to turn the descriptions of well-known skills into actions in its own description, without naming those skills. The description now covers breaking a plan or the current conversation into tracer-bullet tickets that declare their blocking edges and fit few agent sessions. One trigger case covers it.. No agent has run the new trigger cases.
- On 2026-12-02, the owner asked the skills to carry the core ideas of the most used Pocock and pstack skills. [Research note 0006](../../research/harness/agent-driven-delivery/0006-pocock-and-pstack-cores-the-skill-set-must-carry.md) lists them. After the change, the skill writes a spec from a settled conversation; split checks for work that already exists, puts the riskiest unknown and enabling refactors first, splits a wide change as expand, migrate and contract, writes durable tickets without file paths, prefers the highest test seam and asks the user about ticket size. No agent has run these changes.
- On 2026-12-05, the owner decided that agents estimate each ticket's context cost by common sense when they split work, and that nobody measures or records the real cost: it is hard to count for one task, and a record shows one person's habits. Closing an epic no longer compares estimated and real costs, and the context cost defaults are no longer corrected from closed tickets. The context warning that suggests a handoff near the limit stays in `homeostat`. No model has run the change.

## Limits and next step

These checks do not show that:

- an agent finds the right dependencies or avoids unnecessary blocks;
- the skill starts at the right time, or works with `to-tickets` before publication;
- the skill updates a real tracker safely or keeps changes after a partial failure and a new session;
- people find the diagram clear, or the skill reduces rework or unsafe parallel work.

Run the eight cases with a real model and the nine trigger cases with real agents, after the owner approves the model use. Compare the cases with and without the skill, and review the reasons by hand. Then use a test tracker. Make one link update fail, start a new session and recalculate. Also remove a link by hand, change a priority and add outside work that conflicts. Cases for conflicts, unclear business meaning and tracker updates are still needed.
