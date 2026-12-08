# Skill incubator

Skills in development. Each skill's README is the source for its [stage](../knowledge/skill-lifecycle/sop.md#stages-and-gates), and it explains how to use the skill.

| Skill                                                    | Stage      | Install or update                                              | Remove                                   |
| -------------------------------------------------------- | ---------- | -------------------------------------------------------------- | ---------------------------------------- |
| [architecture-diagram](./architecture-diagram/README.md) | `release`  | `npx skills add ClydeShen/skills --skill architecture-diagram` | `npx skills remove architecture-diagram` |
| [homeostat](./homeostat/README.md)                       | `public`   | `npx skills add ClydeShen/skills --skill homeostat`            | `npx skills remove homeostat`            |
| [intent-modeling](./intent-modeling/README.md)           | `public`   | `npx skills add ClydeShen/skills --skill intent-modeling`      | `npx skills remove intent-modeling`      |
| [meta-thinking](./meta-thinking/README.md)               | `internal` | `npx skills add ClydeShen/skills --skill meta-thinking`        | `npx skills remove meta-thinking`        |
| [tech-humanizer](./tech-humanizer/README.md)             | `internal` | `npx skills add ClydeShen/skills --skill tech-humanizer`       | `npx skills remove tech-humanizer`       |
| [to-epic](./to-epic/README.md)                           | `draft`    | `npx skills add ClydeShen/skills --skill to-epic`              | `npx skills remove to-epic`              |

The commands are the same on Windows, macOS, Linux and WSL. You need Git and Node.js 22.20 or later. In WSL, use Node.js installed in WSL. Some skills need a newer version, so check their READMEs.

- **Install:** open a normal terminal in your test project, run the command, and choose your agent when asked. If you run it inside an agent, it may skip the questions.
- **Update:** run the install command again. It replaces your changes to the installed skill. Use this instead of `npx skills update`, which does not update local installs and can treat unreleased skills as deleted.
- **Another source:** these commands use the `main` branch on GitHub. For another branch, replace `ClydeShen/skills` with `"ClydeShen/skills#<branch>"`. For a local copy, use `"<path to this repository>/incubator"`.
- **Unreleased skills:** they keep `metadata.internal: true`, so the CLI lists them only when `INSTALL_INTERNAL_SKILLS` is `1`. Before you install or update from GitHub, set it and turn off install reports to skills.sh in that terminal. In PowerShell, run `$env:INSTALL_INTERNAL_SKILLS = "1"; $env:DISABLE_TELEMETRY = "1"`. In bash or zsh, run `export INSTALL_INTERNAL_SKILLS=1 DISABLE_TELEMETRY=1`.
