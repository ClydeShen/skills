# Research: accurate icon selection from long catalogs

Date: 2026-12-21. Subject: how an agent using the architecture-diagram skill can pick the right icon from a catalog of about 1,860 entries accurately and with few tokens. Context: v2 seeds only warn on an unresolved icon (`UNRESOLVED_COMPONENT_ICON`), and a local audit of 24 agent-generated specs found that agents often name a service correctly while the lookup misses it. The owner cannot judge the options alone and asked for evidence.

Confidence markers:

- **[official]**: the relevant part of the named primary source was read on this date.
- **[measured, local]**: a number from this repository's own catalog, audit data or a simulation script. The scripts are in the session scratchpad and are not committed. Gold labels were written by the author, not by the owner.
- **[inference]**: the author's judgment or a proposal. Nothing here is accepted. Token counts use 4 characters per token, a rule of thumb, not a tokenizer measurement.

## Overview

| Question                                              | Finding                                                                                                                                                                                                  | Strength | Confidence                       |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------- |
| What fails today?                                     | Naming variants (acronym, plural, vendor prefix, renamed product, product variant), not missing icons. 73 of 85 unresolved rows have a bundled icon; the exact lookup resolves 1 of them.                | Strong   | [measured, local]                |
| Does a larger score-based lookup fix it?              | No. Top-1 BM25 or trigram auto-accept links wrong icons (8 and 12 wrong of 51) and links plain-box cases (11 and 20 of 21). Retrieval is good for candidates (recall@5 78 to 82%), unsafe for decisions. | Strong   | [measured, local]                |
| What does deterministic normalization fix?            | Prefix strip, plural fold and catalog-derived acronyms give 0 wrong links and 40 of 51 correct. A family rule raises that to 43 but links a sub-feature to its parent in 1.4% of a synthetic round trip. | Medium   | [measured, local]                |
| Does the literature support candidates then decision? | Yes. Entity linking separates candidate generation from disambiguation, uses alias tables and treats "no entity" as a first-class outcome. BLINK retrieves then reranks.                                 | Medium   | [official] (partly), [inference] |
| What do the agent vendors advise for tool output?     | Return high-signal fields, prefer meaningful names to opaque IDs, offer a concise format, write actionable errors. Closed enums fit small sets; strict-mode schemas have complexity limits.              | Strong   | [official]                       |
| Where should the decision sit?                        | Hybrid: the compiler resolves unambiguous identities, the agent sees at most five candidates only when the compiler cannot decide.                                                                       | Medium   | [inference]                      |

## 1. Measured baseline

**Catalog size.** 1,864 usable entries, 40 vendors. AWS 956 entries (881 distinct titles), Azure 711 (665), Kubernetes 80, Google Cloud 46, Microsoft Fabric 22; 35 other vendors have 1 to 4 entries each. 1,670 distinct lower-cased titles. 34 titles occur in more than one vendor (for example `OpenAI`, `User`). 144 titles repeat inside one vendor with different palettes; the existing `paletteRank` already picks one. [measured, local]

**Reading cost if the agent saw the titles.** A deduplicated title list is about 16,300 characters for AWS (about 4,100 tokens), 12,500 for Azure (about 3,100) and 33,000 for all vendors (about 8,300). Reading `catalog.json` is 855 KB. Both are ruled out by the token-economy constraint. [measured, local; tokens are [inference]]

**Cost of one lookup today.** `find-icon.mjs --batch` returns the full entry plus placement for each hit: 6,461 characters for five hits (about 1,600 tokens), most of it style strings the agent never needs. A miss costs about 130 characters. [measured, local]

**Audit** (24 specs, 455 components): 212 resolved, 85 named but unresolved, 158 with `icon` null or omitted. [measured, local, earlier audit]

| Group of the 85 unresolved rows                                                            | Rows | Right outcome                                                              |
| ------------------------------------------------------------------------------------------ | ---- | -------------------------------------------------------------------------- |
| Bundled icon exists under another spelling (SQS, ECR, Key Vault, Azure Firewall, ALB, ...) | 73   | The bundled icon                                                           |
| Not bundled or would borrow another product (Stripe, Datadog, Grafana, Git)                | 12   | Plain box. Today's suggestions (Data Box, Secrets Manager) would be wrong. |

Of the 158 null or omitted rows, 46 name a service with a bundled icon (GitHub, GitHub Actions, Cloudflare, OpenAI, Pinecone, Langfuse, Salesforce, Function app, Logic app, Web app, Argo CD, MCP server); the other 112 are workloads, actors and unbundled SaaS where a plain box is right. The 46 are classified by component id, a rough proxy. [measured, local]

## 2. Deterministic normalization and an alias index

What it does: lower-case; strip a vendor prefix; fold plurals on both sides; drop stop words; derive acronyms from the catalog itself (initials of each title, with and without "Service", plus a vendor-letter prefix such as `a` for `AKS`); match with spaces removed (`ArgoCD`); optionally map a variant to its family; a small curated table for renames the catalog cannot reveal (`EC2 Container Registry`, `VPN Gateway` to `Virtual Network Gateways`, `Entra ID`, `Azure AI Search` to `Cognitive Search`).

Simulation on 51 resolvable gold queries (34 taken from the audit, 17 probes I added) and 21 queries whose right answer is a plain box. "In-sample" means the rule was shaped by the audit failures; "probe" queries were added afterwards. [measured, local]

| Method                                                             | Correct auto-link (in-sample / probe) | Wrong auto-link | Plain-box cases linked (of 21) |
| ------------------------------------------------------------------ | ------------------------------------- | --------------- | ------------------------------ |
| M0 current `findBestEntry` (exact title)                           | 8 / 8 (16)                            | 0               | 0                              |
| M1 current `--batch` (aliases + suggestions)                       | 23 / 11 (34)                          | 0               | 0                              |
| M2a normalize only (prefix, plural)                                | 20 / 13 (33)                          | 0               | 1 (`Agents` to `Agent`)        |
| M2b + catalog-derived acronyms and compact match                   | 23 / 17 (40)                          | 0               | 1                              |
| M2c + family prefix rule                                           | 26 / 17 (43)                          | 0               | 1                              |
| M2d + curated alias table (written after the failures: optimistic) | 33 / 17 (50)                          | 0               | 1                              |
| M3 BM25 top-1 auto-accept                                          | 25 / 13 (38)                          | 8               | 11                             |
| M4 trigram cosine top-1 auto-accept                                | 26 / 13 (39)                          | 12              | 20                             |

Row-level on the 85 unresolved audit rows (73 with a bundled icon): M0 resolves 1, M1 58, M2c 56, M2d 72; none links a wrong icon, and all four keep the 12 plain-box rows plain. [measured, local]

Two hazards [measured, local]:

- **Generic one-word titles.** Resolving the component label for plain-box ids linked 3 of 32 (`cart` to `Cart`, `agents-eu` to `Agent`, `stack-us` to `Stack`). Resolve only a name the agent supplies as `icon`, and only for components that are not `workload` or `actor`.
- **Family rule.** A synthetic round trip (flip the last letter `s` of each of 1,708 vendor and title pairs) mapped 24 cases (1.4%) to a shorter parent title, such as `Pinpoint APIs` variant to `Pinpoint`. Without the family rule the same test gave 0 wrong, 55 ambiguous (singular and plural titles that both exist) and 143 no match. A family fallback should be a reported, reviewable decision, not silent.

Remaining miss after M2d: `MCP server` to `Model Context Protocol`, a semantic link no string method finds.

## 3. Entity linking literature

Entity linking maps a mention to a knowledge-base entry. The pipeline splits into candidate generation and disambiguation. Our problem is the same shape with a flat KB and no context sentence. [inference]

| Source                                                                                      | What it contributes                                                                                                                                                   | Use here [inference]                                                                        |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| BLINK, Wu et al., EMNLP 2020 [official]                                                     | Retrieval with a bi-encoder, then re-ranking with a cross-encoder.                                                                                                    | The two-stage shape. The encoders need a trained model, out of scope for zero dependencies. |
| Mihalcea and Csomai, Wikify!, CIKM 2007; Milne and Witten, CIKM 2008 [search excerpts only] | Anchor-text statistics: link probability (anchor uses over mentions) decides whether to link; commonness (prior of each sense) plus relatedness decides which entity. | A curated alias table is our anchor-text index. Its prior is the paletteRank default.       |
| Ling, Singh and Weld, TACL 2015 [official, abstract only]                                   | Names candidate generation, type prediction and coherence as separable parts and evaluates a simple modular system.                                                   | Evaluate candidate generation and the final decision separately.                            |

"No entity" (NIL) handling was not found in the pages opened; treating it as an outcome and measuring it is the author's design choice, supported by our own result that auto-linking the top score links 11 to 20 of 21 plain-box cases.

## 4. Retrieval and rerank without dependencies

| Technique                | Feasible in zero-dependency Node                                                     | Measured here [measured, local]                                                       |
| ------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| BM25 over title tokens   | Yes, about 25 lines                                                                  | Candidate recall@1/3/5/10: 38/39/40/41 of 51. Top-1 accept: 8 wrong.                  |
| Character trigram cosine | Yes, about 15 lines                                                                  | recall@1/3/5/10: 39/41/41/42. Top-1 accept: 12 wrong.                                 |
| Current `suggestTitles`  | Exists                                                                               | recall@1/3/5/10: 38/41/42/42. Returns nothing for `SQS`, `Stripe` (no token overlap). |
| Embeddings               | No. Needs a model file or a network call, a new dependency and a per-update rebuild. | Not measured; out of scope.                                                           |

BM25 is the Robertson and Zaragoza probabilistic relevance framework scoring function with term saturation and length normalization [official, abstract and bibliographic data via search; the PDF text did not open]. On titles of two to four words, length normalization and idf add little over token overlap; the unsolved queries (`SQS`, `ECR`, `ALB`) have no token overlap at all, so no lexical retriever helps them. Trigrams come from approximate lexicon matching (Zobel and Dart 1995, [official], abstract only). Candidates from any of them reach 78 to 82% recall at five; acronyms and renames need the derived-acronym index or a curated alias. [inference]

## 5. Constrained choice and token economy for the agent

What the vendors state [official]:

| Source                                        | Guidance                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anthropic, Writing effective tools for agents | Return "only high signal information". Agents handle natural-language names "significantly more successfully" than cryptic identifiers; resolving UUIDs to meaningful names improved retrieval precision. Offer a `response_format` enum (concise or detailed); in their example concise used about a third of the tokens and omitted IDs, and IDs stay in the detailed mode for follow-up calls. Combine pagination, filtering and truncation with defaults, and steer the agent when truncating. Errors should be specific and actionable, "rather than opaque error codes or tracebacks". |
| Anthropic, Define tools                       | Return "semantic, stable identifiers" and only the fields the agent needs for its next step. Descriptions are the most important factor; state when to use and not to use the tool.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Anthropic, Skill authoring best practices     | Scripts save tokens because only their output enters context. Scripts should handle errors, and validators should list the valid options (their example: "Available fields: ..."). Avoid offering many options; give a default.                                                                                                                                                                                                                                                                                                                                                              |
| Anthropic, Strict tool use and schema rules   | `strict: true` guarantees the input matches the schema. Limits: 20 strict tools, 24 optional parameters, 16 union parameters per request; a larger schema fails with "Schema is too complex for compilation". No enum-size limit is stated.                                                                                                                                                                                                                                                                                                                                                  |
| OpenAI, Structured Outputs                    | Up to 1,000 enum values in a schema; above 250 values in one enum their strings may total 15,000 characters; 120,000 characters in all names and enum strings.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| OpenAI, Function calling                      | "Use enums and object structure to prevent invalid states." "Don't make the model fill arguments you already know." Fewer than 20 functions per turn is a soft suggestion.                                                                                                                                                                                                                                                                                                                                                                                                                   |

Implications [inference]:

- A closed enum of titles does not fit this skill. The skill is a CLI run through a shell, not a registered tool with a schema. A 1,670-title enum is above the 1,000-value OpenAI limit and would add about 8,000 tokens to every call on the vendors that do accept it. A per-vendor enum (AWS 881 titles, about 4,100 tokens) still pays that cost on every request.
- Names, not IDs, are the right handle. Within one vendor a title is unique after `paletteRank` picks the palette, so the agent needs no ID. IDs remain useful only to pin a specific palette variant, behind a detailed flag.
- Output should use the concise format by default: `query -> vendor | title`, with style and placement behind `--full`.
- The error message is where steering belongs: name the exact titles to retype, as the Skills guidance on validator messages says.

## 6. Where the decision sits

| Option                                                                                 | Wrong-icon risk                                                                                                 | Tokens (agent)                                                 | Agent effort                     | Verdict [inference]                        |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------- | ------------------------------------------ |
| Agent decides from a lookup tool                                                       | Medium. Depends on the agent copying a suggestion correctly; the audit shows agents skip lookups and keep null. | One extra call per ambiguous service; no gate if skipped.      | High; an extra step to remember. | Weakest. Failure is silent.                |
| Compiler resolves, silent fallback                                                     | Medium. Scores or family rules can link a related service.                                                      | Lowest.                                                        | None                             | Violates "never borrow a related service". |
| Compiler resolves only unambiguous identities; ambiguous or unknown returns candidates | Lowest. Auto-link only on exact, plural-folded, derived-acronym or curated matches (0 wrong in the simulation). | About 10 tokens per resolved name; about 70 per ambiguous one. | Low. Fix only the printed ones.  | Recommended.                               |

The compiler already knows the vendor from the scope chain and already warns on `UNRESOLVED_COMPONENT_ICON`; the change moves the lookup into it, so no prior agent action is required. This matches "Don't make the model fill arguments you already know" for vendor and palette. [inference]

## 7. Evaluation plan

Build the fixture from the audit, keep it flat in size and report three numbers, not one score.

| Item                  | Definition                                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fixture               | One row per distinct (context vendor, query): expected title list or NIL. Start with the 72 rows used here (51 resolvable, 21 plain-box); take the labels from the owner's review of the audit TSV. |
| Wrong-icon rate       | Auto-linked rows whose title is not in the gold list, divided by auto-linked rows. Gate: 0 on the fixture.                                                                                          |
| NIL accuracy          | Plain-box rows left plain. Gate: 21 of 21, plus 0 of the 32 audit ids linked by label.                                                                                                              |
| Candidate recall at 5 | Of rows the compiler does not auto-link, those whose gold title is in the five candidates. Report with and without the alias table.                                                                 |
| Synthetic round trip  | Each catalog title with variants (prefix, case, plural flip, derived acronym). Gate: no variant maps to a different title; ambiguity is allowed.                                                    |
| Held-out check        | Write the alias table before looking at the probe rows, or collect fresh specs; the M2d numbers above are optimistic because the table followed the failures.                                       |

## 8. Recommended design [inference]

1. **One resolver module**, shared by the compiler and `find-icon.mjs`. Order: exact title (case-insensitive) in the scope vendor, then third-party vendors; then normalized match (prefix strip, plural fold, compact form); then catalog-derived acronym; then the curated alias table, keyed by vendor and limited to renames of the same service. Stop at the first rule that yields exactly one title.
2. **No silent family fallback and no score-based auto-link.** A family match (`Aurora PostgreSQL` to `Aurora`, a DNS endpoint to `DNS Private Resolver`) is allowed only through the curated table, so each one is a named, reviewed decision.
3. **Resolve only what the agent claims.** Run the resolver when `icon` is a string. When `icon` is omitted on a service, external or data component, run it on the label and report the result as a note, never on `workload` or `actor`. `icon: null` always means plain.
4. **Ambiguity is an error with candidates.** Cross-vendor collision (`OpenAI`, `User`) without a vendor, or no match: print the query, the vendor context and at most five candidates (BM25 top three, trigram top two, de-duplicated) as `vendor | title`. If no candidate has token or trigram overlap, print "no bundled icon; use plain box" and nothing else, so an unbundled product (Stripe, Datadog) is not tempted toward `Data Box`.
5. **Concise lookup output.** `find-icon.mjs --batch` prints one line per query; `--full` restores today's output.
6. **Reporting.** The compile summary lists each resolution that was not an exact match, so the owner sees `ECR -> Elastic Container Registry`.

Token estimates [inference]:

| Case                                               | Today                                                                                                             | Proposed                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 20 components, 14 resolve silently in the compiler | 20 lookups at about 330 tokens = about 6,600 if every hit is looked up; in practice agents skip and lose the icon | 0 agent tokens for the 14; a one-line note each in the summary (about 12 tokens, 170 total) |
| 6 ambiguous or unknown                             | about 130 characters each, no useful candidates                                                                   | about 70 tokens each (query, context, up to five `vendor                                    | title` lines), 420 total |
| Instructions in `SKILL.md` and `drawio.md`         | The lookup paragraph and alias hints                                                                              | One sentence: name the service exactly; the compiler prints fixes                           |
| Catalog or enum in context                         | 4,100 to 8,300 tokens                                                                                             | 0                                                                                           |

## Not verified

- Gold labels are the author's. Titles such as `Cognitive Search` for Azure AI Search and `Entra Identity` for Entra ID were judged from the catalog and the existing aliases, not from the vendor's current product naming. The catalog entries themselves (renamed products, `Endpoint` versus `Endpoints`) were not checked against the provider.
- The curated alias table in M2d was written after seeing the failures, so its 33 and 50 correct are optimistic. M2c is the closer estimate of what generalizes: 43 of 51, with `MCP server`-style semantic links unsolved.
- The 46 bundled-but-omitted rows were classified from component ids, not from labels.
- BM25 formula and parameters were not read; the PDF would not open as text. Wikify! and Milne and Witten were read only as search excerpts. Zobel and Dart was not opened (the PDF URL returned 404). Ling et al. was read at abstract level and has no NIL discussion on the page; no primary source on NIL conventions (for example TAC-KBP) was opened.
- OpenAI's function-calling and structured-outputs pages and Anthropic's pages were read through a summarizing fetch; numbers quoted above came from that summary. Anthropic states no enum-size limit; whether a very large enum compiles was not tested.
- No model was run. How reliably an agent copies one of five candidates, and whether it still skips lookups, is unmeasured and should be tested by the owner's real-agent trial.
- Token counts use 4 characters per token.

## Owner decisions (2026-12-21)

The owner accepted the recommended design in section 8 and these answers:

1. The compiler resolves icons; the agent names the service.
2. Product-variant to family links only through the curated alias table.
3. An omitted `icon` on a component that is not a `workload` or `actor` may be tried by label, reported as a note and never applied automatically.
4. An unbundled product stays a plain box; it never borrows a cloud palette's same-name service.

## Owner decisions (2026-12-22): fewer repair rounds

These replace the "error, let the author fix it" part of section 8 and answer 3 above. The compiler settles clear cases and reports each one as a note:

1. An icon name that matches no bundled title under any provider and has no close candidate becomes a plain box (`ICON_NOT_BUNDLED`).
2. A component with `icon: null` or no `icon`, whose label is exactly the name of a bundled third-party product, takes that icon (`ICON_FROM_LABEL`). Case, spacing and plural variants count as the same name; acronyms and aliases do not.
3. Everything else stays with the author: ambiguous names, names with close candidates and names that exist only under another provider are errors.

The alias table also links Azure `Blob Storage` to `Storage Accounts`, the resource that holds it.

Limits on case 2: workloads and actors never take an icon by label. A component that states another vendor keeps its plain box. Cloud titles (`Cart`, `Queue`) and the Kubernetes and Microsoft Fabric sets (`API`, `Job`, `Report`) are excluded because they contain ordinary words.

## Decisions for the owner (answered above)

1. **Who resolves.** Approve moving the resolution into the compiler (hybrid, section 6) instead of keeping a lookup the agent must remember to run.
2. **Family matches.** Allow product-variant to family links (Aurora PostgreSQL to Aurora) only through the named alias table, or reject them (plain box). The measured alternative, a silent prefix rule, mislinked 1.4% of a synthetic test.
3. **Unlabelled services.** When a service component has no `icon`, may the compiler try its label (reported as a note), or must the agent always claim the identity? Label resolution linked `Cart` and `Agent` for workloads, so it would apply only to non-workload roles.
4. **Gold set.** Review the 72-row fixture labels (especially the 17 probes and the third-party names) and decide whether an unbundled product that exists in a cloud palette under another vendor (Grafana, Azure Managed Grafana) must stay a plain box.

## Sources

All opened on 2026-12-21. "Search excerpt" means only search-result text was read.

- [Anthropic, Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents): high-signal output, names versus IDs, `response_format`, token limits, error messages.
- [Anthropic, Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools): tool design practices, response design.
- [Anthropic, Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): progressive disclosure, utility scripts, validator messages.
- [Anthropic, Strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use): schema guarantee.
- [Anthropic, Structured outputs schema rules](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules): complexity limits.
- [OpenAI, Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs): enum and string limits.
- [OpenAI, Function calling](https://developers.openai.com/api/docs/guides/function-calling): enums, known arguments, tool count.
- [BLINK: Scalable Zero-shot Entity Linking with Dense Entity Retrieval](https://arxiv.org/abs/1911.03814): retrieve then rerank.
- [Ling, Singh, Weld: Design Challenges for Entity Linking](https://aclanthology.org/Q15-1023/): abstract only.
- [Milne and Witten: Learning to link with Wikipedia](https://bibtex.github.io/CIKM-2008-MilneW.html): search excerpts on commonness and link probability; paper PDF not opened.
- [Robertson and Zaragoza: The Probabilistic Relevance Framework: BM25 and Beyond](https://nowpublishers.com/article/Details/INR-019): bibliographic data and abstract via search excerpt; PDF text not readable.
- [Zobel and Dart: Finding approximate matches in large lexicons](https://findanexpert.unimelb.edu.au/scholarlywork/1029894-finding-approximate-matches-in-large-lexicons): abstract via search excerpt.
- Local: `assets/catalog.json`, `assets/vendor-icons.json`, `scripts/find-icon.mjs`, `scripts/icons.mjs` in `incubator/architecture-diagram/candidate/architecture-diagram`; audit `audit.tsv` and simulation scripts in the session scratchpad (not committed).
