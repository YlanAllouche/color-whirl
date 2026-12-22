import type { TopographyField } from '../../types.js';
import { createRng } from '../../config/randomize/rng.js';

const tau = 2 * Math.PI;

/** A continuous elevation sampler independent of palette, contour levels and resolution.
 * Coordinates are centered on the frame, in units of its short side, y down.
 * Heights can extend beyond 0..1 so contouring never introduces flat plateaus.
 */
export function createTopographyField(seed: number, settings: TopographyField) {
  const { scale, roughness, warp, island, elevation } = settings;
  const rng = createRng(seed ^ 0x713ac9f4);
  const phases = Array.from({ length: 4 }, () => rng() * tau);
  const waves = Array.from({ length: 15 }, (_, i) => {
    const octave = Math.floor(i / 3);
    const angle = (i + rng() * 0.75) * Math.PI / 3;
    const frequency = tau * (0.74 + 0.5 * rng()) * 1.93 ** octave;
    return {
      x: frequency * Math.cos(angle), y: frequency * Math.sin(angle),
      phase: rng() * tau, amplitude: 0.145 * (0.18 + roughness * 0.39) ** octave
    };
  });

  return (x: number, y: number) => {
    const u = x / scale, v = y / scale;
    const a = u + warp * (0.19 * Math.sin(4 * v + phases[0]) + 0.055 * Math.sin(9 * u + 7 * v + phases[1]));
    const b = v + warp * (0.2 * Math.sin(4 * u + phases[2]) + 0.055 * Math.sin(8 * v - 7 * u + phases[3]));
    let terrain = 0;
    for (const wave of waves) terrain += wave.amplitude * Math.cos(a * wave.x + b * wave.y + wave.phase);
    const radial = 0.32 - 1.38 * (x * x + y * y);
    return 0.5 + elevation + terrain + island * radial;
  };
}
