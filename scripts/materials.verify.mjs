import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generateWallpaper } from '../packages/cli/dist/generate.js';
import { SOFTBOX_PRESETS, STUDIO_PRESETS, applyStudioPreset, encodeAppStateToBase64Url, normalizeWallpaperConfig } from '../packages/core/dist/index.js';

export async function verifyVellum({ page, base, recipes, current, range }) {
  const c = JSON.parse(await readFile(recipes + 'Petals.json', 'utf8'));
  Object.assign(c, { width: 320, height: 180 });
  c.lighting.softbox = { ...SOFTBOX_PRESETS.Window, azimuth: -135 };
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  const picker = '.quick-side select[aria-label="Material"]';
  await page.waitForSelector(picker);
  const original = await current();
  await page.select(picker, 'vellum');
  const paper = await current();
  assert.deepEqual(paper, { ...original, texture: 'vellum',
    textureParams: { ...original.textureParams, vellum: { diffusion: 0.7, fibers: 0.5 } } });

  await range('Vellum diffusion', 0.92);
  const diffused = await current();
  assert.equal(diffused.textureParams.vellum.diffusion, 0.92);
  await range('Vellum fibers', 0.38);
  const edited = await current();
  assert.deepEqual(edited.textureParams.vellum, { diffusion: 0.92, fibers: 0.38 });
  assert.deepEqual(edited.lighting, c.lighting);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), diffused);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), edited);
  await compareExport(page, edited);
}

export async function verifySatin({ page, base, recipes, current, range }) {
  const sorbet = JSON.parse(await readFile(recipes + 'Sorbet.json', 'utf8'));
  const c = { ...sorbet, width: 320, height: 180 };
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  const picker = '.quick-side select[aria-label="Material"]';
  await page.waitForSelector(picker);
  const original = await current();
  await page.select(picker, 'satin');
  const satin = await current();
  assert.deepEqual(satin, { ...original, texture: 'satin',
    textureParams: { ...original.textureParams, satin: { strength: 0.8, direction: 0 } } });
  await range('Satin direction', 62);
  const edited = await current();
  assert.equal(edited.textureParams.satin.direction, 62);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), satin);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), edited);

  await compareExport(page, edited);
}

export async function verifyPearlescent({ page, base, recipes, current, range }) {
  const c = JSON.parse(await readFile(recipes + 'Candyfloss.json', 'utf8'));
  const moonrise = STUDIO_PRESETS.find(p => p.name === 'Moonrise');
  Object.assign(c, { width: 320, height: 180, lighting: applyStudioPreset(c.lighting, moonrise) });
  c.lighting.softbox = SOFTBOX_PRESETS.Window;
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  const picker = '.quick-side select[aria-label="Material"]';
  await page.waitForSelector(picker);
  const original = await current();
  assert.deepEqual(original.lighting.softbox, SOFTBOX_PRESETS.Window);
  await page.select(picker, 'pearlescent');
  const pearl = await current();
  assert.deepEqual(pearl, { ...original, texture: 'pearlescent',
    textureParams: { ...original.textureParams, pearlescent: { shift: 180, strength: 0.75, softness: 0.5 } } });
  await range('Pearl color shift', -210);
  const turned = await current();
  assert.equal(turned.textureParams.pearlescent.shift, -210);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), pearl);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), turned);
  await range('Pearl strength', 0.86);
  await range('Pearl softness', 0.36);
  const edited = await current();
  assert.deepEqual(edited.textureParams.pearlescent, { shift: -210, strength: 0.86, softness: 0.36 });
  assert.deepEqual(edited.lighting, original.lighting);
  await compareExport(page, edited);
}

export async function compareExport(page, edited) {
  // Read the exact export blob before the editor revokes the download URL.
  await page.evaluate(() => {
    document.addEventListener('click', event => {
      if (!event.target.matches('a[download$=".png"]')) return;
      event.preventDefault();
      const reader = new FileReader();
      reader.onload = () => { window.materialPNG = reader.result; };
      fetch(event.target.href).then(r => r.blob()).then(blob => reader.readAsDataURL(blob));
    }, true);
  });
  await page.click('.tool.export');
  await page.waitForFunction(() => window.materialPNG);
  const png = await page.evaluate(() => window.materialPNG);
  const cli = await generateWallpaper(normalizeWallpaperConfig(edited), 'png');
  // CLI captures the browser viewport while the editor encodes the canvas.
  // Compare decoded colors so PNG compression and metadata don't matter.
  const error = await page.evaluate(async images => {
    const [a, b] = await Promise.all(images.map(async data => {
      const image = new Image();
      image.src = data;
      await image.decode();
      if (image.width !== 320 || image.height !== 180) throw Error('Wrong export size');
      const ctx = new OffscreenCanvas(320, 180).getContext('2d');
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, 320, 180).data;
    }));
    return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
  }, [png, 'data:image/png;base64,' + Buffer.from(cli.data).toString('base64')]);
  assert.ok(error < 1, 'Editor/CLI mean channel difference: ' + error);
  console.log(edited.texture, edited.type, 'history and PNG export verified, mean channel difference', error);
}
