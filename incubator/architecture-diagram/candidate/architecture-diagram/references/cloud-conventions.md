# Cloud Conventions

Read **All clouds** and **Boundaries**, plus only the cloud sections present. Wrong hierarchy nesting is a technical error; fold levels that change no decision.

## All clouds

- Use official service names and exact icons ([notation.md](./notation.md#elements-and-icons)).
- Global services sit outside regions; regional in regions (outside zones); zonal in zones. Infer unknown regions from constraints ([composition.md](./composition.md)) and note inference.
- Keep PaaS outside subnets unless injected (show private access via boundary endpoint icon). Keep subnets whenever the source distinguishes public and private membership. Omit unspecified subnet details.

## Boundaries

Model stated deployment scopes as nested `boundaries[]` with a `parent` chain. Preserve exposure, residency and containment. Never flatten a boundary name into a member caption.

- **Fold levels**: draw a level only if it separates trust/failure/exposure domains or holds ≥2 drawn members. Fold single regions into parent titles; omit non-decisive subnets.
- **Service-as-boundary**: put service icon top-left beside title; never duplicate it inside.
- **Cloud corner markers**: provide the boundary identity in `icon` and set its `vendor`. Use `node scripts/find-icon.mjs --boundary --batch "..."` to check ambiguous identities. Drawn AWS, Azure, or Google Cloud boundaries carry their marker and top-left title (never add a cloud outline solely for a logo, or reuse the cloud mark on deeper scopes like Subscriptions/VNets). Use text-only `--boundary` for generic boundaries.

| Cloud boundary  | Exact lookup with `--boundary`                   | Source                                            |
| --------------- | ------------------------------------------------ | ------------------------------------------------- |
| AWS Cloud       | `--vendor AWS --id aws4-61258b1e47d472ca`        | Native AWS Cloud boundary                         |
| Microsoft Azure | `--vendor Azure --title "Microsoft Azure"`       | Pinned provider artwork (not Azure service)       |
| Google Cloud    | `--vendor "Google Cloud" --title "Google Cloud"` | Pinned provider artwork (not Marketplace/Distrib) |

- **Titles & styles**: titles top-left inside outline. Draw zones only for zonal redundancy. Never draw NSGs/SGs as boundaries outside a security view (use `notesTable` or `agent-report.md`). Nest ≤3 outlines per view (light fills don't count).

## AWS

**AWS Cloud → Region → VPC → Availability Zone → Subnet** (VPC spans AZs; subnet in one AZ). Use `aws4Groups` styles (public/private only if stated). ASGs span AZs; LBs sit in VPC above/between AZs. Route 53, CloudFront, IAM are global; S3, DynamoDB are regional (outside VPC unless gateway endpoint matters). IGW on VPC boundary; NAT Gateways in public subnets.

## Azure

**Subscription → Resource Group → Region → Virtual Network → Subnet** (VNets/subnets span AZs; AZs never contain subnets). **No Azure region icon**: `Microsoft Azure` marks cloud level only (one region: title `Microsoft Azure, region westeurope`; add inner text-only region outline only for ≥2 regions or global services). Show zones as a lane or `Zone 1` labels. Omit Resource Groups unless relevant. App Service, Cosmos DB, Storage, Key Vault are PaaS outside subnets; App Gateway/Azure Firewall use dedicated subnets; Front Door/Traffic Manager are global.

## Google Cloud

**Organization → Project → VPC Network → Region → Subnet → Zone** (VPC is global; subnets span zones per region). Prefer core icons, else category icon (e.g., `Networking`), never legacy. External ALB is global; regional MIGs span zones; Cloud Storage, BigQuery, Spanner sit outside subnets at true scope.

## Engineering review

Verify before composing and on the PNG: (1) entry visible from origin, (2) failure domains (zone/region outage impact), (3) single points of failure, (4) why each connector crosses a boundary. Record risks in `agent-report.md`; never alter the canvas to flag/fix them.
