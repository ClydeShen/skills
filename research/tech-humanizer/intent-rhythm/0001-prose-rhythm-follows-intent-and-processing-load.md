# Research: Prose rhythm follows intent and processing load

Date: 2026-12-06. Subject: Which findings from music cognition, reading research, pragmatics and psycholinguistics support a model of technical prose in which each sentence is a node with an intent and a weight, and rhythm comes from the rise and fall of that weight? Context: `tech-humanizer` keeps its word- and format-level AI markers from Wikipedia's "Signs of AI writing". The owner wants a model one level above them: expression intent and the reader's processing load. This note feeds the design of that layer and states where the evidence stops.

Confidence markers:

- **[official]**: the relevant part of official docs, a specification, a tool's README, or a paper page was read.
- **[official · summary only]**: only an abstract or overview was read, or the page does not cover the detail.
- **[secondhand]**: a third-party description, such as a search result summary; not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: the result of a command run on the stated date (for example, a package registry API).

Reading note: the full text of Fodor 2002, Warren & Gibson 2002, Jaeger 2010, Futrell et al. 2020, Gopen & Swan 1990, Wasow & Arnold and Zwaan 2016 was extracted and read. The Stanford Encyclopedia pages were read for about 70 to 80 percent of their text; the rest came from a tool summary and is not used as evidence unless marked. The music-cognition books (Lerdahl & Jackendoff, Huron, Meyer, Schoenberg, Caplin) could not be opened; their claims are [secondhand]. A second pass added the Open Music Theory textbook, Rimsky-Korsakov's treatise, Taher et al. 2016 and Burnard et al. 2021 (full text read), and a 2026 review of musical scene analysis (full text read).

## Overview

| Question                                 | Recommendation                                                                                                                                                                                          | Strength of evidence                             | Confidence                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------- |
| 1. Music arrangement and music cognition | Use phrase form (sentence, period), foreground over background, varied repetition and rest as checking vocabulary, each with a stated source status. Do not claim that readers perceive prose as music. | medium for the music findings, weak for transfer | [official][inference]     |
| 2. Prose rhythm and reading              | Readers project a default prosody in silent reading. Put new or important matter at the sentence end, and old matter at the start.                                                                      | medium                                           | [official]                |
| 3. Linguistics and pragmatics of intent  | Use speech-act class and force strength to assign a node role and weight. Use Grice and relevance theory as the test for useless nodes.                                                                 | medium                                           | [official]                |
| 4. Psychology and information theory     | Treat load (distance, referents, negation) as a separate axis from intent. Use burstiness only as a weak hint, never as a target.                                                                       | medium to weak                                   | [official · summary only] |
| 5. Synthesis: operational criteria       | Role, weight and shape checks that work from the text alone, with no numeric quotas.                                                                                                                    | weak                                             | [inference]               |

## 1. Music arrangement and music cognition

### Evidence

**Phrase form: sentence and period.** The Open Music Theory textbook (chapters "Phrase Archetypes and Unique Forms" and "Hybrid Phrase-Level Forms", read in full) teaches two archetypes for a phrase. **[official]**

- The _sentence_ has two subphrases. The presentation is a basic idea and its repetition; the repetition is often varied (embellishment, transposition, changed harmonization). The continuation "typically feels less stable than the presentation" and is marked by fragmentation (units shorter than the earlier ones), faster rhythmic activity, sequences, and faster harmonic rhythm. It ends in a cadential idea. The text says continuations are usually as long as the presentation or longer, and rarely shorter. **[official]**
- The _period_ has two phrases. The antecedent ends with a weaker cadence and the consequent with a stronger one. The text says antecedents are "sometimes characterized as 'asking a question'" to which the consequent "provides the answer". **[official]**
- The textbook is a teaching text for Western classical repertoire. Schoenberg's and Caplin's own books were not opened. A search summary says Caplin took the sentence from Schoenberg and divides it into presentation, continuation and cadential functions. **[secondhand]** Caplin's McGill pages returned 404. Schoenberg's "liquidation" was not found in any page opened.

**Tension and relaxation.** A 2013 study article (Farbood & Upham, read through Europe PMC) says tension has been a central topic since the 1980s and that most studies tested Lerdahl's tonal tension model. It reports that results "generally indicated that the model accurately predicts harmonic tension". It adds that the model's melodic "attraction" component was not supported by empirical evidence. **[official]** A 2014 student course paper (Wagner) summarizes GTTM's four parts and lists factors said to shape tension: dynamics, timbre, contour, harmony, repetition, phrase structure and note density. **[secondhand]** (student paper, citing others). A 2024 abstract reports that different metrical structures produced different overall tension. **[official · summary only]** The GTTM book itself, Meyer, and Huron's ITPRA stay **[secondhand]** as in the first pass. The Stanford entry says "it is not clear that anyone holds a full-blown version" of Meyer's expectation theory. **[official]**

**Foreground, background and melody over accompaniment.**

- Rimsky-Korsakov (Principles of Orchestration, Project Gutenberg, text read): "melody should always stand out in relief from the accompaniment". He gives two means. Artificial: "strongly accentuated dynamic shades". Natural: selecting and contrasting timbres, doubling, or crossing parts. He adds that the "constant use of compound timbres ... produces a dull, neutral texture" while simple combinations give more variety. **[official]** This is a 1908 craft treatise, not an experiment.
- Open Music Theory, "Texture" (read): homophony often has "a single melody that predominates", with other voices filling the harmony; homorhythm moves all voices in the same rhythm; most music moves between textures. **[official]**
- A 2026 review of musical scene analysis (Siedenburg et al., open full text) says stream segregation underlies "a foreground, middle ground, and background" and "is thus at the heart of orchestration". It reports that heterogeneous instrument combinations gave more segregated streams (Fischer et al. 2021) and that timbral contrast shapes the prominence of foreground layers (Fischer & McAdams 2025). **[official]** (a review; the underlying studies were not opened).
- Taher, Rusch & McAdams (2016, Music Perception, full text read): in two-part counterpoint, the line made of immediate and exact repetitions "tends to perceptually decrease in salience". They suggest accompaniments are repetitive, which helps listeners follow the melody. **[official]**

**Clean voicing and how many lines can be followed.** The same review reports Huron (1989): listeners judged excerpts with up to five concurrent melodies, and "performance declined markedly beyond three voices". Huron's phrase is "one, two, three, many". **[official]** (as reported by the review). Huron's 2001 voice-leading paper was not opened; only a search summary was seen. **[secondhand]** Open Music Theory, "Core Principles of Orchestration" (opening read): the default for simultaneous orchestration is to blend, but "this default is not a law"; composers diverge for effect. **[official · summary only]**

**Ramp.** Huron's "ramp archetype" (crescendo patterns and attention) was seen only in a search summary: composers write longer crescendi than diminuendi, so build is slow and release is quick. **[secondhand]** The article could not be opened.

**Repetition and motif.** Margulis (2013, abstract read) says repetition is more common in music than in speech and is a key distinguisher of the two domains. **[official · summary only]** A 2024 preprint (Marjieh et al.; abstract read) reports a text-only "prose-to-lyrics" illusion: duplicating written sentences makes them seem more like song lyrics. **[official · summary only]** Margulis's book _On Repeat_ was not opened.

**Expectancy violation and groove.** Keller & Schubert (2011, abstract via Europe PMC): syncopated patterns were more enjoyed and rated happier than unsyncopated ones; perceived tension differences were unreliable. **[official · summary only]** Witek et al. (2014): medium syncopation gave the most pleasure and desire to move, an inverted U. **[official]** Senn et al. (2016): quantized and expert-microtimed performances rated equally high on groove. **[official · summary only]** Davies et al. (2013) stays **[secondhand]**.

**Rest and silence.** Burnard et al. (2021, open full text) analyse Miles Davis and Glenn Gould. They report that Davis leaves out notes at phrase ends and inserts small silences inside phrases, and conclude that the performance of silence is "a purposive performative act". The evidence is a qualitative analysis of two performers and an online listener survey. **[official]** (exploratory).

**Call and response, comping space, motif development in jazz.** A search summary pointed to Hodson on interaction between soloist and rhythm section and to Lukkarinen on comping. Neither was opened. Berliner's _Thinking in Jazz_ was not opened. **[secondhand]** for Hodson; not found for call and response as a structural concept.

### Recommendation for the project

Use music as a source of checking vocabulary. Each check below carries its source status and says how it transfers. No source tests any of these checks on prose. Every prose counterpart is an **[inference]**, even where the music finding is **[official]**.

| Arrangement concept                                  | Music source status                                                                    | Prose counterpart                                                                         | Check for a technical document                                                                                                                                                                                                 |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sentence: presentation, continuation, cadence        | [official] Open Music Theory                                                           | A paragraph that states a point, restates it with a change, then moves faster and closes. | State the point; restate it as an example, a contrast or a consequence (not word for word); then give shorter units; then close with a node that resolves (result, next step, link). A paragraph with no closing node is open. |
| Fragmentation in the continuation                    | [official] Open Music Theory                                                           | Shorter units after the opening statement.                                                | After a long opening sentence, are the following units shorter (steps, short claims)?                                                                                                                                          |
| Period: antecedent asks, consequent answers          | [official] Open Music Theory                                                           | A question or open condition, then its answer.                                            | Every question, "to do X" premise or "if" opening gets its answer in the same paragraph or step block.                                                                                                                         |
| Liquidation before a cadence                         | not found                                                                              | none                                                                                      | Do not use.                                                                                                                                                                                                                    |
| Tension and relaxation                               | [official · summary only] Farbood & Upham; GTTM [secondhand]                           | Open loops: a promised step, a defined-later term, a risk with no remedy.                 | List the open loops in a section. Each one has a stated close.                                                                                                                                                                 |
| Melody over accompaniment; foreground and background | [official] Rimsky-Korsakov, Open Music Theory "Texture"; review for stream segregation | The main instruction or claim over supporting detail.                                     | Name the one foreground node of each section. Supporting nodes differ in form (note, table, list, parenthetical link) or position, so they do not compete. A second imperative of equal prominence is a competing voice.       |
| Contrast shapes prominence (timbre, dynamic accent)  | [official] Rimsky-Korsakov; review                                                     | Form contrast and wording strength mark the peak.                                         | The peak node differs from its neighbours in form or force (a short sentence, a bold label, a modal). If its neighbours look the same, the peak is not marked.                                                                 |
| Compound timbres give a "dull, neutral texture"      | [official] Rimsky-Korsakov (craft claim)                                               | Uniform sentence shape and equal emphasis throughout.                                     | Flag a section whose nodes all share the same length, form and force.                                                                                                                                                          |
| Exact repetition lowers salience                     | [official] Taher et al. (counterpoint only)                                            | A verbatim repeated sentence or warning fades into the background.                        | Do not repeat a warning verbatim to stress it. Use exact repetition only for supporting material.                                                                                                                              |
| Motif and varied repetition                          | [official] Open Music Theory (varied repetition); Margulis abstract                    | A term repeated on purpose; a restatement that adds something.                            | A repeated term keeps one referent. A repeated idea changes in form or adds information. Duplicated sentences are flagged (Marjieh preprint: they read as lyrics).                                                             |
| Few clean voices                                     | [official] Huron 1989 as reported by the review                                        | Parallel threads the reader must track.                                                   | Count the parallel items a paragraph asks the reader to hold. When a paragraph carries several, move them into a list or table and label each. No quota; the music data do not set one for prose.                              |
| Blend by default, diverge for effect                 | [official · summary only] Open Music Theory                                            | Consistent terms and sentence shapes by default; one marked departure at the peak.        | A change of form, person or tense has a reason that the reader can see.                                                                                                                                                        |
| Ramp: slow build, quick release                      | [secondhand] Huron                                                                     | Setup is longer than the aftermath.                                                       | Before a warning or a decision, give the context the reader needs; after it, keep the release short (a result check, a pointer).                                                                                               |
| Syncopation as expectancy violation                  | [official · summary only] Keller & Schubert; Witek                                     | One controlled break from the pattern the reader has learned.                             | The break is local and has a purpose. A break in every sentence is not a break.                                                                                                                                                |
| Rest and silence                                     | [official] Burnard (exploratory)                                                       | Leaving out what the reader can infer; white space.                                       | Delete a node that restates the previous one. Check that the section has at least one rest after a dense node.                                                                                                                 |
| Call and response                                    | not found                                                                              | A claim followed by its example, or a question followed by its answer.                    | Covered by the period check. Do not cite a source.                                                                                                                                                                             |
| Quantized versus human timing                        | [official · summary only] Senn 2016                                                    | none                                                                                      | Do not use.                                                                                                                                                                                                                    |

### Relation to existing constraints

The word- and format-level markers in `references/ai-markers.md` stay. ASD-STE100 style (one clean idea per sentence) fits the clean-voicing checks. The best support for the owner's claim that clean nodes make rhythm easier to catch is indirect: lines that stay distinct are easier to follow (Huron 1989 and Fischer et al., through the 2026 review) and exact repetition lowers prominence (Taher 2016). All of it is on music. No source tests whether clean sentences make a prose rhythm easier to perceive. **[inference]**

## 2. Prose rhythm and reading

### Evidence

**Implicit prosody.** Fodor (2002) states the Implicit Prosody Hypothesis: "In silent reading, a default prosodic contour is projected onto the stimulus, and it may influence syntactic ambiguity resolution." She says the evidence shows prosody is projected "even in silent reading". **[official]** She also notes that a question's rising pitch can separate the last phrase from the one before it, and that the source of the contour is illocutionary force. **[official]** This supports the owner's claim that "Why is there an apple on the table?" is read with a different contour than the statement. A later eye-tracking replication (Breen & Clifton 2013) reports support for an implicit metrical representation during silent reading. Abstract and about 60 percent of the text were read. **[official · summary only]** Fodor does not claim readers hear a whole-text rhythm. Her evidence is about sentence-level parsing. **[official]**

**Stress position, topic position, old before new.** Gopen & Swan (1990) say readers "naturally emphasize the material that arrives at the end of a sentence", call this the stress position, and say it "coincides with the moment of syntactic closure". They also say each unit of discourse is "expected to serve a single function, to make a single point". They describe old information as material already in the discourse and place it at the sentence start. **[official]** This is a writing-advice article. The "linguistic commonplace" claim is not backed by an experiment in the part read. **[official · summary only]**

**End-weight and given-before-new.** Wasow & Arnold (full text read) say Behaghel first observed, and Quirk et al. (1972) named, the "principle of end-weight". They say end-weight and given-before-new are both operative in post-verbal ordering in English. They say these may come from two mechanisms: giving accessible information first, and saving focused information for the end. **[official]** A corpus study cited in a search result argues weight attracts to both clause edges; that study was not opened. **[secondhand]** Quirk et al. themselves and Halliday's theme and rheme were not opened. **[secondhand]** for Quirk; not found for Halliday.

### Recommendation for the project

Check each sentence's last position. If the new or important element is not there, test whether it can move there. This is a repair option, not a rule: a sentence may end on a code literal or a unit. **[inference]** For paragraph rhythm, no source opened gives a reading-science rule. Treat any "whole-text rhythm" criterion as the owner's model, not a finding. **[inference]**

### Relation to existing constraints

Matches the existing aim that a rewrite keeps meaning. A move to the stress position changes emphasis, so the node's intent must be known first.

## 3. Linguistics and pragmatics of intent

### Evidence

**Speech acts.** The Stanford entry defines a locutionary act as "an utterance of a meaningful sentence", describes illocutionary force (asserting, ordering, promising), and contrasts "urge" (illocution) with "persuade" (perlocution). Its section on the components of illocutionary force lists "degree of strength of the illocutionary point" (requesting versus insisting) and "degree of strength of the sincerity conditions". It defines direction of fit, with assertions fitting word to world and commands world to word. **[official]** Searle's five classes (assertive, directive, commissive, expressive, declarative) are in the Stanford "Pragmatics" entry. **[official]** This is a published basis for "same content, different force". It does not give a numeric scale. No source found assigns 0.1, 0.4, 0.8 values. **[inference]** for any numeric reading.

**Grice.** Verbatim from the Stanford "Pragmatics" entry: Quantity "Make your contribution as informative as is required" and "Do not make your contribution more informative than is required"; Manner "Be perspicuous", with submaxims "Avoid obscurity of expression", "Avoid ambiguity", "Be orderly". **[official]**

**Relevance theory.** Relevance is a matter of degree: more positive cognitive effects for less mental effort means more relevance. The cognitive principle is that "human cognition is geared towards the maximization of relevance". **[official]** The effect-versus-effort idea fits the owner's "processing load" axis and "why does this node exist" test. The step from relevance theory to "a node must have a purpose" is an **[inference]**.

**Appraisal Graduation.** A search summary says Graduation has force (intensity, quantity) and focus (sharpening or softening category boundaries), with hedges, downtoners and boosters as resources. **[secondhand]** A University of Reading slide deck on Martin & White was opened. It shows Engagement labels (pronounce, endorse, entertain, distance, counter) applied to engineering-research prose, and shows no Graduation definition. **[official · summary only]** Martin & White (2005) itself was not opened. Graduation is therefore a candidate vocabulary, not a verified scale.

### Recommendation for the project

Use three inputs for a node's role and weight: the speech-act class (inform, direct, commit, evaluate), the force-strength cues in the wording (modal verbs, boosters, hedges), and the consequence for the reader's next action. See section 5. **[inference]**

### Relation to existing constraints

Grice's Quantity and Manner already cover several owner items (comparatives with no target, trailing filler, vague pronouns). Reusing them avoids inventing a new term. Check `GLOSSARY.md` before adding "node" or "intent" as repository terms.

## 4. Psychology and information theory

### Evidence

**Embodied simulation.** Zwaan (2016, full text read) argues that sensorimotor and symbolic representations "mutually constrain each other" in discourse comprehension. He also says some comprehension may involve no detailed sensorimotor representation, for example when background knowledge is limited, and that earlier work biased findings toward symbolic primacy. He cites replications of perceptual-simulation predictions. **[official]** The Stanford "Embodied Cognition" entry says the action-sentence compatibility effect is reported as not reproducible (Morey et al. 2022; Teskey et al. 2025), and that abstract concepts are a standing problem. **[official]** Nothing opened shows that readers abstract the rhythm of a whole text. **[inference]**

**Information density.** Jaeger (2010, full text read) states Uniform Information Density: within the bounds of grammar, speakers prefer utterances that distribute information uniformly across the signal. "Information density" is roughly information per time, measured from predictability at choice points. He says UID "does not predict that every word provides the same amount of information". **[official]** Levy & Jaeger (2006) found speakers omit optional words more when the upcoming structure is predictable. Abstract only. **[official · summary only]** So UID is about predictability, not about emphasis or importance. It does not support "even density is an AI sign". It gives no reason to prefer uneven predictability in prose. **[inference]**

**Dependency length.** Warren & Gibson (2002, full text read) describe Gibson's (1998) proposal that complexity relates to the locality of integrations between heads, measured by the number of new discourse referents between them. Their experiments found complexity tracked the Givenness status of the embedded subject more than old-versus-new status. Their examples use first- and second-person pronouns as cheap embedded subjects, with test sentences built from nested relative clauses. **[official]** Futrell, Levy & Gibson (2020, full text read) report corpus evidence that words in a dependency tend to be close in linear order. **[official]** The stimuli are nested relative clauses, not parentheticals or technical prose; transfer is an **[inference]**. Gibson 1998 itself was not opened. **[secondhand]**

**Pronouns.** Only the referent-count and Givenness result above was read. Evidence on distant or ambiguous antecedents in running prose was not found. **[inference]**

**Negation.** An overview of the 2021 special issue and a pilot study (Dudschig et al.) report that children gave slower responses to negative than to affirmative directional instructions. The authors say negation in instructions "should be avoided if possible". Abstracts only; the pilot was small and used children. **[official · summary only]** For double negation the results differ: a Mandarin ERP study found no detectable downstream cost for a licensed double negation (2026 abstract). A study of Chinese poor readers found double negatives hardest (2024 abstract). **[official · summary only]** Litotes as a caution device was not found. **[inference]**

**Burstiness and perplexity.** GPTZero's page (2023, opened) defines perplexity as how likely a language model would choose the same words, and burstiness as how much perplexities vary over a document. It says models write with a consistent level of AI-likeness. A banner states that since autumn 2023 GPTZero no longer uses perplexity and burstiness. **[official]** Liang et al. (2023) report that GPT detectors misclassify non-native English writing as AI-generated. Abstract only. **[official · summary only]** Sadasivan et al. report that recursive paraphrasing lowers detection rates. Abstract only. **[official · summary only]** The Wikipedia page says its signs are "only potential signs of a problem, not the problem itself" and warns against treating them "as the problems to be fixed". About 16 percent of the page was read verbatim. **[official · summary only]**

### Recommendation for the project

Keep two axes apart. Intent says what a node is for. Load says what it costs the reader. Do not use burstiness or UID as an optimisation target. Use them, at most, as a post-hoc hint that a paragraph looks flat. **[inference]**

### Relation to existing constraints

The Wikipedia caveat applies to any new marker list: fixing markers one by one can make detection harder and may not improve the text.

## 5. Synthesis: operational criteria for an LLM rewriting a technical document

All of these are **[inference]** assembled from the evidence above, unless a source is named. They can be checked from text alone and use no numeric quotas.

**A. Assign each node a role.** Use the role that fits the reader's action:

1. Orient: context, purpose, definition (assertive).
2. Instruct: a step or command (directive).
3. Warn: a consequence the reader must avoid (directive plus consequence).
4. Decide: a choice with criteria (directive or evaluative).
5. Confirm: an expected result or check (assertive).
6. Detail: reference material the reader may skip (assertive).

**B. Assign each node a weight with three tests.** Weight is high when all that apply are met:

- Skipping or misreading the node changes what the reader does or risks (irreversible action, data loss, security).
- The node departs from the pattern the reader has just seen (a warning among steps).
- The wording signals strength: a strong modal, a boosted claim, an imperative with a consequence (Stanford: degree of strength; Graduation as candidate).

Weight is low when the node only supports or repeats another node. Use three levels (background, working, peak), not decimals. The owner's 0.1, 0.4, 0.8 are an abstract illustration; no source supports measuring them.

**C. Check shape for each section or paragraph.**

1. One function per paragraph (Gopen & Swan, [official]). If two roles share a paragraph, split it or demote one.
2. A section has at least one node the reader would recall. If every node has the same role and the same level, flag the section as flat.
3. A peak has context before it and a release after it: orient, build (steps), peak (warning or decision), release (result check, next step).
4. A warning appears before the action it concerns, not after.
5. After a dense passage, add a rest: a short sentence, a list, a table or a code block.
6. Deletion test: remove an emphasized node. If the reader's next action is unchanged, lower its weight or delete it.
7. Arrangement checks: apply the table in section 1 (phrase form, one foreground node per section, form contrast at the peak, no verbatim repeated warning, open loops closed, build longer than release). The table gives each check's source status.

**D. Check sentence-level load.** Each item maps to a mechanism:

| Owner item                                  | Mechanism                           | Check                                                                                                             |
| ------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Long subordinate clauses and parentheticals | Processing load                     | Keep a subject and its verb close; move an insertion to its own sentence. Evidence is on nested relative clauses. |
| Even passive voice                          | Information structure               | Use passive only when the actor is unknown or irrelevant, or the receiver is the topic. No primary source found.  |
| Even density and emphasis                   | Intent                              | Run checks B and C. UID does not support this item.                                                               |
| Comparative without a target                | Linguistic distance, Grice Quantity | Name the comparison target in the same sentence.                                                                  |
| Double negation, litotes                    | Load                                | Restate positively. Evidence on double negation is mixed.                                                         |
| Denying absent concepts                     | Intent, Grice Quantity              | State the positive fact. Keep a negation only if the reader expects the thing and must be told it is absent.      |
| Pronoun with unclear or distant antecedent  | Load                                | Repeat the noun when two candidates exist or the antecedent is not in the previous sentence.                      |
| Empty trailing -ing clause                  | Intent, relevance                   | Delete it if it adds no cause, effect or action (effort without effect).                                          |
| Crisp nodes make rhythm easier to catch     | Linguistic distance                 | One idea per sentence; end on the new or important element (Gopen & Swan, Wasow & Arnold).                        |

**E. Technical documentation specifically.** Emotion is low, but role still varies. Treat warning, decision and instruction as the high-weight roles, and background and detail as low. The owner's model reduces here to "does the page make the dangerous or irreversible step stand out and keep the rest quiet". Docs are often read non-linearly (search, jump to a heading), so shape must hold per section, not only per document. **[inference]**

**F. Where the music analogy breaks.**

- Music has no propositional content; a technical node has a truth value and an instruction.
- A reader controls pace, skips and re-reads; a listener does not. Sentence-level implicit prosody is documented (Fodor); a whole-text rhythm is not.
- Expectation theory is contested as a full account of musical emotion (Stanford).
- Groove research does not show that human timing beats quantized timing (Senn 2016), so the "quantized metronome" image has no support from that field.
- Peaks lose force when frequent. This is the analogy's most useful limit and is itself an **[inference]**.

### Relation to existing constraints

Keep the existing marker layer. Add the intent layer as a separate, optional pass with its own evidence, per `knowledge/skill-design/skill-design-principles.md`. Do not copy this note into the skill; the skill should carry only the checks it needs at runtime.

## Not verified

- Lerdahl & Jackendoff (1983), Meyer (1956), Huron (2006): primary text not opened. Descriptions are [secondhand]. Page access: MIT Press returned 403; the Erudit review is a scanned image PDF with no extractable text; the core.ac.uk Huron PDF returned 403.
- Schoenberg, Fundamentals of Musical Composition, and Caplin, Classical Form: not opened. Caplin's McGill pages returned 404, and a full copy hosted on a university course site was not opened. The sentence and period forms rest on the Open Music Theory textbook. Liquidation: not found.
- Huron (1992) "The ramp archetype" and Huron (2001) "Tone and Voice": no openable copy found; search summaries only. Huron (1989) on the number of followable voices, Fischer et al. (2021) and Fischer & McAdams (2025) are known only through the 2026 review.
- Margulis, _On Repeat_, and Marjieh et al.'s full text (only the abstract of the arXiv preprint was read; the PDF text was garbled). Berliner, Hodson and Lukkarinen on jazz interaction and comping: not opened. Call and response as a structural concept: not found.
- Open Music Theory chapter "Core Principles of Orchestration": only the opening was read. The Wagner (2014) paper is a student course paper and counts as [secondhand] for GTTM.
- Whether any arrangement check improves how readers experience technical prose: no source found. Every prose counterpart in the section 1 table is an [inference].
- Davies et al. (2013) and Madison et al. (2011) abstracts: not opened.
- Martin & White (2005) Graduation definitions: not opened.
- Gibson (1998) abstract and definitions: not opened. The cited host failed a TLS check.
- Quirk et al. (1972, 1985), Halliday theme and rheme: not opened.
- Processing cost of pronoun resolution with distant antecedents, passive voice use, litotes: no source found.
- Perplexity and burstiness as detection proxies: the GPTZero page and three paper abstracts were read; none of the full papers was.
- Whether a reader perceives text-level rhythm from intent changes: no source found.
- Whether clean STE-style nodes make rhythm easier to catch: no source found.
- The 2026 Mandarin double-negation ERP abstract (Xu & Lin) and the 2024 Chinese poor-reader abstract (Hu et al.) were read only as Europe PMC search records; no article page was opened, so they have no entry in Sources.
- The full Wikipedia "Signs of AI writing" page: about 16 percent read verbatim.

## Decisions for the owner

- Accept three weight levels (background, working, peak) in place of numeric values?
- Accept "node" and "intent" as repository terms, or keep them inside this skill's design notes only?

## Sources

- https://plato.stanford.edu/entries/speech-acts/: Austin's acts, direction of fit, strength components of illocutionary force (about 70 percent read).
- https://plato.stanford.edu/entries/pragmatics/: Searle's classes, Grice's maxims, relevance theory (about 65 percent read).
- https://plato.stanford.edu/entries/implicature/: Grice's maxims in short form (about 30 percent read).
- https://plato.stanford.edu/entries/embodied-cognition/: grounded language comprehension and its limits (about 60 percent read).
- https://viva.pressbooks.pub/openmusictheory/chapter/phrase-archetypes-unique-forms/: Open Music Theory, sentence and period archetypes (read in full).
- https://viva.pressbooks.pub/openmusictheory/chapter/hybrid-phrase-level-forms/: Open Music Theory, cadential idea and hybrid forms.
- https://viva.pressbooks.pub/openmusictheory/chapter/texture/: Open Music Theory, texture, melody and accompaniment, homorhythm.
- https://viva.pressbooks.pub/openmusictheory/chapter/core-principles-of-orchestration/: Open Music Theory, blend as the default in orchestration (opening read).
- https://gutenberg.org/files/33900/33900-h/33900-h.htm: Rimsky-Korsakov, Principles of Orchestration, melody over accompaniment and compound timbres.
- https://www.mcgill.ca/mpcl/files/mpcl/taher_2016_muspercept.pdf: Taher, Rusch & McAdams 2016, exact repetition lowers a line's salience, full text.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC13429554: Siedenburg et al. 2026 review of musical scene analysis, full text via Europe PMC.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3874841: Farbood & Upham 2013, tension ratings and Lerdahl's tension model, full text via Europe PMC.
- https://zenodo.org/records/887020/files/11799349_Modeling_Musical_Tension.pdf: Wagner 2014 student paper on tonal tension models and GTTM's four components.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3616255: Margulis 2013, repetition in music and speech; abstract read via Europe PMC.
- https://arxiv.org/abs/2402.06992: Marjieh et al. 2024 preprint, speech-to-song and prose-to-lyrics illusions; abstract read.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3259101: Keller & Schubert 2011, syncopation ratings; abstract read via Europe PMC.
- https://researchspace.bathspa.ac.uk/14271/1/14271.pdf: Burnard et al. 2021, silence in performance (Miles Davis, Glenn Gould), full text.
- https://plato.stanford.edu/entries/music/: the Meyer and Lerdahl & Jackendoff mentions in section 3.1 (about 37 percent read).
- https://press.uchicago.edu/ucp/books/book/chicago/E/bo28551887.html: publisher page for Meyer; blurbs and table of contents only.
- https://www.isca-archive.org/speechprosody_2002/fodor02_speechprosody.pdf: Fodor 2002, Implicit Prosody Hypothesis, full text.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3661722: Breen & Clifton 2013, eye-tracking support for implicit metrical representation.
- https://www.karlin.mff.cuni.cz/~maciak/NMST551/gopen_swan.pdf: a university-hosted copy of Gopen & Swan 1990.
- https://web.stanford.edu/~wasow/Paderborn.pdf: Wasow & Arnold, end-weight and given-before-new, full text.
- https://proceedings.neurips.cc/paper/2006/hash/c6a01432c8138d46ba39957a8250e027-Abstract.html: Jaeger & Levy 2006 abstract.
- https://sites.socsci.uci.edu/~rfutrell/readings/jaeger2010redundancy.pdf: Jaeger 2010, UID definition, full text.
- https://tedlab.mit.edu/tedlab_website/researchpapers/Warren_&_Gibson_2002_Cogn.pdf: Warren & Gibson 2002, referential processing and locality, full text.
- https://sites.socsci.uci.edu/~rfutrell/papers/futrell2020dependency.pdf: Futrell, Levy & Gibson 2020, dependency locality, full text.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4974264: Zwaan 2016, situation models and simulation, full text via Europe PMC.
- https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0094446: Witek et al. 2014, syncopation and groove.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5050221: Senn et al. 2016, microtiming and groove; abstract read via Europe PMC.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11297889: Wu et al. 2024, metrical structure and tension; abstract read via Europe PMC.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8660734: Dudschig et al. 2021 negation overview; abstract read via Europe PMC.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8660710: Dudschig et al. 2021 negation in instructions, pilot study; abstract read via Europe PMC.
- https://sites.reading.ac.uk/wp-content/uploads/sites/36/2018/09/Appraisal-Framework-KW.pdf: slide deck applying Appraisal Engagement labels to research prose; no Graduation definition.
- https://gptzero.me/news/perplexity-and-burstiness-what-is-it/: GPTZero's definitions and its note that it stopped using both measures.
- https://arxiv.org/abs/2304.02819: Liang et al. 2023 abstract, detector bias.
- https://arxiv.org/abs/2301.11305: Mitchell et al. 2023 DetectGPT abstract.
- https://arxiv.org/abs/2303.11156: Sadasivan et al. abstract, detection robustness.
- https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing: the page's own reliability caveats (partial read).
