import { verifyHybridGlass } from './hybrid-glass.verify.mjs';
import { verifySurfaceEffects } from './surface-effects.verify.mjs';
import { verifySoftbox } from './softbox.verify.mjs';
import { verifyPearlescent, verifySatin, verifyVellum } from './materials.verify.mjs';
import { verifyTitanium } from './titanium.verify.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer';
import { HISTORY_MERGE_MS } from '../packages/web/src/lib/app/editor/history-timing.js';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyTopography } from './topography.verify.mjs';
import { verifyPacking } from './packing.verify.mjs';
import { verifyWeave } from './weave.verify.mjs';
import { decodeAppStateFromBase64Url, DEFAULT_CONFIG_BY_TYPE, STUDIO_PRESETS, applyStudioPreset } from '../packages/core/dist/index.js';
import { verifyGradientEnvironment } from './gradient-environment.verify.mjs';
import { verifyStudioFloor } from './studio-floor.verify.mjs';
import { verifyBackground } from './background.verify.mjs';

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

const downloads = await mkdtemp(join(tmpdir(), 'colorwhirl-editor-'));
try {
  const page = await browser.newPage();
  const client = await page.target().createCDPSession();
  await client.send('Browser.setDownloadBehavior', {behavior:'allow', downloadPath:downloads, eventsEnabled:true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,280)); });
  page.setDefaultTimeout(20000);
  await page.setViewport({ width: 1360, height: 820 });
  await page.goto(base + '/?look=Cobalt', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.canvas-host canvas');
  const current = async () => {
    // Each snapshot can become the target of a later Undo. Wait in the
    // browser's clock until the next edit will start a separate history entry.
    const href = await page.evaluate(async mergeMs => {
      const end = performance.now() + mergeMs;
      while (performance.now() < end) {
        await new Promise(resolve => setTimeout(resolve, Math.ceil(end - performance.now())));
      }
      return location.href;
    }, HISTORY_MERGE_MS);
    return decodeAppStateFromBase64Url(new URL(href).searchParams.get('cfg')).c;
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
  const waitForSharpSheets = () => page.waitForFunction(() => {
    const canvas = document.querySelector('.canvas-host canvas');
    if (!canvas?.clientWidth) return false;
    const density = Math.max(2, devicePixelRatio);
    return Math.abs(canvas.width - canvas.clientWidth * density) <= 2 &&
      Math.abs(canvas.height - canvas.clientHeight * density) <= 2;
  });

  const original = await current();
  assert.equal(original.type, 'sheets3d');
  assert.equal(original.sheets.sheen, .85);
  assert.equal(original.sheets.keepLayerOrder, true);
  await waitForSharpSheets();
  await page.click('.quick-side .order input');
  assert.equal((await current()).sheets.keepLayerOrder, false);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), original);
  await range('Layers',7);
  assert.equal((await current()).sheets.layers,7);
  await waitForSharpSheets();
  const saved = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Save JSON timed out')), 20000);
    client.on('Browser.downloadProgress', event => {
      if (event.state === 'completed') {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
  await page.click('.tool.save');
  await saved;
  const [file] = await readdir(downloads);
  const savedPath = join(downloads, file);
  const edited = JSON.parse(await readFile(savedPath, 'utf8'));
  assert.equal(edited.renderVersion, 1);
  assert.equal(edited.sheets.layers,7);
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
  assert.deepEqual(await page.$$eval('dialog[open] .tabs button', buttons => buttons.map(b => b.textContent.trim())),
    ['All', '2D', '3D']);
  assert.equal(await page.$$eval('dialog[open] .item button', buttons => buttons.length), files.length);
  await page.click('dialog .close');
  await open();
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
    if (type === 'relief3d') {
      const { verifyRelief } = await import('./relief.verify.mjs');
      await verifyRelief({ page, current, range, recipe });
    }
    if (type === 'filaments3d') {
      const { verifyFilaments } = await import('./filaments.verify.mjs');
      await verifyFilaments({ page, base, current, range, recipe });
    }
    if (type === 'sculpture3d') {
      const { verifySculpture } = await import('./sculpture.verify.mjs');
      await verifySculpture({ page, current, range, recipe });
    }
    if (type === 'liquid3d') {
      assert.equal(await page.$('select[aria-label="Export format"] option[value="svg"]'), null);
      assert.equal(await page.$('select[aria-label="Render mode"] option[value="path"]'), null);
      await range('Attraction', 0.77);
      assert.equal((await current()).liquid.attraction, 0.77);
      await page.click('[aria-label=Undo]');
      assert.deepEqual(await current(), recipe);
      await page.click('[title="Rotate right"]');
      assert.notEqual((await current()).camera.azimuth, recipe.camera.azimuth);
    }
    if (type === 'papercut3d') {
      const options = label => page.$$eval('select[aria-label="' + label + '"] option', nodes => nodes.map(n => n.value));
      assert.deepEqual(await options('Render mode'), ['raster', 'hybrid']);
      assert.deepEqual(await options('Export format'), ['png', 'jpg', 'webp']);
      await page.select('.quick-side select[aria-label="Material"]', 'satin');
      const satin = await current();
      assert.deepEqual(satin, { ...recipe, texture: 'satin',
        textureParams: { ...recipe.textureParams, satin: { strength: 0.8, direction: 0 } } });
      await page.click('[aria-label=Undo]');
      assert.deepEqual(await current(), recipe);
      await range('Layer spacing', 0.01);
      assert.equal((await current()).paper.spacing, 0.01);
      await page.click('[aria-label=Undo]');
      assert.deepEqual(await current(), recipe);
      await page.click('[title="Rotate right"]');
      assert.notEqual((await current()).camera.azimuth, recipe.camera.azimuth);
      await page.click('[title="Reset camera"]');
      assert.deepEqual((await current()).camera, DEFAULT_CONFIG_BY_TYPE.papercut3d.camera);
    }
    if (type === 'moire2d') {
      const settled = () => page.waitForFunction(() => {
        const canvas = document.querySelector('.canvas-host canvas');
        return canvas?.clientWidth && canvas.width === Math.min(1920, Math.round(canvas.clientWidth * devicePixelRatio));
      });
      await settled();
      assert.equal(await page.$('select[aria-label="Export format"] option[value="svg"]'), null);
      const before = await page.$eval('.canvas-host canvas', canvas => canvas.toDataURL());
      await range('Pitch B', 2);
      const dense = await current();
      assert.equal(dense.moire.b.pitch, 2);
      assert.deepEqual(dense.moire.a, recipe.moire.a);
      await settled();
      assert.ok(await page.$eval('.canvas-host canvas', canvas => canvas.toDataURL()) !== before);
      await page.click('.switch');
      const panel = '[data-panel-id="moire2d"]';
      await page.waitForSelector(panel + ' .setting-title');
      const lockPitch = () => page.$eval(panel + ' [aria-label="Pitch B"]', input => input.previousElementSibling.click());
      await lockPitch();
      await page.click(panel + ' .panel-randomize');
      const changed = await current();
      assert.equal(changed.moire.b.pitch, 2);
      assert.deepEqual(changed.colors, dense.colors);
      assert.notDeepEqual(changed.moire.a, dense.moire.a);
      await lockPitch();
      await page.click('.switch');
      await page.click('[aria-label=Undo]');
      assert.deepEqual(await current(), dense);
    } else if (type.endsWith('2d')) {
      await page.waitForFunction(() => document.querySelector('.canvas-host canvas')?.width === 1920);
      if (type === 'topography2d') await verifyTopography({ page, current, range, recipe });
      if (type === 'packing2d') await verifyPacking({ page, current, range });
      if (type === 'weave2d') await verifyWeave({ page, current, range });
    }
    assert.equal(await page.$('.quick-side [role=alert]'),null);
    if (type === 'fluidink2d') {
      assert.equal(await page.$('select[aria-label="Export format"] option[value="svg"]'), null);
      await range('Swirl', 0);
      assert.equal((await current()).fluidInk.swirl, 0);
      await page.click('.switch');
      const panel = '[data-panel-id="fluidink2d"]';
      await page.waitForSelector(panel + ' .setting-title');
      await page.click(panel + ' .setting-title');
      await page.click(panel + ' .panel-randomize');
      const randomized = await current();
      assert.equal(randomized.fluidInk.swirl, 0);
      assert.notEqual(randomized.fluidInk.mixing, recipe.fluidInk.mixing);
      assert.deepEqual(randomized.colors, recipe.colors);
      await page.click(panel + ' .setting-title');
      await page.click('.switch');
      await page.click('[aria-label=Undo]');
      assert.deepEqual((await current()).fluidInk, { ...recipe.fluidInk, swirl: 0 });
    }
    console.log('Opened',name,type);
  }
  // Mobile emulation reloads the page. Select the fixture after that reload
  // so it cannot race the previous page's debounced URL update.
  await page.setViewport({ width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:3 });
  await page.waitForSelector('.gallery-btn');
  await pick(byType.get('polygon2d'));
  await page.waitForSelector('.canvas-host canvas');
  await page.waitForFunction(() => document.querySelector('.quick-side select')?.value === 'polygon2d');
  await open();
  assert.ok(await page.$eval('dialog', el => el.scrollWidth <= el.clientWidth + 1));
  const input = await page.$('dialog input[type=file]');
  const unsupported = { v: 1, c: { ...edited, renderVersion: 2 }, f: 'png', m: 'raster' };
  const futurePath = join(downloads, 'unsupported.json');
  await writeFile(futurePath, JSON.stringify(unsupported));
  await input.uploadFile(futurePath);
  await page.waitForSelector('dialog[open] [role=alert]');
  assert.match(await page.$eval('dialog [role=alert]', el => el.textContent), /renderVersion 2/);
  await input.uploadFile(savedPath);
  await page.waitForSelector('dialog[open]',{hidden:true});
  assert.deepEqual(await current(),edited);
  await waitForSharpSheets();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390);
  // Exercise the worker on a small saved state. A traced import must settle
  // with the same high-density edges and allow switching back to raster.
  const traced = structuredClone(edited);
  Object.assign(traced.sheets, { layers: 2, traceSamples: 4 });
  traced.texture = 'satin';
  traced.textureParams.satin = { strength: 0, direction: 75 };
  const tracedPath = join(downloads, 'traced.json');
  await writeFile(tracedPath, JSON.stringify({ v: 1, c: traced, m: 'path', f: 'png' }));
  await open();
  await (await page.$('dialog input[type=file]')).uploadFile(tracedPath);
  await page.waitForSelector('dialog[open]', { hidden: true });
  const mode = 'select[aria-label="Render mode"]';
  assert.equal(await page.$eval(mode, el => el.value), 'path');
  await page.waitForSelector('.light-progress', { hidden: true, timeout: 60000 });
  await waitForSharpSheets();
  assert.equal(await page.$('.quick-side [role=alert]'), null);
  assert.equal(decodeAppStateFromBase64Url(new URL(page.url()).searchParams.get('cfg')).m, 'path');
  assert.equal(await page.$eval('[aria-label="Satin direction"]', el => el.value), '75');
  await range('Satin stretch', 0.84);
  assert.equal((await current()).textureParams.satin.strength, 0.84);
  assert.ok(await page.$eval('.quick-side aside', el => el.scrollWidth <= el.clientWidth + 1));
  await page.select(mode, 'raster');
  await waitForSharpSheets();
  assert.equal(await page.$('select[aria-label="Light samples"]'), null);
  const hybrid = JSON.parse(await readFile(recipes + 'Candyfloss.json', 'utf8'));
  hybrid.lighting.traceSamples = 4;
  hybrid.texture = 'satin';
  hybrid.textureParams.satin = { strength: 0.72, direction: 35 };
  const hybridPath = join(downloads, 'hybrid.json');
  await writeFile(hybridPath, JSON.stringify({ v: 1, c: hybrid, m: 'hybrid', f: 'png' }));
  await open();
  await (await page.$('dialog input[type=file]')).uploadFile(hybridPath);
  await page.waitForSelector('dialog[open]', { hidden: true });
  assert.equal(await page.$eval(mode, el => el.value), 'hybrid');
  assert.equal((await current()).lighting.traceSamples, 4);
  await page.waitForSelector('.light-progress', { hidden: true, timeout: 60000 });
  assert.equal(await page.$('.quick-side [role=alert]'), null);
  assert.equal(decodeAppStateFromBase64Url(new URL(page.url()).searchParams.get('cfg')).m, 'hybrid');
  await page.select(mode, 'raster');
  await page.waitForSelector('select[aria-label="Light samples"]', { hidden: true });
  const neutral = await current();
  assert.equal(neutral.type, 'spheres3d');
  assert.equal(neutral.texture, 'satin');
  assert.deepEqual(neutral.textureParams.satin, hybrid.textureParams.satin);

  // Studio presets are partial edits. Exercise the narrow inspector and
  // make sure a locked color survives randomization of the lighting panel.
  await page.click('.tool.switch');
  await page.click('.mobile-tab:nth-child(2)');
  const lighting = '.mobile-drawer [data-panel-id="lighting"]';
  await page.click(lighting + ' .panel-header');
  await page.waitForSelector(lighting + ' .studio');
  assert.ok(await page.$eval(lighting + ' .studio', el => el.scrollWidth <= el.clientWidth));
  const preset = STUDIO_PRESETS.find(p => p.name === 'Afterglow');
  await page.$eval(lighting, (el, name) => {
    [...el.querySelectorAll('.preset')].find(b => b.textContent.trim() === name).click();
  }, preset.name);
  const colored = { ...neutral, lighting: applyStudioPreset(neutral.lighting, preset) };
  assert.deepEqual(await current(), colored);
  await page.click('[aria-label=Undo]');
  assert.deepEqual(await current(), neutral);
  await page.click('[aria-label=Redo]');
  assert.deepEqual(await current(), colored);
  // Disabling lighting hides the Studio controls, including the Key lock.
  const enableLock = lighting + ' .checkbox > button.setting-title';
  const keyLock = lighting + ' .colors button.setting-title:has(+ input[aria-label="Key light color"])';
  await page.click(enableLock);
  const softbox = await verifySoftbox({ page, current, lighting, colored });
  await verifyGradientEnvironment({ page, current });
  await page.click(keyLock);
  await page.click(lighting + ' .panel-randomize');
  const randomized = await current();
  assert.equal(randomized.lighting.enabled, true);
  assert.equal(randomized.lighting.keyColor, preset.keyColor);
  assert.deepEqual(randomized.lighting.softbox, softbox);
  assert.deepEqual(randomized.textureParams.satin, hybrid.textureParams.satin);

  // Restore the mobile inspector before the material checks open their recipes.
  await page.click(keyLock);
  await page.click(lighting + ' .softbox .setting-title');
  await page.click(enableLock);
  await page.click(lighting + ' .panel-header');
  await page.click('.tool.switch');
  await page.waitForSelector('.quick-side select[aria-label="Material"]');
  await verifyBackground({ page, current });
  await page.setViewport({ width: 1360, height: 820, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  await verifyTitanium({ page, base, recipes, current, range });
  await verifyVellum({ page, base, recipes, current, range });
  await verifySatin({ page, base, recipes, current, range });
  await verifyPearlescent({ page, base, recipes, current, range });
  await verifyStudioFloor({ page, base, recipes, current, range });
  await verifyHybridGlass(recipes);
  await verifySurfaceEffects(recipes);
  const futureUrl = base + '/?cfg=' + Buffer.from(JSON.stringify(unsupported)).toString('base64url');
  await page.goto(futureUrl);
  await page.waitForSelector('[role=alert]');
  assert.match(await page.$eval('[role=alert]', el => el.textContent), /renderVersion 2/);
  assert.equal(page.url(), futureUrl);
  assert.deepEqual(errors, []);
  console.log('Editor gallery, history, palettes and mobile import verified.');
} finally {
  await browser.close();
  await rm(downloads, {recursive:true,force:true});
}
