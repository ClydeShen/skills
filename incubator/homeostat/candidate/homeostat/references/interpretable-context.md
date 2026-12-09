# Interpretable context

Interpretable context lets an agent work out what to read and what to skip from how the project's files are laid out. It adapts [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021) (ICM; Van Clief and McDermott, 2026; reference implementation [icm-architect](https://github.com/RinDig/icm-architect), MIT). In ICM, folders and plain Markdown files act as the agent's architecture, scripts do the mechanical work, and every step ends at a check.

## First principle

An agent decides what to skip from the path, the file name or a router, before it opens a file and without reading it. An agent with no memory of earlier sessions must still be able to orient itself, act and report from the files alone. ICM calls this the walk test.

## Layers

An agent reaches any file it needs in at most two hops from the entry point.

| Layer       | What it is                                                                                   | Holds                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Entry point | The root `AGENTS.md` (the `CLAUDE.md` pointer leads to it)                                   | The project's own instructions, plus the one routing line that the harness adds             |
| Router      | `harness/AGENTS.md` and `artifacts/AGENTS.md`: small files that point down (ICM's _catalog_) | Only rows that say when to read which file                                                  |
| Content     | Rules, records, project documents and output                                                 | The text itself. Existing `docs/` and specs stay where they are; a router row leads to them |

When an entry point or a router grows, move the content to its own file and leave a row. The harness adds only [one routing line](setup.md#entry-point) to the root entry point.

## Routers

A router is an `AGENTS.md` that only routes. Write it as a decision table with the columns **When**, **Read** (or **Do**) and **Enough when**.

- Each **When** is a situation the agent can observe.
- Every matching row applies.
- The last row is **None of the above**: read nothing here.
- Write each path in **Read** as a link, so the [link check](parts.md#link-check) covers it.
- A **Do** cell states a short action, such as where to put a file and how to name it. It still routes; it states no rule that needs a reason.

The templates are the [harness router](../assets/harness-agents.md) and the [artifacts router](../assets/artifacts-agents.md).

## Factory and product

ICM separates _factory_ files, which make the work, from _product_ files, which the work produces. `harness/` is the factory: it holds rules, checks, lessons and the INTENT model. `artifacts/` is the product: it holds output for people to keep, in kind folders of same-shaped files (ICM's _shelf_). Because the two live in separate trees, a router can skip a whole tree.

Names tell an agent what to skip: a dated file name shows the output's age, and `_superseded/` holds output that newer output replaced, as the [artifacts router](../assets/artifacts-agents.md) says. The [link check](parts.md#link-check), not a search, finds each link that such a move breaks.

## This skill

This skill package follows the same principle. `SKILL.md` is the entry point: its action table names the one reference to read for each action, and an agent opens another file only when the text it follows links it.
