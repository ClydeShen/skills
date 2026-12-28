# ASD-STE100

ASD-STE100 Simplified Technical English defines writing rules and a controlled dictionary for technical documentation. Issue 9 was released on 2025-01-15. It permits subject-specific technical nouns and verbs.

Sources: [official overview](https://www.asd-ste100.org/about_STE.html), [official FAQ](https://www.asd-ste100.org/STE_faq.html), [official standard](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf).

## Three-Tier Selective Simplification Selector

Select one tier per passage or section before editing prose.

| Tier               | When to select                                                                                                                                                                                                                                                                                   | Carve-outs                                                                                                                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Strict STE`       | Technical document paragraphs or sections that are **procedural** and involve an `ordered list`, `unordered list`, `action`, or `steps` (reader-performed actions, safety prohibitions, or time-triggered escalation steps), or when requested by the user or an explicit project specification. | Do not apply to non-procedural `unordered list`s or tables: route `Flat CLI / API / Config Reference` entries to `Preserve-Intact`, and keep feature, highlight, or changelog bullets in READMEs or release notes as unordered bullets or prose without forced imperative numbering. |
| `STE80 Structural` | Bloated multi-clause explanatory prose in technical documents, design docs, incident postmortems, engineering blogs, and PR replies.                                                                                                                                                             | Do not enforce a 20-word ceiling or chop running Track A narratives into uniform short sentences.                                                                                                                                                                                    |
| `Preserve-Intact`  | `Flat CLI / API / Config Reference` entries, feature or changelog lists, quoted spans, clean human passages that stop at SKILL.md step 4, and spoken or personal-voice passages.                                                                                                                 | Strip verbose `This option is used to` / `The default value is X.` / `There is no default value.` / `which can be` padding in flat references per [rewrite-playbook.md](rewrite-playbook.md).                                                                                        |

## Apply Strict STE

1. Before you rewrite a procedural block, check whether it already uses numbered active imperatives (`1.`, `2.`), condition before action, one instruction per sentence, and exact source maintenance verbs and protected tokens. If all of those hold, stop and return the procedural block unchanged.
2. Remove AI-style markers and padding first.
3. Format procedural steps as numbered items (`1.`, `2.`) in the exact order the reader performs them. If a safety prohibition or condition already has a step number in a numbered procedure (`1.`, `2.`, `3.`), keep its step number (`3.`) instead of converting that step into an unnumbered paragraph.
4. Split every compound imperative joined by `and` into separate numbered steps or separate single-action sentences (`Loosen the four screws. Remove the cover.`, never `Loosen the four screws and remove the cover.`; `Install the cover. Tighten the screws to 2.5 N·m.`, never `Refit the cover and tighten the screws`).
5. Put each `If` or `Before` condition before the command or action it governs, except keep restrictive conditional anchors (`only if`, `unless`, `until`) verbatim—never drop `only` or rewrite `Do X only if Y.` as `If Y, do X.` (keep `Do X only if Y.` or write `Only if Y, do X.`). In a destructive procedural step, place both the precondition and the irreversibility consequence before the command (`Drop legacy_id only after... Removing it cannot be undone without... Run dbctl drop-column legacy_id.`), and remove synthetic-caution litotes (`not uncommon`, `not one to take lightly`, `not taken lightly`, `not without risk`).
6. Use bare active imperatives for unmodalized actions and use each word with one consistent meaning and part of speech. Keep every modal verb (`may`, `might`, `can`, `must`, `should`) intact: never rewrite a declarative modal statement (`Operators must not...`, `they should skip...`) into a bare imperative without its modal (`Do not...`, `Skip...`).
7. Keep exact source maintenance action verbs (`replace`, not `install`; `restore`, not `connect again`).
8. Keep protected commands, backticked identifiers, URLs, compound technical terms, minimums or limits (`at least five minutes`), and paired safety conditions intact; do not enforce rigid `<= 20` word or `<= 3` noun-stack limits that would split safety conditions or mutate identifiers.
9. Add no step, check, tool, warning, transition or bridge sentence (such as `If both preconditions pass, rotate the secret.`), or explanatory rationale that the source does not contain.
10. Keep `Strict STE` strictly silent: never output `ASD-STE100-inspired` or any STE100 header, tag, or compliance label above or inside the rewritten text.

## Apply STE80 Structural

1. Remove AI-style filler, announcement openers, and empty closings first.
2. Repair buried main points and overloaded multi-clause sentences using [structure-and-weight.md](structure-and-weight.md).
3. Isolate safety prohibitions and time-triggered escalations into standalone blocks.
4. Keep running narrative paragraphs connected without uniform short-sentence chopping.

## Apply Preserve-Intact

1. Keep `Flat CLI / API / Config Reference` entry order, option names, types, values, units, and destructive warnings verbatim while stripping verbose entry scaffolding (`Default: X.`, `No default.`).
2. Keep feature, highlight, and changelog bullets as unordered lists or prose unless the source gives ordered actions.
3. Keep quoted spans, clean human baselines, and spoken or personal-voice passages intact.
