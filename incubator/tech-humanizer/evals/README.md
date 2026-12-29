# Tech Humanizer evaluations

The evaluations read the current [candidate package](../candidate/tech-humanizer/SKILL.md) each run. The shared runner executes both the clean agent scenarios and the rewrite and profile-state suite.

## Clean agent scenarios

[Scenario configuration](./scenarios.json) gives an isolated agent the candidate and source text. A separate reviewer sees only the source and rewrite. It checks the order in which the reader encounters the key point, prerequisites and actions, along with fidelity to the source.

```sh
npm run eval -- --suite evals/scenario-suite.mjs --skill tech-humanizer
npm run eval:scenario -- --skill tech-humanizer --agent claude
```

Run these commands from the repository root. The first checks scenario loading and score parsing with synthetic output. The second runs the agent and reviewer using the configured client. See [clean scenario setup](../../../docs/prompt-evaluation.md#clean-scenario-runs) for prerequisites and how recorded baselines are used. Record real scores and the package revision in the [evaluation record](../evaluation.md).

## Rewrite and profile-state evaluation

Run from the repository root through the shared runner:

```sh
npm run eval -- --suite incubator/tech-humanizer/evals/suite.mjs
npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/suite.mjs
```

The first is synthetic replay. It checks the harness and assertions only; the rubric uses a stub judge and no model is called. The second generates and grades the rubric on the models in [eval-config.json](./eval-config.json); `.env.evaluation` supplies only the credentials and `NVIDIA_RPM`. Add `--case`, `--repeat 3`, `--prompt candidate,cut-x` or `--resume <run-id>` as needed. Every generation and judge request takes a slot in the shared NVIDIA schedule, and the runner records the run. See [prompt evaluation](../../../docs/prompt-evaluation.md) and [Skill Quality Governance](../../../docs/HARNESS.md#skill-quality-governance).

To test a slimmer context, add an entry to `ABLATIONS` in [suite.mjs](./suite.mjs) (label `cut-<name>`, exact passages to remove). A passage that does not occur exactly once fails the run. Run `candidate` and the cut, then compare them with `npm run eval:compare -- --a candidate --b cut-x <report>`.

`--baseline <ref>` adds a `baseline` arm built from the skill files at that git ref; compare with `npm run eval:compare -- --a baseline --b candidate <report>`.

## Iterative drift and fidelity evaluation

[drift-suite.mjs](./drift-suite.mjs) runs a corpus-agnostic `S0 -> S1 -> ... -> S_N` iterative rewrite loop (default 4 passes) and checks both deterministic convergence/invariants (Layer 1) and semantic/modality fidelity (Layer 2). It never binds to `cases.json` or `references.json`.

Run through the shared runner using the representative passages in [fixtures/drift-passages.json](./fixtures/drift-passages.json) (or override with `TECH_HUMANIZER_DRIFT_INPUT`, `TECH_HUMANIZER_DRIFT_TEXT`, `TECH_HUMANIZER_DRIFT_PASSES`, `TECH_HUMANIZER_DRIFT_BISECT=0`, and `TECH_HUMANIZER_DRIFT_REFERENCES`):

```sh
npm run eval -- --suite incubator/tech-humanizer/evals/drift-suite.mjs
npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/drift-suite.mjs --auto-retry-errors 2
```

Or run the standalone CLI against any file, directory of `.md`/`.txt` files, `.json` passage list, or inline `--text`:

```sh
node incubator/tech-humanizer/evals/drift-suite.mjs --input incubator/tech-humanizer/evals/fixtures/drift-passages.json --passes 4 --bisect --mode fixture
node incubator/tech-humanizer/evals/drift-suite.mjs --text "Passage to test..." --passes 4 --bisect --mode model --provider nvidia --out evals/.local/drift-report.json
```

Stage 0 extracts surface tokens (`code`, `url`, `date`, `version`, `number`) deterministically and runs one LLM call to extract `atomic_claims`, `modality_anchors`, and `key_qa`. Layer 1 verifies protected tokens, `step_edit_ratio`, `length_ratio`, terminal `fixed_point_at`, absence of oscillation (`S_k == S_{k-2} != S_{k-1}`), and final-step churn. Layer 2 evaluates `S1 vs S0` and `S_passes vs S0`, and `--bisect` binary-searches intermediate passes when `S1` passes and `S_passes` fails.

## Profile-schema ablation evaluation

[profile-ablation-suite.mjs](./profile-ablation-suite.mjs) compares `v3-concept-fact`, `v2-current`, and `no-profile` across 14 cases in [profile-ablation-cases.json](./profile-ablation-cases.json) (`4` seen occasions, `7` unseen genres/audiences, and `3` learning/boundary cases). All arms load identical base rewrite instructions from `SKILL.md` and non-profile references; only the profile contract (`V3_PROFILE_CONTRACT` in [profile-schema.mjs](./profile-schema.mjs) vs. `references/profile.md`) and initial serialized profile state vary. Deterministic grading validates `v3` outputs against [user-profile-v3.schema.json](./schemas/user-profile-v3.schema.json) and [project-profile-v3.schema.json](./schemas/project-profile-v3.schema.json) via `Ajv2020`, while the rubric judge verifies unseen-occasion reasoning transfer and `carve_outs` compliance.

```sh
npm run eval -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs
npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/profile-ablation-suite.mjs --prompt v3-concept-fact,v2-current --cache off --auto-retry-errors 2
npm run eval:compare -- --a v3-concept-fact --b v2-current evals/.local/<report>.json
```

Unit and fixture contract tests live in [profile-ablation.test.mjs](./profile-ablation.test.mjs) and run offline in `npm test`.

## Paired blind A/B benchmark evaluation

[benchmark-ab-suite.mjs](./benchmark-ab-suite.mjs) runs a balanced blind pairwise benchmark (`50` pairs: `10` stratified cases in [benchmark-ab-cases.json](./benchmark-ab-cases.json) × `5` peer humanizer skills loaded via [sample-skills-loader.mjs](./sample-skills-loader.mjs): `avoid-ai-writing`, `sepia`, `ste80-humanizer`, `humanizer-skill`, and `blader-humanizer`). In `model` mode, set `TECH_HUMANIZER_EXTERNAL_REPOS_DIR` to the directory containing the five external skill clones; fixture mode runs 100% offline with synthetic stubs.

Each `(case_id, skill_id)` draft is generated once and reused across pairings via `evals/.local/benchmark-ab-drafts/`, slot assignment balances `AB` and `BA` (`5/5` per opponent), and the blind judge scores five 1–5 dimensions (`meaning_and_fidelity`, `structure_and_weight`, `ai_tell_removal`, `voice_and_naturalness`, `conciseness_and_clarity`) with `evidence_quotes` while `assertions.cjs` checks deterministic invariants on both drafts. Suite summary computes exact two-sided `signTestP` per opponent (`evals/compare.mjs`).

```sh
npm run eval -- --suite incubator/tech-humanizer/evals/benchmark-ab-suite.mjs
$env:TECH_HUMANIZER_EXTERNAL_REPOS_DIR="C:\path\to\external-repos"; npm run eval:nvidia -- --suite incubator/tech-humanizer/evals/benchmark-ab-suite.mjs --auto-retry-errors 2
```

Unit and fixture tests live in [benchmark-ab.test.mjs](./benchmark-ab.test.mjs) and run offline in `npm test`.

## Coverage and grading

The cases cover AI-style removal, natural expression, exact and unlisted technical terms, legacy vocabulary, plain verbs, already-clean text, business documents, client email, team messages, context isolation, evidence boundaries, uncertainty, safety wording, explicit punctuation preferences, corrections, provisional learning, promotion, project vocabulary, and ASD-STE100 activation.

Further cases cover rewrite shape on real-life drafts: residue after a correction, clause length, passive voice, uneven weight, unevidenced comparatives, double negation, denial of absent concepts, pronoun antecedents, trailing clauses, intent rhythm, and text that must stay unchanged or flat.

Every case has deterministic checks and a semantic rubric. A case may add `reference` (a human-written answer for the same content) with `reference_source` (repository, path, commit, license). The grader compares meaning, weight and shape against it, never wording, and the target never sees it. Each rubric states what information the rewrite must keep: it may delete verbatim restatement and empty filler, and must keep, concretize or flag every claim that carries information. The deterministic checks protect concrete invariants. The grading model assesses meaning, naturalness, context, and evidence-based voice. Review failing outputs and grader reasons before changing the skill.

`npm test` runs the harness tests without model calls. Their counterexamples show that checks reject damaged terminology, unintended profile writes, project-vocabulary leakage, and premature promotion. Passing them establishes harness validity only.

## Reference excerpts

The `reference` texts are short excerpts, used unmodified apart from whitespace: [bats](https://github.com/sstephenson/bats) and [Q](https://github.com/kriskowal/q) (MIT License), [npm](https://github.com/npm/npm) FAQ (Artistic License 2.0), and the [browserify handbook](https://github.com/substack/browserify-handbook) (CC BY 3.0, by James Halliday). Copyright stays with the respective authors; each case records repository, path and commit. The four email references were supplied by the repository owner, who replaced sensitive terms before use; `supplied_by` marks them.

## Profile-state boundary

The model returns an evaluation envelope containing `text`, `user_profile`, and `project_profile`. This exposes profile decisions without modifying a real user's files. Grading criteria are withheld from the target.

These cases evaluate supplied conversation history and resulting state decisions. They do not prove skill discovery, tool execution, filesystem persistence, or reuse in a fresh agent session. Verify those behaviors in disposable agent workspaces before declaring the complete learning loop validated.

For real-agent tests, use Promptfoo's [Agent Skills guide](https://www.promptfoo.dev/docs/guides/test-agent-skills/). Give each stateful scenario its own workspace and profile directory, and inspect the stored profile after the learning turn and the response from a fresh session.

## Evidence

Framework selection and current-version evidence are in the [selection note](../../../research/tech-humanizer/eval-framework-selection-2026-10-19.md). Prompt integration follows the official [dynamic prompt documentation](https://www.promptfoo.dev/docs/configuration/prompts/) and [model-graded assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/).
