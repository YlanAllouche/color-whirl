import { BufferAttribute, BufferGeometry, MathUtils, Vector3 } from 'three';
import { createRng, type Sculpture3DConfig } from '../../types.js';
import { createMeshScene, renderMeshScene, type MeshSceneOptions } from '../mesh-scene.js';
import { sweepFrames, sweepRadius } from './frames.js';

type Shape = Sculpture3DConfig['sculpture'];
const turn = 2 * Math.PI;

function section(shape: Shape, angle: number) {
  const x = Math.cos(angle), y = Math.sin(angle);
  // All sections fit the unit disk, including the corners and flute crests.
  const r = shape.profile === 'rounded' ? (4 * (x ** 6 + y ** 6)) ** (-1 / 6)
    : shape.profile === 'fluted' ? 0.88 + 0.12 * Math.cos(8 * angle) : 1;
  return { x: r * x, y: r * y * shape.thickness };
}

function sweep(shape: Shape, seed: number, quality: number, sides: number) {
  const rng = createRng(seed);
  const segments = 320 + Math.round(384 * quality);
  const frames = sweepFrames(shape, segments, turn * rng());
  const phase = turn * rng();
  const radius = sweepRadius(shape);
  const profile = Array.from({ length: sides }, (_, j) => section(shape, turn * j / sides));
  const positions = new Float32Array(segments * sides * 3);
  const point = new Vector3();
  for (let i = 0; i < segments; i++) {
    const { center, normal, binormal, u } = frames[i];
    const scale = radius * (1 - shape.taper * (0.5 + 0.5 * Math.cos(turn * shape.repeats * u + phase)));
    for (let j = 0; j < sides; j++) {
      const { x, y } = profile[j];
      point.copy(center).addScaledVector(normal, scale * x).addScaledVector(binormal, scale * y);
      point.toArray(positions, (i * sides + j) * 3);
    }
  }

  // Weld both periodic boundaries. Adjacent palette bands share vertices and
  // normals, so the highlights cross the color boundaries without a crease.
  const geometry = new BufferGeometry();
  const count = segments * sides;
  const indices = count > 65535 ? new Uint32Array(count * 6) : new Uint16Array(count * 6);
  let offset = 0;
  for (let j = 0; j < sides; j++) {
    const next = (j + 1) % sides;
    for (let i = 0; i < segments; i++) {
      const row = i * sides, following = ((i + 1) % segments) * sides;
      indices[offset++] = row + j;
      indices[offset++] = row + next;
      indices[offset++] = following + next;
      indices[offset++] = row + j;
      indices[offset++] = following + next;
      indices[offset++] = following + j;
    }
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  // Periodic centered differences avoid a diagonal bias at the seam. Give
  // anisotropic finishes a continuous direction along the sweep.
  const normals = new Float32Array(count * 3), tangents = new Float32Array(count * 4);
  const along = new Vector3(), across = new Vector3();
  for (let k = 0; k < count; k++) {
    const row = k - k % sides;
    along.fromArray(positions, 3 * ((k + sides) % count))
      .sub(point.fromArray(positions, 3 * ((k + count - sides) % count))).normalize();
    across.fromArray(positions, 3 * (row + (k + 1) % sides))
      .sub(point.fromArray(positions, 3 * (row + (k + sides - 1) % sides)));
    across.cross(along).normalize().toArray(normals, 3 * k);
    along.toArray(tangents, 4 * k);
    tangents[4 * k + 3] = -1;
  }
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('tangent', new BufferAttribute(tangents, 4));
  return geometry;
}

let cached: { key: string; geometry: BufferGeometry } | undefined;

export function createSculptureGeometry(config: Sculpture3DConfig) {
  const { bands, rotation, ...shape } = config.sculpture;
  const quality = MathUtils.clamp(Number(config.geometry.quality) || 0, 0, 1);
  const sides = 64 + 16 * Math.round(4 * quality);
  const key = JSON.stringify([config.seed, shape, quality]);
  if (cached?.key !== key) cached = { key, geometry: sweep(config.sculpture, config.seed, quality, sides) };
  const geometry = cached.geometry.clone();
  const strip = geometry.index!.count / sides;
  for (let i = 0; i < bands; i++) {
    const start = Math.round(i * sides / bands), end = Math.round((i + 1) * sides / bands);
    geometry.addGroup(start * strip, (end - start) * strip, i);
  }
  return geometry;
}

export function createSculpture3DScene(config: Sculpture3DConfig, options?: MeshSceneOptions) {
  return createMeshScene(config, createSculptureGeometry(config), config.sculpture.rotation, options);
}

export function renderSculpture3DToCanvas(config: Sculpture3DConfig, canvas?: HTMLCanvasElement) {
  return renderMeshScene(config, createSculpture3DScene(config, { canvas }));
}
