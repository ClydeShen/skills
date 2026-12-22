import { readFileSync } from 'node:fs';

// Resolves the service name an agent writes to exactly one bundled icon title, or reports why not.
// Rule order, stopping at the first rule that yields exactly one title:
//   exact title -> normalized title -> derived acronym -> curated alias.
// There is no score-based or prefix-based fallback: a product variant links to its family only
// through an entry in assets/icon-aliases.json. Callers pick the artwork with findBestEntry.

const CLOUDS = new Set(['aws', 'azure', 'google cloud']);
// Cloud titles that spell another maker's product or a generic thing. Only a name with the provider's own prefix or a
// curated alias selects them, so "Grafana" in an Azure scope is not taken for Azure Managed Grafana.
const PROVIDER_NAME_ONLY = new Set([
  'AWS|Git Repository',
  'Azure|Grafana',
  'Azure|Oracle Database',
  'Azure|Prometheus',
  'Azure|PubSub',
  'Azure|Red Hat OpenShift',
]);
const VENDOR_PREFIX_RE = /^(?:google\s+cloud|microsoft|amazon|azure|aws|gcp)\s+/i;
const STOP = new Set(['and', 'of', 'for', 'the', 'on', 'in', 'to', 'with']);

export function stripVendorPrefix(s = '') {
  let cur = String(s || '').trim();
  while (cur) {
    const next = cur.replace(VENDOR_PREFIX_RE, '').trim();
    if (!next || next === cur) break;
    cur = next;
  }
  return cur;
}

export function inferVendorFromPrefix(s = '') {
  const m = String(s || '')
    .trim()
    .match(VENDOR_PREFIX_RE);
  if (!m) return null;
  const p = m[0].trim().toLowerCase().replace(/\s+/g, ' ');
  if (p === 'azure' || p === 'microsoft') return 'Azure';
  if (p === 'aws' || p === 'amazon') return 'AWS';
  if (p === 'google cloud' || p === 'gcp') return 'Google Cloud';
  return null;
}

export function loadIconAliases(url = new URL('../assets/icon-aliases.json', import.meta.url)) {
  const { _comment, ...vendors } = JSON.parse(readFileSync(url, 'utf8'));
  return vendors;
}

const singular = (t) => {
  if (t.length <= 3) return t;
  if (/ies$/.test(t)) return `${t.slice(0, -3)}y`;
  if (/(ss|us|is)$/.test(t)) return t;
  if (/(ches|shes|xes|sses|zes)$/.test(t)) return t.slice(0, -2);
  return t.endsWith('s') ? t.slice(0, -1) : t;
};
const words = (s) =>
  String(s)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
// Case, plural, spacing and punctuation insensitive key.
const key = (s) =>
  words(s)
    .filter((w) => w !== 'and')
    .map(singular)
    .join('');
const lower = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const pairId = (item) => `${item.vendor}|${item.title}`;

// The name an author writes to select this icon.
export const iconName = (item) => (PROVIDER_NAME_ONLY.has(pairId(item)) ? `${item.vendor} ${item.title}` : item.title);

function add(map, k, item) {
  if (!k) return;
  const list = map.get(k) ?? [];
  if (!list.includes(item)) list.push(item);
  map.set(k, list);
}

function acronymOf(title) {
  const w = words(stripVendorPrefix(title)).filter((x) => !STOP.has(x));
  return w.length >= 3 ? w.map((x) => x[0]).join('') : null;
}

const indexes = new WeakMap();
function indexOf(entries, aliases) {
  const cached = indexes.get(entries);
  if (cached && cached.aliases === aliases) return cached;
  const items = new Map();
  for (const e of entries) {
    if (e.usable === false || !e.title || !e.vendor) continue;
    const item = { vendor: e.vendor, title: e.title };
    items.set(pairId(item), item);
  }
  const all = [...items.values()];
  const exact = new Map();
  const norm = new Map();
  const acronym = new Map();
  const bm = [];
  for (const item of all) {
    add(exact, lower(item.title), item);
    const stripped = stripVendorPrefix(item.title);
    add(norm, key(item.title), item);
    add(norm, key(stripped), item);
    const a = acronymOf(item.title);
    if (a) add(acronym, a, item);
    const tokens = words(stripped)
      .filter((w) => !STOP.has(w))
      .map(singular);
    bm.push({ item, tokens, tri: trigrams(stripped) });
  }
  const aliasMap = new Map();
  for (const [vendor, table] of Object.entries(aliases)) {
    for (const [alias, title] of Object.entries(table)) {
      const item = items.get(`${vendor}|${title}`);
      if (item) add(aliasMap, key(alias), item);
    }
  }
  const avg = bm.reduce((n, d) => n + d.tokens.length, 0) / (bm.length || 1);
  const df = new Map();
  for (const d of bm) for (const t of new Set(d.tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  const index = { aliases, all, exact, norm, acronym, aliasMap, bm, avg, df };
  indexes.set(entries, index);
  return index;
}

function trigrams(s) {
  const c = words(s).join('');
  const out = new Set();
  for (let i = 0; i + 3 <= c.length; i++) out.add(c.slice(i, i + 3));
  return out;
}

const isCloud = (vendor) => CLOUDS.has(String(vendor).toLowerCase());

// Pools are searched in order; the first pool with a match for a rule decides that rule.
function poolFilters(vendor) {
  const v = vendor?.toLowerCase();
  if (!v) return [() => true];
  return [(item) => item.vendor.toLowerCase() === v, (item) => !isCloud(item.vendor)];
}

function candidatesFor(index, query, filters) {
  const pool = index.bm.filter((d) => !PROVIDER_NAME_ONLY.has(pairId(d.item)) && filters.some((f) => f(d.item)));
  const q = words(stripVendorPrefix(query) || query)
    .filter((w) => !STOP.has(w))
    .map(singular);
  const qTri = trigrams(stripVendorPrefix(query) || query);
  const k1 = 1.2;
  const b = 0.75;
  const n = index.bm.length;
  const bm25 = [];
  const tri = [];
  const idf = (t) => Math.log(1 + (n - (index.df.get(t) ?? 0) + 0.5) / ((index.df.get(t) ?? 0) + 0.5));
  const qSet = [...new Set(q)];
  const qMass = qSet.reduce((m, t) => m + idf(t), 0);
  for (const d of pool) {
    let score = 0;
    let mass = 0;
    for (const t of qSet) {
      const f = d.tokens.filter((x) => x === t).length;
      if (!f) continue;
      mass += idf(t);
      score += (idf(t) * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.tokens.length) / index.avg));
    }
    // A candidate must share at least half of the query's distinguishing words, so "Datadog Agent" does not list every agent.
    if (score > 0 && mass >= qMass / 2) bm25.push({ item: d.item, score });
    let shared = 0;
    for (const g of qTri) if (d.tri.has(g)) shared++;
    const dice = qTri.size && d.tri.size ? (2 * shared) / (qTri.size + d.tri.size) : 0;
    if (dice >= 0.6) tri.push({ item: d.item, score: dice });
  }
  const byScore = (a, c) => c.score - a.score || a.item.title.length - c.item.title.length;
  const out = [];
  const seen = new Set();
  const take = (list, limit) => {
    let got = 0;
    for (const { item } of list.sort(byScore)) {
      if (got >= limit) break;
      if (seen.has(pairId(item))) continue;
      seen.add(pairId(item));
      out.push(item);
      got++;
    }
  };
  take(bm25, 3);
  take(tri, 2);
  return out;
}

const result = (status, extra) => ({ status, ...extra });

/**
 * @param {object[]} entries usable catalog and vendor-icon entries
 * @param {string} query the service name as written
 * @param {{vendor?: string|null, aliases?: object, needVendor?: boolean}} [options] vendor is the component vendor or the
 *   one inherited from its scopes. With needVendor, a cloud-only match for a name that carries neither a vendor context nor
 *   a provider prefix is ambiguous, so an unbundled product such as Grafana never borrows a cloud service of the same name.
 * @returns {{status: 'resolved', vendor: string, title: string, via: string} |
 *   {status: 'ambiguous', matches: {vendor: string, title: string}[]} |
 *   {status: 'unknown', candidates: {vendor: string, title: string}[]}}
 */
export function resolveIcon(entries, query, { vendor = null, aliases = defaultAliases(), needVendor = false } = {}) {
  const index = indexOf(entries, aliases);
  const raw = String(query ?? '').trim();
  if (!raw) return result('unknown', { candidates: [] });
  const prefix = inferVendorFromPrefix(raw);
  if (prefix && vendor && prefix.toLowerCase() !== vendor.toLowerCase()) {
    // "Azure OpenAI" under an AWS scope names another provider's service; never borrow it.
    const own = poolFilters(vendor).slice(0, 1);
    const exactRaw = findIn(index.exact, lower(raw), own[0]);
    if (exactRaw?.length === 1) return result('resolved', { ...exactRaw[0], via: 'exact' });
    return result('unknown', { candidates: candidatesFor(index, raw, own) });
  }
  const base = poolFilters(vendor);
  const scoped = prefix ? [(item) => item.vendor.toLowerCase() === prefix.toLowerCase()] : base;
  const stripped = stripVendorPrefix(raw);
  const qkeys = [key(raw), key(stripped)];
  if (/^google\s+/i.test(raw)) qkeys.push(key(raw.replace(/^google\s+/i, '')));
  const aliasKeys = [...new Set(qkeys)];
  const single = stripped.match(/^[a-z]{3,6}$/i) ? stripped.toLowerCase() : null;
  const rules = {
    exact: (f) => findIn(index.exact, lower(raw), f),
    normalized: (f) => aliasKeys.flatMap((k) => findIn(index.norm, k, f) ?? []),
    acronym: (f) => (single ? findIn(index.acronym, single, f) : null),
    alias: (f) => aliasKeys.flatMap((k) => findIn(index.aliasMap, k, f) ?? []),
  };
  const all = Object.keys(rules);
  // The scope vendor is tried with every rule before the third-party vendors are.
  const attempts = prefix ? [...base.map((f) => [f, ['exact']]), [scoped[0], all]] : base.map((f) => [f, all]);
  let ambiguous = null;
  for (const [filter, names] of attempts) {
    let here = null;
    for (const via of names) {
      const found = [...new Map((rules[via](filter) ?? []).map((i) => [pairId(i), i])).values()].filter(
        (i) => prefix || via === 'alias' || !PROVIDER_NAME_ONLY.has(pairId(i)),
      );
      if (found.length === 1) {
        if (needVendor && !vendor && !prefix && isCloud(found[0].vendor)) {
          here ??= found;
          continue;
        }
        return result('resolved', { ...found[0], via });
      }
      if (found.length > 1) here ??= found;
    }
    if (here) {
      ambiguous = here;
      break;
    }
  }
  if (ambiguous)
    return result('ambiguous', {
      matches: ambiguous.slice(0, 5),
      ...(needVendor && !vendor ? { needsVendor: true } : {}),
    });
  return result('unknown', { candidates: candidatesFor(index, raw, scoped) });
}

function findIn(map, k, filter) {
  const list = (map.get(k) ?? []).filter(filter);
  return list.length ? list : null;
}

let cachedAliases;
export function defaultAliases() {
  cachedAliases ??= loadIconAliases();
  return cachedAliases;
}

export const formatPair = ({ vendor, title }) => `${vendor} | ${title}`;
