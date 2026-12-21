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
    const radius = 0.65 + layer * s.spacing;
    for (let i = 0; i <= columns; i++) {
      const a = TAU * s.wrap * i / columns;
      const angle = a + s.asymmetry * (0.38 * Math.sin(a + phase) + 0.14 * Math.sin(2 * a + secondary));
      const wave = Math.cos(s.folds * angle + orientation);
      const pleat = 1 + s.amplitude * (0.65 * wave + 0.23 * s.asymmetry * Math.sin((s.folds + 2) * angle + phase));
      const rim = radius * pleat;
      const rise = 1.2 * Math.sin(a + phase) + 0.55 * Math.cos(2 * a + secondary);
      for (let j = 0; j <= rows; j++) {
        const t = j / rows;
        const r = rim * (1 - s.pinch * Math.sin(1.8 * t));
        const theta = a + twist * t + s.curlStrength * (r * 0.5 - 1);
        const x = r * Math.cos(theta);
        const z = r * Math.sin(theta);
        const y = 3 - 6 * t + s.asymmetry * rise + 0.25 * r;
        positions.setXYZ(j * (columns + 1) + i, x, y, z);
      }
    }
    geometry.rotateZ(tilt);
    geometry.computeVertexNormals();
    return geometry;
  });
}
