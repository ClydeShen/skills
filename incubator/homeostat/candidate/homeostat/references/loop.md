# Lessons and registry

Read this file before you change a lesson state, add or change a registry entry, or run loop-check. The [action contract](../SKILL.md#action-contract) and the [decision order](../SKILL.md#rules-for-every-action) say when to do it. This file says how.

Signals, the steps to record one and the lesson format are in [capture](../assets/capture.md). Setup copies that file to `harness/rules/capture.md`.

## Lesson states

| From        | To          | When                                                    | Who                                                 |
| ----------- | ----------- | ------------------------------------------------------- | --------------------------------------------------- |
| new         | `candidate` | First event.                                            | Anyone.                                             |
| `candidate` | `recurring` | Events reach `Recurrence threshold`, or `Serious: yes`. | Setup, retro or daily work. Doctor only reports it. |
| `recurring` | `strong`    | Prevention is proved, approved and has a registry ID.   | Retro, after the rules owner approves.              |
| `strong`    | `recurring` | A `recurred-after-prevention` event.                    | Retro.                                              |
| any open    | `accepted`  | The owner accepts the problem.                          | Retro, after the rules owner approves.              |

**Done when** each lesson you touched has a state that follows this table.

## Registry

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

## Run loop-check

Run `node harness/scripts/loop-check.mjs`. Add `--root <dir>` for another project folder and `--today YYYY-MM-DD` for another date. The script only reads. A missing `lessons.md` or `registry.md` counts as empty.

| Line                                                    | Meaning                         | Do                                                                                                                                      |
| ------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `error\t<ID or file>\t<message>`                        | A file breaks the formats here. | Correct the file by ID. Doctor reports it instead. Exit code is 1.                                                                      |
| `signal\t<signal id>\t<ID>\t<message>`                  | A signal with an ID.            | Record or report it as in [capture](../assets/capture.md). For `threshold-reached`, set `State` to `recurring`, or report it in doctor. |
| `ok\t<n> lessons, <m> entries, <e> errors, <s> signals` | Last line, the counts.          | Use the counts as the start and end report.                                                                                             |

Errors cover: a duplicate or malformed ID, a missing field, an invalid `State`, `Level` or policy value, a malformed date (an exception expiry too), `strong` without a registry ID in `Prevention`, a missing `Prevention` or `Origin` ID, two open lessons with one class, and `text` or `review` without `Interim for`.

The script prints five signals: `threshold-reached`, `never-fired`, `review-due`, `over-budget`, `exception-expired`. Exit code is 0 when there are no errors. Record the other signals from capture by hand.

**Done when** the output has no `error` lines and each `signal` line is recorded, reported or marked for retro.
