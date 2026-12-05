# harness/

The rules, checks, hooks, lessons and records that guide agent work in this project.

<!-- Template: match the locations and owners to the project. Fill in each placeholder. Remove anything that does not apply, and remove this comment. -->

## Parts in use

This list is the source for what this project relies on. Update it in the same approved change that adds, changes or removes a part.

| Part                     | Location or command                   | Evidence or review       |
| ------------------------ | ------------------------------------- | ------------------------ |
| Entry point              | `AGENTS.md`                           | `<evidence or reviewer>` |
| Rules, including writing | `harness/rules/`                      | `<evidence or reviewer>` |
| Daily capture rule       | `harness/rules/capture.md`            | `<evidence or reviewer>` |
| Lessons                  | `harness/lessons.md`                  | `<reviewer>`             |
| Registry                 | `harness/registry.md`                 | `<rules owner>`          |
| Lesson and registry scan | `node harness/scripts/loop-check.mjs` | `<evidence>`             |
| One check command        | `<command>`                           | `<evidence>`             |
| Final gate               | `<hook, CI check or command>`         | `<evidence>`             |
| Project check scripts    | `harness/scripts/`                    | `<evidence>`             |
| Project intent           | `harness/INTENT.json`                 | `<intent owner>`         |
| Shared terms             | `GLOSSARY.md`                         | `<intent owner>`         |

Keep only the parts that this project uses. Create a location when it has its first content. Keep the full text of each rule in one file, and link to it from other files.

## Get approval

- **Rules owner:** `<role or person>`
- **Intent owner:** `<role or person>`

| Change                                                                                                                                   | Authority                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Record a lesson, add evidence to it, set a `candidate` lesson to `recurring` at the threshold, or update a registry entry's `Last fired` | Agent                                                                                                        |
| Organize agent output without losing useful content                                                                                      | Agent                                                                                                        |
| Add a rule, check or registry entry                                                                                                      | Agent makes it in the working tree and proves a new check there. Rules owner approves it in the diff review. |
| Change or remove a rule                                                                                                                  | Rules owner. Agent may remove an exact repeat, or text that a connected and proved check fully covers.       |
| Change or remove a registry entry                                                                                                        | Rules owner, in the diff review. Only the steps in **Maintain rules and checks** make this change.           |
| Change or remove a check, its configuration, exceptions or baseline                                                                      | Rules owner                                                                                                  |
| Merge lessons, set a lesson to `strong` or `accepted`, or remove a lesson                                                                | Rules owner approves in the diff review. Only the steps in **Maintain rules and checks** make this change.   |
| Change the meaning of the glossary or INTENT                                                                                             | Intent owner                                                                                                 |
| Change agent permissions or hooks                                                                                                        | Rules owner, after seeing the exact change and its effect. Make the change only after that.                  |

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

A lesson is an entry with an ID in `harness/lessons.md`. Record it as `harness/rules/capture.md` says.

1. When a problem or signal shows a gap in the rules or checks, run `node harness/scripts/loop-check.mjs`. Then record it by `harness/rules/capture.md`.
2. If the problem is serious, tell the rules owner at once.
3. For a `recurring` lesson, propose a prevention by the decision order in **Maintain rules and checks**. Show the exact change and its evidence. Include any rule text that the check will replace.
4. After approval, keep the change and add a registry entry for it. Set the lesson `Prevention` to that registry ID.

A lesson is **closed** when its `State` is `strong` with a proved prevention, or `accepted` by the rules owner.

## Maintain rules and checks

Review when an epic ends, after a serious problem, when a `recurring` lesson has no proposal, or when the content is hard to use.

1. Run `node harness/scripts/loop-check.mjs`. Correct each error. List each signal.
2. When you choose how to prevent a problem or how to turn text or comments into checks, apply this decision order:
   1. **Mechanism first.** Take the first rung that works and is worth its cost: remove the cause; change structure (types, module boundaries, APIs); turn on an existing check rule; add a new check; write a text rule; accept. For a text rule, record in the registry which check would replace it (`Interim for`).
   2. **Existing rule first.** Before a new check, search the installed tools' rule lists, then maintained plugins, then configurable rules (such as ESLint `no-restricted-syntax`). Write a custom check only when none fits. Record what you searched.
   3. **Whole class first.** Before you change one instance, list every instance of the same kind (every comment, every repeated correction, every text rule). Group them by cause and choose one measure per group. Handle what remains with a baseline or by hand.

   Record the rungs you considered and why you rejected the cheaper ones, in the lesson's `Prevention` or in the decision trail.

3. Merge lessons that have the same `Class`. Make and prove each other change in the working tree. Get its approval in the diff review. Update **Parts in use** in the same change, then run `node harness/scripts/loop-check.mjs` and the one check command.

Maintenance is **complete** when each reviewed item is kept, changed, pruned or waiting for an owner, and the results of loop-check and the check command are reported.
