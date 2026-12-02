# Intent Modeling evaluation

Date: 2026-12-02. Status: partially verified. The package format and evaluation grader were checked. Agent behavior was not tested.

## Scope and target

- Mode: fixture. The replay uses made-up requests and does not call a model or use a real project.
- Package target: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md), the uncommitted working files on 2026-12-02.
- Cases: eight in [cases.json](./evals/cases.json), used by [suite.mjs](./evals/suite.mjs). Eight trigger cases are in [trigger.json](./evals/trigger.json). Neither set has been run with a model or agent.

## Execution

- Environment: Windows 11, Node.js 26.12.0.
- Commands: `npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs`, `npm run skill:check -- intent-modeling`, `npm run skill:reference -- incubator/intent-modeling/candidate/intent-modeling`, and `node --test evals/choice-suite.test.mjs`.

## Findings

- The synthetic replay passed all 16 checks: eight cases in each of two conditions. Its answers come from the expected results, so it tests only the runner and grader.
- The three tests for the shared choice grader passed.
- The skill and reference format checks passed. `agnix` was not available, so that check did not run.
- On 2026-12-02, the owner asked for a writing pass with the `writing-for-agents` skill and useful ideas from ASD-STE100. The instructions now have clearer steps and **Done when** conditions, fixed terms and separate files for different paths. Judging, changing and checking INTENT each have their own file. A test checks that this skill and `harness` have the same INTENT format file, and that the project's INTENT fits it. Both package tests passed. No test shows that agents follow the new text better.
- On 2026-12-02, a review from a first-time user's view led to a root-cause review. The owner then approved the direction of the changes. The skill now confirms only the INTENT parts that the current work needs. It no longer uses dates to find old epics or checks each one again. Each intent check includes questions that are still open. The cases were updated, but no model has run them. The reviewer was an agent with some project context. It did not use the skill. See [section 11.4 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#114-root-causes-found-in-review).
- On 2026-12-02, the owner set a principle: the skill set must keep a baseline in a fresh environment, and it never hands work to another named skill. The skill now has a grill step: a relentless interview, one question at a time, that compares the user's words with the glossary and records settled terms, decisions and stable intent after the user approves the text. Its description now names grilling and stress-testing, so it starts on those requests when no other skill does. A new trigger case covers "grill me". No model or agent has run it.
- On 2026-12-02, the owner asked each skill to turn the descriptions of well-known skills into actions in its own description, without naming those skills. The description now also covers sharpening terms against the glossary. One trigger case covers it.. No agent has run the new trigger cases.
- On 2026-12-02, the owner asked the skills to carry the core ideas of the most used Pocock and pstack skills. [Research note 0006](../../research/harness/agent-driven-delivery/0006-pocock-and-pstack-cores-the-skill-set-must-carry.md) lists them. After the change, the grill step asks in rounds that cover every open decision whose prerequisites are settled, finds facts itself, tests terms with edge cases and waits for the user to confirm the shared understanding. No agent has run these changes.
- On 2026-12-02, INTENT gained rejected requests as scope items, and the XY test quotes such an item and asks whether the decision still holds. No agent has run it.

## Limits and next step

These checks do not show that:

- an agent finds the real need, or asks only useful questions;
- the skill starts at the right time, or works well with Meta Thinking;
- an agent loads the intent record rules only when needed, and changes a file only after the right person confirms it;
- a project INTENT that changes rarely leads to better decisions.

After the owner approves the model use, run the eight cases with and without the skill, and run the eight trigger cases with real agents. Review the explanations by hand. Then use real requests, including clear tasks, pseudo-requirements and requests with missing information. Compare an agent alone, an agent with `grilling` and an agent with this skill. Test two real epics in separate sessions. After the first epic, leave out its check in one run and leave a question open in another. Cases for using links between outcomes are still needed.
