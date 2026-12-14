# Tech Humanizer evaluations

The evaluations read the current [candidate package](../candidate/tech-humanizer/SKILL.md) each run. The shared runner executes the rewrite and profile-state suite.

## Rewrite and profile-state evaluation

Run from the repository root through the shared runner:

```sh
npm run eval -- --suite incubator/tech-humanizer/evals/suite.mjs
npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/suite.mjs
```

The first is synthetic replay. It checks the harness and assertions only; the rubric uses a stub judge and no model is called. The second generates and grades the rubric on the models in [eval-config.json](./eval-config.json); `.env.evaluation` supplies only the credentials and `NVIDIA_RPM`. Add `--case`, `--repeat 3`, `--prompt candidate,cut-x` or `--resume <run-id>` as needed. Every generation and judge request takes a slot in the shared NVIDIA schedule, and the runner records the run. See [prompt evaluation](../../../docs/prompt-evaluation.md) and [Skill Quality Governance](../../../docs/HARNESS.md#skill-quality-governance).

To test a slimmer context, add an entry to `ABLATIONS` in [suite.mjs](./suite.mjs) (label `cut-<name>`, exact passages to remove). A passage that does not occur exactly once fails the run. Run `candidate` and the cut, then compare them with `npm run eval:compare -- --a candidate --b cut-x <report>`.

## Coverage and grading

The cases cover AI-style removal, natural expression, exact and unlisted technical terms, legacy vocabulary, plain verbs, already-clean text, business documents, client email, team messages, context isolation, evidence boundaries, uncertainty, safety wording, explicit punctuation preferences, corrections, provisional learning, promotion, project vocabulary, and ASD-STE100 activation.

Every case has deterministic checks and a semantic rubric. The deterministic checks protect concrete invariants. The grading model assesses meaning, naturalness, context, and evidence-based voice. Review failing outputs and grader reasons before changing the skill.

`npm test` runs the harness tests without model calls. Their counterexamples show that checks reject damaged terminology, unintended profile writes, project-vocabulary leakage, and premature promotion. Passing them establishes harness validity only.

## Profile-state boundary

The model returns an evaluation envelope containing `text`, `user_profile`, and `project_profile`. This exposes profile decisions without modifying a real user's files. Grading criteria are withheld from the target.

These cases evaluate supplied conversation history and resulting state decisions. They do not prove skill discovery, tool execution, filesystem persistence, or reuse in a fresh agent session. Verify those behaviors in disposable agent workspaces before declaring the complete learning loop validated.

For real-agent tests, use Promptfoo's [Agent Skills guide](https://www.promptfoo.dev/docs/guides/test-agent-skills/). Give each stateful scenario its own workspace and profile directory, and inspect the stored profile after the learning turn and the response from a fresh session.

## Evidence

Framework selection and current-version evidence are in the [selection note](../../../research/tech-humanizer/eval-framework-selection-2026-10-19.md). Prompt integration follows the official [dynamic prompt documentation](https://www.promptfoo.dev/docs/configuration/prompts/) and [model-graded assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/).
