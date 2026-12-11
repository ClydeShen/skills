<div align="center">

# Skills for AI Agents

**Good results shouldn't disappear with the chat.**

A skill is a folder of instructions and scripts that your agent loads when a task calls for it. Install one, describe the job in plain words, and keep the result.

[![skills.sh installs](https://skills.sh/b/ClydeShen/skills)](https://skills.sh/ClydeShen/skills)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)

</div>

## Three skills, one idea

Each skill keeps something your agent would otherwise lose when the chat ends. Each works on its own; install the one that fits your problem.

<table>
  <tr>
    <th width="33%"><a href="#intent-modeling">Intent Modeling</a></th>
    <th width="33%"><a href="#homeostat">Homeostat</a></th>
    <th width="33%"><a href="#architecture-diagram">Architecture Diagram</a></th>
  </tr>
  <tr>
    <td valign="top"><b>Keeps your decisions.</b><br>Your agent builds what you meant, checks work against your goals and tells you what a change will break.</td>
    <td valign="top"><b>Keeps your corrections.</b><br>A correction you repeat becomes a check that runs by itself, and your agent setup keeps working as the project grows.</td>
    <td valign="top"><b>Keeps your system's picture.</b><br>A plain-text description becomes an editable diagram with real cloud icons, ready for a design review.</td>
  </tr>
  <tr>
    <td valign="top">You keep: <code>INTENT.json</code>, confirmed by you</td>
    <td valign="top">You keep: <code>AGENTS.md</code>, checks, hooks and lessons</td>
    <td valign="top">You keep: <code>.drawio</code>, PNG and SVG</td>
  </tr>
</table>

---

## Intent Modeling

Your agent builds what you asked for. Intent Modeling makes it build what you meant: it remembers your decisions, checks work against them and tells you what a change will break.

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill intent-modeling
```

**A reply looks like this** <sub>(illustrative)</sub>

> **This reaches one rule you rely on.** `constraint-status-links-https` is derived from `constraint-gateway-https`. If the gateway rule changes, every status link sent to customers must be checked again.

**Use it to**

- **Ask what a change will break** before the work starts, with every affected decision named.
- **Check a story or epic** against your goals, limits and rejected directions, and get the smallest fix.
- **Keep decisions across sessions**, so last month's "no" does not come back.

[See how it reasons and how to start →](./skills/intent-modeling/README.md)

---

## Homeostat

Stop telling your agents the same thing twice. Homeostat turns each repeated correction into a check that runs by itself, and keeps your project's agent setup working as the project grows.

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill homeostat
```

**A report looks like this** <sub>(illustrative)</sub>

> **Commit message hook: problem.** `.husky/commit-msg` calls `commitlint`, but `commitlint` is not installed, so every message passes. **Next:** install it, then run `/homeostat setup` to prove the hook.

**Use it to**

- **Set up** `AGENTS.md`, checks and hooks for agent work, each proved to catch a bad example.
- **Diagnose** whether your hooks and checks still run, without changing a file.
- **Turn lessons into prevention**, and prune rules that stopped paying.

[See the loop and how to start →](./skills/homeostat/README.md)

---

## Architecture Diagram

Describe how your system works in plain text and get an editable architecture diagram you can bring to a design review.

```sh
npx --yes skills@1.7.4 add ClydeShen/skills --skill architecture-diagram
```

**A diagram looks like this** <sub>(the skill's unedited output for a text description)</sub>

<a href="./skills/architecture-diagram/README.md"><img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/cross-cloud-private-api/diagram.png" alt="A cross-cloud diagram drawn by the skill: Azure workloads reaching a private API Gateway in AWS through a VPN, a Transit Gateway and DNS forwarding" width="900"></a>

**Use it to**

- **Bring a diagram to a design review** that shows who talks to whom and where the boundaries are.
- **Paste a picture into a wiki or document** without redrawing it by hand.
- **Keep editing** the same diagram in draw.io as the system changes.

[See more examples, what it checks and how to start →](./skills/architecture-diagram/README.md)

---

## About the releases

A skill is published only as an exact package that the owner has approved, and a published version is never edited in place. To build and check your own skills the same way, borrow the [lifecycle playbook and checklist](./knowledge/skill-lifecycle/README.md).

## Feedback

Try a skill and send what happened: your input, the first result and what you expected instead. Each skill's page has a feedback link.

<sub>Working on this repository? Start with [AGENTS.md](./AGENTS.md).</sub>
