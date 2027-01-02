import assert from 'node:assert/strict';

export async function verifyPacking({ page, current, range }) {
  const formats = await page.$$eval('select[aria-label="Export format"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(formats, ['png', 'jpg', 'webp', 'svg']);
  assert.equal(await page.$('select[aria-label="Render mode"]'), null);

  const canvas = '.canvas-host canvas';
  const original = await page.$eval(canvas, el => el.toDataURL());
  await range('Density', 0.28);
  assert.equal((await current()).packing.density, 0.28);
  await page.waitForFunction(() => document.querySelector('.canvas-host canvas')?.width === 1920);
  assert.ok(await page.$eval(canvas, el => el.toDataURL()) !== original);

  const motif = 'select[aria-label="Motif"]';
  await page.select(motif, 'solid');
  assert.equal(await page.$('input[aria-label="Rings"]'), null);
  await page.select(motif, 'orbit');
  await range('Rings', 7);
  await range('Smallest radius', 4);
  await range('Largest radius', 4);
  const edited = await current();
  assert.equal(edited.packing.rings, 7);
  assert.equal(edited.packing.maxRadius, 4);

  await page.click('.switch');
  const panel = '[data-panel-id="packing2d"]';
  const largest = panel + ' input[aria-label="Largest radius"]';
  await page.waitForSelector(largest);
  const lock = () => page.$eval(largest, el => el.previousElementSibling.click());
  await lock();
  await page.click(panel + ' .panel-randomize');
  const randomized = await current();
  assert.equal(randomized.packing.maxRadius, 4);
  assert.equal(randomized.packing.minRadius, 4);
  assert.notEqual(randomized.packing.density, 0.28);
  assert.deepEqual(randomized.colors, edited.colors);
  await lock();
  await page.click('.switch');
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), edited);
}
