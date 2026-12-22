import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3, type BufferGeometry } from 'three';
import {
  DEFAULT_SCULPTURE3D_CONFIG, generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig,
  pruneWallpaperConfigForType, type Sculpture3DConfig
} from './types.js';
import { sweepFrames } from './generators/sculpture3d/frames.js';
import { createSculptureGeometry } from './generators/sculpture3d/index.js';
import { supportsHybrid } from './generators/hybrid-light.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

type Shape = Sculpture3DConfig['sculpture'];
function recipe(shape: Partial<Shape>): Sculpture3DConfig {
  const c = normalizeWallpaperConfig({ type: 'sculpture3d', sculpture: shape, geometry: { quality: 0 } });
  assert.ok(c.type === 'sculpture3d');
  return c;
}

function checkFrames(shape: Shape) {
  const frames = sweepFrames(shape, 480, 0.42);
  for (const key of ['center', 'tangent', 'normal', 'binormal'] as const) {
    assert.ok(frames[0][key].distanceTo(frames.at(-1)![key]) < 1e-10, key + ' must close');
  }
  for (let i = 1; i < frames.length; i++) {
    const { normal, tangent, binormal } = frames[i];
    assert.ok(Math.abs(normal.dot(tangent)) < 1e-10);
    assert.ok(Math.abs(binormal.length() - 1) < 1e-10);
    assert.ok(normal.dot(frames[i - 1].normal) > 0.95, 'frame flipped');
  }
}

function checkMesh(g: BufferGeometry) {
  const { position, normal, tangent } = g.attributes;
  const index = g.index!.array;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    a.fromBufferAttribute(tangent, i);
    assert.ok(Math.abs(n.length() - 1) < 1e-5 && Math.abs(a.length() - 1) < 1e-5);
    assert.ok(Math.abs(n.dot(a)) < 1e-5);
  }
  for (let i = 0; i < index.length; i += 3) {
    a.fromBufferAttribute(position, index[i]);
    b.fromBufferAttribute(position, index[i + 1]);
    c.fromBufferAttribute(position, index[i + 2]);
    const face = b.sub(a).cross(c.sub(a)).normalize();
    n.fromBufferAttribute(normal, index[i]);
    n.add(a.fromBufferAttribute(normal, index[i + 1])).add(c.fromBufferAttribute(normal, index[i + 2]));
    assert.ok(face.dot(n.normalize()) > 0, 'degenerate face or reversed shading');
  }
  let offset = 0;
  for (const group of g.groups) {
    assert.equal(group.start, offset);
    offset += group.count;
  }
  assert.equal(offset, index.length);
}

for (const path of ['loop', 'trefoil', 'cinquefoil'] as const) {
  for (const twist of [-5, 5]) {
    const config = recipe({
      path, profile: twist < 0 ? 'rounded' : 'fluted', width: 1, thickness: twist < 0 ? 0.12 : 0.65,
      bend: path === 'loop' ? 0 : 1, taper: 0.85, twist, repeats: 6, bands: 12
    });
    checkFrames(config.sculpture);
    checkMesh(createSculptureGeometry(config));
  }
}

// A circular loop has one through-hole, a solid annulus and a clean exterior.
const ring = recipe({ path: 'loop', profile: 'oval', bend: 0, taper: 0, twist: 0, thickness: 1, width: 0.5 });
const g = createSculptureGeometry(ring);
const mesh = new Mesh(g);
const hit = (x: number) => new Raycaster(new Vector3(x, 0.01, 6), new Vector3(0, 0, -1)).intersectObject(mesh).length;
assert.deepEqual([hit(0), hit(1.8), hit(2.1), hit(3), hit(3.9), hit(4.2)], [0, 0, 1, 1, 1, 0]);

// Every directed edge has one opposite, including both periodic seams.
const edges = new Set<number>(), index = g.index!.array, vertices = g.attributes.position.count;
for (let i = 0; i < index.length; i++) {
  const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1];
  edges.add(a * vertices + b);
}
assert.equal(edges.size, index.length);
for (const edge of edges) assert.ok(edges.has((edge % vertices) * vertices + Math.floor(edge / vertices)));
assert.equal(vertices - edges.size / 2 + index.length / 3, 0);

const bad = recipe({ path: 'constructor' as Shape['path'], twist: 2.8, width: 20, thickness: 0, bands: Infinity });
assert.equal(bad.sculpture.path, DEFAULT_SCULPTURE3D_CONFIG.sculpture.path);
assert.equal(bad.sculpture.twist, 3);
assert.equal(bad.sculpture.width, 1);
assert.equal(bad.sculpture.thickness, 0.12);
assert.equal(bad.sculpture.bands, DEFAULT_SCULPTURE3D_CONFIG.sculpture.bands);
const random = () => pruneWallpaperConfigForType(generateRandomConfigNoPresetsFromSeed(47, 'sculpture3d'));
const saved = random();
assert.deepEqual(saved, random());
assert.ok(saved.type === 'sculpture3d' && supportsHybrid(saved));
assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(saved)), saved);
assert.deepEqual(decodeAppStateFromBase64Url(encodeAppStateToBase64Url({ v: 1, c: saved, m: 'hybrid', f: 'png' })).c, saved);
const original = createSculptureGeometry(saved).attributes.position.array;
assert.notDeepEqual(createSculptureGeometry({ ...saved, seed: 321 }).attributes.position.array, original);
assert.deepEqual(createSculptureGeometry({ ...saved, colors: ['#ffffff'] }).attributes.position.array, original);
console.log('Sculpture frames, seams, normals, silhouettes, extreme profiles and recipe round trips verified.');
