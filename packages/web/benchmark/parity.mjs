// Run separately against the built editor on the research port. Exercise both
// real download paths with the same v1 state, independent of the study scene.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import puppeteer from 'puppeteer';
import { encodeAppStateToBase64Url } from '@wallpaper-maker/core';

const exec = promisify(execFile);
const output = await mkdtemp(join(tmpdir(), 'colorwhirl-parity-'));
console.log(output);
const recipe = JSON.parse(await readFile(new URL('../src/lib/gallery/recipes/Candyfloss.json', import.meta.url)));
const c = { ...recipe, width: 384, height: 240 };
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
try {
  for (const m of ['raster', 'path']) {
    const cfg = encodeAppStateToBase64Url({ v: 1, c, f: 'png', m });
    const page = await browser.newPage();
    await page.setViewport({ width: 1360, height: 820 });
    const client = await page.target().createCDPSession();
    await client.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: output, eventsEnabled: true });
    await page.goto('http://127.0.0.1:5178/?cfg=' + cfg);
    const mode = 'select[aria-label="Render mode"]';
    await page.waitForSelector('.canvas-host canvas');
    await page.waitForFunction((selector, expected) => document.querySelector(selector)?.value === expected, {}, mode, m);
    console.log(m, await page.$eval('.canvas-host canvas', canvas => {
      const gl = canvas.getContext('webgl2');
      const debug = gl?.getExtension('WEBGL_debug_renderer_info');
      return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'Editor backend unavailable';
    }));
    const done = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('PNG download timed out')), 60000);
      client.on('Browser.downloadProgress', event => {
        if (event.state === 'completed') {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
    await Promise.all([page.click('.tool.export'), done]);
    assert.equal(await page.$eval(mode, el => el.value), m);
    const file = (await readdir(output)).find(f => /^wallpaper-.*\.png$/.test(f));
    await rename(join(output, file), join(output, 'editor-' + m + '.png'));
    await page.close();
    await exec(process.execPath, ['packages/cli/dist/index.js', '--config', cfg, '--output', join(output, 'cli-' + m + '.png')]);
  }
} finally {
  await browser.close();
}

// Decode the files before comparing. Encoder metadata and compression differ.
const pixels = {};
for (const file of await readdir(output)) {
  const { stdout: size } = await exec('magick', ['identify', '-format', '%wx%h', join(output, file)]);
  assert.equal(size, c.width + 'x' + c.height);
  const { stdout } = await exec('magick', [join(output, file), '-depth', '8', 'rgb:-'], { encoding: 'buffer' });
  assert.equal(stdout.length, c.width * c.height * 3);
  if (!stdout.some((v, i) => v !== stdout[i % 3])) {
    console.error(file, 'is a solid color. Discard comparisons involving it.');
    process.exitCode = 1;
    continue;
  }
  pixels[file] = stdout;
}
for (const [a, b] of [['editor-raster', 'editor-path'], ['cli-raster', 'cli-path'], ['editor-path', 'cli-path']]) {
  const x = pixels[a + '.png'], y = pixels[b + '.png'];
  if (!x || !y) continue;
  const mae = x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / (255 * x.length);
  console.log(a, b, 'RGB MAE', mae);
}
