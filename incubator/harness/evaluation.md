# Harness evaluation

Date: 2026-12-02. Status: partially verified. The package format and evaluation grader were checked. Agent behavior was not tested.

## Scope and target

- Mode: fixture. The replay uses made-up requests and does not call a model or use a real project.
- Package target: [candidate/harness/](./candidate/harness/SKILL.md), the uncommitted working files on 2026-12-02.
- Cases: ten in [cases.json](./evals/cases.json), used by [suite.mjs](./evals/suite.mjs). Eight trigger cases are in [trigger.json](./evals/trigger.json). Neither set has been run with a model or agent.

## Execution

- Environment: Windows 11, Node.js 26.12.0.
- Commands: `npm run eval -- --suite incubator/harness/evals/suite.mjs`, `npm run skill:check -- harness`, `npm run skill:reference -- incubator/harness/candidate/harness`, and `node --test evals/choice-suite.test.mjs`.

## Findings

- The synthetic replay passed all 20 checks: ten cases in each of two conditions. Its answers come from the expected results, so it tests only the runner and grader.
- The three tests for the shared choice grader passed.
- The skill and reference format checks passed. `agnix` was not available, so that check did not run.
- On 2026-12-02, the owner asked for a writing pass with the `writing-for-agents` skill and useful ideas from ASD-STE100. The instructions now have clearer steps and **Done when** conditions, fixed terms and separate files for different paths. The checklist no longer contains the proof method or the method for choosing the next item. Setup, doctor and evolve share one proof file. A test in `intent-modeling` checks that both skills have the same INTENT format file. No test shows that agents follow the new text better.
- On 2026-12-02, a review from a first-time user's view led to a root-cause review. The owner then approved the direction of the changes. The checklist now only suggests parts. Choosing the scope is separate from approving changes to take effect. Doctor reports problems in the parts in use separately from possible additions. Setup and evolve share one procedure for changes that take effect. The cases were updated, but no model has run them. The reviewer was an agent with some project context. It did not use the skill. See [section 11.4 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#114-root-causes-found-in-review).
- On 2026-12-02, an agent ran `/harness setup` in a trial project, with the owner's approvals given by another agent. The owner judged the trial design a failure. It added sandbox, trial and clone folders and a permission tool, mixed agent notes into the human work log, used a PRD the size of one ticket, and never ran `to-epic`. So it cannot show what the skill contributed. Its possible findings are leads only. These include a full scope ceremony for a small request, a lockfile left out of step after an `engines` change, a deprecated ESLint config call, no VS Code settings, and a glossary of harness terms instead of domain terms.
- After that trial, the owner described typical use: people work in their own working tree, use Git and the final diff as the safety net, and keep or undo changes. The owner asked for the smallest change: remove the sandbox requirement from setup, doctor and the lesson action, and rename `evolve` to `retro`. Changes are now made and proved in the working tree, and the diff review decides what is kept. Hook and permission changes still need their exact change shown first. Doctor runs only checks that change nothing except ignored output. It asks before a red-green proof that needs temporary file changes. No model has run the changed text.

- On 2026-12-02, a second trial used a clean design: one new project, an enterprise-size PRD, and a log from a typical user's view. Setup asked one clear question and proved its checks in the working tree. It did not propose ESLint, complexity limits or editor settings until the user asked. Doctor then found four problems that setup had missed: hook files without the executable bit, an install script that fails outside Git, skills that the entry point names but the project does not hold, and a rule that names a skill that only one person has. Root causes: the proposal hid the parts that it left out, and the proof covered only the author's machine. Setup now lists each starting part that it leaves out, with the reason. `complexity` is a starting part for projects with product code. The proof checks what version control stores for a clean copy. Project files must not need anything that exists only on one machine. No case tests these changes.
- On 2026-12-02, the owner asked for the lightest example of a context warning. The Claude Code status line docs give `context_window.used_percentage` and `session_id` to the status line command. Hooks do not get the share. The Antigravity CLI status line docs list the same `context_window` fields. Codex CLI offers only built-in status line items, from community sources. Oh My Pi shows context use through its own status line and extensions; its API was not checked. The package now has one example script with two modes: a status line that shows the share, warns at 75% and logs each change to `~/.agents/context-window/usage.jsonl`, and a Claude Code hook that tells the agent once. The owner chose this shared log so that it can also give the real context cost of past sessions. The script does not trim the log. Doctor checks its size, and above 1 MB it offers a prune mode that keeps the last 7 days. Four tests cover it. In a live headless Claude Code session with a logged share of 81%, the hook's warning reached the model. The status line ran only with sample input, because a headless session has no status line. Antigravity CLI was not tested.
- On 2026-12-02, the owner found that the trial's `AGENTS.md` repeated the harness README, rules and skill descriptions, and copied facts that `package.json` shows. It did not follow the `writing-for-agents` standard, and the project did not record that standard. The owner also set a principle: the skill set must keep a baseline in a fresh environment without other skills, so it takes in the core ideas of the skills it borrows from. The writing rules template now has **Always-loaded instructions** and a glossary entry format. Setup writes `AGENTS.md` by them, checks each line, and no longer adds skill reminders. Doctor reports entry lines that break them. No case tests these changes.
- On 2026-12-02, the owner asked each skill to turn the descriptions of well-known skills into actions in its own description, without naming those skills. The description now covers AGENTS.md or CLAUDE.md, commit and push hooks, guardrails for risky commands and context warnings. Two trigger cases cover pre-commit hooks and a guardrail for risky git commands.. No agent has run the new trigger cases.
- On 2026-12-02, the owner asked the skills to carry the core ideas of the most used Pocock and pstack skills. [Research note 0006](../../research/harness/agent-driven-delivery/0006-pocock-and-pstack-cores-the-skill-set-must-carry.md) lists them. After the change, retro searches commits, reverts, reviews and corrections for mistake classes, keeps only durable lessons, proves a check on the real past mistake, and gives each exception an expiry date and an approver; the context handoff has a format. No agent has run these changes.
- On 2026-12-02, the owner added two more cores from research note 0006: INTENT records a rejected request as a scope item with its reason and requests, and an optional `decision-trail` part keeps an append-only log of decisions that the handoff links to. The owner then fixed the log as TSV at `.audit/<task-slug>.tsv`, with the columns of the pstack decision log, and `assets/decision-log.mjs` writes its rows; three tests cover the header, the time, cell cleaning and refused input. No agent has run them.

## Limits and next step

These checks do not show that:

- setup chooses a small and useful harness, or leaves checks that work after this skill is removed;
- doctor finds real problems and leaves the project unchanged;
- retro finds useful prevention, keeps useful lessons and respects approval;
- the skill starts at the right time, chooses the right action and loads only the needed files;
- the harness reduces human attention without more escaped problems.

After the owner approves the model use, run the ten cases with and without the skill, and run the eight trigger cases with real agents. Review the explanations by hand. Then use temporary small projects:

1. Set up an empty project and one with existing tools. Choose a small scope. Confirm that the skill works in the working tree, preserves other local changes and keeps only what the diff review approves. Confirm that bad changes fail and good changes pass in a new session without this skill.
2. Use a project with only a few parts in use. Confirm that doctor does not report unused parts as problems. Then add known problems, such as a hook that does not run and a check that ignores errors. Confirm that doctor finds them and does not change the project's files or Git data.
3. Add repeated lessons, a useful lesson and a conflict. Confirm that retro follows the approval rules, keeps useful content and proves any new check.

Include a project that does not use Node.js and one for a team. Test untrusted projects only in an isolated environment.
