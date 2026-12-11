# Homeostat

Turn repeated corrections to AI agents into lessons, checks and short rules that a project keeps, and verify that its instructions, hooks and checks still work. The [package README](../../skills/homeostat/README.md) introduces the skill to a new user; this file covers its development and testing.

Stage: **release**. Updated: 2026-12-11. Published revision: [`skills/homeostat/`](../../skills/homeostat/README.md), a snapshot of source commit `cbbaa4f032a1e72ec7f9ee94d14901e9d5d068b3` with digest `beaa0e1f32686d016e37ac001a2210f7c75f587e804a14188e3b9247080f79e0`, approved by the owner on 2026-12-11. Install it with `npx --yes skills@1.10.1 add ClydeShen/skills --skill homeostat` and choose your agent when asked. The skills.sh audit is recorded in the [evaluation record](./evaluation.md#release-record).

## Try the next revision

This section installs the authoring source of the next revision, for development and early trials. To use the published skill, run the command in the stage line above.

You need an agent with project file and terminal access, Git, and Node.js 22.20 or later (24 recommended). Run this in a test Git project; the installer asks which agent to install for.

**macOS / Linux / WSL**

```bash
DISABLE_TELEMETRY=1 INSTALL_INTERNAL_SKILLS=1 npx skills add https://github.com/ClydeShen/skills/tree/main/incubator/homeostat/candidate/homeostat
```

**Windows PowerShell**

```powershell
$env:DISABLE_TELEMETRY = "1"; $env:INSTALL_INTERNAL_SKILLS = "1"
npx.cmd skills add https://github.com/ClydeShen/skills/tree/main/incubator/homeostat/candidate/homeostat
```

Start a fresh agent session and confirm that `homeostat` is in its skill list. To install another branch or commit, replace `/tree/main/` with `/tree/<branch-or-commit>/`. To remove, run `npx skills remove homeostat`. Then run the loop in the package README's [Try it](../../skills/homeostat/README.md#try-it).

## Status and feedback

Verified ([evaluation record](./evaluation.md)): runtime script tests, 9/9 TLA+ state-machine checks, 33/33 work-suite cases, real-agent trigger checks (Claude 8/8, Codex 5/8), and two isolated real-project trials of `setup`, `doctor` and `retro`.

Open limits:

- The routers that tell an agent what to read or skip have no eval run of their own yet.
- In trigger checks, other installed skills took two of eight Codex requests; naming the action avoids it.
- Approval and read-only rules are instructions, not permission controls. Checklist scores pick the next item; they are not a project health score.

Send feedback with your agent and model, project stack, the command and the resulting diff or report.

## Development

- Authoring package: [candidate/homeostat/](./candidate/homeostat/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases](./evals/README.md).
- Design basis: [sections 5, 8 and 11 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#5-set-up-the-harness), [harness knowledge](../../knowledge/harness/README.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
- Name: called `harness` until 2026-12-05, renamed to avoid clashing with other tools; projects keep the plain `harness/` folder.
