import assert from 'node:assert/strict';
import { GRADIENT_PRESETS } from '../packages/core/dist/index.js';

export async function verifyGradientEnvironment({ page, current }) {
  const panel = '.mobile-drawer [data-panel-id=render]';
  const style = panel + ' [aria-label="Environment style"]';
  const controls = panel + ' .gradient-environment';
  const original = await current();
  const withGradient = gradient => ({
    ...original, environment: { ...original.environment, style: 'gradient', gradient }
  });
  await page.click('.mobile-tab:first-child');
  if (!await page.$(style)) await page.click(panel + ' .panel-header');
  await page.click(style);
  await page.$$eval('#dropdown-portal-root [role=option]', options =>
    options.find(el => el.textContent.trim() === 'Gradient').click());
  await page.waitForSelector(controls);
  assert.deepEqual(await current(), withGradient(GRADIENT_PRESETS.Aurora));
  assert.ok(await page.$eval(controls, el => el.scrollWidth <= el.clientWidth + 1));

  const canvas = await page.$('.canvas-host canvas');
  const thumbnail = () => page.evaluate(source => {
    const target = document.createElement('canvas');
    target.width = 32;
    target.height = 18;
    target.getContext('2d').drawImage(source, 0, 0, target.width, target.height);
    return target.toDataURL();
  }, canvas);
  const before = await thumbnail();
  await page.$eval(controls, el => [...el.querySelectorAll('button')].find(b => b.textContent.trim() === 'Ember').click());
  assert.deepEqual(await current(), withGradient(GRADIENT_PRESETS.Ember));
  assert.notEqual(await thumbnail(), before);
  for (const [field, value] of [['sky', '#1752ca'], ['tilt', '54']]) {
    await page.$eval(panel + ' [aria-label="Environment ' + field + '"]', (input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await current();
  }
  const custom = { ...GRADIENT_PRESETS.Ember, sky: '#1752ca' };
  assert.deepEqual(await current(), withGradient({ ...custom, tilt: 54 }));
  assert.ok(await page.evaluate(el => el === document.querySelector('.canvas-host canvas'), canvas));
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), withGradient(custom));
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), withGradient({ ...custom, tilt: 54 }));
  await page.click('.mobile-tab:nth-child(2)');
}
