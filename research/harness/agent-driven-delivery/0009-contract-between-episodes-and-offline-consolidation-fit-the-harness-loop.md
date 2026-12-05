# Research: cross-field patterns for an intermittent, contract-shaped harness loop

Date: 2026-12-05. Subject: which patterns from biology, ecology, institutions, safety science and organization theory fit a rule body that agents must follow, that humans maintain in three intermittent episodes (setup, doctor, retro), and that must turn experience into mechanically enforced rules while pruning itself. Context: [note 0007](./0007-a-curated-rule-registry-with-mape-k-evidence-fits-the-harness-loop.md) covered computing and management methods (MAPE-K, ACE, blackboard, CBR, SPC, SRE postmortems, double-loop learning) and framed the loop as signal-driven. This note does not repeat them. It looks outside software and asks whether a contract framing or an intermittent-consolidation framing fits better. It feeds the design of the `harness` skill.

Confidence markers:

- **[official]**: the relevant part of the primary or authoritative page was read (2026-12-05).
- **[official · summary only]**: only an abstract, record or search snippet of a primary source was seen.
- **[secondhand]**: a third-party description (for example an encyclopedia page); not traced to the primary source.
- **[inference]**: the author's judgment, or general knowledge not checked in this session.

Source access was poor: PMC, NCBI Bookshelf, JSTOR, Science, nobelprize.org and Springer blocked fetches. Many claims are therefore secondhand. The abstract problem is used as the common vocabulary: episodes, persistent state, capture, threshold, consolidation, authority, rule level, pruning, reason retention.

## Conclusion

1. The deep patterns are six: intermittent offline consolidation, graded hierarchy of controls, rules at several levels, precedent and its overruling, decay unless reinforced, and a contract between episodes. [inference]
2. "Signal-driven" describes only the capture layer. The best backbone is a **contract between episodes** (what each episode may assume, must leave, and must never break) whose consolidation episode works like **sleep**: it alone replays, merges and downscales, while the other episodes only add. [inference]
3. Ten design rules follow, beyond 0007. The largest new ideas are invariants checked at episode start, a consolidation watermark, decay with evidence-based renewal, three rule levels with different approval cost, and a self-tolerance test before a new check goes live.

## Overview

| Concept                                          | Field        | Pattern                   | Fit as backbone | Confidence                      |
| ------------------------------------------------ | ------------ | ------------------------- | --------------- | ------------------------------- |
| Design by Contract                               | Software     | contract between episodes | Strong          | [official · summary only]       |
| Synaptic homeostasis, replay                     | Neuroscience | offline consolidation     | Strong          | [secondhand], [official · s.o.] |
| Hierarchy of controls                            | Safety       | graded controls           | Strong          | [official]                      |
| Ostrom's rule levels, monitoring                 | Institutions | rules at several levels   | Strong          | [secondhand]                    |
| Sunset clauses, OECD stock review                | Law, policy  | decay unless reinforced   | Medium          | [secondhand]                    |
| CRISPR spacer array                              | Microbiology | acquire, tolerate, lose   | Medium          | [official] (review article)     |
| Stigmergy, pheromone evaporation                 | Ethology     | decay unless reinforced   | Medium          | [secondhand]                    |
| Swiss cheese model                               | Safety       | graded controls           | Medium          | [secondhand]                    |
| ASRS voluntary reporting                         | Aviation     | capture without sanction  | Medium          | [official]                      |
| Kingdon streams, punctuated equilibrium          | Policy       | intermittent windows      | Medium          | [secondhand]                    |
| Holling adaptive cycle                           | Ecology      | slow cycle, release       | Weak to medium  | [secondhand]                    |
| Routines (ostensive, performative)               | Organization | rule in form vs in use    | Medium          | [secondhand]                    |
| Pharmacovigilance disproportionality             | Medicine     | threshold on weak signals | Weak            | [secondhand]                    |
| Goodhart, Campbell                               | Economics    | metric as gate corrupts   | Guard           | [secondhand]                    |
| Chesterton's fence                               | Ethics, law  | reason retention          | Guard           | [secondhand]                    |
| Relational contracts                             | Law          | contract that adapts      | Weak            | [secondhand]                    |
| Common law, clonal selection, negative selection | Law, immune  | precedent, self-tolerance | Medium          | [inference]; no source read     |

## 1. Concept by concept

Each entry: mechanism, mapping, design lesson, where the analogy breaks.

### Design by Contract (Meyer)

- **Mechanism.** A component's behavior is a contract: preconditions (true before use), postconditions (guaranteed after), and class invariants (always true for the system to be valid). Violations are detected "at the moment they occur" and the contract is "precise documentation that cannot lie". [official · summary only] <https://www.eiffel.com/values/design-by-contract/>. The page does not say who owes each part or discuss inheritance; the caller-owes-precondition split is [inference].
- **Maps to.** Episode = routine call; persistent state (lessons, registry, trail) = the object; invariants = well-formedness of the registry; postcondition = what the next episode may assume.
- **Lesson.** Write the contract per episode, and check invariants at the start of every episode, not only at the end. An episode that finds a broken invariant records it as a finding before doing anything else.
- **Breaks.** Eiffel checks run mechanically and halt the program. Here agents and humans carry the episodes, semantic quality (is the rule any good) is not checkable, and a halt would block the human's real task.

### Sleep: synaptic homeostasis and replay

- **Mechanism.** The synaptic homeostasis hypothesis says waking produces a net increase in synaptic strength and sleep renormalizes it, which restores cellular homeostasis and is linked to better signal-to-noise and learning capacity. [secondhand] search summary of <https://pmc.ncbi.nlm.nih.gov/articles/3921176/> and <https://pmc.ncbi.nlm.nih.gov/articles/PMC5605801>. Critics report sleep-dependent potentiation too, so the hypothesis does not explain everything. [secondhand] <https://pmc.ncbi.nlm.nih.gov/articles/PMC4678346>. Separately, waking hippocampal firing patterns reappear in subsequent sleep, as some consolidation theories predict. [official · summary only] <https://pubmed.ncbi.nlm.nih.gov/8036517/>
- **Maps to.** Wake = build and inspect episodes (add evidence, raise counts); sleep = the consolidate episode (replay the trail, merge, downscale); synaptic strength = a rule's weight or priority; persistent state = the only memory.
- **Lesson.** Only the consolidation episode may lower weights or delete. It replays everything since a watermark ("consolidated up to trail row N"), merges duplicates, decays unreinforced rules and proposes removals. The other episodes only potentiate: they never prune on the spot, because they see one session.
- **Breaks.** Sleep is periodic and automatic; ours is triggered at random by a human, so the interval between consolidations is unbounded. The watermark must make a long gap safe. Whether the hypothesis is correct is itself contested.

### Hierarchy of controls (NIOSH)

- **Mechanism.** Elimination, substitution, engineering, administrative, PPE, most to least preferred. The first three work "without relying heavily on human interaction"; administrative controls and PPE "require significant and ongoing effort by workers and their supervisors". Administrative controls are useful while other controls are being implemented; PPE is required when other controls cannot reduce exposure to safe levels. [official] <https://www.cdc.gov/niosh/hierarchy-of-controls/about/index.html>
- **Maps to.** Our ladder: remove, structure, check, text rule, accept. Elimination = remove; substitution = replace with a safer pattern; engineering = structure or automated check; administrative = text rule; PPE has no counterpart (accept the risk is the nearest) [inference].
- **Lesson.** Mark every text rule as interim: "stands in for control X, not yet built". Doctor lists interim text rules whose control is now feasible. NIOSH itself says lower controls are stopgaps.
- **Breaks.** NIOSH's controls act on physical hazards and the order is by effectiveness against exposure. Our rungs differ in cost to build and in false-positive risk, so the highest rung is not always best.

### Ostrom: rule levels, rules-in-use, monitoring

- **Mechanism.** Ostrom separates operational rules, collective-choice rules (how operational rules are changed) and constitutional rules (who may change those). Her design principles include monitors accountable to the users, graduated sanctions for rules-in-use, nested enterprises across layers and the users' right to organize; she stresses that rules must fit context. [secondhand] summaries at <https://ecologyandsociety.org/vol9/iss1/art18/table3.html> and <https://ostromworkshop.indiana.edu/courses-teaching/teaching-tools/ostrom-design/index.html>; the lecture search result was snippet-only <https://www.nobelprize.org/prizes/economic-sciences/2009/ostrom/lecture/>. The three-level wording is [inference] from general knowledge: the sources fetched did not state it.
- **Maps to.** Operational rule = a check or text rule; collective-choice rule = the approval procedure, thresholds, ladder, prune criteria; constitutional rule = who is the authority and what may never change without them; rules-in-use vs in-form = registry vs trail.
- **Lesson.** Tag each registry row with its level. Changes at higher levels cost more (an ADR and explicit owner decision); recurrence despite an operational rule may mean the fix belongs one level up, for example a threshold or the approval procedure. Doctor compares rules in form with rules in use from the trail.
- **Breaks.** Ostrom's rules govern a community of equals who can sanction each other; our actors forget and cannot be sanctioned. Graduated sanctions become graduated response (note, warn, check, block) [inference]. The design principles are also criticized as a blueprint. [secondhand] same Lincoln Institute and Ecology and Society sources, via search.

### Sunset clauses and stock review

- **Mechanism.** A sunset clause ends a rule on a date unless it is extended. Drawbacks: many provisions are renewed with no or cosmetic review, and expiry can reduce legal certainty. [secondhand] <https://en.wikipedia.org/wiki/Sunset_provision>, citing Davis 1981 and Ranchordas 2015. OECD guidance treats sunsets as a "failsafe" for the stock of rules and says offset rules such as one-in-one-out should require that a rule slated for removal first be assessed; several countries adopted then abolished one-in, x-out schemes. [secondhand · snippets] <https://oecd.org/en/publications/reviewing-the-stock-of-regulation_1a8f33bc-en/full-report/component-5>, <https://www.oecd.org/en/publications/smart-regulations-strong-business_93d38770-en/full-report/diagnostic-trends-and-challenges-in-regulatory-simplification-and-burden-reduction_a8f562d5>
- **Maps to.** Review date on a rule = sunset; registry size budget = regulatory budget; offset = one rule out per rule in.
- **Lesson.** Renewal must cite fresh evidence (a recent fire, a recorded reason that still holds), not just move the date, or sunsets turn into rubber stamps. When the budget is exceeded, an add finding names a removal candidate, and the candidate gets its fence check first.
- **Breaks.** Laws cover millions of citizens and expire by calendar; a harness has no calendar-triggered episode, so expiry is only noticed at the next human-triggered one.

### CRISPR-Cas: acquire, tolerate, lose

- **Mechanism.** New spacers come from invaders and are added at the leader end of the array; loss happens mostly mid-array and is strongly selected when cells must escape self-targeting; large arrays dilute each guide's effect; updating too often risks toxic auto-immunity; and old spacers are "not purged in a chronological manner" because partly matching ones stay useful. [official] review, first 100,000 of about 123,600 characters read: <https://www.frontiersin.org/articles/10.3389/fmicb.2021.664299/full>. A model attributes acquisition limits to autoimmunity cost. [secondhand · snippet] <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6452266/>
- **Maps to.** Spacer = rule; encounter = incident; array = registry; self-targeting = a check that blocks legitimate work; dilution = too many rules weaken each one's attention.
- **Lesson.** Two points: pruning is not by age (a "newest first, oldest out" rule is wrong); and a new rule has an autoimmune risk, so test it against known-good cases before activation.
- **Breaks.** Bacterial memory is heritable and selected by survival; our rules are curated by a human with a reason, so loss is deliberate not stochastic.

### Stigmergy and evaporation

- **Mechanism.** Agents coordinate indirectly by changing their shared environment; Grassé coined the term in 1959; ant trails act as shared external memory. [secondhand] <https://en.wikipedia.org/wiki/Stigmergy>. The fetched page does not discuss evaporation; that trails fade unless reinforced is [inference] from general knowledge, not verified.
- **Maps to.** Persistent files = environment; episodes = agents that never talk; fading = decay of a rule's weight unless a real event reinforces it.
- **Lesson.** Coordination through the state alone is a recognized pattern (it is why 0007's blackboard works). Add: weight decays by default, and only genuine enforcement events reinforce it.
- **Breaks.** Pheromone fading is physical and automatic. In files, decay must be computed at an episode, and a "reinforcement" counter is a Goodhart target (see below).

### Swiss cheese and defence in depth

- **Mechanism.** Defences are layers with holes; an accident needs the holes to line up; active failures are immediate causes, latent failures are underlying system flaws. [secondhand] <https://en.wikipedia.org/wiki/Swiss_cheese_model>, citing Reason 1990; the BMJ 2000 text was blocked.
- **Maps to.** Layers = ladder rungs plus independent checks; a hole = a case the rule does not cover; latent failure = the structure that made the mistake easy.
- **Lesson.** For a high-severity class, require two layers that do not share a cause, and have doctor flag layers that fail for the same reason. Recurrence is read as a hole, so first look for a latent cause rather than add a layer.
- **Breaks.** The model is a metaphor with no algorithm and no rule on when another layer costs more than it protects.

### ASRS voluntary reporting

- **Mechanism.** NASA, not the regulator, receives reports, returns a time-stamped receipt, de-identifies, and the FAA will not use reports in enforcement; a civil penalty or certificate suspension is not imposed for an inadvertent violation reported within 10 days, if it involved no criminal offense, accident or lack of qualification and the reporter had no enforcement violation in the prior five years. The program "depends on the free, unrestricted flow of information". [official] <https://asrs.arc.nasa.gov/overview/immunity.html>
- **Maps to.** Capture authority is separate from approval authority; anyone may record in any episode; the receipt is the trail row.
- **Lesson.** Capture is cheap, blameless and immediate, and its collector holds no power to change rules. A finding is recorded before the episode ends because the actor will forget; the receipt (finding ID) goes back to the actor. The time limit is the episode, not 10 days.
- **Breaks.** ASRS protects humans from punishment; agents have no fear. What it protects here is the cost of recording, and noisy capture needs a threshold (0007 rule 3).

### Kingdon and punctuated equilibrium

- **Mechanism.** Kingdon's multiple streams: problems, policies and politics flow separately and a brief policy window lets them couple, driven by entrepreneurs. [secondhand] <https://en.wikipedia.org/wiki/Multiple_streams_framework>, as cited by search results. Baumgartner and Jones: policy stays in long stasis confined to a small circle, then changes in bursts when attention shifts, because of friction and disproportionate information processing. [secondhand · snippets] <https://fbaum.unc.edu/teaching/PLSC541_Fall08/jones_baumgartner_2005.pdf>. Gersick extends the pattern to groups [secondhand] <https://en.wikipedia.org/wiki/Punctuated_equilibrium_in_social_theory>; the "midpoint" claim in the task was not found in the sources read.
- **Maps to.** Human attention = the policy window; findings in the open file = the "soup" of problems and ready proposals; the human-triggered episode = the window.
- **Lesson.** Pre-couple: each open finding carries a ready proposal (the change, the proof, the removal effect) so that when the human opens an episode, approval costs one decision. Expect bursts; do not schedule or automate them.
- **Breaks.** Kingdon describes uncontrolled political timing; our human chooses the window, so the design problem is readiness, not opportunism.

### Holling: adaptive cycle and panarchy

- **Mechanism.** Systems alternate a long front loop of accumulation (growth, conservation) and a short back loop (release, reorganization); nested cycles at different scales interact; rigidity and poverty traps stall the cycle. [secondhand] <https://sfu.ca/complex-systems-frameworks/frameworks/unpacking-complexity/adaptive-cycle.html>. The primary Holling 2001 paper was not read; the "remember" and "revolt" cross-scale links were not verified.
- **Maps to.** Rule body accretes (conservation) until rigid; a periodic large consolidation is release; the registry reorganizes by regrouping rules.
- **Lesson.** Plan for a rare "release" consolidation (deep prune and regroup by level) besides routine ones, triggered when the budget or a rigidity signal (rules nobody can explain) is reached.
- **Breaks.** An adaptive cycle is a descriptive model with no prescriptive trigger; the mapping is analogy only. [inference]

### Organizational routines (Feldman and Pentland)

- **Mechanism.** A routine has an ostensive aspect (the abstract pattern, a structure) and a performative aspect (actual performances at specific times); their interplay gives "variation, selection, and retention" of new practices. [secondhand] <https://academicnewsletter.sufe.edu.cn/info/366509>, JSTOR page blocked.
- **Maps to.** Registry = ostensive; trail of what happened = performative; divergence is both a prune signal (rule never performed) and a capture signal (practice with no rule).
- **Lesson.** Doctor reports divergence in both directions, not only unfollowed rules.
- **Breaks.** Routines change through human improvisation; agent sessions repeat the written rule or ignore it, with no drift in between.

### Pharmacovigilance disproportionality

- **Mechanism.** Disproportionality analysis flags drug-event pairs reported more often than expected in spontaneous reports; it cannot give incidence, is distorted by under- and over-reporting, depends on comparator choice, and plays "a supportive rather than decisive role". [secondhand · snippet] <https://doi.org/10.3389/fdsfr.2023.1323057> and search summary.
- **Maps to.** Weak: our counts are small and we have no reference population. Kept as a guard: a statistical flag is a hypothesis for review, never a verdict.
- **Lesson.** A signal opens a finding for human review; it does not itself change a rule (already 0007 rule 7).
- **Breaks.** Needs a large denominator; a single repository has none.

### Goodhart and Campbell; Chesterton (guards)

- **Mechanism.** "When a measure becomes a target, it ceases to be a good measure" (Strathern's wording of Goodhart); Campbell: the more a social indicator drives decisions, the more it is open to corruption pressure. [secondhand] <https://en.wikipedia.org/wiki/Goodhart%27s_law>. Chesterton's fence: do not remove a fence until you know why it was built; the famous short wording is not Chesterton's; the original passage is in _The Thing_ (1929) and the short form comes from later attribution. [secondhand] <https://www.chesterton.org/taking-a-fence-down/>
- **Maps to.** Any counter (rule fires, checks passed) used as a gate or to score pruning is a target; the reason field is the fence's label.
- **Lesson.** Evidence counters inform a human decision, they do not decide it; sample the underlying events at consolidation. A rule with no recorded reason may not be removed by the same episode that finds it: first reconstruct the reason (from the trail or git history), then decide.
- **Breaks.** Chesterton says nothing about cost: a fence with a lost reason may also be removed after a trial removal (a reversible removal) rather than forever kept. [inference]

### Dropped, unverified or only inferred

- **Common law (precedent, distinguishing, overruling, desuetude), clonal selection, negative selection, memory waning.** No source was read; the immune and legal mappings are [inference] from general knowledge. Use only as vocabulary: "distinguish" = a scope qualifier on a rule; "overrule" = approved removal with the reason stated; "negative selection" = reject a new check that blocks known-good behavior; "desuetude" = a rule that is never applied, removed only with approval.
- **Quorum sensing, synaptic pruning, homeostasis vs allostasis, activation energy and catalysis, hysteresis, annealing, autocatalytic sets, Le Chatelier.** Dropped: no source read, and each adds only a threshold or a gradual-cooling picture that 0007's thresholds and the consolidation framing already cover. Annealing (accept more change early, less later) was the only candidate worth a later look.
- **Lindblom's incrementalism, M&M conferences, Wikipedia policy evolution, organizational forgetting, relational and incomplete contracts (Macaulay, Hart).** Not searched or only a Wikipedia summary: the relational-contract page says explicit terms are an outline and implicit understandings guide behavior [secondhand] <https://en.wikipedia.org/wiki/Relational_contract>. It supports one point: a rule body is an incomplete contract, so the approval route for adding terms matters more than completeness.

## 2. Synthesis

### Deep patterns

| Pattern                                       | Concepts                                                 | Shared structure                                                                                                      |
| --------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Intermittent offline consolidation            | Sleep (SHY, replay), adaptive cycle release, punctuated  | Experience accrues in one mode; a separate mode merges and discards; continuity is held only in durable state         |
| Graded hierarchy of controls                  | NIOSH, Swiss cheese, ladder                              | Prefer controls that need no actor effort; lower tiers are stopgaps; independent layers                               |
| Rules at several levels                       | Ostrom, routines (form vs use), constitutional authority | Operational rules change cheaply; rules about changing rules cost more; recurrence suggests moving a level up         |
| Precedent and its overruling                  | Common law, Chesterton, CRISPR self-tolerance            | Each case is retained with its reason; removal requires restating the reason; new rules are tested against known good |
| Decay unless reinforced                       | Stigmergy, sunset, CRISPR spacer loss                    | Default is fading; renewal needs fresh evidence; age alone is not the criterion                                       |
| Contract between episodes                     | Design by Contract, relational contract, ASRS receipt    | Each episode relies on stated guarantees and leaves stated guarantees; capture is separated from approval             |
| Readiness for an intermittent decision window | Kingdon, punctuated equilibrium                          | The decision is rare and cheap when problem, solution and approval route are already coupled                          |

### Which framing fits

- **Signal-driven** is a description of capture: something noticed, something recorded. It does not say what an episode may rely on, who may delete, or why an episode order does not matter. [inference]
- **Contract** is the best interface framing. Episodes in any order are safe if each episode's preconditions (a well-formed registry, a valid watermark) are verifiable at entry, its postconditions are stated, and a set of invariants (every rule has an ID, level and reason; no change without an approval row) always holds. Doctor then becomes the invariant checker. Limit: contracts cover form, not quality. [inference]
- **Intermittent consolidation** is the best behavioral framing. It explains why retro is the only episode that deletes, why decay and replay belong together, and why the gap between consolidations can be long (the watermark). Limit: sleep is regular, our trigger is a human. [inference]
- **Combined.** Use the contract as the shared surface, consolidation as the rule for who writes what (wake episodes add, the consolidate episode downscales), signals as the capture layer, Ostrom levels as the approval structure, and the hierarchy of controls as the choice ladder. [inference]

### Design rules beyond note 0007

1. **Write a contract per episode and check invariants on entry.** For each of setup, doctor and retro, record what it assumes (preconditions), what it leaves (postconditions) and the invariants of the state (every rule row has ID, level, reason and origin; every effect change has an approval row). An episode that finds a violation records a finding first. Source: Design by Contract.
2. **Keep a consolidation watermark.** The consolidate episode records "replayed up to trail row N". It replays the trail since the watermark, merges and decays. Wake episodes never delete. A long gap stays safe because the watermark says what is unprocessed. Source: sleep, replay.
3. **Capture is blameless, immediate and receipted.** An action records a finding before it ends and returns the finding ID as receipt; recording needs no approval and carries no judgment of the actor. Source: ASRS.
4. **Tag each rule with a level.** Operational (a check or text rule), collective-choice (thresholds, ladder, prune criteria) and constitutional (who approves). A change at a higher level needs an ADR-grade owner decision. Recurrence despite a rule moves the finding one level up. Doctor reports rules in form never seen in the trail, and practice in the trail with no rule. Source: Ostrom, routines.
5. **Weight decays unless reinforced by a real event; renewal cites fresh evidence.** A review date moves only with a recorded fire or a restated reason, not by a date bump. Age is not the criterion. Source: sunset (rubber-stamp renewal), stigmergy, CRISPR (no chronological purge).
6. **Tie growth to removal.** When the registry is over its budget, an add finding must name a removal candidate, and the candidate gets its fence check (reason restated) first. Source: OECD offset rules and the abolished one-in, x-out schemes.
7. **Mark text rules as interim.** Each text rule names the higher control it stands in for and why that control is not built. Doctor lists interim rules whose control is now feasible. Source: hierarchy of controls.
8. **Require independent layers for high-severity classes.** Doctor flags two layers that fail for the same cause, and a recurrence first prompts a search for the latent cause. Source: Swiss cheese.
9. **Pre-couple every open finding with a ready proposal.** Problem, proposed change, proof and removal effect are drafted so that, when the human opens an episode, the decision is one step. Source: Kingdon, punctuated equilibrium.
10. **Test a new check against known-good cases before it goes live, and never prune on a counter alone.** A new check must pass a set of legitimate past cases (self-tolerance), and removal evidence is sampled at consolidation, since counters become targets. A rule with a lost reason is removed only as a reversible trial. Source: CRISPR self-targeting, negative selection (inference), Goodhart, Chesterton.

## Not verified

- Nobel lecture text of Ostrom and the three-level wording (fetch blocked; wording from general knowledge). Original 1990 book and design principles list.
- Tononi and Cirelli primary papers (PMC and PDF blocked, PDF unreadable); only search summaries and a PubMed record for Wilson and McNaughton 1994 were seen.
- Reason's BMJ 2000 article; only an encyclopedia page and Reason 1990 citation.
- Gersick 1991 abstract and any "midpoint" claim; Baumgartner and Jones 1993 text (snippets only); Kingdon 1984 (secondhand summaries; Wikipedia fetch 404).
- Holling 2001 and Gunderson and Holling 2002 primary text; "remember" and "revolt".
- Feldman and Pentland 2003 abstract beyond an aggregator record.
- Pharmacovigilance: no FDA or EMA agency page opened; only a peer-reviewed methods article via search snippet.
- OECD documents: snippets only; none read in full.
- CRISPR review: the last 23,600 characters were not read; Barrangou 2007 abstract blocked.
- Stigmergy evaporation, quorum sensing, clonal selection, negative selection, common law doctrines, Lindblom, M&M conferences, Wikipedia policy evolution, organizational forgetting, Meyer's own writing (Object-Oriented Software Construction): not read.
- Chesterton's exact 1929 passage (the original text was not opened).

## Decisions for the owner

- Whether the consolidation watermark and the per-episode contract live in `harness/` as a small machine-readable header or in the doctor's checks only.
- Whether rule levels (rule 4) become a required registry column or stay a convention for rules about the harness itself.
- Whether decay (rule 5) is computed numerically or reduced to a review-date flag in doctor.

## Sources

- <https://www.cdc.gov/niosh/hierarchy-of-controls/about/index.html>: NIOSH hierarchy of controls, fetched.
- <https://asrs.arc.nasa.gov/overview/immunity.html>: ASRS immunity, receipt, de-identification, fetched.
- <https://www.eiffel.com/values/design-by-contract/>: Design by Contract overview, fetched.
- <https://www.frontiersin.org/articles/10.3389/fmicb.2021.664299/full>: CRISPR spacer dynamics review, fetched (partly).
- <https://en.wikipedia.org/wiki/Swiss_cheese_model>, <https://en.wikipedia.org/wiki/Goodhart%27s_law>, <https://en.wikipedia.org/wiki/Sunset_provision>, <https://en.wikipedia.org/wiki/Stigmergy>, <https://en.wikipedia.org/wiki/Relational_contract>, <https://en.wikipedia.org/wiki/Punctuated_equilibrium_in_social_theory>: encyclopedia summaries (secondary), fetched.
- <https://www.chesterton.org/taking-a-fence-down/>: Chesterton Society note on the wording, search result only.
- <https://pubmed.ncbi.nlm.nih.gov/8036517/>, <https://pmc.ncbi.nlm.nih.gov/articles/3921176/>, <https://pmc.ncbi.nlm.nih.gov/articles/PMC5605801>, <https://pmc.ncbi.nlm.nih.gov/articles/PMC4678346>: sleep and replay, search results only.
- <https://ecologyandsociety.org/vol9/iss1/art18/table3.html>, <https://ostromworkshop.indiana.edu/courses-teaching/teaching-tools/ostrom-design/index.html>, <https://www.nobelprize.org/prizes/economic-sciences/2009/ostrom/lecture/>: Ostrom, search results only.
- <https://oecd.org/en/publications/reviewing-the-stock-of-regulation_1a8f33bc-en/full-report/component-5>: OECD stock review, search result only.
- <https://sfu.ca/complex-systems-frameworks/frameworks/unpacking-complexity/adaptive-cycle.html>: adaptive cycle, search result only.
- <https://fbaum.unc.edu/teaching/PLSC541_Fall08/jones_baumgartner_2005.pdf>, <https://en.wikipedia.org/wiki/Multiple_streams_framework>: policy dynamics, search results only.
- <https://academicnewsletter.sufe.edu.cn/info/366509>: Feldman and Pentland record, search result only.
- <https://doi.org/10.3389/fdsfr.2023.1323057>: disproportionality methods, search result only.
