# Tech Humanizer candidate evaluation

Date: 2026-10-28. Updated: 2026-12-12. Status: deterministic and scenario suites exercised through synthetic replay. Behavioral trials are pending.

## Entry points

- Deterministic replay: `npm run eval -- --suite incubator/tech-humanizer/evals/suite.mjs` replays 31 cases from [cases.json](./evals/cases.json) through the shared runner. It checks the assertions and the prompt assembly. It does not evaluate a model.
- Model run: `npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/suite.mjs` generates on the configured NVIDIA model, applies the deterministic assertions and adds an `llm-rubric` judge for meaning, terms and voice, recorded by the shared runner. Five cases compare the output with a human-written reference on meaning, weight and shape. See [local prompt evaluation](../../docs/prompt-evaluation.md).
- Clean agent scenarios: [scenarios.json](./evals/scenarios.json) runs the internal candidate through the shared scenario runner with a separate reviewer. See [run commands](./evals/README.md#clean-agent-scenarios).

## Open before release

- Natural activation from the description alone: not tested.
- Clean scenario scores for the previous and revised skill: pending. The scenario configuration includes no recorded baseline scores.
- Output quality of a real model with and without the skill: not tested.
- Profile reads and writes in a real user directory: not tested. The cases use synthetic profiles in the prompt.
- Clean-checkout installation into an isolated client workspace: not run.
- License: the repository has no license file and the package declares none.

## Results

- 2026-12-12 NVIDIA baseline: package revision b587504, generation z-ai/glm-5.3-flash, judge nvidia/nemotron-3.5-super-vl-120b-a12b, run `model-2026-12-11T20-10-32-598Z-e512a5`. Behavior 15/31, quality 28/31, both 14/31.
  - A (about 11 cases): assistant commentary around the result (preamble, change list, offer, "no rewrite needed", text given twice).
  - B (4 cases): lost force or fidelity (modal, qualifier, object of approval changed; invented actor).
  - C (1 case): over-strict check; business-document required the literal "two years" and rejected "two-year renewal".
