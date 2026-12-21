import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileSpine, verifyDiagram } from './compile.mjs';
import { count, flush, init, span } from './profile.mjs';

const renderer = fileURLToPath(new URL('./render.mjs', import.meta.url));

// Stage every candidate in isolation. Only the bytes actually inspected may be delivered.
export function deliver(
  spec,
  output,
  { source, render = (input) => spawnSync(process.execPath, [renderer, input], { encoding: 'utf8' }) } = {},
) {
  const target = path.resolve(output);
  if (!target.endsWith('.drawio')) throw new Error('Output must end in .drawio');
  const dir = mkdtempSync(path.join(path.dirname(target), '.diagram-stage-'));
  const base = path.join(dir, 'diagram');
  let inspected;
  let preserveStage = false;
  try {
    const inspect = (xml) => {
      for (const ext of ['.drawio', '.png', '.svg', '.render.json']) rmSync(base + ext, { force: true });
      writeFileSync(base + '.drawio', xml);
      count('render');
      const run = span('render', () => render(base + '.drawio'));
      if (run.status !== 0) {
        const error = new Error(
          run.status === 3
            ? 'Renderer unavailable. Existing outputs were preserved. For XML-only output use node scripts/compile.mjs <spec.json> <diagram.drawio>.'
            : `Renderer failed: ${run.stderr || run.error || run.status}`,
        );
        error.exitCode = run.status === 3 ? 3 : 1;
        throw error;
      }
      if (!existsSync(base + '.png')) throw new Error('Renderer produced no PNG.');
      const actual = readFileSync(base + '.drawio', 'utf8');
      if (actual !== xml) throw new Error('Renderer changed the staged drawing.');
      if ((actual.match(/<diagram\b/g) || []).length > 1) throw new Error('Delivery supports one page only.');
      const metrics = existsSync(base + '.render.json')
        ? JSON.parse(readFileSync(base + '.render.json', 'utf8'))
        : undefined;
      inspected = { xml: actual, render: metrics };
      return inspected;
    };
    const result = span('compileSpine', () => compileSpine(spec, { source, inspect }));
    if (!inspected || result.xml !== inspected.xml) throw new Error('The accepted drawing was not inspected.');
    const report = span('finalVerify', () => verifyDiagram(spec, inspected.xml, inspected.render, { source }));
    if (!report.ok) throw new Error('Final verification failed: ' + report.errors.join('\n'));
    writeFileSync(
      base + '.report.json',
      JSON.stringify(
        {
          ...report,
          coverage: inspected.render
            ? 'XML and viewer metrics'
            : 'XML only; PNG has no viewer metrics; visual review required',
        },
        null,
        2,
      ) + '\n',
    );
    const stem = target.slice(0, -7);
    const extensions = ['.drawio', '.png', '.svg', '.render.json', '.report.json'];
    for (const ext of extensions) {
      try {
        if (!lstatSync(stem + ext).isFile()) throw new Error('Refusing to replace non-file: ' + stem + ext);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    const backups = [];
    const installed = [];
    try {
      for (const ext of extensions) {
        const dest = stem + ext;
        if (existsSync(dest)) {
          renameSync(dest, path.join(dir, 'backup' + ext));
          backups.push(ext);
        }
      }
      for (const ext of extensions)
        if (existsSync(base + ext)) {
          renameSync(base + ext, stem + ext);
          installed.push(ext);
        }
    } catch (error) {
      for (const ext of installed) rmSync(stem + ext, { force: true });
      try {
        for (const ext of backups) renameSync(path.join(dir, 'backup' + ext), stem + ext);
      } catch (restoreError) {
        preserveStage = true;
        throw new Error(`Delivery rollback failed; backups retained at ${dir}: ${restoreError.message}`);
      }
      throw error;
    }
    return report;
  } finally {
    if (!preserveStage) rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    init();
    const args = process.argv.slice(2);
    if (args.length !== 2 && !(args.length === 4 && args[2] === '--source'))
      throw new Error('Usage: node scripts/deliver.mjs spec.json diagram.drawio [--source scenario.md]');
    const spec = JSON.parse(readFileSync(args[0], 'utf8'));
    const source = args[3] && readFileSync(args[3], 'utf8');
    const report = deliver(spec, args[1], { source });
    const stem = path.resolve(args[1]).slice(0, -7);
    console.log(
      report.rendered
        ? 'Delivered XML, PNG and viewer verification report.'
        : 'Delivered XML and PNG; XML-only verification, visual review required.',
    );
    flush({ files: ['.drawio', '.png', '.svg', '.render.json', '.report.json'].map((ext) => stem + ext) });
  } catch (error) {
    console.error(error.message);
    process.exitCode = error.exitCode || 1;
  }
}
