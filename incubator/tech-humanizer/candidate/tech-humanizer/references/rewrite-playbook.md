# Humanization Rewrite Playbook

Apply after identifying AI markers. Ground replacements in source text and supplied evidence.

## Verbatim Preservation

Copy exact wording where precision matters:

- **Safety & legal:** dosing, timing, routes, warnings, stop/contact directives, party names, covered losses, triggers, operative terms (`breach`).
- **Specifics:** user-locked text, claim scope, algorithms, versions, measurements, APIs, backticked tokens intact, code/diagrams, citations (`[1]`–`[n]`), workflow status/dependency tags (`Waiting`, `Blocked by #N`), and scope/frequency modifiers (`should generally not`, `almost certainly`).
- **Caveats & limits:** negative qualifiers (`adds no new requirement`, `not an industry standard`), acronym expansions (`X stands for ...`), modifiers (`lightweight`), and product limits without contrastive slogans.
- **Bounds, timezones & attribution:** paired timestamps+timezones (`14:20 UTC to 14:45 UTC`), quantitative bounds copied into opening scope before trimming setup, and causal attribution (never credit a preparatory upgrade for a config/code fix).
- **Stance, sign-offs & conditionals:** first-person hedges (`in my opinion`, `I think`, `I don't think`, `I would`), earned force words, `[Name]` sign-offs, and `only if`/`unless`/`until` (`Do X only if Y.` or `Only if Y, do X.`).

Keep sparse source sparse; rewrite surrounding prose around protected phrases.

## User Correction Handling

Apply corrections without trace (`(confirmed)`, `updated`). Save style/wording rules to `user_profile`; leave profiles unchanged on fact fixes.

## Transformation Patterns

Single-sentence cleanup of `C1`–`C3`, `L5`, `I3`: [ai-markers.md](ai-markers.md).

- **Announcement / closing:** `I want to lay out my position on region codes. ... Happy to discuss further.` -> `The export pipeline validates region codes at ingest.` Cut openers, meta-refs (`as introduced above`), and empty closings; keep team scope/duration (`Our four-person team spent three months building TraceDiff v0.8.`), next steps, and call offers.
- **Meta-boilerplate / TOC:** Strip wiki tables (`| Summary |`, `| Applies to |`) and `## Contents` TOCs; keep scope/caveats in opening prose (`This guide assumes no prior knowledge and adds no new SLA.`).
- **Em-dash break:** `A pool isolates slow jobs — giving metrics and retries — without API changes.` -> `A pool isolates slow jobs by giving metrics and retries without API changes.` Unless profile-mandated, replace `—` with commas, colons, parentheses, or split sentences; keep quotes/code.
- **Corporate email:** `Hello Team, I hope you are doing well! Scheduled maintenance... Warm regards,` -> `On 2026-06-14, 03:00 UTC to 05:00 UTC, we will upgrade the cluster from engine 14.2 to 15.1.` Cut salutations, pleasantries, and gratitude closings unless profiled; keep `[Name]`.
- **Peer praise:** `Huge thanks for this thorough PR! I appreciate you cleaning up the retry queue.` -> `Thanks for putting this together.` Use brief peer ack in `PR Review / Dev Reply`.
- **Flat reference:** `- retries: This option is used to specify retries. The default value is 3.` -> ``- `retries`: Maximum retries. Default: `3`.`` (`There is no default value.` -> `No default.`). Keep order, names, types, units, and warnings verbatim (`cannot be recovered`).
- **Pleonasm / cost notes:** `Memory overhead is not free. Per-stream buffers raise heap pressure. Our experience taught us: unbounded queues saturate.` -> `However, per-stream buffers increase heap pressure. In our experience, unbounded queues saturate.` Compress secondary tradeoffs to one sentence; simplify stacked hedges (`As I understand it (unconfirmed), ...`), heavy conditionals (`Assuming X holds,`), and `in that order` (`...respectively`).
- **Chained equations & row prefixes:** `- Staging = Old Queue (retired) = New Bus Sandbox (TBC)` and `- Task 2 — Onboarding: Auth Gateway — Waiting` -> `| Env | Old Queue | New Bus |` (`| Staging | Retired | Sandbox (TBC) |`) and `2. Onboarding: Auth Gateway. Waiting.` Derive headers/cells strictly from source; never invent absent system names. Use `System: value` if headers are unstated; strip repeated row prefixes keeping item numbers and status tokens.
- **Vague claims & spoken filler:** Rewrite non-duplicate vague claims plainly (`- Enhanced reliability across scenarios.` -> `- Improved reliability.`); never delete them. In transcripts, cut praise, restatements, and asides keeping voice and facts (`Yeah, you're right, the scheduler shipped early. A service couldn't launch below 50,000 req/s. ... The team worried about traffic doubling.`).
- **Assistant stance:** `Certainly! I hope this helps clarify the deployment process: run the schema migration before restarting the workers. Let me know if you need anything else.` -> `Run the schema migration before restarting the workers.` Strip service framing and start with the first substantive fact or step; never emit meta-pointer fillers (`"is below"`).
- **Passive compliance:** `Care should be taken to reject expired tokens before the database call.` -> `The service should reject expired tokens before the database call.` Name the actor and keep source modal force (`should`, `must`, `may`, `might`, `can`) intact instead of dropping to a bare imperative; use bare imperatives only for unmodalized actions or `Strict STE` steps. If a passive names an actor (`worker 2.4 was deployed by Alex Rivera`) and hangs a lesson on an impact clause, write `Alex Rivera deployed worker 2.4.` and move the lesson to a standalone final sentence.
- **Dev slang:** Use `colloquial_jargon` ([ai-style-lexicon.json](ai-style-lexicon.json)) only when technical equivalents fit context/voice; keep ordinary verbs (`get`, `find`, `open`, `run`, `read`, `use`, `set up`) and standard phrases (`trigger fires`).
- **False specificity vs retrieval tokens:** Narrow unsupported specificity (`"millions of developers"`) and append `[Needs source: <missing>]` (`The tool is used by developers. [Needs source: scale of use.]`). Silently strip leaked retrieval/tracking tokens (`contentReference`, `oaicite`, `turn0search`, `utm_source`) without `[Needs source]` ([source-and-markup-integrity.md](source-and-markup-integrity.md)).
- **Unsupported absolutes:** Scope empirical absolutes (`always outperforms`) to supported conditions and flag missing evidence; keep design decisions.

Follow [structure-and-weight.md](structure-and-weight.md) and [profile.md](profile.md).
