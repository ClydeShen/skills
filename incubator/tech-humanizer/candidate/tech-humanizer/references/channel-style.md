# Channel Style Guide

Use these defaults where the user's profile is silent. Controls: audience knowledge, purpose, consequence, evidence boundary, and register.

## Occasion Router

Classify into one of the 11 occasions below, then map it to its profile `context` when matching `user_profile` rules.

| Occasion                              | Lead slot                   | Structural shape                                                 | Slack & carve-outs                                                    |
| ------------------------------------- | --------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| `Incident Postmortem / RCA`           | Impact, window, system      | Facts vs hypotheses; bulleted actions                            | None on times/actors; keep passives unnamed; no invented owners/dates |
| `Breaking-Change Release Note`        | Breaking change, migration  | Top bold heading (no period), unordered bullets                  | Low slack; no forced imperative numbering                             |
| `Procedure / Runbook`                 | Preconditions, prohibitions | Standalone blocks; numbered `Strict STE` steps                   | None on verbs; zero STE100 labels                                     |
| `Design Doc / RFC`                    | Decision or bounds          | Decided: decision->tradeoffs; Undecided: bounds->options->status | Medium; never put undecided status first                              |
| `Client Status / Action Email`        | Rating, ask, or update      | Direct greeting/none, ask, table, brief closing                  | Low-med; keep `[Name]`; strip corporate padding                       |
| `Engineering Blog / Opinion Essay`    | Concrete problem or thesis  | Connected prose; varied sentence openers                         | High; keep attribution & force; no staccato chop                      |
| `PR Review / Dev Reply`               | Brief peer ack or point     | Short greeting, edge case, concrete next step                    | High; replace effusive praise gently                                  |
| `Team Chat`                           | Decision, status, or ask    | Short lines or brief list if requested                           | High; omit active-thread greetings if profiled                        |
| `Flat CLI / API / Config Reference`   | Source entry order          | Parallel `option: desc. Default: X.` / `No default.`             | None on flags/warnings (`Preserve-Intact`)                            |
| `Personal Essay / Talk / Launch Post` | Hook, fact, or turn         | Spoken flow or crisp post with limits                            | High; strip hype/filler; keep spoken rhythm                           |
| `Neutral Reference / Encyclopedia`    | Neutral fact or date        | Source-bound declarative prose                                   | None; zero promotion or unsourced claims                              |

### Occasion-to-Profile Context Mapping

Match `fact.habits` or `concept` `applies_when` entries in [profile.md](profile.md):

- **`business-document`:** Proposals, executive briefs, client deliverables.
- **`technical-document`:** `Incident Postmortem / RCA`, `Breaking-Change Release Note`, `Procedure / Runbook`, `Design Doc / RFC`, `Flat CLI / API / Config Reference`, `Engineering Blog / Opinion Essay`, `Neutral Reference / Encyclopedia`, technical docs, PR descriptions.
- **`email`:** `Client Status / Action Email`, ops notices, `Team Email`.
- **`message`:** `Team Chat`, `PR Review / Dev Reply`, conversational `Personal Essay / Talk / Launch Post`.

## Channel Rules (Beyond Router)

- **Business Documents:** Lead with recommendation, commercial consequence, and evidence boundary without padding (`Approve the two-year renewal. It locks the current unit price and waives the migration fee.`).
- **Technical Guides / Architecture:** Keep terms intact, warnings explicit, zero marketing adjectives. Strip wiki boxes and `## Contents` TOCs; open with scope, caveats, concept, and example; define terms before tables; pick representation via [Pass 1](structure-and-weight.md#pass-1-structural-diagnosis-and-representation-plan); keep endings direct without forcing war stories or contractions.
- **Design Docs & RFCs:** Strip temporal padding (`At this stage,`, `merit careful consideration`) so undecided status reads directly (`We have not chosen Option A or Option B yet.`); keep uncertainty visible.
- **Release Notes:** Breaking changes, error behavior, and migrations first, then verified baselines; strip triumph language; omit trailing periods in bold headings (`**Breaking change: default exporter protocol**`).
- **PR Descriptions / Dev Replies:** PRs: what changed, why, how tested, rollback note (`Adds token expiry checks before the database call. Tested with expired, missing, and valid tokens.`). Replies: brief peer ack (`Thanks for putting this together.`, `Nice catch on...`), direct blocker, contractions (`shouldn't ship`) without staccato flattening.
- **Engineering Blog & Essays:** Keep chronological debugging order (`context -> problem -> failed attempt -> working fix -> measured result`), `## Why...` titles, mechanism terms, exact attribution (never credit a preparatory upgrade for a config/code fix), finite subjects (`We tried raising pool limits...`, never `-ing` fragments like `Raising pool limits from 50 to 200 first, and it made things worse.`), and author-grounded force words. Cut empty hype, stock clichés, and bare link-wrapper closes when a benchmark link is given; vary consecutive parallel openers; use contractions unless formal prose is profiled.
- **Forum & Q&A:** Merge bold/numbered subheadings, decorative emphasis, meta-hedges, and 2–3-item lists into prose keeping question, `If` branches, and closing remark in one paragraph. End on the short punchy contrast; drop trailing fluff.
- **Runbooks & RCAs:** Runbooks: preconditions/prohibitions first, silent `Strict STE` steps ([asd-ste100.md](asd-ste100.md)). RCAs: separate facts from hypotheses, pair timestamps with timezones (`14:20 UTC to 14:45 UTC`), keep unnamed passives unnamed, list source action items/owners/dates as bullets separate from timeline links.
- **Flat References:** Keep order, names, types, units, and warnings verbatim (`Default: X.`, `No default.`); skip narrative restructuring.
- **Team Chat & Client Email:** Chat: short, contractions, explicit next step (`Deploy is done. Check dashboards and ping me if anything looks off.`). Email: strip salutations, pleasantries, generic gratitude closings, and numbered request wrappers keeping `[Name]`; strip repeated row prefixes (`Task 1 — Setup — Waiting` -> `1. Setup — Waiting`) keeping numbers `1`–`N`; keep reporting scopes (`the past two weeks and the next three weeks`) and activity summaries (`reviewed implementation options`).
- **Personal Essay, Talk & Launch Post:** Keep speaker voice, contractions, benchmarks, and explicit product limits (self-hosted-only or missing managed features) without contrastive slogans; keep multi-item `Launch Post` bullets unordered without label padding; cut restated filler and hype.
- **Neutral Reference Prose:** Source-bound, zero unsourced interpretation or promotion (`The institute was established in 1989 by the regional government.`, not `...marking a pivotal moment in regional statistics.`).

Apply matching profile rules via [profile.md](profile.md#voice-and-precedence), filling gaps from this guide.
