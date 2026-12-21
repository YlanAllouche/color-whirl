import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { variance, regions } from './metrics.mjs';

const seeds = [5178, 8093, 12011];
const checkpoints = [1, 8, 48];
const jobs = [];
for (const stableNoise of [true, false]) {
  for (const noiseSeed of seeds) {
    jobs.push({ name: 'diffuse', stableNoise, noiseSeed, extra: 2, checkpoints });
  }
}
for (const extra of [2, 4, 6]) {
  jobs.push({ name: 'glass', stableNoise: false, noiseSeed: seeds[0], extra, checkpoints });
}
jobs.push({ name: 'mirror', stableNoise: false, noiseSeed: seeds[0], extra: 2, checkpoints });

async function run(browser, job) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  try {
    await page.goto('http://127.0.0.1:5178/benchmark/index.html');
    const result = await page.evaluate(async job => {
      const { probe } = await import('/benchmark/probe.mjs');
      return probe(job);
    }, job);
    if (errors.length) throw new Error(errors.join('\n'));
    return result;
  } finally {
    await page.close();
  }
}

export async function study(browser, output, report) {
  report.regions = regions;
  const save = () => writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
  for (const job of jobs) {
    const id = [job.name, job.stableNoise ? 'stable' : 'seeded', job.noiseSeed, job.extra].join('-');
    const result = await run(browser, job);
    console.log(id, result.unsupported ?? result.frames.map(f => Math.round(f.elapsedMs)));
    for (const frame of result.frames ?? []) {
      frame.file = id + '-' + frame.samples + '.png';
      await writeFile(join(output, frame.file), Buffer.from(frame.png.split(',')[1], 'base64'));
      delete frame.png;
    }
    report.results.push({ ...job, ...result });
    await save();
    if (result.unsupported) {
      process.exitCode = 1;
      return;
    }
  }
  report.convergence = [];
  for (const stableNoise of [true, false]) {
    const rows = report.results.filter(r => r.name === 'diffuse' && r.stableNoise === stableNoise);
    for (const [i, samples] of checkpoints.entries()) {
      const item = { stableNoise, samples };
      for (const label of Object.keys(regions.diffuse)) {
        item[label] = variance(rows.map(r => r.frames[i].patches[label].luminance));
      }
      report.convergence.push(item);
    }
  }
  console.table(report.convergence);
  await save();
}
