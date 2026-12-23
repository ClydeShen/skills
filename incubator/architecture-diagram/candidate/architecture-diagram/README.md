<div align="center">

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/poster.svg" alt="Architecture Diagram poster: services in a boundary joined by directed connectors" width="900">

# Architecture Diagram

**Describe your system in plain text. Get an editable architecture diagram with real cloud icons.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](./LICENSE)
[![Node.js 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![draw.io 32.6.1](https://img.shields.io/badge/draw.io-32.6.1-F08705?logo=diagramsdotnet&logoColor=white)](https://www.drawio.com/)
[![Agents: any skills.sh agent](https://img.shields.io/badge/agents-any%20skills.sh%20agent-D97757)](#install)
[![Output: .drawio, PNG and SVG](https://img.shields.io/badge/output-.drawio%20%C2%B7%20PNG%20%C2%B7%20SVG-3b82f6)](#see-it-work)
[![Icons: AWS, Azure, Google Cloud, Kubernetes](https://img.shields.io/badge/icons-AWS%20%C2%B7%20Azure%20%C2%B7%20Google%20Cloud%20%C2%B7%20Kubernetes-232F3E)](#why-use-it)
[![skills.sh](https://img.shields.io/badge/skills.sh-architecture--diagram-000000)](https://www.skills.sh/clydeshen/skills/architecture-diagram)

![AWS](https://img.shields.io/badge/-AWS-FF9900?style=flat-square)
![Azure](https://img.shields.io/badge/-Azure-0078D4?style=flat-square)
![Google Cloud](https://img.shields.io/badge/-Google%20Cloud-4285F4?style=flat-square)
![Kubernetes](https://img.shields.io/badge/-Kubernetes-326CE5?style=flat-square)
![Cross-cloud](https://img.shields.io/badge/-cross--cloud-6f42c1?style=flat-square)
![draw.io](https://img.shields.io/badge/-draw.io-F08705?style=flat-square)
![Architecture diagrams](https://img.shields.io/badge/-architecture%20diagrams-1f2937?style=flat-square)
![Agent skill](https://img.shields.io/badge/-agent%20skill-0ea5e9?style=flat-square)

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/aws-order-platform/diagram.png" alt="An architecture diagram of an order and analytics platform on AWS, drawn by the skill: CloudFront, API Gateway and Lambda functions inside a Region boundary, with DynamoDB, SQS, EventBridge, Step Functions, SNS, OpenSearch, Bedrock, Kinesis, Glue, Athena, Secrets Manager, KMS, CloudWatch, X-Ray, CodePipeline and CodeBuild, each with its official icon" width="900">

<sub>Drawn by this skill from the description under [See it work](#see-it-work). Unedited output.</sub>

[Install](#install) · [See it work](#see-it-work) · [Examples](#examples) · [What it checks](#what-it-checks) · [FAQ](#faq)

</div>

---

## Install

Run this in your project. The [skills CLI](https://www.npmjs.com/package/skills) asks which agent to install into and handles the rest:

```sh
npx --yes skills@1.7.4 add ClydeShen/skills --skill architecture-diagram
```

Start a fresh agent session afterwards and confirm that `architecture-diagram` appears in its skill list. The skill needs an agent that reads `SKILL.md`, writes files into your project and runs Node.js 24 scripts. PNG export uses draw.io Desktop, or Git and Chromium or Chrome with network access on first use. Without those you still get the editable file and a browser link for viewing and export.

## Why use it

You know how the system works. Everyone else has to picture it. This skill turns a description of requests, services and boundaries into a diagram you can bring to a design review, paste into a wiki or keep editing.

| Benefit                          | In practice                                                                                                                                                                                                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Layout that carries meaning**  | Boundaries show real membership. An arrowhead points where a request or data moves. Solid lines carry the main flow; dashed lines carry deployment, telemetry, secrets and DNS. One page by default, and a repeated structure is drawn once with its count. |
| **Real icons, never lookalikes** | More than 1,700 official AWS, Azure, Google Cloud and Kubernetes icons from the draw.io libraries, plus 75 bundled marks for platforms and AI services such as Cloudflare, GitHub, OpenAI, Pinecone and Langfuse. No exact icon? A plain labelled box.      |
| **Editable in draw.io**          | A `.drawio` file to open and change, plus a PNG and an SVG of every page for documents and wikis.                                                                                                                                                           |
| **It questions your source**     | A technical contradiction in your text is raised with a recommendation, and the skill draws only what your source supports. Assumptions and open questions go into a short report.                                                                          |
| **It checks its own work**       | Scripts report overlapping text, crossings, shared segments, detours and missing keys. The agent must read every rendered PNG before it hands the result over.                                                                                              |

## See it work

**You write** a description of how the system behaves. This is the whole input behind the picture above:

<details open>
<summary><strong>Order and analytics platform on AWS</strong> (input, verbatim)</summary>

> Shoppers load a web app that is stored in Amazon S3 and served through Amazon CloudFront. AWS WAF protects CloudFront, Amazon Route 53 resolves the site name, and shoppers sign in with Amazon Cognito.
>
> The web app calls Amazon API Gateway in region `eu-west-1`. API Gateway checks the Cognito token and invokes AWS Lambda functions:
>
> 1. The orders function writes the order to Amazon DynamoDB and puts a message on an Amazon SQS queue.
> 2. The fulfilment function reads the queue, reads stock levels from Amazon Aurora and publishes an `OrderShipped` event to Amazon EventBridge.
> 3. EventBridge starts an AWS Step Functions workflow that sends a notification through Amazon SNS to the shopper and to operators.
>
> The Lambda functions cache product lookups in Amazon ElastiCache for Redis. Amazon OpenSearch Service holds the product search index, which the catalog function queries. A recommendations function calls Amazon Bedrock.
>
> The web app sends clickstream events to Amazon Kinesis Data Streams. A Lambda function enriches them and writes them to an S3 data lake. AWS Glue catalogs the lake and Amazon Athena queries it.
>
> The Lambda functions read their secrets from AWS Secrets Manager, which uses AWS KMS keys. Amazon CloudWatch collects their logs and metrics, and AWS X-Ray traces their requests.
>
> AWS CodePipeline and AWS CodeBuild build and deploy the Lambda functions.

</details>

**You get** five files:

| File              | What it is                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `diagram.drawio`  | The editable diagram, one page per view. Open it in draw.io and change anything.             |
| `diagram.png`     | A PNG of each page, rendered with draw.io's own viewer, so it matches the file.              |
| `diagram.svg`     | A vector copy of each page.                                                                  |
| `agent-report.md` | The report: scope, assumptions, doubts about the source, design risks and the checks it ran. |
| `spec.json`       | The structured specification compiled into the diagram.                                      |

Two lines from the report of this run, verbatim:

> - **Web app:** drawn as a client outside AWS, separate from the S3 bucket that stores it. I didn't add a shopper-to-web-app edge because the source doesn't state one.
> - **CI/CD:** drawn as CodePipeline → CodeBuild (build) and CodePipeline → Lambda functions (deploy). The source says only that both "build and deploy". Who performs the deploy action is my inference.

[Open the example folder](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/aws-order-platform) for the input, `spec.json`, the editable file and the full report.

## Examples

Every example is the skill's unedited output for the description shown. Each folder holds the input description, `spec.json`, `diagram.drawio`, PNG, SVG and the report.

### Knowledge and data platform on Azure

A chat app with search, a model, caches and databases; microservices on AKS; document uploads; a telemetry pipeline into a data lake and machine learning; secrets, monitoring and a deployment pipeline.

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/azure-knowledge-platform/diagram.png" alt="An Azure architecture diagram: Employees, Front Door and API Management in front of a chat front end, AKS microservices and Azure Functions, with AI Search, Azure OpenAI, Cosmos DB, Redis, SQL, Service Bus and Blob Storage, a telemetry lane from Event Hubs through Stream Analytics and Data Lake Storage to Machine Learning, and Key Vault, Application Insights, Azure Monitor, Log Analytics, Container Registry and Azure DevOps" width="900">

- The Microsoft Azure boundary carries the Azure mark and the region sits in a boundary of its own.
- The three backends form one group, so one connector says that all three use secrets, telemetry, logs and deployment.
- Steps the source numbers (chat, microservices, uploads) are numbered on their connectors.
- Where an icon choice needs a judgement call, the skill explains it. From its report:

> - **Data Lake icon.** ADLS Gen2 is a storage account with a hierarchical namespace, so it uses the Storage Accounts icon. The Gen1 icon is for a retired product and was not used.

[Input, spec, editable file and report](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/azure-knowledge-platform)

### Private access from Azure to AWS

Function Apps in three Azure environments reach private API Gateways in AWS through a VPN, a Transit Gateway, DNS forwarding and a firewall inspection VPC.

<img src="https://raw.githubusercontent.com/ClydeShen/skills/main/incubator/architecture-diagram/examples/cross-cloud-private-api/diagram.png" alt="A cross-cloud architecture diagram: Azure spoke, hub and DNS VNets connected by a site-to-site VPN and a Transit Gateway to AWS ingress, inspection and egress VPCs and workload accounts" width="900">

- The DNS path (dashed) and the API path (solid) are drawn separately through the firewall and VPN hops.
- The three Azure environments and the three AWS workload accounts are drawn once, with a count.
- The skill did not draw a statement that it judged technically doubtful. From its report:

> 1. **Step 5 assigns the wrong job to the Route 53 Resolver outbound endpoint.** The source says it "forwards the request to the API Gateway VPC endpoint". Resolver endpoints carry only DNS queries. They never forward HTTPS. An outbound endpoint only sends queries from AWS to resolvers outside the VPC, and nothing in this flow needs that.
>    - **What I drew:** the API traffic goes Transit Gateway → execute-api VPC endpoint → Private REST API → Lambda. The outbound endpoint is shown in the egress VPC with no connections.
>    - **Recommendation:** remove the outbound endpoint from this design, or state the separate AWS-to-Azure resolution it is meant for.

[Input, spec, editable file and report](https://github.com/ClydeShen/skills/tree/main/incubator/architecture-diagram/examples/cross-cloud-private-api)

## What it checks

The package ships its own scripts, so the agent can verify a diagram without a model or a network call:

- **Layout:** text that overlaps, connectors that cross or share a segment, detours around text, boundaries that a line leaves and re-enters, and pages wider than a reader can use.
- **Notation:** one kind of arrowhead, two kinds of line, a key whenever there is more than one kind, and no symbols that imitate connectors.
- **Steps:** every step your source numbers appears on a connector, in the order the drawn architecture runs.
- **Icons:** each icon is the exact upstream artwork, verified by hash, at one standard size.
- **Colour:** a contrast calculator for palette choices. Meaning never depends on colour alone.

Checks catch what can mislead a reader; they do not prove the architecture is right. The agent still has to read the picture, and so should you.

## Try it

```text
Use the architecture-diagram skill to create diagram.drawio from this scenario:

A browser calls an API in AWS. The API publishes jobs to a queue.
A worker consumes jobs and stores results in a database in the same VPC.
Show the request path and background processing separately. Do not invent subnets.
```

Read the first diagram against your source: what is connected, which way each path goes and what sits inside each boundary. Then ask for corrections or edit the file yourself.

## How to read the result

| You see                             | It means                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| A solid line                        | The main flow: a request or data moving between components.                                  |
| A dashed line with a one-word label | A supporting flow: deployment, management, telemetry, secrets, DNS or replication.           |
| An arrowhead                        | Where the request or data moves. A read from a queue or a secret store points to its reader. |
| A boundary with a provider mark     | A cloud, account, region or network the elements really belong to.                           |
| `×3` or "same stack" in a title     | A structure that repeats identically, drawn once.                                            |
| Numbers on connectors               | The order of execution, where your source states an order or the order matters.              |
| A plain labelled box                | A service with no exact icon available. The skill never borrows a similar one.               |

## FAQ

<details>
<summary><strong>What if my architecture is not on AWS, Azure or Google Cloud?</strong></summary>

Kubernetes, many platforms and AI services have icons too (for example Cloudflare, GitHub, Argo CD, Kafka, OpenAI, Anthropic and Pinecone). Anything without an exact icon becomes a plain labelled box with its true name.

</details>

<details>
<summary><strong>Does it send my description anywhere?</strong></summary>

The package scripts do not send your scenario anywhere. The first render downloads the pinned draw.io viewer from GitHub, and the agent you run is whatever you chose. Use sanitized scenarios, as you would with any agent.

</details>

<details>
<summary><strong>What is it not for?</strong></summary>

It does not generate infrastructure code, reverse-engineer a codebase, trace an image or draw general flowcharts. It draws architecture from a text description.

</details>

<details>
<summary><strong>Is it safe to run?</strong></summary>

The scripts start local programs: Git to fetch the pinned draw.io viewer once, and Chromium to render. Rendering runs headless with its sandbox disabled, serves only a local page and resolves no name other than `127.0.0.1`. Read the scripts before you install, as you would for any skill.

</details>

## License

Original instructions and scripts use the [MIT license](./LICENSE). Third-party artwork retains its own terms in the [asset catalog](./assets/vendor-icons.json); this is not blanket MIT licensing of icons. Redistribution clearance and output attribution for some bundled artwork are not complete; the [third-party notices](./THIRD-PARTY-NOTICES.md) list what is cleared and what remains open.

Something drawn wrongly, or a scenario it struggles with? Share the input, the first diagram, the agent and model, the installed revision and what you expected in [the feedback issue](https://github.com/ClydeShen/skills/issues/7).
