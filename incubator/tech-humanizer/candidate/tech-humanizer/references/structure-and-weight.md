# Structure and Weight

Follow these steps for prose. Keep reference pages and lists of parallel entries flat: do not split, merge, or reword entries for emphasis. Apply SKILL.md Rewrite step 6 row cleanup to all lists. In release notes and change lists, put breaking changes and required user actions first. Do not run these steps on text that stopped at SKILL.md step 4. For code comments, see [K1](ai-markers.md#k1-over-commented-trivial-code).

Use three weight levels. The main point tells the reader what to do, decide, or remember. A working sentence gives a step, condition, or fact the reader uses. Background gives the reason, history, or context the reader can skip.

## Order the whole text

Read the whole text before you edit a sentence.

1. Find any notice that changes whether or how the reader uses the remaining text (such as "no longer maintained", "retired", a deadline, a breaking change, or an overall status rating). Put that notice directly under the title or greeting, before any definition ("X stands for..."), acronym expansion, or overview, and apply bold only to that notice or an explicit safety warning.
2. Put what the document is about and who it is for next, then what the reader must do, then how it works and why.
3. In a forum answer, talk transcript, email, or short non-README prose, remove section headings, numbered or bold lead-in labels (such as "1. Lazy initialization", "**2. Debugging**", "Key takeaways", "Request 1: connection agreement", or "Week four — just finished"), and merge their sentences into plain prose. In a README or long documentation page, keep multi-item benefits or requirements lists as bullets, and merge any heading that covers only one or two sentences (such as "Should I use pipsi?" or "What pipsi is not for") into an adjacent section except for a short top warning or notice.

## Set the weight

Apply these steps to each section, paragraph, or step.

1. Find the one sentence the reader must act on, decide on, or remember. Mark it as the main point.
2. Put the main point first. Put only its prerequisite before it.
3. Write the main point as a short, direct sentence. Do not give another sentence in the same section an unconditional imperative of equal strength.
4. Shorten background, move it after the main point, or place it in a list, table, or note. Compress a multi-sentence secondary trade-off or cost note into one concise sentence so the main argument keeps the weight (for example compress "The cost of separation is not free, however. Splitting the deferred... This is a real, ongoing cost..." to "However, separating them creates more work for the garbage collector.").
5. Before a warning or decision, state the facts the reader needs. After it, write at most one sentence: a result check or a pointer.
6. If a sentence opens a condition, goal ("To ...", "If ..."), or question, state the answer in the same paragraph or step.
7. List any open item in the section: a promised step, a term defined later, or a risk without a remedy. Close each item in the same section, or flag it.
8. Put any concluding lesson or takeaway in its own standalone sentence at the end, never joined to an earlier impact sentence with an em dash or trailing "-ing" clause.

Exception: if each prerequisite and warning already stands before the action it governs and no sentence-level problem remains, keep the source order.

## Remove what the reader does not need

1. Delete a sentence only when it repeats the previous claim or matches a habit in SKILL.md step 6. Do not repeat a warning word for word to stress it. Repeat a term only with the same meaning.
2. Leave out what the reader already knows from the preceding sentences.
3. Never delete a condition, warning, prerequisite, number, baseline, modifier (such as "production-sized"), denial (such as "not stored in plain text"), actor, or qualifier.
4. Rewrite every non-duplicate vague claim in plain words instead of deleting it (keep "Improved reliability" for "Enhanced reliability across various scenarios", and keep "Updated the documentation" for "Updated the documentation to be more comprehensive"). Keep side remarks (such as "Most people skip this step").

## Shape the sentences

1. After a sentence with many numbers or conditions, write a short sentence or start a new paragraph.
2. If a paragraph asks the reader to track several parallel items, put them in a labeled list or table. Set no fixed item count.
3. If two variables or settings map one-to-one to two targets, use "respectively" or pair each variable directly with its target instead of trailing "in that order".
4. If a sentence starts with "it", "this", or "they", place it directly after the sentence that introduces its noun, or repeat the noun (write "The rollback restored..." instead of leaving "It restored..." after an unrelated sentence).
5. Keep terms, person, and tense consistent. Change one only when the reader can see why.
6. Let length follow content. Do not vary sentence length for effect. Keep one clear chain of clauses in a single sentence when it reads naturally.

> The service keeps a local cache for repeated requests and reloads configuration on restart. If the configuration has changed, you must restart the service after saving the file.

> If the configuration has changed, you must restart the service after saving the file. The service reloads configuration on restart. It keeps a local cache for repeated requests.

The edit puts the condition and order first. It keeps the requirement and both supporting facts.

## Compare force and fidelity

Run this check last, after applying voice.

1. List every force marker in the source: modal verbs (may, might, can, must, should), adverbs of frequency or scope (so far, usually, almost certainly, in the checks, for 12 accounts), stance markers (I think, in my opinion, IMO), observation framing (we found no failures), negations, numbers and units, status tokens (In-Progress, Todo, Blocked by #2), named actors, the object of an approval or requirement, and conditions with their order.
2. Keep every marker, status spelling, backticked package-and-version pair (`` `order-sync` 4.12 ``), and scope adverb in the result unless the user asks to change it. Keep "usually" inside "should usually not" and keep "almost certainly".
3. Use active voice whenever the source names the actor for that action (such as "Maria Okafor deployed 4.12" and "Maria killed the migration"). Never invent an actor, cause, action item, or claim: if the source uses passive voice with no actor (such as "A rollback script was run"), keep the actor unnamed.
4. Never add a joke, emphasis, or attitude. Keep the source's doubt, warning strength, humor, and refusal.
5. Keep one clear hedge when the source states unconfirmed understanding (write "As I understand it," instead of stacked "My understanding – not confirmed – is that").
6. Apply the learned profile to surface features only: sentence length, paragraph shape, contractions, and punctuation. An explicit user instruction wins.
7. Read the result in order. Point to the sentence that gives the answer, decision, or action. Verify that each prerequisite and warning stands before the action it governs.
8. Restore any lost detail. Follow [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation) for protected wording.

If ASD-STE100 is selected, its sentence rules win ([asd-ste100.md](asd-ste100.md)).

## Sentence-level problems

- **Correction residue.** Remove traces of a user correction such as "(confirmed)", "updated", "as you noted", or "now correctly". State the corrected fact directly.
- **Overloaded sentence.** If a sentence forces the reader to hold several clauses or insertions at once, split it. For dashes, see [S4](ai-markers.md#s4-em-dash).
- **Passive voice.** Keep passive voice when the actor is unknown or irrelevant, or when the receiver is the topic. Name an actor only when the source names that actor for that action ([I5](ai-markers.md#i5-compliance-like-neutrality)). Remember that a pronoun such as "she" also names an actor.
- **Comparative without a baseline.** Flag a comparative claim ("faster", "more robust") if the context states no baseline.
- **Double negation and litotes as caution.** See [L7](ai-markers.md#l7-synthetic-caution).
- **Denying a concept.** See [L3](ai-markers.md#l3-negative-parallelism). Keep a denial when it corrects a belief the reader likely holds (such as "We do not store them in plain text").
- **Pronoun.** Give each pronoun one clear antecedent in the previous sentence, or repeat the noun.
- **Trailing -ing clause.** See [C4](ai-markers.md#c4-dangling-participial-commentary).
