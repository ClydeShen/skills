# Homeostat evals

The cases for the skill. The shared runner and [choice grader](../../../evals/choice-suite.mjs) are in the root [evals](../../../evals) folder.

| Path                      | What it holds                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `suite.mjs`               | Compares no skill with the full instructions and references, and checks the proposed decisions                                              |
| `cases.json`              | Ten cases about choosing an action, when changes take effect, parts in use, read-only checks, proof and work outside the skill              |
| `trigger.json`            | Cases that check when the skill starts, for `npm run eval:trigger`                                                                          |
| `loop-suite.mjs`          | Checks the lesson loop decisions: transitions, guards and notices. It also gives the model the project templates in `assets/`               |
| `loop-cases.json`         | Cases for `loop-suite.mjs`. Each names a row of the Lesson loop table or a guard in `transition`, and has one correct answer under the text |
| `loop-cases.test.mjs`     | Checks that every row of the Lesson loop table is named by at least one case                                                                |
| `work-grade.mjs`          | Parses a reply into changed lesson and registry sections and a report, and grades them against the expected results; reads no files         |
| `work-suite.mjs`          | Gives the model realistic project files and a task, and grades the changed sections and the report with `work-grade.mjs`                    |
| `work-grade.test.mjs`     | Tests for the reply parser and the grader                                                                                                   |
| `work-cases.json`         | Realistic small and large projects and cases for the lesson loop, each with the expected file changes and a reference reply                 |
| `work-cases.test.mjs`     | Checks that every Lesson loop row has a case, that each reference reply passes its case and that a bare report fails                        |
| `decision-trail.test.mjs` | Tests for the decision trail writer in `assets/`                                                                                            |
| `context.test.mjs`        | Tests for the context warning example in `assets/`                                                                                          |
| `loop-check.test.mjs`     | Tests for the lesson and registry check in `assets/`                                                                                        |
| `model/`                  | Optional TLA+ model of the loop across the four entries; see its [README](model/README.md)                                                  |

Run the synthetic replay:

```bash
npm run eval -- --suite incubator/homeostat/evals/suite.mjs
npm run eval -- --suite incubator/homeostat/evals/loop-suite.mjs
npm run eval -- --suite incubator/homeostat/evals/work-suite.mjs
```

The replay tests the runner and grader, not the skill. To use a real model, replace `npm run eval` with `npm run eval:model`. The cases do not test loading the right reference, installing tools, running hooks or changing a project. The [evaluation record](../evaluation.md) holds the current result. Run output goes to the ignored `evals/.local/`.
