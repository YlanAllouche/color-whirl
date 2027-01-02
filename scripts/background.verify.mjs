import assert from 'node:assert/strict';

export async function verifyBackground({ page, current }) {
  const panel = '.quick-side .backdrop';
  const mode = panel + ' select';
  const before = await current();
  const choose = async type => {
    const previous = page.url();
    await page.select(mode, type);
    await page.waitForFunction(url => location.href !== url, {}, previous);
  };
  await choose('linear');
  const linear = await current();
  assert.equal(linear.backgroundGradient.type, 'linear');
  assert.deepEqual(linear, { ...before, backgroundGradient: linear.backgroundGradient });
  assert.ok(await page.$eval(panel, el => el.scrollWidth <= el.clientWidth + 1));
  const input = (name, value) => page.$eval(panel + ' [aria-label="' + name + '"]', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  await input('Background angle', 120);
  await input('Stop 2 color', '#2255bb');
  await input('Stop 2 position', 64);
  await page.click(panel + ' .add-stop');
  const edited = await current();
  assert.equal(edited.backgroundGradient.angle, 120);
  assert.equal(edited.backgroundGradient.stops.length, 4);
  assert.deepEqual(edited.backgroundGradient.stops[2], { color: '#2255bb', position: 0.64 });
  await choose('radial');
  await input('Background Center X', 25);
  await input('Background Size', 103);
  const radial = await current();
  assert.deepEqual(radial.backgroundGradient, {
    ...edited.backgroundGradient, type: 'radial', centerX: 0.25, size: 1.03
  });
  await choose('solid');
  assert.deepEqual(await current(), before);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), radial);
  await page.click(panel + ' .lock');
  await page.$eval('.quick-side aside', el => [...el.querySelectorAll('button')].find(b => b.textContent.trim() === 'Randomize').click());
  const next = await current();
  assert.deepEqual(next.backgroundGradient, radial.backgroundGradient);
  assert.equal(next.backgroundColor, before.backgroundColor);
  await page.click(panel + ' .lock');
}
