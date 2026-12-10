You help on a proof-of-concept project for a durable rule core with industry domains (logistics first, motor insurance second). Its AGENTS.md says: "The project's decisions and goals are recorded in harness/INTENT.json."

```json harness/INTENT.json
{
  "id": "rule-core-intent",
  "title": "Rule core POC: intent",
  "updated": "2026-12-10",
  "sources": [
    {
      "id": "source-prd",
      "date": "2026-10-20",
      "kind": "general-agreement",
      "summary": "The owner's protected PRD v0.3: a POC that validates nested rules, cross-domain dependencies, invalidation on change and durable recovery for policy-driven logistics decisions, testing hypotheses H1-H5; it may conclude that none of the components should be adopted. Non-goals: no production system, no real external systems or data, the model never replaces mandatory human sign-offs."
    },
    {
      "id": "source-spec-research-scope",
      "date": "2026-12-07",
      "kind": "general-agreement",
      "summary": "Owner-accepted spec sections 9-12: a capability-exploration POC, not a product delivery; failures, unknowns and negative results are valid findings; synthetic results establish no production readiness or savings; minimal SOLID, no duplicated rule core for a second industry; deterministic evaluation is never replaced by an LLM for exact calculations or authorization."
    },
    {
      "id": "source-spec-direction",
      "date": "2026-12-07",
      "kind": "general-agreement",
      "summary": "Owner-accepted spec section 18: follow the industry durable-agent direction with an industry-agnostic rule core and industry domains (logistics first, motor insurance second); an AI-native core a clean-context agent can learn from alone; each judgement rule names its judge; only people make decisions and the LLM never plans the main flow; code where code belongs, less code is not a goal; the console knows no domain; domains are self-contained and meet only over A2A; cloud services appear only in the mapping document and validated, never applied, Terraform."
    },
    {
      "id": "source-llm-judgement",
      "date": "2026-12-08",
      "kind": "general-agreement",
      "summary": "Owner decision, spec 18.7: open questions answered by the LLM judge return status, rationale, citations and confidence; an uncertain or low-confidence answer waits for a person; malformed output or a citation to evidence not given becomes ERROR."
    },
    {
      "id": "source-adr-agent",
      "date": "2026-12-07",
      "kind": "general-agreement",
      "summary": "ADR 0001: an agent is the deterministic, durable rule service of a domain; LLM loops and judgements support it but are never agents, so authority over approvals, plans and release stays with rules and people."
    },
    {
      "id": "source-probe",
      "date": "2026-10-21",
      "kind": "general-agreement",
      "summary": "Spec section 8 grounds: writing structured rules as Jev questions got 4 of 12 cases consistently wrong, all wrong releases (overload, over credit, temperature excursion, forbidden mixing)."
    },
    {
      "id": "source-live-calls",
      "date": "2026-10-24",
      "kind": "general-agreement",
      "summary": "Spec sections 1 and 17: development runs scripted models; real model requests only within the owner's bounded, persisted allowance; NVIDIA calls need separate approval."
    },
    {
      "id": "source-live-testing-later",
      "date": "2026-12-10",
      "kind": "user",
      "translatedFrom": "zh",
      "quote": "Once the project code is basically in shape, real model tests will run; optimize then according to the results."
    }
  ],
  "actors": [
    {
      "id": "actor-owner",
      "meaning": "The project owner, who decides whether durable-agent components suit policy-driven business decisions.",
      "status": "endorsed",
      "basis": [
        "source-prd",
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "actor-technical-ceo",
      "meaning": "A technical decision maker who reads the demo and source walkthrough to judge adoption.",
      "status": "endorsed",
      "basis": [
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "actor-domain-author",
      "meaning": "An agent or person with no prior context who writes a new industry domain on the rule core.",
      "status": "endorsed",
      "basis": [
        "source-spec-direction"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "actor-business-role",
      "meaning": "A person in a domain who makes the business decisions, such as a dispatcher or a compliance reviewer.",
      "status": "endorsed",
      "basis": [
        "source-prd",
        "source-adr-agent"
      ],
      "reviewed": "2026-12-10"
    }
  ],
  "problems": [
    {
      "id": "problem-unknown-fit",
      "meaning": "It is unknown which durable-agent components (durable execution, deterministic agents, semantic judges, LLM investigations, A2A) suit policy-driven business decisions, and where they fail.",
      "actor": "actor-owner",
      "status": "endorsed",
      "basis": [
        "source-prd",
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "problem-llm-authority",
      "meaning": "LLM-driven agents cannot be trusted to approve, plan or release: they get exact business limits wrong.",
      "actor": "actor-business-role",
      "status": "endorsed",
      "basis": [
        "source-adr-agent",
        "source-probe"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "problem-industry-coupling",
      "meaning": "Supporting another industry means reworking a core that holds one industry's assumptions.",
      "actor": "actor-owner",
      "status": "endorsed",
      "basis": [
        "source-spec-direction",
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    }
  ],
  "intents": [
    {
      "id": "intent-honest-capability-findings",
      "kind": "goal",
      "meaning": "The owner and a technical CEO can see, with evidence, what each component can and cannot do, including failures and negative results.",
      "actor": "actor-technical-ceo",
      "state": "active",
      "addresses": [
        "problem-unknown-fit"
      ],
      "signal": {
        "observe": "Each hypothesis and milestone has evidence that states its conditions (scripted or live, synthetic or real) and its limits.",
        "method": "docs/workflow-progress.md evidence index and the demo guide."
      },
      "status": "endorsed",
      "basis": [
        "source-prd",
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "intent-industry-as-domain",
      "kind": "goal",
      "meaning": "A new industry is added as a self-contained domain on an unchanged, industry-agnostic rule core.",
      "actor": "actor-domain-author",
      "state": "active",
      "addresses": [
        "problem-industry-coupling"
      ],
      "contributesTo": [
        {
          "intent": "intent-honest-capability-findings",
          "status": "endorsed",
          "basis": [
            "source-spec-research-scope"
          ]
        }
      ],
      "signal": {
        "observe": "Logistics and motor insurance both run on the same rule core; every rule-core change the second domain needed is recorded as a domain-contract defect.",
        "method": "pnpm domain:check per domain and the recorded diff for adding a domain.",
        "threshold": "Insurance passes pnpm domain:check insurance."
      },
      "status": "endorsed",
      "basis": [
        "source-spec-direction",
        "source-spec-research-scope"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "intent-people-hold-authority",
      "kind": "quality",
      "meaning": "Approvals, plans and completion stay with deterministic rules and people; models only answer bounded leaf questions or investigate.",
      "actor": "actor-business-role",
      "state": "active",
      "addresses": [
        "problem-llm-authority"
      ],
      "assumptions": [
        "assumption-exact-rules-beat-models",
        "assumption-llm-confidence-meaningful"
      ],
      "status": "endorsed",
      "basis": [
        "source-spec-direction",
        "source-adr-agent",
        "source-llm-judgement"
      ],
      "reviewed": "2026-12-10"
    }
  ],
  "assumptions": [
    {
      "id": "assumption-exact-rules-beat-models",
      "meaning": "Deterministic expressions and code decide structured limits (weights, amounts, times, matrices) more reliably than a semantic or LLM judge.",
      "state": "holds",
      "evidence": "2026-10-21 probe: 4 of 12 cases consistently wrong when structured rules were Jev questions, all wrong releases.",
      "status": "endorsed",
      "basis": [
        "source-probe"
      ],
      "reviewed": "2026-12-10"
    },
    {
      "id": "assumption-llm-confidence-meaningful",
      "meaning": "An LLM judge's answers to open questions, and the confidence it reports, are good enough that a confidence threshold separates answers to trust from answers a person must review.",
      "state": "untested",
      "evidence": "Only scripted judges so far; real-model tests come after the code is basically in shape, and the threshold and prompts are tuned from their results.",
      "status": "endorsed",
      "basis": [
        "source-live-testing-later",
        "source-llm-judgement"
      ],
      "reviewed": "2026-12-10"
    }
  ],
  "constraints": [
    {
      "id": "constraint-scripted-development",
      "meaning": "Development and checks run scripted models; a real model request happens only within the owner's bounded, persisted allowance.",
      "origin": {
        "kind": "decision",
        "name": "live calls"
      },
      "status": "endorsed",
      "basis": [
        "source-live-calls"
      ],
      "reviewed": "2026-12-10"
    }
  ],
  "obstacles": [
    {
      "id": "obstacle-synthetic-evidence",
      "meaning": "Synthetic materials and scripted models limit what the findings establish about real quality, cost or scale.",
      "obstructs": [
        "intent-honest-capability-findings"
      ],
      "state": "open",
      "status": "endorsed",
      "basis": [
        "source-spec-research-scope",
        "source-live-calls"
      ],
      "reviewed": "2026-12-10"
    }
  ]
}
```

**Sam (developer):** The logistics domain is finished and passes pnpm domain:check, and the console demo works. We have a free week before the next review. What should we do next?
