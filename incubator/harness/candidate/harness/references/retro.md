# Retro

Turn lessons into **prevention**, and prune what no longer helps. Use normal product work for a product fix.

Use retro for a serious problem, the end of an epic, a doctor finding, or harness content that is hard to use. If the project has no harness, recommend `setup` and stop.

## 1. Select and trace the lessons

1. Read the project's approval and writing rules.
2. If the user names a target, select it. Otherwise, select the lessons, rules and related checks. Also look for mistake classes in recent commits, reverts, review comments, user corrections and comments that explain workarounds. Look where agents lose time or make mistakes: finding files, checks that exist but are not connected, a project without any commit or CI check, long always-loaded instructions, costly tool calls, rules that change nothing, and information that agents cannot reach. If the user names a doctor finding, confirm it against the current project. Use the related [doctor](doctor.md) checks as a read-only step if needed.
3. For each selected lesson, find the observed problem, evidence, cause and source. The source can be intent, the plan, the code, a tool, a check or a rule.
4. Confirm each claim with a result, code, a log, a review or a user correction. An agent's claim is only a lead. Mark an unconfirmed cause as "not confirmed".
5. Count a repeat only when separate events have the same cause. A user correction of a rule that already exists, but that nothing enforces, is a repeat. Several notes about one event count as one event. A serious problem needs evidence, but it does not need to repeat.
6. If the source is unclear intent, use `intent-modeling` if available. Otherwise, ask the intent owner.
7. If the same correction keeps failing, or two fixes keep replacing each other, check their shared assumption. Do this before you propose another rule.

**Done when** each selected lesson has a problem, evidence, cause status and source, or a named gap.

## 2. Combine

1. Group lessons by cause, not by similar wording.
2. Combine repeats. Keep every useful difference and evidence link.
3. List conflicts, outdated rules, and rules or checks that have no current effect.
4. Keep a lesson only if it will still hold in six months and changes what an agent does. Drop one-time details that change, such as commit IDs, versions and counts. If a skill should have started but did not, record that its description needs a change.
5. Ask the responsible owner to resolve each conflict.

**Done when** each selected lesson belongs to one cause or stands alone, and each conflict has a decision or is marked as open.

## 3. Choose prevention

For each repeated or serious problem, choose the **first** option that works and is worth its cost:

1. **Remove** the complexity that causes the problem.
2. **Change the structure** so that the problem cannot happen.
3. **Check** for the problem with a reliable tool. Use an existing tool or rule when it fits.
4. **Guide** judgment with one short rule. Follow the project's writing rules.
5. **Accept** the problem, or leave the decision to its owner, when prevention costs more than the harm.

For options 1 and 2, propose the product change and its acceptance condition. Change the product only if the user also requested that work. Keep the lesson open until the result is confirmed.

For option 3:

1. Use the smallest scope that prevents the problem.
2. Write an error message that says what is wrong, why it matters and how to fix it, with the file, type or function to use instead.
3. Connect the check in the working tree. Get a [red-green proof](proof.md) of the check and each connection that you can test before the review. Where you can, prove that it fails on the real past mistake. Mark any other connection "not checked".
4. Run the check on the current project files. Review every finding.
5. If the check rejects valid work, make it more precise. Then prove it again.
6. If it finds old problems, propose a ratchet that fails only when a change adds more. An exception sits on the offending line with a reason beyond making the check pass, an expiry date and the person who approved it.

Use option 4 when no reliable check can make the decision. Put such a judgment rule where the reviewer reads it, because the reviewer holds a diff and less context than the implementer. If a one-time problem is not serious, keep its lesson or explain why it has no further use.

**Done when** each selected problem has one option and its evidence, or a reason to wait. Each proposed check is proved or marked "not checked".

## 4. Find what to prune

Mark content for pruning only when its condition is met:

| Content              | Condition                                                                                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exact repeat         | Another file has the full text. Replace the repeat with a link where readers need it.                                                                                 |
| Text of a rule       | A connected and proved check fully covers it. Keep any part that needs judgment.                                                                                      |
| Detail in a lesson   | Its prevention is proved. Keep the problem, cause, prevention and evidence link while they can help to find a repeat.                                                 |
| Whole lesson         | Another record keeps all its useful information.                                                                                                                      |
| Unused rule or check | Evidence shows that its protection is no longer needed. Show the protection, evidence and how to restore it. A check that never fails can still prevent serious harm. |

Keep a record when evidence, an approved decision, the law or another requirement still needs it. If version history does not keep the old content, get approval before any useful information is removed.

**Done when** each selected rule, check and lesson is marked to keep, change or prune, with evidence.

## 5. Take effect

1. Make the lesson changes that the approval table lets an agent make directly.
2. Make all other changes in the working tree. Include each change that depends on them, such as a link, a tool or old rule text. Prove the whole set as far as you can before the review.
3. Follow [take effect](effect.md).
4. If a kept change causes a problem that needs a new change, return to step 3 of this file.

**Done when** each change is kept as approved, rejected or waiting. Each selected lesson has a result or a reason to wait, useful lessons remain, and each approved prune is complete. Kept changes meet the **Done when** condition in [take effect](effect.md). If no change is useful, give the evidence.
