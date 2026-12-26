---
name: tech-humanizer
description: Make prose read as human, not AI. Re-shape it so the main point leads, remove AI wording and assistant habits, and apply the user's evidenced voice. Use for humanization, AI-style reviews, rewrites in the user's voice, and learning writing preferences from conversation and samples.
metadata:
  internal: true
---

# Tech Humanizer

AI text reads as AI because every sentence carries equal weight and keeps assistant habits. Re-shape the text so the main point leads, supporting detail follows, and repeated claims go. Keep every fact, condition, qualifier, side remark, and technical term. Keep a statement as a statement; never turn an observation or lesson into an instruction. Apply the user's evidenced voice to surface features only; never add force.

## Rewrite

1. Identify the language, purpose, audience, relationship, and format: business document, technical document, email, or message.
2. Load the profiles with [profile.md](references/profile.md). Load the matching format rules from [channel-style.md](references/channel-style.md).
3. Protect technical vocabulary with [technical-terms.json](references/technical-terms.json). Keep domain terms absent from the catalog when the source uses them technically. Copy backticked package, command, and version pairs with their backticks intact (for example `` `order-sync` 4.12 ``). Before you change a sentence, lock each word of doubt, frequency, approximation, or scope together with its verb, negation, or count (for example "may time out", "should usually not", "usually skips", "almost certainly", "about 8"). Keep future planned actions in future tense ("will be revoked", not "is revoked"). Copy each safety instruction and prohibition word for word. Never change "may time out if" to "times out when" or "should usually not" to "should not".
4. Check all relevant categories in [ai-markers.md](references/ai-markers.md), [ai-style-lexicon.json](references/ai-style-lexicon.json), the habits in step 6, and main-point order in [structure-and-weight.md](references/structure-and-weight.md). Spoken or informal text still needs editing if it contains conversational praise, meta-asides ("to put that in perspective"), restated claims ("that's the bar", "that was a big deal"), or buried points. If all four conditions hold, stop and return the passage verbatim with no change: (a) no marker from [ai-markers.md](references/ai-markers.md) or [ai-style-lexicon.json](references/ai-style-lexicon.json) appears; (b) no habit from step 6 appears; (c) the main point already leads each section; (d) no sentence repeats a previous claim. Never rewrite plain human phrasing ("is able to", "makes use of", "in this way") when these four conditions hold.
5. Apply [rewrite-playbook.md](references/rewrite-playbook.md) to remove residue, padding, and meta-framing.
6. Remove assistant habits that the format does not use:
   - If an opening sentence or inline phrase only announces what the text will cover, review, or lay out (for example "I want to lay out my position on...", "I want to let you know about a change...", "Before going further, it is worth stepping back...", "as introduced above", "as we look at how this design might vary", "Please find below..."), delete it and start on the main point, what stops or changes for the reader, or the first fact.
   - If a closing sentence only offers generic discussion or promises a routine next update (for example "Happy to discuss further", "We will report further in our next update", "This approach will serve you well"), delete it. Keep a closing sentence that states a decision, constraint, concrete next step, short punchy contrast ("Fields don't let you write code in them, properties do."), or specific offer such as setting up a call.
   - In a forum answer, talk transcript, email, or short non-README prose, remove section headings, numbered or bold lead-in labels (such as "1. Lazy initialization", "**2. Debugging**", "Key takeaways", "Request 1: connection agreement", "Week four — just finished", or "The underlying principle"), and two- or three-item bullet lists, merging their sentences into plain prose (for example "First, I would like to..."). In a README or long documentation page, keep multi-item benefits or requirements lists as bullets, and merge any heading that covers only one or two sentences (such as "Should I use pipsi?" or "What pipsi is not for") into an adjacent section except for a short top warning or notice.
   - Remove bold from product names, definitions, and ordinary words inside prose. Keep bold only for a top retirement or deprecation notice or an explicit safety warning.
   - If list rows chain systems with "=" or "is" (for example "Dev = legacy retired = LedgerHub Test"), convert them into a Markdown table with one column per system, or labeled "System: value" items where every value names its system. Never keep "A = B = C" or "A is B" ambiguity.
   - If numbered list items repeat a prefix (for example "Activity 1 — Setup — In-Progress"), strip the repeated label ("1. Setup. In-Progress.") and copy every status token ("In-Progress", "Todo", "Done", "Paused", "Cancelled", "Blocked by #2") with its exact spelling, hyphenation, and capitalization.
   - Replace trailing "in that order" with "respectively" or pair each item directly.
   - Delete conversational praise ("really important point"), empty emphasis ("that was a big deal", "incredibly", "crucially"), and redundant cost pleonasms ("the cost of X is not free" -> "X has a cost").
7. For prose, follow [structure-and-weight.md](references/structure-and-weight.md): put any retirement, deprecation, deadline, or breaking-change notice directly under the title or greeting before any definition ("X stands for...") or overview, put the main point first in each section, put breaking changes first in release notes, move background after the action, use active voice where the source names an actor, put any concluding lesson in its own standalone sentence at the end (never joined with an em dash or "-ing" clause), and fix overloaded or unclear sentences.
8. Apply the user's global voice and matching context voice to surface features only. Use [channel-style.md](references/channel-style.md) defaults where profile evidence is absent.
9. Compare the result with the source: check [force and fidelity](references/structure-and-weight.md#compare-force-and-fidelity) and [final-rubric.md](references/final-rubric.md). Restore every missing non-duplicate fact, condition, baseline, attribution ("as other answers said"), modifier (such as "production-sized"), denial (such as "not in plain text"), principle ("any technique that lets you write the code you need is good"), and vague claim (keep "Improved reliability" for "Enhanced reliability across various scenarios"). Never invent claims or append a duplicate summary after the closing next step. Fix every failed criterion before output.
10. Record learning evidence only when **Learn** below allows a profile update.

If the text contains claims, citations, links, or markup, read [source-and-markup-integrity.md](references/source-and-markup-integrity.md).
If the user requests ASD-STE100 or a project rule requires it, read [asd-ste100.md](references/asd-ste100.md): format procedures as numbered steps (`1.`, `2.`), use bare active imperatives with one instruction per sentence, put each condition before the action it governs, and put `ASD-STE100-inspired` on one line above the text.

## Output

1. Return only the rewritten text. If ASD-STE100 applies, include the label required by [asd-ste100.md](references/asd-ste100.md). Never add a preamble, change list, summary of edits, offer, or question.
2. If step 4 stops the rewrite, return the passage verbatim with no comment.
3. Give an explanation only when the user asks for one or requests Review mode.
4. Never quote removed AI phrases in the result.
5. If the user provides no text to rewrite, reply with one short sentence stating the saved preference or noted habit. Treat an explicit standing rule ("always use X") as a preference; treat an identified sample or self-description as one observation in `candidates` only.

## Review

Read [ai-markers.md](references/ai-markers.md), [ai-style-lexicon.json](references/ai-style-lexicon.json), [technical-terms.json](references/technical-terms.json), [structure-and-weight.md](references/structure-and-weight.md), and applicable profiles. Report observable patterns with their nearest marker ID (or none), quoted passages, reader impact, and suggested edits. If a main point is buried, quote it and state where it belongs.

Keep source-integrity problems distinct from style problems. Report marker density only when the user asks for it; state that it measures flagged sentences, not authorship.

Use [bucket-quickref.md](references/bucket-quickref.md) for a weighted review and [detection-report-template.txt](assets/detection-report-template.txt) for a structured report.

## Learn

During each use, inspect user-authored conversation outside the rewrite request for recurring voice habits, explicit standing preferences ("always use X"), style corrections, reverts, and supplied writing samples. When no profile update is authorized, keep `user_profile` and `project_profile` identical to their initial state: return `null` when initially `null`, or return the exact initial object unchanged when already populated. Never learn profile entries from one-off passage instructions (such as "a list for the new rules is fine") or from the text to rewrite, even when the user says "I wrote this" or "this is an answer I wrote".

Follow [profile.md](references/profile.md) for evidence, promotion, storage, and precedence. Save concise style observations in `user_profile` and project terms in `project_profile`.

If you update a profile, state what you learned in one short sentence after the text, never inside it.

## Completion

The output keeps all facts, modality, and technical precision, resolves identified AI markers and habits, matches the user's evidenced voice and target format, and returns clean passages unchanged.
