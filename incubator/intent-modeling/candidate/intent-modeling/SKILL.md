---
name: intent-modeling
description: Calibrate a plan, requirement or epic against real outcomes and a project's INTENT, present inferred intent and conflicts smoothly, and maintain INTENT when execution feedback loops back. Use before acting on an in-depth plan, requirement, epic or ticket; to check, create, use or update a project's INTENT; to say a user's intent back in your own words; when a discussion loops or a request may be an XY problem; when a user wants a plan, decision or idea grilled or stress-tested; or when terms need sharpening against a glossary.
compatibility: Works from the conversation. Work with a project INTENT needs file access.
metadata:
  internal: true
---

# Intent Modeling

If a plan or requirement points in the wrong direction, good code and tests still build the wrong thing. `intent-modeling` calibrates the plan against real outcomes and **INTENT** (the optional project intent file), presents what the intent model implies smoothly, and maintains **INTENT** when execution feedback loops back. Clarifying vague ideas is a small supporting step, only when needed.

Start from the command text. If there is none, start from the current discussion. Reply in the user's language. Use the project's language rule for saved files.

## Select the path

| Need                                                                                       | Path                                                                    |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Calibrate or judge a plan, requirement, epic or ticket                                     | Read [judge](references/judge.md) and follow it.                        |
| Handle feedback from execution, check INTENT at epic start/end, or check if it is outdated | Read [intent check](references/intent-check.md) and follow it.          |
| Create or change a project INTENT                                                          | Read [update](references/update.md) and follow it.                      |
| (Supporting) Only say the intent back                                                      | Do step 1. Then stop.                                                   |
| (Supporting) Untangle a vague request or suspected XY problem                              | Do steps 1 and 2; do step 3 only if uncertainty changes the work.       |
| (Supporting) Grill a plan, decision or design                                              | Do steps 1 and 2, then read [grill](references/grill.md) and follow it. |

If the request has more than one need, do each path that applies. Do not repeat a completed step. If the task is clear and routine, do the task without this process.

## Present inferred intent smoothly

- Lead with the plain-language calibration call: what outcome the plan serves, what constraint or `boundaries.rejects` rule it hits, or where direction is off.
- Weave `INTENT.json` IDs, `supports` links, and provenance/status (`stated`, `verified`, `inferred`, `unknown`, `endorsed`) inline as brief evidence—do not dump raw JSON, schema jargon, or mechanical tables unless asked.
- Keep clarification brief and delta-only on correction.

## 1. Play back

A **playback** states the user's intent in your own words. Most playback-only runs leave every file unchanged.

State these parts in a few sentences:

- **Problem:** who has it, and in what situation
- **Outcome:** what they want to change, and the known reason
- **Boundaries:** what must stay true or is out of scope
- **Solution:** what they suggested, if anything

Use your own words. Mark each part inline as **stated** (said by the user), **verified** (confirmed from code or project documents), **inferred** (your best read), or **unknown** (missing, such as a missing reason). End with the most likely important misunderstanding, if there is one.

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
4. Before confirming an agent-worded entry, an irreversible choice, or vague/unbounded wording (even if the user says "sure, go ahead and save it"), give one concrete `allows` / `rejects` contrast first so both sides agree on what it rules in and out.
5. Do not treat a polite or impatient nod to vague prose as `stated` confirmation; if uncertainty remains, test the boundary with a concrete case before recording.
6. Play back only the parts that changed. Then look for any remaining uncertainty that could change the work.

**Scope & Authority Contract** (before acting on non-routine work only—never for playback-only or clear routine tasks):

- State what runs, what stops for approval, and the cheap check that verifies it.
- On correction, restate only what changed.

**2-round stall stop:** If two rounds of clarification still stall, or the real question is how to find the next move when stuck rather than what outcome the user wants, stop modeling intent and switch directly to proposing the next concrete move.

<example>
The user asks for a refresh button. First find out how the list updates. If the need is still unclear, ask: "When would you press it: when something is missing, or when you want to choose the time of an update?"

"When something is missing" may mean that synchronization needs repair. "When I choose" may mean that the button is the right solution.
</example>

**Done when** no remaining answer could change the work, or each open choice names the person who can decide it.

## Limits for files

- **Project INTENT** holds only meaning that stays useful across epics. Change it only through [update](references/update.md). For an existing legacy system, slice only the active area, treat code/docs as behavior rather than `stated` intent, and surface unexplained quirks (`unknown`) before removing or codifying them.
- **An epic** holds its own intent and exit criterion. If an epic tracker is in use, give it the confirmed wording.
- **A ticket** has no separate intent record. A completed ticket alone does not change INTENT.

## Finish

Answer the user's question first. Then report each open uncertainty that could change the work. If a file or epic changed, read the change back. Report the change, who confirmed it and what you did not check.

**Done when** each selected path meets its **Done when** condition.
