# Homeostat

Homeostat is for people who keep reminding agents about the same rules, or who are not sure whether their project's checks really run. It helps build, check and maintain the project's own system for reliable agent work.

Stage: public. Updated: 2026-12-08. Authority: the owner chose one skill with `setup`, `doctor` and `retro` actions on 2026-12-02, renamed it from `harness` to `homeostat` on 2026-12-05 (`metadata.internal: true` in [SKILL.md](./candidate/homeostat/SKILL.md)), and promoted it to `public` on 2026-12-08. Basis: the authoring package, 9/9 host TLA+ checks, 33/33 Gate 3 work-suite cases, real-agent trigger checks (Claude 8/8, Codex 5/8), two isolated real-project trials (`setup` → `doctor` → `retro`), and opt-in candidate installation and first-trial instructions below are in place; see the [evaluation record](./evaluation.md). It remains an opt-in candidate, not yet a formal `release` snapshot in `skills/`.

## Use it for

| Command             | Result                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `/homeostat setup`  | Choose a small scope. The agent makes the changes in your working tree. Review the diff and its evidence, then decide what to keep.    |
| `/homeostat doctor` | Find problems in the parts that the project uses, without changing the project. Get one useful next action, if there is one.           |
| `/homeostat retro`  | Turn repeated or serious lessons into useful fixes, checks or short rules, and remove old content. Review the diff before you keep it. |

A checklist suggests useful parts. It does not decide what a project must have. Setup is complete when the parts that the owner chose are in place, or the owner has rejected them. Any gap must have the owner's acceptance. If a part is not in use, doctor can suggest it but does not call its absence a problem.

Doctor runs only project checks that leave the project unchanged. For a smaller check, name a target, such as `/homeostat doctor Check only the commit message hook`.

You can add a target or preference, such as `/homeostat setup Put project documents in documentation/`. An ordinary request can also choose an action.

The three actions form a loop: setup builds the project's rules, checks, hooks and lessons, daily work adds lessons, and retro improves them. Doctor can check it at any point. The project keeps its own rules and checks, so they can work when this skill is not used.

The skill does not fix product bugs, plan tickets or own the project's intent. It uses suitable project tools and installed skills instead of replacing them. [Intent Modeling](../intent-modeling/README.md) and [To Epic](../to-epic/README.md) are separate, optional skills.

## Quick start: install and try the candidate

`homeostat` is currently an opt-in `public` candidate (`metadata.internal: true`), not yet a formal `release` snapshot. Use Claude Code or Codex with project file and terminal access, Git, and Node.js 22.20 or later (Node.js 24 recommended for `loop-check.mjs`).

Run the install command in a disposable or test Git project, outside this authoring repository, with telemetry disabled for unreleased skills:

macOS / Linux / WSL:

```bash
DISABLE_TELEMETRY=1 INSTALL_INTERNAL_SKILLS=1 npx skills add https://github.com/ClydeShen/skills/tree/main/incubator/homeostat/candidate/homeostat --agent claude-code --copy --yes
```

Windows PowerShell:

```powershell
$env:DISABLE_TELEMETRY = "1"
$env:INSTALL_INTERNAL_SKILLS = "1"
npx.cmd skills add https://github.com/ClydeShen/skills/tree/main/incubator/homeostat/candidate/homeostat --agent claude-code --copy --yes
```

For Codex, replace `--agent claude-code` with `--agent codex`. To try a specific branch or commit, replace `/tree/main/` with `/tree/<branch-or-commit>/`; from a local clone of this repository, replace the URL with `./incubator/homeostat/candidate/homeostat` (add `--list` to check discovery without installing). To remove it later, run `npx skills remove homeostat`.

### First trial

Start a fresh agent session in that test project and confirm `homeostat` is available. Try the loop in order:

1. **Set up a small starter scope:** `/homeostat setup` — state whether you are the rules owner and intent owner, choose a small scope (such as entry instructions, `harness/` core files, and one existing test command), review the diff and red-green proof, and decide what to keep.
2. **Diagnose read-only:** `/homeostat doctor` — confirm it reports problems in active parts without modifying files or flagging unused parts as errors.
3. **Consolidate lessons:** `/homeostat retro` — turn repeated or serious lessons in `harness/lessons.md` into proved checks or concise rules, and review the diff before keeping changes.

## Status and feedback

Package format, runtime script unit tests, the 9-config TLA+ state-machine model, the 33-case work suite (Gate 3), real-agent trigger checks (Claude 8/8, Codex 5/8), and two isolated real-project trials (non-Node Python CLI and team Node project) are recorded in the [evaluation record](./evaluation.md). Known limits: Codex trigger checks were affected by host global `CODEX_HOME` skills and a legacy `"harness"` phrasing in `setup`; `agnix` and local Windows `security:scan` did not complete on the authoring host (Linux CI security scan remains the check for `security:scan`). Send trial feedback with your client/model, project stack, what you ran, and the resulting diff or report.

Approval and read-only rules are instructions, not permission controls. Use project permissions and review for real protection. Tests and package installs can run project code, so use an isolated environment with limited access for untrusted projects.

The checklist and its scores are design judgments. They help choose the next item, but they do not measure whether a project is healthy.

On 2026-12-05 the owner renamed the skill from `harness` to `homeostat`, because other skills and tools already use that name, such as `eval-harness`, `browser-harness` and Harness.io. Projects keep the `harness/` folder.

## Development

- Authoring package: [candidate/homeostat/](./candidate/homeostat/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases](./evals/README.md).
- Design basis: [sections 5, 8 and 11 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#5-set-up-the-harness), [harness knowledge](../../knowledge/harness/README.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md). Knowledge was used as a list of things to consider. The smaller checklist is not a copy or replacement.
- Works alone: setup needs no other skill. The writing rules template holds the core ideas of `writing-for-agents` for always-loaded files, and the glossary entry format takes the core of `domain-modeling`. Setup can still use `setup-pre-commit` and `git-guardrails-claude-code` when they fit, or make the same change by hand. The separate `retro` skill was also read during design. It finds improvements from one session. The `retro` action of this skill maintains the project's rules and checks over time. If both are installed, use `/homeostat retro` for this action. The instructions were written for this skill.
