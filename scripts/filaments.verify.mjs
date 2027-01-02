import assert from 'node:assert/strict';
import { encodeAppStateToBase64Url } from '../packages/core/dist/index.js';
import { compareExport } from './materials.verify.mjs';

export async function verifyFilaments({ page, base, current, range, recipe }) {
  const options = label => page.$$eval('select[aria-label="' + label + '"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(await options('Render mode'), ['raster', 'hybrid']);
  assert.deepEqual(await options('Export format'), ['png', 'jpg', 'webp']);
  const curl = recipe.filaments.curl === 0.73 ? 0.25 : 0.73;
  await range('Curl', curl);
  const edited = await current();
  assert.deepEqual(edited, { ...recipe, filaments: { ...recipe.filaments, curl } });
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), recipe);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), edited);

  await page.click('.switch');
  const panel = '[data-panel-id="filaments3d"]';
  const lock = panel + ' button.setting-title:has(+ input[aria-label="Curl"])';
  await page.waitForSelector(lock);
  await page.click(lock);
  await page.click(panel + ' .panel-randomize');
  const random = await current();
  assert.equal(random.filaments.curl, curl);
  assert.notDeepEqual(random.filaments, edited.filaments);
  assert.deepEqual(random.colors, recipe.colors);
  assert.deepEqual(random.lighting, recipe.lighting);
  await page.click(lock);
  await page.click('.switch');
  await page.waitForSelector('.quick-side input[aria-label="Density"]');
  await page.click('[title="Rotate right"]');
  assert.notEqual((await current()).camera.azimuth, recipe.camera.azimuth);

  // Exercise a real PNG download at the size expected by the CLI comparison.
  const c = {
    ...edited, width: 320, height: 180,
    backgroundGradient: {
      type: 'radial', angle: 90, centerX: 0.28, centerY: 0.65, size: 0.85,
      stops: [{ position: 0, color: '#573154' }, { position: 1, color: '#100e20' }]
    }
  };
  const cfg = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.canvas-host canvas');
  assert.deepEqual(await current(), c);
  await compareExport(page, c);
  const restore = encodeAppStateToBase64Url({ v: 1, c: recipe, m: 'raster', f: 'png' });
  await page.goto(base + '/?cfg=' + restore, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.canvas-host canvas');
}
