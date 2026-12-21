import type { Moire2DConfig } from '../../types.js';
import type { RandomConfigContext } from './helpers.js';

export function createMoire2dConfig({ base, rng, tri, chance }: RandomConfigContext): Moire2DConfig {
  const patterns = ['lines', 'waves', 'rings', 'mesh'] as const;
  const pick = () => patterns[Math.floor(rng() * patterns.length)];
  const pattern = pick();
  // Small differences give broad beats even when the threads are very fine.
  const pitch = tri(5, 14, 44);
  const angleDeg = rng() * 300 - 150;
  const offset = tri(1, 4, 12) * (chance(0.5) ? 1 : -1);
  return {
    ...base,
    type: 'moire2d',
    emission: { ...base.emission, enabled: false },
    bloom: { ...base.bloom, enabled: false },
    collisions: { ...base.collisions, mode: 'none' },
    moire: {
      a: { pattern, pitch, phase: rng(), angleDeg },
      b: {
        pattern: chance(0.8) ? pattern : pick(),
        pitch: pitch * tri(0.88, 1, 1.12),
        phase: rng(),
        angleDeg: angleDeg + offset
      },
      detail: tri(0.25, 0.65, 1)
    }
  };
}
