import type { Weave2DConfig } from './types/index.js';

type Weave = Weave2DConfig['weave'];

export function normalizeWeave(value: Weave, defaults: Weave): Weave {
  const bounded = (key: Exclude<keyof Weave, 'pattern'>, min = 0, max = 1) =>
    Number.isFinite(value[key]) ? Math.max(min, Math.min(max, value[key])) : defaults[key];
  return {
    pattern: ['plain', 'basket', 'twill', 'chevron'].includes(value.pattern) ? value.pattern : defaults.pattern,
    width: bounded('width', 0.2, 0.95),
    spacing: bounded('spacing', 36, 320),
    angleDeg: bounded('angleDeg', -90, 90),
    depth: bounded('depth'),
    trim: bounded('trim'),
    scatter: bounded('scatter')
  };
}
