// Run against a production preview, with or without the Pages prefix.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import puppeteer from 'puppeteer';
import { decodeAppStateFromBase64Url, normalizeWallpaperConfig, pruneWallpaperConfigForType } from '../packages/core/dist/index.js';

assert.ok(process.env.EDITOR_URL, 'Set EDITOR_URL to the preview root, including any Pages prefix');
const base = process.env.EDITOR_URL.replace(/\/$/, '') + '/';
const recipes = 'packages/web/src/lib/gallery/recipes/';
const count = (await readdir(recipes)).filter(f => f.endsWith('.json')).length;
const browser = await puppeteer.launch({headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader']});
try {
  for (const width of [1360, 390]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    await page.setViewport({width, height: 820, isMobile: width < 500});
    await page.goto(base, {waitUntil: 'networkidle2'});
    await page.waitForSelector('main article img');
    assert.equal(await page.$$eval('article', nodes => nodes.length), count);
    const initial = await page.evaluate(() => {
      const images = performance.getEntriesByType('resource').filter(e => e.name.includes('.webp'));
      return {
        images: images.length, bytes: images.reduce((sum, e) => sum + e.encodedBodySize, 0),
        overflow: document.querySelector('main').scrollWidth > innerWidth,
        canvas: !!document.querySelector('canvas')
      };
    });
    console.log(width, initial);
    assert.ok(initial.images > 0 && initial.images < count);
    assert.ok(!initial.overflow && !initial.canvas);
    if (process.env.LANDING_OUTPUT) {
      await page.screenshot({path: process.env.LANDING_OUTPUT + '/' + width + '.png'});
    }
    assert.deepEqual(await page.$$eval('.tabs button', buttons => buttons.map(b => b.textContent.trim())),
      ['All', '2D', '3D']);
    assert.equal(await page.$('article button'), null);
    await page.click('.tabs button:last-child');
    await page.waitForFunction(() => [...document.querySelectorAll('article')].every(a => a.textContent.includes('3D')));
    await page.click('.tabs button:first-child');
    await page.select('main select', 'sheets3d');
    assert.ok(await page.$$eval('article', nodes => nodes.length > 0 &&
      nodes.every(node => node.textContent.includes('Sheets'))));
    await page.click('.tabs button:nth-child(2)');
    await page.type('main input', '2d');
    const link = 'article:nth-child(13) a';
    await page.$eval(link, a => a.scrollIntoView({block:'center'}));
    const name = await page.$eval(link, a => a.querySelector('strong').textContent);
    const expected = normalizeWallpaperConfig(JSON.parse(await readFile(recipes + name + '.json', 'utf8')));
    const scroll = await page.$eval('main', el => el.scrollTop);
    assert.ok(scroll > 0);
    await page.evaluate(() => { window.sameDocument = true; });
    await page.click(link);
    const editor = async () => {
      await page.waitForFunction(() => location.search.startsWith('?cfg=') && document.querySelector('.canvas-host canvas'));
      const cfg = new URL(page.url()).searchParams.get('cfg');
      assert.deepEqual(decodeAppStateFromBase64Url(cfg).c, JSON.parse(JSON.stringify(pruneWallpaperConfigForType(expected))));
      assert.ok(await page.evaluate(() => window.sameDocument));
    };
    await editor();
    // Editor gallery choices push their own cfg entries. One Back should
    // restore the first recipe, then a second Back should return to the grid.
    if (width > 500) {
      const original = page.url();
      await page.click('.gallery-btn');
      await page.waitForSelector('dialog[open] .pick');
      await page.click('dialog[open] .item:nth-child(2) .pick');
      await page.waitForFunction(url => location.href !== url, {}, original);
      await page.goBack();
      await editor();
    }
    await page.goBack();
    await page.waitForSelector('main:not([hidden])');
    assert.equal(await page.$eval('main', el => el.scrollTop), scroll);
    assert.equal(await page.$eval('main input', el => el.value), '2d');
    assert.equal(await page.$eval('.tabs [aria-pressed=true]', el => el.textContent), '2D');
    await page.goForward();
    await editor();
    await page.reload();
    await page.waitForSelector('.canvas-host canvas');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
