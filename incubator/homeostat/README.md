# Homeostat

Homeostat is for people who keep reminding agents about the same rules, or who are not sure whether their project's checks really run. It helps build, check and maintain the project's own system for reliable agent work.

Stage: internal. Updated: 2026-12-06. Authority: the owner chose one skill with `setup`, `doctor` and `retro` actions on 2026-12-02 (removing the sandbox requirement) and renamed it from `harness` to `homeostat` on 2026-12-05 (`metadata.internal: true` in [SKILL.md](./candidate/homeostat/SKILL.md)). Basis: the authoring package, runnable evaluation suites, script unit tests and an optional TLA+ model of the lesson loop are in place; two trial projects ran on 2026-12-02 (the first could not show what the skill contributed, and the second surfaced setup and portability gaps), and real-model evals are in progress in the [evaluation record](./evaluation.md).

## Use it for

| Command             | Result                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `/homeostat setup`  | Choose a small scope. The agent makes the changes in your working tree. Review the diff and its evidence, then decide what to keep.    |
| `/homeostat doctor` | Find problems in the parts that the project uses, without changing the project. Get one useful next action, if there is one.           |
| `/homeostat retro`  | Turn repeated or serious lessons into useful fixes, checks or short rules, and remove old content. Review the diff before you keep it. |

A checklist suggests useful parts. It does not decide what a project must have. Setup is complete when the parts that the owner chose are in place, or the owner has rejected them. Any gap must have the owner's acceptance. If a part is not in use, doctor can suggest it but does not call its absence a problem.

Doctor runs only project checks that leave the project unchanged. For a smaller check, name a target, such as `/homeostat doctor Check only the commit message hook`.

You can add a target or preference, such as `/homeostat setup Put project documents in documentation/`. An ordinary request can also choose an action.

The three actions form a loop: setup builds the project's rules, checks, hooks and lessons, daily work adds lessons, and retro improves them. Doctor can check it at any point. The project keeps its own rules and checks, so they can work when this skill is not used.

The skill does not fix product bugs, plan tickets or own the project's intent. It uses suitable project tools and installed skills instead of replacing them. [Intent Modeling](../intent-modeling/README.md) and [To Epic](../to-epic/README.md) are separate, optional skills.

## Status and feedback

Tests cover the package format, the evaluation graders, the runtime scripts and the optional TLA+ state-machine model, and real-model evals of the lesson loop are in progress. They do not yet show that `setup` creates useful rules and checks, `doctor` finds real problems without changes, or `retro` makes good decisions across real projects. See the [evaluation record](./evaluation.md).

Approval and read-only rules are instructions, not permission controls. Use project permissions and review for real protection. Tests and package installs can run project code, so use an isolated environment with limited access for untrusted projects.

The checklist and its scores are design judgments. They help choose the next item, but they do not measure whether a project is healthy.

On 2026-12-05 the owner renamed the skill from `harness` to `homeostat`, because other skills and tools already use that name, such as `eval-harness`, `browser-harness` and Harness.io. Projects keep the `harness/` folder.

## Development

- Authoring package: [candidate/homeostat/](./candidate/homeostat/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases](./evals/README.md).
- Design basis: [sections 5, 8 and 11 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#5-set-up-the-harness), [harness knowledge](../../knowledge/harness/README.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md). Knowledge was used as a list of things to consider. The smaller checklist is not a copy or replacement.
- Works alone: setup needs no other skill. The writing rules template holds the core ideas of `writing-for-agents` for always-loaded files, and the glossary entry format takes the core of `domain-modeling`. Setup can still use `setup-pre-commit` and `git-guardrails-claude-code` when they fit, or make the same change by hand. The separate `retro` skill was also read during design. It finds improvements from one session. The `retro` action of this skill maintains the project's rules and checks over time. If both are installed, use `/homeostat retro` for this action. The instructions were written for this skill.
