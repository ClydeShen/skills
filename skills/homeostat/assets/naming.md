# Names and places

Names and paths are context: an agent decides from them alone what to open and what to skip. Design folders, files and identifiers as one vocabulary, so that one change is easy to find and nothing it affects is missed.

<!-- Template: fill in the scope. Add the names that this project's frameworks fix. Remove this comment. -->

**Scope:** `<the whole project, or the folders agents maintain, such as harness/ and artifacts/>`. The rules cover folders, path levels, files and code identifiers in this scope.

## Name: can an agent choose without opening?

1. Follow the idea from the request through `GLOSSARY.md`, folder and file to the identifier. Use one word all the way, the glossary's word when it has one. Where the meaning really changes, use a different word and state the difference at that boundary.
2. Read the whole path as one phrase, such as `src/orders/refund/approval-limit.ts`: the approval limit for order refunds. Each level narrows the one above it and adds a fact. Remove a level that adds none, such as `modules/` or `core/`.
3. List the names beside the new one and search for near-synonyms. If one already holds the idea, put the work there.
4. Say what the thing holds or does. If a call also changes, sends or deletes something, its name says so, such as `saveDraftAndClose`. Replace a catch-all such as `utils`, `common` or `misc` with the idea it serves.
5. Search for the new name. It should find only the thing and its references.

## References: does a change reach everything it affects?

Callers, tests, documents and rules that mention a thing are its references, also in other modules.

Before you change a thing, search for its name and its value. Then write the same fact as a person would say it in a help page or an email, without the name or the digits, and search for those words too: a limit of `10` files is also "ten files" and "a handful". Update every reference in the same change.

## Limits

- A name that a framework, public interface or stored data fixes stays as it is.
- Rename or move existing work only when the task asks for it. Otherwise, report the unclear name. A rename updates every reference in the same change.
