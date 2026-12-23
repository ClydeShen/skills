# Agent report: cross-cloud private API diagram

Deliverables: `spec.json`, `diagram.drawio` (one page), `diagram.png`.

## Facts drawn from the source

- Azure: Function Apps or Logic Apps in one spoke VNet per environment (drawn once, ×3). A hub VNet holds Azure Firewall and the existing Azure VPN Gateway. A DNS extension VNet holds the Azure DNS Private Resolver inbound and outbound endpoints. The DNS forwarding ruleset is attached to the outbound endpoint.
- An IPsec site-to-site VPN connects the Azure VPN Gateway to an AWS Site-to-Site VPN on an AWS Transit Gateway.
- AWS network services account: an ingress VPC (10.1.0.0/20) with the Route 53 Resolver inbound endpoint, an inspection VPC (10.2.0.0/24) with AWS Network Firewall, and an egress VPC (10.3.0.0/20) with the execute-api interface VPC endpoint and a Route 53 Resolver outbound endpoint. The execute-api private hosted zone is used by the inbound endpoint.
- Workload accounts ×3, one per environment: a private REST API in API Gateway, backed by a Lambda function.
- Steps 1–5 are numbered on the diagram. The firewall rules are shown as a notes table.

## Conflicts with vendor behaviour and how I drew them

1. **Step 5 assigns the wrong job to the Route 53 Resolver outbound endpoint.** The source says it "forwards the request to the API Gateway VPC endpoint". Resolver endpoints carry only DNS queries. They never forward HTTPS. An outbound endpoint only sends queries from AWS to resolvers outside the VPC, and nothing in this flow needs that.
   - **What I drew:** the API traffic goes Transit Gateway → execute-api VPC endpoint → Private REST API → Lambda. The outbound endpoint is shown in the egress VPC with no connections.
   - **Recommendation:** remove the outbound endpoint from this design, or state the separate AWS-to-Azure resolution it is meant for.
2. **"Private hosted zone … attached to the Route 53 Resolver inbound endpoint."** Hosted zones are associated with VPCs, not with resolver endpoints. For the inbound endpoint to use the zone, the zone must be associated with the ingress VPC.
   - **Further risk:** a manually created zone for `execute-api.{region}.amazonaws.com` needs records that alias the VPC endpoint's DNS names. If it does not have them, it overrides the AWS public names for every execute-api API.
   - **Alternative:** turn off private DNS on the endpoint and use a Route 53 profile or shared zone, or call the endpoint-specific DNS names with the `x-apigw-api-id` header.
   - **What I drew:** "resolve" as inbound endpoint → hosted zone.
3. **Step 1: "DNS query goes to the inbound endpoint and is forwarded by the ruleset."**
   - **How Azure actually works:** the spoke VNets' DNS servers point at the inbound endpoint. The resolver applies the ruleset that is linked to the VNet, and the outbound endpoint sends the query out. A ruleset must be linked to the VNets it serves, here at least the DNS extension VNet.
   - **What I drew:** inbound endpoint → outbound endpoint ("match rule"), and ruleset → outbound endpoint ("rules").
4. **Step 4: inspection of the API traffic.** The Transit Gateway needs route tables that send spoke and VPN traffic to the inspection VPC, and appliance mode on that attachment. I drew this as Transit Gateway → Network Firewall → Transit Gateway → VPC endpoint.

## Inferences

- The Transit Gateway and the Site-to-Site VPN are drawn in AWS Cloud, outside the network services account box. The source does not say which account owns them. A network services account is the usual home.
- The private hosted zone is drawn in AWS Cloud, outside the VPCs. Its owning account is not stated.
- The DNS forwarding ruleset is drawn in Azure, outside the VNets, because it is a resource and not a VNet member.
- The source says the DNS query goes through Azure Firewall and the VPN. So the DNS path is drawn from the outbound endpoint through the hub. It needs a route (UDR) from the DNS extension VNet to Azure Firewall.
- The diagram does not show whether the DNS path passes through AWS Network Firewall. The source only says the API traffic does.
- How the execute-api VPC endpoint reaches the APIs in the workload accounts is drawn as a direct hop. Access is controlled by each API's resource policy (`aws:SourceVpce`), not by network routing.

## Unspecified

- Azure regions, the AWS region, and the subscriptions.
- Subnet layout. The Azure Firewall and VPN Gateway subnets are not named.
- How the spokes peer with the hub and with the DNS extension VNet.
- Whether the Function Apps use VNet integration and which plan they run on.
- VPN redundancy: number of tunnels, BGP or static routing.
- Transit Gateway route tables.
- The Network Firewall rule-group contents beyond the two allowances.
- Resource-policy content.

## Risks and recommendations

- **Single points of failure.** One VPN connection and one Azure VPN Gateway are drawn. Use active-active tunnels with BGP.
- **Firewall rules.** The rules allow the spoke subnet to reach the Route 53 inbound endpoint on port 53. But the DNS query to AWS comes from the Azure outbound endpoint subnet, not from the spoke subnet. So the rules should allow outbound endpoint subnet → Route 53 inbound endpoint IPs on TCP and UDP 53.
- **Domain names in firewall rules.** A rule on `*.execute-api…` for port 443 needs FQDN or TLS-SNI filtering on both firewalls. Otherwise, give the VPC endpoint's ENI IPs.
- **Environment isolation.** Per-environment separation depends on the resource policies and the firewall rules, because all environments share one network path.

## Checks and render status

- Validation, check-text, check-layout and check-steps reported 0 errors and 0 items.
- `--verify` returned ok (15 nodes, 10 boundaries, 18 edges, rendered).
- I inspected the PNG. The main path reads left to right. DNS is drawn as dashed lines through the same firewall and VPN hops. Nested outlines stay at the limit of 3: AWS Cloud, account, VPC.
- I made no manual XML edits.
