# Final rewrite check

Verify criteria before output. With shell tools, run `node scripts/check-prose.mjs diff <src> <out>` ([check-prose.mjs](../scripts/check-prose.mjs); `--allow-em-dash` if profile-mandated) and `node scripts/check-profile.mjs validate|unchanged ...` ([check-profile.mjs](../scripts/check-profile.mjs)).

- **Output** ([asd-ste100.md](asd-ste100.md)): Rewritten text only (or verbatim if stopped at `SKILL.md` step 4); zero preambles, logs, offers, quoted AI phrases, or STE100 labels.
- **Force** ([Compare force and fidelity](structure-and-weight.md#compare-force-and-fidelity)): Keep claims, modals (never bare imperatives), adverbs, restrictive conditionals, hedges, earned force words, and causal attribution; invent zero actors, causes, owners, or dates.
- **Protected Text** ([Verbatim Preservation](rewrite-playbook.md#verbatim-preservation)): Copy safety/legal terms, backticked tokens/versions, expansions, modifiers, status/dependency tags, bounds, timestamps+timezones, `[Name]`, citations, code/diagrams, and scope caveats verbatim.
- **Terminology** ([technical-terms.toon](technical-terms.toon)): Keep domain terms/spellings; apply project terms; keep plain verbs when unmarked.
- **AI Patterns** ([ai-markers.md](ai-markers.md), [rewrite-playbook.md](rewrite-playbook.md)): Strip AI markers, boilerplate, meta-framing, pleonasms, hype, clichés, decorative emphasis, trailing periods in bold headings, row prefixes, `=`-chains, and `S12` glyphs; cut unnecessary `—` unless profile-mandated or stopped unchanged.
- **Evidence** ([source-and-markup-integrity.md](source-and-markup-integrity.md)): Narrow unsupported specificity with `[Needs source: <missing>]`; strip leaked retrieval/tracking tokens silently without `[Needs source]`.
- **Voice & Profile** ([profile.md](profile.md#voice-and-precedence)): Apply 6-tier `concept + fact` precedence with `carve_outs`, then occasion defaults; keep profiles byte-identical on rewrite-only turns.
- **Structure & Occasion** ([Pass 1](structure-and-weight.md#pass-1-structural-diagnosis-and-representation-plan), [channel-style.md](channel-style.md)): Match Pass 1 triage, representation rules, updated cross-refs, and occasion shapes.
- **Strict STE** ([asd-ste100.md](asd-ste100.md)): Numbered steps, split `and` imperatives, condition-first, intact modals/verbs, zero added rationale, fixed-point pass, silent output.
- **Convergence** ([ai-markers.md#weighted-review-heuristic](ai-markers.md#weighted-review-heuristic)): Re-running `SKILL.md` step 4 stops unchanged.

In Review mode, verify diagnosis/bucket accuracy and apply these criteria to edits.
