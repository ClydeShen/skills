import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COLOR, SPACING, STYLE_PRESETS, TYPE } from './design-tokens.mjs';
import { boundaryPlacement, FALLBACK, iconEntries, iconPlacement, loadVendorIcons, PLAIN_BOUNDARY } from './icons.mjs';

export function findIcons(catalog, { vendor, title, id }) {
  if (!vendor || Boolean(title) === Boolean(id)) throw new Error('Specify vendor and exactly one of title or id.');
  return catalog.entries.filter((e) => e.usable && e.vendor === vendor && (id ? e.id === id : e.title === title));
}

export function paletteRank(entry, forBoundary = false) {
  const p = entry.palette || '';
  if (forBoundary && p === 'aws4Groups') {
    return entry.style?.includes('group_aws_cloud_alt') ? 0 : 1;
  }
  if (entry.svg || entry.png) return 2;
  if (/IoT|Internet of Things|Classic/i.test(p) || /Classic/i.test(entry.title || '')) return 50;
  if (
    /^(aws4Compute|aws4Application Integration|aws4Network Content Delivery|aws4Security Identity Compliance|azure2Compute|azure2Integration|azure2Networking)$/.test(
      p,
    )
  ) {
    return 5;
  }
  return 20;
}

export function findBestEntry(entries, vendor, title, forBoundary = false) {
  if (!title) return null;
  const pool = vendor
    ? entries.filter((e) => e.usable !== false && e.vendor?.toLowerCase() === vendor.toLowerCase())
    : entries.filter((e) => e.usable !== false);
  let matches = pool.filter((e) => (!vendor || e.vendor === vendor) && e.title === title);
  if (!matches.length) {
    const low = title.toLowerCase();
    matches = pool.filter((e) => e.title?.toLowerCase() === low);
  }
  if (!matches.length) return null;
  matches.sort((a, b) => paletteRank(a, forBoundary) - paletteRank(b, forBoundary));
  return matches[0];
}

const VENDOR_PREFIX_RE = /^(?:google\s+cloud|microsoft|amazon|azure|aws|gcp)\s+/i;

const SINGULAR_PLURAL_MAP = {
  firewalls: 'firewall',
  gateways: 'gateway',
  functions: 'function',
  networks: 'network',
  endpoints: 'endpoint',
  apps: 'app',
  services: 'service',
  zones: 'zone',
  tables: 'table',
  groups: 'group',
  accounts: 'account',
  policies: 'policy',
  resolvers: 'resolver',
  subnets: 'subnet',
  subscriptions: 'subscription',
  clusters: 'cluster',
  containers: 'container',
  databases: 'database',
  servers: 'server',
  instances: 'instance',
  queues: 'queue',
  buckets: 'bucket',
  routers: 'router',
  balancers: 'balancer',
  secrets: 'secret',
  vaults: 'vault',
  topics: 'topic',
  domains: 'domain',
  registries: 'registry',
  repositories: 'repository',
};

const TOKEN_ALIASES = {
  vpn: ['virtual', 'network'],
  vnet: ['virtual', 'network'],
  vpc: ['virtual', 'private', 'cloud'],
  elb: ['elastic', 'load', 'balancing'],
  alb: ['application', 'load', 'balancer'],
  nlb: ['network', 'load', 'balancer'],
  k8s: ['kubernetes'],
  aks: ['kubernetes', 'service'],
  eks: ['elastic', 'kubernetes', 'service'],
  ecs: ['elastic', 'container', 'service'],
  waf: ['web', 'application', 'firewall'],
  vm: ['virtual', 'machine'],
  rg: ['resource', 'group'],
  az: ['availability', 'zone'],
  db: ['database'],
};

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

export function normalizeToken(t = '') {
  const low = String(t).toLowerCase();
  return SINGULAR_PLURAL_MAP[low] || low;
}

export function tokenizeNormalized(s = '', { stripVendor = true } = {}) {
  const text = stripVendor ? stripVendorPrefix(s) : String(s || '');
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(normalizeToken);
}

export function scoreTitleMatches(entries, query, { vendor = null, strictVendor = false } = {}) {
  const rawQuery = String(query || '').trim();
  const inferredVendor = vendor ? null : inferVendorFromPrefix(rawQuery);
  const strippedQuery = stripVendorPrefix(rawQuery);
  const qLow = strippedQuery.toLowerCase();
  const qTokens = tokenizeNormalized(strippedQuery, { stripVendor: false });
  if (!qTokens.length) return [];
  const qSet = new Set(qTokens);
  const aliasSet = new Set();
  for (const qt of qSet) {
    for (const at of TOKEN_ALIASES[qt] || []) {
      const norm = normalizeToken(at);
      if (!qSet.has(norm)) aliasSet.add(norm);
    }
  }

  let pool = entries.filter((e) => e.usable !== false);
  if (vendor) {
    const vPool = pool.filter((e) => e.vendor?.toLowerCase() === vendor.toLowerCase());
    if (strictVendor) pool = vPool;
    else if (vPool.length) pool = vPool;
  }

  const bestByTitle = new Map();
  for (const e of pool) {
    if (!e.title) continue;
    const strippedTitle = stripVendorPrefix(e.title);
    const tLow = strippedTitle.toLowerCase();
    const tTokens = tokenizeNormalized(strippedTitle, { stripVendor: false });
    if (!tTokens.length) continue;
    const tSet = new Set(tTokens);

    let directOverlap = 0;
    for (const qt of qSet) {
      if (tSet.has(qt)) {
        directOverlap += 1;
      } else if (qt.length >= 3 && tTokens.some((tt) => tt.length >= 3 && (tt.includes(qt) || qt.includes(tt)))) {
        directOverlap += 0.5;
      }
    }

    let aliasOverlap = 0;
    let aliasTitleHits = 0;
    for (const at of aliasSet) {
      if (tSet.has(at)) {
        aliasOverlap += 0.6;
        aliasTitleHits += 1;
      }
    }

    const substr =
      tLow === qLow
        ? 1.5
        : tLow.length >= 3 && qLow.length >= 3 && (tLow.includes(qLow) || qLow.includes(tLow))
          ? 0.8
          : 0;
    const overlap = directOverlap + aliasOverlap;
    if (overlap === 0 && substr === 0) continue;

    const unionSize = new Set([...qSet, ...tSet]).size || 1;
    const jaccard = directOverlap / unionSize;
    const exactNorm = qSet.size === tSet.size && [...qSet].every((t) => tSet.has(t));
    const vendorBoost = inferredVendor && e.vendor?.toLowerCase() === inferredVendor.toLowerCase() ? 0.5 : 0;
    const paletteAdj = paletteRank(e) >= 50 ? -0.3 : 0;
    const score = overlap * 2 + jaccard + substr + vendorBoost + (exactNorm ? 1 : 0) + paletteAdj;

    const queryCoverage = Math.min(1, (directOverlap + aliasOverlap) / qSet.size);
    const titleCoverage = Math.min(1, (directOverlap + aliasTitleHits) / tSet.size);

    const prev = bestByTitle.get(e.title);
    if (!prev || score > prev.score) {
      bestByTitle.set(e.title, {
        title: e.title,
        score,
        exactNorm,
        jaccard,
        directOverlap,
        overlap,
        queryCoverage,
        titleCoverage,
      });
    }
  }

  return [...bestByTitle.values()].sort(
    (a, b) => b.score - a.score || a.title.length - b.title.length || a.title.localeCompare(b.title),
  );
}

export function suggestTitles(entries, query, { vendor = null, limit = 3 } = {}) {
  return scoreTitleMatches(entries, query, { vendor })
    .slice(0, limit)
    .map((x) => x.title);
}

// Provider-qualified service names that differ from the catalog's stencil titles.
// Suggestions remain advisory; an alias must name the same service, not a related resource.
const BATCH_ALIASES = {
  aws: {
    ecr: 'Elastic Container Registry',
    eks: 'Elastic Kubernetes Service',
    sqs: 'Simple Queue Service',
    'aws waf': 'WAF',
    'aurora postgresql': 'Aurora',
    opensearch: 'OpenSearch Service',
  },
  azure: {
    'app service': 'App Services',
    'app service plan': 'App Service Plans',
    azure: 'Microsoft Azure',
    'azure ai search': 'Cognitive Search',
    'azure cosmos db': 'Cosmos DB',
    'azure devops': 'DevOps',
    'azure firewall': 'Firewalls',
    'azure openai': 'OpenAI',
    'azure vpn gateway': 'Virtual Network Gateways',
    'blob storage container': 'Storage Container',
    function: 'Function Apps',
    'function app': 'Function Apps',
    'key vault': 'Key Vaults',
    'microsoft entra id': 'Entra Identity',
    subscription: 'Subscriptions',
    'virtual network': 'Virtual Networks',
    vnet: 'Virtual Networks',
    'vpn gateway': 'Virtual Network Gateways',
  },
};

export function batchResolveIcons(entries, queries, { vendor = null, boundary = false } = {}) {
  return queries.map((query) => {
    const name = query.trim();
    const normalized = name.toLowerCase().replace(/\s+/g, ' ');
    const inferred = inferVendorFromPrefix(name) ?? (normalized === 'azure' && boundary ? 'Azure' : null);
    const scope = vendor ?? inferred;
    const exact = findBestEntry(entries, vendor, name, boundary);
    const ambiguous =
      !vendor &&
      exact &&
      entries.some(
        (entry) => entry.usable !== false && entry.vendor !== exact.vendor && entry.title?.toLowerCase() === normalized,
      );
    const aliases =
      scope && Object.hasOwn(BATCH_ALIASES, scope.toLowerCase()) ? BATCH_ALIASES[scope.toLowerCase()] : null;
    const localName = inferred && inferred.toLowerCase() === scope?.toLowerCase() ? stripVendorPrefix(name) : name;
    const localKey = localName.toLowerCase().replace(/\s+/g, ' ');
    const title = [normalized, localKey].find((key) => aliases && Object.hasOwn(aliases, key));
    const scoped = scope && (ambiguous || !exact) ? findBestEntry(entries, scope, name, boundary) : null;
    const best =
      (ambiguous ? null : exact) ??
      scoped ??
      (title ? findBestEntry(entries, scope, aliases[title], boundary) : null) ??
      (scope && localName !== name ? findBestEntry(entries, scope, localName, boundary) : null);
    if (!best) {
      return {
        query,
        match: null,
        placement: null,
        did_you_mean: suggestTitles(
          scope ? entries.filter((entry) => entry.vendor?.toLowerCase() === scope.toLowerCase()) : entries,
          query,
          { vendor: scope, limit: 3 },
        ),
      };
    }
    const { svg, png, ...cleanEntry } = best;
    return {
      query,
      match: cleanEntry,
      placement: iconPlacement(best),
      ...(boundary ? { boundary: boundaryPlacement(best) } : {}),
      did_you_mean: [],
    };
  });
}

const usage =
  'Usage: node scripts/find-icon.mjs --vendor <vendor> (--title <exact-title> | --id <exact-id>) [--boundary]\n       node scripts/find-icon.mjs [--vendor <vendor>] --batch "<Name1,Name2,...>" [--boundary]\n       node scripts/find-icon.mjs --boundary\n       node scripts/find-icon.mjs [--vendor <vendor>] --list\n       node scripts/find-icon.mjs --presets\n       node scripts/find-icon.mjs --preset <name>';

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  try {
    const args = process.argv.slice(2),
      options = {};
    for (let i = 0; i < args.length; i++) {
      if (['--list', '--boundary', '--presets'].includes(args[i])) {
        options[args[i].slice(2)] = true;
        continue;
      }
      const key = args[i].slice(2);
      if (!['--vendor', '--title', '--id', '--preset', '--batch'].includes(args[i]) || !args[i + 1] || options[key])
        throw new Error(usage);
      options[key] = args[++i];
    }
    if (options.presets) {
      if (
        options.vendor ||
        options.title ||
        options.id ||
        options.boundary ||
        options.list ||
        options.preset ||
        options.batch
      )
        throw new Error(usage);
      console.log(JSON.stringify({ TYPE, COLOR, SPACING, STYLE_PRESETS }, null, 2));
      process.exit();
    }
    if (options.preset) {
      if (options.vendor || options.title || options.id || options.boundary || options.list || options.batch)
        throw new Error(usage);
      if (!Object.hasOwn(STYLE_PRESETS, options.preset))
        throw new Error(`Unknown preset ${options.preset}. Available: ${Object.keys(STYLE_PRESETS).join(', ')}.`);
      console.log(STYLE_PRESETS[options.preset]);
      process.exit();
    }
    if (options.boundary && !options.vendor && !options.title && !options.id && !options.list && !options.batch) {
      console.log(
        JSON.stringify({ boundary: PLAIN_BOUNDARY, decision: 'No identity: use this text-only boundary.' }, null, 2),
      );
      process.exit();
    }
    const catalog = JSON.parse(readFileSync(new URL('../assets/catalog.json', import.meta.url), 'utf8'));
    const entries = iconEntries(catalog, loadVendorIcons()).filter((e) => e.usable);
    if (options.batch) {
      if (options.title || options.id || options.list) throw new Error(usage);
      const queries = options.batch
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!queries.length) throw new Error(usage);
      const results = batchResolveIcons(entries, queries, {
        vendor: options.vendor || null,
        boundary: Boolean(options.boundary),
      });
      console.log(JSON.stringify(results, null, 2));
    } else if (options.list) {
      if (options.title || options.id || options.boundary) throw new Error(usage);
      const counts = {};
      for (const e of entries) counts[e.vendor] = (counts[e.vendor] ?? 0) + 1;
      const titles = options.vendor && [
        ...new Set(entries.filter((e) => e.vendor === options.vendor).map((e) => e.title)),
      ];
      if (options.vendor && !titles.length) throw new Error(`Unknown vendor ${options.vendor}.`);
      console.log(
        JSON.stringify(
          options.vendor ? { vendor: options.vendor, titles: titles.sort() } : { vendors: counts },
          null,
          2,
        ),
      );
    } else {
      const matches = findIcons({ entries }, options).map(({ svg, png, ...entry }) => ({
        ...entry,
        placement: iconPlacement(svg || png ? { ...entry, svg, png } : entry),
        ...(options.boundary ? { boundary: boundaryPlacement(svg || png ? { ...entry, svg, png } : entry) } : {}),
      }));
      const didYouMean =
        !matches.length && options.title
          ? suggestTitles(entries, options.title, { vendor: options.vendor || null, limit: 3 })
          : [];
      console.log(
        JSON.stringify(
          {
            drawio_version: catalog.drawio_version,
            matches,
            decision:
              matches.length === 1
                ? 'Verify service meaning, then use placement.style, width and height unchanged.'
                : matches.length
                  ? 'Ambiguous: select an evidenced entry ID.'
                  : 'No exact usable match: use the plain-box fallback.',
            ...(matches.length
              ? {}
              : { fallback: FALLBACK, ...(didYouMean.length ? { did_you_mean: didYouMean } : {}) }),
          },
          null,
          2,
        ),
      );
      if (!matches.length) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
