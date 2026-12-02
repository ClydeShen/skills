# Harness

The harness is this project's own instructions, rules, checks, hooks and records for agent work.

<!-- Template: match the locations and owners to the project. Fill in each placeholder. Remove anything that does not apply, and remove this comment. -->

## Parts in use

This list is the source for what this project relies on. Update it in the same approved change that adds, changes or removes a part.

| Part                     | Location or command           | Evidence or review       |
| ------------------------ | ----------------------------- | ------------------------ |
| Entry point              | `AGENTS.md`                   | `<evidence or reviewer>` |
| Rules, including writing | `harness/rules/`              | `<evidence or reviewer>` |
| Lessons                  | `harness/lessons.md`          | `<reviewer>`             |
| One check command        | `<command>`                   | `<evidence>`             |
| Final gate               | `<hook, CI check or command>` | `<evidence>`             |
| Project check scripts    | `harness/scripts/`            | `<evidence>`             |
| Project intent           | `harness/INTENT.json`         | `<intent owner>`         |
| Shared terms             | `GLOSSARY.md`                 | `<intent owner>`         |

Keep only the parts that this project uses. Create a location when it has its first content. Keep the full text of each rule in one file, and link to it from other files.

## Get approval

- **Harness owner:** `<role or person>`
- **Intent owner:** `<role or person>`

| Change                                                                 | Authority                                                                                                      |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Record a lesson or organize agent output without losing useful content | Agent                                                                                                          |
| Add a rule or check                                                    | Agent makes it in the working tree and proves a new check there. Harness owner approves it in the diff review. |
| Change or remove a rule                                                | Harness owner. Agent may remove an exact repeat, or text that a connected and proved check fully covers.       |
| Change or remove a check, its configuration, exceptions or baseline    | Harness owner                                                                                                  |
| Change the meaning of GLOSSARY or INTENT                               | Intent owner                                                                                                   |
| Change agent permissions or hooks                                      | Harness owner, after seeing the exact change and its effect. Make the change only after that.                  |

A change **takes effect** when the named authority keeps it after reviewing its diff. Until then, a change in the working tree is a proposal that Git can undo. A change to agent permissions or hooks, or an action outside the files such as an install or a Git setting, affects work at once.

1. For each change that needs approval, show the exact change, its evidence and what was not checked. Wait for the named authority before it takes effect.
2. If a change relaxes or removes a check, also show what the check protects.
3. When a valid check fails, correct the work. Change the check only through this table.
4. Make each change to a test or check visible in review.

Enforced by a tool: `<rules and tools>`. Enforced only by people and agents: `<rules>`.

## Prove a check

1. Record `git status`. Add one error that the check must find. Confirm that the check goes **red** because of that error.
2. Replace the error with similar correct work. Confirm that the check goes **green**.
3. Repeat the test through each connection, such as the one check command or a hook.
4. Record the evidence. Remove the deliberate error, and confirm that `git status` matches the record.

A check is **proved** when you see both results. If you did not run a check, report "not checked".

## Use a lesson

1. When a problem shows a gap in the harness, search `harness/lessons.md` for the same cause.
2. If the cause is there, add the new evidence. Otherwise, add a lesson.
3. If the problem is serious, tell the harness owner at once.
4. If the problem is serious or repeats, propose the first option that works and is worth its cost:
   1. Remove its cause.
   2. Change the structure.
   3. Add a check.
   4. Add one short rule for judgment.
   5. Accept it, or leave the decision to its owner.
5. Before you ask for approval of a new check, connect it in the working tree. Prove the check and each connection that you can test before the review. List any other connection as "not checked".
6. Show the exact change and evidence. Include any rule text that the check will replace.
7. After approval, keep the change. Run each test that was possible only after it took effect. Remove replaced rule text only after the check and connection are proved and its removal is approved. Put its reason and fix in the check's error message.
8. Link the lesson to its prevention.

A lesson is **closed** when its prevention is confirmed or proved, or its owner accepts the problem.

## Maintain the harness

Review the affected parts when an epic ends, after a serious problem or when the content is hard to use.

1. Combine lessons that have the same cause.
2. Find conflicts, and repeated, outdated or unused content.
3. Keep useful lessons. Make and prove each other change in the working tree. Get its approval in the diff review.
4. Update **Parts in use** in the same approved change. Then confirm each kept change.
5. Run the one check command.

Maintenance is **complete** when each reviewed item is kept, changed, pruned or waiting for an owner, and the check result is reported.
