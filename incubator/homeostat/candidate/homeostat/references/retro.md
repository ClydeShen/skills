# Retro

Conduct a retrospective on the coding sessions since the last retro, or on the range that the user names. Turn lessons into **prevention**, and prune what no longer helps. Use normal product work for a product fix.

Use retro for a serious problem, the end of an epic, a doctor finding, or rules, checks and lessons that are hard to use. If the project has no `harness/` folder, recommend `setup` and stop.

Formats: loop transitions in [loop](loop.md#loop-transitions), lesson format and signals in [capture](../assets/capture.md), registry in [loop](loop.md#registry).

## 1. Select and trace the lessons

1. Read the project's approval and writing rules.
2. Run `node harness/scripts/loop-check.mjs` if it exists. Fix each error first. Read every lesson in state `recurring` together with each `recurred-after-prevention` signal, then the other signals.
3. Read Git for what nobody recorded, in the commits since the last retro or the range the user names: suppressions added, tests deleted, check configuration disabled, and a baseline file that grew or shrank. `--no-verify` leaves no trace in Git, so you cannot see it.
4. If the user names a target, select it. Otherwise, select the lessons, rules and related checks. Also look for mistake classes in recent commits, reverts, review comments, user corrections and comments that explain workarounds. Look where agents lose time or make mistakes: finding files, checks that exist but are not connected, a project without any commit or CI check, long always-loaded instructions, costly tool calls, rules that change nothing, and information that agents cannot reach. If the user names a doctor finding, confirm it against the current project. Use the related [doctor](doctor.md) checks as a read-only step if needed.
5. For each selected lesson, find the observed problem, evidence, cause and source. The source can be intent, the plan, the code, a tool, a check or a rule.
6. Confirm each claim with a result, code, a log, a review or a user correction. An agent's claim is only a lead. Mark an unconfirmed cause as "not confirmed".
7. Count a repeat only when separate events have the same cause. A user correction of a rule that already exists, but that nothing enforces, is a repeat. Several notes about one event count as one event. A serious problem needs evidence, but it does not need to repeat.
8. If the source is unclear intent, use `intent-modeling` if available. Otherwise, ask the intent owner.
9. If the same correction keeps failing, or two fixes keep replacing each other, check their shared assumption. Do this before you propose another rule.

**Done when** each selected lesson has a problem, evidence, cause status and source, or a named gap.

## 2. Combine

1. Group lessons by cause, not by similar wording.
2. Merge open lessons with the same `Class`. Keep the older ID and append the newer evidence. Delete the newer lesson in the same change.
3. List conflicts, outdated rules, and rules or checks that have no current effect.
4. Keep a lesson only if it will still hold in six months and changes what an agent does. Drop one-time details that change, such as commit IDs, versions and counts. If a skill should have started but did not, record that its description needs a change.
5. Ask the responsible owner to resolve each conflict.

**Done when** each selected lesson belongs to one cause or stands alone, and each conflict has a decision or is marked as open.

## 3. Choose prevention

Find the mistakes that agents keep repeating, and make each one impossible where a mechanism can. For each repeated or serious problem, apply the decision order in [`SKILL.md`](../SKILL.md#rules-for-every-action). Record the rungs that you considered in the lesson's `Prevention` field only.

When loop-check prints `recurred-after-prevention` for a `strong` lesson, set it to `recurring` and move its prevention one rung higher in the decision order. Do not add a second rule at the same rung.

Set a lesson's state only by the transitions in [loop](loop.md#loop-transitions). For `strong`, put the registry ID in `Prevention`.

For removing the cause or changing the structure, propose the product change and its acceptance condition. Change the product only if the user also requested that work. Keep the lesson open until the result is confirmed.

For a new check:

1. Use the smallest scope that prevents the problem.
2. Write an error message that says what is wrong, why it matters and how to fix it, with the file, type or function to use instead.
3. Connect the check in the working tree. Get a [red-green proof](proof.md) of the check and each connection that you can test before the review. Where you can, prove that it fails on the real past mistake. Mark any other connection "not checked".
4. Run the check on the current project files. Review every finding.
5. If the check rejects valid work, make it more precise. Then prove it again.
6. If it finds old problems, propose a baseline that fails only when a change adds more. An exception sits on the offending line with a reason beyond making the check pass, an expiry date and the person who approved it.

Use a text rule when no reliable check can make the decision. Put such a judgment rule where the reviewer reads it, because the reviewer holds a diff and less context than the implementer. If a one-time problem is not serious, keep its lesson or explain why it has no further use.

**Done when** each selected problem has one chosen rung and its evidence, or a reason to wait. Each proposed check is proved or marked "not checked". Each rule, check and policy has a registry entry in its proposal. Each proposal carries its ready diff, so one approval reply can take effect.

## 4. Find what to prune

Mark content for pruning only when its condition is met:

| Content                | Condition                                                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exact repeat           | Another file has the full text. Replace the repeat with a link where readers need it.                                                                                            |
| Text of a rule         | A connected and proved check fully covers it. Keep any part that needs judgment.                                                                                                 |
| Detail in a lesson     | Its prevention is proved. Keep the problem, cause, prevention and evidence link while they can help to find a repeat.                                                            |
| Whole lesson           | Another record keeps all its useful information.                                                                                                                                 |
| Unused rule or check   | Evidence shows that its protection is no longer needed. Show the protection, evidence and how to restore it. A check that never fails can still prevent serious harm.            |
| Entry past `Review by` | Check with evidence whether its `Reason` still holds. Never remove an entry on a count alone. If the reason is unknown, remove it only as a reversible trial with restore steps. |
| Overlap                | Two entries cover the same class. Keep the one that is proved and cheaper; propose the other for removal.                                                                        |

Loop-check prints `review-due`, `over-budget` and `exception-expired`. Find covered text, overlap and registry drift (a check in the configuration with no entry, or an entry with no check) by reading the registry and the check configuration, or take them from a doctor report. Mark each entry with one of these findings or `review-due` as keep, change or remove, with evidence.

Removing an entry needs the same approval as adding it. State each removed entry's ID, reason and restore steps in the diff review. Give the commit message one line per removed entry: `Removed R-0004 (<name>): <reason>`. Setup reads these lines ([setup](setup.md#2-agree-on-the-scope)). Git keeps the removed text. If the registry is over budget, each proposal that adds an entry names one removal candidate.

Keep a record when evidence, an approved decision, the law or another requirement still needs it. If version history does not keep the old content, get approval before any useful information is removed.

**Done when** each selected rule, check and lesson is marked to keep, change or prune, with evidence.

## 5. Take effect

1. Make the lesson changes that the approval table lets an agent make directly.
2. Make all other changes in the working tree, with their registry entries. Include each change that depends on them, such as a link, a tool or old rule text. Prove the whole set as far as you can before the review.
3. Follow [take effect](effect.md).
4. Run loop-check again. It must pass.
5. If a kept change causes a problem that needs a new change, return to section 3 of this file.

**Done when** each change is kept as approved, rejected or waiting. Each selected lesson has a result or a reason to wait, useful lessons remain, and each approved prune is complete. Kept changes meet the **Done when** of [take effect](effect.md#2-keep-and-confirm). If no change is useful, give the evidence.
