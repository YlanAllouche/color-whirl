import assert from 'node:assert/strict';
import { Mesh, MeshPhysicalMaterial, Scene, ShaderLib, Vector3 } from 'three';
import {
  DEFAULT_PEARLESCENT, applyStudioPreset, STUDIO_PRESETS, createSurfaceMaterial, createStickMeshMaterial,
  materialPreset, normalizeWallpaperConfig, pruneWallpaperConfigForType, updatePearlescent,
  encodeAppStateToBase64Url, decodeAppStateFromBase64Url
} from './index.js';

const settings = (pearlescent?: unknown) =>
  normalizeWallpaperConfig({ texture: 'pearlescent', textureParams: { pearlescent } }).textureParams.pearlescent;
assert.deepEqual(settings(), DEFAULT_PEARLESCENT);
assert.deepEqual(settings({ shift: Infinity, strength: null, softness: 'bad' }), DEFAULT_PEARLESCENT);
assert.deepEqual(settings({ shift: -350, strength: -1, softness: 2 }), { shift: -300, strength: 0, softness: 1 });
assert.deepEqual(settings({ shift: 360, strength: 2, softness: 0 }), { shift: 300, strength: 1, softness: 0 });

const moonrise = STUDIO_PRESETS.find(p => p.name === 'Moonrise');
assert.ok(moonrise);
const edited = { shift: -135, strength: 0.64, softness: 0.32 };
for (const type of ['spheres3d', 'sheets3d', 'triangles3d', 'liquid3d', 'papercut3d', 'svg3d', 'popsicle']) {
  const config = normalizeWallpaperConfig({ type, texture: 'satin', textureParams: { satin: { direction: 62 } } });
  assert.equal(config.textureParams.pearlescent, undefined);
  config.lighting = applyStudioPreset(config.lighting, moonrise);
  const before = structuredClone(config);
  Object.assign(config, materialPreset('pearlescent', config.textureParams));
  config.textureParams.pearlescent = { ...edited };
  assert.deepEqual(config, { ...before, texture: 'pearlescent', textureParams: { ...before.textureParams, pearlescent: edited } });
  const c = pruneWallpaperConfigForType(config);
  const m = type === 'sheets3d' ? 'path' : 'hybrid';
  const state = decodeAppStateFromBase64Url(encodeAppStateToBase64Url({ v: 1, c, m, f: 'png' }));
  for (const input of [JSON.parse(JSON.stringify(c)), state.c]) {
    assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(input)), c);
  }
  Object.assign(config, materialPreset('satin', config.textureParams));
  assert.deepEqual(config.textureParams.satin, before.textureParams.satin);
  Object.assign(config, materialPreset('pearlescent', config.textureParams));
  assert.deepEqual(config.textureParams.pearlescent, edited);
}

// Exercise the same material hooks as the renderer, including cloned stick walls.
const cfg = normalizeWallpaperConfig({ type: 'popsicle', texture: 'pearlescent', facades: { side: { enabled: true } } });
const split = createStickMeshMaterial(cfg, 0, '#543210', 1, 0.8);
assert.ok(Array.isArray(split));
const scene = new Scene();
scene.add(new Mesh(undefined, split));
const uniforms = split.map(material => {
  assert.ok(material instanceof MeshPhysicalMaterial);
  assert.equal(material.opacity, 0.8);
  const shader = { uniforms: {}, fragmentShader: ShaderLib.physical.fragmentShader };
  Reflect.apply(material.onBeforeCompile, material, [shader]);
  const uniform = Reflect.get(shader.uniforms, 'pearlSettings');
  assert.ok(uniform.value instanceof Vector3);
  assert.match(shader.fragmentShader, /dot\(normal, pearlView\)/);
  return uniform.value;
});
updatePearlescent(scene, edited);
for (const value of uniforms) assert.deepEqual(value.toArray(), [-Math.PI * 0.75, edited.strength, edited.softness]);
cfg.palette.overrides = [{ enabled: true, texture: { type: 'satin' } }];
const override = createSurfaceMaterial(cfg, 0, '#543210', 1, 1);
assert.ok(override instanceof MeshPhysicalMaterial && override.userData.satin);
assert.ok(!override.customProgramCacheKey().includes('pearlescent'));
