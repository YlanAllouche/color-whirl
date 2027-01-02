import assert from 'node:assert/strict';
import { InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene } from 'three';
import { createHybridInput, hybridSamples, supportsHybrid } from './generators/hybrid-light.js';
import { traceHybridLight } from './generators/hybrid-trace.js';
import { DEFAULT_CONFIG_BY_TYPE, normalizeWallpaperConfig } from './types.js';

const config = normalizeWallpaperConfig({ type: 'spheres3d' });
assert.ok(supportsHybrid(config));
assert.equal(hybridSamples(config), 24);
config.lighting.traceSamples = 500;
assert.equal(hybridSamples(config), 128);
config.lighting.traceSamples = 12;
assert.deepEqual(Object.values(DEFAULT_CONFIG_BY_TYPE).filter(supportsHybrid).map(c => c.type).sort(),
  ['filaments3d', 'liquid3d', 'papercut3d', 'popsicle', 'relief3d', 'sculpture3d', 'spheres3d', 'svg3d', 'triangles3d']);

const scene = new Scene();
const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 10);
camera.position.z = 4;
const geometry = new PlaneGeometry(4, 4);
scene.add(new Mesh(geometry, new MeshStandardMaterial()));
const input = () => ({ ...createHybridInput(config, scene, camera), width: 16, height: 16 });
const open = traceHybridLight(input());
for (let k = 0; k < open.light.length; k += 4) {
  assert.ok(Math.abs(open.light[k + 3] - 1) < 1e-5);
  assert.equal(open.light[k], 0);
  assert.equal(open.surface[k + 3], -4);
}

// Two red walls are edge-on to the camera. They must occlude the plane and
// return red light without covering any of its primary samples.
const walls = new InstancedMesh(geometry, new MeshStandardMaterial({ color: 0xff0000 }), 2);
walls.setMatrixAt(0, new Matrix4().makeRotationY(Math.PI / 2).setPosition(-2, 0, 2));
walls.setMatrixAt(1, new Matrix4().makeRotationY(-Math.PI / 2).setPosition(2, 0, 2));
scene.add(walls);
const enclosed = input();
assert.equal(enclosed.surfaces.length, 1);
assert.equal(enclosed.objects.length, 3);
const progress: number[] = [];
const result = traceHybridLight(enclosed, partial => progress.push(partial.samples));
assert.deepEqual(progress, [3, 9]);
assert.equal(result.samples, 12);
assert.deepEqual(result.surface, open.surface);
assert.deepEqual(result.light, traceHybridLight(enclosed).light);
assert.ok(result.light.every(Number.isFinite));
assert.ok(result.light.some((value, k) => k % 4 === 3 && value < 0.8));
assert.ok(result.light.some((value, k) => k % 4 === 0 && value > 0.05));
assert.ok(result.light.every((value, k) => k % 4 === 0 || k % 4 === 3 || value === 0));
// Blue key light cannot bounce red off the walls. Visibility stays achromatic.
config.lighting.keyColor = '#0000ff';
const blue = input();
assert.deepEqual(blue.keyColor, [0, 0, 1]);
const indirect = traceHybridLight({ ...blue, ambient: 0 });
assert.ok(indirect.light.every((v, k) => k % 4 === 3 || v === 0));
const white = traceHybridLight({ ...enclosed, ambient: 0 });
assert.ok(white.light.some((v, k) => k % 4 === 0 && v > 0));
assert.ok(white.light.every((v, k) => k % 4 !== 3 || v === indirect.light[k]));
console.log('Hybrid lighting, instancing, visibility and diffuse color verified.');
