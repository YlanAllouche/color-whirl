import { mkdtemp, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import { createServer } from 'vite';
import { contactSheet } from './sheet.mjs';
import { finishes, spec } from './fixture.mjs';

const exportStudy = process.argv.includes('--export-study');
const previewStudy = process.argv.includes('--preview-study');
if (previewStudy && exportStudy) throw new Error('Choose one study');
const budget = process.env.SAMPLES ? Number(process.env.SAMPLES) : undefined;
if ((exportStudy || previewStudy) && budget !== undefined) throw new Error('Studies use fixed sample counts');
if (budget !== undefined && (!Number.isInteger(budget) || budget < 4 || budget > 48)) {
  throw new Error('SAMPLES must be an integer from 4 to 48');
}
const output = await mkdtemp(join(tmpdir(), 'colorwhirl-rendering-'));
console.log(output);
const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false, cacheDir: 'node_modules/.vite-benchmark',
  // Core is a linked workspace package. Rebuild its prebundle after each CLI build.
  optimizeDeps: { force: true, include: ['three', 'three-gpu-pathtracer', '@wallpaper-maker/core', '@wallpaper-maker/core/hybrid-trace'],
    exclude: ['three-mesh-bvh/src/workers/GenerateMeshBVHWorker.js'] },
  server: { host: '127.0.0.1', port: 5178, strictPort: true, hmr: false, watch: null }
});
let browser;
try {
  await server.listen();
  const args = process.env.RENDER_GL === 'x11'
    ? ['--enable-gpu', '--use-angle=gl', '--ozone-platform=x11']
    : ['--enable-gpu', '--enable-unsafe-swiftshader'];
  if ((exportStudy || previewStudy) && process.env.RENDER_GL === 'disabled') args.push('--disable-webgl');
  browser = await puppeteer.launch({ headless: 'new', protocolTimeout: 300000, args: ['--no-sandbox', ...args] });
  const report = { spec, args, cpu: cpus()[0].model, browser: await browser.version(), results: [] };
  if (previewStudy) {
    const { preview } = await import('./preview-study.mjs');
    await preview(browser, output, report);
  } else if (exportStudy) {
    const { study } = await import('./study.mjs');
    await study(browser, output, report);
  } else {
    await compare(browser, report);
  }
} finally {
  await browser?.close();
  await server.close();
}

async function compare(browser, report) {
  for (const name of Object.keys(finishes)) {
    for (const mode of ['raster', 'hybrid', 'path']) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      const row = { name, mode };
      try {
        await page.goto('http://127.0.0.1:5178/benchmark/index.html');
        const { png, ...result } = await page.evaluate(async (...args) => {
          const { capture } = await import('/benchmark/render.mjs');
          return capture(...args);
        }, name, mode, budget);
        if (errors.length) throw new Error(errors.join('\n'));
        Object.assign(row, result);
        if (png) {
          row.file = `${name}-${mode}.png`;
          await writeFile(join(output, row.file), Buffer.from(png.split(',')[1], 'base64'));
        }
      } catch (error) {
        row.error = [...new Set([error.message, ...errors])].join('\n');
        process.exitCode = 1;
      } finally {
        await page.close();
      }
      console.log(row);
      report.results.push(row);
      await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
    }
  }
  if (!report.results.some(row => row.file)) process.exitCode = 1;
  await contactSheet(browser, output, report);
}
