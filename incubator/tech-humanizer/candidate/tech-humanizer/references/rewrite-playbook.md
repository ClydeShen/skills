# Humanization Rewrite Playbook

Apply these patterns after identifying AI writing markers. Ground every replacement in the source text and supplied evidence.

## Verbatim Preservation

Copy exact wording where precision depends on it.

**Copy verbatim:**

- Safety-critical sequences: dosing, timing, route of administration, warning signs, and stop or contact directives ("with food" stays "with food"; "every 12 hours" stays "every 12 hours").
- Legal scope terms: party names, covered losses, triggering conditions, and operative terms such as "breach".
- Exact wording the user asks to retain. Keep the central claim's meaning and scope when paraphrasing.
- Technical specifics: algorithm names, version numbers, measurements, API names, every backticked tool, package, command, flag, or identifier with its backticks intact (for example `` `pgbouncer` ``, `` `order-sync` 4.12 ``), code, citations, status tokens (`In-Progress`, `Todo`, `Done`, `Paused`, `Cancelled`, `Blocked by #2`), and scope modifiers (`production-sized`, `plain text`, `should usually not`).
- Acronym or name expansions and descriptive technical modifiers: keep `stands for local log packer`, `stands for pip script installer`, and `lightweight` verbatim.
- Explicit product-limit phrasing: keep `not offering a hosted SaaS yet`, `no hosted SaaS yet`, and `no managed scheduling` intact without weakening or inventing contrasting slogans (`It's a diff tool, not a data-quality platform.`).
- Paired timestamp+timezone anchors: keep each timestamp paired with its timezone token (`08:14 UTC to 08:33 UTC`, never `08:14 to 08:33 UTC`).
- Quantitative bounds inside background clauses: copy every data volume, duration, and rate (`roughly 1.4 TB compressed per month`, `90 days`) before trimming introductory phrasing.
- Causal attribution: keep the stated cause and fix; if a configuration or code change fixed a problem, never credit a preparatory upgrade or migration with fixing it.
- First-person opinion hedges and earned qualitative force words: keep `in my opinion`, `in my view`, `I think`, `I don't think`, `I would`, `I'd`, `I expect`, and author-grounded force words such as `devastating` intact.
- Sign-off placeholders: keep `[Name]` verbatim when present at the end of the source email or note.
- Restrictive conditional anchors: keep `only if`, `unless`, and `until` verbatim; never drop `only` or rewrite `Do X only if Y.` as `If Y, do X.` (keep `Do X only if Y.` or write `Only if Y, do X.`).

Keep sparse source material sparse. Rewrite surrounding prose when a protected phrase must stay intact.

## User Correction Handling

Apply the corrected wording directly to the draft with no trace of the correction. If the correction changes wording or style, save the preference and reason in `user_profile`. If it corrects a fact only, update the text and leave profiles unchanged.

Before: "User is able to control own laptop."
User correction: "not laptop -- could belong to someone else."
After: "User is able to control own device."

## Transformation Patterns

### Announcement Opener and Empty Closing to Direct Start

Before:

```text
I want to lay out my technical position on whether the export system should use market or country. ... Happy to discuss further.
```

After:

```text
All export certificates are raised for a destination country.
```

Delete announcement openers ("I want to lay out...", "Before going further, it is worth stepping back...", "Please find below...") and inline section meta-references ("as introduced above", "as we look at how this design might vary"). If an excitement or announcement sentence also states a concrete team scope, duration, or fact (`I'm incredibly excited to finally share something our small team has been pouring our hearts into for the past six months!`), keep that concrete scope or duration in the direct opening (`Our small team spent six months building GridDiff v0.9.`). Delete empty closings ("Happy to discuss further.", "We will report further in our next update."). Keep a closing line only when it gives a concrete next step, constraint, or specific offer such as scheduling a call.

### Corporate Email Boilerplate to Direct Start

Before:

```text
Dear Valued Partner,

I hope this email finds you well! I am writing to share an important update regarding an upcoming scheduled maintenance window for our billing synchronization pipeline. ... We sincerely appreciate your continued patience and partnership as we strive to deliver a more robust and reliable platform.
```

After:

```text
On Saturday, 2026-11-28, between 02:00 UTC and 04:00 UTC, we will upgrade the billing database from PostgreSQL 15.8 to 16.4.
```

Strip formulaic corporate salutations (`Dear Valued Partner,`), greeting pleasantries (`I hope this email finds you well!`), and generic gratitude closings (`Thank you for your patience.`) unless a user profile requires them. Keep `[Name]` sign-off placeholders when present.

### Effusive Peer Praise to Brief Acknowledgment

Before:

```text
Thank you so much for this thoughtful and comprehensive pull request! I really appreciate the time and effort you put into refactoring the cache invalidation logic.
```

After:

```text
Thanks for putting this together.
```

In a `PR Review / Dev Reply`, replace effusive AI praise with a brief peer acknowledgment (`Thanks for putting this together.` or `Nice catch on...`) instead of deleting the human opening abruptly. Keep specific technical critiques and natural peer closings intact.

### Verbose Flat Reference Entry to Parallel Spec

Before:

```text
- `timeout`: This option is used to specify the number of seconds to wait for a response before the request is considered to have failed. The default value is `30`.
- `prune`: This option is used to enable the removal of all files in `cache-dir` at startup, including files that were not created by the tool, and they cannot be recovered. The default value is `false`.
- `proxy`: This option is used to specify the URL of the proxy server. There is no default value.
- `format`: This option is used to specify the output format, which can be `json` or `text`. The default value is `text`.
```

After:

```text
- `timeout`: Seconds to wait for a response before the request fails. Default: `30`.
- `prune`: Removes all files in `cache-dir` at startup, including files not created by the tool; removed files cannot be recovered. Default: `false`.
- `proxy`: URL of the proxy server. No default.
- `format`: Output format (`json` or `text`). Default: `text`.
```

Keep flat entry order, option names, types, units, and destructive warnings verbatim (`files not created by the tool` and `cannot be recovered` stay explicit). Strip `This option is used to specify/enable`, `which can be`, `The default value is X.` -> `Default: X.`, and `There is no default value.` -> `No default.`.

### Pleonasm, Meta-Authority Framing, and Multi-Sentence Cost Notes to Direct Claim

Before:

```text
The cost of separation is not free, however. Splitting the deferred into two objects means more work for the garbage collector, which must quickly dispose of used promise objects. This is a real, ongoing cost that the library must be designed to bear. Our experience has taught us an opinion on this point: excess authority always gets abused.
```

After:

```text
However, separating them creates more work for the garbage collector. In our experience, excess authority always gets abused.
```

Compress multi-sentence secondary tradeoffs or cost notes into one concise sentence so the main argument keeps the weight. Also simplify stacked hedges ("My understanding – not confirmed – is that..." -> "As I understand it (unconfirmed), ..."), heavy conditionals ("On the assumption that X is in place:" -> "Assuming X is in place,"), and trailing "in that order" ("...respectively").

### Chained System Equations and Repeated Row Labels to Structured Rows

Before:

```text
- Dev = legacy platform retired = LedgerHub Test (to be confirmed)
- Activity 2 — Onboarding: MuleSoft — In-Progress
```

After:

```text
| Orbit / Nimbus | Legacy platform | LedgerHub |
| --- | --- | --- |
| Dev | Retired | Test (TBC) |

2. Onboarding: MuleSoft. In-Progress.
```

Convert chained `A = B = C` or ambiguous `A is B` system mappings into a Markdown table or `System: value` items. Strip repeated row prefixes ("Activity 1") and copy status tokens verbatim.

### Vague Release Claim to Plain Fact (Never Deleted)

Before:

```text
- Enhanced reliability across various scenarios.
- Updated the documentation to be more comprehensive.
```

After:

```text
- Improved reliability.
- Updated the documentation.
```

Never delete a non-duplicate item because it is vague. State the supported fact plainly.

### Spoken Filler and Restated Claims to Direct Speech

Before:

```text
Yeah, you're absolutely right — Kubernetes did launch early. And that's a really important point about the culture difference. At Google, a product can't launch until it can handle a million users. That's the bar. ... That was a big deal — you're talking about a massive user base hitting the system, and we knew we were right at the boundary.
```

After:

```text
Yeah, you're right — Kubernetes launched early. At Google, a product can't launch until it can handle a million users. ... The team was worried about what Pokémon would need when it launched in Japan.
```

Delete conversational praise ("really important point"), restated filler ("That's the bar", "That was a big deal"), and parenthetical meta-asides ("to put that in perspective") while keeping the speaker's natural voice and every concrete fact.

### Generic Importance to Concrete Outcome

Before:

```text
This release represents a pivotal moment for the platform and underscores our commitment to innovation.
```

After:

```text
This release adds project-level audit logs.
```

Use that replacement only if the supplied release details confirm audit logs. Otherwise ask what the release changed.

### Vague Authority to Owned Reasoning

Before:

```text
Experts argue that this approach improves reliability.
```

After:

```text
This approach improves reliability when failures are transient, because the retry can succeed after the upstream service recovers.
```

Use that rationale only when supplied context supports transient failures. Otherwise mark the claim as needing evidence.

### Marketing Tone to Observable Description

Before:

```text
Our cutting-edge platform boasts a vibrant developer ecosystem.
```

After:

```text
The platform has a developer community.
```

Use specific capabilities when the source supplies them.

### Assistant Stance to Author Stance

Before:

```text
Certainly! I hope this helps clarify the deployment process. Let me know if you need anything else.
```

After:

```text
The deployment process is below.
```

Drop the offer. Keep a closing line only when the source states a concrete next step.

### Over-Polished Transitions to Natural Flow

Before:

```text
Furthermore, the service validates tokens. Additionally, it logs failed attempts. Consequently, teams can investigate incidents.
```

After:

```text
The service validates tokens. It logs failed attempts, so teams can investigate incidents.
```

### Passive Compliance Voice to Actor and Action

Before:

```text
Care should be taken to reject expired tokens before the database call.
```

After:

```text
Reject expired tokens before the database call.
```

When the source already names an actor in passive voice ("`order-sync` 4.12 was deployed by Maria Okafor") and hangs a lesson on an impact sentence ("affecting 2,140 orders and underscoring..."), make the named actor the subject ("Maria Okafor deployed `order-sync` 4.12.") and move the lesson to its own standalone sentence at the end ("Migrations should be tested against production-sized data.").

### Placeholder Residue to Usable Draft

Before:

```text
Hi [Recipient Name], please review [Project Name] by [Date].
```

After when values are known:

```text
Hi Priya, please review the Atlas migration by Friday.
```

After when values are unknown:

```text
Please review the migration.
```

Keep `[Name]` sign-off placeholders when present at the end of a source email or letter.

### Dev Slang to Technical Term (one direction only)

Use `colloquial_jargon` in [ai-style-lexicon.json](ai-style-lexicon.json) when its technical equivalent fits the context and user's voice.

Before:

```text
The API key is baked into the build, and we spin up a worker under the hood.
```

After:

```text
The API key is set at build time, and we deploy a worker internally.
```

Keep ordinary verbs such as `get`, `find`, `open`, `show up`, `run`, `read`, `use`, and `set up`. Preserve standard technical expressions such as `trigger fires`. Use the slang map only when its replacement names the same technical action.

### False Specificity to Evidence Boundary

Before:

```text
The tool is used by millions of developers worldwide.
```

After without source:

```text
The tool is used by developers. [Needs source: scale of use.]
```

With a source, retain its documented count, population, and period.

### Absolute Certainty to Scoped Claim

If an empirical claim uses unsupported absolute language, keep only the scope the evidence establishes and flag missing support when scope is unknown. Keep design decisions and stated preferences as the author expressed them.

Before:

```text
This approach always outperforms the naive implementation.
```

If evidence is available, scope the comparison to its actual conditions. Otherwise flag the claim for verification.

## Structure and voice

For structure, weight, and sentence-level problems, follow [structure-and-weight.md](structure-and-weight.md). Apply profile rules to surface features and matching reasoning rules only.
