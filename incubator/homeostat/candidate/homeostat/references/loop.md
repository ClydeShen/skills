# Lessons and registry

Read this file before you change a registry entry or run loop-check. The lesson states, notices and dates are in the [lesson loop](../assets/harness-readme.md#lesson-loop). The signals, the recording steps and the lesson format are in [capture](../assets/capture.md). Setup copies both files into the project.

## Run loop-check

Run `node harness/scripts/loop-check.mjs`. Add `--root <dir>` for another project folder and `--today YYYY-MM-DD` for another date. The script only reads. A missing `lessons.md` or `registry.md` counts as empty.

| Line                                                    | Meaning                         | Do                                                                                     |
| ------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------- |
| `error\t<ID or file>\t<message>`                        | A file breaks the formats here. | Correct the file by ID. Doctor reports it instead. Exit code is 1.                     |
| `signal\t<signal id>\t<ID>\t<message>`                  | A signal with an ID.            | Follow the signal table in [capture](../assets/capture.md#signals). Doctor reports it. |
| `ok\t<n> lessons, <m> entries, <e> errors, <s> signals` | Last line, the counts.          | Use the counts as the start and end report.                                            |

The error message names the broken rule. Exit code is 0 when there are no errors.

**Done when** the output has no `error` lines and each `signal` line is handled as [capture](../assets/capture.md#signals) says.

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
- Effective: 2026-12-06
- Review by: 2027-06-05
- Exceptions: none

## Removed

- R-0005 No semicolons: removed 2026-12-07; the formatter now decides; return when the formatter is dropped
```

- Add one entry for each rule, check and policy you create. Use the next free `R-` ID. Never reuse an ID.
- Write the rule text in `harness/rules/` or in the tool configuration. Link to it.
- `Level`: `structure`, `type`, `lint`, `test`, `hook`, `ci`, `script`, `text` or `review`. The [decision order](../assets/harness-readme.md#decision-order) maps each level to a rung.
- `Interim for`: required when `Level` is `text` or `review`. Name the check that would replace the entry, or write `none known`.
- `Effective`: `pending` until the change takes effect, then `YYYY-MM-DD`, the day the rules owner approved it. [Take effect](effect.md#2-apply-and-confirm) sets it.
- `Origin`: lesson IDs, or `owner decision YYYY-MM-DD`.
- `Exceptions`: `none`, or `; `-separated items `<path or scope>, <reason>, expires YYYY-MM-DD, approved by <person>`.
- Policies, each one line `- Name: value`: `Recurrence threshold` (integer, default 2), `Registry budget` (integer or `none`), `Comment policy` (`keep` or `none-in-code`), `Lint severity policy` (`any` or `off-or-error`).
- `## Removed`: one tombstone line per removed entry, `- R-0004 <name>: removed YYYY-MM-DD; <reason>; return when <condition>`. Delete the line when the part returns.

**Done when** each rule, check and policy you created has one entry with every field, and `loop-check` passes.
