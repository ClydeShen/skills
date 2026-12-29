# ASD-STE100

ASD-STE100 Simplified Technical English (Issue 9, 2025-01-15) defines writing rules and a controlled dictionary permitting domain nouns and verbs ([overview](https://www.asd-ste100.org/about_STE.html), [FAQ](https://www.asd-ste100.org/STE_faq.html), [standard](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf)).

## Three-Tier Selective Simplification Selector

| Tier                     | When to select                                                                                                                       | Carve-outs                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `Strict STE`             | Operational procedures (runbooks, migration guides, CLI/maintenance sequences) with reader-executed steps, or explicit STE requests. | Never apply to conceptual lists, takeaways, checklists, flat references, or README/release/guide bullets.                |
| `Explanatory Structural` | Bloated multi-clause prose in technical docs, design docs, postmortems, blogs, and PR replies.                                       | No 20-word ceiling; do not chop running narrative paragraphs.                                                            |
| `Preserve-Intact`        | `Flat CLI / API / Config Reference` entries, feature/changelog lists, quotes, passages stopped at `SKILL.md` step 4, spoken voice.   | Strip verbose `This option is used to` / `The default value is X.` padding ([rewrite-playbook.md](rewrite-playbook.md)). |

## Apply Strict STE

1. If a procedural block already uses numbered active imperatives (`1.`, `2.`), condition before action, one instruction per sentence, and exact source verbs/tokens, return it unchanged.
2. Strip AI markers and padding first.
3. Number steps (`1.`, `2.`) in execution order; keep existing step numbers (`3.`) on prohibitions/conditions inside numbered procedures.
4. Split compound `and` imperatives into separate steps or sentences (`Loosen the four screws. Remove the cover.`; `Install the cover. Tighten the screws to 2.5 N·m.`).
5. Put `If`/`Before` conditions first while keeping `only if`/`unless`/`until` verbatim (`Do X only if Y.` or `Only if Y, do X.`). Before destructive commands, put precondition and irreversibility consequence (`Delete old_index only after confirming zero active queries. Dropping an index cannot be undone without rebuilding. Run service index drop old_index.`), and strip litotes (`not uncommon`, `not without risk`).
6. Use bare active imperatives only for unmodalized actions, keeping one meaning per word. Keep every modal (`may`, `might`, `can`, `must`, `should`) intact; never turn modal statements into bare imperatives.
7. Keep exact maintenance verbs (`replace`, not `install`; `restore`, not `connect again`).
8. Keep commands, backticked identifiers, URLs, compound terms, limits (`at least five minutes`), and paired safety conditions intact; ignore rigid `<= 20`-word or `<= 3`-noun-stack caps that break safety conditions or identifiers.
9. Add no step, check, tool, warning, bridge line, or rationale absent from the source.
10. Keep `Strict STE` silent: never emit `ASD-STE100-inspired` or any STE100 header, tag, or label.

## Apply Explanatory Structural & Preserve-Intact

- **Explanatory Structural:** Remove filler/openers/closings first; repair main points and overloaded sentences per [structure-and-weight.md](structure-and-weight.md), isolating prohibitions/escalations while keeping narratives connected.
- **Preserve-Intact:** Keep flat reference order, names, types, units, and warnings verbatim (`Default: X.`, `No default.`); keep unordered feature/changelog bullets, quotes, clean baselines, and personal voice intact.
