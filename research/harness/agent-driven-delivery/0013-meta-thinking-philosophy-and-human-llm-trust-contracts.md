# Research: Meta Thinking philosophy and rapid Human-LLM Trust Contracts for intent-modeling

Date: 2026-12-08. Subject: Which high-order philosophical and cognitive frameworks from our Meta Thinking research, and which primary Human-AI trust calibration methodologies, transfer cleanly into concrete behavioral patterns and a Trust Contract protocol for `intent-modeling`? Context: informs revisions to [`incubator/intent-modeling/candidate/intent-modeling/SKILL.md`](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md) and its design anchor [`0002-an-intent-model-anchors-the-harness-skills.md`](./0002-an-intent-model-anchors-the-harness-skills.md).

Conclusion: [inference] `intent-modeling` should not import philosophical taxonomies or turn elicitation into a heavy interrogation. Instead, it should operationalize six transferable mechanisms from our **Meta Thinking** research (bounded/resource-rational stopping, preference construction via concrete contrasts, Popperian falsifiability, maieutic/Socratic assumption testing, mixed-initiative interruption budgeting, and external verification over self-critique) alongside four empirical Human-LLM trust-calibration moves (provenance-tagged grounding playback, first-person uncertainty signaling, low-verification-cost forcing on consequential choices, and structured trust repair after errors). Together these form a lightweight **Trust Contract**—a working behavioral agreement on scope, epistemic status, verification cost, and decision authority—that lets humans calibrate reliance quickly without interrogation fatigue.

Confidence markers follow the [research template](../../../knowledge/harness/templates/research-note-template.md):

- **[official]**: the relevant part of repository primary documents or previously read primary papers (as documented in local research records) was read directly.
- **[official · summary only]**: only an abstract or author overview was read in the cited local record.
- **[secondhand]**: a search-result summary of an external primary paper was read in this session; the full paper PDF/HTML was not opened directly.
- **[inference]**: project-specific synthesis or design judgment, not yet validated in live trials.
- **[measured]**: the result of a command or experiment run on the stated date (none run in this note).

## Overview

| Question                                                                               | Recommendation                                                                                                                                                                                                  | Strength of evidence                                                                    | Confidence   |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------ |
| 1. Which Meta Thinking frameworks transfer cleanly to `intent-modeling`?               | Transfer six decision-changing mechanisms (resource-rational stopping, preference construction, falsifiability, maieutic testing, mixed-initiative, tool verification); exclude fixed philosophical hierarchies | Medium: grounded in local primary research notes [R1]–[R3] and philosophy summaries     | [inference]  |
| 2. Where is the boundary between `intent-modeling` and `meta-thinking`?                | `intent-modeling` owns routine request-to-outcome alignment and Trust Contracts; `meta-thinking` owns infrequent stall diagnosis and reasoning-mode selection                                                   | Medium: derived from confirmed repo direction in `meta-thinking-guidance.md` and `0002` | [inference]  |
| 3. How can humans rapidly calibrate trust with an LLM without over- or under-reliance? | Combine Clark & Brennan grounding, Lee & See process/purpose transparency, first-person uncertainty cues, low-cost verification, and explicit trust repair                                                      | Medium–Strong: consistent across HCI/XAI/FAccT literature; live skill effect untested   | [secondhand] |
| 4. What Trust Contract protocol fits `intent-modeling` without interrogation fatigue?  | Embed four low-friction moves (Provenance Playback, Falsifiable Commitment, Selective Forcing, Structured Repair) into existing Steps 1–4 of `SKILL.md`                                                         | Weak–Medium: design synthesis requiring evaluation against baseline `intent-modeling`   | [inference]  |

## 1. Transferable philosophical and cognitive frameworks from Meta Thinking

### Evidence

Local repository primary records establish six core cognitive and philosophical mechanisms while explicitly rejecting decorative theory naming ("Avoid philosophical decoration: mappings need a real mechanistic relationship, not names attached to AI patterns to sound profound" [official, R0]).

1. **Rational metareasoning and bounded rationality (costly thinking and satisficing):**
   - [official · summary only, R1] Russell's overview of rational metareasoning frames computation as an action chosen for its expected improvement to the next real-world decision, noting that exact metalevel optimization can be harder than the base task.
   - [official, R1] Lieder and Griffiths's resource-rational analysis models cognitive strategies under finite resources, environment structure, and goals.
   - [secondhand] The Stanford Encyclopedia of Philosophy entry on _Bounded Rationality_ summarizes Herbert Simon's framework: under time, information, and cognitive limits, agents _satisfice_—stopping when an option meets an adequacy threshold rather than computing a global optimum. [E1]
   - [official, Guidance] `meta-thinking-guidance.md` translates this into stopping conditions: end meta-level inquiry once key constraints are met, further information is unlikely to change the next action, budget is spent, or a cheaper reversible test exists.

2. **Preference construction during dialogue:**
   - [official, R3] Slovic's _The Construction of Preference_ (1995) shows that preferences frequently form during expression and depend on elicitation framing and comparison context rather than existing as pre-formed, static answers.
   - [official, 0002] `0002` applies this directly to intent elicitation: a short "yes" to a recommended answer is weak evidence when the user is unsure; concrete contrasts, examples, consequences, or small prototypes reveal actual preferences.

3. **Fallibilism and falsifiable conjecture (Popperian critical rationalism):**
   - [secondhand] The Stanford Encyclopedia of Philosophy entry on _Karl Popper_ identifies fallibilism as the core principle of critical rationalism: knowledge advances not by seeking confirmation, but by exposing conjectures to targeted refutation and eliminating falsified hypotheses. [E2]
   - [official, Guidance & R2] `meta-thinking-guidance.md` requires distinguishing observations, causal hypotheses, and supported explanations, retaining counterexamples to revise stale generalizations, and never treating an unverified diagnosis as a root cause.

4. **Socratic / Maieutic inquiry and epistemic humility:**
   - [official, R0 & R3] The exploratory draft positions Socratic interaction and Unknown Discovery as exposing hidden assumptions and turning unknown unknowns into known unknowns, while R3 warns that reflection must not default to blaming the user's thinking when agent misunderstanding, missing facts, or tool limits explain the failure.
   - [secondhand] Danry, Pataranutaporn, Mao & Maes (CHI 2023) demonstrate that AI systems framing explanations as targeted questions (_"Don't Just Tell Me, Ask Me"_) improve human logical discernment over declarative explanations, illustrating how Socratic/maieutic questioning interrupts passive rubber-stamping and operationalizes epistemic humility by surfacing premise fragility rather than projecting omniscient fluency. [E3]

5. **Mixed-initiative timing and separation of work function from control authority:**
   - [official, R1] Horvitz's mixed-initiative principles (1999) require balancing goal uncertainty, intervention benefit, and interruption cost; users must be able to initiate or terminate interventions, and systems should reduce precision under uncertainty.
   - [official · summary only, R1] Parasuraman, Sheridan, and Wickens (2000) separate four automation functions (information acquisition, analysis, decision/action selection, implementation) across independent degrees of automation. `meta-thinking-guidance.md` uses this to separate who proposes, who verifies, and who holds decision authority.

6. **Local upward abstraction and external verification over intrinsic self-critique:**
   - [official, R2] Step-Back Prompting (ICLR 2024) shows local abstraction (extracting a principle, then returning to original constraints) can help on specific tasks but also introduces context loss and wrong principles.
   - [official, R2] Huang et al. (ICLR 2024) show intrinsic LLM self-correction without external feedback can fail or degrade reasoning, whereas CRITIC (ICLR 2024) improves accuracy by grounding revision in external tool feedback (search, execution). Vaccaro et al. (2024) show across 106 studies that human-AI teams beat humans alone on average, but do not automatically beat the better of human or AI alone—human checkpoints must specify what value they add.

### Recommendation for the project

[inference] Transfer only the **behavioral moves** that change candidate actions, information needs, or stopping conditions in `intent-modeling`. Do not expose L1–L6 labels or philosophical terminology to users.

| Framework                                                             | Core mechanism                                                               | Concrete AI behavioral move in `intent-modeling`                                                                                                                                                  | Anti-pattern prevented                                            |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Bounded rationality & rational metareasoning                          | Treat every question as a costly action; satisfice once next action is clear | **Value-of-information gate:** ask a question only if different answers would change scope, acceptance, or plan; stop immediately when no answer changes the work                                 | Interrogation fatigue; analysis paralysis                         |
| Preference construction (Slovic)                                      | Preferences emerge through comparison, not recall                            | **Concrete contrast pairs:** when intent is blurry, present 2–3 meaningfully different concrete outcomes or edge cases and ask what attracts/repels, explicitly allowing options outside the menu | Leading "yes" questions; premature lock-in of provisional choices |
| Fallibilism (Popper)                                                  | Conjectures must state what would disprove them                              | **Falsifiable playback:** end every intent playback with the single most likely misunderstanding or falsifying edge case ("What would make this plan pass every step yet still fail your goal?")  | Confirmation bias; rubber-stamped plans                           |
| Maieutic inquiry & epistemic humility                                 | Expose premise fragility and agent blind spots without blaming the user      | **Symmetrical assumption check:** inspect agent misunderstanding, codebase facts, and missing constraints before questioning user intent; label stated vs. inferred vs. unknown                   | Omniscient tone; blaming user for agent repetition                |
| Mixed-initiative & authority separation (Horvitz; Parasuraman et al.) | Separate fact acquisition from decision authority; respect interruption cost | **Fact-first, skippable escalation:** fetch codebase/doc facts autonomously; reserve user turns strictly for value/scope decisions; allow user to skip or terminate grilling at any round         | Asking users verifiable facts; coercive checklists                |
| External verification over self-critique (CRITIC; Huang et al.)       | Unchecked LLM self-review is unreliable                                      | **Evidence-backed XY check:** ground every suspected XY problem in observed code, glossary, or test evidence—never assert an XY mismatch from intuition alone                                     | Hallucinated critiques; fake "verification" theater               |

### Relation to existing constraints

Directly reinforces `0002` §3.1–3.5 (separating elicitation, intent model, and judgment; separating fact-finding from user decisions; avoiding "yes"-steering), `knowledge/meta-thinking/meta-thinking-guidance.md` (abstract only far enough to change the next action), and `GLOSSARY.md` (**Meta Thinking** must not be equated with a fixed Level 1–6 procedure).

## 2. Boundary between `intent-modeling` and `meta-thinking`

### Evidence

- [official, Guidance] `meta-thinking-guidance.md` defines **Meta Thinking** for _low-frequency, on-demand_ use across three contexts: (a) persistent stalls where the same obstacle returns without new evidence, (b) broad intent exploration where candidate goals conflict or remain unformed, and (c) designing a skill, system prompt, or agentic workflow. It also owns optional lazy user-profile experience recording.
- [official, SKILL.md & 0002] `intent-modeling` (`incubator/intent-modeling/candidate/intent-modeling/SKILL.md`) owns: (a) playing back user intent in the agent's own words, (b) testing requests for XY problems against project facts and `GLOSSARY.md`, (c) clarifying/grilling a plan or design into settled decisions, terms, and ADRs, and (d) maintaining and judging against the project's `INTENT.json` and epic intent.

### Recommendation for the project

[inference] Keep the two skills cleanly separated by **trigger, primary object, and exit condition**, with an explicit one-way escalation seam when a discussion stalls at the meta-level:

| Dimension           | `intent-modeling`                                                                                                                                                                              | `meta-thinking`                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Primary job**     | Align request, outcome, scope, terms, and Trust Contract for a concrete task, design, or project `INTENT`                                                                                      | Diagnose _why_ a collaboration is stalled or choose a reasoning/collaboration architecture for an agent/skill                      |
| **Frequency**       | Routine-to-moderate (before consequential work, on XY suspicion, on plan grilling, at epic boundaries)                                                                                         | Low-frequency, on-demand (repeated stall without new facts, paradigm/framing collapse, or agent-design requests)                   |
| **Primary object**  | Problem, outcome, boundaries, glossary terms, ADRs, `INTENT.json`, and the per-task Trust Contract                                                                                             | Framing assumptions, reasoning mode, human-AI work allocation, stopping rules, and reusable experiential patterns                  |
| **Default move**    | Short provenance-tagged playback + fact-checked XY test; escalate to clarify/grill only if uncertainty changes the plan                                                                        | One lightweight causal hypothesis + one small reversible experiment to break the stall                                             |
| **Escalation seam** | If two clarify/grill rounds loop on the same disagreement without new facts or trade-offs, step back (or hand off to `meta-thinking`) to examine framing, hidden incentives, or agent behavior | Once the framing or collaboration mode changes and progress resumes, hand concrete outcome/scope lock-in back to `intent-modeling` |

### Relation to existing constraints

Prevents scope creep and duplicate sources of truth (`AGENTS.md` and `GLOSSARY.md` **Source of truth**). Preserves `meta-thinking`'s low-frequency constraint while giving `intent-modeling` the concrete conversational mechanisms it needs daily.

## 3. Primary methodologies for rapid Human-LLM trust calibration and Trust Contracts

### Evidence

Primary HCI, Human Factors, XAI, and FAccT literature identifies why fluent LLMs break naive trust and which mechanisms reliably calibrate reliance without excessive friction:

1. **Appropriate reliance = calibration + resolution + specificity (Lee & See, 2004):**
   - [secondhand] Lee and See (_Human Factors_, 2004) define inappropriate reliance as _overtrust_ (misuse) or _distrust_ (disuse). Appropriate reliance requires three properties: **calibration** (trust matches true capability), **resolution** (trust changes proportionally with capability gradations), and **specificity** (functional specificity across sub-capabilities and temporal specificity across contexts). [E4]
   - [secondhand] Users build accurate mental models along three attributes—**Performance** (what it does / reliability), **Process** (how it works / reasoning steps), and **Purpose** (why it was designed / operational envelope)—via analytic, analogical, and affective processing. [E4]

2. **Explanations can persuade rather than calibrate (Hoffman et al., 2023; Bansal et al., 2021; Passi & Vorvoreanu, 2022/2024):**
   - [secondhand] Hoffman et al. (_Frontiers in Computer Science_, 2023) warn that subjectively satisfying ("good") explanations can inflate trust without improving mental models or joint performance; true calibration must be judged by behavioral reliance (accepting correct outputs, overriding wrong ones). [E5]
   - [secondhand] Bansal et al. (CHI 2021) found that adding AI explanations increased indiscriminate acceptance of AI recommendations—_whether right or wrong_—failing to deliver complementary team performance over confidence displays alone. [E6]
   - [secondhand] Passi & Vorvoreanu (MSR-TR-2022-12) and Passi, Dhanorkar & Vorvoreanu (MSR-TR-2024-7) synthesize ~50–60 studies showing that GenAI's fluent, authoritative prose amplifies automation bias and confirmation bias; uncalibrated explanations and poorly timed interventions can backfire. [E7][E8]

3. **Verification is a rational cost-benefit decision (Vasconcelos et al., 2023; Buçinca et al., 2021):**
   - [secondhand] Vasconcelos et al. (CSCW 2023, 5 studies, $N = 731$) show that users strategically weigh the cognitive cost of checking an explanation against the benefit of catching an error. When verification cost exceeds perceived benefit, rational users default to overreliance; explanations reduce overreliance _only when they lower the cost of verification_. [E9]
   - [official, R3; secondhand] Buçinca, Malaya & Gajos (CSCW 2021, $N = 199$) show that **cognitive forcing functions** (e.g., asking the user for an initial stance before showing AI output, on-demand AI advice, or brief deliberate friction) significantly reduce overreliance compared to standard XAI, _but_ receive worse subjective ratings and burden users if overused. [R3-S2][E10]

4. **Grounding with least collaborative effort (Clark & Brennan, 1991):**
   - [secondhand] Clark and Brennan (_Grounding in Communication_, 1991) define the **grounding criterion**—partners need mutual belief that understanding is _good enough for current purposes_, not exhaustive perfection—and the **principle of least collaborative effort**—partners minimize _combined_ effort across both parties, adapting to the constraints of the text medium (where backchannels are absent and repair is costly). [E11]

5. **Explicit first-person uncertainty signaling (Kim et al., 2024):**
   - [secondhand] Kim, Liao, Vorvoreanu, Ballard & Vaughan (ACM FAccT 2024, pre-registered $N = 404$) found that **first-person uncertainty expressions** (e.g., _"I'm not sure, but..."_) significantly reduced blind agreement with incorrect LLM answers and increased overall user accuracy, whereas impersonal framing (e.g., _"It's not clear, but..."_) produced weaker, non-significant effects. [E12]

6. **Structured trust repair after errors (de Visser et al., 2018; Tolmeijer et al., 2020):**
   - [secondhand] de Visser, Pak & Shaw (_Ergonomics_, 2018) argue that as systems shift from deterministic automation to adaptive autonomy, failures are inevitable and trigger interpersonal-style trust breaches; durable collaboration requires explicit **trust repair** (acknowledgment, causal explanation, expectation reset, and behavioral remediation). [E13]
   - [secondhand] Tolmeijer et al. (HRI 2020) classify trust-relevant failures into four types—**design**, **system**, **expectation**, and **user** failures—and match them to repair moves: transparent root-cause explanation, forewarnings of boundaries, verifiable safeguards, and concrete corrective promises rather than generic apologies. [E14]

### Recommendation for the project

[inference] Operationalize rapid trust calibration in `intent-modeling` around four evidence-backed levers:

1. **Lower verification cost (Vasconcelos et al.):** Never dump long prose rationales. Present compact, scannable claims tagged with provenance (`stated` / `inferred` / `verified-in-code` / `unknown`) so the human can spot a wrong assumption in 5 seconds.
2. **Use first-person epistemic signaling (Kim et al.):** When an inference or boundary is uncertain, phrase it in first-person operational terms (_"I inferred X from Y, and I'm not sure whether Z holds—check this before I proceed"_) rather than impersonal hedging or authoritative prose.
3. **Apply cognitive forcing selectively, not globally (Buçinca et al.; Clark & Brennan):** Reserve forcing (e.g., asking the user to pick between two concrete edge-case behaviors before revealing a full plan, or requiring explicit confirmation) _strictly_ for high-impact, hard-to-reverse, or ambiguous choices. For clear, low-risk items, satisfy the grounding criterion with minimal collaborative effort.
4. **Build trust repair into the loop (de Visser et al.; Tolmeijer et al.):** When the user corrects a playback or an implementation misses intent, do not merely apologize and rewrite. Classify the failure briefly (misread user statement vs. false codebase assumption vs. unstated boundary), state what changes in the contract, and give a checkable verification condition.

### Relation to existing constraints

Directly addresses `0002` §3.1 (weak "yes" evidence), `0002` §3.5 (four-dimension confidence gap where owner score = 0), and `GLOSSARY.md` (**Low-load proposal** and **Comprehension debt**). Note: `GLOSSARY.md` explicitly states _not_ to call **Human team in the loop** the "social contract"; **Trust Contract** here names only the lightweight, per-interaction behavioral agreement between a user and an LLM on scope, epistemic provenance, verification, and authority, and does not replace **Human team in the loop**.

## 4. Concrete Trust Contract protocol for `intent-modeling`

### Evidence

[inference] Synthesizing Sections 1–3 against the current structure of [`incubator/intent-modeling/candidate/intent-modeling/SKILL.md`](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md) (Steps 1–4: Play back, Test for an XY problem, Clarify, Grill) shows that `SKILL.md` already has strong bones (stated/inferred/unknown tags, fact-first investigation, concrete contrasts, bounded rounds of up to 3 questions). Four targeted additions turn those steps into a complete, low-fatigue **Trust Contract** without adding new workflow stages:

### Recommendation for the project

[inference] Embed the four **Trust Contract** moves directly inside the existing `SKILL.md` steps:

| Move                                                      | Where it lives in `SKILL.md`                      | Concrete agent behavior (what the user sees)                                                                                                                                                                                                                                                                                                                                                         | Trust-calibration mechanism                                                                                                    | Fatigue guard                                                                                                                            |
| --------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Provenance-Tagged Grounding Playback**               | Step 1 (`Play back`)                              | State Problem, Outcome, Boundaries, and Suggested Solution in 4–6 lines. Tag each item as **stated**, **verified** (with file/tool reference), **inferred** (using first-person uncertainty: _"I'm assuming..."_), or **unknown**. End with the single **most likely misunderstanding** or falsifying edge case.                                                                                     | Clark & Brennan grounding; Lee & See process/purpose visibility; Kim et al. first-person uncertainty; Popperian falsifiability | Satisfies grounding criterion in 1 turn; if no mismatch or material uncertainty exists, proceed without asking for a ceremonial "yes"    |
| **2. Verifiable Commitment & Authority Split**            | End of Step 1 / Step 2 (`Test for an XY problem`) | Before acting or grilling, state a 3-line **Scope & Authority Contract**: (a) _What I will do next_, (b) _What I will NOT touch / will stop and ask before changing_ (irreversible actions, scope/meaning changes), and (c) _How you can verify the result cheaply_ (concrete acceptance check or diff boundary).                                                                                    | Lee & See functional/temporal specificity; Parasuraman et al. authority separation; Vasconcelos et al. low verification cost   | Omit full contract block on trivial 1-step playbacks; keep to 3 bullets on consequential tasks                                           |
| **3. Selective Cognitive Forcing via Concrete Contrasts** | Step 3 (`Clarify`) & Step 4 (`Grill`)             | For high-stakes or ambiguous choices where the user may be forming preferences or rubber-stamping: present 2–3 **concrete behavioral contrasts** (edge cases or mini-examples) instead of yes/no confirmation questions, and explicitly note _"or tell me a third option."_ For irreversible decisions, optionally elicit the user's preferred outcome _before_ pitching the agent's recommendation. | Slovic preference construction; Buçinca et al. selective forcing; Bansal et al. anti-persuasion                                | Cap at 3 ready questions per round; never ask facts the agent can verify in code/docs; allow user to say "use your defaults and proceed" |
| **4. Structured Trust Repair on Mismatch**                | Any step after user correction or failed check    | When corrected: (1) acknowledge _what_ was wrong in 1 line (misread intent vs. wrong codebase fact vs. unstated boundary), (2) replay **only** the corrected part of the contract, and (3) state the concrete check that prevents the same miss downstream. Do not over-apologize or re-interrogate settled points.                                                                                  | de Visser et al. trust repair; Tolmeijer et al. failure-typed mitigation; Clark & Brennan least collaborative effort           | Repair is delta-only; prevents resetting the conversation or triggering defensive verbosity                                              |

#### Minimal evaluation checks before adopting in `intent-modeling`

[inference] Before promoting these changes beyond `incubator/intent-modeling`, test them against the current `SKILL.md` baseline using the repository's skill evaluation flow (`npm run skill:check` and controlled conversation cases):

1. **False-agreement resistance:** On cases with a planted subtle misconception in the agent's playback, measure whether provenance tags + first-person uncertainty + falsifying edge case increase user/evaluator error detection compared to fluent unmarked summaries.
2. **Interrogation fatigue / burden:** Track total user turns, questions asked that did not change the plan (target: 0), and whether clear/routine tasks bypass multi-round questioning.
3. **Repair efficiency:** After a deliberate mid-dialogue correction, verify the agent replays only the delta and updates its scope/authority commitment without re-asking settled questions.

### Relation to existing constraints

Fits directly into [`incubator/intent-modeling/candidate/intent-modeling/SKILL.md`](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md) without creating new files, new glossary collisions, or a new runtime checklist. Respects `docs/HARNESS.md` (Skill Quality Governance: effectiveness and efficiency must be evaluated against a baseline, not assumed from theory).

## Not verified

- Full PDFs/HTML of external papers [E1]–[E14] were not opened directly in this session; claims marked `[secondhand]` rely on search-result summaries (whereas local repo records [R1]–[R3] retain their documented `[official]` / `[official · summary only]` reading scopes for Russell 1991, Lieder & Griffiths 2020, Horvitz 1999, Parasuraman et al. 2000, Slovic 1995, Buçinca et al. 2021, Step-Back, Huang et al. 2024, CRITIC, and Vaccaro et al. 2024).
- No controlled human-subject or LLM evaluation has yet tested whether adding the 4-move Trust Contract protocol to `intent-modeling` improves intent accuracy or reduces overreliance relative to the current `SKILL.md` baseline.
- Exact thresholds for when `intent-modeling` should escalate a looping discussion to `meta-thinking` (e.g., "two rounds without new facts") are heuristic proposals, not empirically validated cutoffs.
- Whether eliciting a user's stance _before_ showing an agent recommendation reduces automation bias in software-engineering intent modeling (as in Buçinca et al.'s nutrition/decision tasks) without unacceptable friction remains unverified in this project.

## Decisions for the owner

- **Terminology:** Confirm whether **Trust Contract** should remain an informal behavioral phrase inside `intent-modeling` or be considered for `GLOSSARY.md` (keeping it distinct from **Human team in the loop**).
- **Default forcing level in `Grill`:** Decide whether Step 4 (`Grill`) should keep recommending an answer on every question by default (lower effort, higher steering risk) or withhold the recommendation on irreversible/high-risk choices until the user states an initial preference (stronger calibration, higher friction).

## Sources

### Local repository primary sources (read directly on 2026-12-08)

- [R0 — Exploratory draft](../../../research/human-ai-interaction/meta-thinking/meta-ai-thinking-working-draft-2026-10-25.md): initial Meta Thinking vision, L1–L6 working hypotheses, and anti-decoration principle.
- [R1 — Computational, collaboration, and automation foundations](../../../research/human-ai-interaction/meta-thinking/metareasoning-foundations-2026-10-25.md): rational metareasoning (Russell), resource-rational analysis (Lieder & Griffiths), mixed-initiative UI (Horvitz), and automation functions/levels (Parasuraman et al.).
- [R2 — Evidence boundaries for abstraction, critique, and collaboration](../../../research/human-ai-interaction/meta-thinking/interaction-evidence-and-evaluation-2026-10-25.md): Step-Back Prompting, intrinsic self-correction limits (Huang et al.), tool-verified CRITIC, and human-AI synergy meta-analysis (Vaccaro et al.).
- [R3 — Lightweight intervention and intent exploration](../../../research/human-ai-interaction/meta-thinking/lightweight-intervention-2026-10-25.md): preference construction (Slovic 1995), cognitive forcing burden trade-off (Buçinca et al. 2021 [R3-S2]), and progressive disclosure in Agent Skills.
- [Guidance — Meta Thinking guidance](../../../knowledge/meta-thinking/meta-thinking-guidance.md): confirmed low-frequency direction, stopping conditions, and knowledge index.
- [0002 — An intent model anchors the harness skills](./0002-an-intent-model-anchors-the-harness-skills.md): design anchor for `intent-modeling`, XY cross-checks, and judgment evidence rules.
- [SKILL.md — intent-modeling candidate](../../../incubator/intent-modeling/candidate/intent-modeling/SKILL.md): current Steps 1–4 (`Play back`, `Test for an XY problem`, `Clarify`, `Grill`).
- [GLOSSARY.md](../../../GLOSSARY.md): canonical repository terminology, including **Meta Thinking**, **Low-load proposal**, **Comprehension debt**, and **Human team in the loop**.

### External literature (search-result summaries reviewed on 2026-12-08; marked `[secondhand]` in text)

- [E1 — Stanford Encyclopedia of Philosophy: Bounded Rationality](https://plato.stanford.edu/entries/bounded-rationality/): Herbert Simon's bounded rationality and satisficing under cognitive, time, and information constraints.
- [E2 — Stanford Encyclopedia of Philosophy: Karl Popper](https://plato.stanford.edu/entries/popper/): fallibilism, critical rationalism, and progress through conjecture and refutation.
- [E3 — Danry, Pataranutaporn, Mao & Maes (2023), CHI 2023, DOI 10.1145/3544548.3580672](https://doi.org/10.1145/3544548.3580672): _Don't Just Tell Me, Ask Me: AI Systems that Intelligently Frame Explanations as Questions Improve Human Logical Discernment Accuracy over Causal AI explanations_.
- [E4 — Lee & See (2004), _Human Factors_, DOI 10.1518/hfes.46.1.50_30392](https://doi.org/10.1518/hfes.46.1.50_30392): _Trust in Automation: Designing for Appropriate Reliance_ — calibration, resolution, specificity, and performance/process/purpose.
- [E5 — Hoffman, Mueller, Klein & Litman (2023), _Frontiers in Computer Science_ 5:1096257](https://doi.org/10.3389/fcomp.2023.1096257): _Measures for explainable AI_ — trust calibration, behavioral reliance, and the persuasion pitfall of fluent explanations.
- [E6 — Bansal et al. (2021), CHI 2021, DOI 10.1145/3411764.3445717 / arXiv:2006.14779](https://arxiv.org/abs/2006.14779): _Does the Whole Exceed its Parts?_ — AI explanations increasing indiscriminate acceptance rather than complementary team performance.
- [E7 — Passi & Vorvoreanu (2022), Microsoft Research MSR-TR-2022-12](https://www.microsoft.com/en-us/research/publication/overreliance-on-ai-literature-review/): _Overreliance on AI: Literature Review_ — antecedents, mechanisms, and mitigation limits across ~60 studies.
- [E8 — Passi, Dhanorkar & Vorvoreanu (2024), Microsoft Research MSR-TR-2024-7](https://www.microsoft.com/en-us/research/publication/appropriate-reliance-on-generative-ai-research-synthesis/): _Appropriate Reliance on Generative AI: Research Synthesis_ — GenAI-specific overreliance drivers, uncertainty cues, and backfire risks.
- [E9 — Vasconcelos et al. (2023), PACM HCI / CSCW, DOI 10.1145/3579605 / arXiv:2212.06823](https://arxiv.org/abs/2212.06823): _Explanations Can Reduce Overreliance on AI Systems During Decision-Making_ — rational cost-benefit framework of verification effort.
- [E10 — Buçinca, Malaya & Gajos (2021), PACM HCI / CSCW, arXiv:2102.09692](https://arxiv.org/abs/2102.09692): _To Trust or to Think: Cognitive Forcing Functions Can Reduce Overreliance on AI in AI-assisted Decision-making_ (also read directly in [R3-S2]).
- [E11 — Clark & Brennan (1991), _Perspectives on Socially Shared Cognition_](https://doi.org/10.1037/10096-006): _Grounding in Communication_ — common ground, grounding criterion, and principle of least collaborative effort.
- [E12 — Kim, Liao, Vorvoreanu, Ballard & Vaughan (2024), ACM FAccT 2024, DOI 10.1145/3630106.3658941 / arXiv:2405.00623](https://arxiv.org/abs/2405.00623): _"I'm Not Sure, But...": Examining the Impact of Large Language Models' Uncertainty Expression on User Reliance and Trust_.
- [E13 — de Visser, Pak & Shaw (2018), _Ergonomics_, DOI 10.1080/00140139.2018.1457725](https://doi.org/10.1080/00140139.2018.1457725): _From "Automation" to "Autonomy": The Importance of Trust Repair in Human–Machine Interaction_.
- [E14 — Tolmeijer et al. (2020), ACM/IEEE HRI 2020, DOI 10.1145/3319502.3374793](https://doi.org/10.1145/3319502.3374793): _Taxonomy of Trust-Relevant Failures and Mitigation Strategies_.
