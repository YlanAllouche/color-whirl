import assert from 'node:assert/strict';
import { normalizeSoftbox, SOFTBOX_PRESETS } from './config/softbox.js';
import { applyStudioPreset, STUDIO_PRESETS } from './config/studio.js';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

assert.equal(normalizeSoftbox(null), undefined);
assert.equal(normalizeSoftbox([]), undefined);
assert.deepEqual(normalizeSoftbox({
  enabled: 'true', size: Infinity, shape: 'constructor', power: -1, softness: 10,
  elevation: 180, rotation: -500, azimuth: '20'
}), { ...SOFTBOX_PRESETS.Window, enabled: false, power: 0, softness: 1, elevation: 85, rotation: -90 });
for (const type of ['spheres3d', 'triangles3d', 'papercut3d', 'popsicle', 'svg3d', 'sheets3d']) {
  const config = normalizeWallpaperConfig({ type, texture: 'satin' });
  assert.equal('softbox' in config.lighting, false);
  for (const softbox of Object.values(SOFTBOX_PRESETS)) {
    const lighting = { ...config.lighting, softbox };
    const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ ...config, lighting }));
    assert.deepEqual(c, { ...pruneWallpaperConfigForType(config), lighting });
    const encoded = encodeAppStateToBase64Url({ v: 1, m: 'raster', f: 'png', c });
    assert.deepEqual(decodeAppStateFromBase64Url(encoded).c.lighting.softbox, softbox);
    assert.deepEqual(applyStudioPreset(lighting, STUDIO_PRESETS[1]).softbox, softbox);
  }
}
