import assert from 'node:assert/strict';

export async function verifyTopography({ page, current, range, recipe }) {
  const canvas = '.canvas-host canvas';
  const formats = await page.$$eval('select[aria-label="Export format"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(formats, ['png', 'jpg', 'webp', 'svg']);
  const original = await page.$eval(canvas, el => el.toDataURL());
  await range('Levels', 7);
  const edited = await current();
  assert.equal(edited.topography.levels, 7);
  await page.waitForFunction(() => document.querySelector('.canvas-host canvas')?.width === 1920);
  assert.ok(await page.$eval(canvas, el => el.toDataURL()) !== original);

  await page.click('.switch');
  const panel = '[data-panel-id="topography2d"]';
  const levels = panel + ' input[aria-label="Levels"]';
  await page.waitForSelector(levels);
  const toggle = () => page.$eval(levels, el => el.previousElementSibling.click());
  await toggle();
  await page.click(panel + ' .panel-randomize');
  const randomized = await current();
  assert.equal(randomized.topography.levels, 7);
  assert.notEqual(randomized.topography.scale, recipe.topography.scale);
  assert.deepEqual(randomized.colors, recipe.colors);
  await toggle();
  await page.click('.switch');
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), edited);
}
