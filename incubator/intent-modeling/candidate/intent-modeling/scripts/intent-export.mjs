#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const HELP = [
  'Usage:',
  '  node intent-export.mjs <INTENT file> [--out <file>]',
  '  node intent-export.mjs --help',
  '',
  'Exports an INTENT JSON file (see references/intent-format.md) as a Turtle (RDF 1.1) snapshot.',
  'Writes to --out when given, else to <system temp dir>/<INTENT file name>.ttl, replacing an older',
  'snapshot, and prints the absolute output path. Output is deterministic: it follows the array order',
  'of the file and holds no timestamps. It does not validate the model (use intent-check.mjs check);',
  'it exports what is there and skips entries that are not objects.',
  'Exit codes: 1 for a missing or unreadable file or invalid JSON, 2 for wrong usage.',
].join('\n');

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
const { values, positionals } = parsed;
if (values.help) {
  console.log(HELP);
  process.exit(0);
}
if (positionals.length !== 1) {
  console.error(HELP);
  process.exit(2);
}

let doc;
try {
  doc = JSON.parse(readFileSync(positionals[0], 'utf8'));
} catch (error) {
  console.error(`Cannot read ${positionals[0]}: ${error.message}`);
  process.exit(1);
}
if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
  console.error(`Cannot export ${positionals[0]}: the top level is not a JSON object`);
  process.exit(1);
}

const ARRAYS = [
  'sources',
  'actors',
  'problems',
  'intents',
  'assumptions',
  'constraints',
  'exclusions',
  'tradeoffs',
  'obstacles',
  'retired',
];
const CLASSES = {
  sources: 'Source',
  actors: 'Actor',
  problems: 'Problem',
  intents: 'Intent',
  assumptions: 'Assumption',
  constraints: 'Constraint',
  exclusions: 'Exclusion',
  tradeoffs: 'Tradeoff',
  obstacles: 'Obstacle',
  retired: 'RetiredEntry',
};
const OBJECT_PROPERTIES = [
  ['actor', null, 'Actor'],
  ['addresses', 'Intent', 'Problem'],
  ['contributesTo', 'Intent', 'Intent'],
  ['hasContribution', 'Intent', 'Contribution'],
  ['target', 'Contribution', 'Intent'],
  ['reliesOn', null, 'Assumption'],
  ['obstructs', 'Obstacle', 'Intent'],
  ['resolvedBy', 'Obstacle', null],
  ['appliesTo', 'Constraint', 'Intent'],
  ['derivedFrom', 'Constraint', null],
  ['between', 'Tradeoff', 'Intent'],
  ['precedenceFirst', 'Tradeoff', 'Intent'],
  ['replacedBy', 'RetiredEntry', null],
  ['consider', 'RetiredEntry', null],
];
const DATATYPE_PROPERTIES = [
  'status',
  'reviewed',
  'sourceKind',
  'quote',
  'summary',
  'translatedFrom',
  'state',
  'evidence',
  'signalObserve',
  'signalMethod',
  'signalThreshold',
  'allows',
  'rejects',
  'originKind',
  'originName',
  'derivedFromRef',
  'reason',
  'predicate',
  'request',
  'precedenceReason',
];

const docId = typeof doc.id === 'string' && doc.id ? doc.id : 'model';
const modelBase = `urn:intent-modeling:model:${encodeURIComponent(docId)}`;
const LOCAL_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*[A-Za-z0-9_-]$|^[A-Za-z_]$/;
const ESCAPES = { '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r', '\t': '\\t' };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const iri = (id) => (LOCAL_NAME.test(id) ? `:${id}` : `<${modelBase}:${encodeURIComponent(id)}>`);
const str = (value) => `"${String(value).replace(/[\\"\n\r\t]/g, (char) => ESCAPES[char])}"`;
const date = (value) => (DATE.test(String(value)) ? `${str(value)}^^xsd:date` : str(value));
const words = (name) => name.replace(/([A-Z])/g, ' $1').toLowerCase();
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const list = (value) => (Array.isArray(value) ? value : []);
const texts = (value) => list(value).filter((item) => typeof item === 'string');

const entries = ARRAYS.map((name) => [
  name,
  list(doc[name]).filter((entry) => isObject(entry) && typeof entry.id === 'string'),
]);
const entryIds = new Set(entries.flatMap(([, items]) => items.map((entry) => entry.id)));

const block = (subject, pairs) => {
  const lines = pairs.map(
    ([predicate, object], index) => `    ${predicate} ${object} ${index === pairs.length - 1 ? '.' : ';'}`,
  );
  return `${subject}\n${lines.join('\n')}`;
};
const refs = (predicate, ids) => texts(ids).map((id) => [predicate, iri(id)]);
const literals = (predicate, values) => texts(values).map((value) => [predicate, str(value)]);
const optional = (predicate, value, format = str) => (typeof value === 'string' ? [[predicate, format(value)]] : []);
const boundaries = (value) =>
  isObject(value) ? [...literals('im:allows', value.allows), ...literals('im:rejects', value.rejects)] : [];
const common = (entry, label) => [
  ...optional('rdfs:label', label),
  ...optional('im:status', entry.status),
  ...refs('prov:wasDerivedFrom', entry.basis),
  ...optional('im:reviewed', entry.reviewed, date),
];

const vocabulary = [
  ...Object.values(CLASSES)
    .concat('Contribution')
    .flatMap((name) => {
      const pairs = [
        ['a', 'owl:Class'],
        ['rdfs:label', str(words(name))],
      ];
      return [block(`im:${name}`, pairs)];
    }),
];
for (const name of ['Goal', 'Quality']) {
  vocabulary.push(
    block(`im:${name}`, [
      ['a', 'owl:Class'],
      ['rdfs:label', str(name.toLowerCase())],
      ['rdfs:subClassOf', 'im:Intent'],
    ]),
  );
}
for (const [name, domain, range] of OBJECT_PROPERTIES) {
  const pairs = [
    ['a', 'owl:ObjectProperty'],
    ['rdfs:label', str(words(name))],
  ];
  if (domain) pairs.push(['rdfs:domain', `im:${domain}`]);
  if (range) pairs.push(['rdfs:range', `im:${range}`]);
  vocabulary.push(block(`im:${name}`, pairs));
}
for (const name of DATATYPE_PROPERTIES) {
  vocabulary.push(
    block(`im:${name}`, [
      ['a', 'owl:DatatypeProperty'],
      ['rdfs:label', str(words(name))],
    ]),
  );
}

const exporters = {
  sources: (entry) => [
    ...common(entry, entry.id),
    ...optional('dcterms:date', entry.date, date),
    ...optional('im:sourceKind', entry.kind),
    ...optional('im:quote', entry.quote),
    ...optional('im:summary', entry.summary),
    ...optional('im:translatedFrom', entry.translatedFrom),
  ],
  actors: (entry) => common(entry, entry.meaning),
  problems: (entry) => [...common(entry, entry.meaning), ...refs('im:actor', [entry.actor])],
  intents: (entry) => {
    const signal = isObject(entry.signal) ? entry.signal : {};
    return [
      ...common(entry, entry.meaning),
      ...optional('im:state', entry.state),
      ...refs('im:actor', [entry.actor]),
      ...refs('im:addresses', entry.addresses),
      ...refs('im:reliesOn', entry.assumptions),
      ...optional('im:signalObserve', signal.observe),
      ...optional('im:signalMethod', signal.method),
      ...optional('im:signalThreshold', signal.threshold),
      ...boundaries(entry.boundaries),
      ...list(entry.contributesTo)
        .filter((item) => isObject(item) && typeof item.intent === 'string')
        .flatMap((item) => [
          ['im:contributesTo', iri(item.intent)],
          ['im:hasContribution', iri(`${entry.id}--contributes--${item.intent}`)],
        ]),
    ];
  },
  assumptions: (entry) => [
    ...common(entry, entry.meaning),
    ...optional('im:state', entry.state),
    ...optional('im:evidence', entry.evidence),
  ],
  constraints: (entry) => {
    const origin = isObject(entry.origin) ? entry.origin : {};
    const derived = texts(entry.derivedFrom);
    return [
      ...common(entry, entry.meaning),
      ...optional('im:originKind', origin.kind),
      ...optional('im:originName', origin.name),
      ...derived.filter((id) => entryIds.has(id)).map((id) => ['im:derivedFrom', iri(id)]),
      ...literals(
        'im:derivedFromRef',
        derived.filter((id) => !entryIds.has(id)),
      ),
      ...refs('im:appliesTo', entry.appliesTo),
      ...optional('im:reason', entry.reason),
      ...boundaries(entry.boundaries),
      ...optional('im:predicate', entry.predicate),
    ];
  },
  exclusions: (entry) => [
    ...common(entry, entry.meaning),
    ...optional('im:reason', entry.reason),
    ...literals('im:request', entry.requests),
  ],
  tradeoffs: (entry) => {
    const precedence = isObject(entry.precedence) ? entry.precedence : {};
    return [
      ...common(entry, entry.meaning),
      ...refs('im:between', entry.between),
      ...refs('im:precedenceFirst', [precedence.first]),
      ...optional('im:precedenceReason', precedence.reason),
    ];
  },
  obstacles: (entry) => [
    ...common(entry, entry.meaning),
    ...refs('im:obstructs', entry.obstructs),
    ...optional('im:state', entry.state),
    ...refs('im:resolvedBy', entry.resolvedBy),
  ],
  retired: (entry) => [
    ...common(entry, entry.meaning),
    ...optional('im:reason', entry.reason),
    ...refs('im:replacedBy', [entry.replacedBy]),
    ...refs('im:consider', entry.consider),
  ],
};

const abox = [];
for (const [name, items] of entries) {
  for (const entry of items) {
    const classes =
      name === 'intents' ? `im:Intent , ${entry.kind === 'quality' ? 'im:Quality' : 'im:Goal'}` : `im:${CLASSES[name]}`;
    abox.push(block(iri(entry.id), [['a', classes], ...exporters[name](entry)]));
    if (name !== 'intents') continue;
    for (const item of list(entry.contributesTo)) {
      if (!isObject(item) || typeof item.intent !== 'string') continue;
      abox.push(
        block(iri(`${entry.id}--contributes--${item.intent}`), [
          ['a', 'im:Contribution'],
          ['im:target', iri(item.intent)],
          ...optional('im:status', item.status),
          ...refs('im:reliesOn', item.assumptions),
          ...refs('prov:wasDerivedFrom', item.basis),
        ]),
      );
    }
  }
}

const header = [
  ['a', 'owl:Ontology'],
  ...optional('dcterms:title', doc.title),
  ...optional('dcterms:modified', doc.updated, date),
];
const prefixes = [
  ['rdf', 'http://www.w3.org/1999/02/22-rdf-syntax-ns#'],
  ['rdfs', 'http://www.w3.org/2000/01/rdf-schema#'],
  ['owl', 'http://www.w3.org/2002/07/owl#'],
  ['xsd', 'http://www.w3.org/2001/XMLSchema#'],
  ['prov', 'http://www.w3.org/ns/prov#'],
  ['dcterms', 'http://purl.org/dc/terms/'],
  ['im', 'urn:intent-modeling:vocab:'],
  ['', `${modelBase}:`],
].map(([prefix, uri]) => `@prefix ${prefix}: <${uri}> .`);

const output = `${[prefixes.join('\n'), block(`<${modelBase}>`, header), ...vocabulary, ...abox].join('\n\n')}\n`;

const target = resolve(values.out ?? join(tmpdir(), `${basename(positionals[0], extname(positionals[0]))}.ttl`));
try {
  writeFileSync(target, output);
} catch (error) {
  console.error(`Cannot write ${target}: ${error.message}`);
  process.exit(1);
}
console.log(target);
