# Structure and Weight

Follow these steps for prose. Keep `Flat CLI / API / Config Reference` pages and lists of parallel entries flat: keep source entry order, keep option names, units, and destructive warnings verbatim, replace verbose default padding with `Default: X.` or `No default.`, and do not split, merge, or reorder entries for emphasis. Apply SKILL.md Rewrite step 6 row cleanup to all lists. In release notes and change lists, put breaking changes and required migration actions first. Do not run these steps on text that stopped at SKILL.md step 4. For code comments, see [K1](ai-markers.md#k1-over-commented-trivial-code).

Use three weight levels. The main point tells the reader what to do, decide, or remember. A working sentence gives a step, condition, or fact the reader uses. Background gives the reason, history, or context the reader can skip.

## Order the whole text

Read the whole text before you edit a sentence.

1. Find any notice that changes whether or how the reader uses the remaining text (such as "no longer maintained", "retired", a deadline, a breaking change, or an overall status rating). Put that notice directly under the title or greeting as bold paragraph text (for example, ``**`logpack` is no longer maintained as of 2026-10-01.**``) rather than creating a new one-sentence `##` heading, before any definition ("X stands for..."), acronym expansion, or overview, and apply bold only to that notice, an explicit safety warning, or a section heading where the occasion uses headings (with no trailing period inside bold headings).
2. If the text is an undecided `Design Doc / RFC` comparing options without a chosen decision, put the problem scope and quantitative constraints first, each option with its concrete metrics and tradeoffs next, and the undecided decision status and decision criteria last; never move an undecided status sentence ahead of the options it compares. If the text is a chronological debugging story in `Engineering Blog / Opinion Essay`, keep `context -> problem -> failed attempt -> working fix -> measured result` in sequence after the opening hook; do not hoist the fix ahead of the problem it solved. Otherwise, put what the document is about and who it is for next, then the decision or what the reader must do, then how it works and why. Do not reorder `Flat CLI / API / Config Reference` entries.
3. In a forum or Q&A answer (such as a Stack Overflow answer), talk transcript, email, or short handbook or non-README prose, remove section headings (including 1–2-sentence headings such as `## Why this works` and `## A note on module design`), numbered or bold lead-in labels (such as `**1. Lazy initialization**`, `**2. Debugging**`, `**The underlying principle**`, "Key takeaways", "Request 1: connection agreement", or "Week four — just finished"), conversational meta-hedges (`I think you may be starting from...`, `That said,`), decorative bold or italics (`**static state**`, `*right granularity*`), and two- or three-item bullet lists, merging their sentences into plain prose while keeping all `If` conditions intact. When merging a short `If`-branch list (`If it protects static state... If it protects instance state...`) and its closing summary (`That rule will almost always...`) into plain prose in a forum or Q&A answer, keep the question, both `If` branches, and the closing remark in one cohesive paragraph. In a README, long documentation page, or `Launch Post`, keep multi-item benefits, features, or requirements lists as unordered bullets, and in a README or long documentation page merge any heading covering only one or two sentences (such as "Should I use pipsi?" or "What pipsi is not for") into an adjacent section except for a short top warning or notice.

## Set the weight

Apply these steps to each section, paragraph, or step.

1. Find the one sentence the reader must act on, decide on, or remember. Mark it as the main point.
2. Put the main point first, except when an undecided `Design Doc / RFC` places problem scope and options before the undecided status. Put only its prerequisite before it.
3. Write the main point as a short, direct sentence. Do not give another sentence in the same section an unconditional imperative of equal strength.
4. On the first pass, isolate any operational safety prohibition (`Operators must not...`) into its own standalone paragraph or list item so later passes do not reorder it. If a safety prohibition or condition already has a step number in a numbered procedure (`1.`, `2.`, `3.`), keep its step number (`3.`) instead of converting that step into an unnumbered paragraph.
5. If an operational note or runbook contains a time-triggered escalation step, put that escalation step in its own standalone paragraph or list item. Keep background behavior and endpoint details separate from prohibition blocks and escalation blocks, and keep every modality word (`may`, `might`, `should`, `usually`, `almost certainly`) verbatim.
6. If an API migration section lists two or more changed request parameters or response fields, put those field changes in a short list or table.
7. If an `Incident Postmortem / RCA` supplies action items, owners, or due dates in the source, always format them as a bulleted list (`- ...`) separate from the timeline link, never packed into one paragraph. If the source omits action items, owners, or due dates, do not invent them.
8. Shorten background, move it after the main point, or place it in a list, table, or note. Compress a multi-sentence secondary tradeoff or cost note into one concise sentence so the main argument keeps the weight (for example compress "The cost of separation is not free, however. Splitting the deferred... This is a real, ongoing cost..." to "However, separating them creates more work for the garbage collector.").
9. Before a warning or decision, state the facts the reader needs. After it, write at most one sentence: a result check or a pointer. In a destructive procedural step, place both the precondition and the irreversibility consequence before the command (`Drop legacy_id only after... Removing it cannot be undone without... Run dbctl drop-column legacy_id.`). Remove synthetic-caution litotes (`not uncommon`, `not one to take lightly`, `not taken lightly`, `not without risk`).
10. If a sentence opens a condition, goal ("To ...", "If ..."), or question, state the answer in the same paragraph or step.
11. List any open item in the section: a promised step, a term defined later, or a risk without a remedy. Close each item in the same section, or flag it.
12. Put any concluding lesson or takeaway in its own standalone sentence at the end, never joined to an earlier impact sentence with an em dash or trailing "-ing" clause.

Exception: if each prerequisite and warning already stands before the action it governs and no sentence-level problem remains, keep the source order.

## Remove what the reader does not need

1. Before you delete or shorten any introductory clause or background sentence, copy every quantitative bound, data volume, duration, and rate (such as `roughly 1.4 TB compressed per month`, `90 days`) into the opening problem statement.
2. Delete a sentence only when it repeats the previous claim or matches a habit in SKILL.md step 6. Do not repeat a warning word for word to stress it. Repeat a term only with the same meaning.
3. Leave out what the reader already knows from the preceding sentences.
4. Never delete a condition, warning, prerequisite, number, baseline, modifier (such as "production-sized"), denial (such as "not stored in plain text"), explicit reporting period scope (`the past fortnight and the next three weeks`), stated activity summary (`analysed implementation options`), actor, or qualifier.
5. Rewrite every non-duplicate vague claim in plain words instead of deleting it (keep "Improved reliability" for "Enhanced reliability across various scenarios", and keep "Updated the documentation" for "Updated the documentation to be more comprehensive"). Keep side remarks (such as "Most people skip this step").

## Shape the sentences

1. After a sentence or block with many numbers or conditions, write a short sentence, paragraph break, list, or table.
2. If three or more consecutive sentences in a narrative or opinion passage open with the same grammatical frame (such as `Before..., X did not..., We tried...`) or consecutive paragraphs open with the same parallel frame (`For a team of...` / `For a startup of...`), vary or join adjacent sentences without adding facts. Never delete a finite subject and verb (`We tried raising...`) leaving an ungrammatical `-ing` fragment (`Raising max_connections from 200 to 500 first, and honestly, it made things worse.`). Do not apply this rule to a `Flat CLI / API / Config Reference` or a `Strict STE` procedure.
3. If the occasion is `Engineering Blog / Opinion Essay`, `PR Review / Dev Reply`, `Team Email`, or `Personal Essay / Talk / Launch Post` and the user profile does not require formal uncontracted prose, replace textbook transitions (`However,`, `It simply means`) and use natural contractions (`don't`, `doesn't`, `isn't`, `won't`, `shouldn't`, `it's`, `we'll`, `I'll`) and brief peer transitions; avoid choppy staccato bursts in narrative paragraphs. When a profile or occasion requires contractions, contract natural negatives and auxiliaries (`have not` -> `haven't`, `does not` -> `doesn't`, `is not` -> `isn't`, `will not` -> `won't`, `should not` -> `shouldn't`).
4. If a paragraph asks the reader to track several parallel items, put them in a labeled list or table. Set no fixed item count.
5. If two variables or settings map one-to-one to two targets, use "respectively" or pair each variable directly with its target instead of trailing "in that order".
6. If a sentence starts with "it", "this", or "they", place it directly after the sentence that introduces its noun, or repeat the noun (write "The rollback restored..." instead of leaving "It restored..." after an unrelated sentence).
7. Keep terms, person, and tense consistent. Change one only when the reader can see why.
8. Let length follow content. Do not vary sentence length for effect. Keep one clear chain of clauses in a single sentence when it reads naturally.

> The service keeps a local cache for repeated requests and reloads configuration on restart. If the configuration has changed, you must restart the service after saving the file.

> If the configuration has changed, you must restart the service after saving the file. The service reloads configuration on restart. It keeps a local cache for repeated requests.

The edit puts the condition and order first. It keeps the requirement and both supporting facts.

## Compare force and fidelity

Run this check last, after applying voice.

1. List every force marker in the source: modal verbs (may, might, can, must, should), adverbs of frequency or scope (so far, usually, almost certainly, in the checks, for 12 accounts), first-person stance markers (`in my opinion`, `in my view`, `I think`, `I don't think`, `I would`, `I'd`, `I expect`), earned qualitative force words (`devastating`, `critical`), observation framing (we found no failures), negations, numbers, quantitative background bounds, paired timestamp+timezone anchors (`08:14 UTC to 08:33 UTC`), units, status tokens (`In-Progress`, `Todo`, `Blocked by #2`), named actors, causal attributions, the object of an approval or requirement, and conditions with their order.
2. Keep every marker, status spelling, every backticked tool, package, command, flag, or identifier (`` `pgbouncer` ``, `` `order-sync` 4.12 ``), modal verb (`may`, `might`, `can`, `must`, `should`—never rewrite a declarative modal statement like `Operators must not...` or `they should skip...` into a bare imperative like `Do not...` or `Skip...`), restrictive conditional anchor (`only if`, `unless`, `until`), stance marker, earned qualitative force word (`devastating`, `critical`), paired timestamp+timezone anchor, and scope adverb in the result unless the user asks to change it. Remove empty AI hype (`invaluable`, `pivotal`, `groundbreaking`). Keep "usually" inside "should usually not" and keep "almost certainly". Keep stance markers intact even in formal business or position emails.
3. Keep the causal attribution stated in the source: if the source states a configuration or code change fixed a problem, never credit a preparatory upgrade or migration with fixing it.
4. Use active voice whenever the source names the actor for that action (such as "Maria Okafor deployed 4.12" and "Maria killed the migration"). Never invent an actor, cause, action item, owner, due date, or claim: if the source uses passive voice with no actor (such as "A rollback script was run"), keep the actor unnamed.
5. Never add a joke, emphasis, or attitude. Keep the source's doubt, warning strength, humor, and refusal.
6. Keep one clear hedge when the source states unconfirmed understanding (write "As I understand it," instead of stacked "My understanding – not confirmed – is that").
7. Apply the learned profile to surface features and matching reasoning rules with `carve_outs` respected. An explicit user instruction wins.
8. Read the result in order. Point to the sentence that gives the answer, decision, or action. Verify that each prerequisite and warning stands before the action it governs.
9. Restore any lost detail. Follow [Verbatim Preservation](rewrite-playbook.md#verbatim-preservation) for protected wording.

If `Strict STE` applies, its sentence rules win ([asd-ste100.md](asd-ste100.md)).

## Sentence-level problems

- **Correction residue.** Remove traces of a user correction such as "(confirmed)", "updated", "as you noted", or "now correctly". State the corrected fact directly.
- **Overloaded sentence.** If a sentence forces the reader to hold several clauses or insertions at once, split it. For dashes, see [S4](ai-markers.md#s4-em-dash).
- **Passive voice.** Keep passive voice when the actor is unknown or irrelevant, or when the receiver is the topic. Name an actor only when the source names that actor for that action ([I5](ai-markers.md#i5-compliance-like-neutrality)). Remember that a pronoun such as "she" also names an actor.
- **Comparative without a baseline.** Flag a comparative claim ("faster", "more robust") if the context states no baseline.
- **Double negation and litotes as caution.** See [L7](ai-markers.md#l7-synthetic-caution).
- **Denying a concept.** See [L3](ai-markers.md#l3-negative-parallelism). Keep a denial when it corrects a belief the reader likely holds (such as "We do not store them in plain text").
- **Pronoun.** Give each pronoun one clear antecedent in the previous sentence, or repeat the noun.
- **Trailing -ing clause.** See [C4](ai-markers.md#c4-dangling-participial-commentary).
