import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../candidate/homeostat/assets/loop-check.mjs', import.meta.url));

const lesson = (id, over = {}) => {
  const fields = {
    Class: `class-${id.toLowerCase()}`,
    State: 'candidate',
    Signal: 'user-correction',
    Evidence: '2026-12-01 src/a.ts',
    Cause: 'not confirmed',
    Prevention: 'none',
    ...over,
  };
  const body = Object.entries(fields).map(([name, value]) => `- ${name}: ${value}`);
  return `## ${id}: Title\n\n${body.join('\n')}\n`;
};

const entry = (id, over = {}) => {
  const fields = {
    'Enforced by': 'eslint no-inline-comments',
    Level: 'lint',
    Reason: 'Comments drift',
    Origin: 'decision 2026-12-01',
    'Removal effect': 'Comments return',
    Proof: '2026-12-05 red-green',
    Effective: '2026-12-05',
    'Review by': '2027-06-05',
    Exceptions: 'none',
    ...over,
  };
  const body = Object.entries(fields)
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `- ${name}: ${value}`);
  return `## ${id}: Title\n\n${body.join('\n')}\n`;
};

const policies = (...lines) => `# Registry\n\n## Policies\n\n${lines.map((line) => `- ${line}`).join('\n')}\n\n`;

function inProject({ lessons, registry }, check) {
  const folder = mkdtempSync(join(tmpdir(), 'loop-check-'));
  try {
    mkdirSync(join(folder, 'harness'));
    if (lessons !== undefined) writeFileSync(join(folder, 'harness', 'lessons.md'), lessons);
    if (registry !== undefined) writeFileSync(join(folder, 'harness', 'registry.md'), registry);
    const run = (...args) => {
      const result = spawnSync(process.execPath, [script, '--root', folder, '--today', '2026-12-05', ...args], {
        encoding: 'utf8',
      });
      return {
        status: result.status,
        lines: result.stdout
          .trim()
          .split('\n')
          .map((line) => line.split('\t')),
      };
    };
    check(run);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const errorsOf = (result) => result.lines.filter((line) => line[0] === 'error');
const signalsOf = (result) => result.lines.filter((line) => line[0] === 'signal');
const expectError = (files, where, pattern) =>
  inProject(files, (run) => {
    const result = run();
    assert.equal(result.status, 1);
    assert.ok(
      errorsOf(result).some((line) => line[1] === where && pattern.test(line[2])),
      JSON.stringify(result.lines),
    );
  });

test('valid files pass with an ok line', () =>
  inProject(
    {
      lessons: lesson('L-0001', { State: 'strong', Prevention: 'R-0001' }),
      registry: policies('Recurrence threshold: 2') + entry('R-0001', { Origin: 'L-0001' }),
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(result.lines, [['ok', '1 lessons, 1 entries, 0 errors, 0 signals']]);
    },
  ));

test('missing files are empty and pass', () =>
  inProject({}, (run) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.deepEqual(result.lines, [['ok', '0 lessons, 0 entries, 0 errors, 0 signals']]);
  }));

test('the default root is the current directory', () =>
  inProject({ lessons: lesson('L-0001') }, () => {
    const folder = mkdtempSync(join(tmpdir(), 'loop-check-cwd-'));
    try {
      const result = spawnSync(process.execPath, [script], { cwd: folder, encoding: 'utf8' });
      assert.equal(result.status, 0);
      assert.match(result.stdout, /^ok\t0 lessons/);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }));

test('a duplicate ID is an error', () =>
  expectError({ lessons: lesson('L-0001') + lesson('L-0001', { Class: 'other' }) }, 'L-0001', /duplicate/));

test('a malformed ID is an error', () => expectError({ lessons: lesson('L-12') }, 'L-12: Title', /malformed/));

test('a missing required field is an error', () =>
  expectError({ lessons: lesson('L-0001', { Cause: '' }) }, 'L-0001', /missing field Cause/));

test('an invalid State is an error', () =>
  expectError({ lessons: lesson('L-0001', { State: 'done' }) }, 'L-0001', /invalid State/));

test('an invalid Level is an error', () =>
  expectError({ registry: entry('R-0001', { Level: 'magic' }) }, 'R-0001', /invalid Level/));

test('an invalid policy value is an error', () => {
  expectError({ registry: policies('Recurrence threshold: many') }, 'registry.md', /Recurrence threshold/);
  expectError({ registry: policies('Registry budget: lots') }, 'registry.md', /Registry budget/);
  expectError({ registry: policies('Comment policy: loud') }, 'registry.md', /Comment policy/);
  expectError({ registry: policies('Lint severity policy: warn') }, 'registry.md', /Lint severity policy/);
});

test('a malformed date is an error', () => {
  expectError({ lessons: lesson('L-0001', { Evidence: '2026-13-40 src/a.ts' }) }, 'L-0001', /malformed date/);
  expectError({ registry: entry('R-0001', { 'Review by': 'soon' }) }, 'R-0001', /malformed date in Review by/);
});

test('a missing or malformed Effective is an error', () => {
  expectError({ registry: entry('R-0001', { Effective: null }) }, 'R-0001', /missing field Effective/);
  expectError({ registry: entry('R-0001', { Effective: 'today' }) }, 'R-0001', /malformed date in Effective/);
});

test('strong without a registry ID in Prevention is an error', () =>
  expectError({ lessons: lesson('L-0001', { State: 'strong' }) }, 'L-0001', /strong needs/));

test('a Prevention or Origin ID that does not exist is an error', () => {
  expectError({ lessons: lesson('L-0001', { Prevention: 'R-0009' }) }, 'L-0001', /missing entry R-0009/);
  expectError({ registry: entry('R-0001', { Origin: 'L-0009' }) }, 'R-0001', /missing lesson L-0009/);
});

test('two open lessons with one Class are an error, but a closed one is fine', () => {
  expectError(
    { lessons: lesson('L-0001', { Class: 'same' }) + lesson('L-0002', { Class: 'same', State: 'recurring' }) },
    'L-0002',
    /also open in L-0001/,
  );
  inProject(
    {
      lessons:
        lesson('L-0001', { Class: 'same', State: 'accepted', Cause: 'one-off; accepted: owner accepts risk' }) +
        lesson('L-0002', { Class: 'same' }),
    },
    (run) => assert.equal(run().status, 0),
  );
});

test('text and review levels need Interim for', () => {
  expectError({ registry: entry('R-0001', { Level: 'text' }) }, 'R-0001', /needs Interim for/);
  expectError({ registry: entry('R-0001', { Level: 'review' }) }, 'R-0001', /needs Interim for/);
  inProject({ registry: entry('R-0001', { Level: 'text', 'Interim for': 'none known' }) }, (run) =>
    assert.equal(run().status, 0),
  );
});

test('an expired exception is a signal, and --today moves the line', () => {
  const registry = entry('R-0001', {
    Exceptions:
      'src/a.ts, legacy, expires 2026-12-01, approved by Sam; src/b.ts, old, expires 2027-01-01, approved by Sam',
  });
  inProject({ registry }, (run) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.deepEqual(signalsOf(result), [['signal', 'exception-expired', 'R-0001', 'exception expired 2026-12-01']]);
    assert.equal(signalsOf(run('--today', '2026-11-01')).length, 0);
    assert.equal(signalsOf(run('--today', '2027-02-01')).length, 2);
  });
});

test('a malformed exception expiry date is still an error', () =>
  expectError(
    { registry: entry('R-0001', { Exceptions: 'src/a.ts, legacy, expires soon, approved by Sam' }) },
    'R-0001',
    /malformed date in Exceptions/,
  ));

test('a candidate that reaches the threshold prints a signal and still exits 0', () =>
  inProject(
    {
      lessons:
        lesson('L-0001', { Evidence: '2026-12-01 a; 2026-12-02 b' }) + lesson('L-0002', { Evidence: '2026-12-01 a' }),
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(signalsOf(result), [['signal', 'threshold-reached', 'L-0001', 'set State to recurring']]);
      assert.deepEqual(result.lines.at(-1), ['ok', '2 lessons, 0 entries, 0 errors, 1 signals']);
    },
  ));

test('the Recurrence threshold policy and a serious event change the threshold signal', () => {
  inProject(
    {
      lessons: lesson('L-0001', { Evidence: '2026-12-01 a; 2026-12-02 b' }),
      registry: policies('Recurrence threshold: 3'),
    },
    (run) => assert.equal(signalsOf(run()).length, 0),
  );
  inProject({ lessons: lesson('L-0001', { Serious: 'yes' }) }, (run) =>
    assert.equal(signalsOf(run())[0][1], 'threshold-reached'),
  );
});

test('a recurring lesson does not signal the threshold', () =>
  inProject({ lessons: lesson('L-0001', { State: 'recurring', Evidence: '2026-12-01 a; 2026-12-02 b' }) }, (run) =>
    assert.equal(signalsOf(run()).length, 0),
  ));

test('an entry past Review by signals review-due', () =>
  inProject(
    {
      registry:
        entry('R-0001', { 'Review by': '2026-12-04' }) +
        entry('R-0002', { 'Review by': '2026-12-05' }) +
        entry('R-0003', { 'Review by': '2026-12-06' }),
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(
        signalsOf(result).map((line) => line.slice(1, 3)),
        [['review-due', 'R-0001']],
      );
      assert.equal(signalsOf(run('--today', '2026-12-06')).length, 2);
    },
  ));

test('an old Last fired line is ignored', () =>
  inProject(
    { registry: entry('R-0001', { 'Last fired': 'never' }) + entry('R-0002', { 'Last fired': 'soon' }) },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.equal(signalsOf(result).length, 0);
    },
  ));

test('more entries than the budget signal over-budget', () => {
  const registry = policies('Registry budget: 1') + entry('R-0001') + entry('R-0002');
  inProject({ registry }, (run) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.deepEqual(signalsOf(result), [['signal', 'over-budget', 'registry.md', '2 entries, budget 1']]);
  });
  inProject({ registry: policies('Registry budget: 2') + entry('R-0001') + entry('R-0002') }, (run) =>
    assert.equal(signalsOf(run()).length, 0),
  );
});

const strongWith = (evidence, ...effective) => ({
  lessons: lesson('L-0001', {
    State: 'strong',
    Evidence: evidence,
    Prevention: effective.map((_, index) => `R-000${index + 1}`).join(', '),
  }),
  registry: effective.map((date, index) => entry(`R-000${index + 1}`, { Origin: 'L-0001', Effective: date })).join(''),
});

test('a strong lesson with an event after Effective signals recurred-after-prevention and exits 0', () =>
  inProject(strongWith('2026-12-01 a; 2026-12-03 b; 2026-12-04 c', '2026-12-02'), (run) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.deepEqual(signalsOf(result), [
      ['signal', 'recurred-after-prevention', 'L-0001', 'event 2026-12-04 after R-0001 took effect 2026-12-02'],
    ]);
  }));

test('an event on or before Effective is history', () => {
  inProject(strongWith('2026-12-01 a; 2026-12-02 b', '2026-12-02'), (run) => assert.equal(signalsOf(run()).length, 0));
});

test('with two preventions the latest Effective counts', () => {
  inProject(strongWith('2026-12-03 a', '2026-12-01', '2026-12-04'), (run) => assert.equal(signalsOf(run()).length, 0));
  inProject(strongWith('2026-12-05 a', '2026-12-01', '2026-12-04'), (run) => {
    const line = signalsOf(run());
    assert.equal(line.length, 1);
    assert.match(line[0][3], /after R-0002 took effect 2026-12-04/);
  });
});

test('a pending Effective passes when no strong lesson names the entry', () =>
  inProject({ registry: entry('R-0001', { Effective: 'pending' }) }, (run) => {
    const result = run();
    assert.equal(result.status, 0);
    assert.deepEqual(result.lines, [['ok', '0 lessons, 1 entries, 0 errors, 0 signals']]);
  }));

test('a strong lesson whose prevention is pending is an error', () =>
  expectError(
    strongWith('2026-12-01 a', 'pending'),
    'L-0001',
    /State strong needs a kept prevention; R-0001 Effective is pending/,
  ));

test('with a pending and a dated prevention the dated one counts for the signal', () =>
  inProject(strongWith('2026-12-01 a; 2026-12-03 b', 'pending', '2026-12-02'), (run) =>
    assert.deepEqual(signalsOf(run()), [
      ['signal', 'recurred-after-prevention', 'L-0001', 'event 2026-12-03 after R-0002 took effect 2026-12-02'],
    ]),
  ));

test('an event on the day Effective starts is history, not a signal', () =>
  inProject(strongWith('2026-12-02 a', '2026-12-02'), (run) => assert.equal(signalsOf(run()).length, 0)));

test('Tried is optional and valid items pass', () => {
  inProject({ lessons: lesson('L-0001') }, (run) => assert.equal(run().status, 0));
  inProject(
    {
      lessons: lesson('L-0001', {
        Tried:
          '2026-12-01 rung 3 lint rule: rejected; 2026-12-02 rung 4 hook: failed proof; 2026-12-03 rung 5 text: recurred',
      }),
    },
    (run) => assert.equal(run().status, 0),
  );
});

test('a malformed Tried item is an error', () => {
  for (const tried of [
    'rung 3 lint: rejected',
    '2026-12-01 rung 7 lint: rejected',
    '2026-12-01 rung 3 lint: maybe',
    '2026-12-01 rung 3: rejected',
  ])
    expectError({ lessons: lesson('L-0001', { Tried: tried }) }, 'L-0001', /malformed Tried item/);
  expectError(
    { lessons: lesson('L-0001', { Tried: '2026-12-01 rung 3 lint: rejected; nonsense' }) },
    'L-0001',
    /malformed Tried item: nonsense/,
  );
  expectError(
    { lessons: lesson('L-0001', { Tried: '2026-13-40 rung 3 lint: rejected' }) },
    'L-0001',
    /malformed date in Tried/,
  );
});

test('Prevention must be registry IDs or none', () => {
  inProject(
    {
      lessons: lesson('L-0001', { Prevention: 'R-0001, R-0002' }),
      registry: entry('R-0001') + entry('R-0002'),
    },
    (run) => assert.equal(run().status, 0),
  );
  for (const prevention of ['a lint rule', 'R-0001 and more', 'R-0001 R-0002', 'R-0001,R-0002'])
    expectError(
      { lessons: lesson('L-0001', { Prevention: prevention }), registry: entry('R-0001') + entry('R-0002') },
      'L-0001',
      /Prevention must be registry IDs or none/,
    );
});

const removedLine = (id = 'R-0004', over = 'removed 2026-12-04; tool was dropped; return when the tool returns') =>
  `- ${id} no-inline-comments: ${over}`;
const removedSection = (...lines) => `\n## Removed\n\n${lines.join('\n')}\n`;

test('a valid Removed section passes and is not counted as entries or budget', () =>
  inProject(
    {
      registry: policies('Registry budget: 1') + entry('R-0001') + removedSection(removedLine(), removedLine('R-0005')),
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(result.lines, [['ok', '0 lessons, 1 entries, 0 errors, 0 signals']]);
    },
  ));

test('a malformed Removed line is an error', () => {
  for (const line of [
    '- R-0004 name: removed 2026-12-04; reason',
    '- R-0004 name: removed 2026-12-04; return when x',
    '- R-4 name: removed 2026-12-04; why; return when x',
    '- R-0004: removed 2026-12-04; why; return when x',
  ])
    expectError(
      { registry: entry('R-0001') + removedSection(line) },
      'registry.md',
      new RegExp(`malformed Removed line: ${line.replace(/[()]/g, '\\$&')}`),
    );
  expectError(
    { registry: removedSection(removedLine('R-0004', 'removed 2026-02-31; why; return when x')) },
    'R-0004',
    /malformed date in Removed/,
  );
});

test('an ID that is both live and removed is an error, in either order', () => {
  expectError(
    { registry: entry('R-0001') + removedSection(removedLine('R-0001')) },
    'R-0001',
    /R-0001 is both live and removed/,
  );
  expectError(
    { registry: removedSection(removedLine('R-0001')) + entry('R-0001') },
    'R-0001',
    /R-0001 is both live and removed/,
  );
});

test('a Prevention that names a removed entry is an error', () =>
  expectError(
    { lessons: lesson('L-0001', { Prevention: 'R-0004' }), registry: removedSection(removedLine()) },
    'L-0001',
    /Prevention names removed entry R-0004/,
  ));

test('rung 6 in Tried is rejected as malformed', () =>
  expectError(
    { lessons: lesson('L-0001', { Tried: '2026-12-01 rung 6 text: recurred' }) },
    'L-0001',
    /malformed Tried item/,
  ));

test('a non-none exception missing expires is an error', () =>
  expectError(
    { registry: entry('R-0001', { Exceptions: 'src/a.ts, legacy, approved by Sam' }) },
    'R-0001',
    /missing expires in Exceptions/,
  ));

test('duplicate fields inside the same section are errors', () => {
  expectError({ lessons: `${lesson('L-0001')}- State: recurring\n` }, 'L-0001', /duplicate field State/);
  expectError({ registry: `${entry('R-0001')}- Level: text\n` }, 'R-0001', /duplicate field Level/);
  expectError(
    { registry: policies('Recurrence threshold: 2', 'Recurrence threshold: 3') },
    'registry.md',
    /duplicate field Recurrence threshold/,
  );
});

test('trailing whitespace on section headings is trimmed', () =>
  inProject(
    {
      lessons: `${lesson('L-0001').replace('## L-0001: Title', '## L-0001: Title   ')}`,
      registry:
        `# Registry\n\n## Policies   \n\n- Recurrence threshold: 2\n\n` +
        `${entry('R-0001').replace('## R-0001: Title', '## R-0001: Title\t ')}` +
        `\n## Removed   \n\n${removedLine()}\n`,
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(result.lines, [['ok', '1 lessons, 1 entries, 0 errors, 0 signals']]);
    },
  ));

test('HTML comments and fenced code blocks under Removed and in sections are ignored', () =>
  inProject(
    {
      lessons: [
        '<!--',
        '## L-9999: Commented lesson',
        '- State: invalid',
        '-->',
        '```markdown',
        '## L-9998: Example in backtick fence',
        '- State: broken',
        '```',
        '~~~markdown',
        '## L-9997: Example in tilde fence',
        '- State: broken',
        '~~~',
        `${lesson('L-0001', { Cause: 'check rejects `<!--` tags <!-- inline note -->' })}<!--\n- State: duplicate-in-comment\n-->\n`,
      ].join('\n'),
      registry: [
        policies('Registry budget: 1 <!-- comment -->'),
        entry('R-0001'),
        '## Removed',
        '',
        '<!-- One tombstone line per removed entry, in this format. Delete the line when the part returns.',
        '- R-0004 <name>: removed YYYY-MM-DD; <reason>; return when <condition>',
        '-->',
        '',
        '```markdown',
        '- R-0005 <example>: removed YYYY-MM-DD; <reason>; return when <condition>',
        '```',
      ].join('\n'),
    },
    (run) => {
      const result = run();
      assert.equal(result.status, 0);
      assert.deepEqual(result.lines, [['ok', '1 lessons, 1 entries, 0 errors, 0 signals']]);
    },
  ));

test('--help and -h print usage and exit 0', () => {
  for (const flag of ['--help', '-h']) {
    const result = spawnSync(process.execPath, [script, flag], { encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /^Usage: node loop-check\.mjs \[--root <dir>\] \[--today YYYY-MM-DD\] \[--help\]/m);
    assert.match(result.stdout, /harness\/lessons\.md/);
    assert.match(result.stdout, /harness\/registry\.md/);
    assert.match(result.stdout, /error\\t<where>\\t<message>/);
    assert.match(result.stdout, /signal\\t<id>\\t<where>\\t<message>/);
    assert.match(result.stdout, /ok\\t<n> lessons, <m> entries, <e> errors, <s> signals/);
    assert.match(result.stdout, /Exit codes:/);
  }
});

test('Class must be kebab-case', () => {
  for (const cls of ['a', 'comment-drift', 'r2-check-1']) {
    inProject({ lessons: lesson('L-0001', { Class: cls }) }, (run) => assert.equal(run().status, 0));
  }
  for (const cls of ['CamelCase', 'has_underscore', 'has space', '-leading', 'trailing-', 'double--dash']) {
    expectError({ lessons: lesson('L-0001', { Class: cls }) }, 'L-0001', /invalid Class/);
  }
});

test('Signal must be a valid enum value', () => {
  for (const sig of ['user-correction', 'missed-by-checks', 'not-useful']) {
    inProject({ lessons: lesson('L-0001', { Signal: sig }) }, (run) => assert.equal(run().status, 0));
  }
  for (const sig of ['bug-report', 'other']) {
    expectError({ lessons: lesson('L-0001', { Signal: sig }) }, 'L-0001', /invalid Signal/);
  }
});

test('Serious is optional and must be yes when non-empty', () => {
  inProject({ lessons: lesson('L-0001') }, (run) => assert.equal(run().status, 0));
  inProject({ lessons: lesson('L-0001', { Serious: '' }) }, (run) => assert.equal(run().status, 0));
  inProject({ lessons: lesson('L-0001', { Serious: 'yes' }) }, (run) => assert.equal(run().status, 0));
  for (const serious of ['no', 'true', 'high']) {
    expectError({ lessons: lesson('L-0001', { Serious: serious }) }, 'L-0001', /invalid Serious/);
  }
});

test('accepted State requires ; accepted: <reason> in Cause', () => {
  for (const cause of ['legacy constraint; accepted: owner accepts risk', 'wontfix;accepted:documented']) {
    inProject({ lessons: lesson('L-0001', { State: 'accepted', Cause: cause }) }, (run) =>
      assert.equal(run().status, 0),
    );
  }
  for (const cause of ['not confirmed', 'too noisy; accepted:', 'too noisy; accepted:   ']) {
    expectError({ lessons: lesson('L-0001', { State: 'accepted', Cause: cause }) }, 'L-0001', /State accepted needs/);
  }
});

test('non-none Exceptions require approved by in each semicolon-separated item', () => {
  inProject(
    {
      registry: entry('R-0001', {
        Exceptions:
          'src/a.ts, legacy, expires 2027-01-01, approved by Sam; src/b.ts, migration, expires 2027-02-01, approved by Lee',
      }),
    },
    (run) => assert.equal(run().status, 0),
  );
  for (const exceptions of [
    'src/a.ts, legacy, expires 2027-01-01',
    'src/a.ts, legacy, expires 2027-01-01, approved by ',
    'src/a.ts, legacy, expires 2027-01-01, unapproved by Sam',
    'src/a.ts, legacy, expires 2027-01-01, approved by Sam; src/b.ts, old, expires 2027-02-01',
  ]) {
    expectError(
      { registry: entry('R-0001', { Exceptions: exceptions }) },
      'R-0001',
      /missing approved by in Exceptions/,
    );
  }
});

test('Origin must be lesson IDs, decision YYYY-MM-DD, component or external', () => {
  inProject(
    {
      lessons: lesson('L-0001') + lesson('L-0002'),
      registry:
        entry('R-0001', { Origin: 'L-0001, L-0002' }) +
        entry('R-0002', { Origin: 'L-0001,L-0002' }) +
        entry('R-0003', { Origin: 'decision 2026-12-01' }) +
        entry('R-0004', { Origin: 'component api-gateway' }) +
        entry('R-0005', { Origin: 'external GDPR article 17' }),
    },
    (run) => assert.equal(run().status, 0),
  );
  for (const origin of [
    'L-0001 and L-0002',
    'decision',
    'decision today',
    'ticket-123',
    'owner decision 2026-12-01',
    'component',
  ]) {
    expectError({ registry: entry('R-0001', { Origin: origin }) }, 'R-0001', /invalid Origin/);
  }
  expectError({ registry: entry('R-0001', { Origin: 'decision 2026-02-31' }) }, 'R-0001', /malformed date in Origin/);
});

test('Proof must be (<date>|pending) (red-green|replay) with optional details', () => {
  for (const proof of [
    '2026-12-05 red-green',
    '2026-12-05 replay',
    '2026-12-05 replay, npm test passed',
    'pending red-green',
    'pending replay, waiting on fixture',
  ]) {
    inProject({ registry: entry('R-0001', { Proof: proof }) }, (run) => assert.equal(run().status, 0));
  }
  for (const proof of ['2026-12-05 manual', 'red-green', '2026-12-05 red-green,', '2026-12-05 red-green extra']) {
    expectError({ registry: entry('R-0001', { Proof: proof }) }, 'R-0001', /invalid Proof/);
  }
  expectError({ registry: entry('R-0001', { Proof: '2026-02-31 red-green' }) }, 'R-0001', /malformed date in Proof/);
});

test('Derived from links resolve to registry entries, INTENT entries and code files', () => {
  const folder = mkdtempSync(join(tmpdir(), 'loop-check-derived-'));
  try {
    mkdirSync(join(folder, 'harness'));
    mkdirSync(join(folder, 'db'));
    writeFileSync(join(folder, 'db', 'schema.sql'), 'create table comments (body varchar(255));');
    writeFileSync(
      join(folder, 'harness', 'INTENT.json'),
      JSON.stringify({
        constraints: [{ id: 'constraint-gateway-https' }],
        intents: [{ id: 'intent-fast' }],
        retired: [{ id: 'constraint-old' }],
      }),
    );
    const registryWith = (derived) =>
      `${entry('R-0001', { Origin: 'component db' })}${entry('R-0002', { Origin: 'decision 2026-12-01', 'Derived from': derived })}\n## Removed\n\n- R-0009 old check: removed 2026-11-01; replaced; return when needed\n`;
    const run = (derived) => {
      writeFileSync(join(folder, 'harness', 'registry.md'), registryWith(derived));
      const result = spawnSync(process.execPath, [script, '--root', folder, '--today', '2026-12-05'], {
        encoding: 'utf8',
      });
      return {
        status: result.status,
        lines: result.stdout
          .trim()
          .split('\n')
          .map((line) => line.split('\t')),
      };
    };
    const ok = run('R-0001, constraint-gateway-https, intent-fast, `db/schema.sql#comments.body`');
    assert.equal(ok.status, 0, JSON.stringify(ok.lines));
    assert.equal(signalsOf(ok).length, 0, JSON.stringify(ok.lines));
    assert.equal(run('none').status, 0);
    for (const [derived, pattern] of [
      ['R-0007', /missing entry R-0007/],
      ['R-0002', /names the entry itself/],
      ['constraint-missing', /not a constraint or intent in INTENT/],
      ['', /Derived from is empty/],
    ]) {
      const result = run(derived);
      assert.equal(result.status, 1, derived);
      assert.ok(
        errorsOf(result).some((line) => line[1] === 'R-0002' && pattern.test(line[2])),
        JSON.stringify(result.lines),
      );
    }
    for (const [derived, pattern] of [
      ['R-0009', /removed entry R-0009/],
      ['constraint-old', /retired INTENT entry constraint-old/],
      ['src/form.ts#limit', /does not exist/],
    ]) {
      const result = run(derived);
      assert.equal(result.status, 0, JSON.stringify(result.lines));
      assert.ok(
        signalsOf(result).some(
          (line) => line[1] === 'upstream-changed' && line[2] === 'R-0002' && pattern.test(line[3]),
        ),
        JSON.stringify(result.lines),
      );
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
