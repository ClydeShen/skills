# Intent Modeling evals

The cases for the skill. The shared runner and [choice grader](../../../evals/choice-suite.mjs) are in the root [evals](../../../evals) folder.

| Path           | What it holds                                                                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `suite.mjs`    | Compares no skill with the full instructions and references, and checks the proposed decisions                                                                                     |
| `cases.json`   | Eleven cases, including an unclear solution, a confirmed change, a missing intent check, a first epic, an unmodeled obstacle, an unverified endorsed entry and a boundary conflict |
| `trigger.json` | Cases that check when the skill starts, for `npm run eval:trigger`                                                                                                                 |

`package.test.mjs` checks that this skill and `homeostat` have the same INTENT format file. It also checks the format example and this project's INTENT.

Run the synthetic replay:

```bash
npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs
```

The replay tests the runner and grader, not the skill. To use a real model, replace `npm run eval` with `npm run eval:model`. The cases do not test a real conversation, loading the right reference file or changing a file. The [evaluation record](../evaluation.md) holds the current result. Run output goes to the ignored `evals/.local/`.
