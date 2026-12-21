import type { Moire2DConfig, MoireGrid } from './types/index.js';

type Moire = Moire2DConfig['moire'];

function bounded(value: number, fallback: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function grid(value: MoireGrid, defaults: MoireGrid): MoireGrid {
  return {
    pattern: ['lines', 'waves', 'rings', 'mesh'].includes(value.pattern) ? value.pattern : defaults.pattern,
    pitch: bounded(value.pitch, defaults.pitch, 2, 120),
    phase: bounded(value.phase, defaults.phase, 0, 1),
    angleDeg: bounded(value.angleDeg, defaults.angleDeg, -180, 180)
  };
}

export function normalizeMoire(value: Moire, defaults: Moire): Moire {
  return {
    a: grid(value.a, defaults.a),
    b: grid(value.b, defaults.b),
    detail: bounded(value.detail, defaults.detail, 0, 1)
  };
}
