# Architecture Diagram examples

Unedited output of the skill, used by the [package README](../candidate/architecture-diagram/README.md) to show what it produces. Each folder holds what a user receives for one scenario:

| File              | What it is                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- |
| `scenario.md`     | The input given to the skill and nothing else.                                     |
| `spec.json`       | The structured specification compiled into the diagram.                            |
| `diagram.drawio`  | The editable diagram.                                                              |
| `diagram.png`     | The rendered page.                                                                 |
| `diagram.svg`     | A vector copy of the page.                                                         |
| `agent-report.md` | The companion account: scope, assumptions, doubts about the source and the checks. |

| Example                                                 | Shows                                                                                        |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [aws-order-platform](./aws-order-platform/)             | A dense AWS platform: web, orders, analytics, security and deployment on one page            |
| [azure-knowledge-platform](./azure-knowledge-platform/) | A dense Azure platform: chat, search, data lake, machine learning, monitoring and a pipeline |
| [cross-cloud-private-api](./cross-cloud-private-api/)   | Azure to AWS, DNS and API paths drawn apart, repeated environments drawn once with a count   |

Each was generated in a clean agent session that had only the package and the scenario, in the same way as the scenarios of the [baseline](../evals/baseline/README.md). They are illustrations of typical output, not measurements: the [evaluation record](../evaluation.md) and baseline hold the scores. The current copies come from the 2026-12-23/24 generalized release-candidate runs (`example-aws-order-platform` repeat 1: 33 nodes, 3 boundaries, 31 edges; `example-azure-knowledge-platform` repeat 1: 25 nodes, 7 boundaries, 26 edges; `cross-cloud-private-api` run 5: 15 nodes, 10 boundaries, 18 edges). Each compiled and verified with zero errors and was visually reviewed by the owner. Replace an example only with another unedited output, from the revision that the package README describes.
