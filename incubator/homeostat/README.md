# Homeostat

Homeostat is for people who keep reminding AI agents about the same rules, or who are not sure whether their project's checks really run. It helps build, diagnose and maintain a project's own instructions, checks, hooks and lessons for reliable agent work.

Stage: `public` (opt-in trial candidate — **not ready for release yet**). Updated: 2026-12-08. Authority: the owner chose one skill with `setup`, `doctor` and `retro` actions on 2026-12-02, renamed it from `harness` to `homeostat` on 2026-12-05 (`metadata.internal: true` in [SKILL.md](./candidate/homeostat/SKILL.md)), and moved it to `public` on 2026-12-08. Basis: the authoring package, 9/9 host TLA+ checks, 33/33 Gate 3 work-suite cases, real-agent trigger checks (Claude 8/8, Codex 5/8), and two isolated real-project trials (`setup` → `doctor` → `retro`) are recorded in the [evaluation record](./evaluation.md). It remains an opt-in candidate for trial and feedback, not a formal `release` snapshot in `skills/`.

## Background and name

### Relationship to harness engineering

**Harness engineering** is the practice of shaping the environment around AI agents—entry instructions (`AGENTS.md` / `CLAUDE.md`), rules, checks, hooks, guardrails and feedback loops—so agents produce reliable work across sessions without constant human supervision.

Homeostat turns harness engineering into a closed maintenance loop inside any repository:

- **`setup`** builds a small, owner-approved starter harness in the working tree and proves each check red-then-green.
- **Daily work** records recurring mistakes as short lessons instead of letting corrections disappear with the chat.
- **`retro`** upgrades recurring lessons into deterministic checks or concise rules and prunes rules that no longer pay their way.
- **`doctor`** verifies that the active parts actually work, without modifying files or flagging unused parts as errors.

The project keeps its own `harness/` files, scripts and checks. Once set up, they continue to work in new sessions, with other agents, and even after Homeostat is uninstalled.

### Why "Homeostat"

The name comes from W. Ross Ashby's **homeostat** in cybernetics—a self-regulating device that keeps a system within stable bounds by sensing drift and adjusting its own controls. That is the job of this skill: keeping a project's agent rules and checks in balance instead of letting them silently rot or grow without bound.

The skill was originally named `harness` and renamed to `homeostat` on 2026-12-05 to avoid collisions with existing skills and tools (`eval-harness`, `browser-harness`, Harness.io). Target projects still keep the plain `harness/` folder.

## Install

`homeostat` is an opt-in `public` candidate (`metadata.internal: true`) and is **not** yet a formal release. Prerequisites: Claude Code or Codex with project file and terminal access, Git, and Node.js 22.20 or later (Node.js 24 recommended for `loop-check.mjs`).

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

- **Codex:** replace `--agent claude-code` with `--agent codex`.
- **Specific branch, commit or local clone:** replace `/tree/main/` with `/tree/<branch-or-commit>/`, or use `./incubator/homeostat/candidate/homeostat` from a local clone of this repository. Add `--list` to check discovery without installing.
- **Update or remove:** re-run the install command to update; run `npx skills remove homeostat` to remove.

## How to use

| Command             | Result                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `/homeostat setup`  | Choose a small scope. The agent makes the changes in your working tree. Review the diff and its evidence, then decide what to keep.    |
| `/homeostat doctor` | Find problems in the parts that the project uses, without changing the project. Get one useful next action, if there is one.           |
| `/homeostat retro`  | Turn repeated or serious lessons into useful fixes, checks or short rules, and remove old content. Review the diff before you keep it. |

You can add a target or preference—such as `/homeostat setup Put project documents in documentation/` or `/homeostat doctor Check only the commit message hook`—or describe the goal in plain words.

### First trial

Start a fresh agent session in your test project, confirm `homeostat` is available, and try the loop in order:

1. **Set up a small scope (`/homeostat setup`):** state whether you are the rules owner and intent owner, pick a small starting scope (such as `AGENTS.md`, core `harness/` files and one existing test command), review the diff and red-green proof, and decide what to keep.
2. **Diagnose read-only (`/homeostat doctor`):** confirm it reports problems in active parts without changing files or treating unused parts as problems.
3. **Consolidate lessons (`/homeostat retro`):** turn repeated or serious lessons in `harness/lessons.md` into proved checks or short rules, and review the diff before keeping changes.

### Scope and boundaries

- A checklist suggests useful parts; it does not decide what a project must have. Setup is complete when the owner's chosen parts are in place (or rejected), and doctor never reports unused parts as problems.
- Homeostat does not fix product bugs, plan tickets or own the project's intent. It reuses existing project tools and installed skills instead of replacing them. [Intent Modeling](../intent-modeling/README.md) and [To Epic](../to-epic/README.md) are separate, optional skills.
- Homeostat works alone without requiring other skills. Its writing rules template carries the core ideas of `writing-for-agents` for always-loaded files, and its glossary format carries the core of `domain-modeling`. Setup can use `setup-pre-commit` or `git-guardrails-claude-code` when they fit, or apply the change directly. If a separate `retro` skill is installed, invoke `/homeostat retro` explicitly.

## Status, limits and feedback

Homeostat is in **`public` trial** and is **not ready for release yet**. Verified evidence—package format, runtime script unit tests, 9/9 TLA+ state-machine checks, 33/33 Gate 3 work-suite cases, real-agent trigger checks (Claude 8/8, Codex 5/8), and two isolated real-project trials (non-Node Python CLI and team Node project)—is recorded in the [evaluation record](./evaluation.md).

Known limits:

- **Not release-ready:** external trial feedback, Linux CI `skill-security` / `agnix` checks, and the formal [release sequence](../../docs/REPOSITORY-STRUCTURE.md#release-sequence) (package README, LICENSE, snapshot verification and skills.sh audit) remain pending.
- **Safety boundaries:** approval and read-only rules are instructions, not permission controls. Use host permissions and diff review for real protection, and run untrusted projects in an isolated environment.
- **Codex trigger interference:** in host trigger checks, Codex global `CODEX_HOME` skills intercepted two cases and a legacy `"harness"` phrasing missed `setup`.
- **Checklist scores:** the checklist and its scores are design judgments to pick the next item, not a health score for a project.

To send feedback, include your client/model, project stack, the command you ran, and the resulting diff or report.

## Development

- Authoring package: [candidate/homeostat/](./candidate/homeostat/SKILL.md).
- Evaluation: [record](./evaluation.md) and [cases](./evals/README.md).
- Design basis: [sections 5, 8 and 11 of the concept draft](../../research/harness/agent-driven-delivery/0002-an-intent-model-anchors-the-harness-skills.md#5-set-up-the-harness), [harness knowledge](../../knowledge/harness/README.md) and the [skill design principles](../../knowledge/skill-design/skill-design-principles.md).
