import type { Weave2DConfig } from '../../types.js';
import { createRng } from '../../config/randomize/rng.js';

type Weave = Weave2DConfig['weave'];
const mod = (n: number, period: number) => ((n % period) + period) % period;

/** True when the horizontal ribbon passes over the vertical one. */
export function horizontalOver(pattern: Weave['pattern'], x: number, y: number) {
  switch (pattern) {
    case 'plain': return (x + y) % 2 === 0;
    case 'basket': return (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
    case 'twill': return mod(x - y, 4) < 2;
    case 'chevron': return mod(Math.abs(mod(x, 8) - 4) - y, 4) < 2;
  }
}

export type Rectangle = {
  x: number; y: number; w: number; h: number;
  vertical: boolean;
  /** Numeric inks run across the ribbon. Shading runs along it. */
  ink: number | 'shadow' | 'crest';
};

export function weaveLayout({ width, height, seed, weave, colors }: Weave2DConfig) {
  if (![width, height].every(n => Number.isFinite(n) && n > 0)) throw new RangeError('Invalid Weave dimensions');
  // Work in units of one pitch. Cap the long axis for panoramic exports.
  const pitch = Math.max(Math.min(width, height) * weave.spacing / 1000, Math.max(width, height) / 96);
  const w = width / pitch, h = height / pitch;
  const angle = weave.angleDeg * Math.PI / 180;
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  const cols = Math.ceil((c * w + s * h) / 2) + 1;
  const rows = Math.ceil((s * w + c * h) / 2) + 1;
  const random = createRng(seed ^ 0x87a13);
  const dx = random() - 0.5, dy = random() - 0.5;
  const phase = Math.floor(random() * 8);
  const count = Math.max(1, colors.length);
  const split = Math.ceil(count / 2);
  function ink(i: number, vertical: boolean) {
    // Address each strand independently. Extending the grid during rotation
    // must not recolor the strands already in view.
    const rng = createRng(seed ^ Math.imul(i, 0x9e3779b1) ^ (vertical ? 0x57ad : 0x1355));
    if (rng() < weave.scatter) return Math.floor(rng() * count);
    if (vertical && count > 1) return split + mod(i + phase, count - split);
    return mod(i + phase, split);
  }

  const size = weave.width;
  const r = size / 2;
  const rectangles: Rectangle[] = [];
  const over = (x: number, y: number) => horizontalOver(weave.pattern, x + phase, y);
  // Draw the two uninterrupted sets of ribbons. Each underpass receives
  // a tapered shadow before the upper strand covers its center.
  for (let y = -rows; y <= rows; y++) {
    rectangles.push({ x: -cols - 1, y: y - r, w: 2 * cols + 2, h: size, vertical: false, ink: ink(y, false) });
    for (let x = -cols; x <= cols; x++) {
      if (weave.depth && !over(x, y)) {
        rectangles.push({ x: x - 0.5, y: y - r, w: 1, h: size, vertical: false, ink: 'shadow' });
      }
    }
  }
  for (let x = -cols; x <= cols; x++) {
    rectangles.push({ x: x - r, y: -rows - 1, w: size, h: 2 * rows + 2, vertical: true, ink: ink(x, true) });
    for (let y = -rows; y <= rows; y++) {
      if (!over(x, y)) continue;
      if (weave.depth) rectangles.push({ x: x - r, y: y - 0.5, w: size, h: 1, vertical: true, ink: 'shadow' });
    }
  }

  // A float is the uninterrupted span above one or more other ribbons.
  // Shade it as one arch, including across the gaps in a basket pair.
  for (const vertical of [false, true]) {
    const across = vertical ? cols : rows;
    const along = vertical ? rows : cols;
    for (let i = -across; i <= across; i++) {
      const above = (j: number) => vertical ? !over(i, j) : over(j, i);
      for (let j = -along; j <= along; j++) {
        if (!above(j)) continue;
        const start = j;
        while (j < along && above(j + 1)) j++;
        const length = j - start + 1;
        const bounds = vertical
          ? { x: i - r, y: start - 0.5, w: size, h: length }
          : { x: start - 0.5, y: i - r, w: length, h: size };
        if (!vertical) rectangles.push({ ...bounds, vertical, ink: ink(i, false) });
        if (weave.depth) rectangles.push({ ...bounds, vertical, ink: 'crest' });
      }
    }
  }
  return { w, h, angle, dx, dy, rectangles };
}
