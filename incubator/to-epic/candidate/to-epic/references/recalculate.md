# Recalculate an epic

Calculate from the live tracker. Its links and priorities include each change that is there now, whatever its cause.

If the epic has no generated section, its creation may be incomplete. Use [analyze](analyze.md). Continue with [publish](publish.md) only if the user wants the epic written.

## 1. Read and compare

1. Read the live states, dependency links and priorities. If the tracker has no priority field, use `## Priority` in the epic.
2. Compare the live links with the **Dependencies** table in the old generated section.
3. Report each added or missing link, with its old reason if there is one. Give a cause only when there is direct evidence, such as the user's words or the tracker history. Otherwise, say **cause unknown**.
4. Use the live links for the calculation. If a missing link may be a mistake, say that the user can ask you to add it.

For example: "#12 is no longer blocked by #11. Old reason: needs stored orders. Cause unknown. The new order does not use this block. If this is a mistake, I can add it again after you approve."

**Done when** the input matches the live links and priorities, and each difference is reported with evidence or "cause unknown".

## 2. Check what changed

1. If a ticket was added, or its content or acceptance changed, do step 2 in [analyze](analyze.md) for the affected tickets.
2. Report each new dependency as a suggestion. Use it in the calculation only after it is approved and present in the tracker.
3. Read [conflicts](conflicts.md) and follow it. Conflicts can change with the code and other work, so check them again instead of using the old list.
4. If a current link or priority creates a loop or prevents real acceptance, explain its effect once. Keep it.

**Done when** each changed ticket was analyzed, the current conflicts were checked or reported as "not checked", and each suggestion is separate from the calculation.

## 3. Calculate and update

1. Read [calculate](calculate.md) and follow it.
2. Show the result. Say which tickets had their dependencies analyzed again. For the other tickets, say that you used the live links but did not look for missing dependencies.
3. If the user asked only for a calculation or preview, stop with the epic unchanged.
4. If the user asked to recalculate or update the epic, use the request as approval to replace its generated section. If a link or another tracker change is needed, complete [analyze](analyze.md) and [publish](publish.md) instead.
5. If the user wants the epic updated, read [write](write.md) and follow it. Change only what is approved. If an input to the calculation changed, return to step 1 of this file.

A loop does not stop the update, because the script still orders unrelated work. If an open question could change the result that the user asked for, wait for the answer before you write.

**Done when** the result was shown, or the epic has the latest result and was read back. If Node.js is not available, report the order as "not calculated" and leave the epic unchanged.
