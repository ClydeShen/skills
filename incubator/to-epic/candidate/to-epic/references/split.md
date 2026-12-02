# Split a spec into epics and tickets

First complete **Gather context** in `SKILL.md`. This step writes drafts only. The tracker does not change.

## 1. Find the outcomes

1. Read the spec in full: goals, requirements, acceptance examples, phases, constraints, non-goals and open questions.
2. Group the work by outcome. If the spec has phases, start with one epic for each phase. Split an epic when it serves two outcomes that can close at different times.
3. For each epic, draft the intent and exit criterion with step 1 of [analyze](analyze.md).
4. Ask the user which epics need tickets now. A later epic can keep an outline until its turn.

**Done when** each epic has an intent, an exit criterion and the user's choice about its tickets.

## 2. Draft the tickets

For each epic that needs tickets now:

1. Start with the **tracer bullet**: the smallest path through the main flow that a person can observe. Build the other tickets on it.
2. Cut each ticket as a thin slice of behavior that one implementer can finish and prove in one change. Avoid tickets for one layer alone, such as "all database tables", unless a decision or shared contract needs its own ticket.
3. Make a separate ticket for each decision that other tickets need, such as a technology choice.
4. When an outside team, an approval or missing input stops the work, name it in the ticket. Do not invent the missing facts.
5. Write each ticket with these parts:

   | Part               | Content                                                                                                                                                                                                  |
   | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Why                | The epic, and the spec items or acceptance examples that it serves                                                                                                                                       |
   | Scope              | What the change includes                                                                                                                                                                                 |
   | Out of scope       | Nearby work that it leaves to another ticket, with that ticket's ID                                                                                                                                      |
   | Acceptance         | Each condition as **Given, When, Then**, with a command, a visible result or a value that shows it. Use the spec's acceptance examples.                                                                  |
   | Definition of Done | The project's definition, and what this ticket adds, such as a document to update or a live check                                                                                                        |
   | Dependencies       | Each hard dependency and each suggested order, with its reason. Leave this to step 3.                                                                                                                    |
   | Context cost       | The size and the number of CW, as defined in `SKILL.md`, with the basis: the documents and code to read, the change and the checks. For more than 1 CW, the verified steps where the session can change. |
   | Decisions          | Each decision that the ticket needs, who made it and when, or who must make it                                                                                                                           |
   | State              | Ready or blocked, by the definitions in `SKILL.md`. For a blocked ticket: the reason, the role that can remove it and the condition to continue.                                                         |

6. If a ticket needs more than 6 CW, split it. Do not split an S ticket further unless the parts are independent, because each new session must read the context again.
7. If a ticket depends on a fact that only the user or an outside team can give, list the question with its owner. Keep the ticket blocked until the answer comes.

**Done when** each ticket has every part, each acceptance condition can be checked, no ticket needs more than 6 CW, and each missing fact is a question with an owner.

## 3. Check the drafts

1. Run [analyze](analyze.md) on the drafts, from step 2. It finds the hard dependencies, the suggested orders, the conflicts and the order.
2. Change the split where the analysis suggests it, for example a tracer bullet for two tickets that need each other.
3. Show the user the epics, the tickets, the analysis and the open questions.

**Done when** the user approved the drafts or corrected them. After a correction, repeat the affected steps.

## 4. Publish

To create the approved tickets and epics in the tracker, continue with [publish](publish.md). If the user wants drafts only, stop and report where the drafts are.
