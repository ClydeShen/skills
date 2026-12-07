---
name: intent-modeling
description: Play back what the user really wants, test whether a request or plan achieves that outcome, and grill a plan or design in a relentless interview that records glossary terms and decisions as they settle. Use when the user asks for their intent in your own words; before acting on an in-depth goal or design discussion; when a discussion loops; when a request may be an XY problem; when the user wants a plan, decision or idea grilled or stress-tested; when terms in a discussion need sharpening against the glossary; or to check, create, use or change a project's INTENT.
compatibility: Works from the conversation. Work with a project INTENT needs file access.
metadata:
  internal: true
---

# Intent Modeling

People often suggest a **solution** before they can name the **outcome** they want. Find the outcome. Then test the work against it.

**INTENT** is an optional project file for stable outcomes, reasons, scope and constraints. You do not need it for a playback.

A **playback** is a short statement of the user's intent in your own words. Most runs need only a playback and leave every file unchanged.

Start from the command text. If there is none, start from the current discussion. Reply in the user's language. Use the project's language rule for saved files.

## Select the path

| Need                                                                    | Path                                                             |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Only say the intent back                                                | Do step 1. Then stop.                                            |
| Understand a discussion or a request that may be wrong                  | Do steps 1 and 2. Do step 3 only if its condition is true.       |
| Grill a plan, decision or design                                        | Do steps 1 and 2. Then do step 4.                                |
| Judge a request, epic, plan or ticket                                   | Do step 1. Then read [judge](references/judge.md) and follow it. |
| Create or change a project INTENT                                       | Read [update](references/update.md) and follow it.               |
| Check INTENT at the start or end of an epic, or when it may be outdated | Read [intent check](references/intent-check.md) and follow it.   |

If the request has more than one need, do each path that applies. Do not repeat a completed step. If the task is clear and routine, do the task without this process.

## 1. Play back

State these parts in a few sentences:

- **Problem:** who has it, and in what situation
- **Outcome:** what they want to change, and the known reason
- **Boundaries:** what must stay true or is out of scope
- **Solution:** what they suggested, if anything

Use your own words. Mark each part as **stated** (said by the user), **verified** (confirmed from code or project documents), **inferred** (your best read), or **unknown** (missing, such as a missing reason). End with the most likely important misunderstanding, if there is one.

If the user corrects you, play back only the corrected part. If your playback matches the user's words and no important uncertainty remains, continue the requested work. You do not need another "yes".

**Done when** the playback covers each known part and shows whether it is stated, verified, inferred or unknown. If the user corrected it, it includes the correction.

## 2. Test for an XY problem

In an **XY problem**, a person asks for solution Y, but Y may not achieve their real outcome, X.

1. Find the project facts that could change the answer. Code shows current behavior. Only the user, or the person they act for, can state the outcome they want. If the project has a glossary, read it, and compare the user's words with its terms.
2. Check the request for each sign:
   - It names a solution but no outcome.
   - The solution cannot cause the outcome, or changes only a symptom.
   - It depends on a false assumption.
   - Something that exists already gives the outcome.
   - One word has two meanings, or two words have one meaning. If the glossary defines the word, quote its meaning and ask which one the user means.
   - It conflicts with another outcome, a scope item or a constraint. A scope item can record a rejected request; quote its reason and ask whether the decision still holds.
3. For each sign you find, show the evidence and the likely outcome. A sign is a reason to look further, not proof.
4. Recommend the smallest response that can achieve the outcome. That response can be to build nothing.
5. Let the user choose. If they understand the trade-off and choose Y, follow their choice within your authority and safety limits.

**Done when** each sign was checked against the facts, and each one you found is resolved or is an open choice for the user.

## 3. Clarify

Do this step when a mismatch or uncertainty could change the outcome, scope, acceptance or an important choice.

1. Find each available fact yourself. Ask the user only about choices.
2. Ask up to three questions that are ready to answer. For each one, recommend an answer and give its main trade-off.
3. For an important choice, make the options concrete. Use an example, contrast, consequence or small prototype. People can form a preference by comparing options.
4. Before asking the user to confirm an agent-worded entry or an irreversible choice, give one concrete `allows` / `rejects` contrast so they test the boundary instead of agreeing to fluent prose.
5. If the user agrees but still seems unsure, test that choice with a concrete case.
6. Play back the parts that changed. Then look for any remaining uncertainty that could change the work.

**Scope & Authority Contract** (before acting on non-routine work only—never for playback-only or clear routine tasks):

- State what runs, what stops for approval, and the cheap check that verifies it.
- On correction, restate only what changed.

**2-round stall handoff:** If two rounds of clarification still stall, or the real question is how to find the next move when stuck rather than what outcome the user wants, stop modeling intent and switch to finding the next move (for example with `meta-thinking`, if available).

<example>
The user asks for a refresh button. First find out how the list updates. If the need is still unclear, ask: "When would you press it: when something is missing, or when you want to choose the time of an update?"

"When something is missing" may mean that synchronization needs repair. "When I choose" may mean that the button is the right solution.
</example>

**Done when** no remaining answer could change the work, or each open choice names the person who can decide it.

## 4. Grill

Grill the plan in a relentless interview until you and the user share one understanding of it.

1. Map the plan as a decision tree: each decision leads to the decisions that depend on it.
2. Ask in rounds. Each round asks every open decision whose prerequisites are settled, numbered, each with your recommended answer and its main trade-off. A question that depends on another question in the same round waits for the next round. After each answer, find the newly open decisions.
3. Finding facts is your job; decisions are the user's. If code or documents can answer a question, look there instead of asking, and ask the rest of the round meanwhile. If the user's words conflict with the glossary or the code, show both and ask which is right.
4. Test vague or overloaded words: propose one precise term, and invent concrete edge cases that show where one term ends and the next begins.
5. Record each term and decision when it settles. Show the exact text and ask before you write it:
   - **Glossary term:** the term, one sentence on what it means and what it does not mean, and the words to avoid for the same idea. Add only terms of this project, not general programming terms, and no implementation details. Use the project's glossary file and format if it has them. Create the file only when the first term settles.
   - **Decision record:** only for a decision that is hard to reverse, surprising without its context, and the result of a real trade-off. Give the decision, its reason and the alternatives worth remembering; one paragraph is often enough. Use the project's decision folder and format if it has them.
   - **Stable intent:** follow [update](references/update.md).

**Done when** no open decision is left and nothing is silently assumed, the user confirmed the shared understanding, and each settled term and decision is recorded or the user chose not to record it. Do not act on the plan before that confirmation.

## Limits for files

- **Project INTENT** holds only meaning that stays useful across epics. Change it only through [update](references/update.md).
- **An epic** holds its own intent and exit criterion. If `to-epic` is in use, give it the confirmed wording.
- **A ticket** has no separate intent record. A completed ticket alone does not change INTENT.

## Finish

Answer the user's question first. Then report each open uncertainty that could change the work. If a file or epic changed, read the change back. Report the change, who confirmed it and what you did not check.

**Done when** each selected path meets its **Done when** condition.
