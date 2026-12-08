# Publish the epic

First complete [analyze](analyze.md) for the published tickets, or [split](split.md) for approved drafts.

## 1. Get approval

1. Show each exact tracker change:
   - each change to a published ticket;
   - each parent and dependency link, with the reason for each dependency;
   - the epic text;
   - the calculated result.
2. If agents can start tickets automatically, explain that a label such as `ready-for-agent` does not prove that a ticket is unblocked. Agree on how blocked tickets will be held.
3. Ask the user to approve or correct the changes.
4. After a correction, repeat the affected analysis steps. Then show the new result.

**Done when** the user approved the exact changes, or chose to stop. If the user stops, report the analysis and leave the tracker unchanged.

## 2. Write the tracker facts

1. Read the live state. If a change affects the approved result, repeat the affected analysis and step 1.
2. Find the epic:
   - If the tickets have one current parent, use that parent.
   - If there is more than one possible parent, ask the user.
   - If there is no parent, create the approved epic with its intent and exit criterion. Add approved priorities if the tracker has no priority field. Leave out the generated section.
3. Create the approved draft tickets, and make the approved changes to published tickets. Then add the approved parent and dependency links. Use the tracker's native blocking links only for hard dependencies. Write each suggested order as text in the later ticket, with its reason, so that it does not block. If the tracker has no links, use the project's text convention.
4. Read every change back from the tracker.

If a change failed or does not match, keep the epic's current generated section unchanged. Report each saved change and each remaining change. Then stop with the result **incomplete**. Read the live state again before the next attempt.

**Done when** every approved ticket change, parent link and dependency link was read back and matches.

## 3. Calculate from the tracker

1. Read the live tickets, states, links and priorities again.
2. Use them, the dependency reasons and the current conflicts to run [calculate](calculate.md). Build the input from the live links, not from the planned links.
3. If the result differs from the approved result, show the difference. Return to step 1 for approval. A change that affects only ticket states does not need new approval.

**Done when** the result comes from the live tracker facts, and the user approved every difference that needs approval.

## 4. Write the epic

Read [write](write.md) and follow it. If an input to the calculation changed, return to step 3.

**Done when** the epic meets the **Done when** condition in [write](write.md).
