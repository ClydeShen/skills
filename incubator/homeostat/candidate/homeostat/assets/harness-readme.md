# harness/

The rules, checks, hooks, lessons and records that guide agent work in this project.

<!-- Template: match the locations and owners to the project. Fill in each placeholder. Remove anything that does not apply, and remove this comment. -->

## Parts in use

This list is the source for what this project relies on. Update it in the same approved change that adds, changes or removes a part. Keep only the parts that this project uses.

| Part                     | Location or command                   | Evidence or review       |
| ------------------------ | ------------------------------------- | ------------------------ |
| Entry point              | `AGENTS.md`                           | `<evidence or reviewer>` |
| Rules, including writing | `harness/rules/`                      | `<evidence or reviewer>` |
| Daily capture rule       | `harness/rules/capture.md`            | `<evidence or reviewer>` |
| Lessons                  | `harness/lessons.md`                  | `<reviewer>`             |
| Registry                 | `harness/registry.md`                 | `<rules owner>`          |
| Lesson and registry scan | `node harness/scripts/loop-check.mjs` | `<evidence>`             |
| Check command            | `<command>`                           | `<evidence>`             |
| Final gate               | `<hook, CI check or command>`         | `<evidence>`             |
| Project check scripts    | `harness/scripts/`                    | `<evidence>`             |
| Project intent           | `harness/INTENT.json`                 | `<intent owner>`         |
| Shared terms             | `GLOSSARY.md`                         | `<intent owner>`         |

## Approval

- **Rules owner:** `<role or person>`
- **Intent owner:** `<role or person>`

| Change                                                                                                       | Authority                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Record a lesson, add evidence to it, write a `Tried` item, or set a lesson to `recurring` by the lesson loop | Agent                                                                                                                                                                                       |
| Organize agent output without losing useful content                                                          | Agent                                                                                                                                                                                       |
| Add a rule, check or registry entry                                                                          | Agent makes it in the working tree and proves a new check there. Rules owner approves it in the diff review.                                                                                |
| Change or remove a rule                                                                                      | Rules owner. Agent may remove an exact repeat or rule prose that a connected and proved check in effect fully covers; removing its `harness/registry.md` entry needs the rules owner below. |
| Change or remove a registry entry                                                                            | Rules owner, in the diff review. Only the **Maintain rules and checks** steps make this change.                                                                                             |
| Change or remove a check, its configuration, exceptions or baseline                                          | Rules owner                                                                                                                                                                                 |
| Merge lessons, set a lesson to `strong`, or remove a lesson                                                  | Rules owner approves in the diff review. Only the **Maintain rules and checks** steps make this change.                                                                                     |
| Set a lesson to `accepted`                                                                                   | Rules owner accepts in a reply. Only the **Maintain rules and checks** steps make this change.                                                                                              |
| Change the meaning of the glossary or INTENT                                                                 | Intent owner                                                                                                                                                                                |
| Change agent permissions or hooks                                                                            | Rules owner, after seeing the exact change and its effect. Make the change only after that.                                                                                                 |

Approval is an explicit reply that names the change.

A change **takes effect** when the named authority keeps it after reviewing its diff. Until then, a change in the working tree is a proposal that Git can undo. A change whose authority is Agent takes effect when the agent makes it. A change to agent permissions or hooks, or an action outside the files such as an install or a Git setting, affects work at once.

1. For each change that needs approval, show the exact change, its evidence and what was not checked. Wait for the named authority before it takes effect.
2. If a change relaxes or removes a check, also show what the check protects.
3. When a valid check fails, correct the work. Change the check only through this table.
4. Make each change to a test or check visible in review.

Enforced by a tool: `<rules and tools>`. Enforced only by people and agents: `<rules>`.

## Prove a check

1. Note `git status`. Add one error that the check must find. Confirm that the check goes **red** because of that error.
2. Replace the error with similar correct work. Confirm that the check goes **green**.
3. Repeat the test through each connection, such as the check command or a hook.
4. Note the evidence. Remove the deliberate error, and confirm that `git status` matches the note.

A check is **proved** when you see both results. If you did not run a check, report `not checked: <blocker>`.

## Decision order

Choose how to prevent a problem, or how to turn text or comments into checks, in this order.

1. **Mechanism first.** Take the strongest rung that works and is worth its cost. Rungs, strongest first:
   1. Remove the cause.
   2. Change structure: types, module boundaries, APIs.
   3. Turn on an existing check rule.
   4. Add a new check.
   5. Write a text rule. Name in the registry the check that would replace it (`Interim for`).
   6. Accept: no prevention. The lesson becomes `accepted` by the [lesson loop](#lesson-loop), not by a proposal.

   Registry `Level` maps to rungs: `structure` and `type` are rung 1 or 2; `lint`, `test`, `hook`, `ci` and `script` are rung 3 or 4; `text` and `review` are rung 5.

2. **Existing rule first.** Before a new check, search the installed tools' rule lists, then maintained plugins, then configurable rules (such as ESLint `no-restricted-syntax`). Write a custom check only when none fits. Note what you searched.
3. **Whole class first.** Before you change one instance, list every instance of the same kind (every comment, every repeated correction, every text rule). Group them by cause and choose one rung per group. Handle what remains with a baseline or by hand.

## Lesson loop

A lesson is an entry with an ID in `harness/lessons.md`. `harness/rules/capture.md` has the signals, the recording steps and the lesson format.

| Transition                               | When                                                                                                                                                                                                                                                                                                                                            | Who                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| new to `candidate`                       | A person points out a problem (capture).                                                                                                                                                                                                                                                                                                        | Any agent                                             |
| `candidate` to `recurring`               | Events reach `Recurrence threshold`, or the lesson has `Serious: yes`. Capture sets it in the same step.                                                                                                                                                                                                                                        | Any agent                                             |
| `recurring`, change proposed             | The rung is strictly stronger (smaller rung number) than every rung in `Tried` with result `rejected` or `recurred`, unless the rules owner names the rung. Show the rung in the diff review.                                                                                                                                                   | The maintenance steps                                 |
| `recurring`, change proved               | The red-green proof passes. If the proof fails, add a `failed proof` item to `Tried`. The lesson stays `recurring`.                                                                                                                                                                                                                             | The maintenance steps                                 |
| `recurring` to `strong`                  | The rules owner approves the change in the diff review. Its registry entry gets `Effective`. `Prevention` names its ID.                                                                                                                                                                                                                         | The maintenance steps, after the rules owner approves |
| `recurring`, change rejected             | The rules owner rejects the change. Add a `rejected` item to `Tried`.                                                                                                                                                                                                                                                                           | The maintenance steps                                 |
| `strong` to `recurring`                  | loop-check prints `recurred-after-prevention`. Add a `recurred` item to `Tried`. If the prevention was rung 1, the cause was not the one removed: trace the cause again before any proposal or accept, and the rung rule ignores that rung 1 item.                                                                                              | The maintenance steps                                 |
| `candidate` or `recurring` to `accepted` | No proposal for the lesson waits in the working tree. If the rules owner asks to accept while one waits, ask them to reject it first. The rules owner accepts the lesson. When no stronger rung is left, ask the rules owner in the report to accept the lesson or to keep it `recurring` with a reason. Change `State` only after they accept. | The maintenance steps, after the rules owner approves |
| `strong` to `accepted`                   | The maintenance steps remove the registry entry that `Prevention` names, and the rules owner approves the removal. Set `Prevention` to `none`. To keep the lesson `strong`, name a new prevention in the same change instead.                                                                                                                   | The maintenance steps, after the rules owner approves |

"Change proposed", "change proved" and "change rejected" are stages of the change in the working tree, not values of `State`: the lesson's `State` stays `recurring` until the change takes effect. A `strong` lesson with a later event keeps its `State` until the maintenance steps run.

- **Fields.** `Prevention` holds only registry IDs or `none`. `Tried` is optional: `; `-separated items `YYYY-MM-DD rung <n> <short name>: <result>`, where the result is `rejected`, `failed proof` or `recurred`. The maintenance steps write a `Tried` item when the rules owner rejects a proposal, when a proof fails and when they handle `recurred-after-prevention`. The proposal in the diff review states the rungs you considered and why stronger rungs failed.
- **Notices.** Only the task that records the event says it, in one line at the end of its report. Exactly two events notify: an event that sets the lesson to `recurring`, and an event dated after the prevention's `Effective`. Other moves to `recurring` do not notify, such as a loop-check `threshold-reached` signal. The maintenance steps send no notice: their report goes to the rules owner already. For a lesson with `Serious: yes`, tell the rules owner at once instead of the line at the end. At the end of an epic, list the open `recurring` IDs in one line.
- **Dates.** "After" means a later calendar date than `Effective`. An event on the same day is history: a same-day recurrence waits for the next event. Change `Effective` only when the prevention's behavior changes, not for wording edits.
- **Closed.** A lesson is closed when its `State` is `strong` with a proved prevention, or `accepted`.

## Maintain rules and checks

Review when an epic ends, after a serious problem, when a `recurring` lesson has no proposal in the working tree, or when the content is hard to use.

1. Run `node harness/scripts/loop-check.mjs`. Correct each error. List each signal.
2. For each `recurring` lesson, choose a prevention by the [decision order](#decision-order). Move the lesson through the [lesson loop](#lesson-loop).
3. Merge lessons that have the same `Class`.
4. Create and prove each other change in the working tree. Get its approval in the diff review.
5. For each removed registry entry that had taken effect (`Effective` is a date), write one tombstone line under `## Removed` in `harness/registry.md` ([format](registry.md)); discard a rejected `Effective: pending` proposal without a tombstone. If a `strong` lesson names the entry, move it in the same change by the [lesson loop](#lesson-loop).
6. Update **Parts in use** in the same change. Run `node harness/scripts/loop-check.mjs` and the check command.

Maintenance is **complete** when each reviewed item is changed, pruned, rejected or waiting for an owner, and the results of loop-check and the check command are reported.
