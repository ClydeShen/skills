# Research: shared skills need a project contract and load checks

Date: 2026-12-01. Subject: should several skills reuse one shared skill, and what makes that reliable? Context: the owner suggested, as a design idea, that other harness skills could reuse an `intent-modeling` skill, in the way Matt Pocock's skills reuse `domain-modeling` ([harness skill concept](../agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#36-a-possible-shared-intent-modeling-skill)). This note does not approve a package or a split.

Conclusion: [inference] reuse is a good direction when a shared skill holds a distinct method that several workflows need. Calling that skill must not be the only way to carry the result. Keep the result in a small project contract that other skills can read without the shared skill, and check that required skills loaded. Pocock's skills show both the benefit and the failures.

Confidence markers:

- **[official]**: the relevant file in the upstream repository was read.
- **[official · summary only]**: only an excerpt of the official documentation was read.
- **[secondhand]**: reported in a search result summary; not traced to the source page.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command run on 2026-12-01.

Upstream files are from `mattpocock/skills` at `fe3b143d813e0d9f0b22531e4e4c5f239745d643` (2026-11-30, MIT license). They were inspected in a read-only clone, and no upstream script was run. The upstream problem reports are the author's descriptions; the issues were not opened and the failures were not reproduced. This note adds to the [2026-10-25 research](./pocock-skill-design-2026-10-25.md), which studied an earlier commit.

## Overview

| Question                               | Recommendation                                                             | Strength of evidence                        | Confidence  |
| -------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------- | ----------- |
| 1. How does upstream layer its skills? | Separate entry points, shared methods and project records                  | strong for the structure                    | [official]  |
| 2. Does reuse help?                    | Share a distinct method that several workflows need                        | clear mechanism; effect not measured        | [inference] |
| 3. How does reuse fail?                | Do not assume that naming a skill loads it or preserves its result         | reported by the author; not reproduced      | [official]  |
| 4. What should the contract be?        | A small project record that other skills can read without the shared skill | drawn from upstream failures; needs a trial | [inference] |

## 1. Upstream layers

[official] `grill-me` uses only `grilling`. `grill-with-docs` uses both `grilling` and `domain-modeling`. The repository separates skills by who can call them:

- **User-invoked skills** are entry points. Another skill cannot call them.
- **Model-invoked skills** can be called by a user, the model or another skill. Their descriptions stay in the model's context.

[official] A skill names the Skill tool when it needs a model-invoked skill, for example `Call the Skill tool with "grilling"`. Each call loads one skill. A shared reference stays in the skill that owns it. If two user-invoked skills need the same reference, it goes in an ordinary file.

[official] Shared skills also use project records. Reading `GLOSSARY.md` does not require `domain-modeling`; changing the model does. The author's test for allowing the model to invoke a skill is whether the model could usefully choose it alone. Reuse is a reason to extract a skill, but it does not answer that test.

[measured] Outside `in-progress/`, the skill files name these shared skills in Skill tool calls:

| Shared skill      | Skills that call it                                                                   |
| ----------------- | ------------------------------------------------------------------------------------- |
| `grilling`        | `grill-me`, `grill-with-docs`, `improve-codebase-architecture`, `triage`, `wayfinder` |
| `domain-modeling` | `grill-with-docs`, `improve-codebase-architecture`, `triage`, `wayfinder`             |
| `codebase-design` | `improve-codebase-architecture`, `tdd`                                                |

These are written references, not evidence that the calls succeed at run time.

## 2. Benefits

[official] The changelog and documentation show two ways reuse helps:

- The round-based interview moved into `grilling`, so every workflow that uses it got the same method.
- The interview has one maintained source, so a new workflow can call it instead of adding another version.

[official] The author limits new skills because each one adds maintenance. When existing skills can be combined to produce the behavior, the repository does not add another skill.

[inference] A small entry point can hide a useful method. The total cost still includes every dependency, its description in context, installation and version compatibility.

## 3. Failures

| Failure recorded upstream [official]                                                                                                          | Lesson for our design [inference]                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A named skill may not load. Models often load `grilling` but skip `domain-modeling`; this is the most reported problem with `grill-with-docs` | Check that the skill loaded and produced its result. A clear tool call helps but does not guarantee it |
| An entry point installed without its dependencies does not work                                                                               | Ship required skills together, include the needed behavior, or stop with a clear message               |
| File writing can silently fail inside another orchestration layer, although the interview runs                                                | Check the record, not only the conversation                                                            |
| Some callers tried to invoke skills that only users can start                                                                                 | Shared methods must be available to the agent. Ask a person to start a user-only step                  |
| When another skill ran `grilling`, the agent sometimes answered decisions meant for the user                                                  | State who has authority. Without that person, return an open question instead of inventing an answer   |
| Many answers stay only in the conversation, and later steps can weaken details in prose                                                       | Keep the original words and exact conditions. Link each result to its plan, acceptance and evidence    |
| Models put specifications and implementation details in the glossary                                                                          | Define what a contract cannot hold, and keep each kind of fact in its own source of truth              |
| The domain method and ADR format share a skill, so changing only the ADR format is difficult                                                  | Separate the meaning of a result from its storage format                                               |

[official] Upstream separates hard dependencies, where missing setup makes the result wrong, from soft dependencies, where the result is only less precise. Its decision applies this to repository setup. [inference] The same distinction works for shared skills.

[official] The author warns that users can agree with every recommendation and leave with the agent's plan. The documentation also says that an agent-written glossary that nobody reviewed is worse than no glossary, because later sessions treat its claims as true. `domain-modeling` is not meant to turn a vague prompt into domain language for a user who does not understand it. [inference] This supports a separate intent method. It also means that an intent contract must show what is confirmed and what is only assumed.

[official · summary only] Claude Code documentation excerpts say that a subagent definition can preload skills. Missing or disabled skills are skipped with a debug log warning. Skills with `disable-model-invocation: true` cannot be preloaded. [inference] A preload setting does not prove that a required skill loaded.

[secondhand] The Agent Skills fields reported by a search summary do not include a standard dependency field. The current specification was not opened for this check. [inference] Do not rely on the skill format to install or version dependencies.

## 4. Recommendation for the project

### Three layers

| Layer                | Responsibility                                                                               | Depends on                                   |
| -------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------- |
| **Workflow skills**  | Coordinate a user's task, such as planning or verification                                   | Shared methods when needed; project contract |
| **Shared methods**   | Create or change one kind of result through a distinct method                                | Project contract                             |
| **Project contract** | Keep confirmed results and unresolved questions where other sessions and agents can use them | Nothing in the skill collection              |

[inference] Dependencies point down the table. A shared method does not call a workflow, and two shared methods do not call each other in a loop. The project contract remains usable when no skill is installed.

This contract is a project record, not a shared `CONTRACT.md` linked across skill packages. Each consumer keeps the short reading rules it needs. If several packages need an identical format file, generate and check each package's copy from one source. This matches the repository rule that runtime files stay inside each package. Do not create a separate contract framework.

### Active and passive use

Follow the split that upstream uses for `domain-modeling`:

- **Active:** use the shared method to create, challenge or change a result.
- **Passive:** read the accepted result and work within it. Do not load the shared method only to read it.

Implement and verify are mainly passive. If they find a contradiction, they report it with evidence and do not change the intent to make their own work pass. Verify also needs an independent view of the user's original words, so it should not receive only a summary from the modeling session.

### What the contract must say

Use only the parts that the risk and consumers need:

| Part                                  | Why other skills need it                                               |
| ------------------------------------- | ---------------------------------------------------------------------- |
| Original words and source             | Show whether a later summary changed the meaning                       |
| Desired change and reason             | Keep the outcome separate from the suggested solution                  |
| Distinctions and invariants           | Prevent different objects or conditions from being treated as the same |
| Examples that show success or failure | Connect meaning to acceptance and evidence                             |
| Claims, sources and status            | Separate confirmed decisions, facts, assumptions and conflicts         |
| Open questions and decision owner     | Prevent an agent from answering for someone with authority             |
| Revision and links                    | Find the plans, code and evidence that a change can affect             |

The contract also needs a clear producer, readers, change authority, and rules for missing, outdated or conflicting information. It does not hold implementation details, a full plan or a copy of facts from the issue tracker. The owner wants intent modeling to create structured data. The [structured data research](../agent-driven-delivery/0003-structured-intent-data-also-needs-change-control.md) covers its protection and limits. The format and storage location for a request record are open; confirmed meaning that stays useful across tasks belongs in the repository.

### When to extract a shared skill

Extract a method only when all these conditions hold:

1. At least two real consumers need the same method, not only a similar format.
2. The method is useful when used alone, or the model could usefully choose it without another skill.
3. Its input, result and authority are smaller and more stable than the workflows that use it.
4. Behavior for a missing skill, a failed load and an unavailable user is clear and tested.
5. Reuse reduces total cost or inconsistency after counting context, installation and maintenance.

If these conditions do not hold, keep the method inside one skill. If only the result is shared, use a project record without another skill.

### Dependency levels

| Level          | When the shared method is missing                                             |
| -------------- | ----------------------------------------------------------------------------- |
| **Required**   | Stop and report it. Do not guess or present an unverified result as complete. |
| **Helpful**    | Continue with a small built-in method and say what was not checked.           |
| **Not needed** | Read the project contract, or continue directly if the task needs none.       |

Base the level on the consequence of the missing method, not only on which workflow calls it. A clear, low-risk task may need no modeling, while a risky product decision may require it.

Do not repeat the full method as a fallback. A small fallback can report the missing check and ask the question that matters most. Test every dependency in the actual installed package and in fresh agent contexts.

### Test before adopting

Use the same tasks, model, tools and limits to compare:

1. One planning skill with the method built in.
2. A planning skill that calls the shared method.
3. A planning skill that calls the shared method and saves a project contract for implement and verify.

First check whether the shared method loaded, then assess the result. Measure lost or changed meaning, invented decisions, escaped problems, user effort, context use and total time. Include a missing skill, partial loading, an unavailable user, an old contract, two conflicting sources and a clear small task that should need no modeling. If the third option does not preserve more meaning, or its cost is higher than the benefit, simplify it.

## Relation to existing constraints

- The [skill design principles](../../../knowledge/skill-design/skill-design-principles.md#4-generalize-stable-relationships-and-bounded-expertise) split skills by independent use, actual reuse and context needs. They also count the full dependency chain and prefer one self-contained package when it is enough. The extraction rules above apply those principles.
- The [package format](../../../docs/DOCUMENT-FORMATS.md#skill-package-format) keeps runtime files inside each package. Packages must not depend on this repository's knowledge or research folders.
- The earlier [maintenance research](./pocock-skill-design-2026-10-25.md) found that combining existing skills does not automatically justify another skill. This note reaches the same conclusion.

## Not verified

- Whether reuse improves quality, cost or consistency. Upstream documentation describes benefits and problems but does not provide controlled comparisons.
- The frequency and current status of each upstream failure. The documentation was read, but the linked issues were not.
- How reliably skills load in each agent tool. No host was tested.
- The current Agent Skills specification and the full Claude Code pages. Only a search summary and Context7 excerpts were read.
- Whether the proposed contract and tests work in practice.

## Decisions for the owner

- Answered by general agreement on 2026-12-01 (Endorsed, not approval of a package): start with one self-contained version to learn the method and contract, then compare a shared version when implement or another real workflow needs the method. Reading the contract alone does not justify a shared skill.
- Which risks make intent modeling required? Recommendation: decide from actual tasks and the cost of a wrong result, not from a fixed list of workflows.

## Sources

All upstream links use the inspected commit:

- [Invocation rules](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/.agents/invocation.md): who can call a skill, how skills call each other, and passive or active domain work.
- [Skill mechanics](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/skills/productivity/writing-for-agents/SKILL-MECHANICS.md): invocation costs and shared references.
- [`grill-me`](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/skills/productivity/grill-me/SKILL.md) and [`grill-with-docs`](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/skills/engineering/grill-with-docs/SKILL.md): their actual dependencies, read in the installed version 1.3.1 and confirmed in the clone's Skill tool references.
- [`domain-modeling`](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/skills/engineering/domain-modeling/SKILL.md): the active method and its project records.
- [`grill-with-docs` documentation](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/docs/engineering/grill-with-docs.md), [`domain-modeling` documentation](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/docs/engineering/domain-modeling.md) and [`grilling` documentation](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/docs/productivity/grilling.md): known problems and limits.
- [`grill-me` documentation](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/docs/productivity/grill-me.md): the passage about passive agreement, read as a search excerpt.
- [Setup dependency decision](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/.agents/adr/0001-explicit-setup-pointer-only-for-hard-dependencies.md): hard and soft dependencies.
- [New skill policy](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/.out-of-scope/new-skills.md): maintenance cost and combining existing skills.
- [Changelog](https://github.com/mattpocock/skills/blob/fe3b143d813e0d9f0b22531e4e4c5f239745d643/CHANGELOG.md): matching entries about invocation and shared interviews, not the full file.
- [Claude Code subagents](https://code.claude.com/docs/en/sub-agents) and [skills](https://code.claude.com/docs/en/skills): Context7 excerpts only; the pages were not opened.

Lead from a search summary; the page was not opened: [Agent Skills specification](https://agentskills.io/specification).
