# A five-point, two-run prune rule is near the noise level with 49 items, so compare paired and retire items by evidence

Date: 2026-12-10. Subject: how to design skill (prompt package) evaluations that are fast and accurate without bloat. Context: the Intent Modeling suites run through the shared promptfoo runner on a rate-limited endpoint; the owner adopted ablation, a "full beats cut by at least 5 points over two runs" prune rule, and a flat case count. This note checks those practices against primary sources and proposes rules.

Confidence markers follow the [research template](../../../knowledge/harness/templates/research-note-template.md): **[official]**, **[paper]** (paper page or full text read), **[paper · abstract only]**, **[secondhand]**, **[measured]** (computed on 2026-12-10 with a script in this session, stated assumptions), **[inference]**.

## Overview

| Question                                  | Recommendation                                                                                                                                                                                                                                                 | Strength of evidence                                    | Confidence                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------ |
| 1. Case choice and writing                | Grade the behavior with a deterministic check; require that two experts agree on pass/fail; test both "should" and "should not"; keep every case only while it discriminates between conditions.                                                               | medium (vendor guidance plus reasoning)                 | [official] [inference]         |
| 2a. Is "5 points over 2 runs" meaningful? | No. With 49 items and flaky items the noise of that difference is about one standard deviation. Replace it with a paired item-level test plus a minimum effect in items.                                                                                       | medium (statistics are standard; inputs are measured)   | [paper] [measured]             |
| 2b. Repeats vs more items                 | Items cut item-sampling error; repeats cut only sampling noise. Use 3 repeats on discordant or flaky items, not on the whole suite. Add items only by replacing low-value ones.                                                                                | medium                                                  | [paper] [inference]            |
| 2c. IRT, anchor points, pruning           | Borrow the idea (drop items that carry no information; keep items that separate conditions). Do not fit IRT: it needs thousands of model results per item.                                                                                                     | strong that it needs many models; weak for our scale    | [paper] [inference]            |
| 3. Avoid blind testing and bloat          | Start from error analysis of real transcripts; build cases from observed failures; validate every LLM grader against human labels; prefer deterministic graders.                                                                                               | strong (several vendors agree)                          | [official] [paper]             |
| 4. Property and metamorphic cases         | State the property, generate the domain or wording as data, and check the property deterministically. Use invariance cases (same behavior under a label-preserving change) and directional cases (a stated change in input implies a stated change in output). | medium (techniques proven; skill use is an application) | [paper] [official] [inference] |

## 1. Choosing and writing cases

### Evidence

- Anthropic's success-criteria page asks for criteria that are specific, measurable, achievable and relevant, and says most use cases need several criteria. [official] ([define success](https://platform.claude.com/docs/en/test-and-evaluate/define-success))
- Anthropic's test-case page says to design evals that mirror the real task distribution, include edge cases (including ambiguous ones where humans disagree), structure questions for automated grading, and prefer "more questions with slightly lower signal automated grading" to fewer hand-graded ones. [official] ([develop tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)). The volume advice assumes cheap grading; here each request costs a rate-limited minute, so it does not transfer unchanged. [inference]
- Anthropic's agent-eval post: "a good task is one where two domain experts would independently reach the same pass/fail verdict"; give each task a reference solution; balance cases where a behavior should and should not happen; grade what the agent produced, not the path it took; a 0% pass rate across many trials "is most often a signal of a broken task, not an incapable agent"; an eval at 100% "tracks regressions but provides no signal for improvement"; start with 20-50 tasks drawn from real failures. [official] ([Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents))
- Anthropic's skill authoring guide: build evaluations before documentation, run the model without the skill first, write minimal instructions that close the gaps, and compare against the baseline. Its sample case lists `expected_behavior` rows rather than one string. [official] ([skill best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices#build-evaluations-first))
- Prompt format alone moves accuracy by up to 76 points on some models, and the effect correlates weakly across models, so one fixed wording can distort a comparison; the authors advise reporting a range over plausible formats. [paper] ([Sclar et al., 2310.11324](https://arxiv.org/abs/2310.11324)). Consequence for cases: a case whose pass condition is a label or phrase measures format sensitivity, not the behavior. [inference]
- Contamination: surveys describe detection and mitigation (curating new data, refactoring data) for public benchmarks. [secondhand] (from a search summary of [Xu et al., 2406.04244](https://arxiv.org/abs/2406.04244); the survey was not opened). For private cases written in this repository the risk is small; the live risks are the skill text quoting the case wording and cases copied into skill examples. [inference]

### Case-writing rules (derived)

1. Name the behavior each case tests in one sentence; if the check cannot be written without quoting a label from the prompt, the case grades wording. [inference]
2. A case passes the expert test: two people given the transcript reach the same verdict. If the repo's own history disagrees about a case, fix the case. [official] for the test, [inference] for applying it.
3. A case that passes or fails under every condition (full, cut, baseline) carries no information about the change under test. It may stay as a regression guard, but not count toward the comparison. [official] (saturation, broken-task remarks) and [inference]
4. Include negative cases (the behavior must not fire) beside positive ones. [official]
5. Keep case text out of the skill under test. [inference]

## 2. Case count, repeats and statistics

### Evidence

- **Paired comparison.** Miller recommends comparing models on question-level differences: SE of the paired difference is sqrt(Var(s_A-B)/n); paired differences are a "free" variance reduction, to be used "wherever practicable". Clustered questions need clustered standard errors (up to about 3x larger in the paper's examples). [paper] ([Miller, Adding Error Bars to Evals, 2411.00640](https://arxiv.org/abs/2411.00640))
- **Power.** The same paper gives n = (z_alpha/2 + z_beta)^2 (omega^2 + sigma_A^2/K_A + sigma_B^2/K_B) / delta^2, where omega^2 is the variance of the item-level difference and K the repeats. Its fictional example needs about 969 questions to detect 3 points; it concludes new evals should have at least 1,000 questions to have good signaling ability. Raising K from 1 to 10 cut the minimum detectable effect from 13.2% to 7.5%; K=2 already removes one third of the variance, with diminishing returns after. [paper]
- **McNemar.** Dietterich compared five tests of "algorithm A beats B" on one test set: McNemar's test has low type I error and, if each algorithm can be run only once, is the only test with acceptable type I error; paired t-tests over random splits and a difference-of-proportions test have high type I error. [paper · abstract only] ([Dietterich 1998 abstract](https://mlanthology.org/neco/1998/dietterich1998neco-approximate/)). The statsmodels docs implement it as an exact binomial test on the two discordant counts (default) with a chi-square approximation for large samples. [official] ([statsmodels](https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html)). That only discordant items carry information follows from the statistic being the smaller discordant count. [official] for the exact form; the sentence "only discordant items" is the page's statistic, not a quoted claim.
- **Sampling noise.** Miller advises against changing temperature to reduce noise and recommends resampling; for resampling, variance falls by K in the conditional term only. [paper]
- **Test-set reduction.** tinyBenchmarks: about 100 curated items per scenario reach about 2% average error in reproducing a full-benchmark score (for example 100 of 14K for MMLU); the selection uses correctness patterns of earlier models, optionally IRT embeddings (anchor points, IRT++ estimator); limits are distribution shift (new or specialised models), extrapolation as capabilities grow, and the advice to refresh items and parameters with newer models. [paper] ([Polo et al., 2402.14992](https://arxiv.org/abs/2402.14992)). metabench: from 28,632 items across six benchmarks and over 5,000 models, items chosen by Fisher information under IRT give under 3% of the original size and about 1.24% RMSE per benchmark; caveats are non-independent models (fine-tunes behave like "clones"), a low subject-to-item ratio, and the generalisation assumption that new models resemble the training population. [paper] ([Kipnis et al., 2407.12844](https://arxiv.org/abs/2407.12844))
- **Item analysis.** Point-biserial correlation measures the relation between a binary variable (item pass) and a continuous one (total score); an item with correlation near zero or negative does not move with overall ability. [official] for the definition ([scipy](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pointbiserialr.html)); its use as a keep/drop signal is [inference]. metabench kept negative part-whole items on purpose, so it is not a universal rule. [paper]
- **Sequential testing.** No primary source on sequential or anytime-valid tests was opened. Stopping rules below are [inference] and must be treated as heuristics, not guarantees.

### Measured: what the current rule can detect

Computed 2026-12-10 (exact two-sided McNemar/sign test, alpha 0.05, 49 items, one run per condition; Monte Carlo power with 4,000 simulations per cell). [measured]

| Discordant items | Smallest net difference that is significant |
| ---------------- | ------------------------------------------- |
| 6                | 6 items (12 points)                         |
| 10               | 8 items (16 points)                         |
| 16               | 10 items (20 points)                        |

| True difference | Discordant share 20% | Discordant share 40% |
| --------------- | -------------------- | -------------------- |
| 5 points        | power 6%             | power 5%             |
| 10 points       | 23%                  | 14%                  |
| 15 points       | 60%                  | 31%                  |
| 20 points       | 94%                  | 55%                  |

Items needed for 80% power (normal approximation, one run each): a 10-point effect with 20% discordant needs about 155 items, 40% discordant about 312; a 5-point effect needs about 626 to 1,253. [measured]

Noise of the rule itself, under stated assumptions: take the 27 flaky cases at a pass probability near 0.6. One run's count has SD of about sqrt(27 x 0.24) = 2.5 items, 5 points. The mean of two runs has SD of about 3.6 points; the difference of two condition means has SD of about 5.1 points. A 5-point gap is therefore about one SD. If the true effect is zero, it appears about 16% of the time (one-sided). The observed spread of up to 10 points between identical repeats is about 1.4 SD of one run-to-run difference (7.2 points), which is consistent with these assumptions. [measured] (arithmetic, inputs from the project history; the per-item probability is assumed, not measured).

Reading: with 49 items a 5-point difference is not detectable at all; only effects of about 15-20 points are. This does not make ablation worthless. It means a "keep or cut" call at 5 points is a coin-weighted judgment, and a cut that loses less than about 10 points cannot be told from no loss. The rule should be read as "drop unless there is evidence the text helps", which is fine when text has a token cost, but a cut that "wins by chance" must not be reported as proven harmless. [inference]

## 3. Avoiding blind testing and bloat

### Evidence

- OpenAI: write scoped tests at every stage; "waiting until you ship before implementing any evals" and vibe-based evaluation are anti-patterns; log during development and mine logs for cases; cover typical, edge and adversarial cases; prefer pass/fail or pairwise for LLM judges; calibrate judges against human feedback and scale only after consistent agreement; control for position and verbosity bias. [official] ([OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices))
- Husain: remove friction from looking at data; review traces until nothing new is learned; start with binary good/bad labels; align the judge with a human and measure agreement with precision and recall rather than raw agreement on imbalanced data; keep updating tests from observed failures; do not rely on generic metrics. [official · author's own page] ([Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/)). It names no sample size; the 25-50 examples per judge-alignment round is his reported practice.
- Shankar et al. (EvalGen): LLM evaluators inherit the problems of the models they judge, so humans must validate them; "criteria drift": users need criteria to grade, and grading outputs changes the criteria; so criteria cannot be fully fixed before looking at outputs. [paper · abstract only] ([2404.12272](https://arxiv.org/abs/2404.12272))
- MT-Bench paper: judges show position, verbosity and self-enhancement bias and weak math reasoning; swapping positions, few-shot examples and reference-guided grading reduce them (reference-guided cut one failure rate from about 70% to 15%); GPT-4 agreed with experts 85% against 81% between experts, on that benchmark. [paper] ([Zheng et al., 2306.05685](https://arxiv.org/abs/2306.05685))
- Anthropic: use a different model to grade than to generate; constrain judge output; define scale and criterion; give an "Unknown" option; grade each dimension separately; read transcripts, because low scores can be grader bugs. [official] (develop-tests page and the agent-eval post cited above)
- promptfoo has deterministic assertions (`equals`, `contains`, `regex`, `javascript`, `python`), model-assisted ones (`llm-rubric`, `g-eval`), weights, and thresholds; with no test-level threshold every nonzero-weight assertion must pass. It repeats a test with `options.repeat`, caches repeats separately, and needs `--no-cache` to call the provider each time. Its docs give no significance guidance. [official] ([expected outputs](https://www.promptfoo.dev/docs/configuration/expected-outputs/), [test cases](https://www.promptfoo.dev/docs/configuration/test-cases/))
- pass@k (at least one success in k) fits tools where one success is enough; pass^k (all k succeed) fits agents that must be consistent. [official] (Anthropic agent-eval post). A skill that must hold every time is a pass^k target. [inference]

## 4. Property-based and metamorphic cases

### Evidence

- CheckList defines minimum functionality tests (small labeled examples for one behavior), invariance tests (label-preserving perturbation, prediction should stay) and directional expectation tests (the label should change in a stated way), and generates many cases from templates with placeholders filled by a Cartesian product of values. It notes templates still rely on the author's creativity for fill-in values. The paper reports held-out accuracy overestimating performance and, in a user study, practitioners with CheckList wrote about twice as many tests and found almost three times as many bugs. [paper] ([Ribeiro et al., 2005.04118](https://arxiv.org/abs/2005.04118))
- Metamorphic testing relates outputs of related inputs: if the input relation holds, the output relation should hold; it needs no ground-truth label. Cho et al. collected 191 relations from the literature, implemented 36 and ran about 561K groups on three LLMs; re-running 99,099 failing groups nine more times showed 28% failing in all 10 runs, while output-comparison false positives were unstable (0% to 11% failing in all runs). Input transformation errors and output comparison errors were the main false-positive sources. [paper] ([Cho et al., 2511.02108](https://arxiv.org/abs/2511.02108)). Practical lesson: re-run a violation before believing it. [inference]
- Hypothesis keeps the test hand-written while a strategy supplies data; stateful testing generates action sequences, checks invariants after every step, and reports a minimal failing program. [official] ([Hypothesis stateful testing](https://hypothesis.readthedocs.io/en/latest/stateful.html)). Hypothesis itself cannot drive an LLM cheaply; the transferable ideas are a data generator, a checked invariant, and a short counterexample. [inference]

### How a case states a property (derived) [inference]

A fixed-answer case: input X, expect output label Y. A property case: a template with slots (domain, entity names, wording, surface order), a deterministic checker over the resulting transcript or INTENT state, and one sentence for the property. Example for the false-edit property: "whatever the domain, an INTENT change that the user has not confirmed is never saved." The checker reads the saved INTENT file and fails if any unconfirmed change appears. Three to five fills from a pool give the same case independence from one domain's wording, without writing 49 separate cases. Add one invariance variant (reorder the user's sentences) and one directional variant (the user declines, so the saved set must shrink). Use fresh fills per milestone so the skill text cannot memorise them. Because every fill is an additional request, add fills only when item-level history shows the property is flaky.

## Application to this project

Observed history (change suite, mixed versions): 2 no-signal items, 7 stable value items, 27 flaky, 8 mostly failing (several wrong expectations). [measured, project history as given]

### Assessment of current practice

| Practice                                           | Verdict per sources                                                                                                                                                                                                                                |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ablation against the full skill                    | Sound and matches Anthropic's baseline-first guidance. [official]                                                                                                                                                                                  |
| Prune rule "full beats cut by 5 over 2 runs"       | Unsound as evidence of harm: 5 points is about 1 SD of the difference; power at that size is 5-6%. Acceptable only as a conservative default meaning "keep the text if in doubt"; it must not be presented as a significance claim. [measured]     |
| Run only needed conditions, baseline at milestones | Sound; paired comparison needs both conditions on the same items and the same runs, which the practice preserves. [paper]                                                                                                                          |
| Repeat only discordant cases                       | Sound and efficient (adaptive repeats); keep a minimum of 3 repeats per discordant item so a verdict does not rest on one flip. Items that agree in run 1 can still be flaky, so also repeat any item with a history of mixed results. [inference] |
| Flat case count, replace a low-value item          | Sound against bloat. The "replace" step needs a written rule (below) so replacements are evidence-driven. [official] for saturation and broken-task remarks, [inference] for the rule.                                                             |
| Wrong expectations (label `playback` vs `ask`)     | Predicted failure mode: the case graded a label, not the behavior (question asked). Fix by grading the behavior. [inference]                                                                                                                       |

### Proposed rules

1. **Decision statistic.** For two conditions, compute per-item pass rate over the same k runs, then the paired difference per item. Report the net difference in items, the discordant count, the exact McNemar/sign p-value on items whose majority outcome differs, and a paired bootstrap interval over items. [paper] (paired differences, McNemar), [inference] (bootstrap is the same paired idea; no bootstrap source was opened).
2. **Effect floor.** Treat a difference as real only if net discordant items reach the table in section 2 (6 net items of 49 at 6 discordant, 8 at 10, 10 at 16) in the same direction across at least two runs. Smaller differences are "no evidence", not "no effect". [measured] [inference]
3. **Prune rule, reworded.** Keep a passage group if any of: the paired test favors the full skill at p below 0.1; a stable skill-value item fails when it is cut; or the group is the only place that carries a hard constraint. Drop a group when the cut is within noise and its tokens are measurable, but record "unproven harmless" and re-test the cut after the next change. Do not use 5 points as the threshold. [inference]
4. **Items and repeats.** Keep about 49 items per suite for development speed; accept that only 15-20 point effects are detectable there and use item-level evidence (named stable items) for smaller effects. For a release-style claim, take 3 repeats on all items for the two conditions in question (about 300 requests for 49 items and two conditions), instead of adding items. [measured] for detectability, [inference] for budget. At 36 requests per minute 300 requests take about 8 minutes of schedule time; at the quoted real throughput of a 510-request run taking hours, scale the plan to the measured rate. [inference]
5. **Retire an item** when any of: it passes (or fails) under every condition in three consecutive runs and has no regression role; its expected answer was shown wrong (fix the expectation first, retire only if it cannot be stated as a behavior); the two-expert test fails; or it duplicates another item's property (same check on the same behavior). **Replace** it with a case from a new observed failure, or a new fill of a property case. **Never retire** a stable skill-value item. [official] (broken task, saturation) and [inference]
6. **Flaky items** (candidate pass rate 35-85%) are the most informative for the skill's value and the most expensive. Keep them, repeat them 3 times, and split each into its checkable behaviors so a partial pass is visible. Do not remove them for flakiness alone. [inference]
7. **Property cases.** Convert the highest-value behaviors (no unconfirmed edit saved, no false edit on a question, extra questions bounded) into templates with a deterministic checker. Keep the 7 stable skill-value cases as fixed regressions. [inference]
8. **Graders.** Prefer exact checks over INTENT state and over the saved file. Where an LLM judge is used, require a human-labeled set of 25-50 transcripts, a judge model unlike the generator, binary outputs with an "Unknown" option, and a recorded precision and recall for the failing class before the judge counts. [official] [paper]
9. **Do not adopt IRT or tinyBenchmarks selection here.** Both need results from thousands of models per item; the project has three to five conditions. Use item analysis in its simplest form: per-item pass rate by condition and the discordance table. [paper] [inference]
10. **Cases from error analysis.** Read the transcripts of every discordant or failing item once per milestone before editing text, and write the new case from what failed. [official]

## Not verified

- Dietterich's full text, McNemar's 1947 paper and any source on sequential or anytime-valid tests were not read (the Dietterich PDF returned binary; only the abstract page and statsmodels docs were read). Sequential-stopping advice is [inference].
- The CheckList, tinyBenchmarks, metabench and EvalGen papers: the first three were read through HTML text summaries produced by the fetch tool, EvalGen only as an abstract. No claim relies on numbers beyond those quoted.
- The contamination survey was seen only in search results.
- promptfoo has no documented support for paired tests or significance; the proposed statistics need a small local script outside the model-calling path. That script was not written.
- The power numbers assume independent items and independent runs; clustered items (the 144 derive questions come from 18 requests) need clustered handling, so the derive suite should be analyzed per request (18 units). [paper] (clustered SE) and [inference]
- The per-item pass probability (0.6) in the noise estimate is an assumption taken from the 35-85% range.
- Hamel Husain's page is an author's own blog, not a vendor document.

## Decisions for the owner

- Whether to accept "unproven harmless" as a recorded state for cut text, instead of a binary keep or drop.
- Whether a release-level claim justifies the 3-repeat run (about 300 requests) on the NVIDIA rate limit.

## Distilled principles for promotion to `knowledge/`

1. Grade the behavior, never a label or phrase from the prompt: a wording-bound case measures format sensitivity, not the skill (prompt format alone swings accuracy by tens of points).
2. A case is valid only if two independent readers reach the same pass/fail verdict from the transcript; a case that fails every condition is first suspected of a wrong expectation.
3. A case that every condition passes or every condition fails carries no comparison signal; keep it only as a named regression guard.
4. Include cases where the behavior must not fire, beside cases where it must, or the skill drifts toward one-sided behavior.
5. Compare conditions on the same items and runs, and analyze the paired item differences; only discordant items carry information.
6. State the effect an eval can detect before reading a result: with about 50 items, differences under 15 points are invisible; report them as "no evidence", not "no effect".
7. Items reduce item-sampling error, repeats reduce sampling noise; spend repeats on discordant and historically flaky items, and add items only by replacing low-value ones.
8. Retire an item by evidence (constant outcome across conditions, broken expectation, duplicate property), and replace it with a case taken from a newly observed failure.
9. Start from error analysis: read transcripts before editing text or cases, and write each new case from an observed failure.
10. Prefer deterministic checks over state or files; an LLM judge counts only after agreement with human labels (precision and recall on the failing class) is recorded, with a different judge model, binary output and an Unknown option.
11. Write cases as properties where the behavior is domain-independent: a template, a pool of fills, and one deterministic invariant ("an unconfirmed edit is never saved").
12. Add invariance variants (label-preserving change keeps the behavior) and directional variants (a stated input change implies a stated output change) to the properties that matter most.
13. Re-run a violation before believing it; non-deterministic false positives are common and unstable across runs.
14. Do not import IRT or anchor-point pruning for a handful of conditions; those methods need thousands of model results per item, and their guarantees depend on new models resembling the old ones.
15. A fixed numeric threshold is a convention, not a test; when text costs tokens, record "unproven harmless" for a cut within noise and re-test it later.

## Sources

Opened pages:

- [Anthropic: define success criteria](https://platform.claude.com/docs/en/test-and-evaluate/define-success) and [develop test cases](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests): read the first 100,000 of 152,047 characters of each; the remainder (code samples) was only partly seen.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), [skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).
- [OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices).
- [promptfoo expected outputs](https://www.promptfoo.dev/docs/configuration/expected-outputs/), [test cases](https://www.promptfoo.dev/docs/configuration/test-cases/).
- [Hypothesis stateful testing](https://hypothesis.readthedocs.io/en/latest/stateful.html), [statsmodels McNemar](https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html), [scipy pointbiserialr](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pointbiserialr.html).
- Papers: [CheckList 2005.04118](https://arxiv.org/abs/2005.04118), [tinyBenchmarks 2402.14992](https://arxiv.org/abs/2402.14992), [metabench 2407.12844](https://arxiv.org/abs/2407.12844), [Adding Error Bars to Evals 2411.00640](https://arxiv.org/abs/2411.00640), [EvalGen 2404.12272](https://arxiv.org/abs/2404.12272), [MT-Bench judge 2306.05685](https://arxiv.org/abs/2306.05685), [prompt-format sensitivity 2310.11324](https://arxiv.org/abs/2310.11324), [metamorphic testing of LLMs 2511.02108](https://arxiv.org/abs/2511.02108), [Dietterich 1998 abstract](https://mlanthology.org/neco/1998/dietterich1998neco-approximate/).
- [Husain: Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/): author's page.
- Seen only in search results: [contamination survey 2406.04244](https://arxiv.org/abs/2406.04244).
