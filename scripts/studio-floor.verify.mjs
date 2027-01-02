import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_STUDIO_FLOOR, encodeAppStateToBase64Url } from '../packages/core/dist/index.js';
import { compareExport } from './materials.verify.mjs';

export async function verifyStudioFloor({ page, base, recipes, current, range }) {
  const c = JSON.parse(await readFile(recipes + 'Parade.json', 'utf8'));
  Object.assign(c, { width: 320, height: 180 });
  c.camera.mode = 'auto';
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  const toggle = '.quick-side [aria-label="Enable studio floor"]';
  await page.waitForSelector(toggle);
  const canvas = await page.waitForSelector('.canvas-host canvas', { visible: true });
  const pixels = async () => {
    await page.waitForFunction(el => el.isConnected && el.width === el.clientWidth, {}, canvas);
    return canvas.evaluate(el => el.toDataURL());
  };
  const before = await current();
  const bare = await pixels();
  await page.click(toggle);
  const on = await current();
  assert.deepEqual(on, { ...before, studioFloor: { ...DEFAULT_STUDIO_FLOOR, enabled: true } });
  const grounded = await pixels();
  assert.ok(grounded !== bare, 'The floor must change pixels on the same preview canvas');
  await range('Studio floor height', -6);
  await range('Studio floor softness', 65);
  await range('Studio floor strength', 85);
  const edited = await current();
  assert.deepEqual(edited, { ...before, studioFloor: { enabled: true, height: -0.06, softness: 0.65, strength: 0.85 } });
  assert.ok(await pixels() !== grounded, 'Floor sliders must refresh the preview');
  await page.click(toggle);
  assert.equal((await current()).studioFloor.enabled, false);
  assert.ok(await pixels() === bare, 'Turning off the floor must restore the original framing and pixels');
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), edited);
  await compareExport(page, edited);
}
