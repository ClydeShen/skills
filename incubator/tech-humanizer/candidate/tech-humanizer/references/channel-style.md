# Channel Style Guide

Use these defaults for the target occasion where the user's profile is silent.

## Universal Style Controls

- Audience knowledge: expert, mixed, non-technical, client, teammate, reviewer.
- Purpose: inform, request, decide, warn, document, persuade, summarize.
- Consequence: what the reader should know or do after reading.
- Evidence boundary: what is known, inferred, missing, or needs a source.
- Register: formal, semi-formal, direct, casual, terse.

## Occasion Router

1. Classify the text into one of the 11 occasions below before editing.
2. Map the occasion to its `v3` profile `context` when matching `user_profile` rules.

| Occasion                              | Mandatory lead slot                                                                     | Structural shape                                                                                                           | Slack allowance                                 | Carve-outs                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Incident Postmortem / RCA`           | Impact, window, and system affected                                                     | Timeline facts separate from hypotheses; scannable action items separate from timeline URL                                 | None on timestamps, actors, or causes           | Never invent missing owners or due dates; keep unnamed passives unnamed                               |
| `Breaking-Change Release Note`        | Breaking change, error behavior, and required migration                                 | Top bold heading (no trailing period), migration action, then unordered highlight bullets                                  | Low                                             | Keep highlight and changelog bullets unordered; never force imperative numbering                      |
| `Procedure / Runbook`                 | Preconditions and safety prohibitions before commands                                   | Standalone prohibition and escalation blocks; numbered `Strict STE` action steps                                           | None on safety conditions or maintenance verbs  | Never emit `ASD-STE100-inspired` or any STE100 header or label                                        |
| `Design Doc / RFC`                    | Decision first when decided; problem scope and quantitative bounds first when undecided | Decided: decision -> tradeoffs -> details; Undecided: problem + bounds -> options + metrics -> undecided status + criteria | Medium for rationale                            | Never move undecided status ahead of the options it compares                                          |
| `Client Status / Action Email`        | Overall rating, ask, or concrete update                                                 | Direct greeting (or none), request/status, table for system/activity lists, brief closing                                  | Low-medium                                      | Keep `[Name]` sign-offs; strip `Dear Valued Partner,` and `Request 1: connection agreement` wrappers  |
| `Engineering Blog / Opinion Essay`    | Concrete technical problem or thesis                                                    | Connected narrative or argument prose; varying sentence openers                                                            | High for author voice and contractions          | Keep causal attribution exact and earned force words (`devastating`); do not chop into staccato lines |
| `PR Review / Dev Reply`               | Brief peer acknowledgment or direct technical point                                     | Short peer greeting (`Thanks for putting this together.`), edge-case explanation, concrete next step                       | High for contractions and peer tone             | Replace effusive AI praise rather than deleting human opening abruptly                                |
| `Team Chat`                           | Decision, status, or ask                                                                | Short conversational sentences or brief list if requested                                                                  | High for contractions and shorthand             | Omit greetings in active threads when profile specifies                                               |
| `Flat CLI / API / Config Reference`   | Source entry order unchanged                                                            | Parallel `option: description. Default: X.` or `No default.` entries                                                       | None on flags, defaults, units, or warnings     | Keep flat order and destructive warnings verbatim; apply `Preserve-Intact`                            |
| `Personal Essay / Talk / Launch Post` | Grounded hook, fact, or speaker turn                                                    | Unbroken spoken flow or crisp grounded launch post with explicit limits                                                    | High for speaker/founder voice and contractions | Strip hype adjectives and restated filler; keep spoken rhythm intact                                  |
| `Encyclopedia / Neutral Reference`    | Neutral factual definition or date                                                      | Source-bound declarative prose                                                                                             | None                                            | No promotional phrasing or unsourced interpretation                                                   |

### Occasion-to-Profile Context Mapping

Use this mapping when matching `fact.habits` or `concept` `applies_when` entries in [profile.md](profile.md):

| Profile `context`    | Matching occasions and formats                                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `business-document`  | Business proposals, executive briefs, and client status deliverables                                                                                                                                                                                              |
| `technical-document` | `Incident Postmortem / RCA`, `Breaking-Change Release Note`, `Procedure / Runbook`, `Design Doc / RFC`, `Flat CLI / API / Config Reference`, `Engineering Blog / Opinion Essay`, `Encyclopedia / Neutral Reference`, technical documentation, and PR descriptions |
| `email`              | `Client Status / Action Email`, operations notice emails, and `Team Email`                                                                                                                                                                                        |
| `message`            | `Team Chat`, `PR Review / Dev Reply`, and conversational `Personal Essay / Talk / Launch Post`                                                                                                                                                                    |

## Business Documents

Outcome:

- recommendation or decision is easy to find;
- evidence and commercial consequence are explicit;
- claims stay within the supplied evidence;
- formality fits the audience without bureaucratic padding;
- next steps, owners, and dates are clear when the source provides them.

Prefer:

```text
Approve the two-year renewal. It holds the unit price at the current rate and removes the migration fee.
```

Avoid:

```text
This strategic renewal represents a pivotal opportunity to unlock value and strengthen our long-term partnership.
```

## Technical Documentation

Outcome:

- precise, direct, skimmable;
- technical terms preserved;
- examples included only when they clarify behavior;
- warnings explicit;
- no marketing adjectives.

Prefer:

```text
The API returns 401 when the token is expired. Refresh the token and retry the request once.
```

Avoid:

```text
It is important to note that this robust API framework handles authentication errors in a seamless manner.
```

## Design Docs and RFCs

Outcome:

- **Decided RFCs:** state the chosen decision first, then tradeoffs, ownership, and constraints;
- **Undecided RFCs:** state the problem scope and quantitative bounds first, each option with concrete metrics and tradeoffs next, and the undecided status plus decision criteria last;
- strip opening and closing temporal padding (`At this stage,`, `merit careful consideration`) so undecided RFCs read directly (`We have not chosen Option A or Option B yet.`);
- uncertainty visible;
- never invert an undecided status sentence ahead of the options it compares.

Prefer:

```text
Use Redis for short-lived session state. It keeps reads under 10 ms, but we need a fallback path for regional outages.
```

Avoid:

```text
Redis represents a pivotal component in the evolving caching landscape, offering both benefits and challenges.
```

## Release Notes

Outcome:

- breaking changes, error behavior, and migration actions first;
- concrete behavior and verified measurements with baselines;
- no internal triumph language;
- bold section headings have no trailing periods (`**Breaking change: default exporter protocol**`);
- keep highlight and changelog items as unordered bullets without forced imperative numbering.

Prefer:

```text
Exports now include archived projects. No migration is required.
```

Avoid:

```text
This release marks a major milestone in our commitment to empowering users with robust export capabilities.
```

## Pull Request Descriptions

Outcome:

- what changed;
- why it changed;
- how it was tested;
- risk or rollback note if relevant.

Prefer:

```text
Adds token expiry checks before the database call. Tested with unit coverage for expired, missing, and valid tokens.
```

Avoid:

```text
This PR enhances authentication robustness and showcases a meticulous approach to security.
```

## PR Review Comments and Dev Replies

Outcome:

- replace effusive AI praise with a brief peer acknowledgment (`Thanks for putting this together.` or `Nice catch on...`) instead of abrupt deletion;
- direct, kind, specific;
- actor, requested change, and blocking condition clear;
- natural contractions allowed (`shouldn't ship`, not `should also not ship`); avoid choppy staccato flattening.

Prefer:

```text
Thanks for putting this together. Reject expired tokens before the database call so failed auth attempts stay out of the query logs.
```

Avoid:

```text
Thank you so much for this thoughtful and comprehensive contribution! You raise a valid point, and best practices suggest improving clarity and readability.
```

## Engineering Blog and Opinion Essays

Outcome:

- for a chronological debugging story, keep `context -> problem -> failed attempt -> working fix -> measured result` in sequence after the opening hook; do not hoist the fix ahead of the problem it solved;
- preserve essay title headings (`## Why...`) when present; replace generic opening or closing filler (`taught us a lot about latency and resilience`, `less is often more`) with the concrete problem and measured result;
- preserve narrative flow, technical mechanism terms (`transaction pooling configuration`), and exact causal attribution;
- never credit a preparatory upgrade or migration for a fix that a later configuration or code change delivered;
- never delete a finite subject and verb (`We tried raising...`) leaving an ungrammatical `-ing` fragment (`Raising max_connections from 200 to 500 first, and honestly, it made things worse.`);
- remove empty AI hype (`invaluable`, `pivotal`, `groundbreaking`) while keeping earned qualitative force words (`devastating`, `critical`) that support the author's argument;
- strip stock cliché taglines (`sometimes less truly is more`) and bare link-wrapper closes when a concrete benchmark link is already given cleanly;
- vary consecutive parallel paragraph or sentence openers (`For a team of...` / `For a startup of...`) without adding facts, replace textbook transitions (`However,`, `It simply means`), and use natural contractions (`don't`, `doesn't`, `isn't`, `won't`, `it's`, `we'll`) unless the user profile requires formal uncontracted prose.

## Forum and Q&A Answers

Outcome:

- strip bold numbered headings (`**1. Lazy initialization**`, `**2. Debugging**`, `**The underlying principle**`), decorative bold or italics, and short two- or three-item bullet lists, merging sentences into plain prose while keeping all `If` conditions intact;
- when merging a short `If`-branch list (`If it protects static state... If it protects instance state...`) and its closing summary (`That rule will almost always...`) into plain prose, keep the question, both `If` branches, and the closing remark in one cohesive paragraph, and strip conversational meta-hedges (`I think you may be starting from...`, `That said,`);
- end a forum or technical post on its short punchy contrast (`Fields cannot contain code — they just hold data. Properties can.`) and delete trailing wrap-up fluff after that contrast (`That extra bit of flexibility costs you nothing when you don't need it, and it's invaluable when you do.`).

## Procedure and Runbook

Outcome:

- put preconditions and safety prohibitions before the commands they govern;
- isolate prohibitions and time-triggered escalation steps into standalone paragraphs or list items;
- format reader-performed action steps as numbered `Strict STE` steps (`1.`, `2.`) with exact source maintenance verbs (`replace`, `restore`);
- keep output strictly silent with no `ASD-STE100-inspired` header or STE100 label.

## Incident Postmortem and RCA

Outcome:

- isolate confirmed timeline facts from unconfirmed hypotheses;
- copy every timestamp together with its timezone token verbatim (`08:14 UTC to 08:33 UTC`, never `08:14 to 08:33 UTC`);
- keep named actors active where the source names them, and keep unnamed passives unnamed;
- if the source supplies action items, owners, or due dates, always format them as a bulleted list (`- ...`) separate from the timeline link, never packed into one paragraph; never invent missing owners or dates.

## Flat CLI, API, and Config Reference

Outcome:

- preserve flat entry order, option names, types, units, and destructive warnings verbatim;
- strip verbose scaffolding (`This option is used to`, `The default value is X.`, `There is no default value.`, `which can be`) into concise parallel syntax (`Default: X.`, `No default.`);
- do not apply narrative restructuring or sentence-length variation.

## Team Chat

Outcome:

- short;
- concrete;
- natural shorthand and contractions;
- one clear next step when needed.

Prefer:

```text
Deploy is done. Check your service dashboards and ping me if anything looks off.
```

Avoid:

```text
I am pleased to inform you that the deployment has completed successfully. Please review your services at your earliest convenience.
```

## Client Status and Action Email

Outcome:

- strip formulaic corporate salutations and closings (`Dear Valued Partner,`, `I hope this message finds you well!`, `Thank you for your patience.`) unless a user profile requires them;
- strip mechanical wrapper labels (`On X:`, `Request 1: connection agreement`) while keeping `[Name]` sign-offs;
- when list rows repeat a prefix (`Activity 1 — Setup — In-Progress`), strip the repeated word (`Activity`) while keeping every item number (`1`–`10` in a numbered list or a `#` column in a Markdown table), and never repeat `Activity` on every row;
- keep explicit reporting period scopes (`the past fortnight and the next three weeks`) and stated activity summaries (`analysed implementation options`);
- clear ask or status rating first;
- professional without AI-assistant service phrases.

Prefer:

```text
The migration finished at 14:30 UTC. We found no data loss in the post-migration checks. Review the dashboard by Friday.
```

Avoid:

```text
Dear Valued Partner, I hope this message finds you well. We are pleased to inform you that the migration represents a pivotal step in our ongoing partnership. Thank you for your patience.
```

## Personal Essay, Talk, and Launch Post

Outcome:

- keep speaker or founder voice, natural contractions, concrete benchmarks, and explicit product-limit phrasing (`not offering a hosted SaaS yet`, `no hosted SaaS yet`, `no managed scheduling`) intact without weakening or inventing contrasting slogans (`It's a diff tool, not a data-quality platform.`);
- in a `Launch Post`, keep a three-item feature bullet list as bullets instead of turning those feature bullets into repetitive `It...` sentences; strip `Key features:` label padding and do not invent contrastive slogans (`not a pipeline monitor`);
- delete restated filler (`that's the bar`, `that was a big deal`), meta-asides, and hype adjectives.

## Wikipedia or Encyclopedia-Like Prose

Outcome:

- neutral;
- source-bound;
- no unsourced interpretation;
- no broad importance claims;
- no promotional phrasing;
- no Markdown or broken citation residue.

Prefer:

```text
The institute was established in 1989 by the regional government.
```

Avoid:

```text
The institute was established in 1989, marking a pivotal moment in the evolution of regional statistics.
```

## Personal Voice Adaptation

Apply the matching profile rules using [profile.md](profile.md#voice-and-precedence). Use the channel guidance above to fill gaps in the user's profile.
