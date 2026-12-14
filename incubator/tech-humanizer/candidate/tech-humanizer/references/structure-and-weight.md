# Structure and Weight

Use these steps for prose. Keep reference pages and lists of parallel entries flat: do not split, merge, or reword entries for weight. In a list of changes or steps, still put first an entry the reader must act on, such as a breaking change. Do not use these steps for text with no AI marker. For code comments, see [K1](ai-markers.md#k1-over-commented-trivial-code).

Use three weight levels. The main point is what the reader must do, decide, or remember. A working sentence carries a step, a condition, or a fact the reader uses. Background is the reason, history, or context the reader can skip.

## Order the whole text

Read the whole text before you edit a sentence.

1. Find what would change whether or how the reader uses the rest: the thing is retired, a deadline, a breaking change, a decision they must make. Make it the first sentence under the title or greeting, before any definition or description, and make it the only bold text in a document.
2. Then put what the text is about and who it is for, then what to do, then how it works and why.
3. Count the sentences under each heading. Where there are only one or two, move them into the section they serve and delete the heading.
4. Rewrite list rows that repeat a label or chain symbols, also in a status list or a mapping. Keep the number and every value:

   > - Task 1 — Setup: accounts — Done
   > - Small = old Basic plan = new Free plan

   > 1. Setup: accounts. Done.
   >
   > - Small: Basic on the old plan, Free on the new plan.

## Set the weight

Then do these steps for each section, paragraph, or step.

1. Find the one sentence the reader must act on, decide on, or remember. Mark it as the main point.
2. Put the main point first. Put only its prerequisite before it.
3. Write the main point as a short, direct sentence. Do not give another sentence in the same section the same form and strength, for example a second unconditional imperative.
4. Make background shorter, move it after the main point, or put it in a list, a table, or a note.
5. Before a warning or a decision, give the facts the reader needs. After it, write at most one sentence: a result check or a pointer.
6. When a sentence starts a condition, a goal ("To ...", "If ...") or a question, give the answer in the same paragraph or step.
7. List the items the section leaves open: a promised step, a term defined later, a risk without a remedy. Close each item in the same section, or flag it.

Exception: keep the source order when the reader already meets each prerequisite and warning where needed, and no sentence-level problem remains.

## Remove what the reader does not need

1. Delete a sentence that repeats the previous sentence. Do not repeat a warning word for word to stress it. Repeat a term only with the same meaning.
2. Leave out what the reader already knows from the text before it.
3. Never leave out a condition, warning, prerequisite, number, actor, or qualifier.
4. Delete only a sentence that repeats another, and the habits in SKILL.md Rewrite step 6. Every other sentence carries a fact. Keep that fact in plain words, even when the sentence is vague ("Greatly enhanced security posture" keeps "Improved security") or a side remark ("Most people skip this step").

## Shape the sentences

1. After a sentence with many numbers or conditions, write a short sentence or start a new paragraph.
2. When a paragraph asks the reader to track several parallel items, put them in a labeled list or table. Set no fixed count.
3. Keep terms, person, and tense the same. Change one only when the reader can see why.
4. Let length follow content. Do not vary sentence length for effect. A long sentence that carries one chain of clauses is acceptable.

> The service keeps a local cache for repeated requests and reloads configuration on restart. If the configuration has changed, you must restart the service after saving the file.

> If the configuration has changed, you must restart the service after saving the file. The service reloads configuration on restart. It keeps a local cache for repeated requests.

The edit puts the condition and order first. It keeps the requirement and both supporting facts.

## Compare force and fidelity

Do this step last, after the voice pass.

1. List the force markers in the source: modal verbs (may, might, can, must, should), qualifiers and scope (so far, usually, in the checks, for 12 accounts), stance (I think, in my opinion, IMO), observation framing (we found no failures), negations, numbers and units, named actors, the object of an approval or requirement, and conditions with their order.
2. Keep each marker in the result unless the user asks to change it.
3. Do not add an actor, a cause, an action item, or a claim the source does not state. If the source names no actor, name none.
4. Do not add a joke, emphasis, or attitude. Keep the source's doubt, warning strength, humor, and refusal.
5. Apply the learned profile to surface features only: sentence length, paragraph shape, contractions, and punctuation. An explicit user instruction wins.
6. Read the result in order. Point to the sentence that gives the answer, decision, or action. Check that each prerequisite and warning comes before the action it governs.
7. Restore each lost detail. Follow [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation) for protected wording.

When ASD-STE100 is selected, its sentence rules win ([asd-ste100.md](asd-ste100.md)).

## Sentence-level problems

- **Correction residue.** A user correction leaves a trace in the text, such as "(confirmed)", "updated", "as you noted", or "now correctly". Write the corrected fact as if it had always been there.
- **Overloaded sentence.** The reader must hold several clauses or insertions at once. Split it. For dashes, see [S4](ai-markers.md#s4-em-dash).
- **Passive voice.** Keep it when the actor is unknown or not relevant, or when the receiver is the topic. Name an actor only when the source names that actor for that action ([I5](ai-markers.md#i5-compliance-like-neutrality)). A pronoun such as "she" names an actor too.
- **Comparative without a baseline.** Flag a quality claim ("faster", "more robust") when the context does not show the baseline.
- **Double negation and litotes as caution.** See [L7](ai-markers.md#l7-synthetic-caution).
- **Denying a concept.** See [L3](ai-markers.md#l3-negative-parallelism). Keep it when it corrects a belief the reader likely holds.
- **Pronoun.** Give it one clear antecedent, normally in the previous sentence. If not, repeat the noun.
- **Trailing -ing clause.** See [C4](ai-markers.md#c4-dangling-participial-commentary).
