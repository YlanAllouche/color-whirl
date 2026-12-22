import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { measureMemory } from './memory.mjs';
import { variance, regions } from './metrics.mjs';

export const seeds = [5178, 8093, 12011];
export const checkpoints = [1, 8, 48];
export const samplers = ['stable', 'preview', 'pcg'];
const jobs = [];
for (const sampler of samplers) {
  for (const noiseSeed of seeds) {
    jobs.push({ name: 'diffuse', sampler, noiseSeed, extra: 2, checkpoints });
  }
}
const glass = { name: 'glass', sampler: 'pcg', noiseSeed: seeds[0], extra: 2, checkpoints };
jobs.push({ ...glass, sampler: 'preview' });
// Rotate the order so each depth gets a turn first and last.
for (const [i, noiseSeed] of seeds.entries()) {
  for (let j = 0; j < 3; j++) jobs.push({ ...glass, noiseSeed, extra: [2, 4, 6][(i + j) % 3] });
}
jobs.push({ ...glass, name: 'mirror' });
const full = { ...glass, scale: 5, extra: 4, checkpoints: [48] };
jobs.push({ ...full, cancel: true }, full);

async function run(browser, job) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  try {
    await page.goto('http://127.0.0.1:5178/benchmark/index.html');
    const render = () => page.evaluate(async job => {
      const { probe } = await import('/benchmark/probe.mjs');
      return probe(job);
    }, job);
    const result = job.scale && !job.cancel ? await measureMemory(browser, render) : await render();
    if (errors.length) throw new Error(errors.join('\n'));
    return result;
  } finally {
    await page.close();
  }
}

export async function collect(browser, output, report, jobs) {
  report.regions = regions;
  const save = () => writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
  for (const job of jobs) {
    const id = [job.name, job.sampler, job.noiseSeed, job.extra, job.scale ?? 1, job.cancel ? 'cancel' : job.replay ? 'replay' : 'render'].join('-');
    let result;
    try {
      result = await run(browser, job);
      if (!result.unsupported && report.results.length && result.backend !== report.results[0].backend) {
        throw new Error('WebGL backend changed mid-study');
      }
    } catch (error) {
      report.results.push({ ...job, error: error.message });
      await save();
      throw error;
    }
    console.log(id, result.unsupported ?? result.frames.map(f => Math.round(f.elapsedMs)));
    for (const frame of result.frames ?? []) {
      frame.file = id + '-' + frame.samples + '.png';
      const buffer = Buffer.from(frame.png.split(',')[1], 'base64');
      if (buffer.readUInt32BE(16) !== result.width || buffer.readUInt32BE(20) !== result.height) {
        throw new Error('PNG size mismatch');
      }
      frame.pngBytes = buffer.length;
      await writeFile(join(output, frame.file), buffer);
      delete frame.png;
    }
    report.results.push({ ...job, ...result });
    await save();
    if (result.unsupported) {
      process.exitCode = 1;
      return false;
    }
  }
  return true;
}

export async function study(browser, output, report) {
  if (!await collect(browser, output, report, jobs)) return;
  report.convergence = [];
  for (const sampler of samplers) {
    const rows = report.results.filter(r => r.name === 'diffuse' && r.sampler === sampler);
    for (const [i, samples] of checkpoints.entries()) {
      const item = { sampler, samples };
      for (const label of Object.keys(regions.diffuse)) {
        item[label] = variance(rows.map(r => r.frames[i].patches[label].luminance));
      }
      report.convergence.push(item);
    }
  }
  for (const row of report.results) {
    for (const frame of row.frames) {
      for (const patch of Object.values(frame.patches)) delete patch.luminance;
    }
  }
  report.transmission = [2, 4, 6].map(extra => {
    const rows = report.results.filter(r => r.name === 'glass' && r.sampler === 'pcg' && !r.scale && r.extra === extra);
    const final = rows.map(r => r.frames.at(-1));
    return {
      extra,
      medianTraceMs: final.map(f => f.traceMs).sort((a, b) => a - b)[1],
      overlapMean: final.reduce((sum, f) => sum + f.patches.overlap.mean, 0) / final.length
    };
  });
  console.table(report.convergence);
  console.table(report.transmission);
  await writeFile(join(output, 'index.html'), comparison(report));
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
}

// Keep the lossless files at their original size behind the thumbnail links.
export function comparison({ results }) {
  const cell = (name, sampler, samples, extra, label) => {
    const row = results.find(r => !r.scale && r.name === name && r.sampler === sampler &&
      r.extra === extra && r.noiseSeed === seeds[0]);
    const { file } = row.frames.find(f => f.samples === samples);
    return `<a href="${file}"><img src="${file}" alt="${name}, ${sampler}, ${samples} samples, +${extra} transmission">${label}</a>`;
  };
  const series = sampler => checkpoints.map(n => cell('diffuse', sampler, n, 2, n + ' spp')).join('');
  const fullFile = results.find(r => r.scale && !r.cancel).frames[0].file;
  return `<!doctype html><meta charset="utf-8"><title>Path export study</title>
    <style>
      body { margin:0; padding:24px; background:#121721; color:#f1f4fa; font:600 17px sans-serif }
      main { display:grid; grid-template-columns:repeat(3,1fr); gap:10px 12px; max-width:1176px; margin:auto }
      header { grid-column:1/-1; display:flex; align-items:baseline; justify-content:space-between }
      a,span { font:14px monospace; color:#afc3d8; text-decoration:none }
      a:hover { color:white }
      img { display:block; width:100%; border-radius:5px; margin-bottom:6px }
      header:not(:first-child) { margin-top:8px }
    </style>
    <main>
      <header>Preview sampler <span>Seed ${seeds[0]} · 384 × 240</span></header>${series('preview')}
      <header>PCG sampler <span>Same camera and lighting</span></header>${series('pcg')}
      <header>Transmission and reflection <a href="${fullFile}">PCG · 48 spp · full PNG ↗</a></header>
      ${cell('glass', 'pcg', 48, 2, 'Glass · +2 bounces')}
      ${cell('glass', 'pcg', 48, 6, 'Glass · +6 bounces')}
      ${cell('mirror', 'pcg', 48, 2, 'Mirror · red side card')}
    </main>`;
}
