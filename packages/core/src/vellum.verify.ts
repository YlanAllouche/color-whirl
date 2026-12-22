import assert from 'node:assert/strict';
import { Mesh, MeshPhysicalMaterial, Scene, ShaderLib, Vector2 } from 'three';
import {
  addSheetLayers, createSheetLightInput, createStickMeshMaterial, createSurfaceMaterial,
  DEFAULT_VELLUM, SOFTBOX_PRESETS, decodeAppStateFromBase64Url, encodeAppStateToBase64Url,
  materialPreset, normalizeWallpaperConfig, pruneWallpaperConfigForType, updateVellum
} from './index.js';

const settings = (vellum?: unknown) =>
  normalizeWallpaperConfig({ texture: 'vellum', textureParams: { vellum } }).textureParams.vellum;
assert.deepEqual(settings(), DEFAULT_VELLUM);
assert.deepEqual(settings({ diffusion: NaN, fibers: null }), DEFAULT_VELLUM);
assert.deepEqual(settings({ diffusion: 3, fibers: -2 }), { diffusion: 1, fibers: 0 });
assert.deepEqual(settings({ diffusion: 0 }), { diffusion: 0, fibers: DEFAULT_VELLUM.fibers });

const edited = { diffusion: 0.83, fibers: 0.21 };
for (const texture of ['satin', 'pearlescent', 'glass', 'matte']) {
  const config = normalizeWallpaperConfig({
    type: 'svg3d', texture, lighting: { softbox: SOFTBOX_PRESETS.Window },
    textureParams: { satin: { direction: 35 }, pearlescent: { shift: -110 } }
  });
  assert.equal(config.textureParams.vellum, undefined);
  const original = structuredClone(config);
  Object.assign(config, materialPreset('vellum', config.textureParams));
  config.textureParams.vellum = { ...edited };
  const c = pruneWallpaperConfigForType(config);
  const state = decodeAppStateFromBase64Url(encodeAppStateToBase64Url({ v: 1, c, m: 'hybrid', f: 'png' }));
  for (const input of [JSON.parse(JSON.stringify(c)), state.c]) {
    const restored = normalizeWallpaperConfig(input);
    assert.deepEqual(pruneWallpaperConfigForType(restored), c);
    Object.assign(restored, materialPreset(original.texture, restored.textureParams));
    assert.deepEqual(restored, { ...original, textureParams: { ...original.textureParams, vellum: edited } });
  }
}

const cfg = normalizeWallpaperConfig({ type: 'popsicle', texture: 'vellum', facades: { side: { enabled: true } } });
const split = createStickMeshMaterial(cfg, 0, '#553311', 1, 1);
assert.ok(Array.isArray(split));
const scene = new Scene();
scene.add(new Mesh(undefined, split));
const uniforms = split.map(mat => {
  assert.ok(mat instanceof MeshPhysicalMaterial);
  assert.equal(mat.transparent, false);
  assert.equal(mat.depthWrite, true);
  const shader = { uniforms: {}, fragmentShader: ShaderLib.physical.fragmentShader };
  Reflect.apply(mat.onBeforeCompile, mat, [shader]);
  assert.equal(Reflect.get(shader.uniforms, 'vellumSeed').value, cfg.seed >>> 0);
  const value = Reflect.get(shader.uniforms, 'vellumSettings').value;
  assert.ok(value instanceof Vector2);
  return value;
});
updateVellum(scene, edited);
for (const value of uniforms) assert.deepEqual(value.toArray(), [edited.diffusion, edited.fibers]);
assert.equal(createSurfaceMaterial(cfg, 0, '#553311', 1, 0.6).opacity, 0.6);
cfg.palette.overrides = [{ enabled: true, texture: { type: 'satin' } }];
assert.ok(createSurfaceMaterial(cfg, 0, '#553311', 1, 1).userData.satin);

// The material leaves geometry, depth bands and traced diffuse inputs intact.
function layers(texture: string) {
  const config = normalizeWallpaperConfig({
    type: 'sheets3d', texture, sheets: { form: 'cascade', layers: 3, keepLayerOrder: true }, geometry: { quality: 0 }
  });
  assert.equal(config.type, 'sheets3d');
  const scene = new Scene();
  const group = addSheetLayers(scene, config);
  const input = createSheetLightInput(scene, config);
  updateVellum(scene, edited);
  assert.deepEqual(createSheetLightInput(scene, config), input);
  for (const layer of group.children as Mesh[]) {
    assert.ok(layer.material instanceof MeshPhysicalMaterial);
    assert.ok(layer.material.depthWrite && layer.material.polygonOffset);
    assert.equal(layer.renderOrder, 0);
  }
  return input;
}
assert.deepEqual(layers('vellum'), layers('matte'));
