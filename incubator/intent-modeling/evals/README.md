# Intent Modeling evals

The cases for the skill. The shared runner and [choice grader](../../../evals/choice-suite.mjs) are in the root [evals](../../../evals) folder.

| Path                   | What it holds                                                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `suite.mjs`            | Compares no skill with the full instructions and references, and checks the proposed decisions                                                                                                                                       |
| `cases.json`           | Eleven cases, including an unclear solution, a confirmed change, a missing intent check, a first epic, an unmodeled obstacle, an unverified endorsed entry and a boundary conflict                                                   |
| `roundtrip-suite.mjs`  | Track A suite comparing baseline and skill across Stage 1 (`--tier reconstruct`, 2 cases) and Stage 2 (`--tier predict`, 12 unseen probes), with optional closed-loop `INTENT_RECONSTRUCTED_REPORT`                                  |
| `roundtrip-cases.json` | Two scenarios (`family-trip` non-technical and `tenant-order-api` technical) with raw narratives, distractors, ground-truth v2 INTENT models, and 12 downstream calibration probes                                                   |
| `behavior-suite.mjs`   | Phase 2 (Tracks B/C/D) suite comparing `baseline` and `candidate-with-references` across human behavior, non-technical everyday, and deeply technical scenarios                                                                      |
| `behavior-cases.json`  | Eight high-discrimination scenarios covering noisy owner confirmation, polite-nod sycophancy, deferral vs. rejection, non-owner pressure, soft trade-offs, incremental drift, owner evolution, and unconventional valid architecture |
| `model-verifier.mjs`   | Per-scenario Layer 1 (`Ajv2020` v2 schema, DAG, and provenance invariants) and Layer 3 (role-typed recall, `expected_uncertain` honesty, and `forbidden_noise` precision) verifier                                                   |
| `trigger.json`         | Cases that check when the skill starts, for `npm run eval:trigger`                                                                                                                                                                   |

`package.test.mjs` checks that this skill and `homeostat` have the same INTENT format file. It also checks the format example and this project's INTENT. `roundtrip-suite.test.mjs` validates the Track A scenarios, `model-verifier.mjs` checks, and closed-loop graders. `behavior-suite.test.mjs` validates the Phase 2 scenarios and `gradeBehavior` invariants.

Run the synthetic replay:

```bash
npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/behavior-suite.mjs
```

Run the closed-loop Stage 1 -> Stage 2 predictive calibration using a Stage 1 model report (`candidate-narrative-only` outputs):

```bash
npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier reconstruct
INTENT_RECONSTRUCTED_REPORT=evals/.local/model-<timestamp>.json npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier predict
```

In PowerShell, set `$env:INTENT_RECONSTRUCTED_REPORT = 'evals/.local/model-<timestamp>.json'` before running `--tier predict` to compare `baseline-narrative-only`, `candidate-narrative-only`, `candidate-with-reconstructed`, and `candidate-with-ground-truth`.

The replay tests the runner and grader, not the skill. To use a real model, replace `npm run eval` with `npm run eval:model`. The cases do not test a real conversation, loading the right reference file or changing a file. The [evaluation record](../evaluation.md) holds the current result. Run output goes to the ignored `evals/.local/`.
