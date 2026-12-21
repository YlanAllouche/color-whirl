import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

// Track only the benchmark browser. Machine-wide VRAM includes other tracks.
async function snapshot(session) {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const gpu = processInfo.find(p => p.type.toLowerCase() === 'gpu');
  const rss = await Promise.all(processInfo.map(async ({ id }) => {
    const status = await readFile(`/proc/${id}/status`, 'utf8').catch(() => '');
    return Number(status.match(/VmRSS:\s+(\d+)/)?.[1] ?? 0);
  }));
  let gpuMiB = null;
  if (gpu) {
    const result = await promisify(execFile)('nvidia-smi', ['pmon', '-s', 'm', '-c', '1'], { timeout: 3000 }).catch(() => null);
    const row = result?.stdout.split('\n').map(line => line.trim().split(/\s+/)).find(cols => Number(cols[1]) === gpu.id);
    if (row && Number.isFinite(Number(row[3]))) gpuMiB = Number(row[3]);
  }
  return { rssMiB: Math.round(rss.reduce((a, b) => a + b, 0) / 1024), gpuMiB };
}

export async function measureMemory(browser, render) {
  if (process.platform !== 'linux') return render();
  const session = await browser.target().createCDPSession();
  let timer, pending;
  try {
    const baseline = await snapshot(session);
    const samples = [baseline];
    const sample = async () => {
      samples.push(await snapshot(session));
      timer = setTimeout(() => { pending = sample(); }, 500);
    };
    pending = sample();
    const result = await render();
    await pending;
    const peak = key => Math.max(...samples.map(s => s[key])) || null;
    result.memory = { baseline, samples: samples.length, peak: { rssMiB: peak('rssMiB'), gpuMiB: peak('gpuMiB') } };
    return result;
  } finally {
    await pending;
    clearTimeout(timer);
    await session.detach();
  }
}
