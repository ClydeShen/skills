# Research: established methods for a signal-driven, self-improving harness loop

Date: 2026-12-05. Subject: is there an established algorithm, architecture or method that fits the `harness` skill's feedback loop (capture, classify, choose prevention, red-green proof, human approval, monitor, prune), and what does it teach? Context: setup, doctor and retro are triggered by humans at random times and in any order, so the loop advances through shared persistent state (`harness/lessons.md`, the rule registry, the decision trail). Every action may record findings from fixed signals; none may trigger another action or apply a change without human approval. The note feeds the design of the `harness` skill.

Confidence markers:

- **[official]**: the relevant part of the primary page or paper was read (2026-12-05).
- **[official · summary only]**: only an abstract or overview was read.
- **[secondhand]**: a third-party description or search summary; not traced to the primary source.
- **[inference]**: the author's judgment.

## Overview

| Method                              | Fit as backbone | Strength of evidence | Confidence                |
| ----------------------------------- | --------------- | -------------------- | ------------------------- |
| ACE (generator, reflector, curator) | Strong (data)   | medium               | [official]                |
| MAPE-K                              | Strong (loop)   | medium               | [secondhand]              |
| Accepted-review rule ratchet        | Strong (data)   | weak                 | [official]                |
| Blackboard                          | Medium          | weak                 | [secondhand]              |
| Case-based reasoning                | Medium          | weak                 | [secondhand]              |
| Control charts, jidoka              | Medium          | medium               | [official] (NIST, Toyota) |
| SRE postmortems                     | Medium          | medium               | [official]                |
| Double-loop learning                | Medium          | weak                 | [secondhand]              |
| Reflexion, Voyager, Dynamic Cheat.  | Weak            | weak                 | [official · summary only] |
| Production systems (ECA)            | Weak            | none read            | [inference], not verified |

## 1. Method by method

### ACE, Agentic Context Engineering (Zhang et al. 2025)

- **Mechanism.** A generator produces trajectories, a reflector distills insights from successes and errors, and a curator turns them into compact delta entries merged into the context. The context is itemized bullets, each with a unique ID and helpful/harmful counters. New insights are appended, existing bullets are updated in place, and a deduplication step prunes redundancy by embedding similarity, after each delta or lazily when the window fills. [official] <https://arxiv.org/html/2510.04618>
- **Documented failure modes.** Context collapse: in an AppWorld case study where Dynamic Cheatsheet fully rewrote the context at each step, one rewrite shrank an 18,282-token context to 122 tokens in one step and accuracy fell from 66.7 to 57.1, below the 63.7 no-adaptation baseline. Brevity bias: optimization drifts to short generic instructions. [official] same page.
- **Fit.** Rule registry = bullet store; reflector = classify step; curator = the retro action; counters = "last fired" and recurrence. Delta-only edits map to "never rewrite `lessons.md` or the registry wholesale".
- **Lesson.** Edit by item ID with small deltas; keep a per-item usage signal; deduplicate before adding.
- **Risk.** The loop is fully automatic and the page does not mention human approval; it also relies on execution signals and degrades without reliable feedback. It grows contexts; it has no first-class prune against evidence of non-use. A weak reflector writes noisy bullets. [official] same page. The first 100,000 of about 130,800 characters were read.

### Accepted-review rule ratchet (arXiv 2607.13091)

- **Mechanism.** Version-controlled instruction files; a rule is added only when the engineer who receives a review comment accepts it as a generalizable mistake. Each rule has ID, category, trigger origin, scope, constraint, rationale, a checklist mapping, a date and a text trace to the originating review comment ("Traced To"; the paper does not say it is a link). The set of self-detectable error classes grows monotonically. [official] title "Self-Improving AI Coding Agents Through Accumulated Behavioral Rules: A Closed-Loop Framework", sections II-A, II-B, II-D and V-B checked 2026-12-05. <https://arxiv.org/html/2607.13091>
- **Fit.** Closest match to the registry (rule, why, origin lesson). The registry should store origin as a link, which the paper does not require. Human acceptance is the effect gate, as in our design.
- **Lesson.** Sharpen a rule in place under its ID when it proves too broad or narrow; resolve conflicts with a scope qualifier.
- **Risk.** Rules are "rarely removed": no prune. Evidence is one team over about four weeks, with no control group, and the authors state that bad rules would amplify errors. The paper is dated 2607, so verify it is the version cited before relying on numbers.

### MAPE-K (Kephart and Chess 2003, IBM)

- **Mechanism.** An autonomic manager monitors a managed resource through sensors, analyzes, plans and executes through effectors, all four phases reading and writing a shared knowledge base. [secondhand] <https://arxiv.org/pdf/1505.00903>, a 2015 paper that credits Kephart and Chess. The primary article was not opened.
- **Fit.** Monitor = signal detection in every action; analyze = classify; plan = choose prevention (ladder); execute = apply the approved change; knowledge = lessons, registry, trail. The shared knowledge base is what lets actions run in any order.
- **Lesson.** Phases need not run as one process; they only need a durable knowledge base. Make the execute step a separate, gated step.
- **Risk.** The original aims at autonomous operation; our execute step is always human-approved. Not verified: what the primary text says about administrator policy.

### Blackboard architecture (Nii 1986, Hearsay-II)

- **Mechanism.** Independent knowledge sources read and write a shared blackboard; a control component picks which source acts next, opportunistically. [secondhand] The AAAI pages confirm the two-part 1986 article and, per a 1989 workshop report, that the blackboard database and knowledge sources are the essential components. <https://ojs.aaai.org/index.php/aimagazine/article/view/537>, <https://ojs.aaai.org/index.php/aimagazine/article/view/732/650>. The page text itself was blocked; the control component's role is [inference].
- **Fit.** The three actions are knowledge sources, the harness files are the blackboard, and the human is the control component.
- **Lesson.** Sources never call each other and agree only on blackboard entry formats; the human scheduler removes the need for a software control loop.
- **Risk.** Classic blackboards need a control strategy for conflicting contributions; here conflicts must be resolved by merge rules in the data (see design rule 2).

### Case-based reasoning, 4R cycle (Aamodt and Plaza 1994)

- **Mechanism.** Retrieve similar past cases, reuse their solution, revise it against the new situation, retain the result as a new case. [secondhand] The bibliographic record and a later review credit the paper with the cycle; the paper's text was not readable (PDF stream). <https://www.doi.org/10.3233/AIC-1994-7104>. Details such as case deletion and the utility problem are from the fetch tool's paraphrase of general knowledge; not verified.
- **Fit.** A new lesson is a case; "retrieve" means checking whether an existing rule or a past lesson already covers it before proposing a new rule.
- **Lesson.** Retrieval comes first: search the registry and the closed lessons before every new rule.
- **Risk.** Cases accumulate and retrieval degrades unless cases are forgotten; the cycle does not itself define pruning. Not verified.

### Double-loop learning (Argyris and Schön)

- **Mechanism.** Single-loop corrects errors within the existing rules. Double-loop questions the governing assumptions, such as the thermostat asking why it is set to 69 degrees. [secondhand] <https://en.wikipedia.org/wiki/Double-loop_learning>
- **Fit.** The ladder's top rungs (remove complexity, change structure) are double-loop moves; adding a text rule is single-loop. Prune asks whether a rule's reason still holds.
- **Lesson.** When the same class recurs after a rule exists, question the rule's premise instead of adding a second rule.
- **Risk.** A framing, not an algorithm; it gives no trigger.

### Statistical process control, jidoka, poka-yoke, 5 whys

- **Mechanism.** A control chart plots a measure against a center line and control limits; a point outside the limits means "we would be searching for an assignable cause", while in-control variation is chance. [official] <https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm>. Jidoka stops work when an abnormality appears so a defect does not flow on, and building it starts with doing the work by hand and then designing the check into the machine. [official] <https://global.toyota/en/company/vision-and-philosophy/production-system/>. That page does not mention 5 whys or root-cause method. Shewhart's and Deming's own texts, poka-yoke and 5 whys were not read; not verified. The common-cause vs special-cause terms are [inference] from general knowledge.
- **Fit.** Special cause = a signal worth a finding (a check starts failing, a ratchet baseline moves); common cause = background noise to leave alone. Jidoka = the ladder's "automated check" rung with the stop in the check. A rule that never fires is a signal of an unused control.
- **Lesson.** Define "real" by a threshold set before the event and judge it against the baseline, not by one event. Do not adjust on single points.
- **Risk.** Counts are tiny in a single repository, so there are no statistical limits; thresholds are rules of thumb. The overadjustment (tampering) warning is not in the NIST page; not verified.

### SRE blameless postmortems

- **Mechanism.** Objective triggers are set before the incident; the postmortem names contributing causes without blaming a person; review checks that the action plan is appropriate and that the fixes have suitable priority; finished postmortems enter a searchable repository. The chapter warns that "an unreviewed postmortem might as well never have existed" and that postmortems cost effort, so teams choose deliberately when to write one. [official] <https://sre.google/sre-book/postmortem-culture/>. The page does not describe tracking of action items to completion.
- **Fit.** Lesson capture with fixed triggers; retro as the review session; the open-lessons file as the repository.
- **Lesson.** Pre-define what triggers a finding, and a lesson without a reviewed action does not count as learning.
- **Risk.** Aimed at human teams and incidents; it offers no prune or evidence-of-effect step.

### Reflexion, Voyager, Dynamic Cheatsheet

- **Mechanism.** Reflexion stores verbal reflections on task feedback in an episodic memory buffer, without weight updates (91% pass@1 on HumanEval in the abstract). [official · summary only] <https://arxiv.org/abs/2303.11366>. Voyager keeps a growing library of executable skills, refined by environment feedback, execution errors and self-verification. [official · summary only] <https://arxiv.org/abs/2305.16291>. Dynamic Cheatsheet gives a black-box model persistent, self-curated memory of concise transferable snippets, with no labels or human feedback. [official · summary only] <https://arxiv.org/abs/2504.07952>
- **Fit.** Weak: they optimize task performance inside one run or benchmark, while our loop curates durable project rules. Voyager's lesson is that stored items are verified by execution before they enter the library; this matches red-green proof.
- **Risk.** Only abstracts were read: failure modes and limits are not verified.

### Production systems (event-condition-action rules)

Not searched. [inference] Signals as events, thresholds as conditions and "record a finding" as the only action fit the discovery step; the pattern adds no lessons beyond MAPE-K's monitor step. Dropped as a backbone. Not verified.

### Other comparable work

- Practitioner article on keeping an agent setup true: checks each rule against the code it describes ("Age alone is not staleness"), and reports that memory verified by running tests helped on four of five agents while 11 of 12 self-built memory combinations failed to beat no memory. [secondhand] <https://dev.to/emeraldleaf/what-keeps-an-agent-setup-true-2ggp>. It also reports that GitHub Copilot Memory deletes facts unused for 28 days and checks citations against the current branch; this is a third-party account, not verified against GitHub.

## 2. Synthesis

**Backbone.** [inference] Use MAPE-K as the loop model, with the knowledge base as the only coupling between the actions. Use an ACE-style curated registry, plus the review-ratchet schema for origin and evidence, as the data model. Blackboard supplies the coordination rationale (independent sources, human as control), and SPC and SRE supply the "real vs noise" and trigger rules. Add what none of them has: first-class prune with evidence of non-use and a human gate on every effect.

### Design rules

1. **Findings are items with IDs, updated in place.** One finding or rule per ID; edit by deltas, never rewrite `lessons.md` or the registry wholesale (ACE context collapse). A new signal that matches an existing ID increments its occurrence count and last-seen date.
2. **Retrieve before add, merge before grow.** Every capture first searches open lessons, closed lessons and the registry (CBR retrieve). A match merges as a duplicate or becomes a scope qualifier on the existing rule; only a non-match creates an ID. Two actions that record the same signal must converge on one item because they share the ID key (class plus signal), not because they coordinate.
3. **A signal is real by a pre-set threshold, not a single event.** Each fixed signal has a recorded threshold in the registry (for example, the same problem class twice, a check failing in N sessions, a baseline change). Below it, log a count and stay quiet; at or above it, open a finding (SPC special cause, SRE trigger). Record the threshold and the evidence pointer on the finding.
4. **Tie every rule to evidence both ways.** The registry row keeps the origin lesson, the red-green proof reference, the removal effect and last fired; the trail row cites the evidence (ratchet schema, `correct` pattern). A rule without proof or origin is itself a doctor finding.
5. **Prune is a signal source with the same standing as capture.** Never-fired rules, text rules now covered by a check, and rules whose premise changed are findings with the removal effect already stated. A rule's removal needs the same approval as its addition. A recurrence after a rule exists questions the rule's premise (double-loop), not stacking a second rule.
6. **Bound growth by construction.** Each rule carries a review date or expiry for exceptions; a closed lesson folds into its rule row and leaves `lessons.md`; the registry has a size budget reported by doctor. Verified items only: no rule enters without a red-green proof (Voyager-style verification).
7. **Human approval is the only effect gate; findings are inert.** Every action may append findings, counts and trail rows. Changing a rule, check, hook or text requires an approval row in the trail naming the finding ID. Nothing in an action's code path calls another action; "next step" is a finding whose state the next human-triggered action reads.
8. **Prefer the highest ladder rung and record why lower rungs were rejected.** The trail row for a prevention lists the rungs considered (remove complexity, structure, existing check, new check, text, accept) so retro can later test whether a text rule should now move up.

## Not verified

- Kephart and Chess 2003 primary text (the MAPE-K description is secondhand from a 2015 paper); an IBM architecture PDF was fetched but not readable.
- Aamodt and Plaza 1994 full text; details of retain, forgetting and the utility problem.
- Nii 1986 full text (page blocked); control-component details.
- Shewhart and Deming primary texts, poka-yoke, 5 whys, the "tampering" warning.
- Argyris and Schön primary texts; only a Wikipedia summary was read.
- Event-condition-action and production-system sources: not searched.
- ACE: the last 30,800 characters of the HTML paper (which include limitations and appendices) were not read; Reflexion, Voyager and Dynamic Cheatsheet: abstracts only.
- Reported figures from arXiv 2607.13091, Copilot Memory and the memory-verification claim are secondhand or one-team evidence.

## Decisions for the owner

- Whether threshold values (rule 3) live in the registry per signal, or as one default in the skill with a per-project override.
- Whether the registry size budget (rule 6) is a number or only a doctor warning.

## Sources

- <https://arxiv.org/html/2510.04618>: ACE paper, roles, delta updates, grow-and-refine, collapse and brevity bias.
- <https://arxiv.org/html/2607.13091>: rule ratchet from accepted review outcomes, schema and limits.
- <https://arxiv.org/abs/2303.11366>: Reflexion abstract.
- <https://arxiv.org/abs/2305.16291>: Voyager abstract.
- <https://arxiv.org/abs/2504.07952>: Dynamic Cheatsheet abstract.
- <https://sre.google/sre-book/postmortem-culture/>: SRE postmortem triggers, review, volume.
- <https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm>: NIST control chart and assignable cause.
- <https://global.toyota/en/company/vision-and-philosophy/production-system/>: Toyota jidoka.
- <https://en.wikipedia.org/wiki/Double-loop_learning>: single- and double-loop learning summary (secondary).
- <https://arxiv.org/pdf/1505.00903>: secondary description of MAPE-K, seen only as a search result.
- <https://www.doi.org/10.3233/AIC-1994-7104>: bibliographic record of the CBR paper, seen only as a search result.
- <https://ojs.aaai.org/index.php/aimagazine/article/view/537>: Nii 1986 record, seen only as a search result.
- <https://ojs.aaai.org/index.php/aimagazine/article/view/732/650>: 1989 workshop report on blackboard components, seen only as a search result.
- <https://dev.to/emeraldleaf/what-keeps-an-agent-setup-true-2ggp>: practitioner article on drift and verified memory (secondhand).
