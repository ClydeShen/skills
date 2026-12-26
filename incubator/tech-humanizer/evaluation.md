# Tech Humanizer candidate evaluation

Date: 2026-10-28. Updated: 2026-12-26. Status: 31-case model suite and 4-pass drift suite exercised on NVIDIA endpoints (`z-ai/glm-5.3-flash`, low reasoning, `nvidia/nemotron-3.5-super-vl-120b-a12b` judge).

## Entry points

- Deterministic replay: `npm run eval -- --suite incubator/tech-humanizer/evals/suite.mjs` replays 31 cases from [cases.json](./evals/cases.json) through the shared runner. It checks the assertions and the prompt assembly. It does not evaluate a model.
- Model run: `npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/suite.mjs` generates on the configured NVIDIA model, applies the deterministic assertions and adds an `llm-rubric` judge for meaning, terms and voice, recorded by the shared runner. Five cases compare the output with a human-written reference on meaning, weight and shape. See [local prompt evaluation](../../docs/prompt-evaluation.md).
- Iterative drift & fidelity suite: `npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/drift-suite.mjs` (or standalone `node incubator/tech-humanizer/evals/drift-suite.mjs --input <file|dir> | --text "..." --passes 4 --bisect`) checks Stage 0 protected surface tokens and semantic anchors, Layer 1 convergence/oscillation across `S1..S4`, and Layer 2 entailment/modality fidelity.
- Clean agent scenarios: [scenarios.json](./evals/scenarios.json) runs the internal candidate through the shared scenario runner with a separate reviewer. See [run commands](./evals/README.md#clean-agent-scenarios).

## Open before release

- Natural activation from the description alone: not tested.
- Clean scenario scores for the previous and revised skill: pending. The scenario configuration includes no recorded baseline scores.
- Profile reads and writes in a real user directory: not tested. The cases use synthetic profiles in the prompt.
- Clean-checkout installation into an isolated client workspace: not run.
- License: the repository has no license file and the package declares none.

## Results

- 2026-12-12 NVIDIA baseline: package revision b587504, generation z-ai/glm-5.3-flash, judge nvidia/nemotron-3.5-super-vl-120b-a12b, run `model-2026-12-11T20-10-32-598Z-e512a5`. Behavior 15/31, quality 28/31, both 14/31.
  - A (about 11 cases): assistant commentary around the result (preamble, change list, offer, "no rewrite needed", text given twice).
  - B (4 cases): lost force or fidelity (modal, qualifier, object of approval changed; invented actor).
  - C (1 case): over-strict check; business-document required the literal "two years" and rejected "two-year renewal".
- 2026-12-15 NVIDIA baseline (`work/tech-humanizer-rework`, `886e84e`): 31 cases × 3 repeats, `z-ai/glm-5.3-flash` (low reasoning) vs `no-skill`, judge `nvidia/nemotron-3.5-super-vl-120b-a12b`, report `evals/.local/model-2026-12-15T04-24-13-642Z.json` (run `model-2026-12-15T04-24-13-642Z`, rescored against frozen `cases.json`): `candidate` 64/93 (69%; 18 cases at 3/3) vs `no-skill` 16/93 (17%).
- 2026-12-26 Gate 1 NVIDIA `suite.mjs` (`--prompt candidate --repeat 3 --cache off`): run `model-2026-12-26T01-35-32-784Z-2b04e7` (`evals/.local/model-2026-12-26T02-51-19-398Z.json`). Behavior 89/93 (96%), quality 88/93 (95%), both 87/93 (94%; 27/31 cases at 3/3), 0 timeouts, 0 errors (+23 passes over the 64/93 rescored baseline; 12 cases improved, 16 unchanged, 3 regressed: `post-private-properties` 3/3→1/3, `draft-contamination` 3/3→2/3, `post-static-lock` 2/3→1/3; remaining non-3/3 case: `doc-pipsi-readme` 0/3→2/3).
- 2026-12-26 Gate 1 NVIDIA `drift-suite.mjs` (`4` passes, `--bisect`): run `model-2026-12-26T01-28-59-384Z-d39f57` (`evals/.local/model-2026-12-26T01-35-24-435Z.json`) passed 4/4 (100%) across `ai-ops-advisory-modality` (`fixed_point_at=2`), `ai-buried-deprecation-readme` (`fixed_point_at=2`), `clean-human-baseline` (`fixed_point_at=1`), and `procedural-safety-warning` (`fixed_point_at=1`), with 0 oscillations and 100% protected-token/Layer 2 fidelity. Standalone CLI `--mode model --provider nvidia --text ... --passes 4 --bisect` also passed 1/1 (`fixed_point_at=2`, `evals/.local/drift-cli-smoke.json`).
