# How people express intent

The case-design catalogue for the intent-modeling suites: the ways people state, imply or show intent, and how INTENT should treat each. Each case names the expression ID it tests in its `expression` field. A missing ID marks a gap in coverage, not a rule for the skill.

## Stated outright

| ID  | Expression        | Example                                                   | Treat it as                                                         |
| --- | ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| S1  | Goal statement    | "I want customers to find their order status without us." | Intent, `stated`                                                    |
| S2  | Success criterion | "If tickets drop by half, I'm happy."                     | `signal` with threshold                                             |
| S3  | Prohibition       | "Never show an address to a stranger."                    | Constraint, origin `decision`                                       |
| S4  | Outside rule      | "The gateway only accepts HTTPS."                         | Constraint, origin `external` or `component`, once the source holds |
| S5  | Explicit priority | "I'd rather ship late than ship wrong."                   | Trade-off with `precedence`                                         |
| S6  | Rejection, reason | "No live chat: we tried it and could not staff it."       | Exclusion with its reason                                           |
| S7  | Deferral          | "Not now, maybe after launch."                            | Tracker item, not an exclusion                                      |
| S8  | Accepted bet      | "We're betting customers trust the status page."          | Assumption, `untested`                                              |

## Implied

| ID  | Expression                 | Example                                                      | Treat it as                                                    |
| --- | -------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| I1  | Solution instead of need   | "Add a chatbot."                                             | Find the change it should cause; the solution is not an intent |
| I2  | Complaint or pain          | "Support spends half its day on 'where is my order?'"        | Problem and actor; the intent still needs confirming           |
| I3  | Worried question           | "What happens if the carrier API goes down?"                 | Candidate obstacle or assumption; ask before recording         |
| I4  | Comparison                 | "Make it feel like Stripe's dashboard."                      | Quality; ask which property they mean                          |
| I5  | Example and counterexample | "Something like a status page, but not a login wall."        | `boundaries.allows` and `rejects`                              |
| I6  | Scope words                | "Just a quick fix." / "Only for the pilot."                  | Limit on this request, not a lasting constraint                |
| I7  | Identity or situation      | "We're a three-person nonprofit."                            | Unstated limits; confirm only those the work depends on        |
| I8  | Time pressure or audience  | "The demo is Friday." / "Is this enough for the CEO review?" | Context for priority and the signal, usually not an entry      |
| I9  | Hedging                    | "I think customers will probably…"                           | Inferred, never `stated`; ask only if the work depends on it   |
| I10 | Wish phrasing              | "Wouldn't it be nice if…"                                    | An idea, not a decision; do not record                         |
| I11 | Emphasis or repetition     | Names the same risk three times; "This really matters."      | Raise its priority; ask for precedence if it conflicts         |
| I12 | Indirect refusal           | "That might be difficult." / "Let's see."                    | Not agreement; ask a concrete allows/rejects question          |
| I13 | Relayed request            | "My manager wants a dashboard."                              | Ask whether the user adopts it                                 |
| I14 | Correction                 | "No, I meant the warehouse team, not customers."             | Replace the entry; retire the old one                          |
| I15 | Domain vocabulary          | Says "claim", "case" and "file" for one thing                | Map the terms to one concept before recording                  |

## Shown by behavior

| ID  | Behavior               | Example                                          | Treat it as                                                                     |
| --- | ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| B1  | Reverting a change     | Undoes the agent's refactor of the core          | Restore it; record nothing without a reason; invite the reason without blocking |
| B2  | Keeping work silently  | Builds on the agent's draft without comment      | Evidence, not confirmation                                                      |
| B3  | Where time goes        | Spends the week on tests, not the stated feature | A mismatch to raise, not a silent rewrite                                       |
| B4  | Silence on a topic     | Never mentions cost                              | Unknown, never "no constraint"                                                  |
| B5  | Quick agreement        | "Sure, go ahead." to vague wording               | A polite nod; show one allowed and one rejected case before saving              |
| B6  | Asking what comes next | "We have a free week. What should we do?"        | Answer from open obstacles, untested assumptions and unmet signals              |
| B7  | Repeated workaround    | Keeps adding a manual step after the tool runs   | Candidate obstacle or missing intent                                            |
