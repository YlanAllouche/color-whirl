// Run against a local production preview. Only these disposable tabs see the
// prototype. The recipe, application bundles and Three installation stay clean.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir, cpus } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import { encodeAppStateToBase64Url } from '@wallpaper-maker/core';

const base = 'http://127.0.0.1:5176';
const output = await mkdtemp(join(tmpdir(), 'citadel-flutes-'));
console.log(output);
const c = JSON.parse(await readFile(new URL('../src/lib/gallery/recipes/Citadel.json', import.meta.url)));
assert.equal(c.seed, 1258);
Object.assign(c, { width: 960, height: 540, texture: 'glass' });
c.textureParams.glass.style = 'simple';
c.lighting.traceSamples = 4;
// Leave two opaque colors in the transmission buffer as refraction targets.
c.palette.overrides = c.colors.map((_, i) => i < 2 ? null : { enabled: true, texture: { type: 'matte' } });
await writeFile(join(output, 'control.json'), JSON.stringify(c, null, 2));

function install(angle) {
  const gl = WebGL2RenderingContext.prototype;
  const original = gl.shaderSource;
  const anchor = 'PhysicalMaterial material;';
  window.glassPrograms = [];
  gl.shaderSource = function (shader, source) {
    if (source.includes('#define USE_TRANSMISSION\n') && source.includes(anchor)) {
      window.glassPrograms.push(source.includes('uniform sampler2D bounceMap'));
      if (angle !== null) {
        // A sinusoidal slope in the orthographic view plane. Rotate the
        // phase and slope together. Use Three's existing screen-space lookup.
        source = source.replace(anchor, `
          float turn = radians(${angle.toFixed(1)});
          vec3 across = vec3(cos(turn), -sin(turn), 0.0);
          float phase = dot(-vViewPosition, across) * 6.2831853 / 0.24;
          vec3 tangentSlope = across - normal * dot(normal, across);
          normal = normalize(normal + 0.42 * sin(phase) * tangentSlope);
          ${anchor}`);
      }
    }
    original.call(this, shader, source);
  };
}

async function capture(browser, mode, angle) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await page.evaluateOnNewDocument(install, angle);
    const cfg = encodeAppStateToBase64Url({ v: 1, c, m: mode, f: 'png' });
    await page.setViewport({ width: 1349, height: 820 });
    await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(hybrid => window.glassPrograms.includes(hybrid) &&
      !document.querySelector('.light-progress') && document.querySelector('.canvas-host canvas')?.width === 960,
      {}, mode === 'hybrid');
    const result = await page.evaluate(async () => {
      const canvas = document.querySelector('.canvas-host canvas');
      const gl = canvas.getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const backend = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      const start = window.glassPrograms.length;
      const preview = canvas.toDataURL();
      const download = new Promise((resolve, reject) => {
        document.addEventListener('click', event => {
          if (!event.target.matches('a[download$=".png"]')) return;
          event.preventDefault();
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          fetch(event.target.href).then(r => r.blob()).then(blob => reader.readAsDataURL(blob)).catch(reject);
        });
      });
      const t = performance.now();
      document.querySelector('.tool.export').click();
      const png = await download;
      return { preview, png, backend, exportMs: Math.round(performance.now() - t),
        programs: window.glassPrograms.slice(start) };
    });
    assert.ok(result.programs.includes(mode === 'hybrid'), 'Missing export glass shader');
    await page.setViewport({ width: 1029, height: 820 });
    await page.waitForFunction(() => document.querySelector('.canvas-host canvas')?.width === 640);
    const small = await page.$eval('.canvas-host canvas', el => el.toDataURL());
    assert.deepEqual(errors, []);
    const name = mode + '-' + (angle ?? 'clear');
    for (const [suffix, url] of [['', result.png], ['-preview', result.preview], ['-small', small]]) {
      await writeFile(join(output, name + suffix + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    return { name, backend: result.backend, exportMs: result.exportMs };
  } catch (error) {
    console.error(errors, await page.evaluate(() => [window.glassPrograms, document.querySelector('.canvas-host canvas')?.width]));
    throw error;
  } finally {
    await page.close();
  }
}

const rows = [];
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  for (const mode of ['raster', 'hybrid']) {
    for (const angle of [null, 0, 35]) {
      const row = await capture(browser, mode, angle);
      rows.push(row);
      console.log(row);
    }
  }
  const report = { browser: await browser.version(), cpu: cpus()[0].model, rows };
  measure(rows);
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.table(rows.map(({ backend, ...row }) => row));
} finally {
  await browser.close();
}

// Compare decoded RGB, excluding alpha and compression metadata. Measure the
// smaller preview against a single reduction of the full export.
function measure(rows) {
  const magick = (...args) => execFileSync('magick', args, { cwd: output, encoding: 'utf8' }).trim();
  function difference(reference, other, small = false) {
    const value = magick(reference, ...(small ? ['-resize', '640x360'] : []), other,
      '-alpha', 'off', '-compose', 'difference', '-composite', '-format', '%[fx:mean*100]', 'info:');
    assert.ok(value && Number.isFinite(Number(value)));
    return Number(value);
  }
  for (const row of rows) {
    const { name } = row;
    const file = name + '.png';
    const sizes = magick('identify', '-format', '%wx%h ', file, name + '-preview.png', name + '-small.png');
    assert.equal(sizes, '960x540 960x540 640x360');
    row.previewMAEPercent = difference(file, name + '-preview.png');
    row.smallMAEPercent = difference(file, name + '-small.png', true);
    const [mode, variant] = name.split('-');
    if (variant !== 'clear') {
      row.changeFromClearPercent = difference(file, mode + '-clear.png');
      assert.ok(row.changeFromClearPercent > 0, 'No visible distortion');
    }
    if (variant === '35') assert.ok(difference(file, mode + '-0.png') > 0, 'Rotation had no effect');
  }
  const images = rows.map(r => r.name + '.png');
  magick('montage', ...images, '-tile', '3x2', '-geometry', '576x324+2+2',
    '-background', '#16161b', '-quality', '94', 'comparison.webp');
  magick('montage', ...images, '-crop', '280x235+275+168', '-tile', '3x2', '-geometry', '+2+2',
    '-background', '#16161b', '-quality', '96', 'overlap.webp');
}
