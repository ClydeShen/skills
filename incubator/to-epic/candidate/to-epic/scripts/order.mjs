#!/usr/bin/env node
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STATES = ['open', 'in-progress', 'closed'];
const START = '<!-- to-epic:start -->';
const END = '<!-- to-epic:end -->';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

function links(id, field, noun, list) {
  const found = new Map();
  for (const link of list) {
    if (!isText(link?.id)) throw new Error(`${id}: each ${field} entry needs a text id`);
    if (found.has(link.id)) throw new Error(`${id}: duplicate ${noun} ${link.id}`);
    if (link.reason !== undefined && link.reason !== null && typeof link.reason !== 'string')
      throw new Error(`${id}: the reason for ${link.id} must be text`);
    found.set(link.id, link.reason?.trim() || null);
  }
  return found;
}

export function parse(input) {
  if (!Array.isArray(input?.tickets) || input.tickets.length === 0) throw new Error('tickets must be a non-empty list');
  const tickets = new Map();
  for (const raw of input.tickets) {
    if (!isText(raw?.id)) throw new Error('each ticket needs a text id');
    const {
      id,
      title,
      state,
      blockedBy = [],
      after = [],
      conflicts = [],
      priority = null,
      alone = false,
      external = false,
    } = raw;
    if (tickets.has(id)) throw new Error(`duplicate ticket: ${id}`);
    if (!isText(title)) throw new Error(`${id}: title must be text`);
    if (!STATES.includes(state)) throw new Error(`${id}: state must be one of ${STATES.join(', ')}`);
    if (priority !== null && !Number.isFinite(priority)) throw new Error(`${id}: priority must be a number`);
    if (typeof alone !== 'boolean' || typeof external !== 'boolean')
      throw new Error(`${id}: alone and external must be true or false`);
    if (!Array.isArray(blockedBy) || !Array.isArray(after) || !Array.isArray(conflicts))
      throw new Error(`${id}: blockedBy, after and conflicts must be lists`);
    const blockers = links(id, 'blockedBy', 'blocker', blockedBy);
    const suggested = links(id, 'after', 'suggested order', after);
    for (const other of suggested.keys())
      if (blockers.has(other)) throw new Error(`${id}: ${other} cannot be both in blockedBy and in after`);
    tickets.set(id, {
      id,
      title,
      state,
      blockers,
      suggested,
      conflicts: new Set(conflicts),
      priority,
      alone,
      external,
    });
  }
  for (const ticket of tickets.values()) {
    if (ticket.suggested.has(ticket.id)) throw new Error(`${ticket.id}: a ticket cannot come after itself`);
    for (const id of [...ticket.blockers.keys(), ...ticket.suggested.keys(), ...ticket.conflicts])
      if (!tickets.has(id)) throw new Error(`${ticket.id}: unknown ticket ${id}`);
    if (ticket.conflicts.has(ticket.id)) throw new Error(`${ticket.id}: a ticket cannot conflict with itself`);
    for (const id of ticket.conflicts) tickets.get(id).conflicts.add(ticket.id);
  }
  return tickets;
}

const openBlockers = (tickets, ticket) =>
  [...ticket.blockers.keys()].filter((id) => tickets.get(id).state !== 'closed');

function reach(start, next) {
  const seen = new Set();
  const queue = [...next(start)];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...next(id));
  }
  return seen;
}

export function plan(tickets) {
  const upstream = new Map();
  for (const ticket of tickets.values()) {
    if (ticket.state === 'closed') continue;
    upstream.set(
      ticket.id,
      reach(ticket.id, (id) => openBlockers(tickets, tickets.get(id))),
    );
  }
  const looped = new Set([...upstream].filter(([id, ids]) => ids.has(id)).map(([id]) => id));
  const loops = [];
  const grouped = new Set();
  for (const id of looped) {
    if (grouped.has(id)) continue;
    const loop = [...looped].filter(
      (other) => other === id || (upstream.get(id).has(other) && upstream.get(other).has(id)),
    );
    for (const member of loop) grouped.add(member);
    loops.push(loop);
  }

  // A blocker, or work suggested to come first, is at least as urgent as the work after it.
  const urgency = new Map([...upstream.keys()].map((id) => [id, tickets.get(id).priority ?? Infinity]));
  const before = (id) =>
    reach(id, (other) =>
      [...tickets.get(other).blockers.keys(), ...tickets.get(other).suggested.keys()].filter((next) =>
        upstream.has(next),
      ),
    );
  for (const id of upstream.keys()) {
    const own = tickets.get(id).priority ?? Infinity;
    for (const earlier of before(id)) urgency.set(earlier, Math.min(urgency.get(earlier), own));
  }

  const position = new Map([...tickets.keys()].map((id, index) => [id, index]));
  const running = (ticket) => (ticket.state === 'in-progress' ? 0 : 1);
  const compare = (a, b) => {
    if (running(a) !== running(b)) return running(a) - running(b);
    const [first, second] = [urgency.get(a.id), urgency.get(b.id)];
    return first === second ? position.get(a.id) - position.get(b.id) : first - second;
  };
  const clash = (a, b) => a.alone || b.alone || a.conflicts.has(b.id);

  const done = new Set([...tickets.values()].filter(({ state }) => state === 'closed').map(({ id }) => id));
  let remaining = [...tickets.values()].filter(({ state, external }) => state !== 'closed' && !external);
  const inProgress = remaining.filter(({ state }) => state === 'in-progress');
  const outsideRunning = [...tickets.values()].filter(({ state, external }) => external && state === 'in-progress');
  const steps = [];
  while (remaining.length) {
    const available = remaining.filter(({ blockers }) => [...blockers.keys()].every((id) => done.has(id)));
    const stillRunning = remaining.filter(({ state }) => state === 'in-progress');
    const step = [];
    // A suggested order never blocks. It decides which ticket goes first when two cannot run together.
    const early = (ticket) => ([...ticket.suggested.keys()].every((id) => done.has(id)) ? 0 : 1);
    for (const ticket of available.sort((a, b) => early(a) - early(b) || compare(a, b))) {
      const free = [...outsideRunning, ...stillRunning, ...step].every(
        (other) => other === ticket || !clash(ticket, other),
      );
      if (ticket.state === 'in-progress' || free) step.push(ticket);
    }
    if (step.length === 0) break;
    steps.push(step.map(({ id }) => id));
    for (const { id } of step) done.add(id);
    remaining = remaining.filter((ticket) => !step.includes(ticket));
  }

  const unscheduled = remaining.map(({ id }) => {
    const path = [id, ...upstream.get(id)];
    if (path.some((other) => looped.has(other))) return { id, cause: 'loop' };
    const outside = path.filter((other) => tickets.get(other).external);
    if (outside.length) return { id, cause: 'external', waitsFor: outside };
    const waiting = path.map((other) => tickets.get(other)).filter(({ state }) => state === 'open');
    const clashes = outsideRunning.filter((other) => waiting.some((ticket) => clash(ticket, other)));
    if (clashes.length) return { id, cause: 'external-conflict', waitsFor: clashes.map((other) => other.id) };
    return { id, cause: 'running' };
  });
  const warnings = [];
  for (const ticket of inProgress) {
    const blockers = openBlockers(tickets, ticket);
    if (blockers.length)
      warnings.push(`${ticket.id} is in progress, but these blockers are open: ${blockers.join(', ')}.`);
  }
  for (const [index, ticket] of inProgress.entries())
    for (const other of [...inProgress.slice(index + 1), ...outsideRunning])
      if (clash(ticket, other))
        warnings.push(`${ticket.id} and ${other.id} are in progress but should not run together.`);
  return { loops, steps, unscheduled, warnings };
}

const entities = { '#': '#35;', '&': '#amp;', '"': '#quot;', '<': '#lt;', '>': '#gt;', '`': '#96;' };
const label = (text) => text.replace(/\s+/g, ' ').replace(/[#&"<>`]/g, (char) => entities[char]);
const cell = (text) =>
  text.replace(/\s+/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

function diagram(tickets, { steps, unscheduled }) {
  const node = new Map([...tickets.keys()].map((id, index) => [id, `n${index}`]));
  const of = (match) => [...tickets.values()].filter(match).map(({ id }) => id);
  const groups = [
    ['Done', of(({ state, external }) => state === 'closed' && !external)],
    ...steps.map((ids, index) => [`Step ${index + 1}`, ids]),
    ['Not scheduled', unscheduled.map(({ id }) => id)],
    ['Outside this epic', of(({ external }) => external)],
  ].filter(([, ids]) => ids.length);
  const lines = ['flowchart TD'];
  for (const [index, [name, ids]] of groups.entries()) {
    lines.push(`    subgraph g${index}["${name}"]`);
    for (const id of ids) lines.push(`        ${node.get(id)}["${label(`${id} ${tickets.get(id).title}`)}"]`);
    lines.push('    end');
  }
  for (const ticket of tickets.values()) {
    for (const id of ticket.blockers.keys()) lines.push(`    ${node.get(id)} ==> ${node.get(ticket.id)}`);
    for (const id of ticket.suggested.keys()) lines.push(`    ${node.get(id)} -.-> ${node.get(ticket.id)}`);
  }
  const color = ({ id, state }) => {
    if (state === 'closed') return 'done';
    if (state === 'in-progress') return 'progress';
    return steps[0]?.includes(id) ? 'ready' : 'waiting';
  };
  const colors = { done: '#2f9e44', progress: '#f08c00', ready: '#1971c2', waiting: '#495057' };
  for (const [name, fill] of Object.entries(colors)) {
    const ids = of((ticket) => color(ticket) === name);
    if (ids.length === 0) continue;
    lines.push(`    classDef ${name} fill:${fill},stroke:${fill},color:#fff`);
    lines.push(`    class ${ids.map((id) => node.get(id)).join(',')} ${name}`);
  }
  return lines.join('\n');
}

export function render(tickets, result) {
  const { loops, steps, unscheduled, warnings } = result;
  const show = (ids) => ids.map(cell).join(', ');
  const lines = [
    START,
    '',
    '## Order',
    '',
    'This section is calculated, and the next update replaces it. Change dependencies and priorities in the tracker. If the tracker has no priority field, use `## Priority` in this epic.',
    '',
    'The order uses only the dependencies and conflicts that were known at the time. Check the live state, including work outside this epic, before you start a ticket.',
    '',
  ];
  if (steps.length) {
    lines.push('| Step | Tickets without a known block or conflict |', '| --- | --- |');
    for (const [index, ids] of steps.entries()) lines.push(`| ${index + 1} | ${show(ids)} |`);
  } else {
    lines.push(unscheduled.length ? 'No open ticket can be scheduled.' : 'All tickets are closed.');
  }

  const causes = {
    loop: () => 'is in a dependency loop or waits for one',
    external: ({ waitsFor }) => `waits for work outside this epic: ${show(waitsFor)}`,
    'external-conflict': ({ waitsFor }) =>
      `waits because it, or a ticket that it needs, conflicts with work in progress outside this epic: ${show(waitsFor)}`,
    running: () => 'cannot start because work in progress is blocked, or waits for a ticket that cannot start',
  };
  const problems = [
    ...loops.map((ids) => `Dependency loop: ${show(ids)}.`),
    ...unscheduled.map((item) => `${cell(item.id)} ${causes[item.cause](item)}.`),
    ...warnings.map(cell),
  ];
  if (problems.length) lines.push('', '## Needs attention', '', ...problems.map((text) => `- ${text}`));

  const apart = [];
  for (const ticket of tickets.values()) {
    if (ticket.state === 'closed') continue;
    if (ticket.alone) apart.push(`- ${cell(ticket.id)}: run alone`);
    for (const id of ticket.conflicts) {
      const other = tickets.get(id);
      if (ticket.id < id && other.state !== 'closed' && !(ticket.external && other.external))
        apart.push(`- ${cell(ticket.id)} and ${cell(id)}`);
    }
  }
  if (apart.length) lines.push('', '## Do not run together', '', ...apart);

  const row =
    (id, kind) =>
    ([other, reason]) =>
      `| ${cell(id)} | ${cell(other)} | ${kind} | ${cell(reason ?? 'Not recorded')} |`;
  const dependencies = [...tickets.values()].flatMap(({ id, blockers, suggested }) => [
    ...[...blockers].map(row(id, 'blocks')),
    ...[...suggested].map(row(id, 'suggested order')),
  ]);
  if (dependencies.length)
    lines.push(
      '',
      '## Dependencies',
      '',
      '| Ticket | After | Kind | Reason |',
      '| --- | --- | --- | --- |',
      ...dependencies,
    );

  lines.push(
    '',
    '## Progress',
    '',
    '```mermaid',
    diagram(tickets, result),
    '```',
    '',
    'Green: closed. Orange: in progress. Blue: first open work in this order. Gray: later, waiting or outside this epic. A solid arrow points from a blocker to the ticket that waits for it. A dashed arrow is a suggested order: the later ticket can start in parallel, as its reason says.',
    '',
    END,
  );
  return `${lines.join('\n')}\n`;
}

function main(file) {
  if (!file) {
    process.stderr.write('usage: node order.mjs <tickets.json>\n');
    return 2;
  }
  try {
    const tickets = parse(JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')));
    const result = plan(tickets);
    process.stdout.write(render(tickets, result));
    return result.loops.length || result.unscheduled.some(({ cause }) => cause === 'running') ? 1 : 0;
  } catch (error) {
    process.stderr.write(`order: ${error.message}\n`);
    return 2;
  }
}

// Installers may link the package, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  process.exitCode = main(process.argv[2]);
