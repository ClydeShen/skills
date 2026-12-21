// Opt-in profiler. Active only when init() sees DIAGRAM_PROFILE; otherwise every call is a pass-through.
// Span totals are inclusive: a span nested in another is counted in both.
import { statSync, writeFileSync } from 'node:fs';

let target = null;
let t0 = 0;
const spans = new Map();
const counters = new Map();
const io = { stdoutBytes: 0, stderrBytes: 0 };

export function init(path = process.env.DIAGRAM_PROFILE) {
  if (!path || target) return Boolean(target);
  target = path;
  t0 = performance.now();
  for (const [key, stream] of [
    ['stdoutBytes', process.stdout],
    ['stderrBytes', process.stderr],
  ]) {
    const write = stream.write.bind(stream);
    stream.write = (chunk, ...rest) => {
      io[key] += typeof chunk === 'string' ? Buffer.byteLength(chunk) : (chunk?.length ?? 0);
      return write(chunk, ...rest);
    };
  }
  return true;
}

export function span(name, fn) {
  if (!target) return fn();
  const start = performance.now();
  try {
    return fn();
  } finally {
    const ms = performance.now() - start;
    const s = spans.get(name) ?? { count: 0, totalMs: 0, maxMs: 0 };
    s.count++;
    s.totalMs += ms;
    if (ms > s.maxMs) s.maxMs = ms;
    spans.set(name, s);
  }
}

export function count(name, n = 1) {
  if (target) counters.set(name, (counters.get(name) ?? 0) + n);
}

// extra.files lists output paths; their sizes are recorded. Never throws: profiling must not fail a run.
export function flush(extra = {}) {
  if (!target) return;
  const wallMs = performance.now() - t0;
  const round = (n) => Math.round(n * 10) / 10;
  const files = {};
  for (const file of extra.files ?? []) {
    try {
      files[file] = statSync(file).size;
    } catch {
      /* missing optional output */
    }
  }
  const profile = {
    wallMs: round(wallMs),
    spans: Object.fromEntries(
      [...spans].map(([k, v]) => [k, { count: v.count, totalMs: round(v.totalMs), maxMs: round(v.maxMs) }]),
    ),
    counters: Object.fromEntries(counters),
    io: { ...io, estTokens: Math.ceil((io.stdoutBytes + io.stderrBytes) / 4) },
    files,
  };
  try {
    writeFileSync(target, JSON.stringify(profile, null, 2) + '\n');
  } catch {
    /* ignore */
  }
}
