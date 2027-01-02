import { DEFAULT_LIQUID3D_CONFIG } from './config/defaults.js';
import assert from 'node:assert/strict';
import { DEFAULT_STUDIO_FLOOR, normalizeStudioFloor, supportsStudioFloor } from './config/studio-floor.js';
import { DEFAULT_CONFIG_BY_TYPE, normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';
import { BoxGeometry, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, type ShaderMaterial } from 'three';
import { registerFloorSubject, studioFloorSubject, updateStudioFloor } from './generators/studio-floor.js';
import { createHybridInput } from './generators/hybrid-light.js';
import { floorFootprint, MASK_SIZE, paintFloorMask } from './generators/floor-mask.js';

const studioFloor = { ...DEFAULT_STUDIO_FLOOR, enabled: true };
assert.deepEqual(normalizeStudioFloor({ enabled: true }), studioFloor);
assert.deepEqual(normalizeStudioFloor({ enabled: 1, height: -3, softness: NaN, strength: 2 }),
  { ...DEFAULT_STUDIO_FLOOR, height: -0.3, strength: 1 });
assert.equal(normalizeStudioFloor([]), undefined);
for (const type of Object.keys(DEFAULT_CONFIG_BY_TYPE)) {
  const original = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type }));
  assert.ok(!('studioFloor' in original));
  const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type, studioFloor }));
  const supported = ['liquid3d', 'sculpture3d', 'relief3d', 'filaments3d'].includes(type);
  assert.equal(supportsStudioFloor(c.type), supported, type);
  assert.deepEqual(c, supported ? { ...original, studioFloor } : original);
  const saved = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  assert.deepEqual(decodeAppStateFromBase64Url(saved).c.studioFloor, supported ? studioFloor : undefined);
}

const mesh = new Mesh(new BoxGeometry(2, 1, 1), new MeshStandardMaterial());
mesh.position.set(2, -1, 0);
mesh.rotation.z = Math.PI / 2;
const scene = new Scene();
scene.add(mesh);
const config = DEFAULT_LIQUID3D_CONFIG;
const camera = new OrthographicCamera();
const original = createHybridInput(config, scene, camera);
registerFloorSubject(scene, mesh, studioFloor);
assert.equal(studioFloorSubject(scene), mesh);
assert.deepEqual(createHybridInput(config, scene, camera), original);
const plane = scene.children[1] as Mesh;
assert.equal(plane.position.y, -2);
const mask = (plane.material as ShaderMaterial).uniforms.mask.value;
const version = mask.version;
updateStudioFloor(scene, { ...studioFloor, height: -0.1, strength: 0.3 });
assert.equal(plane.position.y, -2.2);
assert.equal(mask.version, version);
updateStudioFloor(scene, { ...studioFloor, softness: 1 });
assert.ok(mask.version > version);
let disposed = false;
mask.addEventListener('dispose', () => { disposed = true; });
updateStudioFloor(scene, undefined);
assert.ok(disposed);
assert.deepEqual(scene.children, [mesh]);

const { depth } = floorFootprint(mesh)!;
const pixels = new Uint8Array(MASK_SIZE * MASK_SIZE * 2);
const center = MASK_SIZE * (MASK_SIZE + 1);
paintFloorMask(depth, 0, pixels);
assert.equal(pixels[center], 255);
assert.equal(pixels[center + 2 * 60], 0);
paintFloorMask(depth, 1, pixels);
assert.ok(pixels[center + 2 * 60] > 0);
for (let i = 0; i < MASK_SIZE; i++) {
  for (const j of [0, MASK_SIZE - 1]) {
    for (const k of [i * MASK_SIZE + j, j * MASK_SIZE + i]) {
      assert.equal(pixels[k * 2] + pixels[k * 2 + 1], 0);
    }
  }
}
