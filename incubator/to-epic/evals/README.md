# To Epic evals

The cases and tests for the skill. The shared runner is in the root [evals](../../../evals) folder.

| Path             | What it holds                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `suite.mjs`      | Compares no skill with the full instructions and references, and checks the ticket groups, blocks, suggested orders and cause of a link difference                 |
| `cases.json`     | Eight cases, including missed dependencies, unnecessary blocks, an order that a contract makes parallel and a missing link with different evidence about its cause |
| `trigger.json`   | Cases that check when the skill starts, for `npm run eval:trigger`                                                                                                 |
| `suite.test.mjs` | Tests for the grader                                                                                                                                               |
| `order.test.mjs` | Tests for the ordering script                                                                                                                                      |

Run the synthetic replay:

```bash
npm run eval -- --suite incubator/to-epic/evals/suite.mjs
```

The replay tests the runner and grader, not the skill. To use a real model, replace `npm run eval` with `npm run eval:model`. The model cases do not test tools, order calculation or tracker changes. The [evaluation record](../evaluation.md) holds the current result. Run output goes to the ignored `evals/.local/`.
