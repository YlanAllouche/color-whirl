import assert from 'node:assert/strict';

export async function verifyRelief({ page, current, range, recipe }) {
  const options = label => page.$$eval('select[aria-label="' + label + '"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(await options('Render mode'), ['raster', 'hybrid']);
  assert.deepEqual(await options('Export format'), ['png', 'jpg', 'webp']);
  const shape = recipe.relief.shape === 'panel' ? 'disc' : 'panel';
  await page.select('.quick-side select[aria-label="Base shape"]', shape);
  assert.deepEqual(await current(), { ...recipe, relief: { ...recipe.relief, shape } });
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), recipe);

  await range('Bevel', 0.17);
  assert.equal((await current()).relief.bevel, 0.17);
  await page.click('.switch');
  const panel = '[data-panel-id="relief3d"]';
  const lock = panel + ' button.setting-title:has(+ input[aria-label="Bevel"])';
  await page.waitForSelector(lock);
  await page.click(lock);
  await page.click(panel + ' .panel-randomize');
  const randomized = await current();
  assert.equal(randomized.relief.bevel, 0.17);
  assert.notEqual(randomized.relief.height, recipe.relief.height);
  assert.deepEqual(randomized.colors, recipe.colors);
  assert.deepEqual(randomized.lighting, recipe.lighting);
  await page.click(lock);
  await page.click('.switch');
  await page.waitForSelector('.quick-side select[aria-label="Base shape"]');
  await page.click('[title="Rotate right"]');
  assert.notEqual((await current()).camera.azimuth, recipe.camera.azimuth);
}
