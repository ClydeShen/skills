# Research: size stories by peak context tokens, with half the window as headroom

Date: 2026-12-02. Subject: how should a planner give each **story** an expected context-window cost, so that a coding agent finishes it within few context windows? Context: the owner is revising the draft [`to-epic`](../../../incubator/to-epic/candidate/to-epic/SKILL.md) skill. The owner wants each story to carry an expected context cost, and wants too-large stories split, because each change to a new context window can cause understanding drift. The owner's working model: a default window of 400,000 tokens; each session spends a share on reading, a share on execution and verification, a share on a handoff summary and a small share as buffer; a new session then continues from the handoff. The owner associates this with "compound engineering". All sources were accessed on 2026-12-02.

Conclusion: the owner's model is sound in structure, and current sources support it, but four details need correction.

1. [official] "Compound engineering" (Every, Kieran Klaassen) owns the plan-work-review-compound loop, plan documents, per-unit fresh workers and a handoff skill. It gives no token budgets and no context thresholds. The budget model comes from HumanLayer's "frequent intentional compaction" and from Anthropic's context-engineering guidance.
2. [official] No source gives shares for reading, execution, handoff and buffer. Sources give only a total: keep utilization near 40–60% (HumanLayer, 2025), later a fixed mark near 75K–100K tokens (HumanLayer, 2025–2026). Claude Code compacts near 400K tokens by default on 1M-token models, a value Anthropic tunes for "cost and performance".
3. [inference] The handoff needs very few tokens (typically 1K–5K). The large share that the owner calls buffer is the real protection: plan each session to reach about half of the 400K unit at its peak, not to fill it.
4. [inference] Express story cost in absolute tokens of peak working context, not as a share of the model's window. Degradation follows token count, not the advertised window, and windows now differ less than budgets do (most frontier models offer about 1M tokens). Pre-execution estimates are unreliable, so use size bands and calibrate them from measured runs.

Confidence markers:

- **[official]**: the relevant part of an official doc, the author's own post, the tool's own source or a paper page was read.
- **[official · summary only]**: only an abstract or overview was read.
- **[secondhand]**: a third-party description, not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command run on 2026-12-02.

Method note: web pages were read through a fetch tool that summarizes the page with a small model. Verbatim quotes below come from that tool, from raw Markdown fetched with `curl`, or from source files downloaded from GitHub. Where only the summarizing tool was used, a quote could contain small errors.

## Overview

| Question                               | Finding                                                                                                                                                           | Strength of evidence                                    | Confidence              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------- |
| 1. What is compound engineering?       | A plan-work-review-compound loop. Strong on plans, units and handoff; silent on token budgets                                                                     | strong                                                  | [official]              |
| 2. Does quality fall as context fills? | Yes, continuously with token count. No universal threshold. Practitioner bands: 40–60% utilization, or about 75K–100K tokens                                      | strong for degradation; weak for any specific threshold | [official]              |
| 3. What makes a good handoff?          | Goal, approach, done and remaining steps, current failure, decisions, rejected paths, verification state, pointers to files. Structured state files and git       | strong                                                  | [official]              |
| 4. Budget shares?                      | No source gives shares. Proposal in section 4                                                                                                                     | none for shares                                         | [inference]             |
| 5. Window size and unit                | Current frontier models offer about 1M tokens; Claude Code compacts near 400K by default. Use absolute tokens; 400K is a reasonable session ceiling, not a target | strong for sizes; medium for the unit choice            | [official], [inference] |
| 6. How to estimate a story's cost      | Sum fixed overhead, reads, searches, edits, test output and reasoning. Models underestimate their own cost; runs vary up to 30x. Use bands and calibrate          | medium                                                  | [official], [inference] |

## 1. Compound engineering

### Evidence

[official] Kieran Klaassen introduced "compounding engineering" at Every on 2025-08-18 as "building self-improving development systems where each iteration makes the next one faster, safer, and better." The essay does not mention context windows or task size. [S1]

[official] The undated Every guide "Compound Engineering" defines the loop "Plan → Work → Review → Compound → Repeat". It says "The plan and review steps should comprise 80 percent of an engineer's time, and work and compound the other 20 percent", "The plan document is now the most important thing you produce", and "Ship small pieces, use feature flags, merge to main frequently". Its handoff advice is for people: "When handing off work to someone else, include everything they need." It says nothing about token limits, compaction or fresh sessions. [S2] The 2026-02-09 "definitive guide" also says nothing about context windows. [S3]

[official] The plugin's source (EveryInc/compound-engineering-plugin, `main` at commit `2346bcd`, 2026-12-01) holds the operational detail [S4]:

- **Unit size.** `ce-plan` asks for units that each "represent one meaningful change that an implementer could typically land as an atomic commit", are "focused on one component, behavior, or integration boundary" and "usually touching a small cluster of related files". It rejects "2-5 minute micro-steps" and units "that span multiple unrelated concerns". Size is set by change coherence and reviewability, not by tokens.
- **Fresh context per unit.** `ce-work` runs each dependency layer's independent units as "a parallel wave of fresh workers". It uses serial fresh workers for "a chained unit when this context is crowded enough that a fresh window would materially help it". It also warns: "every dispatched worker pays a context ramp-up before its first write. A unit too small to outweigh its own ramp-up belongs batched with related small units".
- **Handoff.** `ce-handoff` writes a pointer-first document that "supplements authoritative artifacts; it does not replace them". Its body contract lists: objective and current user intent; work completed; decisions, constraints and rejected alternatives; current state (complete, in progress, not started); authoritative references; unfinished work, blockers and fragile local state; failed approaches; verification performed and failures observed; plausible next steps. It asks the writer to mark whether each decision was the user's, an inference or the writer's own call.
- **Compounding across sessions.** The README says "`/ce-compound` writes learnings that the next `/ce-plan` reads as grounding."

### Assessment

[inference] Compound engineering supports three parts of the owner's model: plan before work, run each unit in a fresh context, and hand off through durable artifacts. It does not supply the window budget. That part comes from sections 2 and 3. The `ce-work` ramp-up warning is a useful counterweight: splitting has a cost, so a story should not be split below the size where its reading cost dominates.

## 2. Context quality as the window fills

### Evidence

Research results:

- [official] Chroma, "Context Rot" (2025-07-14), tested 18 models: "Across all experiments, model performance consistently degrades with increasing input length." Even one distractor reduces performance. On LongMemEval, all models scored "significantly higher" on focused prompts (about 300 tokens) than on full prompts (about 113K tokens). [S5]
- [official · summary only] Liu et al., "Lost in the Middle" (TACL, 2023): models use information best at the start or end of a long input and worst in the middle. [S6]
- [official · summary only] RULER (COLM 2024): of 17 models that claim 32K or more, only half "can maintain satisfactory performance at the length of 32K". [S7]
- [official · summary only] NoLiMa (ICML 2025): at 32K, 11 of 13 models "drop below 50% of their strong short-length baselines"; GPT-4o fell from 99.3% to 69.7%. [S8]

Vendor statements:

- [official] Anthropic, "Effective context engineering for AI agents" (2025-09-29): context rot follows from attention over n² token pairs; models have an "attention budget" that each token depletes. It gives no utilization threshold. [S9]
- [official] Claude API docs, "Context windows": "As token count grows, accuracy and recall degrade, a phenomenon known as _context rot_." The compaction overview says compaction "keeps the active context small, because response quality degrades as a conversation grows." [S10][S11]
- [official] Claude Code best practices now list "The context window is your main constraint, manage it aggressively" as old advice: "Most current models have a 1M-token window and compaction happens on its own, so running out is rare. `/clear` between tasks is still worth doing, because a focused context gets you better answers and costs less." [S12]

Practitioner thresholds (HumanLayer), which disagree with each other over time:

- [official] Dex Horthy, "Advanced Context Engineering for Coding Agents" (2025-08-29): "keeping utilization in the 40%-60% range", which "depends on complexity of the problem". The window at that time was about 170K tokens. [S13]
- [official] Dex Horthy, "Context-Efficient Backpressure" (2025-12-09): a "~75k token 'smart zone'" for Claude models. [S14]
- [official] Kyle (HumanLayer), "Long-Context Isn't the Answer" (2026-03-23): the team moved its warning from "40% of the usable context" (about 100K of a 168K usable window) to "the 100k token mark", which "for opus 1m … is only 10% of the context window". Their conclusion: "Context isolation beats context expansion." [S15]
- [secondhand] The term "dumb zone" comes from Horthy's talks. Its numeric onset (40%, 75K or 100K) appears only in these posts and in third-party summaries; no formal definition was found.

Counter-evidence on drift from window changes:

- [official] Anthropic, "Harness design for long-running application development" (2026-03-24): Sonnet 4.5 showed "context anxiety", so context resets were essential; Opus 4.5 "largely removed that behavior on its own, so I was able to drop context resets from this harness entirely". The later harness ran one continuous session with automatic compaction. [S16]
- [official] Claude prompting docs: when a window is cleared, "consider starting with a brand new context window rather than using compaction. Claude's latest models are extremely effective at discovering state from the local filesystem." [S17]

### Assessment

[inference] The evidence supports a continuous decline, not a cliff. No source gives a universal "maximum utilization". The 40–60% figure was tied to a 170K window; HumanLayer itself later replaced it with an absolute mark. Two forces pull in opposite directions: a full window degrades reasoning, and each window change risks losing understanding. Current models reduce the second risk when state lives in files and git. This supports the owner's choice of a planned handoff over an unplanned automatic compaction, and it supports a moderate ceiling rather than a minimal one.

## 3. Handoff and compaction practice

### Evidence

- [official] HumanLayer's compaction prompt: "Write everything we did so far to progress.md, ensure to note the end goal, the approach we're taking, the steps we've done so far, and the current failure we're working on." Plans give "the exact steps … and the files we'll need to edit and how", with precise "testing / verification steps in each phase". After each verified phase, "compact the current status back into the original plan file". The worst things in context are, in order, incorrect information, missing information and too much noise. [S13]
- [official] Anthropic, "Effective harnesses for long-running agents" (2025-11-26): each session reads `claude-progress.txt`, the git log and a JSON feature list; works on one feature at a time; commits with descriptive messages; runs a basic end-to-end test at start and end; and leaves code "ready to merge". JSON was chosen because the model is less likely to overwrite it wrongly. [S18]
- [official] Anthropic, "Effective context engineering": Claude Code's compaction keeps "architectural decisions, unresolved bugs, and implementation details" and drops redundant tool output. Sub-agents return "often 1,000-2,000 tokens" of condensed summary. [S9]
- [official] Claude Code "Explore the context window": in the example session, the compaction summary is 1,725 tokens. After compaction, Claude Code re-reads up to five recent files and re-injects CLAUDE.md, auto memory and invoked skill bodies (capped at 5,000 tokens per skill, 25,000 in total). Path-scoped rules and earlier hook output are summarized away. [S19]
- [official] Claude Code best practices: write a `SPEC.md`, then "start a fresh session to build from it, so the build begins with a clean context and a written definition of done". After two failed corrections, use `/clear` and a better prompt. A conversational instruction "can get lost when the conversation compacts". [S12]
- [official] Claude prompting docs, multi-window workflows: use a different prompt for the first window to set up tests and scripts; keep tests in a structured file; use `init.sh`; use JSON for structured state, free text for progress notes and git for checkpoints. [S17]
- [official] The `ce-handoff` body contract is listed in section 1. [S4]

### Assessment

[inference] The sources agree on the content of a good handoff:

1. Goal and the user's current intent, with the source of each decision.
2. Approach, constraints, and rejected alternatives with reasons.
3. State per item: done, in progress (what remains inside it), not started.
4. Current failure or blocker, and fragile local state.
5. Verification run and its result.
6. Pointers to authoritative files, plans, commits and line ranges, not copies of them.
7. The next step or the exclusive choices.

Keep structured state (acceptance checks, step status) in a machine-checkable file. Keep the narrative in a short progress note. Commit at each verified step so git carries state. A handoff of this kind is typically 1K–5K tokens.

## 4. Budget shares

### Evidence

[official] No source read gives separate shares for reading, execution, verification, handoff and buffer. The only numbers are totals (40–60%, about 75K, about 100K, Claude Code's 400K default compaction) and component sizes: 1K–2K token summaries [S9], a 1,725-token compaction summary [S19], and test output where an "all good" result can waste "2-3% of your context window" and a full monorepo suite can take "easily" half a window [S14].

### Proposal (inference, not sourced)

Plan each session against the owner's 400K unit, with a planned peak of about half of it:

| Share                      | Of 400K    | Tokens     | Reason                                                                                                                      |
| -------------------------- | ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Fixed overhead             | about 5%   | 10K–30K    | System prompt, tools, instruction files and skills. Measure it once per project with `/context`                             |
| Orientation and reading    | 15–20%     | 60K–80K    | Story, handoff, plan, files and searches. Reads come first and stay in context                                              |
| Execution and verification | 25–30%     | 100K–120K  | Edits, reasoning, test and build output, fix loops. Previous thinking blocks stay in context on current Claude models [S10] |
| Handoff                    | about 1–2% | 2K–8K      | Writing the handoff and committing. Small in tokens; it must happen while the session is still sharp                        |
| **Planned peak**           | **≈ 50%**  | **≈ 200K** | Matches the upper end of the 40–60% band and keeps work well under the 400K compaction point                                |
| Headroom                   | ≈ 50%      | ≈ 200K     | Absorbs estimate error (runs vary up to 30x; models underestimate) [S20] and late fix loops                                 |

Reasons for the shape:

- The headroom is large because estimates are poor, not because the handoff is large. The owner's "small buffer" should become a large one.
- Reading and execution are kept below the total that HumanLayer's later 100K mark would allow for one phase. A planner that wants a stricter rule can use HumanLayer's research-plan-implement split, with one session per phase.
- The shares are planning targets. The executing agent should hand off when it reaches the planned peak or finishes a verified step, whichever comes first.

## 5. Window size and the unit

### Evidence

- [official] Claude: Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 all have a 1M-token window and 128K max output. Opus 4.5 and Haiku 4.5 have 200K. [S21]
- [official] Claude Code: "On current models with a native 1M context window, `auto` is 400K, so your session compacts near 400K tokens"; "compaction runs at about 367K tokens". `auto` is "an auto-compact window that Anthropic tunes per model for the best cost and performance", and it can change for future models. Sessions with more than about 180K tokens of system prompt, tools and instruction files get a larger window. [S22]
- [measured] OpenAI: the raw Markdown models page names GPT-6.2 Astra as the flagship "for complex reasoning and coding"; its model page lists "1,050,000 context window", "Maximum input tokens: 922,000" and "128,000 max output tokens". [S23]
- [measured] Google: the raw Markdown models page lists Gemini 4 Carbon, Neon, Hydrogen and Argon with "Context **1M tokens**". [S24]
- [official] Claude's current tokenizer (from Opus 4.7) fits about 555K words or 2.5M Unicode characters in 1M tokens; earlier models fit about 750K words. The same text now costs about a third more tokens. [S21]

### Assessment

[inference] 400K is a reasonable default unit for Claude Code today, because it equals the default compaction point on 1M models. It is a ceiling, not a target: work beyond it is summarized by automatic compaction, which the owner wants to avoid. Advertised windows are now similar across vendors (about 1M), while effective quality depends on absolute token count (RULER and NoLiMa find losses at 32K; HumanLayer moved to an absolute 100K mark). A share of the model's window would therefore change the budget by 5x when a project moves from a 200K model to a 1M model, with no matching change in reasoning quality. Use absolute tokens for the story estimate. Keep the session ceiling as one project setting, so that a project on a 200K model or a stricter harness can lower it. Record the model, because tokenizers change token counts for the same text.

## 6. Estimating a story's cost before execution

### Evidence

- [official] Bai et al., "How Do AI Agents Spend Your Money?" (arXiv 2604.22750, v3 2026-10-02; not peer reviewed): agentic coding uses "1000x more tokens than code reasoning and code chat"; input tokens drive cost; "runs on the same task can differ by up to 30x in total tokens"; accuracy "often peaks at intermediate cost"; models predict their own usage with "weak-to-moderate correlations, up to 0.39" and "systematically underestimate real token costs". [S20] These are cumulative billed tokens across turns, not peak window occupancy.
- [official · summary only] SWE-Pruner (arXiv 2601.16746): pruning read context gave "23-54% token reduction" on SWE-Bench Verified "while even improving success rates". [S25]
- [official] Claude Code's illustrative session: fixed overhead about 7.9K tokens before the first prompt; file reads of 1.1K–2.4K tokens each; a search 600; edits 400–600; `npm test` output 1,200; total 22,225 tokens before compaction. The page says the numbers are illustrative. [S19]
- [official] HumanLayer: swallow passing test output, print only failures, use fail-fast flags, and avoid `head`/`tail` truncation that forces reruns. [S14]
- [official] Claude API docs: thinking, tool results and tool definitions all count toward the window, and the token counting API can estimate a request before sending it. [S10]

### Assessment

[inference] No published heuristic predicts a coding story's peak context from its description. A planner can still build a rough estimate from parts:

```text
peak ≈ fixed overhead
     + Σ size of files to read (tokens ≈ characters / 2.5 on the current Claude tokenizer; code ratio not verified)
     + searches and exploration (allow 20–50% of the read total)
     + edits (≈ 2 × changed lines' text: old and new strings)
     + verification output × expected runs (after output filtering)
     + reasoning and messages (allow about the same as edits plus verification)
     + handoff
```

Because models underestimate and runs vary widely, use the estimate to place a story in a band, not to predict a number:

| Band | Planned peak | Meaning                                 |
| ---- | ------------ | --------------------------------------- |
| S    | ≤ 50K        | One session with room for other stories |
| M    | ≤ 100K       | One session                             |
| L    | ≤ 200K       | One session at the planned peak         |
| XL   | > 200K       | Needs a handoff or a split              |

Calibrate the bands from actual runs: record each story's measured peak (`/context`, the `usage` field or the status line) and its session count, and compare with the estimate.

## Not verified

- The exact onset of a "dumb zone" for current models. HumanLayer's numbers were measured informally on 2025–2026 Claude models; no controlled study for Opus 5.5 or Fable 5.2 was found.
- Whether current models (Opus 5.5 and later) still lose understanding at a planned handoff. The 2026-03-24 Anthropic post suggests later models need fewer resets, but it did not measure drift.
- The effective context window in the Codex CLI for current OpenAI models. Community reports mention about 258K for GPT-5.6 Sol; the official changelog pages read did not state a value.
- The tokens-per-character ratio for source code on the current Claude tokenizer. The official ratio covers Unicode text in general.
- The budget shares and bands in sections 4 and 6. They are proposals with no source.
- The text of Horthy's AI Engineer 2025 talk, which was not watched.

## Sources

All accessed 2026-12-02.

- [S1] Kieran Klaassen, "My AI Had Already Fixed the Code Before I Saw It", Every, 2025-08-18: <https://every.to/source-code/my-ai-had-already-fixed-the-code-before-i-saw-it>. Origin and definition of "compounding engineering".
- [S2] Every, "Compound Engineering" guide, undated: <https://every.to/guides/compound-engineering>. The loop, the 80/20 split, plans and handoff between people.
- [S3] Kieran Klaassen, "Compound Engineering: The Definitive Guide", Every, 2026-02-09: <https://every.to/p/compound-engineering-the-definitive-guide>. No context-window content.
- [S4] EveryInc/compound-engineering-plugin, `main` at `2346bcd68bb2958fc6404e894ecf1f98ceb44e45` (2026-12-01): <https://github.com/EveryInc/compound-engineering-plugin>. Files read: `README.md`, `skills/ce-plan/references/structure.md`, `skills/ce-work/references/execution-strategy.md`, `skills/ce-handoff/SKILL.md`, `skills/ce-handoff/references/create.md`.
- [S5] Kelly Hong, Anton Troynikov, Jeff Huber, "Context Rot: How Increasing Input Tokens Impacts LLM Performance", Chroma, 2025-07-14: <https://www.trychroma.com/research/context-rot>.
- [S6] Nelson F. Liu et al., "Lost in the Middle: How Language Models Use Long Contexts", TACL, 2023: <https://arxiv.org/abs/2307.03172>.
- [S7] Cheng-Ping Hsieh et al., "RULER: What's the Real Context Size of Your Long-Context Language Models?", COLM 2024: <https://arxiv.org/abs/2404.06654>.
- [S8] Ali Modarressi et al., "NoLiMa: Long-Context Evaluation Beyond Literal Matching", ICML 2025: <https://arxiv.org/abs/2502.05167>.
- [S9] Anthropic Applied AI team, "Effective context engineering for AI agents", 2025-09-29: <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>.
- [S10] Claude API docs, "Context windows": <https://platform.claude.com/docs/en/build-with-claude/context-windows>. Context rot, sizes, thinking blocks in context, context awareness.
- [S11] Claude API docs, "Compaction overview": <https://platform.claude.com/docs/en/build-with-claude/compaction>.
- [S12] Claude Code docs, "Best practices for Claude Code": <https://code.claude.com/docs/en/best-practices>. Old advice table, `/clear`, `/compact`, fresh session after a spec.
- [S13] Dex Horthy, "Advanced Context Engineering for Coding Agents", HumanLayer, 2025-08-29: <https://www.humanlayer.com/blog/advanced-context-engineering>; same text at <https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md>.
- [S14] Dex Horthy, "Context-Efficient Backpressure for Coding Agents", HumanLayer, 2025-12-09: <https://humanlayer.dev/blog/context-efficient-backpressure>.
- [S15] Kyle, "Long-Context Isn't the Answer", HumanLayer, 2026-03-23: <https://humanlayer.dev/blog/long-context-isnt-the-answer>.
- [S16] Prithvi Rajasekaran, "Harness design for long-running application development", Anthropic, 2026-03-24: <https://www.anthropic.com/engineering/harness-design-long-running-apps>.
- [S17] Claude API docs, "Prompting best practices", section "Long-horizon reasoning and state tracking": <https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices>.
- [S18] Justin Young, "Effective harnesses for long-running agents", Anthropic, 2025-11-26: <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents>.
- [S19] Claude Code docs, "Explore the context window": <https://code.claude.com/docs/en/context-window>. Example token counts and what survives compaction.
- [S20] Longju Bai et al., "How Do AI Agents Spend Your Money? Analyzing and Predicting Token Consumption in Agentic Coding Tasks", arXiv 2604.22750 v3, 2026-10-02: <https://arxiv.org/abs/2604.22750>.
- [S21] Claude API docs, "Models overview": <https://platform.claude.com/docs/en/about-claude/models/overview>. Windows, output limits, tokenizer ratio.
- [S22] Claude Code docs, "Model configuration", sections "Context window and auto-compaction" and "Compaction near 400K on a 1M model": <https://code.claude.com/docs/en/model-config>.
- [S23] OpenAI API docs, "Models" and "GPT-6.2 Astra" (raw Markdown): <https://developers.openai.com/api/docs/models.md>, <https://developers.openai.com/api/docs/models/gpt-6.2-astra.md>.
- [S24] Google AI Studio docs, "Models" (raw Markdown): <https://aistudio.google.com/docs/models.md>.
- [S25] Yuhang Wang et al., "SWE-Pruner: Self-Adaptive Context Pruning for Coding Agents", arXiv 2601.16746 v4: <https://arxiv.org/abs/2601.16746>.

## Implications for to-epic

Owner decision, 2026-12-02: the owner judged the proposals below too strict and chose defaults from earlier projects that used a 1M-token window. One context window (CW) is the session limit, a project setting with a default of 400K. One CW is about 20% plan, 40% work, 20% review and verification, 5% handoff, and the rest reserve. Story sizes: S at most 1 CW, M 1–2, L 2–4, XL 4–6; more than 6 CW must be split. The owner called these case-based numbers, so `to-epic` uses them as defaults that a project can change and calibrate. The proposals below remain as evidence for that calibration.

All items below are proposals [inference].

- **Unit.** Record each story's expected cost as absolute tokens of **peak working context** in one session, not as billed tokens and not as a share of the model's window. Keep a project setting for the session ceiling, default 400K (Claude Code's default compaction point on 1M models).
- **Budget shares.** Plan each session to peak at about 200K: fixed overhead about 5%, reading 15–20%, execution and verification 25–30%, handoff 1–2%, and about 50% headroom. The headroom absorbs estimate error; the handoff itself is small.
- **Split threshold.** A story estimated at band L (≤ 200K) runs in one session. A story estimated above 200K but within two sessions may run with one planned handoff at a verified step. A story estimated at more than two sessions must be split. Do not split below band S unless the parts are independent, because each fresh session pays its reading cost again.
- **What a story records.** Its band and estimated peak; the files and documents to read, with sizes; the expected verification commands and their output filtering; the planned handoff point, if any; the model and ceiling assumed. After execution, record the measured peak and session count for calibration.
- **Handoff content** for a two-session story: goal and intent with decision sources, approach and rejected paths, per-item state, current failure, verification results, pointers to files and commits, next step. Keep structured state in a machine-checkable file and commit at each verified step.
- **Open questions for the owner.**
  1. Is 200K (half of 400K) the right planned peak, or should the project start stricter, near HumanLayer's 100K mark, and relax after calibration?
  2. Is "few context windows" one session with at most one planned handoff, or more?
  3. Should to-epic estimate cost itself, or only check that a ticket-splitting step supplied an estimate and band?
  4. Where should measured actuals live so that later epics can calibrate the bands: in the story, the epic or a project record?
  5. Does the cost rule apply only to Claude Code, or must it also work for harnesses with smaller effective windows?
