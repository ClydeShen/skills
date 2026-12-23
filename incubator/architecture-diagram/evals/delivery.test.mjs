import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { deliver } from '../candidate/architecture-diagram/scripts/deliver.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { sha256 } from '../candidate/architecture-diagram/scripts/icons.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';

const seed = () => ({
  title: 'Delivery',
  boundaries: [],
  nodes: [
    { id: 'a', label: 'A', boundary: null },
    { id: 'b', label: 'B', boundary: null },
  ],
  edges: [{ id: 'a-b', from: 'a', to: 'b', kind: 'main' }],
});

test('failed rendering preserves previous files and removes staged candidates', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'delivery-test-'));
  try {
    const output = path.join(dir, 'diagram.drawio');
    writeFileSync(output, 'previous');
    writeFileSync(path.join(dir, 'diagram.png'), 'previous image');
    assert.throws(() => deliver(seed(), output, { render: () => ({ status: 3 }) }), /Renderer unavailable/);
    assert.equal(readFileSync(output, 'utf8'), 'previous');
    assert.equal(readFileSync(path.join(dir, 'diagram.png'), 'utf8'), 'previous image');
    assert.deepEqual(readdirSync(dir).sort(), ['diagram.drawio', 'diagram.png']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('desktop output reports XML-only and removes stale sidecars', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'delivery-test-'));
  try {
    const output = path.join(dir, 'diagram.drawio');
    writeFileSync(path.join(dir, 'diagram.render.json'), 'stale');
    writeFileSync(path.join(dir, 'diagram.svg'), 'stale');
    const report = deliver(seed(), output, {
      render: (input) => {
        writeFileSync(input.replace(/\.drawio$/, '.png'), 'image');
        return { status: 0 };
      },
    });
    assert.equal(report.ok, true);
    assert.equal(report.rendered, false);
    assert.match(readFileSync(path.join(dir, 'diagram.report.json'), 'utf8'), /XML only/);
    assert.deepEqual(readdirSync(dir).sort(), ['diagram.drawio', 'diagram.png', 'diagram.report.json']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('viewer-only failures exhaust retries without replacing previous outputs', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'delivery-test-'));
  try {
    const output = path.join(dir, 'diagram.drawio');
    writeFileSync(output, 'previous');
    let attempts = 0;
    assert.throws(
      () =>
        deliver(seed(), output, {
          render: (input) => {
            attempts++;
            writeFileSync(input.replace(/\.drawio$/, '.png'), 'image');
            writeFileSync(
              input.replace(/\.drawio$/, '.render.json'),
              JSON.stringify({ input_sha256: 'stale', metrics: [] }),
            );
            return { status: 0 };
          },
        }),
      /No verified rendering/,
    );
    assert.ok(attempts > 0 && attempts <= 4);
    assert.equal(readFileSync(output, 'utf8'), 'previous');
    assert.deepEqual(readdirSync(dir), ['diagram.drawio']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a viewer-only path failure retries a different candidate before delivery', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'delivery-test-'));
  try {
    const seen = [];
    const output = path.join(dir, 'diagram.drawio');
    const report = deliver(seed(), output, {
      render: (input) => {
        const xml = readFileSync(input, 'utf8');
        seen.push(xml);
        const { byId, boxes } = absolute(readDiagram(xml));
        const metrics = ['a', 'b', 'a-b'].map((id) => {
          const cell = byId.get(id);
          const bounds = boxes.get(id);
          return {
            id,
            bounds,
            text: bounds && { ...bounds, w: 2, h: 2 },
            parent: cell.parent,
            source: cell.source,
            target: cell.target,
            points: cell.edge && edgeRoute(cell, boxes),
          };
        });
        if (seen.length === 1)
          metrics[2].points = [
            { x: -100, y: -100 },
            { x: -50, y: -100 },
          ];
        writeFileSync(input.replace(/\.drawio$/, '.png'), 'image');
        writeFileSync(
          input.replace(/\.drawio$/, '.render.json'),
          JSON.stringify({ input_sha256: sha256(xml), metrics }),
        );
        return { status: 0 };
      },
    });
    assert.equal(report.ok, true);
    assert.ok(seen.length > 1);
    assert.notEqual(seen[0], seen.at(-1));
    assert.equal(readFileSync(output, 'utf8'), seen.at(-1));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('delivery refuses directories at output paths', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'delivery-test-'));
  try {
    mkdirSync(path.join(dir, 'diagram.svg'));
    writeFileSync(path.join(dir, 'diagram.svg', 'keep'), 'keep');
    assert.throws(
      () =>
        deliver(seed(), path.join(dir, 'diagram.drawio'), {
          render: (input) => {
            writeFileSync(input.replace(/\.drawio$/, '.png'), 'image');
            return { status: 0 };
          },
        }),
      /non-file/,
    );
    assert.equal(readFileSync(path.join(dir, 'diagram.svg', 'keep'), 'utf8'), 'keep');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
