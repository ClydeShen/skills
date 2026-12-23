import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';
import { upstreamVersion } from './catalog.mjs';
import { compactRanks, layoutCells, measureDemand } from './cell-layout.mjs';
import { checkLayout, lineSeparation, SEPARATION } from './check-layout.mjs';
import { compareSteps, sourceSteps } from './check-steps.mjs';
import { COLOR, SPACING, STYLE_PRESETS } from './design-tokens.mjs';
import { readDiagram } from './diagram.mjs';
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
import { flowJoins, placeAndRoute } from './place.mjs';
import { count, flush, init, span } from './profile.mjs';
import { diagramProperties } from './properties.mjs';
import { formatPair, iconName, isUnbundled, productIconByLabel, resolveIcon } from './resolve-icon.mjs';
import { bendCount } from './routes.mjs';
import { normalizeSeed, SeedError } from './seed.mjs';
import { PlacementConflict, WidthConflict, zoneModel } from './zones.mjs';

export function getSchemaDoc() {
  return {
    spec_fields: {
      version: 2,
      view: {
        title: 'string (diagram title)',
        spine:
          'string[]? (2+ distinct non-actor component ids in reading order from the first system entry/workload to the core system exit; do not include role: "actor". Each consecutive pair needs a main hop, so list the named intermediaries of a via chain. Do not invent an unstated "use" edge from an actor to a web app/client; keep via intermediaries on the interaction whose subject performs it. Omit to derive the longest main path from an entry)',
        direction: '"lr" | "tb"? (reading direction of the spine; default "lr")',
      },
      scopes: [
        {
          id: 'string (unique)',
          label: 'string (title, e.g. "Spoke VNets ×3: dev, test, prod")',
          parent: 'string | null (direct parent scope id, or null at the root)',
          kind: '"cloud" | "account" | "region" | "network" | "subnet" | "cluster" | "logical"',
          vendor: 'string? ("AWS" | "Azure" | "Google Cloud")',
          icon: 'string? (exact scope identity, e.g. VPC, Public subnet, EKS. Omit for Azure regions.)',
        },
      ],
      components: [
        {
          id: 'string (unique)',
          label: 'string (short caption)',
          inside: 'required: deepest known scope id, or null for explicit placement outside all drawn scopes',
          outside: 'string[]? (scope ids the component must remain outside)',
          unknown: 'string[]? (scope ids with unresolved membership; resolve or coarsen the view before drawing)',
          role: 'actor (a person: always a plain box, icon ignored), entry, workload (custom app), service, data, messaging, control, operations or external',
          vendor: 'string? ("AWS" | "Azure" | ...)',
          icon: 'string | null? (own service identity for artwork, e.g. Application Load Balancer; null for custom workloads, never the host or cluster icon)',
        },
      ],
      relationships: [
        {
          id: 'string (unique)',
          from: 'string (component or scope id at the arrow tail. Calls and queries start at the caller.)',
          to: 'string (component or scope id at the arrowhead. Pulls of messages, secrets, config, repos or registries point from the resource to the reader.)',
          kind: '"main" | "support" (solid vs dashed)',
          label: 'string? (short action, condition or protocol, shown on the first hop)',
          via: 'string[]? (named intermediary component ids for this interaction in arrow order, one connector per hop; a scope may be only from or to)',
          zones:
            'Omit by default, even across boundaries. Never combine with via. Use only for required exceptional transit: exact direct scope ids or null, crossing one parent/child border at a time.',
          evidence:
            'Omit unless zones requires an additional border crossing. Supply a verbatim quotation from the source for the exception. Review its meaning separately.',
        },
      ],
      flows: [
        {
          step: 'positive integer? (source step shown once, on its first visible hop)',
          sequence:
            'nonempty string[] (only new relationship ids for this step; each id occurs in at most one flow, including shared prefixes; use flows: [] for unnumbered sources unless an ordered main path helps placement)',
        },
      ],
      key: [
        {
          kind: '"main" | "support"',
          label: 'short meaning; defaults are generated when both kinds appear',
        },
      ],
      notesTable: '{ title, headers: string[], rows: string[][] } (optional)',
    },
    example: {
      version: 2,
      view: { title: 'Checkout payment' },
      scopes: [
        { id: 'vpc', kind: 'network', parent: null, label: 'Store VPC', vendor: 'AWS', icon: 'VPC' },
        { id: 'private', kind: 'subnet', parent: 'vpc', label: 'Private subnets' },
        { id: 'public', kind: 'subnet', parent: 'vpc', label: 'Public subnets' },
        { id: 'eks', kind: 'cluster', parent: 'private', label: 'Amazon EKS', vendor: 'AWS', icon: 'EKS' },
      ],
      components: [
        { id: 'checkout', label: 'Checkout', role: 'workload', inside: 'eks', icon: null },
        { id: 'payments', label: 'Payments', role: 'workload', inside: 'eks', icon: null },
        { id: 'nat', label: 'NAT Gateway', role: 'service', inside: 'public', vendor: 'AWS', icon: 'NAT Gateway' },
        { id: 'stripe', label: 'Stripe', role: 'external', inside: null, outside: ['vpc'] },
      ],
      relationships: [
        { id: 'request', from: 'checkout', to: 'payments', kind: 'main', label: 'request' },
        { id: 'charge', from: 'payments', to: 'stripe', kind: 'main', label: 'charge', via: ['nat'] },
      ],
      flows: [{ step: 3, sequence: ['request', 'charge'] }],
    },
    commands: [
      'node scripts/compile.mjs --validate spec.json --semantic --source scenario.md',
      'node scripts/deliver.mjs spec.json diagram.drawio --source scenario.md',
      'node scripts/compile.mjs --verify spec.json diagram.drawio --source scenario.md',
    ],
  };
}

const STORE_NODE_RE =
  /\b(?:queue|sqs|service\s*bus|event\s*hub|kafka|topic|secret|key\s*vault|kms|parameter\s*store|app\s*config|config|repo|repository|git|registry|acr|ecr|s3|bucket|blob|storage)\b/i;
const PULL_LABEL_RE = /\b(?:read|reads|reading|pull|pulls|pulling|poll|polls|polling|sync|syncs|syncing)\b/i;
const VERB_PREFIX_RE = /^(Forward|Route|Send|Call|Query|Invoke|Push|Pull|Sync|Inspect|Resolve)\b/i;
const ROUTE_NOUN_PREFIX_RE = /^Route\s+(?:53|Tables?|Filters?|Servers?|Reflectors?)\b/i;
const FORBIDDEN_TEXT_RE = /[·→←↔⇒•●]|<-+>?|-+>/;
const FLATTENED_BOUNDARY_RE = /\b(VPC|VNet|Subnet|(?<!\bstorage )Account|Region)\b/i;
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
const CLOUD_MARKERS = new Map([
  ['AWS', 'AWS Cloud'],
  ['Azure', 'Microsoft Azure'],
  ['Google Cloud', 'Google Cloud'],
]);
const CLOUD_MARKER_TITLES = new Set(CLOUD_MARKERS.values());

function isBoundaryEntry(entry) {
  return entry?.palette === 'aws4Groups' || BOUNDARY_ENTRY_TITLES.has(entry?.title);
}

function sameIdentityTitles(entries, query, vendor) {
  return scoreTitleMatches(entries, query, { vendor, strictVendor: true })
    .filter(({ exactNorm }) => exactNorm)
    .slice(0, 3)
    .map(({ title }) => title);
}

function strongServiceTitles(entries, label, vendor) {
  if (!label || !vendor) return [];
  const scored = scoreTitleMatches(entries, label, { vendor, strictVendor: true });
  const best = scored[0];
  const isStrongMatch =
    best &&
    (best.exactNorm ||
      best.jaccard >= 0.5 ||
      (best.queryCoverage >= 0.45 && best.titleCoverage >= 0.7 && (best.directOverlap >= 1.5 || best.overlap >= 2)));
  return isStrongMatch ? scored.slice(0, 3).map(({ title }) => title) : [];
}

function unresolvedIconError(n, found, vendor) {
  const near = found.status === 'ambiguous' ? found.matches : found.candidates;
  const where = vendor ? ` in ${vendor}` : '';
  const text =
    found.status === 'ambiguous'
      ? `icon "${n.icon}" matches more than one icon: ${near.map(formatPair).join('; ')}. Set vendor${found.needsVendor ? ' to confirm the provider' : ' to choose one'}, or icon: null for a plain box.`
      : near.length
        ? `icon "${n.icon}" has no exact match${where}. Closest: ${near.map(formatPair).join('; ')}. Set icon to one of these titles exactly, or icon: null for a plain box.`
        : `icon "${n.icon}" has no bundled icon${where}; use icon: null for a plain box.`;
  return {
    code: 'UNRESOLVED_COMPONENT_ICON',
    kind: 'component',
    id: n.id,
    icon: n.icon,
    vendor: vendor ?? null,
    candidates: near.map(formatPair),
    message: `Component "${n.id}" ${text}`,
  };
}

function defaultScopeIcon(kind, vendor) {
  if (kind === 'account' && vendor === 'AWS') return 'AWS Account';
  if (kind === 'cloud') return CLOUD_MARKERS.get(vendor);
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

const CLOUDS_WITH_USERS_ICON = ['AWS', 'Azure'];
const HOSTS_SHOWN_ON_THEIR_WORKLOADS = ['Lambda', 'Function Apps', 'App Services'];

function withPlatformIcons({ boundaries, nodes }, kept = []) {
  const skipped = kept instanceof Set ? kept : new Set(kept);
  const scopes = new Map(boundaries.map((b) => [b.id, b]));
  const allClouds = new Set(boundaries.filter((b) => b.kind === 'cloud' && b.vendor).map((b) => b.vendor));
  const usersCloud =
    allClouds.size === 1 && CLOUDS_WITH_USERS_ICON.includes([...allClouds][0]) ? [...allClouds][0] : null;
  return nodes.map((n) => {
    if (n.iconTitle || skipped.has(n.id)) return n;
    if (n.role === 'actor' && usersCloud) return { ...n, vendor: usersCloud, iconTitle: 'Users' };
    const host = scopes.get(n.boundary);
    if (n.role !== 'workload' || !HOSTS_SHOWN_ON_THEIR_WORKLOADS.includes(host?.iconTitle)) return n;
    return { ...n, vendor: host.vendor, iconTitle: host.iconTitle };
  });
}

function resolveIdentities(spec, entries, version) {
  const scopes = new Map((spec.boundaries ?? []).map((b) => [b?.id, b]));
  const vendorOf = (item, scopeId) => {
    if (item.vendor) return item.vendor;
    const seen = new Set();
    for (let cur = scopes.get(scopeId); cur && !seen.has(cur.id); cur = scopes.get(cur.parent)) {
      if (cur.vendor) return cur.vendor;
      seen.add(cur.id);
    }
    return null;
  };
  const icons = new Map();
  const resolveItem = (item, boundary) => {
    if (item.iconTitle) return item;
    if (!boundary && item.role === 'actor') return item;
    if (boundary && !item.icon) {
      const title = defaultScopeIcon(item.kind, item.vendor);
      if (title) return { ...item, iconTitle: title };
    }
    if (!boundary && version === 2 && item.icon == null) {
      const found = productIconByLabel(entries, item, vendorOf(item, item.boundary));
      if (!found) return item;
      const next = { ...item, vendor: found.vendor, iconTitle: found.title };
      icons.set(next, { ...found, fromLabel: true });
      return next;
    }
    if (!item.icon || typeof item.icon !== 'string') return item;
    const query =
      item.vendor === 'Azure' && /^(?:Azure )?Blob Storage$/i.test(item.icon) && /\bcontainer\b/i.test(item.label)
        ? 'Blob Storage container'
        : item.icon;
    const found = resolveIcon(entries, query, {
      vendor: vendorOf(item, boundary ? item.parent : item.boundary),
      needVendor: !boundary,
    });
    if (found.status !== 'resolved') {
      if (!boundary) icons.set(item, found);
      return item;
    }
    const next = { ...item, vendor: found.vendor, iconTitle: found.title };
    if (!boundary) icons.set(next, { ...found, query: item.icon });
    return next;
  };
  const out = {
    ...spec,
    boundaries: (spec.boundaries ?? []).map((b) => resolveItem({ level: b.parent ? 'minor' : 'major', ...b }, true)),
    nodes: (spec.nodes ?? []).map((n) => resolveItem(n, false)),
    key: spec.key?.map((item) => {
      const style = item.kind === 'support' ? 'Dashed' : 'Solid';
      if (!item.label || item.label.toLowerCase().includes(style.toLowerCase())) return item;
      return { ...item, label: style + ': ' + item.label };
    }),
  };
  return { spec: out, icons };
}

export function validateSpec(spec, entries, { semanticOnly = false, source } = {}) {
  const { ok, errors, warnings, notes } = prepareSpec(spec, entries, {
    semanticOnly,
    source,
    requireVersion2: semanticOnly && source !== undefined,
  });
  return { ok, errors, warnings, ...(notes ? { notes } : {}) };
}

function freezeDrawingSpec(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeDrawingSpec(child);
    Object.freeze(value);
  }
  return value;
}

function prepareSpec(spec, entries, { semanticOnly = false, source, requireVersion2 = false } = {}) {
  try {
    if (source !== undefined && typeof source !== 'string')
      throw new SeedError('INVALID_SOURCE', 'Supply the source document as text.');
    const version = spec?.version;
    if (requireVersion2 && version !== 2)
      throw new SeedError('INVALID_VERSION', 'Use seed version 2 for semantic validation with a source. See --schema.');
    const flowErrors = [];
    const drawing = normalizeSeed(spec, flowErrors);
    const report = validateDrawingSpec(drawing, entries, { semanticOnly, source, version });
    if (requireVersion2 && drawing.edges.length === 0)
      report.errors.push({
        code: 'EMPTY_RELATIONSHIPS',
        message: 'Describe the source interactions in relationships.',
      });
    report.errors.push(...flowErrors);
    if (version === 2 && source !== undefined && flowErrors.length === 0) {
      const numbered = new Set(drawing.edges.filter((edge) => edge.step !== undefined).map((edge) => edge.step));
      const stated = sourceSteps(source, { allowSingle: numbered.size > 0 });
      const missing = stated.filter((step) => !numbered.has(step));
      const extra = [...numbered].filter((step) => !stated.includes(step));
      if (missing.length)
        report.errors.push({ code: 'SOURCE_STEPS', message: `Add the source steps ${missing.join(', ')} to flows.` });
      if (extra.length)
        report.errors.push({
          code: 'SOURCE_STEPS',
          message: `Remove flow step numbers absent from the source (${extra.join(', ')}).`,
        });
    }
    report.ok = report.errors.length === 0;
    if (report.ok) report.spec = freezeDrawingSpec(structuredClone(report.spec));
    return report;
  } catch (error) {
    if (!(error instanceof SeedError)) throw error;
    return { ok: false, errors: [{ code: error.code, message: error.message }], warnings: [] };
  }
}

const LEGACY_FIELDS = {
  seed: ['title', 'boundaries', 'nodes', 'edges', 'key', 'notesTable'],
  boundaries: ['id', 'label', 'parent', 'kind', 'level', 'vendor', 'icon', 'iconTitle'],
  nodes: ['id', 'label', 'boundary', 'role', 'vendor', 'icon', 'iconTitle', 'cell'],
  edges: ['id', 'from', 'to', 'kind', 'label', 'step', 'flow', 'zones', 'evidence'],
  key: ['kind', 'label'],
  notesTable: ['title', 'headers', 'rows'],
};

function validateDrawingSpec(spec, entries, { semanticOnly, source, version }) {
  const errors = [];
  const warnings = [];
  const v2 = version === 2;
  const scopeName = v2 ? 'scope' : 'boundary';
  const scopeList = v2 ? 'scopes' : 'boundaries';
  const componentName = v2 ? 'component' : 'node';
  const componentList = v2 ? 'components' : 'nodes';
  const relationshipName = v2 ? 'relationship' : 'edge';
  const relationshipList = v2 ? 'relationships' : 'edges';
  const insideField = v2 ? 'inside' : 'boundary';
  const iconField = v2 ? 'icon' : 'iconTitle';
  const scopeLabel = v2 ? 'Scope' : 'Boundary';
  const componentLabel = v2 ? 'Component' : 'Node';
  const relationshipLabel = v2 ? 'Relationship' : 'Edge';

  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    return {
      ok: false,
      errors: [{ code: 'INVALID_SPEC', message: 'Spec must be a JSON object.' }],
      warnings,
    };
  }

  if (spec.title != null && typeof spec.title !== 'string')
    errors.push({ code: 'INVALID_FIELD', field: 'title', message: 'Use a string for the title.' });
  if (spec.notesTable != null) {
    const { title, headers, rows } = spec.notesTable;
    const strings = (list) => Array.isArray(list) && list.every((v) => typeof v === 'string');
    if (
      typeof title !== 'string' ||
      !strings(headers) ||
      !headers.length ||
      !Array.isArray(rows) ||
      !rows.every((row) => strings(row) && row.length === headers.length)
    )
      errors.push({
        code: 'INVALID_NOTES',
        message: 'Give the notes table a title and one string per column in each row and the header.',
      });
  }
  for (const field of ['boundaries', 'nodes', 'edges', 'key']) {
    if (spec[field] === undefined) continue;
    if (!Array.isArray(spec[field]) || spec[field].some((v) => !v || typeof v !== 'object' || Array.isArray(v))) {
      errors.push({ code: 'INVALID_LIST', field, message: field + ' must be an array of objects.' });
      continue;
    }
    for (const item of spec[field]) {
      for (const key of [
        'id',
        'label',
        'vendor',
        'iconTitle',
        'icon',
        'evidence',
        'role',
        'kind',
        'flow',
        'parent',
        'boundary',
        'from',
        'to',
      ]) {
        if (item[key] != null && typeof item[key] !== 'string')
          errors.push({ code: 'INVALID_FIELD', field, message: field + '[].' + key + ' must be a string.' });
      }
    }
  }
  if (errors.length) return { ok: false, errors, warnings };
  const declaredVendors = new Map(v2 ? spec.boundaries.map(({ id, vendor }) => [id, vendor]) : []);
  const resolved = resolveIdentities(spec, entries, version);
  spec = resolved.spec;
  const notes = [];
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
        message: `Remove separator/arrow symbol "${m[0]}" in "${text}". Use ${scopeList}[] for nesting and ${relationshipList}[] for interactions.`,
      });
    }
  };

  checkText(spec.title, { field: v2 ? 'view.title' : 'title' });

  const boundaries = Array.isArray(spec.boundaries) ? spec.boundaries : [];
  const nodes = Array.isArray(spec.nodes) ? spec.nodes : [];
  const edges = Array.isArray(spec.edges) ? spec.edges : [];
  const keyItems = Array.isArray(spec.key) ? spec.key : [];
  if (!nodes.length)
    errors.push({ code: 'EMPTY_NODES', message: 'Provide at least one node in the top-level nodes array.' });

  for (const b of boundaries) checkText(b?.label, { field: `${scopeList}[].label`, id: b?.id || null });
  for (const n of nodes) checkText(n?.label, { field: `${componentList}[].label`, id: n?.id || null });
  for (const e of edges) checkText(e?.label, { field: `${relationshipList}[].label`, id: e?.id || null });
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

  const legacy = !semanticOnly && nodes.some((node) => Object.hasOwn(node, 'cell'));
  const geometryFields = [
    'x',
    'y',
    'w',
    'h',
    'width',
    'height',
    'cell',
    'row',
    'column',
    'points',
    'waypoints',
    'ports',
    'port',
    'sourcePort',
    'targetPort',
    'style',
    'geometry',
    'layout',
    'exitX',
    'entryX',
    'exitY',
    'entryY',
  ];
  if (version === undefined) {
    for (const [name, items] of Object.entries({
      seed: [spec],
      boundaries,
      nodes,
      edges,
      key: keyItems,
      notesTable: spec.notesTable ? [spec.notesTable] : [],
    })) {
      for (const item of items) {
        for (const field of Object.keys(item)) {
          if (LEGACY_FIELDS[name].includes(field) || (!legacy && geometryFields.includes(field))) continue;
          errors.push({
            code: 'UNKNOWN_FIELD',
            field,
            message: `Unsupported field ${name}.${field} in an unversioned seed.`,
          });
        }
      }
    }
  }
  if (!legacy) {
    const reserved = new Set([
      '0',
      '1',
      'title',
      'key',
      'notes-table',
      'notes-header',
      ...boundaries.map((b) => b.id + '-mark'),
    ]);
    for (const item of [spec, ...boundaries, ...nodes, ...edges, ...keyItems]) {
      if (reserved.has(item.id) || /^(?:key-row-|notes-row-|notes-header-)/.test(item.id))
        errors.push({
          code: 'RESERVED_ID',
          id: item.id,
          message: 'Choose a different id for ' + item.id + '. This one is used by the drawing.',
        });
      const geometry = geometryFields.find((field) => field in item);
      if (geometry)
        errors.push({
          code: 'SEED_GEOMETRY',
          id: item.id,
          message: 'Omit geometry field ' + geometry + '. The compiler handles placement and routing.',
        });
    }
    for (const b of boundaries) {
      if (!['cloud', 'account', 'region', 'network', 'subnet', 'cluster', 'logical'].includes(b.kind))
        errors.push({
          code: 'INVALID_SCOPE_KIND',
          id: b.id,
          message: `Use a supported ${scopeName} kind for ${b.id}. Services and other leaves belong in ${componentList}.`,
        });
    }
    for (const n of nodes) {
      if (
        n.role != null &&
        !['actor', 'entry', 'workload', 'service', 'data', 'messaging', 'control', 'operations', 'external'].includes(
          n.role,
        )
      )
        errors.push({ code: 'INVALID_ROLE', id: n.id, message: 'Use a role listed in the schema for ' + n.id + '.' });
      if (!Object.hasOwn(n, 'boundary'))
        errors.push({
          code: 'MISSING_MEMBERSHIP',
          id: n.id,
          message: `Set ${insideField} to the immediate parent or null for ${n.id}.`,
        });
    }
    for (const e of edges) {
      if (e.from && e.from === e.to)
        errors.push({ code: 'SELF_EDGE', id: e.id, message: 'Use distinct endpoints for ' + e.id + '.' });
      if (!['main', 'support'].includes(e.kind))
        errors.push({ code: 'INVALID_KIND', id: e.id, message: 'Choose main or support for ' + e.id + '.' });
      if (e.step != null && (!Number.isInteger(e.step) || e.step < 1))
        errors.push({ code: 'INVALID_STEP', id: e.id, message: 'Use a positive integer step on ' + e.id + '.' });
    }
    const kinds = new Set(edges.map((e) => e.kind));
    if (keyItems.some((k) => !['main', 'support'].includes(k.kind) || !k.label?.trim()))
      errors.push({ code: 'INVALID_KEY', message: 'Give each key row a kind (main or support) and a meaning.' });
    if (kinds.size > 1 && [...kinds].some((kind) => !keyItems.some((k) => k.kind === kind && k.label)))
      errors.push({ code: 'MISSING_KEY', message: 'Explain both main and support lines in key.' });
  }
  const boundaryIds = new Set();
  const boundaryMap = new Map();
  const inheritedVendor = (scopeId) => {
    const seen = new Set();
    let cur = boundaryMap.get(scopeId);
    while (cur && !seen.has(cur.id)) {
      if (cur.vendor) return cur.vendor;
      seen.add(cur.id);
      cur = boundaryMap.get(cur.parent);
    }
    return null;
  };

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
    if (edgeIds.has(e.id) || nodeIds.has(e.id) || boundaryIds.has(e.id)) {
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
        message: `${scopeLabel} "${b.id}" references missing parent "${b.parent}".`,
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
            message: `${scopeLabel} "${b.id}" has a parent cycle through "${cur.id}".`,
          });
          break;
        }
        seen.add(cur.id);
        cur = cur.parent ? boundaryMap.get(cur.parent) : null;
      }
    }
    const isBoundaryKind = ['cloud', 'account', 'network'].includes(b.kind);
    const scopeVendor = declaredVendors.get(b.id) ?? inheritedVendor(b.parent) ?? b.vendor;
    if (v2 && b.icon && b.kind === 'region' && scopeVendor?.toLowerCase() === 'azure') {
      errors.push({
        code: 'AZURE_REGION_ICON',
        id: b.id,
        message: `Omit icon on Azure region "${b.id}" to draw a text-only scope.`,
      });
      continue;
    }
    const preferred = defaultScopeIcon(b.kind, scopeVendor);
    const suggestScopeIcon = (query) => {
      if (v2) {
        if (preferred && findBestEntry(entries, scopeVendor, preferred, true)) return [preferred];
        return sameIdentityTitles(entries.filter(isBoundaryEntry), query, scopeVendor);
      }
      return suggestBoundaryTitles(entries, query, { vendor: b.vendor, kind: b.kind, label: b.label });
    };
    if (b.iconTitle) {
      const hit = findBestEntry(entries, b.vendor, b.iconTitle, true);
      const bp = hit ? boundaryPlacement(hit) : null;
      if (v2 && b.kind !== 'cloud' && CLOUD_MARKER_TITLES.has(b.iconTitle)) {
        errors.push({
          code: 'CLOUD_MARKER_ON_SCOPE',
          id: b.id,
          message: `Use icon "${b.iconTitle}" only on the cloud scope. Give "${b.id}" its own scope identity.`,
        });
      } else if (v2 && b.kind === 'cloud' && preferred && b.iconTitle !== preferred) {
        errors.push({
          code: 'WRONG_CLOUD_MARKER',
          id: b.id,
          message: `Use icon "${preferred}" on cloud scope "${b.id}".`,
        });
      } else if (!hit || !bp) {
        errors.push({
          code: v2 ? 'UNKNOWN_ICON' : 'UNKNOWN_ICON_TITLE',
          kind: scopeName,
          id: b.id,
          vendor: b.vendor || null,
          [iconField]: b.iconTitle,
          did_you_mean: suggestScopeIcon(b.iconTitle),
          message: `Unknown ${iconField} "${b.iconTitle}" on ${scopeName} "${b.id}"${b.vendor ? ` (vendor: ${b.vendor})` : ''}.`,
        });
      } else if (isBoundaryKind && !isBoundaryEntry(hit)) {
        warnings.push({
          code: v2 ? 'WRONG_SCOPE_ICON' : 'NON_BOUNDARY_ICON_TITLE',
          kind: scopeName,
          id: b.id,
          vendor: b.vendor || null,
          [iconField]: b.iconTitle,
          did_you_mean: suggestScopeIcon(b.iconTitle),
          message: `${b.kind} ${scopeName} "${b.id}" uses service ${iconField} "${b.iconTitle}". Choose a ${scopeName} icon via find-icon.mjs --boundary.`,
        });
      }
    } else if ((b.vendor && isBoundaryKind) || (v2 && b.icon)) {
      warnings.push({
        code: v2 ? 'UNRESOLVED_SCOPE_ICON' : 'MISSING_BOUNDARY_ICON_TITLE',
        kind: scopeName,
        id: b.id,
        vendor: b.vendor || null,
        [v2 ? 'scopeKind' : 'boundaryKind']: b.kind,
        ...(v2 && b.icon ? { icon: b.icon } : {}),
        did_you_mean: suggestScopeIcon(b.icon || b.label || b.kind),
        message:
          v2 && b.icon && !isBoundaryKind
            ? `Scope "${b.id}" has no usable match for icon "${b.icon}". Look up the same scope via find-icon.mjs --boundary or omit icon for a text-only scope.`
            : `${scopeLabel} "${b.id}" needs a usable ${iconField}. Look up an exact ${scopeName} icon via find-icon.mjs --boundary.`,
      });
    }
  }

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
        [insideField]: n.boundary,
        message: `${componentLabel} "${n.id}" references missing ${scopeName} "${n.boundary}".`,
      });
    }
    if (n.label && ACTOR_NODE_RE.test(n.label) && n.boundary && isInsideDeploymentBoundary(n.boundary)) {
      warnings.push({
        code: v2 ? 'ACTOR_INSIDE_SCOPE' : 'ACTOR_INSIDE_BOUNDARY',
        id: n.id,
        label: n.label,
        [insideField]: n.boundary,
        message: `Actor/person ${componentName} "${n.id}" ("${n.label}") is placed inside deployment ${scopeName} "${n.boundary}". Set ${insideField} to null for people outside deployment scopes.`,
      });
    }
    if (n.label && FLATTENED_BOUNDARY_RE.test(n.label)) {
      const bnd = n.boundary ? boundaryMap.get(n.boundary) : null;
      if (!bnd || (!bnd.parent && bnd.kind === 'cloud')) {
        warnings.push({
          code: v2 ? 'FLATTENED_SCOPE' : 'FLATTENED_BOUNDARY',
          id: n.id,
          [insideField]: n.boundary || null,
          label: n.label,
          message: `${componentLabel} "${n.id}" embeds a ${scopeName} name in its caption. Model VPC/VNet/Account/Region as a nested ${scopeName} in ${scopeList}[].`,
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
        code: v2 ? 'REDUNDANT_VERB_IN_COMPONENT' : 'REDUNDANT_VERB_IN_NODE',
        id: n.id,
        verb,
        label: n.label,
        ...(matchingEdges.length ? { [relationshipList]: matchingEdges } : {}),
        message: `${componentLabel} "${n.id}" starts with a verb ("${verb}"). Use resource nouns on ${componentList} and verbs on ${relationshipList}.`,
      });
    }
    const effVendor = n.vendor || inheritedVendor(n.boundary);
    const host = boundaryMap.get(n.boundary);
    if (
      !legacy &&
      host?.kind === 'cluster' &&
      n.iconTitle &&
      host.iconTitle === n.iconTitle &&
      host.vendor === n.vendor
    )
      warnings.push({
        code: 'HOST_ICON',
        id: n.id,
        message:
          'The icon of ' +
          host.id +
          ' represents its cluster. For ' +
          n.id +
          ' use its own identity, or role workload and icon null.',
      });
    if (v2 && n.role === 'actor' && !n.iconTitle) {
      if (n.icon != null)
        notes.push({
          code: 'ACTOR_ICON_IGNORED',
          id: n.id,
          icon: n.icon,
          message: `${n.id}: icon "${n.icon}" is ignored because actors are drawn as plain boxes.`,
        });
    } else if (n.iconTitle) {
      const hit = findBestEntry(entries, n.vendor, n.iconTitle, false);
      if (!hit) {
        errors.push({
          code: v2 ? 'UNKNOWN_ICON' : 'UNKNOWN_ICON_TITLE',
          kind: componentName,
          id: n.id,
          vendor: n.vendor || null,
          [iconField]: n.iconTitle,
          did_you_mean: suggestTitles(entries, n.iconTitle, { vendor: n.vendor || effVendor || null, limit: 3 }),
          message: `Unknown ${iconField} "${n.iconTitle}" on ${componentName} "${n.id}"${n.vendor ? ` (vendor: ${n.vendor})` : ''}.`,
        });
      }
    } else if (v2 && n.icon) {
      const found = resolved.icons.get(n);
      if (found && isUnbundled(entries, n.icon, found))
        notes.push({
          code: 'ICON_NOT_BUNDLED',
          id: n.id,
          icon: n.icon,
          message: `${n.id}: no bundled icon for "${n.icon}", drawn as a plain box`,
        });
      else if (found) errors.push(unresolvedIconError(n, found, effVendor));
    } else if (v2 && n.icon === undefined && !['workload', 'actor'].includes(n.role) && n.label) {
      const found = resolveIcon(entries, n.label, { vendor: effVendor, needVendor: true });
      if (found.status === 'resolved')
        warnings.push({
          code: 'MISSING_SERVICE_ICON',
          kind: componentName,
          id: n.id,
          vendor: effVendor,
          label: n.label,
          did_you_mean: [iconName(found)],
          message: `Component "${n.id}" ("${n.label}") has no icon. If it is ${formatPair(found)}, set icon: "${iconName(found)}"; otherwise icon: null.`,
        });
    } else if (!v2 && n.label && effVendor && !(n.role === 'workload' && n.icon === null && !n.vendor)) {
      const didYouMean = strongServiceTitles(entries, n.label, effVendor);
      if (didYouMean.length) {
        warnings.push({
          code: 'MISSING_SERVICE_ICON',
          kind: componentName,
          id: n.id,
          vendor: effVendor,
          label: n.label,
          did_you_mean: didYouMean,
          message: `${componentLabel} "${n.id}" ("${n.label}") uses a plain box. Check ${effVendor} service icons for ${iconField}, including ${didYouMean.join(', ')}.`,
        });
      }
    }
    const res = resolved.icons.get(n);
    if (res?.fromLabel)
      notes.push({
        code: 'ICON_FROM_LABEL',
        id: n.id,
        resolved: formatPair(res),
        message: `${n.id}: label "${n.label}" -> ${formatPair(res)}`,
      });
    else if (v2 && res?.status === 'resolved' && res.via !== 'exact' && res.title !== res.query)
      notes.push({
        code: 'ICON_RESOLVED',
        id: n.id,
        icon: res.query,
        resolved: formatPair(res),
        message: `${n.id}: ${res.query} -> ${formatPair(res)}`,
      });
  }

  const allEntityIds = new Set([...boundaryIds, ...nodeIds]);
  for (const e of edges) {
    if (!e.from || !allEntityIds.has(e.from)) {
      errors.push({
        code: 'DANGLING_EDGE_FROM',
        id: e.id,
        from: e.from || null,
        message: `${relationshipLabel} "${e.id}" references missing source "${e.from}".`,
      });
    }
    if (!e.to || !allEntityIds.has(e.to)) {
      errors.push({
        code: 'DANGLING_EDGE_TO',
        id: e.id,
        to: e.to || null,
        message: `${relationshipLabel} "${e.id}" references missing target "${e.to}".`,
      });
    }
    if (e.label && PULL_LABEL_RE.test(e.label)) {
      const targetNode = nodeMap.get(e.to);
      if (targetNode) {
        const targetText = [targetNode.id, targetNode.label, targetNode.iconTitle].filter(Boolean).join(' ');
        if (STORE_NODE_RE.test(targetText)) {
          warnings.push({
            code: 'BACKWARDS_STORE_READER_ARROW',
            [relationshipName]: e.id,
            from: e.from,
            to: e.to,
            label: e.label,
            message: `${relationshipLabel} "${e.id}" ("${e.label}") points into store/config ${componentName} "${e.to}". Point reads from the store to its reader.`,
          });
        }
      }
    }
  }

  if (!v2 && source !== undefined) {
    const numbered = new Set(edges.filter((e) => e.step != null).map((e) => e.step));
    for (const message of compareSteps(source, numbered)) warnings.push({ code: 'SOURCE_STEPS', message });
  }
  const zones = zoneModel({ nodes, boundaries });
  for (const edge of edges) {
    const message = zones.validate(edge, { source, requireSource: version === 2 });
    if (message) errors.push({ code: 'INVALID_ZONE_PATH', id: edge.id, message: edge.id + ': ' + message });
  }
  if (!legacy) {
    const occupied = new Set(nodes.flatMap((n) => zones.ancestry(n.boundary)));
    for (const { id } of boundaries) {
      if (!occupied.has(id))
        errors.push({
          code: v2 ? 'EMPTY_SCOPE' : 'EMPTY_BOUNDARY',
          id,
          message: `${scopeLabel} "${id}" holds no ${componentName}.`,
        });
    }
    return { ok: errors.length === 0, errors, warnings, ...(notes.length ? { notes } : {}), spec };
  }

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

  return { ok: errors.length === 0, errors, warnings, ...(notes.length ? { notes } : {}), spec };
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
      `<mxCell id="title" parent="1" value="${formatLabel(spec.title)}" style="${STYLE_PRESETS.title}" vertex="1"><mxGeometry x="${Math.max(8, g.size) + (tables.shiftX ?? 0)}" y="${g.snap(12)}" width="${g.ceil(760)}" height="${g.ceil(32)}" as="geometry" /></mxCell>`,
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
        `<mxCell id="key-row-${idx}-meaning" parent="key-row-${idx}" value="${formatLabel(item.label)}" style="${escapeXml(`${cellBase}whiteSpace=wrap;html=1;spacingLeft=8;spacingRight=6;`)}" vertex="1"><mxGeometry x="${kt.sampleColW}" y="0" width="${kt.meaningColW}" height="${kt.rowH}" as="geometry" /></mxCell>`,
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

function connectorMentions(ids) {
  const names = [...ids]
    .sort((a, b) => b.length - a.length)
    .map((id) => RegExp.escape(id))
    .join('|');
  if (!names) return () => [];
  const pair = new RegExp(`^Connectors (${names}) and (${names})(?=[ .,:]|$)`);
  const single = new RegExp(`(?:^| )(?:Connector |connector (?:label )?)(${names})(?=[ .,:]|$)`, 'g');
  return (issue) => pair.exec(issue)?.slice(1) ?? [...issue.matchAll(single)].map((match) => match[1]);
}

function compilePlacement(spec, g, assets, verify, first, demandPass = true, even = false) {
  const strict = Boolean(verify);
  count('evaluate');
  const one = placeOnce(spec, g, assets, verify, first, null, even);
  if (!strict || !demandPass) return one.result;
  const { demand } = one;
  if (![...demand.cols.values(), ...demand.rows.values()].some((d) => d.tracks || d.label) && !demand.walls.size)
    return one.result;
  let two;
  try {
    two = placeOnce(spec, g, assets, verify, first, demand, even);
  } catch (error) {
    if (error instanceof PlacementConflict) {
      count('pass2.rejectedPage');
      return one.result;
    }
    throw error;
  }
  count(two.result.score < one.result.score ? 'pass2.adopted' : 'pass2.rejectedScore');
  return two.result.score < one.result.score ? two.result : one.result;
}

function placeOnce(spec, g, assets, verify, first, channels, even) {
  return span(channels ? 'pass2' : 'pass1', () => placeOnceTimed(spec, g, assets, verify, first, channels, even));
}

function placeOnceTimed(spec, g, { entries, vendorIcons }, verify, first, channels, even) {
  const strict = Boolean(verify);
  const p = channels ? 'pass2.' : 'pass1.';
  const spacing = strict ? makeGrid(Math.min(4, g.size)) : g;
  const hierarchy = buildHierarchy(spec, entries, spacing, { compact: strict });
  const pageWidth = ({ absBox }) => {
    const boxes = [...absBox.values()];
    const left = Math.min(spec.title ? Math.max(8, g.size) : Infinity, ...boxes.map((b) => b.x));
    return Math.max(...boxes.map((b) => b.x + b.w)) - left;
  };
  let layout;
  if (!strict) layout = layoutCells(spec, hierarchy, spacing);
  else {
    for (const labelRoom of [1, 0.5, 0]) {
      layout = span(p + 'compactRanks', () => compactRanks(spec, hierarchy, spacing, channels, labelRoom, even));
      if (pageWidth(layout) <= SPACING.maxPageWidth) break;
    }
    if (pageWidth(layout) > SPACING.maxPageWidth) throw new WidthConflict(pageWidth(layout));
  }
  const tables = layoutTables(spec, layout, hierarchy.hasBorderNetworkSibling, g);
  const edges = span(p + 'routeEdges', () => routeEdges(spec, layout, tables, g, { strict, first }));
  const demand = strict && !channels ? span(p + 'measureDemand', () => measureDemand(edges, layout, hierarchy)) : null;
  adjustTablesAndPageAfterRouting(tables, edges, layout, g, strict);
  const byId = new Map(edges.map((edge) => [edge.id, edge]));
  const result = span(p + 'buildXml+finalize', () => finalize(buildXml(spec, layout, tables, edges, g), vendorIcons));
  if (!strict) return { result };
  const declared = new Map((spec.edges ?? []).filter((e) => e.zones).map((e) => [e.id, e.zones]));
  const report = span(p + 'checkLayout', () => checkLayout(result.xml, declared));
  const properties = span(p + 'verify', () => verify(result.xml));
  const feedback = new Map();
  const critical = new Set();
  const add = (id, weight) => feedback.set(id, (feedback.get(id) ?? 0) + weight);
  for (const pair of report.crossings) {
    for (const id of pair.edges) {
      add(id, 1.5);
      critical.add(id);
    }
  }
  let wire = 0;
  let loops = 0;
  let turns = 0;
  const principal = new Set((spec.primaryPaths ?? []).flat());
  for (const [a, b] of flowJoins(spec)) {
    const incoming = byId.get(a.id).route;
    const outgoing = byId.get(b.id).route;
    const [p, q, r, s] = [incoming.at(-2), incoming.at(-1), outgoing[0], outgoing[1]];
    const dx1 = q.x - p.x;
    const dy1 = q.y - p.y;
    const dx2 = s.x - r.x;
    const dy2 = s.y - r.y;
    if (dx1 * dy2 === dy1 * dx2 && dx1 * dx2 + dy1 * dy2 > 0) continue;
    wire += 20;
  }
  for (const edge of edges) {
    const bends = edge.route.length - 2;
    turns += bendCount(edge.route);
    const length = edge.route
      .slice(1)
      .reduce((sum, p, i) => sum + Math.hypot(p.x - edge.route[i].x, p.y - edge.route[i].y), 0);
    const start = edge.route[0],
      end = edge.route.at(-1);
    const detour = length - Math.abs(end.x - start.x) - Math.abs(end.y - start.y);
    if (detour > 160 || bends > 3) critical.add(edge.id);
    loops += Math.max(0, detour - LOOP) * LOOP_COST;
    if (bends > 1 || length > 450) add(edge.id, 0.25 * bends + length / 1000 + detour / 400);
    wire += (principal.has(edge.id) ? 18 : 6) * bends + length / 45 + Math.max(0, detour - 64) * 0.65;
  }
  const width = tables.pageWidth - 32;
  const issues = report.checks.filter(
    (c) => (!c.startsWith('Connectors ') || /share a .*segment/.test(c)) && !c.startsWith('Page '),
  );
  const collisions = issues.filter((c) => /overlap|cover|runs through|outline of|sits on a bend|passes over/.test(c));
  const mentions = connectorMentions(byId.keys());
  for (const issue of [...issues, ...report.errors]) {
    for (const id of new Set(mentions(issue))) {
      add(id, 1);
      if (collisions.includes(issue) || report.errors.includes(issue)) critical.add(id);
    }
  }
  for (const { id, other } of properties.violations) {
    for (const mentioned of new Set([id, other])) {
      if (!byId.has(mentioned)) continue;
      add(mentioned, 1);
      critical.add(mentioned);
    }
  }
  report.errors.push(...properties.errors);
  const score =
    report.crossings.length * 900 +
    issues.length * 85 +
    collisions.length * 950 +
    Math.max(0, tables.pageHeight - width) * 0.4 +
    wire;
  return {
    demand,
    result: {
      ...result,
      score,
      loops,
      bends: turns,
      feedback,
      critical,
      properties,
      report,
      clean: report.errors.length === 0 && !report.checks.length,
    },
  };
}

export const LAYOUT_SETTINGS = [
  { name: 'spaced', demandPass: true, demandCost: false },
  { name: 'tight', demandPass: false, demandCost: false },
  { name: 'spread', demandPass: true, demandCost: true },
];
const CROSSING_BENDS = 2.5;
const LOOP = 240;
const LOOP_COST = 2;
const MAX_RENDERS = 4;
const SETTING_TIMEOUT_MS = 120_000;

export const compareLayouts = (a, b) =>
  a.report.errors.length - b.report.errors.length ||
  a.bends + CROSSING_BENDS * a.report.crossings.length - (b.bends + CROSSING_BENDS * b.report.crossings.length) ||
  a.score - b.score;

function evaluator(g, assets, verify, demandPass) {
  return (candidate, first, even) => ({
    ...compilePlacement(candidate, g, assets, verify, first, demandPass, even),
    drawn: {
      places: candidate.nodes.map(({ cell }) => ({ cell })),
      first,
      even,
    },
  });
}

function redrawnWithPlatformIcons(result, input, { grid, assets }) {
  const decorated = withPlatformIcons(input);
  const iconised = decorated.flatMap((n, i) => (n === input.nodes[i] ? [] : [i]));
  if (!iconised.length) return { ...result, keptBoxes: [] };
  const { places, first, even } = result.drawn;
  const drawWith = (boxed) => {
    const shown = decorated.map((n, i) => (boxed.has(i) ? input.nodes[i] : n));
    const verify = diagramProperties({ ...input, nodes: shown }, assets);
    const evaluate = evaluator(makeGrid(grid), assets, verify, result.setting.demandPass);
    const nodes = shown.map((n, i) => ({ ...n, ...places[i] }));
    try {
      return { ...result, ...evaluate({ ...input, redrawn: true, nodes }, first, even), boxed };
    } catch (error) {
      if (!(error instanceof PlacementConflict)) throw error;
      return null;
    }
  };
  const ends = new Map((input.edges ?? []).map((e) => [e.id, [e.from, e.to]]));
  const unrelated = ({ a, b }) => !ends.get(a)?.some((end) => ends.get(b)?.includes(end));
  const readAsCrossings = ({ report, xml }) =>
    report.crossings.length +
    lineSeparation(xml).pairs.filter((p) => p.gap > 1 && p.gap < SEPARATION.minimum && unrelated(p)).length;
  const boxedCrossings = readAsCrossings(result);
  const added = (drawn) =>
    !drawn ||
    drawn.report.errors.length > result.report.errors.length ||
    (drawn.properties?.errors?.length ?? 0) > (result.properties?.errors?.length ?? 0)
      ? Infinity
      : Math.max(0, readAsCrossings(drawn) - boxedCrossings) * CROSSING_BENDS + Math.max(0, drawn.bends - result.bends);
  let best = drawWith(new Set());
  const boxed = new Set();
  while (added(best) > 0 && boxed.size < iconised.length) {
    const trials = iconised.filter((i) => !boxed.has(i)).map((i) => ({ i, drawn: drawWith(new Set([...boxed, i])) }));
    const chosen = trials.sort(
      (a, b) => added(a.drawn) - added(b.drawn) || input.nodes[a.i].id.localeCompare(input.nodes[b.i].id),
    )[0];
    boxed.add(chosen.i);
    best = chosen.drawn;
  }
  if (!best || added(best) > 0) return { ...result, keptBoxes: iconised.map((i) => input.nodes[i].id) };
  return { ...best, keptBoxes: [...best.boxed].map((i) => input.nodes[i].id) };
}

export function layoutSetting(input, { demandPass, demandCost }, { grid = SPACING.grid, assets, confirm } = {}) {
  const g = makeGrid(grid);
  const loaded = assets ?? loadEntries();
  const verify = diagramProperties(input, loaded);
  const evaluate = evaluator(g, loaded, verify, demandPass);
  return placeAndRoute(input, evaluate, confirm, { demandCost, evenAreas: true });
}

function layoutSettings(input, grid, assets) {
  const done = new Int32Array(new SharedArrayBuffer(4));
  const runs = LAYOUT_SETTINGS.slice(1).map((setting) => {
    const { port1, port2 } = new MessageChannel();
    const worker = new Worker(new URL('./layout-worker.mjs', import.meta.url), {
      workerData: { input, setting, grid, port: port2, done },
      transferList: [port2],
    });
    worker.unref();
    return { setting, port: port1, worker };
  });
  const results = [];
  let failure;
  try {
    results.push({ ...layoutSetting(input, LAYOUT_SETTINGS[0], { grid, assets }), setting: LAYOUT_SETTINGS[0] });
  } catch (error) {
    failure = error;
  }
  span('settings.wait', () => {
    const deadline = performance.now() + SETTING_TIMEOUT_MS;
    for (let n = Atomics.load(done, 0); n < runs.length; n = Atomics.load(done, 0)) {
      const left = deadline - performance.now();
      if (left <= 0 || Atomics.wait(done, 0, n, left) === 'timed-out') break;
    }
  });
  for (const { setting, port, worker } of runs) {
    const answer = receiveMessageOnPort(port)?.message;
    port.close();
    if (!answer) worker.terminate();
    if (answer?.result) results.push({ ...answer.result, setting });
  }
  if (!results.length) throw failure;
  return results.sort(compareLayouts);
}

export function compileSpine(spec, { grid = SPACING.grid, inspect, source } = {}) {
  const assets = loadEntries();
  const report = span('prepareSpec', () =>
    prepareSpec(spec, assets.entries, { semanticOnly: Boolean(inspect), source }),
  );
  if (!report.ok) throw new Error(report.errors.map((e) => e.message).join('\n'));
  const semantic = report.spec;
  if (semantic.nodes.some((n) => n.cell))
    return compilePlacement({ ...semantic, nodes: withPlatformIcons(semantic) }, makeGrid(grid), assets, false);
  const input = { ...semantic, edges: (semantic.edges ?? []).map(({ evidence, ...edge }) => edge) };
  const ranked = span('layoutSettings', () => layoutSettings(input, grid, assets));
  if (ranked[0].report.errors.length) throw new Error(ranked[0].report.errors.join('\n'));
  count(`settings.${ranked[0].setting.name}`);
  const redrawn = (result) => redrawnWithPlatformIcons(result, input, { grid, assets });
  if (!inspect) return redrawn(ranked[0]);
  const verifyFor = (kept) => diagramProperties({ ...semantic, nodes: withPlatformIcons(semantic, kept) }, assets);
  const answers = new Map();
  let last;
  const confirm = (xml, kept = []) => {
    if (!answers.has(xml)) {
      if (answers.size >= MAX_RENDERS) return last;
      const observed = inspect(xml);
      last = span('confirm.verify', () => verifyFor(kept)(observed.xml, observed.render));
      answers.set(xml, last);
    }
    return answers.get(xml);
  };
  for (const candidate of ranked.filter((r) => !r.report.errors.length)) {
    const result = redrawn(candidate);
    const properties = span('confirm', () => confirm(result.xml, result.keptBoxes));
    if (properties.ok) return { ...result, properties };
  }
  const { setting } = ranked[0];
  let lastRedrawn = null;
  const confirmRedrawn = (_, candidate) => {
    lastRedrawn = redrawn({ ...candidate, setting });
    return confirm(lastRedrawn.xml, lastRedrawn.keptBoxes);
  };
  const fallback = layoutSetting(input, setting, { grid, assets, confirm: confirmRedrawn });
  return lastRedrawn ? { ...lastRedrawn, properties: fallback.properties } : redrawn({ ...fallback, setting });
}

export function verifyDiagram(spec, xml, render, { source } = {}) {
  const assets = loadEntries();
  const report = prepareSpec(spec, assets.entries, { semanticOnly: true, source });
  if (!report.ok) return { ok: false, errors: report.errors.map((e) => e.message) };
  const cells = new Map(readDiagram(xml).map((c) => [c.id, c]));
  const kept = report.spec.nodes
    .filter((n) => !n.iconTitle)
    .filter((n) => {
      const style = cells.get(n.id)?.style;
      return style && !style.shape && !style.image;
    })
    .map((n) => n.id);
  return diagramProperties({ ...report.spec, nodes: withPlatformIcons(report.spec, kept) }, assets)(xml, render);
}

const USAGE =
  'Usage:\n  node scripts/compile.mjs --schema\n  node scripts/compile.mjs --validate <spec.json> [--semantic] [--source source.md]\n  node scripts/compile.mjs --verify <spec.json> <diagram.drawio> [diagram.render.json] [--source source.md]\n  node scripts/compile.mjs <spec.json> <out.drawio> [--grid <N>] [--source source.md]';

function parseCliArgs(argv) {
  const positional = [];
  let grid = SPACING.grid;
  let schema = false;
  let verify = false;
  let semanticOnly = false;
  let source;
  let validate = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--schema') {
      schema = true;
    } else if (a === '--verify') {
      verify = true;
    } else if (a === '--semantic') {
      semanticOnly = true;
    } else if (a === '--source') {
      if (i + 1 >= argv.length) throw new Error('Missing file path after --source');
      source = readFileSync(resolve(argv[++i]), 'utf8');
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
  return {
    specPath: positional[0],
    outPath: positional[1],
    render: positional[2],
    grid,
    schema,
    validate,
    semanticOnly,
    source,
    verify,
  };
}

function main(argv) {
  init();
  const { specPath, outPath, render, grid, schema, validate, semanticOnly, source, verify } = parseCliArgs(argv);
  if (schema) {
    console.log(JSON.stringify(getSchemaDoc(), null, 2));
    return;
  }
  if (verify) {
    if (!specPath || !outPath) throw new Error(USAGE);
    const metrics = render ?? (outPath.endsWith('.drawio') && outPath.replace(/\.drawio$/, '.render.json'));
    const report = verifyDiagram(
      JSON.parse(readFileSync(resolve(specPath), 'utf8')),
      readFileSync(resolve(outPath), 'utf8'),
      render || (metrics && existsSync(metrics)) ? JSON.parse(readFileSync(resolve(metrics), 'utf8')) : undefined,
      { source },
    );
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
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
    const report = validateSpec(parsed, loadEntries().entries, { semanticOnly, source });
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
    return;
  }
  if (!specPath || !outPath) throw new Error(USAGE);
  const t0 = performance.now();
  const spec = JSON.parse(readFileSync(resolve(specPath), 'utf8'));
  const report = span('validateSpec', () => validateSpec(spec, loadEntries().entries, { semanticOnly, source }));
  if (!report.ok) {
    console.log(JSON.stringify(report, null, 2));
    throw new Error(`Spec has ${report.errors.length} error(s); fix them, then compile again.`);
  }
  const { xml, count: icons, attempts = 1 } = span('compileSpine', () => compileSpine(spec, { grid, source }));
  writeFileSync(resolve(outPath), xml, 'utf8');
  const ms = Math.round(performance.now() - t0);
  console.log(
    `Compiled ${outPath} (grid=${grid}px, embedded ${icons} vendor icon(s), ${attempts} placements, ${ms} ms).`,
  );
  if (report.notes?.length)
    console.log(`Icons resolved:\n${report.notes.map(({ message }) => `  ${message}`).join('\n')}`);
  flush({ files: [resolve(outPath)] });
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
