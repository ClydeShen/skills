# Capture signals and lessons

<!-- Template: keep as written. Change a path or command only when the project differs. Remove this comment. -->

Use this rule in daily work. Record a signal when you notice its condition. Describe the event and its cause, not a person's fault.

## Signals

Each row says what to put in `Evidence`. Run `node harness/scripts/loop-check.mjs` to print the rows marked yes.

| ID                          | Notice when                                                                                                     | Record                                       | loop-check |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------- |
| `user-correction`           | A person corrects agent work or repeats an instruction.                                                         | Date and the review, message or commit.      | no         |
| `check-repeat-fail`         | The same check fails again for the same cause in one task.                                                      | Date and the check output path.              | no         |
| `check-bypassed`            | A check is skipped, disabled or bypassed (such as `--no-verify`), a test is deleted, or a suppression is added. | Date and the commit or file.                 | no         |
| `missed-by-checks`          | A person finds a problem that every check missed.                                                               | Date and the ticket, review or commit.       | no         |
| `baseline-grew`             | A baseline gains entries.                                                                                       | Date and the commit.                         | no         |
| `baseline-shrank`           | Violations fall below the baseline, so it can be pruned.                                                        | Date and the check output path.              | no         |
| `never-fired`               | A rule passed its `Review by` date with `Last fired: never`.                                                    | Registry ID and the loop-check line.         | yes        |
| `covered-text`              | A text rule is fully covered by a proved check.                                                                 | Both registry IDs and the proof.             | no         |
| `overlap`                   | Two entries cover the same class.                                                                               | Both registry IDs.                           | no         |
| `registry-drift`            | A check in configuration has no registry entry, or an entry has no matching check.                              | The configuration file or the registry ID.   | no         |
| `exception-expired`         | An exception passed its expiry date.                                                                            | Registry ID and the exception.               | yes        |
| `recurred-after-prevention` | A `strong` lesson's class happens again.                                                                        | Date and pointer of the new event.           | no         |
| `not-useful`                | A person marks a check result or rule as not useful, or agents misread a rule.                                  | Date, registry ID and the message or review. | no         |
| `threshold-reached`         | A `candidate` lesson reaches the recurrence threshold.                                                          | Printed by loop-check. No new evidence.      | yes        |
| `review-due`                | An entry passed its `Review by` date.                                                                           | Printed by loop-check. No new evidence.      | yes        |
| `over-budget`               | The registry has more entries than its budget.                                                                  | Printed by loop-check. No new evidence.      | yes        |

## Record a signal

Any agent may add a lesson, add evidence, set `recurring` at the threshold and update a registry entry's `Last fired`. Only the maintenance steps in `harness/README.md` merge lessons, set `strong` or `accepted`, remove lessons, or change or remove other registry fields and entries.

1. Choose the class name: lowercase kebab-case, the problem in two to four words, such as `comment-explains-name`. Describe the problem, not the signal or a person.
2. Search `harness/lessons.md` for `- Class: <name>`. Also search for a similar name.
3. If an open lesson has the class, add `; YYYY-MM-DD <pointer>` to its `Evidence`. Count one event once, even with several notes.
4. If no open lesson has the class, add a lesson at the end of the file. Use the next free ID: the highest `L-` number in the file, plus one. Set `State: candidate`, or `recurring` when `Serious: yes`.
5. If only a `strong` or `accepted` lesson has the class, do not add evidence to it. For `recurred-after-prevention`, tell the rules owner. The maintenance steps in `harness/README.md` handle it. For other signals, tell the user.
6. Edit by ID. Never rewrite the whole file.

**Done when** the event appears once in `Evidence` of one lesson, and `node harness/scripts/loop-check.mjs` passes.

## Lesson format

```markdown
## L-0003: Agents explain unclear names in comments

- Class: comment-explains-name
- State: recurring
- Signal: user-correction
- Evidence: 2026-12-01 src/a.ts review; 2026-12-04 commit 1a2b3c
- Cause: not confirmed
- Prevention: none
```

- ID: `L-` and four digits. Never reuse an ID.
- `Class`: a lowercase kebab-case name. Two open lessons never share a class.
- `State`: `candidate`, `recurring`, `strong` or `accepted`. The recurrence threshold is in `harness/registry.md`.
- `Signal`: the ID of the first signal from the table.
- `Evidence`: `YYYY-MM-DD <pointer>` items separated by `; `. Count each event once.
- `Cause`: the confirmed cause, or `not confirmed`.
- `Prevention`: a registry ID such as `R-0004`, `none`, or the reason nothing was added.
- Optional `- Serious: yes` makes one event enough for `recurring`.

**Done when** each lesson you touched has all six fields.
