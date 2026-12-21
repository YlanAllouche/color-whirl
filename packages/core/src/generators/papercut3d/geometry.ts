import * as THREE from 'three';
import { createRng, type PaperCut3DConfig } from '../../types.js';

type Paper = PaperCut3DConfig['paper'];
const tau = Math.PI * 2;

// Accumulate positive widths from the smallest hole out. All rings share
// angular samples, so even the straight chords between samples stay nested.
export function paperContours(p: Paper, seed: number, segments: number) {
  const rng = createRng(seed);
  const [a, b, c, d, e] = Array.from({ length: 5 }, () => rng() * tau);
  const rings = Array.from({ length: p.layers }, () => new Float64Array(segments));
  for (let j = 0; j < segments; j++) {
    const t = tau * j / segments;
    const angle = t + 0.18 * Math.sin(2 * t + a) + 0.08 * Math.sin(3 * t + b);
    const shape = 1 + p.variation * (
      0.24 * Math.sin(p.lobes * angle + c) + 0.17 * Math.sin(2 * t + d) +
      0.11 * Math.cos((p.lobes + 1) * t + a) + 0.06 * Math.cos(7 * t + e));
    // Ease away high-frequency folds at the tightest cut.
    let radius = p.aperture * (1 + (shape - 1) * (1 - 0.8 * p.evolution));
    rings[p.layers - 1][j] = radius;
    for (let i = 1; i < p.layers; i++) {
      const phase = (i - 0.5) / (p.layers - 1) * tau;
      const drift = 0.53 * Math.sin(2 * angle + phase + e) +
        0.39 * Math.cos(p.lobes * t - phase + b);
      radius += (p.radius - p.aperture) / (p.layers - 1) * shape * (1 + p.evolution * drift);
      rings[p.layers - 1 - i][j] = radius;
    }
  }
  return rings;
}

// Each sheet sweeps a closed cross-section around its hole. A semicircle
// joins the two faces at the lip. Curl lifts both faces together, within
// the layer's own depth interval, including at minimum spacing.
function sheet(p: Paper, ring: Float64Array, outside: number) {
  const half = Math.min(0.032, p.spacing * 0.24);
  const lift = p.curl * Math.min(0.24, (p.spacing - 2 * half) * 0.86);
  const profile = [
    [outside, half, 0], [outside - half, half, 0],
    ...[1, 0.65, 0.36, 0.16].map(u => [half + u * 0.78, half, (1 - u) ** 2]),
    ...Array.from({ length: 9 }, (_, i) => {
      const theta = Math.PI * i / 8;
      return [half * (1 - Math.sin(theta)), half * Math.cos(theta), 1];
    }),
    ...[0.16, 0.36, 0.65, 1].map(u => [half + u * 0.78, -half, (1 - u) ** 2]),
    [outside - half, -half, 0], [outside, -half, 0]
  ];
  const n = ring.length;
  const positions = [], uv = [], indices = [];
  const rotation = THREE.MathUtils.degToRad(p.rotation);
  for (const [k, [offset, z, bend]] of profile.entries()) {
    for (let j = 0; j < n; j++) {
      const t = tau * j / n;
      const outer = k < 2 || k >= profile.length - 2;
      const r = outer ? offset : ring[j] + offset;
      const x = r * p.stretch * Math.cos(t);
      const y = r * Math.sin(t);
      positions.push(x * Math.cos(rotation) - y * Math.sin(rotation),
        y * Math.cos(rotation) + x * Math.sin(rotation),
        z + bend * lift * (0.67 + 0.33 * Math.sin(3 * t + ring[j])));
      uv.push(x / 10, y / 10);
      const next = (k + 1) % profile.length;
      const a = k * n + j, b = k * n + (j + 1) % n;
      const c = next * n + j, d = next * n + (j + 1) % n;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Retain only the last CPU mesh. Views own separate GPU resources and may
// be disposed independently during camera moves and concurrent exports.
let cached: { key: string; sheets: THREE.BufferGeometry[] } | undefined;
export function paperGeometry({ paper, seed, geometry }: PaperCut3DConfig) {
  const segments = 192 + Math.round(THREE.MathUtils.clamp(Number(geometry.quality) || 0, 0, 1) * 192);
  const key = JSON.stringify([paper, seed, segments]);
  if (cached?.key !== key) {
    const rings = paperContours(paper, seed, segments);
    const outside = Math.max(22, Math.max(...rings[0]) + 2);
    cached = { key, sheets: rings.map(ring => sheet(paper, ring, outside)) };
  }
  return cached.sheets.map(mesh => mesh.clone());
}
