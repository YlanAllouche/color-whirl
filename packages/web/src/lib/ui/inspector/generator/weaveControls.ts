import type { Weave2DConfig } from '@wallpaper-maker/core';

export const weavePatterns = ['plain', 'basket', 'twill', 'chevron'] as const;

type Key = Exclude<keyof Weave2DConfig['weave'], 'pattern'>;
function slider(key: Key, label: string, min = 0, max = 1, step = 0.01) {
  return { key, label, min, max, step };
}

export const weaveControls = [
  slider('width', 'Ribbon width', 0.2, 0.95),
  slider('spacing', 'Spacing', 36, 320, 1),
  slider('angleDeg', 'Angle', -90, 90, 1),
  slider('depth', 'Depth'),
  slider('trim', 'Edge stripe'),
  slider('scatter', 'Color scatter')
];
