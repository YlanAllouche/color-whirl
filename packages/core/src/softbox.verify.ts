import { RectAreaLight, Scene, Vector3 } from 'three';
import { updateSoftbox } from './generators/softbox.js';
import { addSceneLighting } from './generators/studio.js';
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
for (const type of ['spheres3d', 'triangles3d', 'liquid3d', 'papercut3d', 'popsicle', 'svg3d', 'sheets3d']) {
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

const { lighting, shadows } = normalizeWallpaperConfig({ type: 'spheres3d' });
const scene = new Scene();
const rectangles = () => scene.children.filter((o): o is RectAreaLight => o instanceof RectAreaLight);
const box = SOFTBOX_PRESETS.Window;
const on = { ...lighting, softbox: box, keyColor: '#ff8040' };
addSceneLighting(scene, on, shadows);
const [center, spread] = rectangles();
assert.equal(rectangles().length, 2);
assert.equal(center.color.getHexString(), 'ff8040');
assert.equal(center.width / center.height, 2);
assert.equal(spread.width, center.width * 2);
const flux = center.power + spread.power;
const position = center.position.clone();
const orientation = center.quaternion.clone();
updateSoftbox(scene, { ...on, softbox: { ...box, rotation: 0 } });
assert.ok(center.quaternion.angleTo(orientation) > 1.5);
assert.deepEqual(center.position, position);
updateSoftbox(scene, { ...on, softbox: { ...box, size: 18, shape: 'strip', azimuth: 45, elevation: 0, softness: 0 } });
assert.equal(rectangles()[0], center);
assert.equal(rectangles()[1], spread);
assert.equal(center.width, 18);
assert.equal(center.width / center.height, 5);
assert.equal(spread.power, 0);
assert.ok(Math.abs(center.power - flux) < 1e-8);
assert.ok(center.position.x > 0 && position.x < 0);
assert.ok(new Vector3(0, 0, -1).applyQuaternion(center.quaternion).dot(center.position.clone().normalize()) < -0.999);
for (const off of [lighting, { ...on, enabled: false }, { ...on, softbox: { ...box, enabled: false } },
  { ...on, softbox: { ...box, power: 0 } }]) {
  updateSoftbox(scene, on);
  updateSoftbox(scene, off);
  assert.equal(rectangles().length, 0);
}
