# Find conflicts

1. Compare the tickets that could otherwise run at the same time.
2. Find known work in progress outside the epic, such as tickets, pull requests and branches. Compare it with each open ticket in the epic.
3. Use the current code to find shared files, interfaces, schemas, configuration and runtime resources that they would change.
4. Record each clash as a **conflict**. A conflict prevents parallel work but does not set an order.
5. If you cannot show that a ticket can safely run with other work, mark it `alone`.

**Done when** every possible pair in the epic was compared or one of its tickets is marked `alone`, and each open ticket was compared with known outside work or that work is reported as "not checked". An absent dependency does not prove that parallel work is safe.
