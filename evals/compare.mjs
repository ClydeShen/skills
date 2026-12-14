// Paired comparison of two prompt labels from finished run reports. Never calls a model.
// See research/harness/prompt-evaluation/0002-*.md (proposed rules 1, 2, 6).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Rows of one report: a report JSON, a results.jsonl file, or a run directory. */
export function readRows(path) {
  let file = path;
  if (existsSync(path) && statSync(path).isDirectory()) file = join(path, 'results.jsonl');
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.jsonl')) {
    const latest = new Map();
    text
      .split('\n')
      .filter((line) => line.trim())
      .forEach((line, index) => {
        let row;
        try {
          row = JSON.parse(line);
        } catch {
          return; // truncated trailing line
        }
        latest.set(row.unit_key ?? `line-${index}`, row); // keep the last attempt per unit
      });
    return [...latest.values()];
  }
  const report = JSON.parse(text);
  if (!Array.isArray(report.results)) throw new Error(`${path}: no results[] array`);
  return report.results;
}

/** Map case_id -> { a: {passes, runs}, b: {passes, runs} } pooled over rows. */
export function groupResults(rows, labelA, labelB) {
  const cases = new Map();
  for (const row of rows) {
    const side = row.prompt_label === labelA ? 'a' : row.prompt_label === labelB ? 'b' : null;
    if (!side || row.case_id === undefined) continue;
    if (!cases.has(row.case_id)) {
      cases.set(row.case_id, { a: { passes: 0, runs: 0 }, b: { passes: 0, runs: 0 } });
    }
    const cell = cases.get(row.case_id)[side];
    cell.runs += 1;
    if (row.success === true) cell.passes += 1;
  }
  return cases;
}

/** A warning when either label holds cached answers: they repeat one earlier draw, not a new sample. */
export function cacheWarning(rows, labelA, labelB) {
  const counts = [labelA, labelB].map((label) => {
    const own = rows.filter((row) => row.prompt_label === label);
    return { label, cached: own.filter((row) => row.cached === true).length, runs: own.length };
  });
  if (counts.every(({ cached }) => cached === 0)) return null;
  const detail = counts.map(({ label, cached, runs }) => `${label} ${cached}/${runs}`).join(', ');
  return `WARNING: cached answers (${detail}). They repeat an earlier draw, so this is not a fair comparison; rerun with --cache off.`;
}

/** 'pass' | 'fail' | 'tie' from pass rate against 0.5. */
export function majority({ passes, runs }) {
  if (runs === 0) return 'tie';
  const twice = 2 * passes;
  return twice > runs ? 'pass' : twice < runs ? 'fail' : 'tie';
}

/** Classify cases present for both labels. */
export function pair(cases) {
  const out = { paired: 0, bothPass: [], bothFail: [], aOnly: [], bOnly: [], ties: [] };
  for (const [id, { a, b }] of cases) {
    if (a.runs === 0 || b.runs === 0) continue;
    out.paired += 1;
    const ma = majority(a);
    const mb = majority(b);
    if (ma === 'tie' || mb === 'tie') out.ties.push(id);
    else if (ma === 'pass' && mb === 'pass') out.bothPass.push(id);
    else if (ma === 'fail' && mb === 'fail') out.bothFail.push(id);
    else if (ma === 'pass') out.aOnly.push(id);
    else out.bOnly.push(id);
  }
  return out;
}

/** Exact two-sided binomial (p = 0.5) sign-test p-value for counts x and y. */
export function signTestP(x, y) {
  const n = x + y;
  if (n === 0) return 1;
  const k = Math.min(x, y);
  // Sum C(n,i) / 2^n for i <= k; the running coefficient is exact for n up to about 55.
  let coefficient = 1;
  let tail = 0;
  for (let i = 0; i <= k; i += 1) {
    tail += coefficient;
    coefficient = (coefficient * (n - i)) / (i + 1);
  }
  tail /= 2 ** n;
  return Math.min(1, 2 * tail);
}

/** 'a better' | 'b better' | 'no evidence'. */
export function verdict(aOnly, bOnly, alpha = 0.1) {
  if (aOnly === bOnly) return 'no evidence';
  const p = signTestP(aOnly, bOnly);
  if (p >= alpha) return 'no evidence';
  return aOnly > bOnly ? 'a better' : 'b better';
}

export function parseArgs(argv) {
  const args = { alpha: 0.1, files: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--a') args.a = argv[++i];
    else if (arg === '--b') args.b = argv[++i];
    else if (arg === '--alpha') args.alpha = Number(argv[++i]);
    else if (arg.startsWith('--')) throw new Error(`Unknown option ${arg}`);
    else args.files.push(arg);
  }
  if (!args.a || !args.b) throw new Error('Both --a <label> and --b <label> are required.');
  if (args.a === args.b) throw new Error('--a and --b must differ.');
  if (!(args.alpha > 0 && args.alpha < 1)) throw new Error('--alpha must be between 0 and 1.');
  if (args.files.length === 0) throw new Error('Give at least one report file or run directory.');
  return args;
}

export function summarize(cases, labelA, labelB, alpha) {
  const p = pair(cases);
  const net = p.aOnly.length - p.bOnly.length;
  return {
    ...p,
    net,
    netPoints: p.paired ? (net / p.paired) * 100 : 0,
    pValue: signTestP(p.aOnly.length, p.bOnly.length),
    verdict: verdict(p.aOnly.length, p.bOnly.length, alpha),
    labelA,
    labelB,
    alpha,
  };
}

export function formatReport(summary, cases) {
  const { labelA: la, labelB: lb } = summary;
  const lines = [
    `Compare a=${la} b=${lb}`,
    `paired cases: ${summary.paired}`,
    `both pass: ${summary.bothPass.length}`,
    `both fail: ${summary.bothFail.length}`,
    `a only: ${summary.aOnly.length}`,
    `b only: ${summary.bOnly.length}`,
    `ties: ${summary.ties.length}`,
    `net (a - b): ${summary.net} items, ${summary.netPoints.toFixed(1)} points`,
    `sign test p (two-sided, ties excluded): ${summary.pValue.toPrecision(4)}`,
    `verdict (alpha ${summary.alpha}): ${summary.verdict}`,
  ];
  const ids = [...summary.aOnly, ...summary.bOnly, ...summary.ties];
  lines.push('', 'discordant and tie cases (for --case):', ids.join(','));
  if (ids.length) {
    lines.push('', `per-case passes (a=${la}, b=${lb}):`);
    const tag = (id) => (summary.aOnly.includes(id) ? 'a-only' : summary.bOnly.includes(id) ? 'b-only' : 'tie');
    for (const id of ids) {
      const { a, b } = cases.get(id);
      lines.push(`  ${id}  a ${a.passes}/${a.runs}  b ${b.passes}/${b.runs}  ${tag(id)}`);
    }
  }
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rows = args.files.flatMap(readRows);
  const cases = groupResults(rows, args.a, args.b);
  const summary = summarize(cases, args.a, args.b, args.alpha);
  const warning = cacheWarning(rows, args.a, args.b);
  if (warning) console.log(`${warning}\n`);
  console.log(formatReport(summary, cases));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
