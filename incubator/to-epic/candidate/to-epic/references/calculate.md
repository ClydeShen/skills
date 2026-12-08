# Calculate the order

1. Write the tickets to a temporary JSON file outside the repository:

   ```json
   {
     "tickets": [
       { "id": "#11", "title": "Create an order and read it back", "state": "open" },
       {
         "id": "#12",
         "title": "Filter and page orders",
         "state": "open",
         "blockedBy": [{ "id": "#11", "reason": "needs stored orders that can be read" }],
        "after": [{ "id": "#13", "reason": "shares the order form; starts with a stub of it" }],
         "conflicts": ["#13"],
         "priority": 1
       },
       { "id": "#13", "title": "Change an order and read the change", "state": "open", "alone": true }
     ]
   }
   ```

   This example shows the fields. It is not a complete plan. Include every ticket in the epic. Also include each piece of outside work that blocks or conflicts with one of them. Include every ID that `blockedBy` or `conflicts` uses. For published tickets, use live facts. For drafts, use the proposed facts and say so in the report.

   | Field       | Value                                                                                                                                                                |
   | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `id`        | Required. The ticket ID, as text. For outside work, use a clear ID, such as `PR #45`.                                                                                |
   | `title`     | Required. The ticket title                                                                                                                                           |
   | `state`     | Required. `open`, `in-progress` or `closed`                                                                                                                          |
   | `blockedBy` | Each hard dependency's `id`. Add its `reason` if it is known.                                                                                                        |
   | `after`     | Each suggested order's `id` and `reason`. It never blocks. It decides which ticket goes first when two cannot run together.                                          |
   | `conflicts` | IDs of tickets that must not run at the same time                                                                                                                    |
   | `priority`  | A number chosen by a person. The lowest number comes first.                                                                                                          |
   | `alone`     | `true` when the ticket must not run with any other work in the input                                                                                                 |
   | `external`  | `true` for work outside this epic. It is not scheduled. An open blocker makes a ticket wait. A conflict makes a ticket wait while the outside work is `in-progress`. |

   Leave out each optional field that does not apply.

2. From this skill's directory, run:

   ```bash
   node scripts/order.mjs <file>
   ```

   The script reads the file and prints the epic's **generated section**. It changes nothing.

3. Use the exit code:

   | Code | Meaning                                                                                         | Action                                   |
   | ---- | ----------------------------------------------------------------------------------------------- | ---------------------------------------- |
   | 0    | No loop, and no work in progress stops the order. Normal waiting is included.                   | Use the output.                          |
   | 1    | There is a loop, or work in progress is itself blocked and stops other work from being ordered. | Show the problem. Keep the other output. |
   | 2    | The input is not valid.                                                                         | Correct the input and run it again.      |

4. Delete the temporary file when you have the final output.

If Node.js is not available, show the dependencies and report the order as "not calculated". Do not estimate the order by hand.

Each step shows a possible order, not a time or a limit on workers. Before a ticket starts, check the live tracker and known work in progress. Start the ticket only when its blockers are closed and it has no known conflict with active work. If you cannot check this, report whether it can start as **unknown**.
