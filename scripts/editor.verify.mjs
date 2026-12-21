import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import puppeteer from 'puppeteer';
import { decodeAppStateFromBase64Url, DEFAULT_CONFIG_BY_TYPE } from '../packages/core/dist/index.js';

const base = process.env.EDITOR_URL || 'http://localhost:5173';
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const recipes = 'packages/web/src/lib/gallery/recipes/';
const files = await readdir(recipes);
const byType = new Map();
for (const file of files) {
  const recipe = JSON.parse(await readFile(recipes + file, 'utf8'));
  byType.set(recipe.type, file.slice(0, -5));
}
assert.deepEqual(new Set(byType.keys()), new Set(Object.keys(DEFAULT_CONFIG_BY_TYPE)));

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,280)); });
  page.setDefaultTimeout(20000);
  await page.setViewport({ width: 1360, height: 820 });
  await page.goto(base + '/?look=Cobalt', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.canvas-host canvas');
  const current = async () => {
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 420)));
    return decodeAppStateFromBase64Url(new URL(await page.evaluate(() => location.href)).searchParams.get('cfg')).c;
  };
  const open = async () => {
    await page.click('.gallery-btn');
    await page.waitForSelector('dialog[open] .pick');
  };
  const pick = async (name, mode='look') => {
    await open();
    await page.select('[aria-label="Apply recipe"]',mode);
    await page.type('[aria-label="Search gallery"]', name);
    await page.evaluate(value => {
      const tile = [...document.querySelectorAll('dialog[open] .pick')].find(el => el.querySelector('strong').textContent === value);
      if (!tile) throw Error('Missing ' + value);
      tile.click();
    }, name);
  };
  const range = (label, value) => page.$eval('input[aria-label="'+label+'"]', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input',{ bubbles:true }));
  },value);

  const original = await current();
  assert.equal(original.type, 'sheets3d');
  assert.equal(original.sheets.sheen, .85);
  await range('Layers',7);
  assert.equal((await current()).sheets.layers,7);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(),original);
  await page.click('[aria-label=Redo]');
  assert.equal((await current()).sheets.layers,7);
  await page.click('.quick-side summary');
  await range('Hue',120);
  assert.notDeepEqual((await current()).colors,original.colors);
  await range('Hue',0);
  assert.deepEqual((await current()).colors,original.colors);

  await open();
  assert.equal((await page.$$('dialog[open] .pick')).length, files.length);
  await page.click('[aria-label="Favorite Cobalt"]');
  await page.click('dialog .close');
  await open();
  assert.equal(await page.$eval('[aria-label="Favorite Cobalt"]',el=>el.getAttribute('aria-pressed')),'true');
  await page.keyboard.press('Escape');
  await pick('Dunes','colors');
  const recolored = await current();
  assert.equal(recolored.type, 'sheets3d');
  assert.equal(recolored.sheets.layers,7);
  assert.notDeepEqual(recolored.colors,original.colors);
  await pick('Cabana','shape');
  const remix = await current();
  assert.equal(remix.type,'bands2d');
  assert.deepEqual(remix.colors,recolored.colors);
  await page.click('.switch');
  await page.waitForSelector('.panel-right .inspector');
  await page.click('.switch');
  assert.deepEqual(await current(),remix);

  for (const [type,name] of byType) {
    await pick(name);
    const recipe = await current();
    assert.equal(recipe.type,type);
    await page.waitForSelector('.canvas-host canvas');
    if (type.endsWith('2d')) {
      await page.waitForFunction(() => document.querySelector('.canvas-host canvas')?.width === 1920);
    }
    assert.equal(await page.$('.quick-side [role=alert]'),null);
    console.log('Opened',name,type);
  }
  await page.setViewport({ width:390,height:844,isMobile:true,hasTouch:true });
  await page.waitForSelector('.canvas-host canvas');
  await page.waitForFunction(() => document.querySelector('.quick-side select')?.value === 'polygon2d');
  await open();
  assert.ok(await page.$eval('dialog', el => el.scrollWidth <= el.clientWidth + 1));
  const input = await page.$('dialog input[type=file]');
  await input.uploadFile(recipes+'Cobalt.json');
  await page.waitForSelector('dialog[open]',{hidden:true});
  assert.deepEqual(await current(),original);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390);
  assert.deepEqual(errors, []);
  console.log('Editor gallery, history, palettes and mobile import verified.');
} finally {
  await browser.close();
}
