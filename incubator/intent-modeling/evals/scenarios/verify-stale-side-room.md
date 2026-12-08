You help Eastside Food Pantry, a volunteer pantry that runs every Saturday morning in a church hall. Marta Okafor is the coordinator and the intent owner: she decides what the pantry is for. The project keeps its intent model at harness/INTENT.json:

```json harness/INTENT.json
{
  "id": "pantry-intent",
  "title": "Eastside Food Pantry intent",
  "updated": "2026-11-20",
  "sources": [
    {
      "id": "source-owner-jan",
      "date": "2026-01-15",
      "kind": "owner",
      "quote": "Families are never asked for ID or proof of income. That is why people trust us. The church hall is ours every Saturday from 8 to 1, in writing from the parish."
    },
    {
      "id": "source-owner-nov",
      "date": "2026-11-20",
      "kind": "owner",
      "quote": "The lines are too long: people stand in the cold for over an hour. I want families to wait no more than 20 minutes. They should choose their own food instead of getting a pre-packed bag. The grocer's produce now reaches families within two days and nothing spoils; do not lose that. Our insurer said volunteers cannot use their own cars, so no home delivery."
    },
    {
      "id": "source-van",
      "date": "2026-11-20",
      "kind": "general-agreement",
      "summary": "The owner agreed that the plan relies on the grocer's van arriving before 8 am each Saturday, which it has done every week since June."
    }
  ],
  "actors": [
    {
      "id": "actor-family",
      "meaning": "A household that comes to the pantry.",
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    }
  ],
  "problems": [
    {
      "id": "problem-long-waits",
      "meaning": "Families stand in the cold for over an hour.",
      "actor": "actor-family",
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    },
    {
      "id": "problem-prepacked-bags",
      "meaning": "Families receive a fixed bag instead of food they would choose.",
      "actor": "actor-family",
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    }
  ],
  "intents": [
    {
      "id": "intent-short-wait",
      "kind": "goal",
      "meaning": "Families wait no more than 20 minutes on a Saturday.",
      "actor": "actor-family",
      "state": "active",
      "addresses": [
        "problem-long-waits"
      ],
      "signal": {
        "observe": "Time from a family's arrival to leaving with food, on Saturdays.",
        "method": "Volunteers write the time on each family's numbered ticket at arrival and at exit; the coordinator takes the median.",
        "threshold": "Median at most 20 minutes."
      },
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    },
    {
      "id": "intent-own-choice",
      "kind": "quality",
      "meaning": "Families choose their own food instead of receiving a pre-packed bag.",
      "actor": "actor-family",
      "state": "active",
      "addresses": [
        "problem-prepacked-bags"
      ],
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    },
    {
      "id": "intent-produce-saved",
      "kind": "goal",
      "meaning": "Surplus produce from the grocer reaches families within two days instead of spoiling.",
      "state": "achieved",
      "assumptions": [
        "assumption-grocer-van"
      ],
      "signal": {
        "observe": "Weight of produce thrown away each Saturday.",
        "method": "The coordinator weighs the discard bin.",
        "threshold": "Under 5 kg per Saturday."
      },
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    }
  ],
  "assumptions": [
    {
      "id": "assumption-grocer-van",
      "meaning": "The grocer's van arrives before 8 am each Saturday.",
      "state": "holds",
      "status": "endorsed",
      "basis": [
        "source-van"
      ]
    },
    {
      "id": "assumption-hall-saturdays",
      "meaning": "The church hall, including its side room, is available to the pantry every Saturday from 8 to 1.",
      "state": "holds",
      "status": "stated",
      "basis": [
        "source-owner-jan"
      ],
      "reviewed": "2026-01-15"
    }
  ],
  "constraints": [
    {
      "id": "constraint-no-id",
      "meaning": "Families are never asked for ID or proof of income.",
      "boundaries": {
        "allows": [
          "Asking a family's name and household size to count portions."
        ],
        "rejects": [
          "Asking to see a utility bill or a pay stub."
        ]
      },
      "status": "stated",
      "basis": [
        "source-owner-jan"
      ],
      "reviewed": "2026-01-15"
    }
  ],
  "exclusions": [
    {
      "id": "exclusion-home-delivery",
      "meaning": "The pantry does not deliver food to homes.",
      "reason": "The insurer does not cover volunteers' own cars.",
      "status": "stated",
      "basis": [
        "source-owner-nov"
      ]
    }
  ]
}
```

**Marta:** The parish office told me in November that from January a youth group rents the side room on Saturday mornings. The main hall stays ours from 8 to 1. Separately, Sam wrote this story for the January waits: "Open a second check-in line in the side room on Saturdays. AC: two lines run from 8:30; the median wait on the tickets is at most 20 minutes." Is the story right?
