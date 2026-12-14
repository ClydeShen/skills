import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/intent-modeling/scripts/intent-check.mjs', import.meta.url));
const format = readFileSync(
  new URL('../candidate/intent-modeling/references/intent-format.md', import.meta.url),
  'utf8',
);
const example = JSON.parse(format.match(/```json\n([\s\S]*?)\n```/)[1]);
const dir = mkdtempSync(join(tmpdir(), 'intent-check-'));
let counter = 0;

const write = (content) => {
  const path = join(dir, `intent-${counter++}.json`);
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
};
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const check = (doc, ...extra) => {
  const result = run('check', write(doc), '--today', '2026-02-01', ...extra);
  const lines = result.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
  return {
    status: result.status,
    errors: lines.filter(([kind]) => kind === 'error'),
    warnings: lines.filter(([kind]) => kind === 'warning'),
    ok: lines.find(([kind]) => kind === 'ok'),
  };
};
const mutate = (fn) => {
  const doc = structuredClone(example);
  fn(doc);
  return doc;
};
const failsWith = (doc, pattern) => {
  const result = check(doc);
  assert.equal(result.status, 1, JSON.stringify(result.errors));
  assert.ok(
    result.errors.some((line) => pattern.test(line.join(' '))),
    `no error matching ${pattern}: ${JSON.stringify(result.errors)}`,
  );
};
const warnsWith = (doc, pattern, ...extra) => {
  const result = check(doc, ...extra);
  assert.equal(result.errors.length, 0, JSON.stringify(result.errors));
  assert.ok(
    result.warnings.some((line) => pattern.test(line.join(' '))),
    `no warning matching ${pattern}: ${JSON.stringify(result.warnings)}`,
  );
};

test('the format example passes check', () => {
  const result = check(example);
  assert.equal(result.status, 0);
  assert.deepEqual(result.errors, []);
  assert.match(result.ok[1], /^11 active entries, 0 retired, 0 errors, \d+ warnings$/);
});

test('help prints usage for both commands', () => {
  const result = run('--help');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /check <file>/);
  assert.match(result.stdout, /query <file>/);
  assert.match(result.stdout, /trace <file>/);
});

test('structure errors', () => {
  const invalid = run('check', write('{ nope'));
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /^error\t.*invalid JSON/);
  failsWith(
    mutate((d) => delete d.title),
    /missing required top-level field "title"/,
  );
  failsWith(
    mutate((d) => delete d.intents),
    /missing required top-level field "intents"/,
  );
  failsWith(
    mutate((d) => (d.extra = 1)),
    /unknown top-level key "extra"/,
  );
  failsWith(
    mutate((d) => (d.actors = {})),
    /actors.*must be an array/,
  );
  failsWith(
    mutate((d) => (d.updated = '2026-1-31')),
    /"updated" must be a date/,
  );
});

test('entry field errors', () => {
  failsWith(
    mutate((d) => delete d.actors[0].meaning),
    /missing required field "meaning"/,
  );
  failsWith(
    mutate((d) => delete d.actors[0].basis),
    /missing required field "basis"/,
  );
  failsWith(
    mutate((d) => (d.actors[0].color = 'red')),
    /unknown field "color"/,
  );
  failsWith(
    mutate((d) => (d.actors[0].meaning = '')),
    /"meaning" must be a non-empty string/,
  );
  failsWith(
    mutate((d) => (d.actors[0].status = 'proposed')),
    /"proposed" is allowed only in drafts/,
  );
  failsWith(
    mutate((d) => (d.actors[0].status = 'maybe')),
    /"status" must be one of/,
  );
  failsWith(
    mutate((d) => (d.actors[0].reviewed = 'yesterday')),
    /"reviewed" must be a date/,
  );
  failsWith(
    mutate((d) => (d.intents[0].kind = 'wish')),
    /"kind" must be one of goal, quality/,
  );
  failsWith(
    mutate((d) => (d.intents[0].state = 'done')),
    /"state" must be one of active, achieved/,
  );
  failsWith(
    mutate((d) => (d.assumptions[0].state = 'maybe')),
    /"state" must be one of untested/,
  );
  failsWith(
    mutate((d) => (d.obstacles[0].state = 'closed')),
    /"state" must be one of open, resolved/,
  );
  failsWith(
    mutate((d) => (d.actors = [])),
    /array is empty/,
  );
});

test('source errors', () => {
  failsWith(
    mutate((d) => (d.sources[0].kind = 'rumor')),
    /"kind" must be one of user/,
  );
  failsWith(
    mutate((d) => delete d.sources[0].quote),
    /missing required field "quote"/,
  );
  failsWith(
    mutate((d) => delete d.sources[1].summary),
    /missing required field "summary"/,
  );
  failsWith(
    mutate((d) => (d.sources[0].summary = 'x')),
    /uses "quote", not "summary"/,
  );
  failsWith(
    mutate((d) => (d.sources[0].date = '31-01-2026')),
    /"date" must be a date/,
  );
  failsWith(
    mutate((d) => (d.sources[0].status = 'stated')),
    /unknown field "status"/,
  );
});

test('signal, threshold and boundaries errors', () => {
  failsWith(
    mutate((d) => delete d.intents[0].signal.method),
    /missing required field "method"/,
  );
  failsWith(
    mutate((d) => delete d.intents[0].signal.observe),
    /missing required field "observe"/,
  );
  failsWith(
    mutate((d) => (d.intents[0].kind = 'quality')),
    /quality intent has no threshold/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].boundaries.allows = ['a', 'b'])),
    /exactly one non-empty example/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].boundaries.other = ['a'])),
    /unknown boundaries key "other"/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].boundaries.rejects = [''])),
    /exactly one non-empty example/,
  );
});

const withTradeoff = (precedence) =>
  mutate((d) => {
    d.tradeoffs = [
      {
        id: 'tradeoff-a',
        meaning: 'The two pull against each other.',
        between: ['intent-less-status-work', 'intent-customers-self-check'],
        ...(precedence ? { precedence } : {}),
        status: 'stated',
        basis: ['source-support-talk'],
      },
    ];
  });

test('trade-off errors', () => {
  assert.equal(check(withTradeoff({ first: 'intent-less-status-work', reason: 'Support load first.' })).status, 0);
  assert.equal(check(withTradeoff({ first: 'intent-customers-self-check', reason: 'x' })).status, 0);
  failsWith(withTradeoff({ first: 'actor-customer', reason: 'x' }), /must be one of the "between"/);
  failsWith(
    mutate((d) => {
      d.tradeoffs = withTradeoff().tradeoffs;
      d.tradeoffs[0].between = ['intent-less-status-work', 'intent-less-status-work'];
    }),
    /two distinct intents/,
  );
  failsWith(
    mutate((d) => {
      d.tradeoffs = withTradeoff().tradeoffs;
      d.tradeoffs[0].between = ['intent-less-status-work'];
    }),
    /between must hold 2 IDs/,
  );
});

test('retired entries', () => {
  const retired = (extra) =>
    mutate((d) => {
      d.retired = [
        { id: 'intent-old', meaning: 'Old.', reason: 'Replaced.', basis: ['source-support-talk'], ...extra },
      ];
    });
  assert.equal(check(retired({ replacedBy: 'intent-less-status-work' })).status, 0);
  assert.equal(check(retired({ consider: ['intent-less-status-work', 'actor-customer'] })).status, 0);
  assert.equal(check(retired({})).status, 0, 'an abandoned entry needs no successor');
  failsWith(retired({ replacedBy: 'a', consider: ['b'] }), /at most one of/);
  failsWith(retired({ replacedBy: 'intent-less-status-work', status: 'stated' }), /unknown field "status"/);
  failsWith(retired({ replacedBy: 'intent-missing' }), /does not exist/);
  failsWith(retired({ consider: [] }), /consider must hold 1 to/);
  failsWith(
    mutate((d) => {
      d.retired = retired({ replacedBy: 'intent-less-status-work' }).retired;
      delete d.retired[0].reason;
    }),
    /missing required field "reason"/,
  );
});

test('retired IDs cannot be referenced or reused', () => {
  failsWith(
    mutate((d) => {
      d.retired = [
        {
          id: 'intent-old',
          meaning: 'Old.',
          reason: 'Gone.',
          basis: ['source-support-talk'],
          replacedBy: 'intent-less-status-work',
        },
      ];
      d.intents[1].contributesTo[0].intent = 'intent-old';
    }),
    /refers to retired ID "intent-old"/,
  );
  failsWith(
    mutate((d) => {
      d.retired = [
        {
          id: 'intent-less-status-work',
          meaning: 'Old.',
          reason: 'Gone.',
          basis: ['source-support-talk'],
          replacedBy: 'actor-customer',
        },
      ];
    }),
    /duplicate ID "intent-less-status-work"/,
  );
});

test('IDs are unique across arrays', () => {
  failsWith(
    mutate((d) => (d.actors[1].id = 'source-support-talk')),
    /duplicate ID/,
  );
});

test('references must resolve to the right array', () => {
  failsWith(
    mutate((d) => (d.actors[0].basis = ['nope'])),
    /basis "nope" does not exist/,
  );
  failsWith(
    mutate((d) => (d.actors[0].basis = ['actor-support'])),
    /basis "actor-support" is in actors, expected sources/,
  );
  failsWith(
    mutate((d) => (d.problems[0].actor = 'intent-less-status-work')),
    /expected actors/,
  );
  failsWith(
    mutate((d) => (d.intents[1].actor = 'nope')),
    /actor "nope" does not exist/,
  );
  failsWith(
    mutate((d) => (d.intents[0].addresses = ['actor-support'])),
    /expected problems/,
  );
  failsWith(
    mutate((d) => (d.intents[1].contributesTo[0].intent = 'actor-support')),
    /expected intents/,
  );
  failsWith(
    mutate((d) => (d.intents[1].contributesTo[0].assumptions = ['nope'])),
    /does not exist/,
  );
  failsWith(
    mutate((d) => (d.intents[1].assumptions = ['actor-support'])),
    /expected assumptions/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].appliesTo = ['actor-support'])),
    /expected intents/,
  );
  failsWith(
    mutate((d) => (d.obstacles[0].obstructs = ['constraint-no-address-to-strangers'])),
    /expected intents/,
  );
  failsWith(
    mutate((d) => (d.obstacles[0].resolvedBy = ['actor-support'])),
    /expected intents or constraints/,
  );
  assert.equal(check(mutate((d) => (d.obstacles[0].resolvedBy = ['constraint-no-address-to-strangers']))).status, 0);
});

test('contributesTo has no cycle and no self-link', () => {
  failsWith(
    mutate((d) => {
      d.intents[0].contributesTo = [
        { intent: 'intent-customers-self-check', status: 'stated', basis: ['source-support-talk'] },
      ];
    }),
    /cycle: intent-less-status-work -> intent-customers-self-check -> intent-less-status-work|cycle: intent-customers-self-check -> intent-less-status-work -> intent-customers-self-check/,
  );
  failsWith(
    mutate((d) => {
      d.intents[0].contributesTo = [
        { intent: 'intent-less-status-work', status: 'stated', basis: ['source-support-talk'] },
      ];
    }),
    /links to itself/,
  );
});

test('warnings', () => {
  warnsWith(
    mutate((d) => d.actors.push({ id: 'actor-x', meaning: 'X.', status: 'stated', basis: ['source-support-talk'] })),
    /actors\/actor-x nothing references/,
  );
  warnsWith(example, /intent-customers-self-check cannot be verified: no achievement signal/);
  warnsWith(
    mutate((d) => delete d.intents[0].signal.threshold),
    /observable but needs judgment/,
  );
  warnsWith(
    mutate((d) => (d.assumptions[0].state = 'broken')),
    /relies on broken assumption "assumption-status-trusted"/,
  );
  warnsWith(
    mutate((d) => (d.intents[0].state = 'achieved')),
    /open obstacle on achieved intent "intent-less-status-work"/,
  );
  warnsWith(example, /stale: last confirmed or sourced 2026-01-31/, '--today', '2026-12-01', '--stale-days', '10');
  assert.equal(
    check(
      mutate((d) => {
        for (const entry of [
          ...d.actors,
          ...d.problems,
          ...d.intents,
          ...d.assumptions,
          ...d.constraints,
          ...d.exclusions,
          ...d.obstacles,
        ]) {
          entry.reviewed = '2026-11-30';
        }
      }),
      '--today',
      '2026-12-01',
      '--stale-days',
      '10',
    ).warnings.filter((line) => /stale/.test(line[2])).length,
    0,
  );
  warnsWith(example, /exceed the budget of 3/, '--budget', '3');
});

test('an intent without a problem or a contribution link is isolated', () => {
  const isolated = (fn) =>
    check(mutate(fn))
      .warnings.filter((line) => /^isolated:/.test(line[2]))
      .map((line) => line[1]);
  assert.deepEqual(
    isolated(() => {}),
    [],
  );
  // The linked goal loses its problem but stays exempt, because another intent contributes to it.
  assert.deepEqual(
    isolated((d) => delete d.intents[0].addresses),
    [],
  );
  assert.deepEqual(
    isolated((d) => delete d.intents[1].contributesTo),
    ['intents/intent-customers-self-check'],
  );
  assert.equal(check(mutate((d) => delete d.intents[1].contributesTo)).status, 0);
});

const query = (...terms) => {
  const result = run('query', write(example), ...terms);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};
const idsOf = (result, name) => (result[name] ?? []).map(({ id }) => id);

test('query returns the connected subgraph of an intent', () => {
  const result = query('intent-customers-self-check');
  assert.deepEqual(idsOf(result, 'intents').sort(), ['intent-customers-self-check', 'intent-less-status-work']);
  assert.deepEqual(idsOf(result, 'assumptions'), ['assumption-status-trusted']);
  assert.deepEqual(idsOf(result, 'obstacles'), ['obstacle-late-orders']);
  assert.deepEqual(idsOf(result, 'constraints').sort(), [
    'constraint-gateway-https',
    'constraint-no-address-to-strangers',
    'constraint-status-links-https',
  ]);
  assert.deepEqual(idsOf(result, 'exclusions'), ['exclusion-live-chat']);
  assert.ok(idsOf(result, 'actors').includes('actor-customer'));
  assert.ok(idsOf(result, 'problems').includes('problem-status-questions'));
  assert.ok(idsOf(result, 'sources').includes('source-support-talk'));
  assert.equal(result.retired, undefined);
});

test('query by keyword and retired entries', () => {
  const result = query('FEWER');
  assert.ok(idsOf(result, 'intents').includes('intent-less-status-work'));
  assert.ok(idsOf(result, 'intents').includes('intent-customers-self-check'));
  const doc = mutate((d) => {
    d.retired = [
      {
        id: 'intent-old',
        meaning: 'Old.',
        reason: 'Gone.',
        basis: ['source-support-talk'],
        consider: ['actor-customer'],
      },
    ];
  });
  const withRetired = JSON.parse(run('query', write(doc), 'zzz-no-match').stdout);
  assert.deepEqual(withRetired.retired, [
    { id: 'intent-old', meaning: 'Old.', reason: 'Gone.', consider: ['actor-customer'] },
  ]);
  assert.deepEqual(idsOf(withRetired, 'exclusions'), ['exclusion-live-chat']);
  assert.equal(withRetired.intents, undefined);
});

test('query exits 1 on invalid JSON', () => {
  const result = run('query', write('{ nope'), 'x');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /^error\t/);
});

const derivedIndex = (doc) => doc.constraints.findIndex((c) => c.id === 'constraint-status-links-https');

test('a constraint has exactly one of origin or derivedFrom', () => {
  failsWith(
    mutate((d) => delete d.constraints[0].origin),
    /exactly one of "origin" .* or "derivedFrom"/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].derivedFrom = ['constraint-gateway-https'])),
    /exactly one of "origin"/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].origin = { kind: 'team' })),
    /"kind" must be one of component, external, decision/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].origin = { kind: 'component' })),
    /origin of kind component needs a "name"/,
  );
  failsWith(
    mutate((d) => (d.constraints[0].origin = { kind: 'decision', owner: 'Ann' })),
    /unknown field "owner"/,
  );
});

test('derivedFrom references resolve, and form no cycle', () => {
  failsWith(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = [])),
    /"derivedFrom" must be a non-empty array/,
  );
  failsWith(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['constraint-missing'])),
    /derivedFrom "constraint-missing" does not exist/,
  );
  failsWith(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['actor-customer'])),
    /is in actors, expected constraints or intents/,
  );
  failsWith(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['constraint-status-links-https'])),
    /derivedFrom links to itself/,
  );
  failsWith(
    mutate((d) => {
      const gateway = d.constraints.find((c) => c.id === 'constraint-gateway-https');
      delete gateway.origin;
      gateway.derivedFrom = ['constraint-status-links-https'];
    }),
    /derivedFrom cycle/,
  );
  const fromIntent = check(mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['intent-less-status-work'])));
  assert.equal(fromIntent.status, 0, JSON.stringify(fromIntent.errors));
});

test('derivedFrom warns on a retired upstream and a missing code file', () => {
  warnsWith(
    mutate((d) => {
      const gateway = d.constraints.find((c) => c.id === 'constraint-gateway-https');
      d.constraints = d.constraints.filter((c) => c !== gateway);
      d.retired = [
        { id: gateway.id, meaning: gateway.meaning, reason: 'The gateway was replaced.', basis: gateway.basis },
      ];
    }),
    /derives from retired "constraint-gateway-https"/,
  );
  warnsWith(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['db/schema.sql#orders.number'])),
    /db\/schema.sql does not exist/,
  );
  const project = mkdtempSync(join(tmpdir(), 'intent-root-'));
  mkdirSync(join(project, 'db'));
  writeFileSync(join(project, 'db', 'schema.sql'), 'create table orders (number varchar(20));');
  const found = check(
    mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['db/schema.sql#orders.number'])),
    '--root',
    project,
  );
  assert.equal(found.status, 0, JSON.stringify(found.errors));
  assert.equal(found.warnings.filter((line) => /does not exist/.test(line[2])).length, 0);
});

const registryText = [
  '# Registry',
  '',
  '## R-0001: Status link scheme',
  '',
  '- Enforced by: `lint rule no-http-links`',
  '- Derived from: `constraint-status-links-https`',
  '',
  '## R-0002: Old rule',
  '',
  '- Derived from: none',
  '',
  '## Removed',
  '',
  '- R-0003 old check: removed 2026-01-01; replaced; return when needed',
  '',
].join('\n');

const withRegistry = (doc) => {
  const folder = mkdtempSync(join(tmpdir(), 'intent-registry-'));
  const intentFile = join(folder, 'INTENT.json');
  writeFileSync(intentFile, JSON.stringify(doc));
  writeFileSync(join(folder, 'registry.md'), registryText);
  return intentFile;
};
const lines = (result) =>
  result.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));

test('derivedFrom checks registry IDs against registry.md beside INTENT', () => {
  const missing = run(
    'check',
    withRegistry(mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['R-0009']))),
    '--today',
    '2026-02-01',
  );
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /derivedFrom "R-0009" is not in/);
  const removed = run(
    'check',
    withRegistry(mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['R-0003']))),
    '--today',
    '2026-02-01',
  );
  assert.equal(removed.status, 0, removed.stdout);
  assert.match(removed.stdout, /derives from removed registry entry "R-0003"/);
  const ok = run(
    'check',
    write(mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['R-0009']))),
    '--today',
    '2026-02-01',
  );
  assert.equal(ok.status, 0, 'without a registry, R- IDs are not checked');
});

test('trace lists the root rule upstream and every dependent rule downstream', () => {
  const intentFile = withRegistry(example);
  const down = lines(run('trace', intentFile, 'constraint-gateway-https'));
  assert.deepEqual(
    down.filter(([kind]) => kind === 'derived').map(([, id, chain]) => [id, chain]),
    [
      ['constraint-status-links-https', 'constraint-gateway-https <- constraint-status-links-https'],
      ['R-0001', 'constraint-gateway-https <- constraint-status-links-https <- R-0001'],
    ],
  );
  const up = lines(run('trace', intentFile, 'R-0001'));
  assert.deepEqual(
    up.filter(([kind]) => kind === 'upstream').map(([, ref, text]) => `${ref} ${text}`),
    [
      'R-0001 derives from constraint-status-links-https',
      'constraint-status-links-https derives from constraint-gateway-https',
      'constraint-gateway-https origin component api-gateway',
    ],
  );
  assert.deepEqual(up.at(-1), ['ok', '3 upstream, 0 derived']);
  const code = lines(
    run(
      'trace',
      write(mutate((d) => (d.constraints[derivedIndex(d)].derivedFrom = ['db/schema.sql#orders.number']))),
      'db/schema.sql',
    ),
  );
  assert.deepEqual(
    code.filter(([kind]) => kind === 'derived').map(([, id]) => id),
    ['constraint-status-links-https'],
  );
});

test('query adds the derivation neighbours of a matched constraint', () => {
  const doc = mutate((d) => {
    d.intents.push({
      id: 'intent-links-open',
      kind: 'quality',
      meaning: 'Customers open status links without warnings.',
      state: 'active',
      status: 'stated',
      basis: ['source-platform-rule'],
    });
    for (const c of d.constraints) c.appliesTo = ['intent-less-status-work'];
    d.constraints.find((c) => c.id === 'constraint-status-links-https').appliesTo = ['intent-links-open'];
  });
  // Only the derived rule applies to the queried intent; its root comes along through derivedFrom.
  const result = JSON.parse(run('query', write(doc), 'intent-links-open').stdout);
  assert.deepEqual(idsOf(result, 'constraints').sort(), ['constraint-gateway-https', 'constraint-status-links-https']);
});

const base = (extra) => ({ status: 'stated', basis: ['source-support-talk'], ...extra });
const pathsDoc = () => ({
  id: 'paths',
  title: 'Paths',
  updated: '2026-02-01',
  sources: example.sources.slice(0, 1),
  actors: [base({ id: 'actor-a', meaning: 'A.' }), base({ id: 'actor-b', meaning: 'B.' })],
  problems: [base({ id: 'problem-p', meaning: 'P.', actor: 'actor-a' })],
  intents: [
    base({ id: 'intent-s', kind: 'goal', meaning: 'S.', state: 'active', contributesTo: [{ intent: 'intent-m' }] }),
    base({
      id: 'intent-m',
      kind: 'goal',
      meaning: 'M.',
      state: 'active',
      assumptions: ['assumption-held'],
      contributesTo: [{ intent: 'intent-t', assumptions: ['assumption-link'] }],
    }),
    base({
      id: 'intent-t',
      kind: 'goal',
      meaning: 'T.',
      state: 'achieved',
      addresses: ['problem-p'],
      actor: 'actor-b',
    }),
    base({ id: 'intent-x', kind: 'quality', meaning: 'X.', state: 'active' }),
  ],
  assumptions: [
    base({ id: 'assumption-link', meaning: 'L.', state: 'untested' }),
    base({ id: 'assumption-held', meaning: 'H.', state: 'broken' }),
  ],
  constraints: [
    base({ id: 'constraint-root', meaning: 'R.', origin: { kind: 'component', name: 'api-gateway' } }),
    base({ id: 'constraint-d', meaning: 'D.', derivedFrom: ['constraint-root'], appliesTo: ['intent-m'] }),
    base({ id: 'constraint-all', meaning: 'All.', origin: { kind: 'decision' } }),
  ],
  exclusions: [base({ id: 'exclusion-e', meaning: 'E.', reason: 'No.' })],
  tradeoffs: [
    base({ id: 'tradeoff-open', meaning: 'O.', between: ['intent-t', 'intent-x'] }),
    base({
      id: 'tradeoff-decided',
      meaning: 'D.',
      between: ['intent-m', 'intent-x'],
      precedence: { first: 'intent-m', reason: 'Because.' },
    }),
  ],
  obstacles: [base({ id: 'obstacle-o', meaning: 'O.', obstructs: ['intent-t'], state: 'open' })],
});
const pathsOf = (doc, ...terms) => {
  const result = run('query', write(doc), ...terms);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).paths;
};

test('query paths go up through contributesTo chains to problems and actors', () => {
  const { up } = pathsOf(pathsDoc(), 'intent-s');
  assert.deepEqual(up, [
    'intent-s -contributesTo-> intent-m -contributesTo-> intent-t [achieved]',
    'intent-t [achieved] -actor-> actor-b',
    'intent-t [achieved] -addresses-> problem-p -actor-> actor-a',
  ]);
});

test('query paths find anchors from every kind of entry', () => {
  const doc = pathsDoc();
  const upOf = (id) => pathsOf(doc, id).up.join('\n');
  assert.match(upOf('problem-p'), /intent-t \[achieved\] -addresses-> problem-p/);
  assert.match(upOf('actor-a'), /intent-t \[achieved\] -addresses-> problem-p/);
  assert.match(upOf('actor-b'), /intent-t \[achieved\] -actor-> actor-b/);
  assert.match(upOf('assumption-link'), /intent-m -contributesTo-> intent-t/);
  assert.match(upOf('assumption-held'), /intent-m -contributesTo-> intent-t/);
  assert.match(upOf('obstacle-o'), /intent-t \[achieved\] -actor-> actor-b/);
  assert.match(upOf('constraint-d'), /intent-m -contributesTo-> intent-t/);
  assert.match(upOf('tradeoff-open'), /intent-t \[achieved\] -actor-> actor-b/);
  assert.deepEqual(pathsOf(doc, 'exclusion-e').up, []);
});

test('query paths list the limits that hold for the whole chain', () => {
  const { sideways } = pathsOf(pathsDoc(), 'intent-s');
  assert.deepEqual(sideways, [
    'constraint-all [applies everywhere] (origin decision)',
    'constraint-d -appliesTo-> intent-m (derivedFrom constraint-root)',
    'constraint-root [applies everywhere] (origin component api-gateway)',
    'exclusion-e [excluded]',
    'tradeoff-decided -between-> intent-m, intent-x [precedence intent-m]',
    'tradeoff-open -between-> intent-t, intent-x [no precedence]',
  ]);
});

test('query paths list dependents, assumptions, obstacles and derived rules downward', () => {
  const { down } = pathsOf(pathsDoc(), 'intent-m');
  assert.deepEqual(down, [
    'constraint-root <-derivedFrom- constraint-d',
    'intent-m -assumes-> assumption-held [broken]',
    'intent-m -contributesTo-> intent-t -assumes-> assumption-link [untested]',
    'intent-s -contributesTo-> intent-m',
    'obstacle-o [open] -obstructs-> intent-t',
  ]);
});

test('query paths for a constraint without appliesTo still give its rule paths', () => {
  const doc = pathsDoc();
  doc.constraints[0].appliesTo = undefined;
  const paths = pathsOf(doc, 'constraint-root');
  assert.deepEqual(paths.up, []);
  assert.deepEqual(paths.down, ['constraint-root <-derivedFrom- constraint-d']);
  assert.ok(paths.sideways.includes('constraint-root [applies everywhere] (origin component api-gateway)'));
});

test('query paths follow a derivedFrom chain through registry entries', () => {
  const doc = mutate((d) => {
    d.constraints.find((c) => c.id === 'constraint-status-links-https').appliesTo = ['intent-less-status-work'];
  });
  const result = run('query', withRegistry(doc), 'constraint-gateway-https');
  const { down } = JSON.parse(result.stdout).paths;
  assert.deepEqual(down, [
    'constraint-gateway-https <-derivedFrom- constraint-status-links-https <-derivedFrom- R-0001',
  ]);
});

test('query keeps its existing keys and adds paths', () => {
  const result = query('intent-customers-self-check');
  assert.deepEqual(Object.keys(result), [
    'sources',
    'actors',
    'problems',
    'intents',
    'assumptions',
    'constraints',
    'exclusions',
    'obstacles',
    'paths',
  ]);
  assert.deepEqual(Object.keys(result.paths), ['up', 'sideways', 'down']);
});
