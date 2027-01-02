// Observe programs actually used by the built editor. A selected mode or
// visible canvas alone can also be the result of a silent Raster fallback.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import { encodeAppStateToBase64Url } from '@wallpaper-maker/core';

const expected = process.argv[2];
assert.ok(['default', 'pcg'].includes(expected), 'Pass default or pcg to match the build');
const base = process.env.EDITOR_URL || 'http://127.0.0.1:5178';
const capture = process.env.PATH_CAPTURE;
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-gpu'] });
try {
  for (const [look, style] of [
    ['Candyfloss', 'studio'], ['Candyfloss', 'off'], ['Candyfloss', 'gradient'], ['Sorbet', 'off']
  ]) {
    const recipe = new URL('../src/lib/gallery/recipes/' + look + '.json', import.meta.url);
    const c = JSON.parse(await readFile(recipe, 'utf8'));
    if (style === 'off') c.environment.enabled = false;
    if (style === 'gradient') c.environment.style = 'gradient';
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
        if (sampler) {
          window.pathPrograms.push(sampler);
          window.pathContext = this;
          window.pathProgram = program;
        }
      };
      const log = console.error;
      console.error = (...args) => {
        window.previewError = args.map(a => a?.stack ?? String(a)).join(' ');
        log(...args);
      };
    });
    await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(n => window.previewError || window.pathPrograms.length >= n,
      { timeout: 120000 }, capture ? 48 * 9 : 12);
    if (capture) {
      // One low-resolution draw can precede the 3 × 3 tiles per sample.
      // Wait for the last tile to be presented before taking a screenshot.
      await page.evaluate(async () => {
        let count = 0;
        while (count !== window.pathPrograms.length) {
          count = window.pathPrograms.length;
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        }
      });
    }
    const info = await page.evaluate(() => {
      const gl = window.pathContext ?? document.querySelector('.canvas-host canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const backend = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      const program = window.pathProgram;
      return {
        backend, error: window.previewError, programs: [...new Set(window.pathPrograms)],
        intensity: program && gl.getUniform(program, gl.getUniformLocation(program, 'environmentIntensity'))
      };
    });
    console.log(look, style, expected, info);
    if (capture) await (await page.$('.canvas-host canvas')).screenshot({ path: join(capture, look + '-' + style + '.png') });
    assert.ifError(info.error);
    assert.deepEqual(errors, []);
    assert.deepEqual(info.programs, [expected === 'pcg' ? '0' : '2']);
    assert.ok(Number.isFinite(info.intensity) && Math.abs(info.intensity - (style === 'off' ? 0 : c.environment.intensity)) < 1e-5);
    await page.close();
  }
} finally {
  await browser.close();
}
