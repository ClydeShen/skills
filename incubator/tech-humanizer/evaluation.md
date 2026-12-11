# Tech Humanizer candidate evaluation

Date: 2026-10-28. Updated: 2026-12-11. Status: deterministic and scenario suites exercised through synthetic replay. Behavioral trials are pending.

## Entry points

- Deterministic replay: `npm run eval -- --suite incubator/tech-humanizer/evals/suite.mjs` replays 31 cases from [cases.json](./evals/cases.json) through the shared runner. It checks the assertions and the prompt assembly. It does not evaluate a model.
- Model run: `npm run eval -- --mode model --suite incubator/tech-humanizer/evals/suite.mjs` applies the same deterministic assertions to a configured model. See [local prompt evaluation](../../docs/prompt-evaluation.md).
- Clean agent scenarios: [scenarios.json](./evals/scenarios.json) runs the internal candidate through the shared scenario runner with a separate reviewer. See [run commands](./evals/README.md#clean-agent-scenarios).
- Local rubric-graded diagnostics: `npm run eval` inside [evals/](./evals/README.md) adds an `llm-rubric` grader for meaning, terms, and voice. The shared runner does not run it. Five cases compare the output with a human-written reference on meaning, weight and shape.

## Open before release

- Natural activation from the description alone: not tested.
- Clean scenario scores for the previous and revised skill: pending. The scenario configuration includes no recorded baseline scores.
- Output quality of a real model with and without the skill: not tested.
- Profile reads and writes in a real user directory: not tested. The cases use synthetic profiles in the prompt.
- Clean-checkout installation into an isolated client workspace: not run.
- License: the repository has no license file and the package declares none.
