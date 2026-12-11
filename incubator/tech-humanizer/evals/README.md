# Tech Humanizer evaluations

The evaluations read the current [candidate package](../candidate/tech-humanizer/SKILL.md) each run. Use the shared runner for clean agent scenarios and the local Promptfoo configuration for detailed rewrite and profile diagnostics.

## Clean agent scenarios

[Scenario configuration](./scenarios.json) gives an isolated agent the candidate and source text. A separate reviewer sees only the source and rewrite. It checks the order in which the reader encounters the key point, prerequisites and actions, along with fidelity to the source.

```sh
npm run eval -- --suite evals/scenario-suite.mjs --skill tech-humanizer
npm run eval:scenario -- --skill tech-humanizer --agent claude
```

Run these commands from the repository root. The first checks scenario loading and score parsing with synthetic output. The second runs the agent and reviewer using the configured client. See [clean scenario setup](../../../docs/prompt-evaluation.md#clean-scenario-runs) for prerequisites and how recorded baselines are used. Record real scores and the package revision in the [evaluation record](../evaluation.md).

## Setup

Use Node.js 22.22.0 or later.

```sh
cd incubator/tech-humanizer/evals
npm ci
npm run check
```

Promptfoo is pinned in `package-lock.json`. Update it deliberately and rerun the checks before comparing results across versions.

## Run model evaluations

Set `EVAL_TARGET_PROVIDER` and `EVAL_GRADER_PROVIDER` to Promptfoo provider IDs. Configure credentials through that provider's environment variables. Use a separate grading model when practical.

For an OpenAI-compatible endpoint:

```sh
export EVAL_TARGET_PROVIDER="openai:chat:YOUR_TARGET_MODEL"
export EVAL_GRADER_PROVIDER="openai:chat:YOUR_GRADING_MODEL"
# Set OPENAI_API_KEY in your local environment.
npm run eval
```

Set `EVAL_API_BASE_URL` and `EVAL_GRADER_API_BASE_URL` when the endpoints differ from the provider defaults. Other supported provider IDs, such as `anthropic:messages:MODEL`, can be selected through the same two provider variables with their own credentials.

For a focused run or repeated sampling:

```sh
npm run eval -- --filter-pattern "protected|source|uncertainty"
npm run eval -- --repeat 3
```

Results and the skill source hashes are written under `results/`. The runner disables Promptfoo telemetry, result sharing, and caching. Model and grader requests go to the configured APIs. Use the synthetic fixtures supplied here for shared comparisons.

## Coverage and grading

The cases cover AI-style removal, natural expression, exact and unlisted technical terms, legacy vocabulary, plain verbs, already-clean text, business documents, client email, team messages, context isolation, evidence boundaries, uncertainty, safety wording, explicit punctuation preferences, corrections, provisional learning, promotion, project vocabulary, and ASD-STE100 activation.

Further cases cover rewrite shape on real-life drafts: residue after a correction, clause length, passive voice, uneven weight, unevidenced comparatives, double negation, denial of absent concepts, pronoun antecedents, trailing clauses, intent rhythm, and text that must stay unchanged or flat.

Every case has deterministic checks and a semantic rubric. A case may add `reference` (a human-written answer for the same content) with `reference_source` (repository, path, commit, license). The grader compares meaning, weight and shape against it, never wording, and the target never sees it. Each rubric states what information the rewrite must keep: it may delete verbatim restatement and empty filler, and must keep, concretize or flag every claim that carries information. The deterministic checks protect concrete invariants. The grading model assesses meaning, naturalness, context, and evidence-based voice. Review failing outputs and grader reasons before changing the skill.

`npm run check` validates the harness and configuration without model calls. Its counterexamples show that checks reject damaged terminology, unintended profile writes, project-vocabulary leakage, and premature promotion. Passing this command establishes harness validity only.

## Reference excerpts

The `reference` texts are short excerpts, used unmodified apart from whitespace: [bats](https://github.com/sstephenson/bats) and [Q](https://github.com/kriskowal/q) (MIT License), [npm](https://github.com/npm/npm) FAQ (Artistic License 2.0), and the [browserify handbook](https://github.com/substack/browserify-handbook) (CC BY 3.0, by James Halliday). Copyright stays with the respective authors; each case records repository, path and commit.

## Profile-state boundary

The model returns an evaluation envelope containing `text`, `user_profile`, and `project_profile`. This exposes profile decisions without modifying a real user's files. Grading criteria are withheld from the target.

These cases evaluate supplied conversation history and resulting state decisions. They do not prove skill discovery, tool execution, filesystem persistence, or reuse in a fresh agent session. Verify those behaviors in disposable agent workspaces before declaring the complete learning loop validated.

For real-agent tests, use Promptfoo's [Agent Skills guide](https://www.promptfoo.dev/docs/guides/test-agent-skills/). Give each stateful scenario its own workspace and profile directory, and inspect the stored profile after the learning turn and the response from a fresh session.

## Evidence

Framework selection and current-version evidence are in the [selection note](../../../research/tech-humanizer/eval-framework-selection-2026-10-19.md). Prompt integration follows the official [dynamic prompt documentation](https://www.promptfoo.dev/docs/configuration/prompts/) and [model-graded assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/).
