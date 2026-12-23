# Agent report: Knowledge and data platform on Azure

Deliverables: `spec.json`, `diagram.drawio`, `diagram.png` (one page, no split).

## Facts (stated in scenario.md)

- Employees sign in with Microsoft Entra ID.
- Employee traffic reaches API Management through Azure Front Door, which has a WAF policy. API Management is in `westeurope`.
- API Management routes to (1) the chat front end on App Service, (2) the microservices on AKS and (3) the upload function on Azure Functions. Numbers 1–3 are on the three `route` edges.
- The chat service retrieves passages from AI Search, calls Azure OpenAI for the answer, keeps sessions in Redis and stores the conversation in Cosmos DB.
- The microservices read customer records from Azure SQL Database. They send and receive messages through Service Bus (drawn as two one-way edges).
- AKS gets its images from Container Registry. Azure DevOps pushes images there and deploys the services.
- Uploaded documents go to Blob Storage. A function splits them and indexes them in AI Search.
- Device telemetry goes to Event Hubs, then Stream Analytics, then Data Lake Storage. Azure Machine Learning trains on the data lake.
- The App Service, AKS and Functions read secrets from Key Vault and send telemetry to Application Insights. Logs and metrics go to Azure Monitor and Log Analytics.

## Inferences

- **Region placement.** The scenario places only API Management in `westeurope`. I put all the regional PaaS services and workloads in the same region. Front Door and Entra ID are global, so they sit in the Azure cloud boundary outside the region. I put Azure DevOps outside the region because it is a SaaS service.
- **Two functions.** I split the upload handler and the splitting/indexing function into two components in one Functions boundary. The scenario doesn't say whether they're the same function app.
- **Indexing function and Blob Storage.** The arrow runs from the function to Blob Storage ("split documents") because the function is the caller. The trigger (a Blob trigger or Event Grid) is not stated.
- **Shared support edges.** Secrets, telemetry, logs and deployment apply to all three runtimes. Each one is drawn as a single dashed edge to the shared `Backends` boundary.
- **Azure Monitor grouping.** Application Insights and Log Analytics are features of Azure Monitor. They're shown in a light logical scope called `Azure Monitor`, so there's no separate Azure Monitor icon.
- **Data Lake icon.** ADLS Gen2 is a storage account with a hierarchical namespace, so it uses the Storage Accounts icon. The Gen1 icon is for a retired product and was not used.
- **WAF.** The WAF policy is attached to Front Door, not a separate network hop. It's named in the Front Door caption instead of drawn as its own component.

## Unspecified (not drawn)

- Whether API Management checks Entra ID tokens, and how the sign-in token reaches the backends.
- Networking: VNets, subnets, private endpoints and how API Management is exposed (internal or external). No network scopes were invented.
- Who publishes to Event Hubs beyond "devices", and the protocols.
- Where AKS, App Service and Functions send logs to Log Analytics: diagnostic settings, Container Insights, or a workspace-based Application Insights resource.
- Whether Stream Analytics and Machine Learning use Key Vault or send telemetry. The scenario names only the three backends.
- The DevOps deployment target for each runtime and the pipeline identity it uses.

## Recommendations (not drawn)

- Restrict API Management so it only accepts traffic from Front Door (the `X-Azure-FDID` header check and a Private Link origin), and validate Entra ID tokens in API Management.
- Use managed identities for Key Vault, Container Registry pulls and data-plane access. Consider private endpoints for the data services.
- Use a workspace-based Application Insights resource so that application telemetry and platform logs both end up in Log Analytics.
- Everything sits in one region, so a regional outage stops the whole platform (single point of failure). If availability matters, consider zone-redundant SKUs and a disaster-recovery plan.

## Checks and render status

- `compile.mjs --validate --semantic`: passed with no warnings. An earlier `BACKWARDS_STORE_READER_ARROW` warning came from the label "read" on the indexing function's edge to Blob Storage. The scenario has the function act on the stored documents, so the arrow stays caller → store and the label became "split documents".
- `deliver.mjs`: delivered the XML, the PNG and the viewer report.
- `check-text.mjs`: clean. `check-steps.mjs`: 0 items.
- `check-layout.mjs`: 0 errors and 2 items to check:
  - The page is taller than wide (1388 × 1520), so it will look small in a document. I accepted this because the source has no split criteria that apply.
  - Connector `r1` (step 1, API Management → chat front end) has 4 bends. The route is still easy to follow.
- `compile.mjs --verify`: passed with no violations (25 nodes, 7 boundaries, 26 edges), using the browser render.
- I inspected the PNG visually: every branch matches the seed.
