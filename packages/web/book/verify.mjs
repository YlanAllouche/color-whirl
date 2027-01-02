import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import puppeteer from 'puppeteer';
import {
  decodeAppStateFromBase64Url, DEFAULT_CONFIG_BY_TYPE, MATERIAL_PRESETS, normalizeWallpaperConfig, resolveRenderVersion
} from '@wallpaper-maker/core';
import { examples } from './examples.mjs';

// A new palette counts as one setting, however many swatches change.
function changedSettings(before, edits) {
  let count = 0;
  for (const [key, value] of Object.entries(edits)) {
    if (value && typeof value === 'object' && !Array.isArray(value))
      count += changedSettings(before?.[key], value);
    else if (!isDeepStrictEqual(before?.[key], value)) count++;
  }
  return count;
}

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
  assert.equal(await page.$eval('main header a[href$="/book/index.html"]', a => a.href), home);
  assert.ok(await page.$('main header a[aria-label="Documentation"] svg'));
  assert.equal(await page.$eval('a[href="?editor"]', a => a.textContent.trim()), 'Open editor');
  await page.click('a[href="?editor"]');
  await page.waitForSelector('.canvas-host canvas');
  assert.equal(await page.$eval('a.book', a => a.href), home);
  assert.ok(await page.$('a.book[aria-label^="Documentation"] svg'));
  for (const width of [1280, 1121, 981, 768, 390, 360, 320]) {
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
  const chapters = await guide.$$eval('#contents a:not(.mobile)', links => links.map(a => a.href));
  assert.equal(new Set(chapters).size, chapters.length);
  const cards = await guide.$$eval('.grid a', links => links.map(a => a.href));
  assert.deepEqual(cards, examples.map(e => book + e.slug + '.html'));
  assert.deepEqual(new Set(examples.map(e => e.recipe.type)), new Set(Object.keys(DEFAULT_CONFIG_BY_TYPE)));
  assert.ok(cards.every(url => chapters.includes(url)));
  const previews = await guide.$$eval('.grid a', links =>
    links.map(a => [...a.querySelectorAll('img')].map(img => img.alt)));
  assert.deepEqual(previews, examples.map(e => [e.look, ...e.related.map(r => r.name)]));
  await guide.setJavaScriptEnabled(false);
  assert.equal((await guide.goto(book)).status(), 200);
  assert.ok(await guide.$('main h1'));
  await guide.setViewport({ width: 1280, height: 800 });
  assert.ok(await guide.$$eval('.mobile', els => els.every(el => el.getClientRects().length === 0)));
  await guide.setViewport({ width: 320, height: 800 });
  await guide.click('a[href="#contents"]');
  await guide.waitForSelector('#contents', { visible: true });
  await guide.click('a[href="#content"].mobile');
  await guide.waitForSelector('#contents', { hidden: true });
  for (const chapter of chapters) {
    assert.ok(chapter.startsWith(book));
    assert.equal((await guide.goto(chapter)).status(), 200);
    assert.equal(await guide.$$eval('h1', h => h.length), 1);
    assert.ok(await guide.evaluate(() => [...document.images].every(img => img.naturalWidth && (img.alt || img.closest('header')))));
    assert.equal(await guide.$eval('#contents [aria-current]', a => a.href), chapter);
    assert.equal(await guide.$eval('header .open', a => a.textContent), 'Open editor');
    if (chapter === book + 'export.html') {
      assert.ok(await guide.$('a[href="https://ylanallouche.github.io/color-whirl/?look=Ion%20Bloom&mode=hybrid"]'));
    }
    if (chapter === book + 'materials.html') {
      const guideText = await guide.$eval('main', el => el.textContent);
      for (const { label } of MATERIAL_PRESETS) assert.ok(guideText.includes(label), 'Missing material ' + label);
    }
    const example = examples.find(e => chapter === book + e.slug + '.html');
    if (example) {
      const { look, remix, related } = example;
      const tiles = await guide.$$eval('.looks a', links => links.map(a => ({
        url: a.href, label: a.querySelector('strong').textContent, src: a.querySelector('img').src
      })));
      assert.deepEqual(tiles.map(t => t.label), [look, remix.name, ...related.map(r => r.name)]);
      assert.equal(new Set(tiles.map(t => t.src)).size, 4);
      assert.deepEqual(tiles.map(t => new URL(t.url).searchParams.get('look')),
        [look, null, ...related.map(r => r.name)]);
      const edited = decodeAppStateFromBase64Url(new URL(tiles[1].url).searchParams.get('cfg'));
      assert.deepEqual(edited.c, { ...remix.recipe, renderVersion: resolveRenderVersion(example.recipe.renderVersion) });
      assert.equal(edited.c.seed, example.recipe.seed);
      assert.equal(edited.c.type, example.recipe.type);
      assert.equal(edited.m, 'raster');
      assert.deepEqual(JSON.parse(await guide.$eval('.changes pre code', el => el.textContent)), remix.edits);
      await guide.click('.compare summary');
      assert.ok(await guide.$('.compare[open] .pair'));
      const pair = await guide.$$eval('.pair a', links => links.map(a => a.href));
      assert.equal(pair.length, 2);
      assert.equal(pair[0], tiles[0].url);
      const state = decodeAppStateFromBase64Url(new URL(pair[1]).searchParams.get('cfg'));
      const c = { ...example.changed, renderVersion: resolveRenderVersion(example.changed.renderVersion) };
      assert.deepEqual(state, { v: 1, c, f: 'png', m: 'raster' }, chapter);
      const saved = JSON.parse(await guide.$eval('.recipe pre code', el => el.textContent));
      assert.deepEqual(saved, example.recipe);
      // Restoring the single advertised setting should reproduce the normalized source.
      const restored = normalizeWallpaperConfig(state.c);
      const keys = example.path.split('.');
      const key = keys.pop();
      const parent = keys.reduce((obj, k) => obj[k], restored);
      assert.equal(parent[key], example.value);
      parent[key] = example.original;
      assert.deepEqual(restored, normalizeWallpaperConfig(saved), chapter);
      assert.ok(changedSettings(restored, remix.edits) > 1, 'Expected multiple edits for ' + remix.name);
    }
    for (const width of [320, 1280]) {
      await guide.setViewport({ width, height: 800 });
      assert.ok(await guide.evaluate(() => document.documentElement.scrollWidth <= innerWidth), chapter);
      if (example) {
        assert.ok(await guide.$$eval('.looks img', images =>
          images.every(img => img.offsetWidth > 0 && img.offsetTop + img.offsetHeight < innerHeight)), chapter);
      }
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
