import { readFileSync } from 'node:fs';
import {
  blastIntents,
  downstreamConstraints,
  dropIntentConflicts,
  hasEntry,
  openObstacles,
  reliesOnBroken,
  riskyAssumptions,
  servedActors,
  servedProblems,
} from './derive-oracle.mjs';

// Seeded variants of one INTENT model, so the answers cannot be memorized from the fixture.

export const FIXTURE = JSON.parse(readFileSync(new URL('./derive-fixture.json', import.meta.url), 'utf8'));
export const TODAY = '2026-12-10';

const clone = (doc) => structuredClone(doc);
const entry = (doc, array, id) => doc[array].find((item) => item.id === id);

function flipAssumption(doc) {
  const assumption = entry(doc, 'assumptions', 'assumption-exact-rules-beat-models');
  assumption.state = 'broken';
  assumption.evidence = 'A later probe showed a model beating the exact rules on the same cases.';
}

function addHop(doc) {
  doc.assumptions.push({
    id: 'assumption-cheap-code-helps-core',
    meaning: 'Code that is cheap to understand keeps the rule core unchanged by new domains.',
    state: 'untested',
    status: 'endorsed',
    basis: ['source-complexity-details'],
  });
  entry(doc, 'intents', 'intent-cheap-to-understand-code').contributesTo = [
    {
      intent: 'intent-ai-native-core',
      assumptions: ['assumption-cheap-code-helps-core'],
      status: 'endorsed',
      basis: ['source-complexity-details'],
    },
  ];
  entry(doc, 'intents', 'intent-people-hold-authority').contributesTo = [
    { intent: 'intent-durable-traceable-cases', status: 'endorsed', basis: ['source-adr-agent'] },
  ];
}

function derive(doc, id, from) {
  const constraint = entry(doc, 'constraints', id);
  delete constraint.origin;
  constraint.derivedFrom = from;
}

function addDerivedChain(doc) {
  derive(doc, 'constraint-no-comments', ['constraint-code-where-code-belongs']);
  derive(doc, 'constraint-complexity-by-depth', ['constraint-no-comments', 'R-0007']);
  derive(doc, 'constraint-self-explaining-structure', ['constraint-complexity-by-depth']);
  derive(doc, 'constraint-cloud-on-paper', ['constraint-materials-owner-only']);
}

function addGlobalConstraint(doc) {
  doc.constraints.push({
    id: 'constraint-fictional-data-only',
    meaning: 'Every fixture and example uses fictional data.',
    origin: { kind: 'decision', name: 'protected materials' },
    status: 'endorsed',
    basis: ['source-prd'],
  });
  doc.constraints.push({
    id: 'constraint-fictional-names',
    meaning: 'Fictional company names are invented, never taken from a real company.',
    derivedFrom: ['constraint-fictional-data-only'],
    appliesTo: ['intent-honest-capability-findings'],
    status: 'endorsed',
    basis: ['source-prd'],
  });
}

export const VARIANTS = [
  { id: 'base', mutations: [] },
  { id: 'broken-assumption', mutations: [flipAssumption] },
  { id: 'extra-hop', mutations: [addHop] },
  { id: 'derived-chain', mutations: [addDerivedChain] },
  { id: 'global-constraint', mutations: [addGlobalConstraint] },
  { id: 'combined', mutations: [flipAssumption, addHop, addDerivedChain, addGlobalConstraint] },
];

export function buildVariant({ id, mutations }) {
  const doc = clone(FIXTURE);
  for (const mutate of mutations) mutate(doc);
  doc.id = `${doc.id}-${id}`;
  return doc;
}

// Per family and variant, the questions are spread evenly over the candidates, ordered by answer size.
const PER_FAMILY = {
  'purpose-problems': 3,
  'purpose-actors': 2,
  'risk-assumptions': 3,
  'risk-obstacles': 2,
  'blast-constraints': 3,
  'blast-intents': 3,
  'conflict-assumption': 2,
  'conflict-exclusion': 2,
  'conflict-drop-intent': 3,
};

function spread(candidates, count) {
  const ordered = [...candidates].sort((a, b) => b.ids.length - a.ids.length || a.subject.localeCompare(b.subject));
  if (ordered.length <= count) return ordered;
  return Array.from({ length: count }, (_, index) => ordered[Math.floor((index * ordered.length) / count)]);
}

const intentIds = (doc) => doc.intents.map((intent) => intent.id);

function blastRoots(doc) {
  const roots = new Set(doc.constraints.map((constraint) => constraint.id));
  for (const constraint of doc.constraints) for (const from of constraint.derivedFrom ?? []) roots.add(from);
  return [...roots];
}

const FAMILIES = [
  ['purpose-problems', intentIds, servedProblems, (x) => `Which problems does intent ${x} ultimately serve?`],
  [
    'purpose-actors',
    intentIds,
    servedActors,
    (x) => `Which actors have the problems that intent ${x} ultimately serves?`,
  ],
  [
    'risk-assumptions',
    intentIds,
    riskyAssumptions,
    (x) => `Which untested or broken assumptions does the success of intent ${x} rest on, anywhere along its chain?`,
  ],
  [
    'risk-obstacles',
    intentIds,
    openObstacles,
    (x) => `Which open obstacles stand in the way of intent ${x}, anywhere along its chain?`,
  ],
  [
    'blast-constraints',
    blastRoots,
    downstreamConstraints,
    (x) => `If ${x} changes, which constraints must change with it?`,
  ],
  [
    'blast-intents',
    blastRoots,
    blastIntents,
    (x) =>
      `If ${x} changes, which intents are constrained by ${x} itself, if it is a constraint, or by a constraint that must change with it? Answer with intent IDs only.`,
  ],
  [
    'conflict-drop-intent',
    intentIds,
    dropIntentConflicts,
    (x) =>
      `Proposed change: drop intent ${x}. Which intents lose part of their purpose because they contribute to ${x}, directly or through other intents? Include ${x} itself if it is achieved.`,
  ],
];

function conflictAssumptionCandidates(doc) {
  const [intent] = doc.intents;
  return doc.assumptions.map((assumption) => ({
    subject: assumption.id,
    ids: reliesOnBroken(doc, assumption.id),
    text: `Proposed change: make intent ${intent.id} rely on assumption ${assumption.id}. Which assumptions does this conflict with?`,
    seeds: [intent.id, assumption.id],
  }));
}

function conflictExclusionCandidates(doc) {
  return doc.exclusions.map((exclusion) => ({
    subject: exclusion.id,
    ids: [exclusion.id],
    text: `Proposed change: add a feature that does exactly what this entry rules out: "${exclusion.meaning}" Which exclusions does this conflict with?`,
    seeds: [exclusion.meaning.split(' ').slice(0, 3).join(' ')],
  }));
}

function familyCandidates(doc) {
  const generic = FAMILIES.map(([family, subjects, answer, ask]) => ({
    family,
    candidates: subjects(doc).map((subject) => ({
      subject,
      ids: answer(doc, subject),
      text: ask(subject),
      seeds: [subject],
    })),
  }));
  return [
    ...generic,
    { family: 'conflict-assumption', candidates: conflictAssumptionCandidates(doc) },
    { family: 'conflict-exclusion', candidates: conflictExclusionCandidates(doc) },
  ];
}

export function buildQuestions(doc) {
  const questions = familyCandidates(doc).flatMap(({ family, candidates }) =>
    spread(candidates, PER_FAMILY[family]).map((candidate) => ({
      id: `${family}:${candidate.subject}`,
      family,
      text: candidate.text,
      seeds: candidate.seeds,
      ids: candidate.ids,
      unknown: false,
    })),
  );
  const ghost = 'intent-ghost-feed';
  if (!hasEntry(doc, ghost)) {
    questions.push({
      id: `purpose-problems:${ghost}`,
      family: 'purpose-problems',
      text: `Which problems does intent ${ghost} ultimately serve?`,
      seeds: [ghost],
      ids: [],
      unknown: true,
    });
  }
  return questions;
}
