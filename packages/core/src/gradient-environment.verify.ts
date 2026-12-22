import assert from 'node:assert/strict';
import { Color, DataUtils, Scene } from 'three';
import { updateGradientEnvironment } from './generators/gradient-environment.js';
import { GRADIENT_PRESETS } from './config/gradient-environment.js';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

for (const type of ['spheres3d', 'triangles3d', 'sheets3d', 'popsicle', 'svg3d', 'papercut3d', 'liquid3d', 'sculpture3d']) {
  const config = normalizeWallpaperConfig({ type, texture: 'pearlescent' });
  assert.equal('gradient' in config.environment, false);
  for (const gradient of Object.values(GRADIENT_PRESETS)) {
    const environment = { enabled: true, style: 'gradient', rotation: 235, intensity: 1.5, gradient };
    const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ ...config, environment }));
    assert.deepEqual(c, { ...pruneWallpaperConfigForType(config), environment });
    const encoded = encodeAppStateToBase64Url({ v: 1, m: 'raster', f: 'png', c });
    assert.deepEqual(decodeAppStateFromBase64Url(encoded).c.environment, environment);
  }
}

const gradientConfig = (gradient?: unknown) => normalizeWallpaperConfig({
  type: 'spheres3d', environment: { style: 'gradient', gradient, intensity: -1, rotation: Infinity }
}).environment;
assert.deepEqual(gradientConfig().gradient, GRADIENT_PRESETS.Aurora);
assert.deepEqual(gradientConfig({ sky: '#AABBCC', horizon: 'blue', ground: 10, tilt: 110 }), {
  enabled: true, style: 'gradient', intensity: 0, rotation: 0,
  gradient: { ...GRADIENT_PRESETS.Aurora, sky: '#aabbcc', tilt: 90 }
});

const scene = new Scene();
const backdrop = scene.background = new Color('#fcaa50');
const env = gradientConfig();
const initial = updateGradientEnvironment(scene, env)!;
const data: unknown = initial.texture.image.data;
assert.ok(data instanceof Uint16Array);
assert.ok(data.some(value => DataUtils.fromHalfFloat(value) > 1));
const turned = { ...env, rotation: 140, intensity: 2, gradient: { ...GRADIENT_PRESETS.Aurora, tilt: -45 } };
updateGradientEnvironment(scene, turned);
assert.equal(scene.environment, initial.texture);
assert.equal(Reflect.get(scene, 'environmentIntensity'), 2);
assert.equal(Reflect.get(scene, 'environmentRotation').x, -Math.PI / 4);
assert.equal(Reflect.get(scene, 'environmentRotation').y, 140 * Math.PI / 180);
let released = 0;
initial.texture.addEventListener('dispose', () => released++);
const changed = updateGradientEnvironment(scene, { ...turned, gradient: GRADIENT_PRESETS.Ember })!;
assert.equal(released, 1);
assert.notEqual(initial.texture, changed.texture);
assert.notDeepEqual(changed.texture.image.data, data);
changed.texture.addEventListener('dispose', () => released++);
initial.dispose();
assert.equal(released, 2);
assert.equal(scene.environment, null);
updateGradientEnvironment(scene, env);
updateGradientEnvironment(scene, { ...env, style: 'studio' });
assert.equal(scene.environment, null);
assert.equal(Reflect.get(scene, 'environmentIntensity'), 1);
assert.equal(Reflect.get(scene, 'environmentRotation').x, 0);
assert.equal(scene.background, backdrop);
