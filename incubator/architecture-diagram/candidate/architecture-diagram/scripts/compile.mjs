import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { upstreamVersion } from './catalog.mjs';
import { layoutCells } from './cell-layout.mjs';
import { COLOR, SPACING, STYLE_PRESETS } from './design-tokens.mjs';
import { finalize } from './finalize.mjs';
import {
  findBestEntry,
  scoreTitleMatches,
  stripVendorPrefix,
  suggestTitles,
  tokenizeNormalized,
} from './find-icon.mjs';
import { boundaryPlacement, iconEntries, loadVendorIcons } from './icons.mjs';
import {
  adjustTablesAndPageAfterRouting,
  buildHierarchy,
  escapeXml,
  formatLabel,
  layoutTables,
  makeGrid,
  routeEdges,
  setStyleKey,
} from './ortho-layout.mjs';

export function getSchemaDoc() {
  return {
    spec_fields: {
      title: 'string (diagram h1 title)',
      boundaries: [
        {
          id: 'string (unique)',
          label: 'string (title, e.g. "Spoke VNets ×3: dev, test, prod")',
          parent: 'string | null (parent boundary id)',
          kind: '"cloud" | "account" | "network" | "logical"',
          vendor: 'string? ("AWS" | "Azure" | "Google Cloud")',
          iconTitle: 'string? (exact title from find-icon.mjs --boundary)',
          level: '"major" | "minor"',
        },
      ],
      nodes: [
        {
          id: 'string (unique)',
          label: 'string (short caption)',
          boundary: 'string | null (boundary id)',
          vendor: 'string? ("AWS" | "Azure" | ...)',
          iconTitle: 'string? (exact title from find-icon.mjs --batch)',
          cell: '[col, row] (integers; one node per cell; columns grow right, rows grow down)',
        },
      ],
      edges: [
        {
          id: 'string (unique)',
          from: 'string (node or boundary id)',
          to: 'string (node or boundary id)',
          kind: '"main" | "support" (solid vs dashed)',
          step: 'integer? (1..N)',
          label: 'string? (1-3 word verb/protocol)',
          flow: 'string? (e.g. "api", "dns")',
        },
      ],
      key: [{ kind: '"main" | "support"', label: 'string' }],
      notesTable: '{ title, headers: string[], rows: string[][] } (optional)',
    },
    example: {
      title: 'Web API on AWS',
      boundaries: [
        {
          id: 'aws',
          label: 'AWS Cloud',
          parent: null,
          kind: 'cloud',
          vendor: 'AWS',
          iconTitle: 'AWS Cloud',
          level: 'major',
        },
        {
          id: 'vpc',
          label: 'App VPC',
          parent: 'aws',
          kind: 'network',
          vendor: 'AWS',
          iconTitle: 'VPC',
          level: 'minor',
        },
      ],
      nodes: [
        {
          id: 'api',
          label: 'API Gateway',
          boundary: 'aws',
          vendor: 'AWS',
          iconTitle: 'API Gateway',
          cell: [0, 0],
        },
        {
          id: 'fn',
          label: 'Lambda',
          boundary: 'vpc',
          vendor: 'AWS',
          iconTitle: 'Lambda',
          cell: [1, 0],
        },
      ],
      edges: [
        {
          id: 'e1',
          from: 'api',
          to: 'fn',
          kind: 'main',
          step: 1,
          label: 'invoke',
        },
      ],
      key: [{ kind: 'main', label: 'Solid: API request' }],
    },
    commands: [
      'node scripts/find-icon.mjs --boundary --batch "AWS Cloud,VPC"',
      'node scripts/find-icon.mjs --batch "API Gateway,Lambda"',
      'node scripts/compile.mjs --validate spec.json',
      'node scripts/compile.mjs spec.json diagram.drawio [--grid 16]',
    ],
  };
}

const STORE_NODE_RE =
  /\b(?:queue|sqs|service\s*bus|event\s*hub|kafka|topic|secret|key\s*vault|kms|parameter\s*store|app\s*config|config|repo|repository|git|registry|acr|ecr|s3|bucket|blob|storage)\b/i;
const PULL_LABEL_RE = /\b(?:read|reads|reading|pull|pulls|pulling|poll|polls|polling|sync|syncs|syncing)\b/i;
const VERB_PREFIX_RE = /^(Forward|Route|Send|Call|Query|Invoke|Push|Pull|Sync|Inspect|Resolve)\b/i;
const ROUTE_NOUN_PREFIX_RE = /^Route\s+(?:53|Tables?|Filters?|Servers?|Reflectors?)\b/i;
const FORBIDDEN_TEXT_RE = /[·→←↔⇒•●]|<-+>?|-+>/;
const FLATTENED_BOUNDARY_RE = /\b(VPC|VNet|Subnet|Account|Region)\b/i;
const ACTOR_NODE_RE =
  /\b(Customer|Customers|User|Users|Employee|Employees|Shopper|Shoppers|Staff|Developer|Developers|Admin|Admins)\b/i;
const BOUNDARY_ENTRY_TITLES = new Set([
  'Microsoft Azure',
  'Google Cloud',
  'Subscriptions',
  'Resource Groups',
  'Management Groups',
  'Virtual Networks',
  'Subnet',
  'Landing Zone',
  'Networking',
  'Kubernetes',
]);
const BOUNDARY_ALIASES = {
  vnet: ['virtual', 'networks'],
  vnets: ['virtual', 'networks'],
  az: ['availability', 'zone'],
  gcp: ['google', 'cloud'],
  sub: ['subnet', 'subscriptions'],
  rg: ['resource', 'groups'],
  k8s: ['kubernetes'],
  cloud: ['cloud', 'azure', 'aws', 'google'],
  account: ['account', 'subscriptions', 'management', 'groups'],
  network: ['vpc', 'virtual', 'networks', 'subnet', 'networking'],
};
const BOUNDARY_KIND_RE = {
  cloud: /\b(cloud|azure|region)\b/i,
  account: /\b(account|subscription|group)\b/i,
  network: /\b(vpc|virtual networks?|subnet|networking|zone)\b/i,
};

function isBoundaryEntry(entry) {
  return entry?.palette === 'aws4Groups' || BOUNDARY_ENTRY_TITLES.has(entry?.title);
}

function suggestBoundaryTitles(entries, query, { vendor = null, kind = null, label = null, limit = 3 } = {}) {
  const rawQueries = [query, label].filter((v) => typeof v === 'string' && v.trim());
  const rawTokens = tokenizeNormalized(rawQueries.join(' '), { stripVendor: false });
  const strippedTokens = rawQueries.flatMap((q) => {
    const s = stripVendorPrefix(q);
    return s && s.toLowerCase() !== q.trim().toLowerCase() ? tokenizeNormalized(s, { stripVendor: false }) : [];
  });
  const expanded = new Set([...rawTokens, ...strippedTokens]);
  for (const t of [...expanded]) {
    for (const alias of BOUNDARY_ALIASES[t] || []) {
      for (const norm of tokenizeNormalized(alias, { stripVendor: false })) expanded.add(norm);
    }
  }
  const qLow = stripVendorPrefix(String(query || label || '')).toLowerCase();

  let pool = entries.filter((e) => e.usable !== false);
  if (vendor) {
    const vPool = pool.filter((e) => e.vendor?.toLowerCase() === vendor.toLowerCase());
    if (vPool.length) pool = vPool;
  }

  const bestByTitle = new Map();
  for (const e of pool) {
    if (!e.title) continue;
    const isBnd = isBoundaryEntry(e);
    const tLow = stripVendorPrefix(e.title).toLowerCase();
    const tTokens = tokenizeNormalized(e.title, { stripVendor: false });
    const tSet = new Set(tTokens);
    let overlap = 0;
    for (const qt of expanded) {
      if (tSet.has(qt)) overlap += 1;
      else if (qt.length >= 3 && tTokens.some((tt) => tt.length >= 3 && (tt.includes(qt) || qt.includes(tt))))
        overlap += 0.5;
    }
    const substr =
      qLow &&
      tLow &&
      (tLow === qLow || (tLow.length >= 3 && qLow.length >= 3 && (tLow.includes(qLow) || qLow.includes(tLow))))
        ? 0.8
        : 0;
    const kindHit = kind && BOUNDARY_KIND_RE[kind]?.test(e.title) ? 4 : 0;
    if (!isBnd && overlap === 0 && !substr) continue;
    const unionSize = new Set([...expanded, ...tSet]).size || 1;
    const score = (isBnd ? 10 : 0) + kindHit + overlap * 2 + overlap / unionSize + substr;
    const prev = bestByTitle.get(e.title);
    if (!prev || score > prev.score) bestByTitle.set(e.title, { title: e.title, score });
  }

  return [...bestByTitle.values()]
    .sort((a, b) => b.score - a.score || a.title.length - b.title.length || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map((x) => x.title);
}

export function validateSpec(spec, entries) {
  const errors = [];
  const warnings = [];

  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    return {
      ok: false,
      errors: [{ code: 'INVALID_SPEC', message: 'Spec must be a JSON object.' }],
      warnings,
    };
  }

  const checkText = (value, meta) => {
    if (typeof value !== 'string' || !value) return;
    const m = value.match(FORBIDDEN_TEXT_RE);
    if (m) {
      const text = value.trim();
      errors.push({
        code: 'FORBIDDEN_TEXT_SYMBOL',
        ...meta,
        symbol: m[0],
        text,
        message: `Remove separator/arrow symbol "${m[0]}" in "${text}"; model nested boundaries as boundaries[] and relationships as edges[].`,
      });
    }
  };

  checkText(spec.title, { field: 'title' });

  const boundaries = Array.isArray(spec.boundaries) ? spec.boundaries : [];
  const nodes = Array.isArray(spec.nodes) ? spec.nodes : [];
  const edges = Array.isArray(spec.edges) ? spec.edges : [];
  const keyItems = Array.isArray(spec.key) ? spec.key : [];

  for (const b of boundaries) checkText(b?.label, { field: 'boundaries[].label', id: b?.id || null });
  for (const n of nodes) checkText(n?.label, { field: 'nodes[].label', id: n?.id || null });
  for (const e of edges) checkText(e?.label, { field: 'edges[].label', id: e?.id || null });
  for (let idx = 0; idx < keyItems.length; idx += 1) {
    checkText(keyItems[idx]?.label, { field: `key[${idx}].label` });
  }
  if (spec.notesTable && typeof spec.notesTable === 'object') {
    checkText(spec.notesTable.title, { field: 'notesTable.title' });
    if (Array.isArray(spec.notesTable.headers)) {
      for (let idx = 0; idx < spec.notesTable.headers.length; idx += 1) {
        checkText(spec.notesTable.headers[idx], { field: `notesTable.headers[${idx}]` });
      }
    }
    if (Array.isArray(spec.notesTable.rows)) {
      for (let rIdx = 0; rIdx < spec.notesTable.rows.length; rIdx += 1) {
        const row = spec.notesTable.rows[rIdx];
        if (Array.isArray(row)) {
          for (let cIdx = 0; cIdx < row.length; cIdx += 1) {
            checkText(row[cIdx], { field: `notesTable.rows[${rIdx}][${cIdx}]` });
          }
        }
      }
    }
  }

  const boundaryIds = new Set();
  const boundaryMap = new Map();
  for (const b of boundaries) {
    if (!b?.id) {
      errors.push({ code: 'MISSING_ID', kind: 'boundary', message: 'Boundary is missing an id.' });
      continue;
    }
    if (boundaryIds.has(b.id)) {
      errors.push({ code: 'DUPLICATE_ID', kind: 'boundary', id: b.id, message: `Duplicate boundary id "${b.id}".` });
    } else {
      boundaryIds.add(b.id);
      boundaryMap.set(b.id, b);
    }
  }

  const nodeIds = new Set();
  const nodeMap = new Map();
  for (const n of nodes) {
    if (!n?.id) {
      errors.push({ code: 'MISSING_ID', kind: 'node', message: 'Node is missing an id.' });
      continue;
    }
    if (nodeIds.has(n.id)) {
      errors.push({ code: 'DUPLICATE_ID', kind: 'node', id: n.id, message: `Duplicate node id "${n.id}".` });
    } else if (boundaryIds.has(n.id)) {
      errors.push({ code: 'ID_COLLISION', id: n.id, message: `Node id "${n.id}" collides with a boundary id.` });
    } else {
      nodeIds.add(n.id);
      nodeMap.set(n.id, n);
    }
  }

  const edgeIds = new Set();
  for (const e of edges) {
    if (!e?.id) {
      errors.push({ code: 'MISSING_ID', kind: 'edge', message: 'Edge is missing an id.' });
      continue;
    }
    if (edgeIds.has(e.id)) {
      errors.push({ code: 'DUPLICATE_ID', kind: 'edge', id: e.id, message: `Duplicate edge id "${e.id}".` });
    } else {
      edgeIds.add(e.id);
    }
  }

  for (const b of boundaries) {
    if (b.parent != null && !boundaryIds.has(b.parent)) {
      errors.push({
        code: 'DANGLING_BOUNDARY_PARENT',
        id: b.id,
        parent: b.parent,
        message: `Boundary "${b.id}" references missing parent "${b.parent}".`,
      });
    }
    if (b.parent && boundaryMap.has(b.parent)) {
      const seen = new Set([b.id]);
      let cur = boundaryMap.get(b.parent);
      while (cur) {
        if (seen.has(cur.id)) {
          errors.push({
            code: 'BOUNDARY_CYCLE',
            id: b.id,
            message: `Boundary "${b.id}" has a parent cycle through "${cur.id}".`,
          });
          break;
        }
        seen.add(cur.id);
        cur = cur.parent ? boundaryMap.get(cur.parent) : null;
      }
    }
    const isBoundaryKind = ['cloud', 'account', 'network'].includes(b.kind);
    if (b.iconTitle) {
      const hit = findBestEntry(entries, b.vendor, b.iconTitle, true);
      const bp = hit ? boundaryPlacement(hit) : null;
      if (!hit || !bp) {
        errors.push({
          code: 'UNKNOWN_ICON_TITLE',
          kind: 'boundary',
          id: b.id,
          vendor: b.vendor || null,
          iconTitle: b.iconTitle,
          did_you_mean: suggestBoundaryTitles(entries, b.iconTitle, {
            vendor: b.vendor || null,
            kind: b.kind || null,
            label: b.label || null,
            limit: 3,
          }),
          message: `Unknown iconTitle "${b.iconTitle}" on boundary "${b.id}"${b.vendor ? ` (vendor: ${b.vendor})` : ''}.`,
        });
      } else if (isBoundaryKind && !isBoundaryEntry(hit)) {
        warnings.push({
          code: 'NON_BOUNDARY_ICON_TITLE',
          kind: 'boundary',
          id: b.id,
          vendor: b.vendor || null,
          iconTitle: b.iconTitle,
          did_you_mean: suggestBoundaryTitles(entries, b.iconTitle, {
            vendor: b.vendor || null,
            kind: b.kind || null,
            label: b.label || null,
            limit: 3,
          }),
          message: `iconTitle "${b.iconTitle}" on ${b.kind} boundary "${b.id}" is a service icon rather than a boundary entry.`,
        });
      }
    } else if (b.vendor && isBoundaryKind) {
      warnings.push({
        code: 'MISSING_BOUNDARY_ICON_TITLE',
        kind: 'boundary',
        id: b.id,
        vendor: b.vendor,
        boundaryKind: b.kind,
        did_you_mean: suggestBoundaryTitles(entries, b.label || b.kind, {
          vendor: b.vendor,
          kind: b.kind,
          label: b.label || null,
          limit: 3,
        }),
        message: `Boundary "${b.id}" (${b.vendor} ${b.kind}) is missing iconTitle; look up an exact boundary iconTitle via find-icon.mjs --boundary.`,
      });
    }
  }

  const effectiveVendor = (node) => {
    if (node.vendor) return node.vendor;
    const seen = new Set();
    let cur = node.boundary ? boundaryMap.get(node.boundary) : null;
    while (cur && !seen.has(cur.id)) {
      if (cur.vendor) return cur.vendor;
      seen.add(cur.id);
      cur = cur.parent ? boundaryMap.get(cur.parent) : null;
    }
    return null;
  };

  const isInsideDeploymentBoundary = (boundaryId) => {
    const seen = new Set();
    let cur = boundaryId ? boundaryMap.get(boundaryId) : null;
    while (cur && !seen.has(cur.id)) {
      if (['cloud', 'account', 'network'].includes(cur.kind)) return true;
      seen.add(cur.id);
      cur = cur.parent ? boundaryMap.get(cur.parent) : null;
    }
    return false;
  };

  for (const n of nodes) {
    if (n.boundary != null && !boundaryIds.has(n.boundary)) {
      errors.push({
        code: 'DANGLING_NODE_BOUNDARY',
        id: n.id,
        boundary: n.boundary,
        message: `Node "${n.id}" references missing boundary "${n.boundary}".`,
      });
    }
    if (n.label && ACTOR_NODE_RE.test(n.label) && n.boundary && isInsideDeploymentBoundary(n.boundary)) {
      warnings.push({
        code: 'ACTOR_INSIDE_BOUNDARY',
        id: n.id,
        label: n.label,
        boundary: n.boundary,
        message: `Actor/person node "${n.id}" ("${n.label}") is placed inside deployment boundary "${n.boundary}". Keep people outside cloud/deployment boundaries (set boundary: null).`,
      });
    }
    if (n.label && FLATTENED_BOUNDARY_RE.test(n.label)) {
      const bnd = n.boundary ? boundaryMap.get(n.boundary) : null;
      if (!bnd || (!bnd.parent && bnd.kind === 'cloud')) {
        warnings.push({
          code: 'FLATTENED_BOUNDARY',
          id: n.id,
          boundary: n.boundary || null,
          label: n.label,
          message: `Node "${n.id}" embeds a boundary name in its caption; model VPC/VNet/Account/Region as a nested boundary in boundaries[] instead.`,
        });
      }
    }
    const trimmedLabel = typeof n.label === 'string' ? n.label.trim() : '';
    const verbMatch =
      trimmedLabel && !ROUTE_NOUN_PREFIX_RE.test(trimmedLabel) ? trimmedLabel.match(VERB_PREFIX_RE) : null;
    if (verbMatch) {
      const verb = verbMatch[1];
      const verbRe = new RegExp(`\\b${verb}\\b`, 'i');
      const matchingEdges = edges
        .filter((e) => (e.from === n.id || e.to === n.id) && typeof e.label === 'string' && verbRe.test(e.label))
        .map((e) => e.id);
      warnings.push({
        code: 'REDUNDANT_VERB_IN_NODE',
        id: n.id,
        verb,
        label: n.label,
        ...(matchingEdges.length ? { edges: matchingEdges } : {}),
        message: `Node "${n.id}" starts with a verb ("${verb}"). Node labels must be resource/component nouns; keep verbs on edges only.`,
      });
    }
    const effVendor = effectiveVendor(n);
    if (n.iconTitle) {
      const hit = findBestEntry(entries, n.vendor, n.iconTitle, false);
      if (!hit) {
        errors.push({
          code: 'UNKNOWN_ICON_TITLE',
          kind: 'node',
          id: n.id,
          vendor: n.vendor || null,
          iconTitle: n.iconTitle,
          did_you_mean: suggestTitles(entries, n.iconTitle, { vendor: n.vendor || effVendor || null, limit: 3 }),
          message: `Unknown iconTitle "${n.iconTitle}" on node "${n.id}"${n.vendor ? ` (vendor: ${n.vendor})` : ''}.`,
        });
      }
    } else if (n.label && effVendor) {
      const scored = scoreTitleMatches(entries, n.label, { vendor: effVendor, strictVendor: true });
      const best = scored[0];
      const isStrongMatch =
        best &&
        (best.exactNorm ||
          best.jaccard >= 0.5 ||
          (best.queryCoverage >= 0.45 &&
            best.titleCoverage >= 0.7 &&
            (best.directOverlap >= 1.5 || best.overlap >= 2)));
      if (isStrongMatch) {
        const didYouMean = scored.slice(0, 3).map((x) => x.title);
        warnings.push({
          code: 'MISSING_SERVICE_ICON',
          kind: 'node',
          id: n.id,
          vendor: effVendor,
          label: n.label,
          did_you_mean: didYouMean,
          message: `Node "${n.id}" ("${n.label}") has no iconTitle and falls back to a plain box, but matches ${effVendor} service icon(s): ${didYouMean.join(', ')}.`,
        });
      }
    }
  }

  const allEntityIds = new Set([...boundaryIds, ...nodeIds]);
  for (const e of edges) {
    if (!e.from || !allEntityIds.has(e.from)) {
      errors.push({
        code: 'DANGLING_EDGE_FROM',
        id: e.id,
        from: e.from || null,
        message: `Edge "${e.id}" references missing source "${e.from}".`,
      });
    }
    if (!e.to || !allEntityIds.has(e.to)) {
      errors.push({
        code: 'DANGLING_EDGE_TO',
        id: e.id,
        to: e.to || null,
        message: `Edge "${e.id}" references missing target "${e.to}".`,
      });
    }
    if (e.label && PULL_LABEL_RE.test(e.label)) {
      const targetNode = nodeMap.get(e.to);
      if (targetNode) {
        const targetText = [targetNode.id, targetNode.label, targetNode.iconTitle].filter(Boolean).join(' ');
        if (STORE_NODE_RE.test(targetText)) {
          warnings.push({
            code: 'BACKWARDS_STORE_READER_ARROW',
            edge: e.id,
            from: e.from,
            to: e.to,
            label: e.label,
            message: `Edge "${e.id}" ("${e.label}") points INTO store/config node "${e.to}". Per references/relationships.md, arrows for queue/secret/repo/config reads should point FROM the store TO its reader.`,
          });
        }
      }
    }
  }

  // Cells: one node per cell, and each boundary's members fill a rectangle that holds no other node.
  const cellOf = new Map();
  for (const n of nodes) {
    if (!n?.id) continue;
    const ok = Array.isArray(n.cell) && n.cell.length === 2 && n.cell.every(Number.isInteger);
    if (!ok) {
      errors.push({
        code: 'INVALID_CELL',
        id: n.id,
        message: `Node "${n.id}" needs "cell": [col, row] with two integers.`,
      });
      continue;
    }
    const key = n.cell.join(',');
    const other = [...cellOf].find(([, c]) => c.join(',') === key)?.[0];
    if (other)
      errors.push({
        code: 'DUPLICATE_CELL',
        id: n.id,
        other,
        cell: n.cell,
        message: `Nodes "${other}" and "${n.id}" share cell [${n.cell}]. Give each node its own cell.`,
      });
    cellOf.set(n.id, n.cell);
  }
  const lineage = (bid) => {
    const out = [];
    for (let b = boundaryMap.get(bid); b && !out.includes(b.id); b = b.parent ? boundaryMap.get(b.parent) : null)
      out.push(b.id);
    return out;
  };
  const boxOf = new Map();
  for (const n of nodes) {
    if (!cellOf.has(n?.id)) continue;
    const [c, r] = cellOf.get(n.id);
    for (const bid of lineage(n.boundary)) {
      const box = boxOf.get(bid) ?? { c0: c, c1: c, r0: r, r1: r };
      boxOf.set(bid, {
        c0: Math.min(box.c0, c),
        c1: Math.max(box.c1, c),
        r0: Math.min(box.r0, r),
        r1: Math.max(box.r1, r),
      });
    }
  }
  const inBox = (box, [c, r]) => c >= box.c0 && c <= box.c1 && r >= box.r0 && r <= box.r1;
  const boxText = (box) => `columns ${box.c0}..${box.c1}, rows ${box.r0}..${box.r1}`;
  for (const b of boundaries) {
    if (!b?.id) continue;
    const box = boxOf.get(b.id);
    if (!box) {
      errors.push({
        code: 'EMPTY_BOUNDARY',
        id: b.id,
        message: `Boundary "${b.id}" holds no node. Put its members in it, or remove it.`,
      });
      continue;
    }
    for (const n of nodes) {
      if (!cellOf.has(n?.id) || lineage(n.boundary).includes(b.id) || !inBox(box, cellOf.get(n.id))) continue;
      errors.push({
        code: 'BOUNDARY_NOT_RECTANGLE',
        id: b.id,
        node: n.id,
        message: `Node "${n.id}" at [${cellOf.get(n.id)}] is inside the rectangle of boundary "${b.id}" (${boxText(box)}) but not its member. Move it out of that rectangle, or move the boundary's members.`,
      });
    }
  }
  const placed = boundaries.filter((b) => boxOf.has(b?.id));
  for (let i = 0; i < placed.length; i++)
    for (let j = i + 1; j < placed.length; j++) {
      const [a, b] = [placed[i], placed[j]];
      if (lineage(a.id).includes(b.id) || lineage(b.id).includes(a.id)) continue;
      const [p, q] = [boxOf.get(a.id), boxOf.get(b.id)];
      if (p.c0 <= q.c1 && q.c0 <= p.c1 && p.r0 <= q.r1 && q.r0 <= p.r1)
        errors.push({
          code: 'BOUNDARY_OVERLAP',
          id: a.id,
          other: b.id,
          message: `Boundaries "${a.id}" (${boxText(p)}) and "${b.id}" (${boxText(q)}) overlap. Give sibling boundaries separate rectangles.`,
        });
    }

  return { ok: errors.length === 0, errors, warnings };
}

function buildXml(spec, layout, tables, edges, g) {
  const lines = [];
  const diagramId = 'spine-diagram';
  const diagramName = escapeXml(spec.title || 'Architecture');
  lines.push(`<mxfile version="${upstreamVersion}">`);
  lines.push(`<diagram id="${diagramId}" name="${diagramName}">`);
  lines.push(
    `<mxGraphModel grid="1" gridSize="${g.size}" page="0" pageWidth="${tables.pageWidth}" pageHeight="${tables.pageHeight}" background="${COLOR.canvas}">`,
  );
  lines.push('<root>');
  lines.push('<mxCell id="0" />');
  lines.push('<mxCell id="1" parent="0" />');

  if (spec.title) {
    lines.push(
      `<mxCell id="title" parent="1" value="${formatLabel(spec.title)}" style="${STYLE_PRESETS.title}" vertex="1"><mxGeometry x="${Math.max(8, g.size)}" y="${g.snap(12)}" width="${g.ceil(760)}" height="${g.ceil(32)}" as="geometry" /></mxCell>`,
    );
  }

  const emitBoundary = (b) => {
    lines.push(
      `<mxCell id="${escapeXml(b.id)}" parent="${escapeXml(b.parent || '1')}" value="${b.labelHtml}" style="${escapeXml(b.style)}" vertex="1"><mxGeometry x="${b.relX}" y="${b.relY}" width="${b.absW}" height="${b.absH}" as="geometry" /></mxCell>`,
    );
    if (b.marker) {
      lines.push(
        `<mxCell id="${escapeXml(b.id)}-mark" parent="${escapeXml(b.id)}" value="" style="${escapeXml(b.marker.style)}" vertex="1"><mxGeometry x="${b.marker.x}" y="${b.marker.y}" width="${b.marker.width}" height="${b.marker.height}" as="geometry" /></mxCell>`,
      );
    }
    for (const c of b.childBoundaries) emitBoundary(c);
  };
  for (const b of layout.rootBoundaries) emitBoundary(b);

  for (const n of layout.nodes) {
    lines.push(
      `<mxCell id="${escapeXml(n.id)}" parent="${escapeXml(n.boundary || '1')}" value="${n.labelHtml}" style="${escapeXml(n.style)}" vertex="1"><mxGeometry x="${n.relX}" y="${n.relY}" width="${n.iconW}" height="${n.iconH}" as="geometry" /></mxCell>`,
    );
  }

  for (const e of edges) {
    const pts = e.points.length
      ? `<Array as="points">${e.points.map((p) => `<mxPoint x="${p.x}" y="${p.y}" />`).join('')}</Array>`
      : '';
    const gxAttr = e.geomX ? ` x="${e.geomX}"` : '';
    lines.push(
      `<mxCell id="${escapeXml(e.id)}" parent="1" source="${escapeXml(e.from)}" target="${escapeXml(e.to)}" value="${escapeXml(e.label)}" style="${escapeXml(e.style)}" edge="1"><mxGeometry${gxAttr} relative="1" as="geometry">${pts}</mxGeometry></mxCell>`,
    );
  }

  const tableBase = setStyleKey(STYLE_PRESETS.keyTable, 'strokeColor', tables.tableStroke);
  const cellBase = setStyleKey(STYLE_PRESETS.legendRowCell, 'strokeColor', tables.tableStroke);
  const rowStyle = `shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;strokeColor=${tables.tableStroke};fillColor=none;collapsible=0;`;

  if (tables.notes) {
    const nt = tables.notes;
    const tableStyle = setStyleKey(tableBase, 'startSize', nt.startSize);
    lines.push(
      `<mxCell id="notes-table" parent="1" value="${formatLabel(nt.title)}" style="${escapeXml(tableStyle)}" vertex="1"><mxGeometry x="${nt.x}" y="${nt.y}" width="${nt.w}" height="${nt.h}" as="geometry" /></mxCell>`,
    );
    let curY = nt.startSize;
    if (nt.headers.length) {
      lines.push(
        `<mxCell id="notes-header" parent="notes-table" value="" style="${rowStyle}" vertex="1"><mxGeometry x="0" y="${curY}" width="${nt.w}" height="${nt.headerRowH}" as="geometry" /></mxCell>`,
      );
      let curX = 0;
      for (let c = 0; c < nt.colWidths.length; c++) {
        const cellStyle = `${cellBase}fontStyle=1;spacingLeft=6;`;
        lines.push(
          `<mxCell id="notes-header-${c}" parent="notes-header" value="${formatLabel(nt.headers[c] ?? '')}" style="${escapeXml(cellStyle)}" vertex="1"><mxGeometry x="${curX}" y="0" width="${nt.colWidths[c]}" height="${nt.headerRowH}" as="geometry" /></mxCell>`,
        );
        curX += nt.colWidths[c];
      }
      curY += nt.headerRowH;
    }
    nt.rows.forEach((r, rIdx) => {
      const rh = nt.rowHeights[rIdx];
      lines.push(
        `<mxCell id="notes-row-${rIdx}" parent="notes-table" value="" style="${rowStyle}" vertex="1"><mxGeometry x="0" y="${curY}" width="${nt.w}" height="${rh}" as="geometry" /></mxCell>`,
      );
      let curX = 0;
      for (let c = 0; c < nt.colWidths.length; c++) {
        const cellStyle = `${cellBase}whiteSpace=wrap;html=1;spacingLeft=6;`;
        lines.push(
          `<mxCell id="notes-row-${rIdx}-c${c}" parent="notes-row-${rIdx}" value="${formatLabel(r[c] ?? '')}" style="${escapeXml(cellStyle)}" vertex="1"><mxGeometry x="${curX}" y="0" width="${nt.colWidths[c]}" height="${rh}" as="geometry" /></mxCell>`,
        );
        curX += nt.colWidths[c];
      }
      curY += rh;
    });
  }

  if (tables.key) {
    const kt = tables.key;
    const keyStyle = setStyleKey(tableBase, 'startSize', kt.headerH);
    lines.push(
      `<mxCell id="key" parent="1" value="Key" style="${escapeXml(keyStyle)}" vertex="1"><mxGeometry x="${kt.x}" y="${kt.y}" width="${kt.w}" height="${kt.h}" as="geometry" /></mxCell>`,
    );
    kt.items.forEach((item, idx) => {
      const rowY = kt.headerH + idx * kt.rowH;
      lines.push(
        `<mxCell id="key-row-${idx}" parent="key" value="" style="${rowStyle}" vertex="1"><mxGeometry x="0" y="${rowY}" width="${kt.w}" height="${kt.rowH}" as="geometry" /></mxCell>`,
      );
      lines.push(
        `<mxCell id="key-row-${idx}-sample" parent="key-row-${idx}" value="" style="${escapeXml(cellBase)}" vertex="1"><mxGeometry x="0" y="0" width="${kt.sampleColW}" height="${kt.rowH}" as="geometry" /></mxCell>`,
      );
      lines.push(
        `<mxCell id="key-row-${idx}-meaning" parent="key-row-${idx}" value="${formatLabel(item.label)}" style="${escapeXml(`${cellBase}spacingLeft=8;`)}" vertex="1"><mxGeometry x="${kt.sampleColW}" y="0" width="${kt.meaningColW}" height="${kt.rowH}" as="geometry" /></mxCell>`,
      );
      const lineStyle = item.kind === 'support' ? STYLE_PRESETS.connectorDashed : STYLE_PRESETS.connectorSolid;
      const lineY = kt.y + rowY + kt.rowH / 2;
      lines.push(
        `<mxCell id="key-row-${idx}-line" parent="1" value="" style="${escapeXml(lineStyle)}" edge="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${kt.x + 12}" y="${lineY}" as="sourcePoint" /><mxPoint x="${kt.x + kt.sampleColW - 12}" y="${lineY}" as="targetPoint" /></mxGeometry></mxCell>`,
      );
    });
  }

  lines.push('</root>');
  lines.push('</mxGraphModel>');
  lines.push('</diagram>');
  lines.push('</mxfile>');
  return lines.join('');
}

function loadEntries() {
  const catalog = JSON.parse(readFileSync(new URL('../assets/catalog.json', import.meta.url), 'utf8'));
  const vendorIcons = loadVendorIcons(new URL('../assets/vendor-icons.json', import.meta.url));
  return { entries: iconEntries(catalog, vendorIcons).filter((e) => e.usable), vendorIcons };
}

export function compileSpine(spec, { grid = SPACING.grid } = {}) {
  const g = makeGrid(grid);
  const { entries, vendorIcons } = loadEntries();
  const hierarchy = buildHierarchy(spec, entries, g);
  const layout = layoutCells(spec, hierarchy, g);
  const tables = layoutTables(spec, layout, hierarchy.hasBorderNetworkSibling, g);
  const edges = routeEdges(spec, layout, tables, g);
  adjustTablesAndPageAfterRouting(tables, edges, layout, g);
  const rawXml = buildXml(spec, layout, tables, edges, g);
  return finalize(rawXml, vendorIcons);
}

const USAGE =
  'Usage:\n  node scripts/compile.mjs --schema\n  node scripts/compile.mjs --validate <spec.json>\n  node scripts/compile.mjs <spec.json> <out.drawio> [--grid <N>]';

function parseCliArgs(argv) {
  const positional = [];
  let grid = SPACING.grid;
  let schema = false;
  let validate = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--schema') {
      schema = true;
    } else if (a === '--validate') {
      if (i + 1 >= argv.length) throw new Error('Missing file path after --validate');
      validate = argv[++i];
    } else if (a === '--grid') {
      if (i + 1 >= argv.length) throw new Error('Missing value after --grid');
      grid = Number(argv[++i]);
    } else if (a.startsWith('--grid=')) {
      grid = Number(a.slice('--grid='.length));
    } else if (a.startsWith('-')) {
      throw new Error(`Unknown option: ${a}\n${USAGE}`);
    } else {
      positional.push(a);
    }
  }
  return { specPath: positional[0], outPath: positional[1], grid, schema, validate };
}

// Set exitCode and return instead of process.exit(): exiting at once truncates output written to a pipe.
function main(argv) {
  const { specPath, outPath, grid, schema, validate } = parseCliArgs(argv);
  if (schema) {
    console.log(JSON.stringify(getSchemaDoc(), null, 2));
    return;
  }
  if (validate) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(resolve(validate), 'utf8'));
    } catch (err) {
      console.log(
        JSON.stringify({ ok: false, errors: [{ code: 'INVALID_JSON', message: err.message }], warnings: [] }, null, 2),
      );
      process.exitCode = 1;
      return;
    }
    const report = validateSpec(parsed, loadEntries().entries);
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
    return;
  }
  if (!specPath || !outPath) throw new Error(USAGE);
  const t0 = performance.now();
  const spec = JSON.parse(readFileSync(resolve(specPath), 'utf8'));
  const report = validateSpec(spec, loadEntries().entries);
  if (!report.ok) {
    console.log(JSON.stringify(report, null, 2));
    throw new Error(`Spec has ${report.errors.length} error(s); fix them, then compile again.`);
  }
  const { xml, count } = compileSpine(spec, { grid });
  writeFileSync(resolve(outPath), xml, 'utf8');
  const ms = (performance.now() - t0).toFixed(1);
  console.log(`Compiled ${outPath} (grid=${grid}px, embedded ${count} vendor icon(s), ${ms} ms).`);
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
