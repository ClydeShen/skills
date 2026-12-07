# Grill the plan

Use this optional helper when a plan, decision or design needs deep stress-testing before you act. Run it after playback and XY testing (`SKILL.md` steps 1 and 2) when open choices still block a shared understanding.

Grill the plan in focused rounds until you and the user share one understanding of it.

## 1. Map and interview in rounds

1. Map the plan as a decision tree: each decision leads to the decisions that depend on it.
2. Ask in rounds. Each round asks every open decision whose prerequisites are settled. Number each question, and give your recommended answer with its main trade-off.
3. Hold any question that depends on another question in the same round for the next round.
4. After each answer, find the newly open decisions and run the next round.

## 2. Find facts first and test terms

1. Finding facts is your job; decisions are the user's. Look in code or project documents before you ask, and ask the rest of the round meanwhile.
2. If the user's words conflict with the glossary or the code, show both and ask which is right.
3. Test vague or overloaded words: propose one precise term, and invent concrete edge cases that show where one term ends and the next begins.

## 3. Record settled items

Record each term, decision or stable intent item as it settles. Show the exact text and ask for confirmation before you write:

- **Glossary term:** state the term, one sentence on what it means and what it does not mean, and words to avoid for the same idea. Add only terms of this project—not general programming terms or implementation details. Use the project's glossary file and format if it has them; create the file only when the first term settles.
- **Decision record:** write one only for a decision that is hard to reverse, surprising without its context, and the result of a real trade-off. Give the decision, its reason and the alternatives worth remembering; one paragraph is often enough. Use the project's decision folder and format if it has them.
- **Stable intent:** follow [update](update.md).

**Done when** no open decision is left and nothing is silently assumed, the user confirmed the shared understanding, and each settled term, decision or intent change is recorded or the user chose not to record it. Do not act on the plan before that confirmation.
