import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkLayout } from '../candidate/architecture-diagram/scripts/check-layout.mjs';
import { findForbiddenText } from '../candidate/architecture-diagram/scripts/check-text.mjs';
import { formatDrawio } from '../candidate/architecture-diagram/scripts/drawio-format.mjs';
import { PLAIN_BOUNDARY } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { validateBoundaryRoutes, validateDiagram, validateRender } from '../tools/validate.mjs';
import { createSuite, gradeClarification } from './suite.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const diagram = read('./fixtures/scenario-01.drawio');
const catalog = JSON.parse(read('../candidate/architecture-diagram/assets/catalog.json'));

test('actual prototype XML passes static checks; unknown and altered vendor icons fail', () => {
  assert.deepEqual(validateDiagram(diagram, catalog), []);
  for (const changed of [
    diagram.replace('resIcon=mxgraph.aws4.cognito', 'resIcon=mxgraph.aws4.invented'),
    diagram.replace('vendor="AWS"', 'vendor="Azure"'),
    diagram.replace('fillColor=#DD344C', 'fillColor=#000000'),
    diagram.replace('resIcon=mxgraph.aws4.cognito;', 'resIcon=mxgraph.aws4.cognito;rotation=45;'),
  ])
    assert.ok(validateDiagram(changed, catalog).length);
});

test('invalid XML, DTDs, compressed pages, duplicate ids and bidirectional arrows fail', () => {
  for (const changed of [
    '<bad>',
    `<!DOCTYPE mxfile>${diagram}`,
    diagram.replace('mxGraphModel', 'compressedModel'),
    diagram.replace('id="user"', 'id="web"'),
    diagram.replace('startArrow=none', 'startArrow=block'),
  ])
    assert.ok(validateDiagram(changed, catalog).length);
});

test('shared path segments and declared routes through captions are detected', () => {
  const original = diagram.match(/<mxCell id="authenticate"[\s\S]*?<\/mxCell>/)[0];
  const crossing = original.replace(
    /<Array as="points">[\s\S]*?<\/Array>/,
    '<Array as="points"><mxPoint x="380" y="400"/><mxPoint x="736" y="400"/><mxPoint x="736" y="286"/></Array>',
  );
  assert.ok(
    validateDiagram(diagram.replace(original, crossing), catalog).some((e) => e.includes('Line crosses caption')),
  );
  const clone = original.replace('id="authenticate"', 'id="duplicate-route"');
  assert.ok(
    validateDiagram(diagram.replace('</root>', `${clone}</root>`), catalog).some((e) => e.includes('Shared path')),
  );
});

test('catalog excludes case-mismatched paths and contains no remote artwork', () => {
  assert.equal(catalog.entries.filter((e) => !e.usable).length, 4);
  assert.ok(catalog.entries.filter((e) => !e.usable).every((e) => e.problems.some((p) => p.includes('wrong-case'))));
  assert.ok(!catalog.entries.some((e) => /(?:image=https?:|data:image)/.test(e.style)));
});

test('four approved cases reach grading without expected answers entering the input', async () => {
  const cases = JSON.parse(read('./cases.json'));
  const suite = await createSuite({ mode: 'fixture' });
  assert.equal(suite.tests.length, 4);
  for (const c of cases) {
    assert.equal(gradeClarification(JSON.stringify(c.fixture), c).pass, true);
    assert.equal(
      gradeClarification(JSON.stringify({ ...c.fixture, action: 'draw', diagram: '<mxfile/>' }), c).pass,
      false,
    );
    assert.equal(
      gradeClarification(
        JSON.stringify({
          action: 'clarify',
          questions: [{ question: 'Any comments?', recommendation: 'Use best practices.' }],
          ignored: [],
          omitted: [],
        }),
        c,
      ).pass,
      false,
    );
  }
  assert.equal(gradeClarification('not JSON', cases[0]).pass, false);
  assert.equal(gradeClarification('{"action":"clarify","questions":"bad"}', cases[0]).pass, false);
  assert.equal(gradeClarification('{"action":"clarify","questions":[null]}', cases[0]).pass, false);
  assert.ok(
    suite.tests.every(
      (t) => !t.vars.input.includes('**Expected elements:**') && !t.vars.input.includes('**Natural errors'),
    ),
  );
});

test('actual browser geometry preserves boundaries, clear node text and inline connector labels', () => {
  const report = JSON.parse(read('./fixtures/scenario-01.render.json'));
  assert.deepEqual(validateRender(report), []);
  const altered = structuredClone(report);
  const edge = altered.metrics.find((m) => m.points);
  altered.metrics.find((m) => m.text && !m.points).text = {
    x: edge.points[0].x,
    y: edge.points[0].y - 20,
    w: 100,
    h: 40,
  };
  assert.ok(validateRender(altered).length);
  const displaced = structuredClone(report);
  displaced.metrics.find((m) => m.id === 'request').text.y += 30;
  assert.ok(validateRender(displaced).some((e) => e.includes('host segment')));
  const masked = structuredClone(report);
  masked.metrics.find((m) => m.id === 'request').text.x = 590;
  assert.ok(validateRender(masked).some((e) => e.includes('obscures boundary')));
  const escaped = structuredClone(report);
  escaped.metrics.find((m) => m.id === 'authorize').points = [
    { x: 1152, y: 488 },
    { x: 980, y: 488 },
    { x: 980, y: 610 },
    { x: 1336, y: 610 },
    { x: 1336, y: 620 },
  ];
  assert.ok(validateRender(escaped).some((e) => e.includes('Boundary route mismatch enforcement')));
});

test('boundary routes preserve nested membership and cross only necessary domains', () => {
  const nodes = [
    { id: 'outer', c4Type: 'Deployment node', bounds: { x: 0, y: 0, w: 300, h: 200 } },
    { id: 'inner', parent: 'outer', c4Type: 'Software system boundary', bounds: { x: 20, y: 20, w: 100, h: 120 } },
    ...[
      ['a', 'inner', 40, 40],
      ['b', 'inner', 80, 80],
      ['c', 'outer', 200, 40],
      ['d', null, 400, 40],
      ['e', null, 400, 160],
    ].map(([id, parent, x, y]) => ({ id, parent, bounds: { x, y, w: 10, h: 10 } })),
  ];
  const route = (source, target, points) => [
    { id: 'test-route', source, target, points: points.map(([x, y]) => ({ x, y })) },
  ];
  assert.deepEqual(
    validateBoundaryRoutes(
      nodes,
      route('a', 'b', [
        [50, 45],
        [85, 45],
        [85, 80],
      ]),
    ),
    [],
  );
  assert.deepEqual(
    validateBoundaryRoutes(
      nodes,
      route('a', 'c', [
        [50, 45],
        [200, 45],
      ]),
    ),
    [],
  );
  assert.deepEqual(
    validateBoundaryRoutes(
      nodes,
      route('a', 'd', [
        [50, 45],
        [400, 45],
      ]),
    ),
    [],
  );
  assert.deepEqual(
    validateBoundaryRoutes(
      nodes,
      route('d', 'a', [
        [400, 45],
        [50, 45],
      ]),
    ),
    [],
  );
  const siblings = [
    ...nodes,
    { id: 'sibling', parent: 'outer', c4Type: 'Software system boundary', bounds: { x: 180, y: 20, w: 100, h: 120 } },
  ].map((n) => (n.id === 'c' ? { ...n, parent: 'sibling' } : n));
  assert.deepEqual(
    validateBoundaryRoutes(
      siblings,
      route('a', 'c', [
        [50, 45],
        [200, 45],
      ]),
    ),
    [],
  );
  for (const [source, target, points] of [
    [
      'a',
      'b',
      [
        [50, 45],
        [10, 45],
        [10, 85],
        [80, 85],
      ],
    ], // Same-domain escape and re-entry.
    [
      'a',
      'c',
      [
        [50, 45],
        [350, 45],
        [350, 160],
        [205, 160],
        [205, 50],
      ],
    ], // Shared outer domain escape.
    [
      'd',
      'e',
      [
        [400, 45],
        [250, 45],
        [250, 165],
        [400, 165],
      ],
    ], // Unrelated-domain transit.
    [
      'a',
      'd',
      [
        [50, 45],
        [150, 45],
        [150, 100],
        [100, 100],
        [100, 160],
        [400, 160],
        [400, 45],
      ],
    ], // Re-enter source domain.
    [
      'd',
      'e',
      [
        [400, 45],
        [300, 45],
        [300, 165],
        [400, 165],
      ],
    ], // Following a boundary is ambiguous.
  ])
    assert.ok(validateBoundaryRoutes(nodes, route(source, target, points)).length, JSON.stringify(points));
  assert.ok(
    validateBoundaryRoutes(
      nodes,
      route('d', 'a', [
        [400, 45],
        [100, 45],
        [100, 160],
        [45, 160],
        [45, 50],
      ]),
    ).some((e) => e.includes('Boundary route mismatch inner')),
  );
  const outside = structuredClone(nodes);
  outside.find((n) => n.id === 'a').bounds.x = -10;
  assert.ok(validateBoundaryRoutes(outside, []).some((e) => e.includes('Element outside declared boundary')));
  assert.ok(
    validateBoundaryRoutes(
      nodes,
      route('d', 'e', [
        [NaN, 45],
        [400, 165],
      ]),
    ).some((e) => e.includes('Invalid boundary route coordinates')),
  );
});

test('static XML rejects the original same-domain detour and detached labels', () => {
  const original = diagram.match(/<mxCell id="authorize"[\s\S]*?<\/mxCell>/)[0];
  const escaped = original.replace(
    /<Array as="points">[\s\S]*?<\/Array>/,
    '<Array as="points"><mxPoint x="980" y="488"/><mxPoint x="980" y="610"/><mxPoint x="1336" y="610"/></Array>',
  );
  assert.ok(
    validateDiagram(diagram.replace(original, escaped), catalog).some((e) =>
      e.includes('Boundary route mismatch enforcement'),
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('y="0" relative="1"', 'y="-18" relative="1"'), catalog).some((e) =>
      e.includes('opaque label on the connector'),
    ),
  );
});

test('local comments have explicit subjects; legend cells stay editable and trial metadata stays out of the image', () => {
  assert.match(
    diagram,
    /id="token"[^>]*annotationKind="comment"[^>]*annotationFor="cognito"[^>]*parent="aws"[^>]*shape=note/,
  );
  assert.match(diagram, /id="legend"[^>]*annotationKind="legend"/);
  assert.equal((diagram.match(/parent="legend"/g) || []).length, 16);
  assert.ok(
    !/Prototype assumptions|Resolved evaluation fixture|not evidence of an executed service|id="assumptions"/.test(
      diagram,
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('annotationFor="cognito"', 'annotationFor="missing"'), catalog).some((e) =>
      e.includes('comment target'),
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('target="cognito"', 'target="token"'), catalog).some((e) =>
      e.includes('must not target an annotation'),
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('target="cognito"', 'target="legend-1-0"'), catalog).some((e) =>
      e.includes('must not target an annotation'),
    ),
  );
  const report = JSON.parse(read('./fixtures/scenario-01.render.json'));
  assert.equal(report.metrics.find((m) => m.id === 'token').annotationFor, 'cognito');
  const altered = structuredClone(report),
    edge = altered.metrics.find((m) => m.id === 'request');
  const note = altered.metrics.find((m) => m.id === 'token');
  note.bounds = { x: 700, y: edge.points[0].y - 10, w: 100, h: 30 };
  note.text = null; // Even blank sticker padding must not hide a call.
  assert.ok(validateRender(altered).some((e) => e.includes('line crosses annotation token')));
  const covered = structuredClone(report);
  covered.metrics.find((m) => m.id === 'token').bounds = covered.metrics.find((m) => m.id === 'cognito').body;
  assert.ok(validateRender(covered).some((e) => e.includes('annotation overlaps element cognito')));
  const masked = structuredClone(report);
  masked.metrics.find((m) => m.id === 'token').bounds = { x: 590, y: 200, w: 100, h: 80 };
  assert.ok(validateRender(masked).some((e) => e.includes('annotation obscures boundary aws')));
});

test('native Misc Note retains automatic text fitting without changing architecture typography', () => {
  const note = diagram.match(/<mxCell id="token"[\s\S]*?<\/mxCell>/)[0];
  for (const style of [
    'autosizeText=1;',
    'html=1;',
    'backgroundOutline=1;',
    'fontSize=20;',
    'direction=west;',
    'fillColor=#FFF9B2;',
    'gradientColor=#FFF2A1;',
    'shadow=1;',
  ])
    assert.ok(note.includes(style), style);
  assert.ok(note.includes('&lt;br&gt;'));
  assert.ok(
    validateDiagram(diagram.replace(note, note.replace('autosizeText=1;', 'autosizeText=0;')), catalog).some((e) =>
      e.includes('Native Note must retain automatic text fitting'),
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('fontSize=12', 'fontSize=11'), catalog).some((e) =>
      e.includes('declared architectural size (12) minimum'),
    ),
  );
  assert.ok(
    validateDiagram(diagram.replace('shape=umlActor;', 'shape=umlActor;autosizeText=1;'), catalog).some((e) =>
      e.includes('declared architectural size (12) minimum'),
    ),
  );
  assert.ok(
    validateDiagram(
      diagram.replace('edgeStyle=orthogonalEdgeStyle;', 'edgeStyle=orthogonalEdgeStyle;autosizeText=1;'),
      catalog,
    ).some((e) => e.includes('Wrong relationship font')),
  );
});

test('visible text cannot imitate a connector or separate terms with a symbol', () => {
  const cell = (value) => `<mxCell id="a" value="${value}"/>`;
  for (const [value, symbol] of [
    ['DNS → ELB', '→'],
    ['DNS &#8594; ELB', '→'],
    ['DNS &amp;rarr; ELB', '→'],
    ['DNS &#x2192; ELB', '→'],
    ['A -&gt; B', '->'],
    ['A &lt;- B', '<-'],
    ['A =&gt; B', '=>'],
    ['A ↔ B', '↔'],
    ['SES · email delivery', '·'],
    ['A &amp;middot; B', '·'],
    ['A • B', '•'],
    ['&lt;b&gt;Web → App&lt;/b&gt;', '→'],
    ['Purpose&lt;br&gt;unspecified', 'unspecified'],
    ['Relationship only', 'Relationship only'],
    ['Two instances as illustrated in the source', 'in the source'],
    ['Web and App are not explicitly connected', 'not explicitly'],
  ]) {
    assert.equal(findForbiddenText(cell(value))[0]?.symbol, symbol, value);
  }
  assert.equal(findForbiddenText('<diagram name="Web → App"/>').length, 1);
  for (const value of [
    'Resolves to ELB',
    'HTTPS: 443',
    'Web/App (primary)',
    'Multi-AZ',
    'a &lt; b',
    '&lt;b&gt;Web&lt;/b&gt;&lt;br&gt;EC2',
  ]) {
    assert.deepEqual(findForbiddenText(cell(value)), [], value);
  }
  assert.deepEqual(findForbiddenText('<mxCell style="endArrow=block;" edge="1"/>'), []);
});

test('the first supporting-services delivery is the known counterexample', () => {
  const found = findForbiddenText(read('./fixtures/supporting-services-first.drawio'));
  assert.deepEqual(new Set(found.map(({ symbol }) => symbol)), new Set(['·', '→', 'Relationship only', 'unspecified']));
});

const page = (cells) =>
  formatDrawio(`<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel>`);
const box = (id, x, y, w, h, parent = '1', style = '') =>
  `<mxCell id="${id}" value="${id}" vertex="1" parent="${parent}" style="${style}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
const line = (id, source, target, style = '', points = []) =>
  `<mxCell id="${id}" edge="1" parent="1" source="${source}" target="${target}" style="edgeStyle=orthogonalEdgeStyle;${style}"><mxGeometry relative="1" as="geometry">${points.length ? `<Array as="points">${points.map(([x, y]) => `<mxPoint x="${x}" y="${y}"/>`).join('')}</Array>` : ''}</mxGeometry></mxCell>`;

test('layout errors catch a broken parent edge, small text and double-headed arrows', () => {
  const good = page(
    box('zone', 0, 0, 400, 300, '1', 'container=1;align=left;verticalAlign=top;') +
      box('vm', 40, 40, 72, 72, 'zone') +
      box('db', 500, 40, 72, 72) +
      line('e', 'vm', 'db', 'strokeWidth=2.5;endArrow=block;'),
  );
  assert.deepEqual(checkLayout(good).errors, []);
  assert.match(
    checkLayout(page(box('zone', 0, 0, 100, 100) + box('vm', 60, 40, 72, 72, 'zone'))).errors[0],
    /crosses the edge/,
  );
  assert.match(checkLayout(page(box('a', 0, 0, 72, 72, '1', 'fontSize=9;'))).errors[0], /smaller than 12/);
  const both = page(
    box('a', 0, 0, 72, 72) + box('b', 200, 0, 72, 72) + line('e', 'a', 'b', 'startArrow=block;endArrow=block;'),
  );
  assert.match(checkLayout(both).errors[0], /Double-headed/);
  const port = page(
    box('a', 0, 0, 72, 72) + box('b', 200, 0, 72, 72) + line('e', 'a', 'b', 'startArrow=oval;endArrow=block;'),
  );
  // A dot at a line's end is no common notation: it needs a key entry, and then it is no error.
  assert.match(checkLayout(port).errors.join(' '), /other than one filled arrowhead/);
  const keyed = page(
    box('a', 0, 0, 72, 72) +
      box('b', 200, 0, 72, 72) +
      line('e', 'a', 'b', 'startArrow=oval;endArrow=block;') +
      '<mxCell id="key" value="Key" style="shape=table;container=1;fontSize=12;" vertex="1" parent="1"><mxGeometry x="0" y="200" width="200" height="48" as="geometry"/></mxCell><mxCell id="row" value="Notation: UML ports" style="shape=tableRow;fontSize=12;" vertex="1" parent="key"><mxGeometry y="24" width="200" height="24" as="geometry"/></mxCell>',
  );
  assert.deepEqual(checkLayout(keyed).errors, []);
  const straight = page(box('a', 0, 0, 72, 72) + box('b', 200, 200, 72, 72)).replace(
    '</root>',
    '<mxCell id="d" edge="1" parent="1" source="a" target="b" style="edgeStyle=none;endArrow=block;"><mxGeometry relative="1" as="geometry"/></mxCell></root>',
  );
  assert.match(checkLayout(straight).errors.join(' '), /Connector d is not orthogonal/);
});

test('text is measured against the page width, also when the style names no size', () => {
  const wide = (style) =>
    checkLayout(page(box('a', 0, 0, 72, 72, '1', style) + box('b', 1328, 500, 72, 72, '1', 'fontSize=16;')));
  assert.match(wide('fontSize=12;').checks.join(' '), /smaller than 14 on a page 1400 wide.*: a\./);
  assert.doesNotMatch(wide('fontSize=14;').checks.join(' '), /smaller than 14/);
  const label = page(
    box('a', 0, 0, 72, 72) + box('b', 400, 0, 72, 72) + line('e', 'a', 'b', 'endArrow=block;'),
  ).replace('id="e"', 'id="e" value="HTTPS"');
  assert.match(checkLayout(label).errors.join(' '), /Text smaller than 12 in e: 11/);
});

test('layout checks point at proportions, overlaps, detours and missing emphasis', () => {
  const messages = (cells) => checkLayout(page(cells)).checks.join(' ');
  assert.match(checkLayout(page(box('a', 0, 0, 1800, 500))).errors.join(' '), /keep it at most 1400/);
  assert.match(messages(box('a', 0, 0, 400, 900)), /taller than wide/);
  assert.match(messages(box('a', 0, 0, 100, 100) + box('b', 50, 50, 100, 100)), /overlap/);
  const route = box('a', 0, 0, 72, 72) + box('b', 600, 0, 72, 72) + box('c', 300, 200, 72, 72);
  assert.match(
    messages(
      route +
        line('e', 'a', 'b', '', [
          [36, 236],
          [636, 236],
        ]),
    ),
    /passes over c/,
  );
  assert.match(
    messages(
      route +
        line('e', 'a', 'b', '', [
          [1, 1],
          [2, 2],
          [3, 3],
          [4, 4],
        ]),
    ),
    /4 bends/,
  );
  const same = ['e1', 'e2', 'e3', 'e4'].map((id) => line(id, 'a', 'b')).join('');
  assert.doesNotMatch(messages(route + same), /weight/);
});

test('a dashed connector too short to show its dashes is reported', () => {
  const dashed = 'dashed=1;dashPattern=8 6;strokeWidth=1.5;exitX=1;exitY=0.5;entryX=0;entryY=0.5;';
  const near = checkLayout(page(box('a', 0, 0, 72, 72) + box('b', 100, 0, 72, 72) + line('e', 'a', 'b', dashed)));
  assert.match(near.checks.join('\n'), /Dashed connector e is about 28 long/);
  const far = checkLayout(page(box('a', 0, 0, 72, 72) + box('b', 300, 0, 72, 72) + line('e', 'a', 'b', dashed)));
  assert.doesNotMatch(far.checks.join('\n'), /Dashed connector/);
});

test('split views are checked page by page and stay consistent across pages', () => {
  const icon = (id, image) =>
    `<mxCell id="${id}" value="Orders API" vertex="1" parent="1" style="shape=image;image=${image};"><mxGeometry x="40" y="40" width="72" height="72" as="geometry"/></mxCell>`;
  const file = (first, second, link = 'p2') =>
    formatDrawio(
      `<mxfile><diagram id="p1" name="Overview"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${first}<UserObject id="go" label="Detail" link="data:page/id,${link}"><mxCell vertex="1" parent="1" style=""><mxGeometry x="300" y="40" width="120" height="200" as="geometry"/></mxCell></UserObject></root></mxGraphModel></diagram><diagram id="p2" name="Detail"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${second}</root></mxGraphModel></diagram></mxfile>`,
    );
  const same = checkLayout(file(icon('a', 'img/lib/a.svg'), icon('a', 'img/lib/a.svg')));
  assert.deepEqual(same.errors, []);
  assert.deepEqual(same.checks, []);
  const tiny = checkLayout(
    file(
      icon('a', 'img/lib/a.svg'),
      `<mxCell id="t" value="x" vertex="1" parent="1" style="fontSize=9;"><mxGeometry x="0" y="0" width="40" height="20" as="geometry"/></mxCell>`,
    ),
  );
  assert.deepEqual(tiny.errors, ['Page "Detail": Text smaller than 12 in t: 9.']);
  assert.match(
    checkLayout(file(icon('a', 'img/lib/a.svg'), icon('a', 'img/lib/b.svg'))).checks.join('\n'),
    /"orders api" has one symbol on page "Overview" and another on page "Detail"/,
  );
  assert.match(checkLayout(file('', '', 'gone')).errors.join('\n'), /page id "gone"/);
});

test('every boundary title sits at the top left, with or without a corner icon', () => {
  const titled = (style) =>
    checkLayout(page(box('region', 0, 0, 400, 300, '1', style) + box('vm', 40, 60, 72, 72, 'region')));
  const titleErrors = (style) => titled(style).errors.filter((e) => e.includes('title away from the top left'));
  assert.deepEqual(titleErrors(PLAIN_BOUNDARY.style), []);
  assert.deepEqual(titleErrors('container=1;verticalAlign=top;'), [
    'Boundary region has its title away from the top left. Set align=left;verticalAlign=top, as find-icon.mjs --boundary returns.',
  ]);
  assert.equal(titleErrors('container=1;align=left;').length, 1);
  assert.match(PLAIN_BOUNDARY.style, /align=left;spacingLeft=8;/);
});

test('object-wrapped cells and nested parents use absolute positions', () => {
  const wrapped = `<object id="vm" label="VM"><mxCell vertex="1" parent="zone" style=""><mxGeometry x="10" y="10" width="72" height="72" as="geometry"/></mxCell></object>`;
  assert.deepEqual(
    checkLayout(page(box('zone', 500, 500, 200, 200, '1', 'container=1;align=left;verticalAlign=top;') + wrapped))
      .errors,
    [],
  );
});
