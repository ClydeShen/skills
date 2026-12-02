# Analyze tickets

First complete **Gather context** in `SKILL.md`. This analysis changes nothing in the tracker.

## 1. Set the intent and exit criterion

1. If INTENT exists, find the parts that this epic uses. Find the most recently closed epic. If it has no `## Intent check`, its check has an open question about these parts, or other evidence conflicts with them, confirm these parts before you use them. Use `intent-modeling` if available. Otherwise, ask the person who may confirm the project's intent. If no epic has closed and no evidence conflicts, use INTENT. If a needed part is not confirmed, use that person's current explicit words or the confirmed epic intent. If neither is enough, ask before you plan the affected work.
2. If the epic already has an intent and exit criterion, use them. Suggest an edit if one is unclear or conflicts with the user's current words.
3. Otherwise, draft both:
   - **Intent:** what this epic should change, and why. Link to INTENT if it exists.
   - **Exit criterion:** a result that a person can observe when the epic is complete.
4. If different answers would change the tickets or order, clarify them now. Use `intent-modeling` if available. Otherwise, ask the user.

**Done when** the epic has one intent and one exit criterion that a person can observe. No open answer can change the tickets or order, or the affected work is paused with the question and its owner named.

## 2. Find real acceptance dependencies

For **each** ticket:

1. Find each technical dependency, such as an interface or schema that another ticket creates.
2. Find each decision that must be made first. If a ticket makes the decision, use that ticket as the blocker. Otherwise, ask the user to decide or to choose a decision ticket.
3. Write its key acceptance example as **Given, When, Then**.
4. Ask: **Which real state does Given need, and which behavior produces it?**
5. Use the domain language to find possible behaviors. Use the intent to choose the one that matters. Check whether the code already has that behavior.
6. Apply each row that matches:

   | Finding                                                                       | Result                                                                                             |
   | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
   | An unfinished ticket produces the state, and there is no credible alternative | That ticket blocks this one.                                                                       |
   | Two tickets need each other to prove acceptance                               | Suggest a **tracer bullet**: one ticket with the smallest complete path through both. Build on it. |
   | No known behavior or source produces the state                                | Ask whether a ticket or an outside source is missing.                                              |
   | Business meaning could change the result                                      | Ask the user.                                                                                      |

7. Give each block a one-line reason.

Existing behavior, an external system or reliable real data can be a **credible alternative**. Test data is useful for edge cases. If acceptance must show that two behaviors work together, use the real path between them.

Test each behavior block with this question: **Can B pass its key acceptance in a credible way before A is complete?** If it can, remove the behavior block. Keep any separate technical or decision block. Business order alone is not a block.

<example>
The database schema is fixed, so "create an order" and "read an order" have no technical dependency. But a read needs a real order, and a read is also the way to prove the create.

1. Create the simplest order and read it back. No blockers. This is the tracer bullet.
2. Filter and page orders. Blocked by 1: needs stored orders that can be read.
3. Change an order and read the change. Blocked by 1: needs a stored order that can be read.

Tickets 2 and 3 can run together if their changes do not conflict.
</example>

**Done when** every ticket has an acceptance example, every Given state has a source or an open question, every block has a reason, and every possible missing ticket or unclear meaning is listed as a question.

## 3. Find conflicts

Read [conflicts](conflicts.md) and follow it.

**Done when** the conflict check meets its **Done when** condition.

## 4. Calculate the order

Read [calculate](calculate.md) and follow it.

**Done when** the script returned a result for the current tickets, or the order is reported as "not calculated" with the reason.

## 5. Report the analysis

Show:

- the intent and exit criterion;
- each proposed change to the ticket split;
- each dependency, with its reason. Mark each one as current or proposed;
- the order, conflicts, loops and open questions;
- each check that did not run.

If the user asked only for advice, or any ticket is a draft, stop here:

- If another skill is waiting for the review, return the advice to its review step.
- For draft tickets, say: "The epic is not created. After publication, give `to-epic` the real ticket IDs." It will analyze the live tickets again, because drafts can change.

To create an epic from published tickets, continue with [publish](publish.md).

**Done when** the whole analysis was shown, and the user knows whether an epic was created and what to do next, if anything.
