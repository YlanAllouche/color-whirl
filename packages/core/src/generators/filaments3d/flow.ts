import { Vector3 } from 'three';
import { createRng, type Filaments3DConfig } from '../../types.js';

export type Shape = Filaments3DConfig['filaments'];
const tau = 2 * Math.PI;

// Material coordinates of a twisting flow. Every cross section advects the
// same roots. Density only appends new roots, never redistributes old ones.
export function createFlow(shape: Shape, seed: number) {
  const rng = createRng(seed ^ 0x71f08a5d);
  const phase = rng() * tau;
  const waves = Array.from({ length: shape.bundles }, (_, i) => ({
    offset: i * tau / shape.bundles + 0.38 * (rng() - 0.5),
    ripple: tau * rng(), spin: tau * rng()
  }));
  const { stiffness, spread, taper, curl, bend } = shape;
  const flex = 1 - stiffness;
  const turn = bend < 1e-6 ? 0 : 3.04 * bend;
  // Center the bent spine between its extremal y values, even beyond a half turn.
  const rise = turn ? 5 * (1 - Math.cos(turn)) / turn : 0;

  return (strand: number) => {
    const random = createRng(seed ^ Math.imul(strand + 1, 0x9e3779b1));
    const wave = waves[strand % waves.length];
    const root = Math.floor(strand / waves.length);
    const radius = spread * Math.sqrt((0.5 + root * 0.618034) % 1);
    const angle = wave.spin + root * 2.399963 + random() * 0.3;
    const length = 0.9 + random() * 0.1;
    const width = shape.thickness * (0.64 + 0.5 * random());
    const drift = (random() - 0.5) * flex;

    function sample(t: number, point: Vector3) {
      const u = (2 * t - 1) * length;
      const a = u * (2.5 + 2 * flex) + phase;
      const b = a + wave.offset + flex * 0.55 * Math.sin(4 * u + wave.ripple);
      const spin = angle + u * curl * (5 + 4 * flex) + drift * Math.sin(7 * u + wave.ripple);
      const r = radius * (0.82 + 0.18 * Math.sin(b * 1.5 + wave.ripple));
      const y = (0.5 + 1.3 * flex) * Math.sin(a) + 1.55 * Math.sin(b) +
        0.48 * flex * Math.sin(8 * u + wave.ripple) + r * Math.cos(spin);
      const z = 1.45 * Math.cos(b) + 0.65 * Math.cos(a) + r * Math.sin(spin);
      if (!turn) return point.set(10 * u, y, z);
      // Compress the inside of the arc so no strand can cross the bend axis.
      const offset = y / Math.sqrt(1 + (y * turn / 8) ** 2);
      const theta = u * turn;
      return point.set((10 / turn - offset) * Math.sin(theta),
        20 / turn * Math.sin(theta / 2) ** 2 - rise + offset * Math.cos(theta), z);
    }
    return {
      sample,
      radius: (t: number) => width * (1 - 0.94 * taper * (2 * t - 1) ** 2)
    };
  };
}
