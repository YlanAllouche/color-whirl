import assert from 'node:assert/strict';

export async function verifySculpture({ page, current, range, recipe }) {
  const options = label => page.$$eval('select[aria-label="' + label + '"] option', nodes => nodes.map(n => n.value));
  assert.deepEqual(await options('Render mode'), ['raster', 'hybrid']);
  assert.deepEqual(await options('Export format'), ['png', 'jpg', 'webp']);
  assert.deepEqual(await options('Path'), ['loop', 'trefoil', 'cinquefoil']);
  assert.deepEqual(await options('Profile'), ['oval', 'rounded', 'fluted']);

  const twist = recipe.sculpture.twist === 5 ? -5 : 5;
  await range('Twist turns', twist);
  assert.deepEqual(await current(), { ...recipe, sculpture: { ...recipe.sculpture, twist } });
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), recipe);
  await page.click('[aria-label=Redo]');
  assert.equal((await current()).sculpture.twist, twist);

  await page.click('.switch');
  const panel = '[data-panel-id="sculpture3d"]';
  const lock = panel + ' button.setting-title:has(+ input[aria-label="Twist turns"])';
  await page.waitForSelector(lock);
  await page.click(lock);
  await page.click(panel + ' .panel-randomize');
  const edited = await current();
  assert.equal(edited.sculpture.twist, twist);
  assert.notEqual(edited.sculpture.width, recipe.sculpture.width);
  assert.deepEqual(edited.colors, recipe.colors);
  assert.deepEqual(edited.lighting, recipe.lighting);
  await page.click(lock);
  await page.click('.switch');
  await page.waitForSelector('.quick-side select[aria-label="Profile"]');
  await page.click('[title="Rotate right"]');
  assert.notEqual((await current()).camera.azimuth, recipe.camera.azimuth);
}
