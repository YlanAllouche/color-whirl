import { Box3, Vector3 } from 'three';
import { createRng, type Liquid3DConfig } from '../../types.js';

type Liquid = Liquid3DConfig['liquid'];
export type Drop = { x: number; y: number; z: number; radius: number };

export function liquidDrops(settings: Liquid, seed: number): Drop[] {
  const rng = createRng(seed);
  const phase = rng() * 2 * Math.PI;
  const spread = 1 - 0.85 * settings.attraction;
  return Array.from({ length: settings.count }, (_, i) => {
    const a = phase + i * 2.39996323 + (rng() - 0.5) * 0.55;
    const distance = spread * Math.sqrt(i / Math.max(1, settings.count - 1));
    return {
      x: 9.2 * distance * Math.cos(a),
      y: 5.6 * distance * Math.sin(a),
      z: (rng() - 0.5) * 4.5 * spread,
      radius: settings.radius * (i === 0 ? 1.32 : 0.36 + 0.82 * rng())
    };
  });
}

export function liquidField(p: Liquid, seed: number, drops = liquidDrops(p, seed)) {
  const rng = createRng(seed ^ 0x785a);
  const [a, b, c] = Array.from({ length: 3 }, () => rng() * Math.PI * 2);
  const k = p.blendRadius;
  const warp = p.turbulence * 0.92;
  const stretch = 1 + p.viscosity * 1.6;
  const width = 1 / Math.sqrt(stretch);
  const bounds = new Box3();
  for (const drop of drops) {
    const r = drop.radius + k;
    const extent = new Vector3(r * stretch, r * width, r * width).addScalar(warp);
    const center = new Vector3(drop.x, drop.y, drop.z);
    bounds.expandByPoint(center.clone().sub(extent));
    bounds.expandByPoint(center.add(extent));
  }

  // Sequential shears bend a volume without tearing it. The viscosity
  // stretch preserves volume too, narrowing the cross-section as it grows.
  function sample(x: number, y: number, z: number, normal?: Vector3) {
    const u = 1.04 * y + 0.48 * z + a;
    x += warp * Math.sin(u);
    const v = 0.81 * x - 0.45 * z + b;
    y += warp * Math.sin(v);
    const w = 0.57 * x + 0.97 * y + c;
    z += warp * Math.sin(w);
    let gx = 0, gy = 0, gz = 0;
    let sum = 0;
    for (const d of drops) {
      const dx = (x - d.x) / stretch, dy = (y - d.y) / width, dz = (z - d.z) / width;
      const r = d.radius + k;
      const squared = dx * dx + dy * dy + dz * dz;
      if (squared < r * r) {
        const distance = Math.sqrt(squared);
        const t = r - distance;
        if (normal && distance > 0) {
          const weight = t * t / distance;
          gx += weight * dx / stretch;
          gy += weight * dy / width;
          gz += weight * dz / width;
        }
        sum += t * t * t;
      }
    }
    if (normal) {
      // Pull the gradient back through the shears in reverse order.
      const dw = gz * warp * Math.cos(w);
      gx += 0.57 * dw;
      gy += 0.97 * dw;
      const dv = gy * warp * Math.cos(v);
      gx += 0.81 * dv;
      const du = gx * warp * Math.cos(u);
      normal.set(gx, gy + 1.04 * du, gz - 0.45 * dv + 0.48 * du).normalize();
    }
    // Compact cubic contributions vanish smoothly at their support.
    // For an isolated drop this is signed distance near its surface.
    return k - Math.cbrt(sum);
  }
  return { bounds, sample };
}
