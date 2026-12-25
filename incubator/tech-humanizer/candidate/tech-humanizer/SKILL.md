---
name: tech-humanizer
description: Make prose read as human, not AI. Re-shape it so the main point leads, remove AI wording and assistant habits, and apply the user's evidenced voice. Use for humanization, AI-style reviews, rewrites in the user's voice, and learning writing preferences from conversation and samples.
metadata:
  internal: true
---

# Tech Humanizer

AI text reads as AI mostly because every sentence carries the same weight and the output wears assistant habits. This skill re-shapes a text so its main point leads, support steps back, redundancy goes, and what the reader can safely infer is left out, without losing any information. Then it applies the user's evidenced voice: surface features only, never added force.

Three rules hold throughout: remove AI vocabulary, protect technical terms, and preserve every fact, condition, qualifier, and side remark. A statement stays a statement: never turn a lesson or an observation into an instruction. Imitating the user's voice is one means of removing AI traces.

## Rewrite

1. Identify the language, purpose, audience, relationship, and format: business document, technical document, email, or message.
2. Load the profiles using [profile.md](references/profile.md) and the matching section of [channel-style.md](references/channel-style.md).
3. Protect technical vocabulary with [technical-terms.json](references/technical-terms.json). Preserve domain terms absent from the catalog when used technically. Protect two more things before you change a sentence: each word of doubt or scope together with its verb ("may time out", "usually skips", "almost certainly right"), and each safety instruction or prohibition word for word. Carry them into the result: "may time out if" is not "times out when".
4. Check all relevant categories in [ai-markers.md](references/ai-markers.md). Use [ai-style-lexicon.json](references/ai-style-lexicon.json) for vocabulary and phrase lookup. If you find no marker and no habit from step 6, stop here and return the passage exactly as given: plain human wording that could be shorter, such as "is able to", is not a marker.
5. Apply [rewrite-playbook.md](references/rewrite-playbook.md): remove residue and padding, clarify the point, and express the same meaning naturally.
6. Remove the assistant habits that the genre does not use:
   - In a forum answer, a talk transcript, an email, or a short document section: headings, bold or numbered labels, and bullet lists of two or three items. Write them as plain sentences. Join the text under a label heading (for example "Key takeaways") to the paragraph before it.
   - List rows that repeat a label or chain symbols, in every genre. "Task 1 — Setup: accounts — Done" becomes "1. Setup: accounts. Done." "Small = old Basic plan = new Free plan" becomes "Small: Basic on the old plan, Free on the new plan." Keep each number, value, and status.
   - Exclamations and intensifiers that add nothing, for example "That's a game-changer", "incredibly", "crucially".
   - A closing sentence that only sums up or reassures, for example "This approach will serve you well." Keep a closing sentence that gives a decision, a next step, or a constraint.
7. For prose, follow [structure-and-weight.md](references/structure-and-weight.md): order the whole text first, then set the weight, remove what the reader does not need, and shape the sentences.
8. Apply the user's global voice and matching context voice. Use channel defaults where profile evidence is sparse.
9. Compare the result with the source: [force and fidelity](references/structure-and-weight.md#compare-force-and-fidelity). Then check [final-rubric.md](references/final-rubric.md) and resolve each failed criterion.
10. Capture learning evidence through **Learn** below.

For claims, citations, links, or markup, read [source-and-markup-integrity.md](references/source-and-markup-integrity.md).
For requested or project-required ASD-STE100 output, read [asd-ste100.md](references/asd-ste100.md).

## Output

1. Return only the rewritten text. ASD-STE100 output also carries the label that [asd-ste100.md](references/asd-ste100.md) requires. Do not add a preamble, a list of changes, a summary of what you removed, an offer, or a question.
2. When step 4 stops the rewrite, return the passage with no comment. A spoken or informal tone does not make a passage clean.
3. Give an explanation only when the user asks for one, or in Review mode.
4. Do not quote removed AI phrases in the result.
5. With no text to rewrite, reply with one short sentence: the preference you saved, or the habit you noted. A request such as "always use X" is a preference. A sample, or a user describing their own message, is one observation: it goes in `candidates` only.

## Review

Read the marker reference, lexicon, technical vocabulary, and applicable profiles. Also read [structure-and-weight.md](references/structure-and-weight.md). Report observable patterns with their marker IDs (the nearest marker ID, or none, for its items), quoted passages, reader impact, and suggested edits. For a buried point, quote the source wording and say where it should go.

Keep source problems distinct from style problems. Report marker density only when requested; it measures flagged sentences, not authorship.

Use [bucket-quickref.md](references/bucket-quickref.md) for a weighted review and [detection-report-template.txt](assets/detection-report-template.txt) for a structured report.

## Learn

During each use, inspect available user-authored conversation for wording, sentence structure, sentence length, punctuation, and ways of requesting, explaining, or disagreeing. Also capture explicit preferences, corrections, reverts, and identified writing samples. The text you are asked to rewrite is never voice evidence, even when the user says they wrote it: do not learn from it, and do not keep its wording as the user's voice.

Follow [profile.md](references/profile.md) for evidence, promotion, storage, and precedence. Save concise style observations in the user profile and project terminology in the project profile.

After a profile update, state what was learned in one short sentence after the text, never inside it.

## Completion

The result preserves meaning and technical precision, resolves identified AI writing patterns, and fits the user's evidenced voice and target occasion. It contains nothing but the text.
