import * as THREE from 'three';
import { createRng, type Sheets3DConfig } from '../types.js';

const TAU = 2 * Math.PI;

export function createFoldedLayers(config: Sheets3DConfig): THREE.BufferGeometry[] {
  const s = config.sheets;
  const rng = createRng(config.seed);
  const phase = rng() * TAU;
  const secondary = rng() * TAU;
  const orientation = rng() * TAU;
  const quality = THREE.MathUtils.clamp(config.geometry.quality, 0, 1);
  const columns = Math.ceil(s.wrap * (120 + 24 * s.folds) * (0.6 + quality));
  const rows = Math.round(24 + quality * 48);
  const twist = THREE.MathUtils.degToRad(s.twistDeg);
  const tilt = THREE.MathUtils.degToRad(s.tiltDeg);

  // Build a family of nested cross sections. Every layer uses the same
  // deformation, so the narrow pleats stay together as the stack twists.
  return Array.from({ length: s.layers }, (_, layer) => {
    const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
    const positions = geometry.getAttribute('position');
    const radius = 0.38 + layer * s.spacing;
    for (let i = 0; i <= columns; i++) {
      const a = TAU * s.wrap * i / columns;
      const angle = a + s.asymmetry * (0.38 * Math.sin(a + phase) + 0.14 * Math.sin(2 * a + secondary));
      const wave = Math.cos(s.folds * angle + orientation);
      const pleat = 1 + s.amplitude * (0.65 * wave + 0.23 * s.asymmetry * Math.sin((s.folds + 2) * angle + phase));
      const rim = radius * pleat;
      const rise = 1.2 * Math.sin(a + phase) + 0.55 * Math.cos(2 * a + secondary);
      for (let j = 0; j <= rows; j++) {
        // Parameterize deformations by world height. Using the local row
        // here would rotate neighboring layers differently at the same height.
        const y = 3.8 - 0.48 * radius + s.asymmetry * rise - 7.5 * j / rows;
        const t = (3.8 - y) / 7.5;
        const r = rim * (1 - 0.85 * s.pinch * Math.sin(2.25 * t));
        const theta = a + twist * t + s.curlStrength * (r * 0.45 - 1);
        const x = r * Math.cos(theta);
        const z = r * Math.sin(theta);

        positions.setXYZ(j * (columns + 1) + i, x, y, z);
      }
    }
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
