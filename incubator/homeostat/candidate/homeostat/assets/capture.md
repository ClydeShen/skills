# Capture signals and lessons

<!-- Template: keep as written. Change a path or command only when the project differs. Remove this comment. -->

Use this rule in daily work. Record a signal only when a person points out a problem, because that data is gone after the session. Describe the event and its cause, not a person's fault. Git and the registry already hold everything else; the maintenance steps in `harness/README.md` read them. Any agent may add a lesson, add evidence and set `recurring` at the threshold. Only the maintenance steps in `harness/README.md` merge lessons, set `strong` or `accepted`, remove lessons, or change or remove other registry fields and entries. Edit by ID; never rewrite the whole file.

## Signals

| ID                          | Notice when                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `user-correction`           | A person corrects agent work or repeats an instruction.                                                |
| `missed-by-checks`          | A person finds a problem that every check missed.                                                      |
| `not-useful`                | A person says a check result or rule is not useful, or shows that agents misread a rule.               |
| `recurred-after-prevention` | When you record one of the signals above, its class matches a `strong` lesson (step 1 below finds it). |

`Evidence` is the date the event happened, not the date you record it, plus a link (commit, PR, review or ticket) when one exists. Otherwise it is a short quote of the person's words, at most 15 words. A chat message has no link. `node harness/scripts/loop-check.mjs` prints five more signals: `threshold-reached`, `recurred-after-prevention`, `review-due`, `over-budget`, `exception-expired`. Record nothing new for them. For `threshold-reached`, set the lesson to `recurring`. For `recurred-after-prevention`, `review-due`, `over-budget` and `exception-expired`, leave the lesson or entry as it is; the maintenance steps in `harness/README.md` handle them.

## Record a signal

1. Choose the class name: lowercase kebab-case, the problem in two to four words, such as `comment-explains-name`. Describe the problem, not the signal or a person. Search `harness/lessons.md` for `- Class: <name>` and for a similar name.
2. If an open lesson has the class, add `; YYYY-MM-DD <link or quote>` to its `Evidence`. Count one event once, even with several notes.
3. If no open lesson has the class, add a lesson at the end of the file. Use the next free ID: the highest `L-` number in the file, plus one. Set `State: candidate`, or `recurring` when `Serious: yes`.
4. If only a `strong` lesson has the class, add the event to its `Evidence`. Do not change its `State`. loop-check prints `recurred-after-prevention` when an event is dated after the `Effective` date of the lesson's prevention; an earlier event is history. If only an `accepted` lesson has the class, tell the user and record nothing.

**Done when** the event appears once in `Evidence` of one lesson, or the user was told about an `accepted` lesson, and `node harness/scripts/loop-check.mjs` passes.

## Tell people

- When a lesson becomes `recurring`, or gets an event dated after its prevention's `Effective` date, add one line at the end of the current task's report: `<ID> needs retro: run retro or accept it.` Say it once, in that task. Do not repeat it in later tasks, and do not interrupt the task for it.
- Tell the rules owner at once only when `Serious: yes`.
- When an epic ends, list the IDs of open `recurring` lessons and `recurred-after-prevention` signals in one line for the rules owner, who decides when to run the maintenance steps. Skip the line when there are none.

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

- ID: `L-` and four digits; never reuse one. `Class`: a lowercase kebab-case name; two open lessons never share a class.
- `State`: `candidate`, `recurring`, `strong` or `accepted`. The recurrence threshold is in `harness/registry.md`. `Signal`: the ID of the first signal from the table.
- `Evidence`: `YYYY-MM-DD <link or quote>` items separated by `; `. The date is the day the event happened, not the day you record it. Count each event once.
- `Cause`: the confirmed cause, or `not confirmed`. `Prevention`: a registry ID such as `R-0004`, `none`, or the reason nothing was added. Optional `- Serious: yes` makes one event enough for `recurring`.

**Done when** each lesson you touched has all six fields.
