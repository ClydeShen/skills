# Research: pstack adds verification upkeep but no enforced gates

Date: 2026-12-01. Subject: where does the pstack skill set agree with, contradict or extend this repository's harness knowledge? Context: the owner asked for a cross-check to inform the [harness skill concept](./0002-an-intent-model-anchors-the-harness-skills.md), which uses pstack as a reference target. This note does not choose a skill split.

Conclusion: [inference] pstack is strongest in how agents verify work, keep verification current and learn from repeated mistakes. It does not supply enforced gates, project setup or a team workflow. Borrow its mechanisms for the first group; the second group must come from elsewhere.

Confidence markers:

- **[official]**: the relevant part of the repository's own files was read.
- **[measured]**: the result of a command run on 2026-12-01.
- **[secondhand]**: reported by the delegated cross-check and not read again for this note.
- **[inference]**: the author's judgment, with no direct evidence.

A delegated agent made the full comparison. For this note, the integrating agent read `correct`, `create-verification-skill` and `maintain-verification-skill` again in full and remeasured the repository identity and inventory. Everything else about pstack is [secondhand] unless marked otherwise. Nobody ran pstack's scripts or tests.

## Overview

| Question                         | Recommendation                                                                          | Strength of evidence                       | Confidence  |
| -------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------ | ----------- |
| 1. What is pstack?               | Cite it as a mirror with changes, at a fixed commit                                     | strong                                     | [measured]  |
| 2. What is worth borrowing?      | Generated project verification, its upkeep, and fixing a mistake at the strongest level | strong that it exists; none for its effect | [official]  |
| 3. Where do the two sides clash? | Settle authority and evidence rules explicitly; do not combine both sides' rules as-is  | medium                                     | [inference] |
| 4. What does it lack?            | Design setup, enforced gates and team work separately                                   | medium                                     | [inference] |

## 1. Identity and shape

[measured] `backnotprop/pstack` at `29cb34f1c58718080449719d3d2a120f5248b6aa` (2026-11-30) has an MIT license (Copyright 2026 Lauren Tan), 59 `SKILL.md` files, 24 of them `principle-*` skills, and 22 playbooks. A filename search found no hooks and no `.github/` files.

[secondhand] It mirrors the `pstack/` directory of `cursor/plugins` and adds changes, mainly adapters for other agent tools. At upstream commit `eb55343ae3a4756eb49fee9367d1e870992414b4`, only `README.md` differed between the mirror's `upstream` branch and that directory. Its `watch-pr` and `statechart` code has tests, but no evaluation of skill behavior was found. A router skill, `poteto-mode`, selects playbooks, and most skills need explicit invocation.

## 2. What to borrow

[official] The three skills that were read again contribute these mechanisms:

- **Generated project verification.** `create-verification-skill` creates a project-local skill that launches the real application, checks its health, drives it as a user would, captures evidence and cleans up. It maps features from the user's point of view. The generated skill must complete one full run before handover, and cleanup must not remove the evidence.
- **Upkeep with honest outcomes.** `maintain-verification-skill` checks each mapped feature in source and in a live run, then reports `clean`, `changed` or `blocked`. It may change only the verification skill. A product regression is reported, not hidden by changing the description.
- **Fix a repeated mistake at the strongest level that works.** `correct` looks for mistake classes in commits, reverts, review comments and workarounds. It tries architecture, then types or a check, then a test, and uses written rules last. Each new check must fail on a real past mistake. An exception needs a reason, an expiry date and a person's approval.

[inference] Compared with the [feedback ladder](../../../knowledge/harness/feedback-loops-standard.md#42-later-into-the-harness), these add an architecture step before checks, an active search for mistake classes, expiry dates for exceptions, and upkeep for verification assets.

[secondhand] Other mechanisms may become useful later: an append-only decision log, checking whether an agent is alive by its side effects, replacing stuck agents, and learning from session transcripts. Transcript access depends on the host and raises privacy questions.

Both sides also agree that evidence outweighs self-reports, the author does not accept their own work, "no findings" is valid, existing violations may only decrease, and each piece of state has one writer. [secondhand]

## 3. Conflicts

The cross-check listed 13 main conflicts and two narrow ones. These groups affect the concept. The decision column records the discussion's outcome, using the status labels in the [concept draft](./0002-an-intent-model-anchors-the-harness-skills.md#how-to-read-this-draft).

| Topic             | pstack                                                                                                   | This repository or the practice project                    | Decision for the concept                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acting first      | Act, then explain; some external actions need no approval [secondhand]                                   | Confirm plans and previews; spending needs authorization   | Endorsed: reversible work proceeds; interface and product judgments are confirmed first. Authorization for spending and external actions is still open. |
| Gates and merging | An agent's countersignature can relax a gate or approve a merge in some modes [secondhand]               | People approve medium-risk merges; the owner relaxes gates | Endorsed: only a person relaxes a gate. Merge approval becomes less strict only with evidence.                                                          |
| Comments          | Delete by default [secondhand]                                                                           | Keep reasons next to some code                             | Stated: delete by default. The exception list is only proposed.                                                                                         |
| Enforced rules    | Keep a table of rules and enforcement in the instruction file until the mistake cannot happen [official] | Delete the rule text when a check replaces it              | Endorsed: remove it from instructions and put its intent in the check's message.                                                                        |
| Tests and reruns  | Allow an expensive regression test to be skipped; rerun a flaky build [secondhand]                       | Reproduce a bug before fixing it; record flaky failures    | Open                                                                                                                                                    |
| Delegation        | Require a subagent in one feature workflow [secondhand]                                                  | Use the fewest agents that do the job                      | Proposed: adding agents is optional and depends on the conditions.                                                                                      |
| Paused work       | Keep resume notes in a local temporary directory [secondhand]                                            | Make shared work available to teammates                    | Stated: `HANDOFF.md` is for one device. Team handoff uses an external source of truth.                                                                  |
| Changing a skill  | Edit a copy of an installed plugin skill [secondhand]                                                    | Keep one authoring source                                  | Existing repository rule: one authoring source. Not decided again here.                                                                                 |

## 4. Gaps in each direction

Absence is limited to the files covered by the cross-check. It does not show that a capability cannot be added to pstack.

| pstack has; this repository lacks or treats briefly              | This repository or the practice project has; pstack lacks or treats briefly      |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Generated project verification and its upkeep [official]         | Project setup by phase, type and size                                            |
| Long-running supervision and recovery [secondhand]               | Layered gates and protection of checks and tests                                 |
| Run-level decision log [secondhand]                              | Team states, claims, conflict groups and agreements                              |
| Active search for mistake classes; architecture first [official] | Deliberate failures kept as repeatable checks, and a process for retiring checks |
| Learning from session transcripts [secondhand]                   | A record of the user's intent and the agent's reasoning error, not only the bug  |
| Debugging and measurement procedures [secondhand]                | Four separate boundaries, and limits on unnecessary precision                    |

Neither side has measured whether its full system reduces rework, escaped defects or review effort over time. [secondhand]

## 5. Packaging observations

These observations do not recommend a split. [inference, from secondhand findings]

- One router gives users one entry point, but the workflow depends on it being available.
- Skills that call each other repeat less, but installing only some of them can break dependencies.
- A generator, project-owned output and an upkeep process keep general methods separate from project facts. This fits the goal that the project keeps working without the generator.
- Instructions and role models tied to one host become outdated as tools change.

## 6. Check of the practice project

The cross-check also inspected a project in which the owner developed many of these practices. It is not named here because its visibility was not confirmed. At `254b3ac`, some practices were goals rather than enforced rules:

- [measured] Its main custom checker reports 20 check IDs, but the deliberate-failure suite names only 8 of them.
- [measured] Commands can rewrite two baselines. [secondhand] A planned guard against relaxed checks had not been implemented.
- [measured] The host application check exits successfully when the host tool is missing.

[inference] Before using a practice as evidence, record whether it is a goal, configured, or proven to stop a known failure.

## Not verified

- pstack scripts and tests, and every claim about their results.
- pstack's effect on quality, cost or stability.
- Most `statechart` source and some reference files, which the cross-check only scanned or did not read.
- The complete cross-check. Its gap ranking and conflict classification are judgments and had no independent review.
- Repository issues, pull requests and linked articles.

## Decisions for the owner

The [concept draft](./0002-an-intent-model-anchors-the-harness-skills.md#open-decisions) records the remaining decisions, including the default depth of elicitation, supported environments and skill composition.

## Sources

- [pstack at `29cb34f`](https://github.com/backnotprop/pstack/tree/29cb34f1c58718080449719d3d2a120f5248b6aa): repository identity and inventory, inspected in a read-only clone.
- [`correct`](https://github.com/backnotprop/pstack/blob/29cb34f1c58718080449719d3d2a120f5248b6aa/skills/correct/SKILL.md): read in full.
- [`create-verification-skill`](https://github.com/backnotprop/pstack/blob/29cb34f1c58718080449719d3d2a120f5248b6aa/skills/create-verification-skill/SKILL.md): main skill file read in full; its feature-map examples were not read again.
- [`maintain-verification-skill`](https://github.com/backnotprop/pstack/blob/29cb34f1c58718080449719d3d2a120f5248b6aa/skills/maintain-verification-skill/SKILL.md): read in full.
- [`cursor/plugins` at `eb55343`](https://github.com/cursor/plugins/tree/eb55343ae3a4756eb49fee9367d1e870992414b4/pstack): compared by the delegated cross-check; not inspected again for this note.

If any pstack text or code is adapted later, check its license and retain the required notice. This note summarizes its ideas and includes none of its files.
