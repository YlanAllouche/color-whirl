import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

assert.ok(process.env.EDITOR_URL, 'Set EDITOR_URL to the preview including its base path');
const editor = process.env.EDITOR_URL.replace(/\/?$/, '/');
const book = editor + 'book/';
const home = book + 'index.html';
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(90000);
  await page.goto(editor);
  await page.waitForSelector('main article img');
  assert.equal(await page.$eval('main header a[href$="/book/"]', a => a.href), book);
  await page.click('a[href="?editor"]');
  await page.waitForSelector('.canvas-host canvas');
  assert.equal(await page.$eval('a.book', a => a.href), home);
  for (const width of [1280, 981, 768, 390, 360, 320]) {
    await page.setViewport({ width, height: 800 });
    const overlaps = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('.app-topbar :is(button,a,input)')]
        .map(el => el.getBoundingClientRect()).filter(r => r.width);
      return controls.some((r, i) => r.left < 0 || r.right > innerWidth || (i && r.left < controls[i-1].right));
    });
    assert.ok(!overlaps, 'Toolbar at ' + width);
  }
  const opened = browser.waitForTarget(target => target.url() === home);
  await page.click('a.book');
  const guide = await (await opened).page();
  await guide.waitForSelector('main h1');
  assert.equal(guide.url(), home);
  assert.equal(await guide.evaluate(() => window.opener), null);
  await guide.keyboard.press('Tab');
  await guide.keyboard.press('Enter');
  await guide.waitForFunction(() => location.hash === '#content');
  const chapters = await guide.$$eval('nav[aria-label="Chapters"] a', links => links.map(a => a.href));
  assert.ok(chapters.length >= 5);
  assert.ok(await guide.$('a[href="https://ylanallouche.github.io/color-whirl/?look=Ion%20Bloom&mode=hybrid"]'));
  await guide.setJavaScriptEnabled(false);
  assert.equal((await guide.goto(book)).status(), 200);
  assert.ok(await guide.$('main h1'));
  for (const chapter of chapters) {
    assert.ok(chapter.startsWith(book));
    assert.equal((await guide.goto(chapter)).status(), 200);
    assert.equal(await guide.$$eval('h1', h => h.length), 1);
    assert.ok(await guide.evaluate(() => [...document.images].every(img => img.naturalWidth && (img.alt || img.closest('header')))));
    for (const width of [320, 1280]) {
      await guide.setViewport({ width, height: 800 });
      assert.ok(await guide.evaluate(() => document.documentElement.scrollWidth <= innerWidth), chapter);
    }
    const links = await guide.$$eval('a', items => items.map(a => ({
      url: a.href, safe: a.target === '_blank' && a.relList.contains('noopener') && a.relList.contains('noreferrer')
    })));
    for (const { url, safe } of links) {
      if (url.startsWith(chapter + '#')) {
        assert.ok(await guide.evaluate(id => !!document.getElementById(id), decodeURIComponent(new URL(url).hash.slice(1))), url);
      } else if (url === editor + '?editor' || url.startsWith('https://ylanallouche.github.io/color-whirl/')) {
        assert.ok(safe, url);
      } else {
        assert.ok(chapters.includes(url.split('#')[0]) || url.startsWith('https://github.com/'), url);
      }
    }
    console.log('Verified', chapter);
  }
} finally {
  await browser.close();
}
