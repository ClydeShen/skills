# To Epic

To Epic is for people who split work into tickets for several agents or developers. It splits a spec or PRD into epics and tickets, checks whether each ticket can be truly verified, and creates an epic that shows the order, possible parallel work and the reason for each dependency. It tells a hard dependency, which blocks, from a suggested order, which a contract or a fake lets run in parallel.

Stage: draft. Updated: 2026-12-02. Authority: the owner asked for a separate `/to-epic` skill on 2026-12-02 and wanted it to use a format similar to Matt Pocock's `to-spec` and `to-tickets`. Basis: the package, ordering script and first evaluation cases exist. No model has run the cases. In the first clean trial on 2026-12-02, it refused to split a PRD and every dependency was drawn as a block. The owner then asked it to split specs, to tell hard dependencies from suggested orders, and to use the definitions of ready, blocked and done. The owner has not reviewed the cases or a move to `internal`.

## Use it for

- **From a spec:** "Use to-epic to break docs/PRD.md into epics and stories." It drafts epics and tickets, each with acceptance, a Definition of Done and its state, then analyzes them. You approve the drafts before it writes them.
- **Before tickets are published:** "Use to-epic to check this ticket split." You get advice, and the tracker does not change. For example, it can find that a read API and a write API need one small ticket that writes and reads back the same data.
- **After tickets are published:** "Use to-epic to create an epic from #11, #12 and #13." It analyzes the live tickets again. You approve the exact changes before it writes them.
- **After the plan changes:** Change dependencies or priorities in the tracker. If it has no priority field, use `## Priority` in the epic. Then say, "Use to-epic to update epic #10." Do not edit the generated section, because the next update replaces it.
- **Before an epic closes:** "Use to-epic to check whether #10 can close." Closed tickets alone do not prove that the epic met its exit criterion.

It does not write a spec. It works with tickets from any source. It does not need another planning skill, but it can check a split while `to-tickets` waits for approval.

## Status and feedback

Automated tests cover the ordering script. They do not show that an agent finds the right dependencies, starts the skill at the right time or updates a tracker safely. See the [evaluation record](./evaluation.md).

The skill asks for approval before it changes the tracker. A request to recalculate or update an epic is approval to replace only its generated section. These are instructions, not permission controls. The script only reads its input file and prints text. It does not access a tracker.

The live tracker is the source for links. If a link differs from the old generated section, the skill reports the difference. It gives a cause only when there is direct evidence. It does not remember links that people removed, so it may suggest one again. It cannot add the link without approval.

When an epic is recalculated, the skill checks the current conflicts again. It looks for missing dependencies only for new or changed tickets. A failed update may leave a dependency that only the failure report shows. A later recalculation can miss it if its tickets did not change. Finish each update that was reported as **incomplete**.

A missing dependency or conflict can still make unsafe parallel work look safe. Steps do not estimate time or limit how many tickets run at once. Check the live tracker and other work in progress before you start a ticket.

Other installed planning skills may also start on requests about epics. Check for this overlap during trials.

## Development

- Authoring package: [candidate/to-epic/](./candidate/to-epic/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: [section 4.2 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#42-find-dependencies-from-intent-behavior-and-tests) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md). The structure follows `to-spec` and `to-tickets` at Matt Pocock's commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643`. The instructions were written for this skill.
- Model use: agents can start this skill so that they can check a split before publication. Unlike the two reference skills, it does not turn off model use.
- Current knowledge: the [planner standard](../../knowledge/harness/planner-standard.md) uses a larger epic format and does not include behavior dependencies. The skill follows an epic standard when a project has one. The knowledge has not changed.
