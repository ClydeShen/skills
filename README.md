<div align="center">

# Skills for AI Agents

**Good results shouldn't disappear with the chat.**

A skill is a folder of instructions and scripts that your agent loads when a task calls for it. Install one, describe the job in plain words, and keep the result.

[![skills.sh installs](https://skills.sh/b/ClydeShen/skills)](https://skills.sh/ClydeShen/skills)
[![Format: Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-0ea5e9)](https://agentskills.io)

</div>

## Pick a skill

| When you want to                                                    | Use                                           | You keep                                          |
| ------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------- |
| Make your agent build what you meant, and know what a change breaks | [Intent Modeling](#intent-modeling)           | Your decisions in one `INTENT.json` you confirm   |
| Stop repeating the same corrections, and know your checks still run | [Homeostat](#homeostat)                       | Instructions, checks, hooks and lessons that last |
| Show how your system works to people who have to picture it         | [Architecture Diagram](#architecture-diagram) | An editable draw.io diagram with real cloud icons |

Each skill works on its own. Install any of them in your project; the installer asks which agent to install into.

---

## Intent Modeling

Your agent builds what you asked for. Intent Modeling makes it build what you meant: it remembers your decisions, checks work against them and tells you what a change will break.

```sh
npx --yes skills@1.10.1 add ClydeShen/skills --skill intent-modeling
```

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

<div align="center">

<a href="./skills/architecture-diagram/README.md"><img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/cross-cloud-private-api/diagram.png" alt="A cross-cloud diagram drawn by the skill: Azure workloads reaching a private API Gateway in AWS through a VPN, a Transit Gateway and DNS forwarding" width="900"></a>

<sub>Private access from Azure to AWS</sub>

</div>

<table>
  <tr>
    <td width="50%" align="center">
      <a href="./skills/architecture-diagram/README.md"><img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/aws-order-platform/diagram.png" alt="An order and analytics platform on AWS, with an official icon for each service" height="400"></a>
      <br><sub>An order and analytics platform on AWS</sub>
    </td>
    <td width="50%" align="center">
      <a href="./skills/architecture-diagram/README.md"><img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/azure-knowledge-platform/diagram.png" alt="An Azure knowledge and data platform: a chat application, search, a model, a telemetry pipeline into a data lake, monitoring and a deployment pipeline" height="400"></a>
      <br><sub>A knowledge and data platform on Azure</sub>
    </td>
  </tr>
</table>

<div align="center">

<sub>Every picture is the skill's unedited output for a text description.</sub>

</div>

**Use it to**

- **Bring a diagram to a design review** that shows who talks to whom and where the boundaries are.
- **Paste a picture into a wiki or document** without redrawing it by hand.
- **Keep editing** the same diagram in draw.io as the system changes.

[See the examples, what it checks and how to start →](./skills/architecture-diagram/README.md)

---

## About the releases

A skill is published only as an exact package that the owner has approved, and a published version is never edited in place. To build and check your own skills the same way, borrow the [lifecycle playbook and checklist](./knowledge/skill-lifecycle/README.md).

## Feedback

Try a skill and send what happened: your input, the first result and what you expected instead. Each skill's page has a feedback link.

<sub>Working on this repository? Start with [AGENTS.md](./AGENTS.md).</sub>
