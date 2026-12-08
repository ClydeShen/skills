import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
  assert.match(result.ok[1], /^9 active entries, 0 retired, 0 errors, \d+ warnings$/);
});

test('help prints usage for both commands', () => {
  const result = run('--help');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /check <file>/);
  assert.match(result.stdout, /query <file>/);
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
    /"kind" must be one of owner/,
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
  assert.deepEqual(idsOf(result, 'constraints'), ['constraint-no-address-to-strangers']);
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
