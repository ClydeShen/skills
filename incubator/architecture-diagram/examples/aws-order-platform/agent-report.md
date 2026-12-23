# Agent report: Order and analytics platform on AWS

Deliverables: `spec.json`, `diagram.drawio`, `diagram.png` (one page, no split).

## Facts (from scenario.md)

- Shoppers load the web app from S3 through AWS WAF and CloudFront. Route 53 resolves the site name (dashed). Shoppers sign in with Cognito.
- The web app calls API Gateway in `eu-west-1`. API Gateway checks the Cognito token and invokes the orders function.
- Step 1: orders writes to DynamoDB and puts a message on SQS. Step 2: SQS delivers the message to fulfilment, which reads stock from Aurora and publishes `OrderShipped` to EventBridge. Step 3: EventBridge starts Step Functions, which notifies through SNS. SNS delivers to the shopper and to operators.
- The Lambda functions cache product lookups in ElastiCache for Redis. One edge goes from the "Lambda functions" scope. Catalog queries OpenSearch. Recommendations calls Bedrock.
- The web app sends clickstream events to Kinesis Data Streams. The enrichment function reads them and writes them to the S3 data lake. Glue catalogs the lake and Athena queries it.
- Secrets Manager supplies secrets to the Lambda functions and uses KMS. CloudWatch receives their logs and metrics, and X-Ray receives their traces. CodePipeline and CodeBuild deploy them. Each support relationship is a single dashed edge on the "Lambda functions" scope.

## Inferences

- **Region membership:** the source places only API Gateway in `eu-west-1`. I placed all other regional services in the same region (S3 buckets, Cognito, Lambda, data stores, messaging, analytics, security, operations and CI/CD). Route 53, CloudFront and WAF (for CloudFront) are global, so they sit in AWS Cloud outside the region.
- **Web app:** drawn as a client outside AWS, separate from the S3 bucket that stores it. I didn't add a shopper-to-web-app edge because the source doesn't state one.
- **CI/CD:** drawn as CodePipeline → CodeBuild (build) and CodePipeline → Lambda functions (deploy). The source says only that both "build and deploy". Who performs the deploy action is my inference.
- **Function names:** "Clickstream enrichment" is my caption for the unnamed function that enriches clickstream events.

## Unspecified (not drawn)

- What invokes the catalog and recommendations functions. API Gateway probably does, but the source doesn't say so. They have no caller edge.
- Networking: VPC, subnets and how Lambda reaches Aurora and ElastiCache, which are normally VPC-bound. No VPC is drawn.
- Whether Athena uses the Glue Data Catalog, who runs Athena queries, and what protocols and authentication are used inside AWS.
- How the Route 53 records point to CloudFront and API Gateway, and whether API Gateway sits behind CloudFront.
- The accounts and the pipeline's source repository.

## Recommendations

- Add a VPC with private subnets for Lambda, Aurora and ElastiCache, and VPC endpoints or NAT for access to DynamoDB, SQS, EventBridge, Secrets Manager and Bedrock.
- State the triggers for catalog and recommendations, most likely API Gateway routes.
- Consider multi-AZ Aurora and ElastiCache, a dead-letter queue on SQS, and failure handling in Step Functions. With a single region, an outage in `eu-west-1` takes down the whole backend.

## Checks and render status

- `compile --validate --semantic`: OK with no warnings. `deliver`: exit 0, PNG rendered. `compile --verify`: OK with 0 violations. `check-text`: clean. `check-steps`: 0 items.
- `check-layout` has one Check item: the page is taller than wide (1384 × 1600), so it appears small when embedded. I accepted this because there are 33 nodes and none can be dropped. If a document needs it smaller, split it into a main-flow page and an ops page (secrets, telemetry and CI/CD).
- The compiler kept "Fulfilment" as a plain box, while the other functions show the Lambda icon from their scope. This is the compiler's layout fallback, and the meaning is the same.
- I inspected the PNG and compared each branch with the source. Every relationship, hop and step number listed above is present.
