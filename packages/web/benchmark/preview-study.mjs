import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collect, checkpoints, samplers, seeds } from './study.mjs';
import { regions, variance } from './metrics.mjs';

const base = { name: 'diffuse', tiled: true, extra: 2, checkpoints };
const jobs = [];
// Rotate order so each sampler goes first once.
for (const [i, noiseSeed] of seeds.entries()) {
  for (let j = 0; j < samplers.length; j++) {
    jobs.push({ ...base, noiseSeed, sampler: samplers[(i + j) % samplers.length] });
  }
}
for (const sampler of ['preview', 'pcg']) {
  const job = { ...base, sampler, noiseSeed: seeds[0] };
  jobs.push({ ...job, replay: true }, { ...job, name: 'glass' }, { ...job, name: 'mirror' });
}
// Separate seed, full-frame updates for speed. A comparator, not ground truth.
jobs.push({ ...base, tiled: false, sampler: 'pcg', noiseSeed: 24371, checkpoints: [256] });

export async function preview(browser, output, report) {
  if (!await collect(browser, output, report, jobs)) return;
  const reference = report.results.at(-1).frames[0].patches;
  report.convergence = [];
  for (const sampler of samplers) {
    const rows = report.results.filter(r => r.name === 'diffuse' && r.tiled && r.sampler === sampler);
    const runs = rows.filter(r => !r.replay);
    const replay = rows.find(r => r.replay);
    for (const [i, samples] of checkpoints.entries()) {
      const frames = runs.map(r => r.frames[i]);
      const medianMs = frames.map(f => f.traceMs).sort((a, b) => a - b)[1];
      const item = { sampler, samples, medianMs };
      if (replay) {
        const png = file => readFile(join(output, file));
        item.repeatMatches = (await png(frames[0].file)).equals(await png(replay.frames[i].file));
      }
      for (const label of Object.keys(regions.diffuse)) {
        const patches = frames.map(f => f.patches[label]);
        item[label] = variance(patches.map(p => p.luminance));
        item[label + 'Delta'] = patches.reduce((sum, p) => sum + p.mean, 0) / patches.length - reference[label].mean;
      }
      report.convergence.push(item);
    }
  }
  for (const row of report.results) {
    for (const frame of row.frames) {
      for (const patch of Object.values(frame.patches)) delete patch.luminance;
    }
  }
  console.table(report.convergence);
  await writeFile(join(output, 'index.html'), comparison(report));
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
}

export function comparison({ results }) {
  const columns = [['diffuse', 1], ['diffuse', 8], ['diffuse', 48], ['glass', 48], ['mirror', 48]];
  const cell = (sampler, name, samples) => {
    const row = results.find(r => r.name === name && r.sampler === sampler &&
      r.noiseSeed === seeds[0] && !r.replay);
    const { file } = row.frames.find(f => f.samples === samples);
    return `<a href="${file}"><img src="${file}" alt="${sampler}, ${name}, ${samples} samples"></a>`;
  };
  const row = sampler => columns.map(([name, n]) => cell(sampler, name, n)).join('');
  return `<!doctype html><meta charset="utf-8"><title>GPU preview sampling</title>
    <style>
      body{margin:0;padding:24px;background:#121721;color:#f1f4fa;font:600 17px sans-serif}
      main{display:grid;grid-template-columns:90px repeat(5,1fr);gap:12px;align-items:center}
      header{grid-column:1/-1;display:flex;align-items:baseline;justify-content:space-between;font-size:22px;margin-bottom:12px}
      small,a{font:15px monospace;color:#afc3d8}
      img{display:block;width:100%;border-radius:5px}
      footer{margin-top:20px}
    </style>
    <main><header>GPU path preview <small>Seed ${seeds[0]} · 384 × 240</small></header>
      <div></div><div>1 sample</div><div>8 samples</div><div>48 samples</div>
      <div>Glass · 48</div><div>Mirror · 48</div>
      <div>Default</div>${row('preview')}<div>PCG</div>${row('pcg')}
    </main>
    <footer><a href="${results.find(r => r.sampler === 'stable').frames.at(-1).file}">Stable noise · 48</a>
    &nbsp; <a href="${results.at(-1).frames[0].file}">PCG comparison · 256</a></footer>`;
}
