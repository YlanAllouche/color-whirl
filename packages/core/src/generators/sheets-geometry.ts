import { createSweptLayers } from './sheet-sweep.js';
import * as THREE from 'three';
import { createRng, type Sheets3DConfig } from '../types.js';

export const SHEET_HEIGHT = 7.5;
const TAU = 2 * Math.PI;

export function createFoldedLayers(config: Sheets3DConfig): THREE.BufferGeometry[] {
  const s = config.sheets;
  const rng = createRng(config.seed);
  const phase = rng() * TAU;
  const secondary = rng() * TAU;
  const orientation = rng() * TAU;
  const quality = THREE.MathUtils.clamp(config.geometry.quality, 0, 1);
  if (s.form === 'cascade' || s.form === 'wave') return createSweptLayers(config, quality);
  const columns = Math.ceil(s.wrap * (120 + 24 * s.folds) * (0.6 + quality));
  const rows = Math.round(24 + quality * 48);
  const twist = THREE.MathUtils.degToRad(s.twistDeg);
  const tilt = THREE.MathUtils.degToRad(s.tiltDeg);

  // Build a family of nested cross sections. Every layer uses the same
  // deformation, so the narrow pleats stay together as the stack twists.
  return Array.from({ length: s.layers }, (_, layer) => {
    const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
    const positions = geometry.getAttribute('position');
    const gaps = new Float32Array(positions.count);
    const layerT = layer / Math.max(1, s.layers - 1);
    const radius = 0.75 + layer * s.spacing * (1.35 - 0.35 * layerT);
    for (let i = 0; i <= columns; i++) {
      const a = TAU * s.wrap * i / columns;
      const angle = a + s.asymmetry * (0.24 * Math.sin(a + phase) + 0.1 * Math.sin(2 * a + secondary));
      const foldAngle = s.folds * angle + orientation;
      const wave = Math.cos(foldAngle - 0.32 * Math.sin(foldAngle));
      const pleat = 1 + s.amplitude * (0.60 * wave + 0.17 * s.asymmetry * Math.sin((s.folds + 2) * angle + phase));
      const rim = radius * pleat;
      const rise = 0.68 * Math.sin(a + phase) + 0.58 * Math.cos(2 * a + secondary)
        + 0.54 * Math.sin(3 * a + layerT * 3.4 + phase);
      const flute = s.fluting ? 0.46 * s.fluting * Math.sin(s.fluteCount * a + layerT * Math.PI) : 0;
      const crown = 3.4 + s.asymmetry * rise + 0.58 * Math.sin(Math.PI * layerT)
        + flute + (s.layerRise || 0) * (layerT - 0.5);
      for (let j = 0; j <= rows; j++) {
        // Parameterize deformations by world height. Using the local row
        // here would rotate neighboring layers differently at the same height.
        const y = crown - SHEET_HEIGHT * j / rows;
        const t = (3.8 - y) / SHEET_HEIGHT;
        const r = rim * (1 - 0.85 * s.pinch * Math.tanh(2.25 * t));
        const theta = a + twist * t + s.curlStrength * (r * 0.35 - 1);
        const x = r * Math.cos(theta) + s.curlStrength * 0.75 * Math.sin(y * 0.94);
        const z = r * Math.sin(theta) + s.asymmetry * 0.58 * Math.cos(x * 1.3 + phase);

        const index = j * (columns + 1) + i;
        positions.setXYZ(index, x, y, z);
        // Local separation contracts at the valleys and toward the base.
        gaps[index] = s.spacing * (1.35 - 0.7 * layerT) * r / radius;
      }
    }
    geometry.setAttribute('sheetGap', new THREE.BufferAttribute(gaps, 1));
    geometry.rotateZ(tilt);
    geometry.computeVertexNormals();
    if (s.wrap === 1) {
      // The UV seam has two copies of each vertex. Share their normals.
      const normals = geometry.getAttribute('normal');
      const normal = new THREE.Vector3();
      const other = new THREE.Vector3();
      for (let row = 0; row <= rows; row++) {
        const start = row * (columns + 1);
        normal.fromBufferAttribute(normals, start);
        other.fromBufferAttribute(normals, start + columns);
        normal.add(other).normalize();
        normals.setXYZ(start, normal.x, normal.y, normal.z);
        normals.setXYZ(start + columns, normal.x, normal.y, normal.z);
      }
    }
    return geometry;
  });
}
