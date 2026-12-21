import assert from 'node:assert/strict';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { paperContours, paperGeometry } from './generators/papercut3d/geometry.js';
import {
  generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig, pruneWallpaperConfigForType
} from './types.js';

const random = () => generateRandomConfigNoPresetsFromSeed(374, 'papercut3d');
assert.deepEqual(random(), random());
const pruned = pruneWallpaperConfigForType(random());
assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(pruned)))), pruned);
assert.ok(!('paper' in pruneWallpaperConfigForType(normalizeWallpaperConfig({ type: 'sheets3d', paper: {} }))));

const config = normalizeWallpaperConfig({
  type: 'papercut3d', paper: {
    layers: 99, spacing: -1, aperture: 3, radius: 3.1, lobes: 9, evolution: 1, variation: 1, curl: 1
  }
});
assert.ok(config.type === 'papercut3d');
const p = config.paper;
assert.equal(p.layers, 18);
assert.equal(p.spacing, 0.01);
const contours = (seed: number) => paperContours(p, seed, 256);
assert.deepEqual(contours(42), contours(42));
assert.notDeepEqual(contours(42), contours(43));
for (let seed = 0; seed < 64; seed++) {
  const rings = contours(seed);
  for (const [i, ring] of rings.entries()) {
    assert.ok(ring.every((r, j) => r > 0 && (!i || r < rings[i - 1][j])));
  }
}

const material = new MeshBasicMaterial({ side: DoubleSide });
const ray = (x: number) => new Raycaster(new Vector3(x, 0.013, 1), new Vector3(0, 0, -1));
for (const geometry of paperGeometry(config)) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  assert.ok(max.z - min.z < p.spacing);
  assert.ok(geometry.getAttribute('normal').array.every(Number.isFinite));
  const mesh = new Mesh(geometry, material);
  assert.equal(ray(0).intersectObject(mesh).length, 0);
  assert.equal(ray(8).intersectObject(mesh).length, 2);
  // Every directed edge has exactly one opposite edge, including both seams.
  const edges = new Set<number>();
  const vertices = geometry.getAttribute('position').count;
  const index = geometry.index!.array;
  for (let i = 0; i < index.length; i++) {
    const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1];
    assert.notEqual(a, b);
    assert.ok(!edges.has(a * vertices + b));
    if (!edges.delete(b * vertices + a)) edges.add(a * vertices + b);
  }
  assert.equal(edges.size, 0);
}
console.log('Paper Cut nesting, through-holes, closed rims and minimum spacing verified.');
