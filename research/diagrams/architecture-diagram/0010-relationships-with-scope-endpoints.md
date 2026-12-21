# Research: relationships whose endpoints are scopes

Date: 2026-12-22. Subject: what the C4 model, Structurizr, ArchiMate, UML and cloud-provider guidance say about relationships that start or end at a scope (VPC, subnet, cluster, account, deployment node) instead of a component, about nesting when both ends are scopes, and about `via` hops. Context: the architecture-diagram handoff lists scope endpoints as an open item (item 6). `zoneModel` and `expected-zones.mjs` implement a rule that the contract does not state, and `via` hops at scopes have no explicit rule. This note feeds the owner's decision on the contract wording.

Confidence markers:

- **[official]**: the relevant part of the named official page was read on this date.
- **[official · summary only]**: only an abstract or overview was read, or the page does not cover the detail.
- **[secondhand]**: a third-party description, such as a search result summary; not traced to a primary source.
- **[inference]**: the author's judgment, with no direct evidence.
- **[measured]**: read from the repository code on this date.

## Overview

| Question                                                     | Finding                                                                                                                                                                                        | Strength | Confidence                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------- |
| 1. May a relationship end at a scope, and what does it mean? | Structurizr allows deployment node to deployment node. No C4 page defines the meaning. Azure guidance asks only for an initiating-to-dependency arrow and for accuracy about what sits inside. | Weak     | [official], [inference]   |
| 2. How is nesting reasoned about when both ends are scopes?  | No C4, Structurizr or cloud page read states a rule. Structurizr creates implied relationships between parents of related children; the page read says nothing on deployment nodes.            | Weak     | [official · summary only] |
| 3. How do `via` hops behave at scopes?                       | No source read covers it. Our seed already restricts `via` to components; only the outer ends can be scopes.                                                                                   | Weak     | [measured], [inference]   |
| What does the current code do?                               | A scope end terminates at the scope's perimeter on the caller's side. For a scope peer, "inside" is tested against the peer's parent.                                                          | Strong   | [measured]                |
| Do ArchiMate 3.2 and UML 2.5.1 answer this?                  | Not read. The Open Group pages require a sign-in and the OMG page returned 403.                                                                                                                | None     | not verified              |

## 1. May a relationship start or end at a scope?

### Evidence

- C4 deployment page: "Deployment nodes can be nested." Infrastructure nodes (DNS, load balancers, firewalls) are supporting elements. The page does not say whether a line may start or end at a deployment node. [official]
- C4 notation page: "Every line should represent a unidirectional relationship", labelled consistently with direction and intent; container-to-container lines carry the technology or protocol. It says nothing on boundaries, groups or deployment nodes. [official] The review checklist has no item on boundaries or nodes as endpoints. [official]
- Structurizr DSL language reference: the source/destination table permits "Deployment Node" as both source and destination, so deployment node to deployment node is allowed. An infrastructure node may point to a deployment node, infrastructure node, software system instance or container instance. A software system or container instance may point to an infrastructure node only. Deployment nodes can be nested and may contain `->` relationship statements. [official]
- Structurizr deployment cookbook: the example draws no relationship to or from a deployment node. [official]
- Structurizr replicates model relationships between all instances in an environment; deployment groups can restrict this. So the usual way to say "A talks to B" in a deployment view is a relationship between elements, projected onto their instances, not a line at a node. [official]
- Azure Well-Architected diagram guidance: use single-ended arrows "from the initiating component (client) to the dependency (server)". A network diagram shows "where components communicate across network boundaries". "Don't depict a PaaS service inside a subnet if it's actually accessed over a private endpoint." It does not discuss lines that end at a boundary. [official]
- AWS icons page, Azure icons page, draw.io: the pages read give no rule for connecting to groups or containers. A search for Google Cloud and AWS diagram guidance found no official statement on arrows at groups. [official · summary only]

### What it means semantically

No primary source defines it. The candidate readings are: (a) the whole scope as one opaque party, (b) any member of the scope, (c) an implied gateway or boundary service at the perimeter. Structurizr's allowing node-to-node lines implies (a) or (b), but the page read does not say which. [inference]

### Recommendation for the project

State reading (a) for the drawing contract: a scope endpoint means "the scope as a whole", drawn at its perimeter. Do not read it as any-member or as a gateway; a gateway is a component and gets its own relationship. [inference]

### Relation to existing constraints

[Note 0007](./0007-semantic-zones-and-spatial-models.md) holds the zone path rules. Note 0008 section 3 already states that C4 does not define the meaning of a boundary crossing; this note confirms the gap for scope endpoints.

## 2. Both ends are scopes: nesting and the containment test

### Current behaviour [measured]

Source: `zoneModel` in `scripts/zones.mjs` (`endpoint`, `directPath`) and `expectedZones` in `scripts/expected-zones.mjs` (`side`, `hopPath`). The two share no code and implement the same rule.

1. A component end touches its home scope (`boundary` or `inside`), or the exterior (`null`).
2. A scope end ends at the scope's perimeter on the caller's side. It is "inside" the scope S when S is in the ancestry (the home scope and every ancestor, up to the exterior) of the other end's reference scope. Otherwise it ends in S's parent.
3. The other end's reference scope is the component's home scope when the peer is a component, and the peer's parent when the peer is a scope. This is the case the contract does not state. The peer scope itself is never tested; it counts as an object standing in its parent.
4. Both ends give a chain of scopes outward to the exterior. The path is the climb to the first common scope, then the descent to the other end. Each border crossed is one step.

Consequences for scope pairs, derived from the code:

| Pair                             | Result                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| Siblings (same parent)           | Both end in the shared parent. The path is `[parent]`, so no border is crossed.                  |
| Two top-level scopes             | Both end in the exterior. The path is `[null]`.                                                  |
| S contains P directly            | S ends inside S. P ends at its parent, which is S. The path is `[S]`, so no border is crossed.   |
| S contains P deeper (grandchild) | S ends inside S. P ends at its parent, a scope inside S. The path descends from S to that scope. |
| Cousins in different parents     | Each ends in its own parent. The path climbs to the common ancestor and descends.                |

So a relationship between nested scopes need not cross a border in our model, and a relationship between siblings never does. Testing against the peer's parent treats a scope peer like a component placed in its parent. Testing against the peer itself would put a relationship from S to a child P inside P's perimeter. [measured, inference]

### Evidence from standards

- Structurizr default: implied relationships are created automatically. When a child has a relationship, the parent gets an implied one (the page's example is a person using a container, which implies the person uses the containing software system). `!impliedRelationships true` creates them "between all valid combinations of the parent elements, unless any relationship already exists"; `false` disables them. The page does not address deployment nodes. [official]
- Structurizr Java documentation: three strategies. The default creates none. `CreateImpliedRelationshipsUnlessSameRelationshipExistsStrategy` creates implied relationships between all valid parent combinations and "usually causes too many relationships to be useful". `CreateImpliedRelationshipsUnlessAnyRelationshipExistsStrategy` adds one only when no relationship exists between the parents; it is the DSL default. The page does not say that parent-child relationships are disallowed. [official]
- The Structurizr language reference does not state whether a relationship between a parent and its child is allowed. [official · summary only]
- C4 FAQ: diagrams are split at the same level of abstraction. Nothing on parent-child lines. [official]

None of the pages read says that a relationship between nested elements must cross a boundary, or against which element containment is tested. Implied relationships are about summarising children into parents, which is a different job from locating the end of a line. [inference]

### Recommendation for the project

Keep the rule, since no source contradicts it, and write it into the contract. The rule is a drawing contract, as the `zones.mjs` header comment already says. [inference]

## 3. `via` hops that start or end at a scope

### Current behaviour [measured]

- `seed.mjs` (`expandRelationships`) requires each `via` entry to be a component (`INVALID_VIA`), so only `from` and `to` can be scopes. The chain `from, ...via, to` must contain distinct ids.
- Each hop is a separate edge; the hop path is derived independently with the rule above. The first hop uses the `from` scope and the first intermediary's home scope. The last hop uses the last intermediary's home scope and the `to` scope.
- `via` cannot be combined with `zones` or `evidence`: each hop follows the minimal path.
- Because an intermediary is a component, a scope end never has a scope peer inside a `via` chain.

### Evidence from standards

No source read covers a chain through intermediaries that ends at a boundary. The Structurizr dynamic view and the C4 dynamic page number interactions between elements; the pages read do not discuss scope endpoints. [official · summary only]

### Recommendation for the project

State that `via` hops are components, that a scope may be only the first or last end, and that each hop is tested separately against its adjacent component. A route that must pass through an intermediary scope needs a component in it. [inference]

## Not verified

- ArchiMate 3.2 (grouping, nodes, communication networks, paths, derivation rules) and UML 2.5.1 (deployment diagram nodes and communication paths): `pubs.opengroup.org` redirects to a sign-in page and `omg.org/spec/UML/2.5.1` returned 403. No claim about either specification is made in this note, and no ArchiMate derivation rule is cited.
- Google Cloud and AWS architecture diagram guidance on lines at groups: the Google diagram guidelines URLs returned 404 or a redirect to a 404; the AWS icons page points to pages that were not read. Search results gave only third-party advice, which is not used here.
- draw.io and Lucid conventions for connecting to containers: the draw.io FAQ pages returned 404, and Lucid was not tried. Only a search summary of a draw.io blog was seen. [secondhand]
- Whether Structurizr forbids relationships between a parent and its own child: no page read says so.
- Whether Structurizr implied relationships apply to deployment nodes: the page read covers only the person, container and software system example.
- The C4 notation page was read through a summarising fetch, not in full.

## Decisions for the owner

The standards do not settle these; they are a matter of the contract's design.

1. **Where a scope end stops when the peer is a scope.**
   - A. Keep the current rule (test against the peer's parent) and state it in the contract. A relationship from S to its direct child crosses no border.
   - B. Test against the peer scope itself. A relationship from S to its child P would end inside P's perimeter; sibling scopes would still cross no border.
   - C. Keep A, and reject relationships between a scope and its own ancestor or descendant with an error, because a line between nested scopes has no clear meaning in the sources read.
2. **Meaning of a scope end.** State it as "the scope as a whole, drawn at its perimeter". A gateway or member is a component with its own relationship.
3. **`via` at scopes.** Keep components-only `via`, document that a scope is only the first or last end and that each hop is tested separately.

Decided 2026-12-22: the owner accepted the recommendation below. The contract text is in `references/composition.md` and the `via` field of `compile.mjs --schema`.

Recommendation: option A for item 1, option 2 and option 3 as stated. It documents the behaviour both implementations already agree on, needs no code change, and no source read contradicts it. Revisit option C only if a trial shows an agent writing a scope-to-descendant relationship.

## Sources

All opened on 2026-12-22 unless the Not verified section says otherwise.

- [C4 deployment diagram](https://c4model.com/diagrams/deployment): nested deployment nodes, infrastructure nodes.
- [C4 notation](https://c4model.com/diagrams/notation): unidirectional, labelled lines.
- [C4 review checklist](https://c4model.com/diagrams/checklist): relationship questions; nothing on boundaries.
- [C4 FAQ](https://c4model.com/faq): same level of abstraction.
- [Structurizr DSL language reference](https://docs.structurizr.com/dsl/language): source/destination table, deployment and infrastructure nodes, instance replication.
- [Structurizr implied relationships (DSL)](https://docs.structurizr.com/dsl/implied-relationships): default behaviour and `!impliedRelationships`.
- [Structurizr implied relationships (Java)](https://docs.structurizr.com/java/implied-relationships): the three strategies.
- [Structurizr deployment view cookbook](https://docs.structurizr.com/dsl/cookbook/deployment-view/): the example draws no node relationship.
- [Azure Well-Architected: architecture design diagrams](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/design-diagrams): arrow direction, accuracy, network connectivity diagram.
- [Azure architecture icons](https://learn.microsoft.com/en-us/azure/architecture/icons/): icon rules; no boundary rules.
- [AWS architecture icons](https://aws.amazon.com/architecture/icons/): icon rules; no group or connection rules.
- Repository: `incubator/architecture-diagram/candidate/architecture-diagram/scripts/zones.mjs`, `scripts/expected-zones.mjs`, `scripts/seed.mjs`, and `incubator/architecture-diagram/HANDOFF.md` item 6.
