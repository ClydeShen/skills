# Intent and Rhythm

Use this workflow for prose. For code comments, see [K1](ai-markers.md#k1-over-commented-trivial-code).

## Intent

Read the section heading and surrounding text. Find the source sentence or clause that answers the reader's question or tells them what to do, decide, or expect. Then check each paragraph or step for conditions, exceptions, or consequences that change how they use that point. Keep the original passage when the reader already encounters those details where they need them and no [sentence-level problem](#sentence-level-problems) remains.

## Rhythm

Edit the location and sentence boundaries of the source material.

1. **A prerequisite arrives too late.** Put it before the action or in the same sentence. Place a warning before the step it governs. Keep the order of dependent steps and keep each exception attached to the action it limits.
2. **Background buries the answer, decision, or result.** Move the point to the first place where it can be understood. Put the reason or background after it when the reader can understand the point on its own.
3. **A sentence hides the point among several claims.** Give the point its own sentence. Keep the reason, condition, or consequence explicit when you split it.

Keep parallel entries in a reference page parallel. Let sentence length follow the content of each sentence.

> The service keeps a local cache for repeated requests and reloads configuration on restart. If the configuration has changed, you must restart the service after saving the file.

> If the configuration has changed, you must restart the service after saving the file. The service reloads configuration on restart. It keeps a local cache for repeated requests.

The edit puts the condition and order first. It keeps the requirement and both supporting facts.

## Check the edit

Read the revised passage in order. Point to the sentence that gives the answer, decision, or action. Check that each prerequisite and warning appears by the time the reader reaches the affected action. Compare it with the source and restore any lost detail, changed condition or dependency, and any change in [force](#force). Follow [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation) for protected wording.

## Force

Keep the force the source has: doubt, warning strength, humor, refusal. Never add jokes, emphasis, or attitude.

A learned profile adjusts surface features: sentence length, paragraph shape, contractions, and punctuation. It never adds force. An explicit user instruction still wins.

## Information

Move or reweight information. Never lose it.

- Delete only verbatim or near-verbatim restatement and filler that carries no information.
- A vague claim that carries information stays. Make it concrete from the source, or flag it as needing evidence ([source-and-markup-integrity.md](source-and-markup-integrity.md)).

## Clean sentences

One idea, or one chain of clauses, per sentence keeps the rhythm easy to follow. There is no length cap: a long sentence that carries one chain is fine.

When ASD-STE100 is selected, its sentence rules win ([asd-ste100.md](asd-ste100.md)).

## Sentence-level problems

- **Correction residue.** A user correction changes the text and leaves no trace, such as "(confirmed)", "updated", "as you noted", or "now correctly". Write the corrected fact as if it had always been there.
- **Overloaded sentence.** The reader must hold several clauses or insertions at once. Split it. For dashes, see [S4](ai-markers.md#s4-em-dash).
- **Passive voice.** Fine when the actor is unknown or irrelevant, or when the receiver is the topic. Name a known actor who matters ([I5](ai-markers.md#i5-compliance-like-neutrality)).
- **Comparative without a baseline.** Flag a quality claim ("faster", "more robust") when context does not show the baseline. Most comparatives are clear in context.
- **Double negation and litotes as caution.** See [L7](ai-markers.md#l7-synthetic-caution).
- **Denying a concept.** See [L3](ai-markers.md#l3-negative-parallelism). Fine when it corrects a belief the reader likely holds.
- **Pronoun.** Its antecedent must be one clear candidate, normally in the previous sentence. Otherwise repeat the noun.
- **Trailing -ing clause.** See [C4](ai-markers.md#c4-dangling-participial-commentary).
