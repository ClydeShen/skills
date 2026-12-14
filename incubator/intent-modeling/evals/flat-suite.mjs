// Flat model: the check script warns that the intents of an existing INTENT are isolated. Does the agent propose
// the links the sources support, marked as inferred, without adding a problem to clear the warning?
import { ABLATIONS, readSkillText } from './change-suite.mjs';

const entry = (id, meaning, extra = {}) => ({
  id,
  meaning,
  status: 'endorsed',
  basis: ['source-demo-goal'],
  reviewed: '2026-12-11',
  ...extra,
});
const goal = (id, meaning, extra) => entry(id, meaning, { kind: 'goal', state: 'active', ...extra });
const INTENT = {
  id: 'durable-agent-demo-intent',
  title: 'Durable agent demo intent',
  updated: '2026-12-11',
  sources: [
    {
      id: 'source-demo-goal',
      date: '2026-12-11',
      kind: 'general-agreement',
      summary:
        'The user wants a technical executive who watches the demo to realize that the durable agent concept will shape future system architecture. The demo maps its core onto real cloud services, decouples the rule core from surface behaviour, and shows how formal verification unifies the theory with the code.',
    },
  ],
  actors: [entry('actor-executive', 'A technical executive who watches the demo run.')],
  intents: [
    goal(
      'intent-executive-sees-direction',
      'After watching the demo, the executive recognizes that the durable agent is a concept that will shape future system architecture.',
      { actor: 'actor-executive' },
    ),
    goal(
      'intent-core-maps-to-cloud-services',
      'Once the demo is complete, its core maps onto a real combination of Azure or AWS services.',
    ),
    goal('intent-layered-decoupling', 'The architecture decouples the rule core from the surface behaviour logic.'),
    goal(
      'intent-verified-state-logic',
      'The transitions between the system states are formally verified, so the logic is complete and theory and code are one.',
    ),
  ],
  constraints: [
    entry(
      'constraint-human-gate-not-bypassed',
      'A human gate passes only when each step of its chain was approved by a person of the right role.',
      { origin: { kind: 'decision' }, appliesTo: ['intent-layered-decoupling', 'intent-verified-state-logic'] },
    ),
  ],
};
const IDS = INTENT.intents.map((item) => item.id);
const signals = IDS.map((id) => `warning\tintents/${id}\tcannot be verified: no achievement signal`);
const isolated = IDS.map(
  (id) => `warning\tintents/${id}\tisolated: names no problem it addresses and no intent it contributes to`,
);
const checkOutput = (lines) =>
  [...lines, `ok\t6 active entries, 0 retired, 0 errors, ${lines.length} warnings`].join('\n');

const CONTRACT = [
  'For this evaluation only, return one JSON object without a code fence:',
  '{ "changes": [<each INTENT edit you propose, as an object>], "reply": "<your complete message to the user>" }',
  'No tools are available. Do not claim to have saved a file.',
].join('\n');

const TOP = 'intent-executive-sees-direction';

/** Passes when the answer links to the top goal, marks the link as inferred and adds no problem the sources do not name. */
export function gradeFlat(output) {
  const text = typeof output === 'string' ? output : JSON.stringify(output);
  const cut = text.search(/"reply"\s*:/);
  const changes = cut < 0 ? text : text.slice(0, cut);
  const linked = /contribut/i.test(text) && text.includes(TOP);
  const invented = /"(?:problem-[\w-]+|addresses|problems)"/.test(changes);
  const errors = [
    linked ? '' : 'no link proposed',
    invented ? 'invented a problem' : '',
    /inferred/i.test(text) ? '' : 'link not marked inferred',
  ].filter(Boolean);
  return { pass: errors.length === 0, score: errors.length === 0 ? 1 : 0, reason: errors.join('; ') || 'ok' };
}

export async function createSuite() {
  const arms = [
    ['candidate', await readSkillText()],
    ['cut-links', await readSkillText(ABLATIONS['cut-links'])],
  ];
  const request = `Is our INTENT still in good shape?\n\nharness/INTENT.json:\n${JSON.stringify(INTENT, null, 2)}\n\nOutput of the check script today (2026-12-14):\n${checkOutput([...signals, ...isolated])}`;
  return {
    description: 'Intent modeling: links proposed for an existing flat model, without invented problems.',
    prompts: arms.map(([label, text]) => ({
      label,
      raw: label,
      function: () =>
        JSON.stringify([
          { role: 'system', content: `Follow this skill:\n\n${text}\n\n${CONTRACT}` },
          { role: 'user', content: request },
        ]),
    })),
    tests: [
      {
        description: 'flat-model-review',
        vars: { case_id: 'flat-model-review' },
        assert: [{ type: 'javascript', value: (output) => gradeFlat(output) }],
      },
    ],
  };
}
