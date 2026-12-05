#!/usr/bin/env node
import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const COLUMNS = ['ts', 'phase', 'decision', 'why', 'evidence', 'result'];
const FORMULA_START = /^[=+\-@]/;

const toCell = (value) => {
  const cell = String(value)
    .replace(/[\t\r\n]+/g, ' ')
    .trim();
  return FORMULA_START.test(cell) ? `'${cell}` : cell;
};
const toRow = (cells) => `${cells.map(toCell).join('\t')}\n`;

const [task, ...entry] = process.argv.slice(2);
if (!/^[a-z0-9][a-z0-9-]*$/.test(task ?? '') || entry.length !== COLUMNS.length - 1) {
  console.error(`usage: node decision-trail.mjs <task-slug> ${COLUMNS.slice(1).join(' ')}`);
  process.exit(2);
}

const log = join('.audit', `${task}.tsv`);
mkdirSync('.audit', { recursive: true });
if (!existsSync(log)) appendFileSync(log, `${COLUMNS.join('\t')}\n`);
appendFileSync(log, toRow([new Date().toISOString(), ...entry]));
console.log(log);
