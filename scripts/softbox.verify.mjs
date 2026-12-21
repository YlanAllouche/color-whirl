import assert from 'node:assert/strict';
import { SOFTBOX_PRESETS } from '../packages/core/dist/index.js';

export async function verifySoftbox({ page, current, lighting, colored }) {
  const panel = lighting + ' .softbox';
  const toggle = panel + ' [aria-label="Enable softbox"]';
  const withBox = softbox => ({ ...colored, lighting: { ...colored.lighting, softbox } });
  await page.click(toggle);
  assert.deepEqual(await current(), withBox(SOFTBOX_PRESETS.Window));
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth + 1));
  await page.$eval(panel, el => [...el.querySelectorAll('.choices button')].find(b => b.textContent.trim() === 'Strip').click());
  assert.deepEqual(await current(), withBox(SOFTBOX_PRESETS.Strip));

  const canvas = await page.$('.canvas-host canvas');
  await page.$eval(panel + ' [aria-label="Softbox softness"]', input => {
    input.value = '0.72';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const edited = { ...SOFTBOX_PRESETS.Strip, softness: 0.72 };
  assert.deepEqual(await current(), withBox(edited));
  assert.ok(await page.evaluate(el => el === document.querySelector('.canvas-host canvas'), canvas));
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), withBox(SOFTBOX_PRESETS.Strip));
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), withBox(edited));
  await page.click(toggle);
  assert.deepEqual(await current(), withBox({ ...edited, enabled: false }));
  await page.click(toggle);
  await page.click(panel + ' .setting-title');
  return edited;
}
