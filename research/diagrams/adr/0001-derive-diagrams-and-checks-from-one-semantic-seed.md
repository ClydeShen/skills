---
status: accepted
---

# Derive architecture diagrams and independent checks from one semantic seed

The owner accepted this design direction on 2026-12-19 in Auckland. A seed describes what a reader must be able to learn from a view. Many layouts may express the same facts. Keep all faithful layouts eligible, then select for readability.

**Scope of acceptance.** The decision covers the division of work, the information to capture and the conditions for accepting a drawing. The JSON spelling, version number, algorithms and search budget below are implementation proposals. The [current candidate](../../../incubator/architecture-diagram/candidate/architecture-diagram/SKILL.md) still consumes a simpler format. This record grants no release approval.

## Decision

1. The agent interprets the source, identifies the reader's question and records architecture facts, evidence and uncertainties once. Give the agent no coordinate, grid, port, waypoint, routing or visual scoring task.
2. Separate the business relationship, the sequence of components that carry it and the path a reader sees through drawn boundaries. A required intermediary must survive every layout.
3. Derive two inputs from one validated, immutable seed. The generator gets the freedom to choose geometry. The verifier gets obligations to check against the actual candidate, independently of the search.
4. Run generation, verification, repair and final export inside the installed skill. Recover from a drawing defect by changing the drawing. Return contradictory or unsupported claims for source review. A search must never relax a fact to improve appearance.
5. Keep source fidelity, drawing fidelity and visual quality distinct. External evaluation uses the original task and delivered artifacts. The local loop works without a model call, baseline image, repository checkout or evaluation harness after seed creation.

```text
Technical document + user decisions
       │
       ▼
Agent ───► one seed ◄── source review of facts, omissions and assumptions
              │
       validate and freeze
              ├──► generator input ──► place, route, stage ──────┐
              │                                ▲                │
              │                           violations       XML + viewer
              │                                │                ▼
              └──► expected properties ──► independent verification
                                                   │
                                       rank valid candidates
                                                   │
                                   deliver matching files + report
                                                   │
                                       external evaluation
```

Independence means the verifier can check an edited file without replaying how it was drawn. This is a conformance check. It provides no cryptographic proof, privacy guarantee or evidence of the actual path taken by packets.

## What belongs in the seed

Include a fact if changing it changes the architecture, the question this view answers, or how confidently the answer can be stated. Put choices that only change the appearance of equivalent answers in the packaged design system or generator.

| Information             | Agent supplies                                                                       | Derived or chosen locally                                                        |
| ----------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| View                    | Question, audience, title, perspective, focus and primary or supporting flows        | Visual hierarchy, orientation, grouping, page shape and spacing                  |
| Scopes                  | IDs, kinds, names, parent facts, exposure and relevant dimensions                    | Which boundaries can nest in this view and their visible extents                 |
| Components              | Stable IDs, type, role, caption, service identity and membership                     | Artwork lookup, fallback, dimensions, order and location                         |
| Relationships           | Endpoints, action, direction, named intermediaries, protocol or condition when known | Directed connector hops, terminals, arrowheads, labels and line patterns         |
| Flows                   | References to relationships, ordering, branches, original step numbers and purpose   | Principal path, parallel tracks, step placement and Key                          |
| Constraints             | Required or forbidden behavior beyond the safe defaults                              | Legal choices for placement and routing, plus independent tests of those choices |
| Sources and assumptions | Locators, provenance, uncertainty and decisions that affect interpretation           | Traceability and a separate source review                                        |

Use the [project vocabulary](../../../GLOSSARY.md#architecture-diagrams). A scope is something in the architecture. Its visible representation is a boundary. A relationship may require several connectors. A view answers one question for one reader. A different question can justify a different view of the same facts.

### View and components

A checkout view may emphasize an order path. A recovery view may instead emphasize failover and replication between the same components. Focus gives the search a preference for continuity and prominence. It gives no authority to drop secondary calls, hide an intermediary or invent a hub.

Keep the service identity separate from its short label. A custom Payments workload inside EKS gets its own caption. The EKS mark belongs on the cluster boundary. Use the approved plain labelled fallback when exact artwork is unavailable. Record meaningful state such as active or standby, replication, multiplicity and shared service identity when supported. A required distinction needs visible evidence, such as a label or a keyed pattern. A hidden ID or colour alone cannot convey it.

### Membership and uncertainty

Keep network, deployment, geography, ownership, trust and logical grouping separate when their memberships differ. Use a parent tree where facts really nest. A trust group can span subnets. Project one unambiguous containment hierarchy into a view and express other required dimensions with labels, a Key or a related view. Never invent a containment relation to make two rectangles fit.

| State         | Meaning                                                | Drawing and check                                                                       |
| ------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Inside        | Membership is established                              | Include the component and caption in the boundary and its known ancestors.              |
| Outside       | Exclusion is established                               | Neither component nor caption may intrude.                                              |
| Unknown       | Membership matters but the source leaves it unresolved | Preserve the uncertainty visibly, use a coarser view or report the unresolved decision. |
| Unconstrained | The dimension carries no meaning for this view         | Leave geometry free only when the choice makes no additional visible assertion.         |

For example, `{"inside":["vpc"],"outside":["public"],"unknown":["private"]}` places a service in the VPC and excludes the public subnet. It gives no evidence for private membership. Drawing the service clearly outside a depicted private subnet could also imply a false exclusion. Show a labelled unresolved attachment at VPC level, coarsen the view, or ask for the missing fact if essential. Omission alone never means “outside”. Reserve the exterior of all drawn boundaries for an explicit or justified exterior placement.

Propagate inclusion to ancestors and exclusion to descendants in the same hierarchy. Infer exclusion from siblings only where the model establishes disjointness. Reject cycles, inconsistent requirements and an assignment to two disjoint siblings. Report the facts in conflict before starting layout.

### Relationships, flows and hops

Write each interaction once in `relationships`. Store the actor, counterpart, action and necessary qualifiers. Define endpoint meaning for each action in the format. For example, the actor of a read is the reader. The [drawing convention](../../../incubator/architecture-diagram/candidate/architecture-diagram/references/relationships.md) shows data from the store to the reader. Calls point to the callee. Apply the direction rule to the entire hop chain, including intermediaries. Reject an action whose drawing direction cannot be determined.

A flow references relationship IDs. Preserve the order the source gives, explicit parallel branches, conditions, error paths, asynchronous delivery and failover. Give each branch its own obligations. Do not serialize independent calls merely because they appear in a list. Attach each source step number to the first new interaction of the step once. Avoid inventing intermediate step numbers.

In the [store scenario](../../../incubator/architecture-diagram/evals/scenarios/c.md), Checkout calls Payments. Payments charges through Stripe via a NAT gateway. These are two business relationships. The second requires two directed connectors. NAT carries traffic. It does not become the business actor charging the card. A direct Payments-to-Stripe connector that happens to pass over the NAT icon still misses the required hop.

### Constraints on paths

Derive ordinary routing limits from membership. A connector should remain inside shared drawn boundaries and avoid unrelated ones unless a supported path specifically requires otherwise. In a tree, walk from the starting direct membership to the nearest common ancestor, then descend to the destination. This default limits what the drawing implies. It makes no claim about hidden infrastructure.

Use the weakest sufficient constraint. The following names illustrate the proposed format. A constraint refers to an existing relationship or a specific hop by ID. Declare a named intermediary once on its relationship. Keep exceptional path rules in `constraints`.

| Form                 | Meaning and acceptance condition                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `stayWithin`         | Every segment stays inside each named boundary.                                                                         |
| `avoid`              | No segment enters a prohibited interior, however briefly.                                                               |
| `via`                | Visit each named component in order with real connector endpoints.                                                      |
| `through`            | Visit the named boundaries in order, without requiring an otherwise unspecified device.                                 |
| `allowedTransitions` | Each change of direct membership belongs to the allowed set of directed pairs. Permission alone never requires a visit. |
| `exactPath`          | The entire observed sequence matches, including required exits and returns.                                             |
| `noReentry`          | After leaving a named boundary, the path may not re-enter it.                                                           |

For example, `{"relationship":"sync","avoid":["public"],"sourceRef":"private-sync"}` constrains a documented private sync without requiring the agent to enumerate every intermediate boundary. State an exact sequence only when the source warrants it. Check start, end, reachable adjacent transitions and consistency with required components. An explicit, supported exception can replace a default. Conflicting explicit facts require resolution. An optimizer cannot trade a prohibited crossing for fewer bends.

### Source fidelity

Keep a source locator separate from the agent's interpretation. Bind locators to the supplied document revision or user decision. A compact seed can share a source reference across fields. More specific provenance takes precedence. Preserve five states.

- `explicit` points to text that asserts the fact.
- `derived` names a rule and the facts it consumes. Recompute the conclusion.
- `assumed` states the assumption and its effect on the view. Mark it visibly if it affects interpretation.
- `unknown` identifies a gap that the drawing must preserve.
- `user-confirmed` links a recorded clarification to the affected fact.

Check that each reference resolves against the bound input and that a claimed quotation matches it. Check that derived facts have valid premises. A separate source review must ask whether the passage supports the interpretation and whether any actor, branch, condition or required intermediate step was omitted. A real but irrelevant quotation can pass a string check. Keep unreviewed claims explicit in the report. Never use generated prose alone to authorize an exceptional route.

## Worked example

This proposed seed covers **only checkout step 3 in the primary deployment** of the [online store](../../../incubator/architecture-diagram/evals/scenarios/c.md). The caller binds `store` to that source. Line ranges are inclusive at the cited revision. `sourceRef` is shorthand for explicit source evidence unless a more specific entry qualifies the fact. The example records the exterior placement of Stripe as an interpretation. The source mentions internet access without specifying a physical route outside the store.

```json
{
  "version": "2.0",
  "view": {
    "title": "Checkout payment",
    "question": "How does a checkout reach Stripe?",
    "audience": "service owners",
    "type": "deployment-and-flow",
    "focus": [
      "checkout",
      "payments"
    ],
    "primaryFlows": [
      "payment"
    ],
    "secondaryFlows": []
  },
  "scopes": [
    {
      "id": "vpc",
      "type": "network",
      "label": "Store VPC",
      "identity": "aws.vpc",
      "sourceRef": "placement"
    },
    {
      "id": "private",
      "type": "subnet",
      "label": "Private subnets",
      "parent": "vpc",
      "exposure": "private",
      "sourceRef": "placement"
    },
    {
      "id": "public",
      "type": "subnet",
      "label": "Public subnets",
      "parent": "vpc",
      "exposure": "public",
      "sourceRef": "placement"
    },
    {
      "id": "eks",
      "type": "runtime",
      "label": "Amazon EKS",
      "parent": "private",
      "identity": "aws.eks",
      "sourceRef": "placement"
    }
  ],
  "components": [
    {
      "id": "checkout",
      "type": "workload",
      "label": "Checkout",
      "membership": {
        "inside": [
          "eks"
        ]
      },
      "sourceRef": "placement"
    },
    {
      "id": "payments",
      "type": "workload",
      "label": "Payments",
      "membership": {
        "inside": [
          "eks"
        ]
      },
      "sourceRef": "placement"
    },
    {
      "id": "nat",
      "type": "gateway",
      "role": "egress",
      "label": "NAT gateway",
      "identity": "aws.nat-gateway",
      "membership": {
        "inside": [
          "public"
        ]
      },
      "sourceRef": "placement"
    },
    {
      "id": "stripe",
      "type": "external-service",
      "label": "Stripe",
      "membership": {
        "outside": [
          "vpc"
        ]
      },
      "sourceRef": "step-3"
    }
  ],
  "relationships": [
    {
      "id": "request",
      "from": "checkout",
      "to": "payments",
      "action": "call",
      "sourceRef": "step-3"
    },
    {
      "id": "charge",
      "from": "payments",
      "to": "stripe",
      "action": "charge",
      "via": [
        "nat"
      ],
      "medium": "internet",
      "sourceRef": "step-3"
    }
  ],
  "flows": [
    {
      "id": "payment",
      "type": "business",
      "steps": [
        {
          "step": 3,
          "sequence": [
            "request",
            "charge"
          ],
          "sourceRef": "step-3"
        }
      ]
    }
  ],
  "constraints": [],
  "sources": [
    {
      "id": "placement",
      "document": "store",
      "lines": [
        5,
        5
      ]
    },
    {
      "id": "step-3",
      "document": "store",
      "lines": [
        11,
        11
      ]
    }
  ],
  "assumptions": [
    {
      "target": "stripe.membership",
      "status": "assumed",
      "reason": "Show the internet payment provider outside the store VPC in this view.",
      "sourceRef": "step-3"
    }
  ]
}
```

The empty constraint list is intentional. Membership and the named gateway already establish the following obligations for this view. The word `exterior` denotes space outside the displayed VPC.

| Business relationship | Required visible hop                 | Default sequence of direct memberships       |
| --------------------- | ------------------------------------ | -------------------------------------------- |
| `request`             | Checkout → Payments, carrying step 3 | EKS                                          |
| `charge`              | Payments → NAT gateway               | EKS → private subnets → VPC → public subnets |
| `charge`              | NAT gateway → Stripe                 | Public subnets → VPC → exterior              |

Moving the gateway within the public subnets or changing the entry side on Payments is legal when all obligations still hold. Omitting the gateway, losing step 3, duplicating it on all three connectors or letting the first connector leave and re-enter EKS changes the message. In a view that also shows Region and cloud boundaries, derive the additional transitions from that view.

## Generation and independent verification

Freeze the validated seed and the applicable notation and design rules before search. Both consumers may share definitions, identifiers and a versioned rule set. Keep the evidence they use separate.

| Consumer            | Inputs and responsibilities                                                                                                                                                                           | Exclusions                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Generator           | Selected facts, permitted memberships, required hops and paths, resolved identity, captions, view priorities and design rules. Choose layout, order, sizes, ports, bends, tracks and label positions. | Raw evidence prose, model scores, reference images and expected coordinates                                    |
| Verifier            | Original normalized facts, the view and notation rules, final serialized drawing and fresh viewer observations when available. Derive obligations before observing a candidate.                       | Generator's success flags, search history, route costs, claimed memberships or paths embedded as an answer key |
| Source review       | Original document, seed, citations, assumptions and unresolved claims. Compare in both directions.                                                                                                    | Treating a successful render or structural check as confirmation of the source                                 |
| External evaluation | The source task and final deliverables under the skill's evaluation configuration. Judge fidelity and readability against the approved baseline.                                                      | Feedback into the current drawing's local acceptance rules                                                     |

Derive each expected property directly from facts and drawing rules. Derive observed properties from actual objects, labels, styles, bounds and paths. Share no route-search state. A generator bug must not be able to mark its own missing connector as optional. IDs help match instances. They cannot establish what a reader can see.

### Checks and consequences

| Check                | Evidence                                                                                                                                                                                                  | On failure                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| L1. Format           | Supported version, types, unique IDs, resolved references and accepted fields. Reject geometry and unrecognized constraint fields.                                                                        | Correct the seed.                                                                                 |
| L2. Consistency      | Containment, disjointness, direction, required hops, branch coverage, allowed transitions and provenance agree.                                                                                           | Report conflicting IDs and sources before layout.                                                 |
| L3. Visible content  | Compare the complete expected and observed inventory for this view. Check identities, fallback captions, conditions, arrows, Key, line kinds, steps and ordered terminal pairs, including parallel calls. | Reject omissions, extras, hidden elements, reversals and shortcuts.                               |
| L4. Spatial meaning  | Compare actual parentage and physical bounds including captions. Trace each connector through actual boundaries and check named hops and path constraints.                                                | Reject false containment and unsupported transit.                                                 |
| L5. Output integrity | Check occlusion, overlaps, clipping, endpoint attachment and legibility limits in the editable file and fresh viewer observations.                                                                        | Repair or reject a defect. Report missing observations separately.                                |
| L6. Quality          | Compare feasible drawings for principal flow continuity, crossings, bends, detours, spacing, alignment, whitespace, aspect ratio and readable hierarchy.                                                  | Continue within budget or retain the best verified candidate.                                     |
| L7. Source fidelity  | Resolve references, check derivations and review the meaning and coverage of the original text.                                                                                                           | Correct the interpretation or preserve uncertainty. Repeat affected checks after any seed change. |

L7 starts before generation. Human or model review may be necessary to establish meaning. Record which checks ran, which failed and which lack evidence. Separate a reader judgment such as “the principal flow is easy to follow” from a measurable property such as a missing hop. A quality score cannot compensate for a hard violation.

### Recover the observed path

1. Read the saved drawing. Resolve absolute bounds through actual parent transforms. Check the component, visible caption and required markers against the appropriate boundaries. A correct XML parent alone is insufficient.
2. For every directed connector, verify its source, target, arrowhead, line pattern and actual terminal contact. Check the complete chain for a required intermediary. Preserve multiplicity when two interactions share the same pair of endpoints.
3. Intersect the whole polyline with the observed boundary outlines. Partition each segment at intersections and classify the open intervals by direct membership. Collapse consecutive duplicates and retain later returns. A narrow foreign interior between two outside vertices still counts. Handle a legitimate terminal on a perimeter explicitly. Report ambiguous border-following sections for repair.
4. Repeat on fresh rendered bounds and points when available. Bind the viewer report to the exact drawing and page. Reject stale or mismatched observations. A PNG alone supplies no measured connector geometry. Report XML-only status when metrics are unavailable and retain the documented fallback for an unavailable renderer.

Return an actionable counterexample. This proposed report identifies the first violating segment of the internal call. The [existing experiment](../../../incubator/architecture-diagram/evaluation.md#checkout-boundary-and-source-checks-on-2026-12-19) uses the candidate's earlier IDs and error names.

```json
{
  "relationship": "request",
  "hop": ["checkout", "payments"],
  "layer": "viewer",
  "rule": "shared-boundary",
  "expected": ["eks"],
  "observed": ["eks", "private", "eks"],
  "segment": 0,
  "sourceRef": "placement"
}
```

### Close the loop locally

Start with candidate arrangements of the main flow, peers and whole boundary subtrees. Route each candidate. Use failed routes, detours, crossings and label conflicts to reconsider the **whole composition**, including group order and relative positions. Also try endpoint sides, track order and rerouting. Re-evaluate affected paths and verify the complete candidate. Local swaps alone may never escape a bad group order.

Use cheap checks to prune proposals. Stage the actual editable file and render finalists before accepting them. Rank only candidates meeting the required checks. Keep the best verified result, detect repeated attempts and bound search with deterministic tie-breaking. Commit the matching drawing, images and report together. Preserve the previous good output on failure. If no candidate passes, identify the obstruction and distinguish exhausted search from a proven contradiction. If the approved view rules permit a split, preserve the meaning and coverage of every branch across pages.

## Acceptance experiments

Keep the source and seed fixed when testing geometry. Keep the generator fixed when testing extraction. These tests specify behavior without prescribing a winning layout.

| Change one thing                                                                                | Expected outcome                                                                             |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Move a peer, swap subtrees, change ports or remove a bend without changing facts                | Both drawings pass. The quality comparison can prefer either one.                            |
| Leave EKS and re-enter, even with forged route metadata or a very narrow excursion              | The original seed rejects the candidate with a localizable path violation.                   |
| Require a supported excursion, then remove it                                                   | Accept the evidenced route and reject the shortcut.                                          |
| Bypass NAT, reverse a read, hide a caption, duplicate a step or remove one branch of a fan-out  | Reject the affected relationship or visible property even if all other components remain.    |
| Change unknown membership to a visual assertion, or place a caption across an excluded boundary | Reject or request a coarser view.                                                            |
| Attach invented prose or a genuine but irrelevant passage to an extra crossing                  | A missing source reference fails mechanically. A real reference still needs a meaning check. |
| Supply legal XML with an invalid viewer path, then force all retries to fail                    | The first finding changes the search. A failed run cannot replace a previous good drawing.   |
| Reuse metrics from a different drawing or leave the renderer unavailable                        | Reject stale evidence. Report the exact verification coverage of any fallback.               |

After local checks, evaluate fresh seeds and delivered images separately. Compare the checkout path, the complete store, branching flows, private cross-cloud paths and dense supporting flows. Preserve the existing [baseline and owner review](../../../incubator/architecture-diagram/evals/baseline/README.md). Fewer crossings alone do not demonstrate a better diagram.

## Considered options

- **Agent-assigned cells or partial coordinates.** They can reproduce a familiar arrangement but bias the search and encode little about forbidden transit. Keep geometry with the algorithm.
- **A flat connector list and one required parent per component.** This is easy to serialize. It loses the business purpose of a hop and pressures an author to invent a precise membership.
- **An exact boundary sequence for every connector.** This repeats derivable information, increases model output and overconstrains valid alternatives.
- **A second agent-authored assertion list or a generator self-report.** Duplicated facts can drift. A self-report cannot expose what changed during serialization or rendering.
- **One weighted score or an external image judge as the only gate.** Either could reward an attractive drawing that silently drops a required path.

## Consequences

This design increases work in the packaged validator, generator and verifier. Keep model output small by deriving ordinary cases. Test unsupported input explicitly during migration. Preserve existing fixtures under their own format and require deliberate conversion where the old seed cannot establish a new fact. The installed package must carry its own runtime definitions and checks.

The optimal syntax, best search strategy, cost on large diagrams, model reliability and improvement over the baseline remain open. Revisit these choices using controlled trials. The [active handoff](../../../incubator/architecture-diagram/HANDOFF.md) tracks implementation status and the next experiments.

The design draws on the repository's studies of [routing feedback](../architecture-diagram/0005-chip-placement-routing-feedback.md), [partial position constraints](../architecture-diagram/0006-partial-position-constraints.md) and [spatial models](../architecture-diagram/0007-semantic-zones-and-spatial-models.md).
