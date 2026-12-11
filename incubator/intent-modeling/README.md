# Intent Modeling

Let your agent predict what a request really needs, which decisions still hold and what a change will break, from a small `INTENT.json` that you confirm. The [package README](./candidate/intent-modeling/README.md) introduces the skill to a new user; this file covers its development and testing.

Stage: **`public`**. Updated: 2026-12-11. Authority: on 2026-12-11 the owner judged the skill ready for release after the live trial below. Basis: the [evaluation record](./evaluation.md). The [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence) has not started; until it ends, install the candidate below.

## Try the candidate

You need an agent with project file access, Git, and Node.js 22.20 or later. Run this in your own Git project; the installer asks which agent to install for.

**macOS / Linux / WSL**

```bash
DISABLE_TELEMETRY=1 INSTALL_INTERNAL_SKILLS=1 npx skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling
```

**Windows PowerShell**

```powershell
$env:DISABLE_TELEMETRY = "1"; $env:INSTALL_INTERNAL_SKILLS = "1"
npx.cmd skills add https://github.com/ClydeShen/skills/tree/main/incubator/intent-modeling/candidate/intent-modeling
```

Start a fresh agent session and confirm that `intent-modeling` is in its skill list. To install another branch or commit, replace `/tree/main/` with `/tree/<branch-or-commit>/`. To remove, run `npx skills remove intent-modeling`. Then try a prompt from the package README's [Try it](./candidate/intent-modeling/README.md#try-it).

## Status and feedback

Measured on hosted models ([evaluation record](./evaluation.md)):

- **Reasoning from the model:** 144 deductive questions about an INTENT model; 95% exact with the skill, 71% without it.
- **Checking requirements:** 79–96% of seeded defects caught with 0–11% false conflicts; without the skill, 50% with 33–67%.
- **Keeping INTENT current:** the right change in 79–80% of situations in the last full comparison, against 41% without it.
- **Real agents:** Claude Code scored 7–8 of 10 in four scenarios. One owner trial in a live project built a model from scratch and used it in discussion.

Open limits: the agent sometimes asks one more question than needed beside a proposal; confirmation rules are instructions, not permission controls.

Send feedback with your agent and model, project domain, the prompt and where the verdict, the questions or the `INTENT.json` edit helped or missed.

## Development

- Authoring package: [candidate/intent-modeling/](./candidate/intent-modeling/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases and tests](./evals/README.md).
- Design basis: the [intent modeling principles](../../knowledge/intent-model/intent-modeling-principles.md), the [project intent experiment](../../knowledge/intent-model/README.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
