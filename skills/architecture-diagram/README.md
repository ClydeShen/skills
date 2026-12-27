<div align="center">

# Architecture Diagram

**Describe your system. Get a diagram you can defend in a design review.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Output: draw.io, PNG and SVG](https://img.shields.io/badge/output-draw.io%20%C2%B7%20PNG%20%C2%B7%20SVG-F08705?logo=diagramsdotnet&logoColor=white)](#what-you-get)
[![Icons: AWS, Azure, Google Cloud, Kubernetes](https://img.shields.io/badge/icons-AWS%20%C2%B7%20Azure%20%C2%B7%20Google%20Cloud%20%C2%B7%20Kubernetes-232F3E)](#what-you-get)

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/cross-cloud-private-api/diagram.png" alt="A cross-cloud architecture diagram: Azure spoke, hub and DNS VNets connected by a site-to-site VPN and a Transit Gateway to AWS ingress, inspection and egress VPCs and workload accounts" width="900">

<sub>Drawn by this skill from a text description. Unedited output.</sub>

[Install](#install) · [First diagram](#your-first-diagram) · [More examples](#more-examples) · [Read the result](#how-to-read-the-result) · [FAQ](#faq)

</div>

## It found a mistake in the description

The picture above came from six paragraphs of text. One sentence of them said:

> (5) The Route 53 Resolver outbound endpoint in the egress VPC forwards the request to the API Gateway VPC endpoint, and API Gateway invokes the Lambda function.

It reads well, and it is wrong. The skill did not draw it. It wrote this in the report that comes with the diagram:

> 1. **Step 5 assigns the wrong job to the Route 53 Resolver outbound endpoint.** The source says it "forwards the request to the API Gateway VPC endpoint". Resolver endpoints carry only DNS queries. They never forward HTTPS. An outbound endpoint only sends queries from AWS to resolvers outside the VPC, and nothing in this flow needs that.
>    - **What I drew:** the API traffic goes Transit Gateway → execute-api VPC endpoint → Private REST API → Lambda. The outbound endpoint is shown in the egress VPC with no connections.
>    - **Recommendation:** remove the outbound endpoint from this design, or state the separate AWS-to-Azure resolution it is meant for.

Better to hear that from your agent than in the review. [See the full description, report and editable file](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/cross-cloud-private-api).

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into:

```sh
npx --yes skills@1.12.2 add ClydeShen/skills --skill architecture-diagram
```

Then start a new agent session. You need Node.js 24 and an agent that can write files and run commands in your project. For the picture you also need draw.io Desktop, or Git and Chrome or Chromium with network access the first time. Without them you still get the editable file and a link to view it in the browser.

## Your first diagram

Paste this, or replace the second paragraph with your own system:

```text
Use the architecture-diagram skill to create diagram.drawio from this scenario:

A browser calls an API in AWS. The API publishes jobs to a queue.
A worker consumes jobs and stores results in a database in the same VPC.
Show the request path and background processing separately. Do not invent subnets.
```

Write the way you would explain it to a new colleague: who calls what, what runs where, and what happens in which order. Compare the first diagram with your text, then ask for corrections or change the file yourself.

## What you get

- **A diagram you can keep editing.** A `.drawio` file, plus a PNG and an SVG of each page for your wiki or slides.
- **The real icons.** More than 1,700 from the draw.io libraries for AWS, Azure, Google Cloud and Kubernetes, and 75 more for platforms such as Cloudflare, GitHub, OpenAI and Pinecone. A service without an exact icon gets a plain box with its name, never a lookalike.
- **Only what you said.** Assumptions, gaps and doubtful statements go into `agent-report.md`, not silently into the picture.
- **A layout that has been checked.** Scripts place and route everything, then look for overlapping text, crossing lines and missing steps. The agent inspects each picture before it hands it over.

The checks catch what could mislead a reader. They do not prove that your architecture is right.

## More examples

Both are unedited output. Each folder holds the description, the editable file and the report.

### Knowledge and data platform on Azure

Chat, search, microservices, document uploads and a telemetry pipeline on one page. The three backends share one boundary, so a single line says that all of them use the same secrets, telemetry and deployment.

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/azure-knowledge-platform/diagram.png" alt="An Azure architecture diagram: employees reach a chat front end, functions and AKS microservices through Front Door and API Management, with search, data, telemetry, monitoring and deployment services around them" width="900">

[Description, editable file and report](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/azure-knowledge-platform)

### Order and analytics platform on AWS

<details>
<summary><strong>Show the picture:</strong> web, orders, analytics, security and deployment on one dense page</summary>

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/aws-order-platform/diagram.png" alt="An AWS architecture diagram of an order and analytics platform: API Gateway and Lambda functions in a Region boundary, with messaging, data, analytics, security, monitoring and deployment services around them" width="900">

</details>

[Description, editable file and report](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/aws-order-platform)

## How to read the result

| You see                         | It means                                                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A solid line                    | The main flow: requests and data.                                                                                                        |
| A dashed line                   | Support: DNS, secrets, telemetry, deployment or replication.                                                                             |
| An arrow                        | It starts at the caller and points to what it calls, even for a read. Messages, secrets, configuration and images point to their reader. |
| A boundary                      | A cloud, account, region, network or group that the elements belong to.                                                                  |
| `×3` or "same stack" in a title | A structure that repeats, drawn once.                                                                                                    |
| Numbers on lines                | The steps your description numbers.                                                                                                      |

## FAQ

<details>
<summary><strong>What is it not for?</strong></summary>

General flowcharts, infrastructure inventories, tracing an image, or reading an architecture out of code. It draws from a text description.

</details>

<details>
<summary><strong>Does it send my description anywhere?</strong></summary>

The scripts do not. The first picture may download the pinned draw.io viewer from GitHub. Your agent still sends your text to the model you chose, so leave out secrets and anything you may not share.

</details>

<details>
<summary><strong>What does it run on my machine?</strong></summary>

Node.js scripts, and draw.io Desktop if you have it. Otherwise Git downloads the viewer once, and Chrome or Chromium draws the picture without a window, with its sandbox on and access to a local page only.

</details>

<details>
<summary><strong>May I publish the icons in my diagrams?</strong></summary>

Check the terms of the provider first. Icons are third-party artwork with their own terms and are not covered by this skill's MIT license. Clearance for some bundled artwork is not complete, and a few marks need a visible credit: see the [third-party notices](./THIRD-PARTY-NOTICES.md).

</details>

## License and feedback

Instructions and scripts: [MIT](./LICENSE). Artwork: [its own terms](./THIRD-PARTY-NOTICES.md).

Did it draw something wrongly? [Send the description and the first diagram](https://github.com/ClydeShen/skills/issues/7), with your agent and model. More skills for agents are in [this collection](https://github.com/ClydeShen/skills).
