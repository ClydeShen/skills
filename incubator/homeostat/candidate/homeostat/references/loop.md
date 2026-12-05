# Lessons and registry

Read this file before any action that records a signal, changes a lesson or changes the registry. The [decision order and action contract](../SKILL.md) say when to do it. This file says how.

## 1. Signals

Record a signal when you notice its condition. Each row says what to put in `Evidence`.

| ID                          | Notice when                                                                                                     | Record                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `user-correction`           | A person corrects agent work or repeats an instruction.                                                         | Date and the review, message or commit.      |
| `check-repeat-fail`         | The same check fails again for the same cause in one task.                                                      | Date and the check output path.              |
| `check-bypassed`            | A check is skipped, disabled or bypassed (such as `--no-verify`), a test is deleted, or a suppression is added. | Date and the commit or file.                 |
| `missed-by-checks`          | A person finds a problem that every check missed.                                                               | Date and the ticket, review or commit.       |
| `baseline-grew`             | A baseline gains entries.                                                                                       | Date and the commit.                         |
| `baseline-shrank`           | Violations fall below the baseline, so it can be pruned.                                                        | Date and the check output path.              |
| `never-fired`               | A rule passed its `Review by` date with `Last fired: never`.                                                    | Registry ID and the loop-check line.         |
| `covered-text`              | A text rule is fully covered by a proved check.                                                                 | Both registry IDs and the proof.             |
| `overlap`                   | Two entries cover the same class.                                                                               | Both registry IDs.                           |
| `registry-drift`            | A check in configuration has no registry entry, or an entry has no matching check.                              | The configuration file or the registry ID.   |
| `exception-expired`         | An exception passed its expiry date.                                                                            | Registry ID and the exception.               |
| `recurred-after-prevention` | A `strong` lesson's class happens again.                                                                        | Date and pointer of the new event.           |
| `not-useful`                | A person marks a check result or rule as not useful, or agents misread a rule.                                  | Date, registry ID and the message or review. |
| `threshold-reached`         | A `candidate` lesson reaches the recurrence threshold.                                                          | Printed by `loop-check`. No new evidence.    |
| `review-due`                | An entry passed its `Review by` date.                                                                           | Printed by `loop-check`. No new evidence.    |
| `over-budget`               | The registry has more entries than its budget.                                                                  | Printed by `loop-check`. No new evidence.    |

## 2. Record a signal

Who may write: setup, retro and daily work add lessons, add evidence, set `recurring` at the threshold and update `Last fired`. Doctor only reports. Only retro makes other changes.

1. Choose the class name: lowercase kebab-case, the problem in two to four words, such as `comment-explains-name`. Describe the problem, not the signal or a person.
2. Search `harness/lessons.md` for `- Class: <name>`. Also search for a similar name.
3. If an open lesson has the class, add `; YYYY-MM-DD <pointer>` to its `Evidence`. Count one event once, even with several notes.
4. If no open lesson has the class, add a lesson at the end of the file. Use the next free ID: the highest `L-` number in the file, plus one. Set `State: candidate`, or `recurring` when `Serious: yes`.
5. If only a `strong` or `accepted` lesson has the class, do not add evidence to it. For `recurred-after-prevention`, go to [retro](retro.md). Otherwise tell the user.
6. Edit by ID. Never rewrite the whole file.

**Done when** the event appears once in `Evidence` of one lesson, and `loop-check` passes.

## 3. Lessons

Format:

```markdown
## L-0003: Agents explain unclear names in comments

- Class: comment-explains-name
- State: recurring
- Signal: user-correction
- Evidence: 2026-12-01 src/a.ts review; 2026-12-04 commit 1a2b3c
- Cause: not confirmed
- Prevention: none
```

- ID: `L-` and four digits. Never reuse an ID. Two open lessons never share a class.
- `Cause`: the confirmed cause, or `not confirmed`.
- `Prevention`: registry IDs such as `R-0004`, `none`, or the reason nothing was added.
- Optional `- Serious: yes` makes one event enough for `recurring`.

States and transitions:

| From        | To          | When                                                    | Who                                    |
| ----------- | ----------- | ------------------------------------------------------- | -------------------------------------- |
| new         | `candidate` | First event.                                            | Anyone.                                |
| `candidate` | `recurring` | Events reach `Recurrence threshold`, or `Serious: yes`. | Any action but doctor, and daily work. |
| `recurring` | `strong`    | Prevention is proved, approved and has a registry ID.   | Retro, after the rules owner approves. |
| `strong`    | `recurring` | A `recurred-after-prevention` event.                    | Retro.                                 |
| any open    | `accepted`  | The owner accepts the problem.                          | Retro, after the owner approves.       |

**Done when** each lesson you touched has all six fields and a state that follows this table.

## 4. Registry

Format:

```markdown
# Registry

## Policies

- Recurrence threshold: 2
- Registry budget: none
- Comment policy: keep
- Lint severity policy: any

## R-0004: No comments in source code

- Enforced by: eslint `no-inline-comments` in eslint.config.js
- Level: lint
- Reason: Comments drift from code; the owner chose the no-comment policy.
- Origin: L-0003
- Removal effect: Agents add explanatory comments again.
- Proof: 2026-12-05 red-green, output in the review
- Last fired: never
- Review by: 2027-06-05
- Exceptions: none
```

- Add one entry for each rule, check and policy you make. Use the next free `R-` ID. Never reuse an ID.
- Keep the rule text in `harness/rules/` or in the tool configuration. Link to it.
- `Level`: `structure`, `type`, `lint`, `test`, `hook`, `ci`, `script`, `text` or `review`.
- `Interim for`: required when `Level` is `text` or `review`. Name the check that would replace the entry, or write `none known`.
- `Origin`: lesson IDs, or `owner decision YYYY-MM-DD`.
- `Last fired`: `never` or `YYYY-MM-DD <pointer>`. Update it when the check or rule caught a real violation. The pointer is the commit, check output path or review link. Do not update it for a red-green proof. Any agent may update it; doctor only reports it.
- `Exceptions`: `none`, or `; `-separated items `<path or scope>, <reason>, expires YYYY-MM-DD, approved by <person>`.
- Policies, each one line `- Name: value`: `Recurrence threshold` (integer, default 2), `Registry budget` (integer or `none`), `Comment policy` (`keep` or `none-in-code`), `Lint severity policy` (`any` or `off-or-error`).

**Done when** each rule, check and policy you made has one entry with every field, and `loop-check` passes.

## 5. Retro: consolidate and prune

Only retro does these steps. Make each change by ID.

1. Merge by `Class`. Keep the older ID. Append the newer lesson's evidence. Delete the newer lesson in the same change. Write `merged into L-xxxx` in the decision trail.
2. For `recurred-after-prevention`, set the lesson to `recurring`. Choose prevention one rung higher in the decision order. Do not add a second rule at the same rung.
3. For `never-fired`, read the entry's `Reason`. Do not remove the entry on the count alone. If the reason is unknown, remove it only as a reversible trial and write the restore steps.
4. For `covered-text`, `overlap` and `review-due`, mark each entry keep, change or remove, with evidence.
5. Removing an entry needs the same approval as adding it. Record each removed entry's ID, reason and restore steps in the decision trail.
6. If the registry is over budget, name one removal candidate in each proposal that adds an entry.
7. Give each proposal with its ready diff, so that one approval reply can take effect.

**Done when** no two open lessons share a class, each removed entry is in the decision trail, and `loop-check` passes.

## 6. Run loop-check

Run `node harness/scripts/loop-check.mjs`. Add `--root <dir>` for another project folder and `--today YYYY-MM-DD` for another date. The script only reads. A missing `lessons.md` or `registry.md` counts as empty.

| Line                                                    | Meaning                         | Do                                                                                                                |
| ------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `error\t<ID or file>\t<message>`                        | A file breaks the formats here. | Correct the file by ID. Doctor reports it instead. Exit code is 1.                                                |
| `signal\t<signal id>\t<ID>\t<message>`                  | A signal with an ID.            | Record or report it as in section 2. For `threshold-reached`, set `State` to `recurring`, or report it in doctor. |
| `ok\t<n> lessons, <m> entries, <e> errors, <s> signals` | Last line, the counts.          | Use the counts as the start and end report.                                                                       |

Errors cover: a duplicate or malformed ID, a missing field, an invalid `State`, `Level` or policy value, a malformed date, `strong` without a registry ID in `Prevention`, a missing `Prevention` or `Origin` ID, two open lessons with one class, `text` or `review` without `Interim for`, and an expired exception.

The script prints four signals: `threshold-reached`, `never-fired`, `review-due`, `over-budget`. Exit code is 0 when there are no errors. Record the other signals from section 1 by hand.

**Done when** the output has no `error` lines and each `signal` line is recorded, reported or marked for retro.
