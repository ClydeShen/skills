---
name: slim-context
description: Shrink agent-facing text (root instructions, client rules, skills, spec docs) by moving enforceable claims into checks and keeping only the judgment that an ablation shows earns its tokens.
disable-model-invocation: true
---

# Slim context

**Agent-facing text** is every file an agent loads or is pointed to: root instructions, client rules, skills, and architecture or spec documents. Each line costs context on every run it is loaded. A line earns its place only when no check can decide it and removing it measurably hurts a real task.

## 1. Inventory

1. List every agent-facing file with its byte size and how it is reached: always loaded, linked from another file, or loaded on demand.
2. Split each file into claims and label each one:
   - **Cache**: restates code, types, config, scripts or `--help` output. Delete it.
   - **Enforceable**: a linter, compiler, type, schema or test can decide it. Convert it, then delete the prose.
   - **Judgment**: no check can decide it. Keep it as a candidate, stated concisely.
3. Mark the **load-bearing** claims: authority and permission boundaries, read-only guards, state-transition guards, and cues placed at a step that changes files or state. Such cues have caused regressions when removed, even with the same rule kept elsewhere, so they leave only on step 3 evidence.

**Done when** every claim in every file has one label and the load-bearing claims are listed.

## 2. Enforce and prune

1. For each enforceable claim, add the check to the project's existing check command, with a failing case that shows it fires. Then delete the prose.
2. Delete each cache claim. Keep a pointer to the source only when looking it up is costly.
3. Tighten the judgment claims: merge duplicates into one source of truth, drop sentences that do not change the model's default behavior, and state the target behavior instead of a prohibition.
4. Update every link to moved or deleted text.

**Done when** the project's checks pass, each new check has a failing case, and nothing links to deleted text.

## 3. Ablate the remaining judgment text

Call models only through the project's sanctioned evaluation runner. When it cannot run isolated sessions, skip to step 4: keep the judgment text and report its effect as unknown.

1. Pick one or two real tasks from the repository, each with an objective rubric and **probe tests** that the produced artifact must pass, including stress cases.
2. Write the prune rule down before any run, for example: drop the larger text set unless its median score beats the smaller set by at least 2 points.
3. Prepare clean commits that differ only in the text under test:
   - **A**: full current instructions and skills.
   - **B**: domain-only instructions.
   - **C**: minimal root instructions, with no skills or extra documents.
4. Run three fresh, isolated replicates per condition.
5. Audit each transcript for leaks, such as condition text reaching C through memory, caches or untouched files, and record which files were opened versus only present in the prompt.
6. Grade blind: strip branch names, commit hashes and notes; grade the diffs and built artifacts only, with a judge model different from the one that ran the task, plus the probe tests.

**Done when** every condition has three graded replicates and a leak audit, or the step is reported as skipped with its reason.

## 4. Report and apply

1. Report the scorecard: per condition, the median and spread of scores, probe results, files never opened, and where extra text hurt or helped.
2. Delete what fails the prune rule as written in step 3.
3. Turn each failure that recurs across transcripts into a test or linter rather than new prose.

**Done when** the scorecard is reported, each deletion cites its rule result, and each recurring failure has a check or is reported as not yet enforceable.
