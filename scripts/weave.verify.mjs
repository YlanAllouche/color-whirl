import assert from 'node:assert/strict';

export async function verifyWeave({ page, current, range }) {
  const formats = await page.$$eval('select[aria-label="Export format"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(formats, ['png', 'jpg', 'webp', 'svg']);
  assert.equal(await page.$('select[aria-label="Render mode"]'), null);
  const pixels = () => page.$eval('.canvas-host canvas', canvas => canvas.toDataURL());
  const original = await pixels();
  await page.select('select[aria-label="Crossing pattern"]', 'basket');
  await range('Ribbon width', 0.42);
  await range('Spacing', 300);
  const edited = await current();
  assert.equal(edited.weave.pattern, 'basket');
  assert.equal(edited.weave.width, 0.42);
  assert.equal(edited.weave.spacing, 300);
  assert.ok(original !== await pixels());

  await page.click('.switch');
  const panel = '[data-panel-id="weave2d"]';
  const width = panel + ' input[aria-label="Ribbon width"]';
  await page.waitForSelector(width);
  const lock = () => page.$eval(width, el => el.previousElementSibling.click());
  await lock();
  await page.click(panel + ' .panel-randomize');
  const randomized = await current();
  assert.equal(randomized.weave.width, 0.42);
  assert.notEqual(randomized.weave.spacing, 300);
  assert.deepEqual(randomized.colors, edited.colors);
  await lock();
  await page.click('.switch');
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), edited);
}
