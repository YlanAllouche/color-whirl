import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encodeAppStateToBase64Url, SOFTBOX_PRESETS } from '../packages/core/dist/index.js';
import { compareExport } from './materials.verify.mjs';

export async function verifyTitanium({ page, base, recipes, current, range }) {
  const c = JSON.parse(await readFile(recipes + 'Domino.json', 'utf8'));
  Object.assign(c, { width: 320, height: 180 });
  c.lighting.softbox = SOFTBOX_PRESETS.Window;
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  const picker = '.quick-side select[aria-label="Material"]';
  await page.waitForSelector(picker);
  const original = await current();
  await page.select(picker, 'titanium');
  const titanium = await current();
  assert.deepEqual(titanium, { ...original, texture: 'titanium',
    textureParams: { ...original.textureParams, titanium: { angle: 0, grain: 0.75, detail: 0.55 } } });

  // Each slider must refresh the same preview canvas without rebuilding the scene.
  const canvas = await page.waitForSelector('.canvas-host canvas', { visible: true });
  const pixels = async () => {
    await page.waitForFunction(el => el.isConnected && el.width === el.clientWidth, {}, canvas);
    return canvas.evaluate(el => el.toDataURL());
  };
  let before = await pixels();
  for (const [key, value] of [['angle', 90], ['grain', 0.95], ['detail', 0.12]]) {
    await range('Titanium ' + key, value);
    const edited = await current();
    assert.equal(edited.textureParams.titanium[key], value);
    const after = await pixels();
    assert.ok(before !== after, 'Stale titanium preview after changing ' + key);
    before = after;
  }
  const edited = await current();
  assert.deepEqual(edited.textureParams.titanium, { angle: 90, grain: 0.95, detail: 0.12 });
  assert.deepEqual(edited.lighting, original.lighting);
  await page.click('[aria-label=Undo]');
  assert.equal((await current()).textureParams.titanium.detail, 0.55);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), edited);
  await compareExport(page, edited);
  await page.select(picker, original.texture);
  await page.waitForFunction(el => !el.isConnected, {}, canvas);
  assert.equal((await current()).texture, original.texture);
  await page.select(picker, 'titanium');
  assert.deepEqual(await current(), edited);
}
