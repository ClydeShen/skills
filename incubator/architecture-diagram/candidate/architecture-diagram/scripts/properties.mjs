// Derive the expected facts from the seed alone. No layout ranks, routing
// candidates or assertions embedded in the output participate in this check.
import { absolute, captionBox, inside, overlaps, plain, readDiagram, styleOf } from './diagram.mjs';
import { findBestEntry } from './find-icon.mjs';
import { boundaryPlacement, checkEmbeddedIcons, iconPlacement, sha256 } from './icons.mjs';
import { edgeRoute, segments } from './routes.mjs';
import { samePath, zoneModel } from './zones.mjs';

const text = (value) => plain(value).replace(/\s+/g, ' ');
const symbolKeys = ['shape', 'resIcon', 'grIcon', 'prIcon', 'vendorIcon', 'image'];
const usable = (b) => b && b.w > 0 && b.h > 0 && [b.x, b.y, b.w, b.h].every(Number.isFinite);

function reaches(p, b, artwork) {
  if (!usable(b)) return false;
  const dx = Math.max(b.x - p.x, p.x - b.x - b.w);
  const dy = Math.max(b.y - p.y, p.y - b.y - b.h);
  // Native stencils may inset a terminal to the visible contour of the
  // symbol. The XML port and container borders still have to be exact.
  return artwork ? Math.max(dx, dy) < 1 : Math.abs(Math.max(dx, dy)) < 1;
}

function cutsText([a, b], t) {
  const vertical = Math.abs(a.x - b.x) < 1;
  const [x, y, w, h] = vertical ? ['x', 'y', 'w', 'h'] : ['y', 'x', 'h', 'w'];
  return a[x] > t[x] && a[x] < t[x] + t[w] && Math.max(a[y], b[y]) > t[y] && Math.min(a[y], b[y]) < t[y] + t[h];
}

// Clip each observed segment against every box independently of the
// router's grid and directional costs. Work with continuous lengths so
// a short excursion between two outside vertices is still a violation.
export function observedZones(points, walls) {
  const visits = [];
  for (const [index, [p, q]] of segments(points).entries()) {
    if (p.x === q.x && p.y === q.y) continue;
    const intervals = [];
    const cuts = new Set([0, 1]);
    for (const { id, box } of walls) {
      let start = 0,
        end = 1,
        along = false;
      for (const [axis, span] of [
        ['x', 'w'],
        ['y', 'h'],
      ]) {
        const v = q[axis] - p[axis];
        const a = box[axis] - p[axis],
          b = a + box[span];
        if (v === 0) {
          if (a > 0 || b < 0) end = 0;
          if (!a || !b) along = true;
        } else {
          start = Math.max(start, Math.min(a / v, b / v));
          end = Math.min(end, Math.max(a / v, b / v));
        }
      }
      if (end <= start) continue;
      if (along) return { path: null, segment: index, wall: id };
      intervals.push({ start, end, id, area: box.w * box.h });
      cuts.add(start);
      cuts.add(end);
    }
    intervals.sort((a, b) => a.area - b.area);
    let last = 0;
    for (const t of [...cuts].sort((a, b) => a - b)) {
      if (last === t) continue;
      const mid = (last + t) / 2;
      const zone = intervals.find((v) => v.start < mid && mid < v.end)?.id ?? null;
      if (zone !== visits.at(-1)?.zone) visits.push({ zone, segment: index });
      last = t;
    }
  }
  return { path: visits.map((v) => v.zone), visits };
}

export function diagramProperties(seed, { entries, vendorIcons }) {
  const spec = structuredClone(seed);
  const zones = zoneModel(spec);
  const boundaries = spec.boundaries ?? [];
  const edges = spec.edges ?? [];
  const entities = [...boundaries, ...spec.nodes];
  const expected = new Map();
  const symbols = new Map();
  const want = (id, label, parent = '1', kind) => expected.set(id, { label, parent, kind });
  if (spec.title) want('title', spec.title);
  for (const item of entities) {
    const scope = zones.parent.has(item.id);
    const parent = scope ? item.parent : item.boundary;
    want(item.id, item.label || item.id, parent ?? '1');
    const entry = item.iconTitle && findBestEntry(entries, item.vendor, item.iconTitle, scope);
    const placement = entry && (scope ? boundaryPlacement(entry) : iconPlacement(entry));
    let id = item.id;
    if (placement?.marker) {
      id += '-mark';
      want(id, '', item.id);
    }
    symbols.set(id, styleOf(placement?.marker?.style ?? placement?.style));
  }
  const paths = new Map();
  for (const e of edges) {
    want(e.id, [e.step, e.label].filter(Boolean).join(' '), '1', e.kind);
    paths.set(e.id, e.zones ?? zones.directPath(e));
  }
  if (spec.key?.length) want('key', 'Key');
  for (const [i, item] of (spec.key ?? []).entries()) {
    const row = 'key-row-' + i;
    want(row, '', 'key');
    want(row + '-sample', '', row);
    want(row + '-meaning', item.label, row);
    want(row + '-line', '', '1', item.kind);
  }
  const table = spec.notesTable;
  if (table) {
    want('notes-table', table.title);
    want('notes-header', '', 'notes-table');
    for (const [i, label] of table.headers.entries()) want('notes-header-' + i, label, 'notes-header');
    table.rows.forEach((values, i) => {
      const row = 'notes-row-' + i;
      want(row, '', 'notes-table');
      for (const [j, label] of values.entries()) want(row + '-c' + j, label, row);
    });
  }

  return function verify(xml, render) {
    const cells = readDiagram(xml);
    const { byId, boxes } = absolute(cells);
    const errors = [];
    const seen = new Set();
    const violations = [];
    const fail = (id, reason, details = {}) => {
      violations.push({ id, reason, ...details });
      errors.push(id + ': ' + reason);
    };
    for (const cell of cells) {
      if (seen.has(cell.id)) fail(cell.id, 'duplicate cell');
      seen.add(cell.id);
      if (!expected.has(cell.id) && !['0', '1'].includes(cell.id)) fail(cell.id, 'unexpected cell');
    }
    for (const [id, { label, parent, kind }] of expected) {
      const cell = byId.get(id);
      if (!cell) {
        fail(id, 'missing cell');
        continue;
      }
      if (cell.parent !== parent) fail(id, 'expected parent ' + parent + ', found ' + cell.parent);
      if (text(cell.value) !== text(label)) fail(id, 'expected "' + label + '", found "' + text(cell.value) + '"');
      const s = cell.style;
      if (cell.visible === '0' || s.opacity === '0' || (label && (s.noLabel === '1' || s.textOpacity === '0')))
        fail(id, 'hidden content');
      if (kind) {
        if (
          cell.edge !== '1' ||
          s.endArrow !== 'block' ||
          s.startArrow !== 'none' ||
          s.endFill !== '1' ||
          s.strokeColor === 'none' ||
          s.strokeOpacity === '0' ||
          s.strokeWidth === '0'
        )
          fail(id, 'expected a visible single arrow toward the target');
        if ((s.dashed === '1') !== (kind === 'support')) fail(id, 'line does not represent ' + kind);
        if (!paths.has(id) && (cell.source || cell.target)) fail(id, 'key sample cannot be a connection');
      } else if (cell.vertex !== '1' || !usable(boxes.get(id))) fail(id, 'missing vertex geometry');
      const symbol = symbols.get(id);
      if (symbol && symbolKeys.some((k) => !(k === 'image' && symbol.vendorIcon) && s[k] !== symbol[k]))
        fail(id, 'icon differs from the seed');
    }
    try {
      checkEmbeddedIcons(xml, vendorIcons);
    } catch (error) {
      errors.push(error.message);
    }

    // Use actual rectangles and polylines, including those returned by the
    // viewer when available. The editable parent alone cannot prove which
    // side of a boundary the reader will see a component on.
    function geometry(rects, metrics) {
      const layer = metrics ? 'render' : 'XML';
      const walls = boundaries.map(({ id }) => ({ id, box: rects.get(id) }));
      for (const item of entities) {
        const { id } = item;
        const box = rects.get(id);
        const cell = byId.get(id);
        if (!cell || !usable(box)) {
          fail(id, layer + ' has no visible bounds');
          continue;
        }
        const scope = zones.parent.has(id);
        if ((cell.style.container === '1') !== scope) fail(id, 'wrong container type');
        const parent = (scope ? item.parent : item.boundary) ?? null;
        const chain = zones.ancestry(parent);
        const actual = metrics?.get(id);
        if (metrics && (actual?.parent !== (parent ?? '1') || !usable(actual?.text)))
          fail(id, 'rendered parent or caption is missing or incorrect');
        const caption = metrics ? actual?.text : captionBox(cell, box);
        const parts = [box, caption].filter(usable);
        for (const wall of walls) {
          if (!usable(wall.box) || (scope && zones.ancestry(wall.id).includes(id))) continue;
          const member = chain.includes(wall.id);
          if (parts.some((part) => (member ? !inside(part, wall.box) : overlaps(part, wall.box))))
            fail(id, layer + ' must be ' + (member ? 'inside ' : 'outside ') + wall.id, {
              code: 'MEMBERSHIP',
              zone: wall.id,
              inside: member,
            });
        }
      }
      for (const e of edges) {
        const cell = byId.get(e.id);
        if (!cell) continue;
        const link = metrics ? metrics.get(e.id) : cell;
        if (link?.source !== e.from || link?.target !== e.to) fail(e.id, layer + ' expected ' + e.from + ' to ' + e.to);
        const route = metrics ? link?.points : edgeRoute(cell, rects);
        const path = paths.get(e.id);
        const trace =
          Array.isArray(route) &&
          route.length > 1 &&
          walls.every((w) => usable(w.box)) &&
          route.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)) &&
          observedZones(route, walls);
        const actual = trace?.path;
        if (!actual || !samePath(path, actual)) {
          const index = trace?.visits?.findIndex((v, i) => v.zone !== path[i]);
          const segment = trace?.segment ?? trace?.visits?.[index]?.segment ?? trace?.visits?.at(-1)?.segment;
          fail(e.id, layer + ' expected zones ' + JSON.stringify(path) + ', found ' + JSON.stringify(actual), {
            code: 'ZONE_PATH',
            expected: path,
            actual,
            segment,
            wall: trace?.wall,
          });
          continue;
        }
        const terminal = (p, id) =>
          reaches(p, rects.get(id), metrics && !zones.parent.has(id) && symbols.get(id)?.shape);
        if (!terminal(route[0], e.from) || !terminal(route.at(-1), e.to))
          fail(e.id, layer + ' line does not reach the specified terminals');
        const parts = segments(route);
        if (parts.some(([p, q]) => Math.min(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= 2))
          fail(e.id, layer + ' route has a diagonal segment');
        if (!metrics) continue;
        if (expected.get(e.id).label && !usable(link.text)) fail(e.id, 'missing rendered label');
        for (const { id } of entities) {
          const label = metrics.get(id)?.text;
          if (usable(label) && parts.some((part) => cutsText(part, label)))
            fail(e.id, 'rendered line crosses text of ' + id, {
              code: 'TEXT_COLLISION',
              other: id,
              segment: parts.findIndex((part) => cutsText(part, label)),
            });
        }
      }
    }
    geometry(boxes);
    if (render !== undefined) {
      if (render?.input_sha256 && render.input_sha256 !== sha256(xml))
        errors.push('Viewer metrics are stale. Render the current diagram again.');
      if (!Array.isArray(render?.metrics)) errors.push('Missing viewer metrics.');
      else {
        const metrics = new Map(render.metrics.map((m) => [m.id, m]));
        geometry(new Map(render.metrics.map((m) => [m.id, m.bounds])), metrics);
      }
    }
    return {
      ok: !errors.length,
      nodes: spec.nodes.length,
      boundaries: boundaries.length,
      edges: edges.length,
      rendered: render !== undefined,
      violations,
      errors: [...new Set(errors)],
    };
  };
}
