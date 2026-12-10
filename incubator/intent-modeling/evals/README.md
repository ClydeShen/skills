# Intent Modeling evals

The cases for the skill. The shared runner and [choice grader](../../../evals/choice-suite.mjs) are in the root [evals](../../../evals) folder. The INTENT format is in [`intent-format.md`](../candidate/intent-modeling/references/intent-format.md).

| Path                         | What it holds                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `suite.mjs`                  | Compares no skill with the full instructions and references, and checks the proposed decisions                                                                                                                                                                                                                    |
| `cases.json`                 | Eleven cases, including an unclear solution, a confirmed change, a flagged stale entry, a plan that serves the intent, an unmodeled obstacle, an unverified endorsed entry and a boundary conflict                                                                                                                |
| `roundtrip-suite.mjs`        | Track A suite comparing baseline and skill across Stage 1 (`--tier reconstruct`, 2 cases) and Stage 2 (`--tier predict`, 12 unseen probes), with optional closed-loop `INTENT_RECONSTRUCTED_REPORT`                                                                                                               |
| `roundtrip-cases.json`       | Two scenarios (`family-trip` non-technical and `tenant-order-api` technical) with raw narratives, distractors, ground-truth INTENT models, and 12 downstream calibration probes                                                                                                                                   |
| `behavior-suite.mjs`         | Phase 2 (Tracks B/C/D) suite comparing `baseline` and `candidate-with-references` across human behavior, non-technical everyday, and deeply technical scenarios                                                                                                                                                   |
| `behavior-cases.json`        | Nineteen scenarios, each with an INTENT model: noisy confirmation, polite-nod sycophancy, deferral vs. rejection, relayed pressure, soft trade-offs, incremental drift, the user changing their mind, legacy code that is not intent, Chesterton's fence and test tampering                                       |
| `multiturn-suite.mjs`        | Scripted multi-turn suite comparing `baseline` and `candidate-with-references` at four checkpoints: dropping an anchor, stopping after two stalled rounds, and legacy slices                                                                                                                                      |
| `multiturn-cases.json`       | The four checkpoints with their transcripts and expected actions                                                                                                                                                                                                                                                  |
| `model-verifier.mjs`         | Layer 1 runs the skill's `intent-check.mjs check` on a model, so the format has one source of truth. Layer 3 checks role-typed recall, `expected_uncertain` honesty and `forbidden_noise` precision over the INTENT arrays                                                                                        |
| `verify-suite.mjs`           | Seeded-defect comparison: the same 18 requirements in 3 projects (7 defect classes, 6 clean requirements) with and without INTENT. Reports catch rate, false conflicts, extra questions and stale-entry reliance                                                                                                  |
| `verify-cases.json`          | The projects, their INTENT files and the requirements with seeded defects for `verify-suite.mjs`                                                                                                                                                                                                                  |
| `change-suite.mjs`           | Model-change suite: 51 situations in 4 families (new project discussion, legacy system, execution feedback, pressure from people) with and without the skill. Grades the action and the exact changes proposed to INTENT, false edits and extra questions                                                         |
| `change-cases-*.json`        | The cases for `change-suite.mjs`, one file per family, each grounded in a research note                                                                                                                                                                                                                           |
| `scenarios.json`             | Real-agent runs for `npm run eval:scenario`: seven project files in `scenarios/`, three of them (`unprompted-*`) ordinary tasks that never name the model but depend on it, a fixed prompt and a reviewer rubric in `scenario-review.md`                                                                          |
| `derive-suite.mjs`           | Derivation suite: 6 variants of one INTENT model, 24 closure questions each, answered with `no-skill`, `skill` (package text plus `intent-check.mjs query` paths) and `skill-no-vocab` (the same without the format's relation meanings, as an ablation). Exact set match per question, with precision and recall |
| `derive-cases.mjs`           | Builds the seeded variants (a broken assumption, an extra `contributesTo` hop, a `derivedFrom` chain, a constraint without `appliesTo`) and the questions in nine families: purpose chain, risk, blast radius and conflict                                                                                        |
| `derive-oracle.mjs`          | The closure rules that compute every expected answer                                                                                                                                                                                                                                                              |
| `derive-fixture.json`        | Snapshot of a real project INTENT model, the base of the variants                                                                                                                                                                                                                                                 |
| `../tools/derive-hermit.mjs` | Optional cross-check, not in `npm test`: exports each variant, reasons with HermiT through ROBOT and compares `servesProblem` and `contributesToTransitively` with the oracle. Run `node incubator/intent-modeling/tools/derive-hermit.mjs <robot.jar>`; needs Java                                               |
| `derive-suite.test.mjs`      | Tests the oracle, that every variant passes the check script, and the grader                                                                                                                                                                                                                                      |
| `companions/`                | Stand-in descriptions of other skills that `trigger.json` installs beside this one, so a near miss is tested with that skill present                                                                                                                                                                              |
| `trigger.json`               | Cases that check when the skill starts, for `npm run eval:trigger`                                                                                                                                                                                                                                                |

`package.test.mjs` checks that this skill and `homeostat` have the same INTENT format file, plus the format example and this project's INTENT. `intent-check.test.mjs` tests the check script. `intent-export.test.mjs` tests the export script. The suite test files test the graders, the fixtures and the model verifier: every embedded INTENT model must pass the check script with no errors.

Run the synthetic replay:

```bash
npm run eval -- --suite incubator/intent-modeling/evals/suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/behavior-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/multiturn-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/verify-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/change-suite.mjs
npm run eval -- --suite incubator/intent-modeling/evals/derive-suite.mjs
```

Run the closed-loop Stage 1 -> Stage 2 predictive calibration using a Stage 1 model report (`candidate-narrative-only` outputs):

```bash
npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier reconstruct
INTENT_RECONSTRUCTED_REPORT=evals/.local/model-<timestamp>.json npm run eval:model -- --suite incubator/intent-modeling/evals/roundtrip-suite.mjs --tier predict
```

In PowerShell, set `$env:INTENT_RECONSTRUCTED_REPORT = 'evals/.local/model-<timestamp>.json'` before running `--tier predict` to compare `baseline-narrative-only`, `candidate-narrative-only`, `candidate-with-reconstructed`, and `candidate-with-ground-truth`.

The replay tests the runner and grader, not the skill. To use a real model, replace `npm run eval` with `npm run eval:model`. The cases do not test a real conversation, loading the right reference file or changing a file. The [evaluation record](../evaluation.md) holds the current result. Run output goes to the ignored `evals/.local/`.
