import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSpine } from '../candidate/architecture-diagram/scripts/compile.mjs';
import { absolute, readDiagram } from '../candidate/architecture-diagram/scripts/diagram.mjs';
import { edgeRoute } from '../candidate/architecture-diagram/scripts/routes.mjs';
import { routeZones } from '../candidate/architecture-diagram/scripts/zones.mjs';

for (const [from, to, expected] of [
  ['network', 'service', ['network']],
  ['service', 'network', ['network']],
  ['network', 'client', [null]],
  ['client', 'network', [null]],
]) {
  test(`scope terminal ${from} to ${to} stays on the correct side`, () => {
    const seed = {
      version: 2,
      view: { title: 'Ingress' },
      scopes: [{ id: 'network', label: 'Private network', parent: null, kind: 'network' }],
      components: [
        { id: 'service', label: 'service', role: 'service', inside: 'network' },
        { id: 'client', label: 'client', role: 'service', inside: null },
      ],
      relationships: [{ id: 'link', from, to, kind: 'main' }],
      flows: [{ sequence: ['link'] }],
    };
    const { xml } = compileSpine(seed);
    const { boxes, byId } = absolute(readDiagram(xml));
    assert.deepEqual(
      routeZones(edgeRoute(byId.get('link'), boxes), [{ id: 'network', box: boxes.get('network') }]),
      expected,
    );
  });
}
