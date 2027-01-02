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
    default: throw new RangeError('Unknown Weave crossing pattern');
  }
}

export type Rectangle = {
  x: number; y: number; w: number; h: number;
  vertical: boolean;
} & ({ ink: number } | { span: number });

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
  // Lay down both sets of ribbons, then restore the horizontal overpasses.
  for (const vertical of [false, true]) {
    const across = vertical ? cols : rows;
    const along = vertical ? rows : cols;
    for (let i = -across; i <= across; i++) {
      const bounds = vertical
        ? { x: i - r, y: -along - 1, w: size, h: 2 * along + 2 }
        : { x: -along - 1, y: i - r, w: 2 * along + 2, h: size };
      rectangles.push({ ...bounds, vertical, ink: ink(i, vertical) });
    }
  }

  // Start and finish each gradient at a physical ribbon edge. Separate
  // gradients meeting in open space leave a hairline after antialiasing.
  // A zero span is the narrow gap between two consecutive underpasses.
  for (const vertical of [false, true]) {
    const across = vertical ? cols : rows;
    const along = vertical ? rows : cols;
    for (let i = -across; i <= across; i++) {
      const above = (j: number) => vertical ? !over(i, j) : over(j, i);
      let left = -along;
      while (above(left)) left--;
      while (left < along) {
        let right = left + 1;
        while (above(right)) right++;
        const span = right - left - 1;
        if (!vertical && span) {
          rectangles.push({ x: left + 0.5, y: i - r, w: span, h: size, vertical, ink: ink(i, false) });
        }
        if (weave.depth) {
          const length = right - left - size;
          const bounds = vertical
            ? { x: i - r, y: left + r, w: size, h: length }
            : { x: left + r, y: i - r, w: length, h: size };
          rectangles.push({ ...bounds, vertical, span });
        }
        left = right;
      }
    }
  }
  return { w, h, angle, dx, dy, rectangles };
}
