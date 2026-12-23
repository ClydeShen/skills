import { zoneModel } from './zones.mjs';

export class SeedError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isId = (value) => isText(value) && value === value.trim() && !Array.from(value).some((char) => char < ' ');
const isScope = (value) => value === null || isId(value);
const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);
const isStep = (value) => Number.isSafeInteger(value) && value > 0;
const listOf = (isType) => (value) => Array.isArray(value) && value.every(isType);
const isIds = listOf(isId);
const isKind = (value) => value === 'main' || value === 'support';

function checkFields(value, name, required, optional = {}) {
  if (!isObject(value)) throw new SeedError('INVALID_FIELD', `${name} must be an object.`);
  for (const key of Object.keys(value))
    if (!Object.hasOwn(required, key) && !Object.hasOwn(optional, key))
      throw new SeedError('UNKNOWN_FIELD', `Unsupported field ${name}.${key}.`);
  for (const [key, accepts] of Object.entries(required))
    if (!Object.hasOwn(value, key) || !accepts(value[key]))
      throw new SeedError('INVALID_FIELD', `Supply a valid ${name}.${key} as described in --schema.`);
  for (const [key, accepts] of Object.entries(optional))
    if (Object.hasOwn(value, key) && !accepts(value[key]))
      throw new SeedError('INVALID_FIELD', `Supply a valid ${name}.${key} as described in --schema, or omit it.`);
}

function expandRelationships(relationships, componentIds, usedIds) {
  const expanded = new Map();
  for (const { id, from, to, kind, label, via = [], zones, evidence } of relationships) {
    for (const hop of via)
      if (!componentIds.has(hop)) throw new SeedError('INVALID_VIA', `${id}: ${hop} must name a component in via.`);
    const chain = [from, ...via, to];
    if (new Set(chain).size !== chain.length)
      throw new SeedError('INVALID_VIA', `${id}: use distinct endpoints and intermediaries in the hop chain.`);
    if (via.length && (zones || evidence))
      throw new SeedError(
        'INVALID_ZONE_PATH',
        `${id}: omit zones and evidence for via; each hop follows the minimal path implied by membership.`,
      );
    if (evidence && !zones)
      throw new SeedError('INVALID_ZONE_PATH', `${id}: evidence requires an exceptional zones path.`);
    const hops = [{ id, from, to: chain[1], kind, label, zones, evidence }];
    for (let i = 1; i < chain.length - 1; i++) {
      const base = `${id}-hop-${i + 1}`;
      let hopId = base;
      for (let suffix = 2; usedIds.has(hopId); suffix++) hopId = `${base}-${suffix}`;
      usedIds.add(hopId);
      hops.push({ id: hopId, from: chain[i], to: chain[i + 1], kind });
    }
    expanded.set(id, hops);
  }
  return expanded;
}

function derivePaths(flows, expanded) {
  const numbers = new Set();
  const used = new Set();
  const numbered = new Map();
  const paths = [];
  for (const [i, flow] of flows.entries()) {
    checkFields(flow, `flows[${i}]`, { sequence: (list) => isIds(list) && list.length > 0 }, { step: isStep });
    const { step, sequence } = flow;
    if (numbers.has(step)) throw new SeedError('DUPLICATE_STEP', `Source step ${step} may appear only once.`);
    if (step !== undefined) numbers.add(step);
    let previous;
    for (const [j, id] of sequence.entries()) {
      const hops = expanded.get(id);
      if (!hops) throw new SeedError('INVALID_FLOW', `flows[${i}].sequence references missing relationship "${id}".`);
      if (used.has(id))
        throw new SeedError(
          'INVALID_FLOW',
          `Relationship "${id}" already appears in a flow. In flows[${i}].sequence, start with the first new interaction.`,
        );
      used.add(id);
      if (j === 0 && step !== undefined) numbered.set(hops[0], step);
      if (hops[0].kind === 'support') {
        previous = undefined;
        continue;
      }
      for (const hop of hops) {
        if (previous?.to !== hop.from) paths.push([]);
        paths.at(-1).push(hop.id);
        previous = hop;
      }
    }
  }
  for (const [id, hops] of expanded)
    if (hops[0].kind === 'main' && hops.length > 1 && !used.has(id)) paths.push(hops.map((hop) => hop.id));
  for (const [hop, step] of numbered) hop.step = step;
  return paths;
}

const SPINE_SEARCH_LIMIT = 50000;

function checkSpineIds(spine, direction, componentIds, scopeIds) {
  if (direction !== 'lr' && direction !== 'tb')
    throw new SeedError('INVALID_SPINE', 'Set view.direction to "lr" or "tb", or omit it for "lr".');
  if (spine === undefined) return;
  if (!Array.isArray(spine) || spine.length < 2)
    throw new SeedError('INVALID_SPINE', 'Give view.spine at least 2 component ids in reading order, or omit it.');
  for (const id of spine) {
    if (scopeIds.has(id))
      throw new SeedError('INVALID_SPINE', `view.spine: ${id} is a scope. List component ids only.`);
    if (typeof id !== 'string' || !componentIds.has(id))
      throw new SeedError('INVALID_SPINE', `view.spine: ${String(id)} must name a component.`);
  }
  if (new Set(spine).size !== spine.length)
    throw new SeedError('INVALID_SPINE', 'view.spine lists each component at most once.');
}

function shortestMainPath(from, to, visited, mainHops) {
  const queue = [[from]];
  const seen = new Set([...visited, from]);
  while (queue.length) {
    const path = queue.shift();
    for (const hop of mainHops) {
      if (hop.from !== path.at(-1) || seen.has(hop.to)) continue;
      if (hop.to === to) return [...path.slice(1), to];
      seen.add(hop.to);
      queue.push([...path, hop.to]);
    }
  }
}

function connectSpine(spine, scopeIds, edges) {
  const mainHops = edges.filter(({ kind, from, to }) => kind === 'main' && !scopeIds.has(from) && !scopeIds.has(to));
  const adjacent = (a, b) => mainHops.some(({ from, to }) => (from === a && to === b) || (from === b && to === a));
  const calls = (a, b) => mainHops.some(({ from, to }) => from === a && to === b);
  const onlySupports = (id) => !mainHops.some(({ from, to }) => from === id || to === id);
  const connected = [spine[0]];
  for (const id of spine.slice(1)) {
    if (connected.includes(id)) continue;
    const last = connected.at(-1);
    const steps = adjacent(last, id) ? [id] : shortestMainPath(last, id, connected, mainHops);
    const isBranch = calls(connected.at(-2), id);
    if (steps) connected.push(...steps);
    else if (!isBranch && !onlySupports(id))
      throw new SeedError(
        'INVALID_SPINE',
        `view.spine: no main path leads from ${last} to ${id}. Add the missing relationship or correct the spine.`,
      );
  }
  if (connected.length < 2)
    throw new SeedError(
      'INVALID_SPINE',
      `view.spine: ${spine[0]} has no main path to another listed component. Check which relationships are main, or omit the spine.`,
    );
  return connected;
}

function deriveSpine(components, scopeIds, edges) {
  const main = edges.filter((hop) => hop.kind === 'main' && !scopeIds.has(hop.from) && !scopeIds.has(hop.to));
  const out = new Map();
  for (const hop of main) out.set(hop.from, [...(out.get(hop.from) ?? []), hop.to]);
  const incoming = new Set(main.map((hop) => hop.to));
  let starts = components.filter(({ role }) => role === 'actor').map(({ id }) => id);
  if (!starts.length)
    starts = components.filter(({ role, id }) => role === 'entry' && !incoming.has(id)).map(({ id }) => id);
  let best = [];
  let budget = SPINE_SEARCH_LIMIT;
  const walk = (path) => {
    if (budget-- <= 0) return;
    if (path.length > best.length) best = [...path];
    for (const next of out.get(path.at(-1)) ?? []) {
      if (path.includes(next)) continue;
      path.push(next);
      walk(path);
      path.pop();
    }
  };
  for (const start of starts) walk([start]);
  return best.length >= 2 ? best : [];
}

const identity = { vendor: isText, icon: isText };
const entity = { id: isId, label: isText };

export function normalizeSeed(spec, errors) {
  if (!isObject(spec) || !Object.hasOwn(spec, 'version')) return spec;
  if (spec.version !== 2)
    throw new SeedError('INVALID_VERSION', 'Use seed version 2. See --schema for the current format.');
  checkFields(
    spec,
    'seed',
    {
      version: (value) => value === 2,
      view: isObject,
      scopes: listOf(isObject),
      components: (list) => listOf(isObject)(list) && list.length > 0,
      relationships: listOf(isObject),
      flows: listOf(isObject),
    },
    { key: listOf(isObject), notesTable: isObject },
  );
  checkFields(spec.view, 'view', { title: isText }, { spine: () => true, direction: () => true });

  const usedIds = new Set();
  for (const [list, name, required, optional] of [
    [spec.scopes, 'scopes', { ...entity, parent: isScope, kind: isText }, identity],
    [
      spec.components,
      'components',
      { ...entity, inside: isScope, role: isText },
      { ...identity, icon: (value) => value === null || isText(value), outside: isIds, unknown: isIds },
    ],
    [
      spec.relationships,
      'relationships',
      { id: isId, from: isId, to: isId, kind: isKind },
      { label: isText, via: isIds, zones: listOf(isScope), evidence: isText },
    ],
  ]) {
    for (const [i, item] of list.entries()) {
      checkFields(item, `${name}[${i}]`, required, optional);
      if (usedIds.has(item.id)) throw new SeedError('DUPLICATE_ID', `Duplicate id ${item.id}.`);
      usedIds.add(item.id);
    }
  }

  const { scopes: boundaries, components, relationships, flows, notesTable } = spec;
  const scopeIds = new Set(boundaries.map(({ id }) => id));
  const componentIds = new Set(components.map(({ id }) => id));
  for (const { id, from, to } of relationships)
    for (const endpoint of [from, to])
      if (!scopeIds.has(endpoint) && !componentIds.has(endpoint))
        throw new SeedError('INVALID_ENDPOINT', `${id}: ${endpoint} must name a scope or component.`);

  const { ancestry } = zoneModel({ boundaries, nodes: [] });
  const nodes = components.map(({ inside, outside = [], unknown = [], ...node }) => {
    const included = ancestry(inside);
    for (const id of [...(inside === null ? [] : [inside]), ...outside, ...unknown])
      if (!scopeIds.has(id)) throw new SeedError('INVALID_MEMBERSHIP', `${node.id}: missing scope ${id}.`);
    for (const id of outside)
      if (included.includes(id))
        throw new SeedError('INVALID_MEMBERSHIP', `${node.id}: membership both includes and excludes ${id}.`);
    if (unknown.length)
      throw new SeedError(
        'UNKNOWN_MEMBERSHIP',
        `${node.id}: membership in ${unknown.join(', ')} is unknown. Resolve it or coarsen the view.`,
      );
    return { ...node, boundary: inside };
  });

  const expanded = expandRelationships(relationships, componentIds, usedIds);
  let primaryPaths = [];
  try {
    primaryPaths = derivePaths(flows, expanded);
  } catch (error) {
    if (!(error instanceof SeedError) || errors === undefined) throw error;
    errors.push({ code: error.code, message: error.message });
  }
  const edges = [...expanded.values()].flat();
  const key = spec.key ? [...spec.key] : [];
  const kinds = new Set(relationships.map(({ kind }) => kind));
  for (const [i, row] of key.entries()) checkFields(row, `key[${i}]`, { kind: isKind, label: isText });
  if (new Set(key.map(({ kind }) => kind)).size !== key.length)
    throw new SeedError('INVALID_KEY', 'Use at most one Key entry for each line kind.');
  if (kinds.size > 1) {
    for (const [kind, label] of [
      ['main', 'Primary interactions'],
      ['support', 'Supporting interactions'],
    ])
      if (!key.some((item) => item.kind === kind)) key.push({ kind, label });
  }
  const direction = spec.view.direction ?? 'lr';
  checkSpineIds(spec.view.spine, direction, componentIds, scopeIds);
  const spine = spec.view.spine
    ? connectSpine(spec.view.spine, scopeIds, edges)
    : deriveSpine(components, scopeIds, edges);
  if (notesTable) checkFields(notesTable, 'notesTable', { title: isText, headers: Array.isArray, rows: Array.isArray });
  return { title: spec.view.title, boundaries, nodes, edges, key, notesTable, primaryPaths, spine, direction };
}
