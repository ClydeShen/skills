import { parentPort, workerData } from 'node:worker_threads';

const { input, setting, grid, port, done } = workerData;
try {
  const { layoutSetting } = await import('./compile.mjs');
  port.postMessage({ result: layoutSetting(input, setting, { grid }) });
} catch (error) {
  port.postMessage({ error: String(error?.message ?? error) });
}
Atomics.add(done, 0, 1);
Atomics.notify(done, 0);
parentPort.close();
