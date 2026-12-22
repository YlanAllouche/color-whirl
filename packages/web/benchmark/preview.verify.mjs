// Exercise the built editor separately from the deterministic fixture.
// Observe actual programs used by WebGL, without modifying shader code.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer';
import { encodeAppStateToBase64Url } from '@wallpaper-maker/core';

const expected = process.argv[2];
assert.ok(['default', 'pcg'].includes(expected), 'Pass default or pcg to match the build');
const base = process.env.EDITOR_URL || 'http://127.0.0.1:5178';
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-gpu'] });
try {
  for (const look of ['Candyfloss', 'Sorbet']) {
    const recipe = new URL('../src/lib/gallery/recipes/' + look + '.json', import.meta.url);
    const c = JSON.parse(await readFile(recipe, 'utf8'));
    // Exclude PMREM environments, which the tracer cannot sample as equirectangular data.
    c.environment = { ...c.environment, enabled: false };
    const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'path', f: 'png' });
    const page = await browser.newPage();
    await page.setViewport({ width: 860, height: 600 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.evaluateOnNewDocument(() => {
      const proto = WebGL2RenderingContext.prototype;
      const original = proto.useProgram;
      const programs = new WeakMap();
      window.pathPrograms = [];
      proto.useProgram = function (program) {
        original.call(this, program);
        if (!program) return;
        if (!programs.has(program)) {
          const source = this.getAttachedShaders(program).map(s => this.getShaderSource(s)).join('\n');
          programs.set(program, source.match(/#define RANDOM_TYPE (\d+)/)?.[1]);
        }
        const sampler = programs.get(program);
        if (sampler) window.pathPrograms.push(sampler);
      };
    });
    await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.pathPrograms.length >= 12, { timeout: 90000 });
    const programs = await page.evaluate(() => [...new Set(window.pathPrograms)]);
    assert.deepEqual(errors, []);
    assert.deepEqual(programs, [expected === 'pcg' ? '0' : '2']);
    console.log(look, expected, 'path shader verified');
    await page.close();
  }
} finally {
  await browser.close();
}
