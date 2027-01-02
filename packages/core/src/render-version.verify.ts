import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import {
  DEFAULT_CONFIG_BY_TYPE, UnsupportedRenderVersionError, createWallpaperScene,
  decodeAppStateFromBase64Url, encodeAppStateToBase64Url, exportToSVG,
  generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig, pruneWallpaperConfigForType,
  renderWallpaperToCanvas, resolveRenderVersion, type WallpaperConfig
} from './index.js';

const encodeRaw = (c: unknown) => Buffer.from(JSON.stringify({ v: 1, c, f: 'png', m: 'raster' })).toString('base64url');

test('defaults and seeded recipes declare the renderer for every generator', () => {
  for (const config of Object.values(DEFAULT_CONFIG_BY_TYPE)) {
    assert.equal(config.renderVersion, 1, config.type);
    assert.equal(generateRandomConfigNoPresetsFromSeed(42, config.type).renderVersion, 1, config.type);
  }
});

test('legacy looks match explicit v1 through save, reopen and share', () => {
  const dir = new URL('../../web/src/lib/gallery/recipes/', import.meta.url);
  const files = readdirSync(dir).filter(name => name.endsWith('.json'));
  assert.ok(files.length >= 140);
  for (const name of files) {
    const recipe = JSON.parse(readFileSync(new URL(encodeURIComponent(name), dir), 'utf8'));
    const { renderVersion, ...legacy } = recipe;
    const explicit = { ...legacy, renderVersion: 1 };
    const normalized = normalizeWallpaperConfig(legacy);
    assert.deepEqual(normalized, normalizeWallpaperConfig(explicit), name);
    const saved = JSON.parse(JSON.stringify(pruneWallpaperConfigForType(normalized)));
    assert.equal(saved.renderVersion, 1, name);
    assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(saved)),
      pruneWallpaperConfigForType(normalized), name);
    assert.deepEqual(decodeAppStateFromBase64Url(encodeRaw(legacy)).c, explicit, name);
    const state = { v: 1, c: legacy as WallpaperConfig, f: 'webp', m: 'hybrid' } as const;
    const encoded = encodeAppStateToBase64Url(state);
    assert.deepEqual(JSON.parse(Buffer.from(encoded, 'base64url').toString()), { ...state, c: explicit }, name);
    assert.ok(!('renderVersion' in legacy));
  }
});

test('reject invalid and unsupported versions before defaults or renderer dispatch', async () => {
  assert.equal(resolveRenderVersion(undefined), 1);
  assert.equal(resolveRenderVersion(1), 1);
  for (const renderVersion of [null, false, '1', 0, -1, 1.5, 2, [], {}]) {
    const c = { type: 'bands2d', renderVersion } as WallpaperConfig;
    for (const run of [
      () => normalizeWallpaperConfig(c), () => pruneWallpaperConfigForType(c),
      () => decodeAppStateFromBase64Url(encodeRaw(c)),
      () => encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' }),
      () => createWallpaperScene(c), () => renderWallpaperToCanvas(c)
    ]) assert.throws(run, UnsupportedRenderVersionError);
    await assert.rejects(exportToSVG(c), UnsupportedRenderVersionError);
  }
});
