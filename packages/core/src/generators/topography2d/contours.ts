export type Point = { x: number; y: number };

/** March a row-major height grid with a low outer border. Vertices are
 * identified by grid edge, never by rounded floating-point coordinates. */
export function contourRings(values: Float64Array, width: number, height: number, level: number): Point[][] {
  const next = new Map<number, number>();
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const i = y * width + x;
      const a = values[i] - level, b = values[i + 1] - level;
      const c = values[i + width + 1] - level, d = values[i + width] - level;
      const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (!code || code === 15) continue;

      // Even IDs are horizontal edges and odd IDs vertical. Direct every
      // segment consistently, including around holes, for one successor per edge.
      const top = 2 * i, right = top + 3, bottom = top + 2 * width, left = top + 1;
      switch (code) {
        case 1: next.set(top, left); break;
        case 2: next.set(right, top); break;
        case 3: next.set(right, left); break;
        case 4: next.set(bottom, right); break;
        case 6: next.set(bottom, top); break;
        case 7: next.set(bottom, left); break;
        case 8: next.set(left, bottom); break;
        case 9: next.set(top, bottom); break;
        case 11: next.set(right, bottom); break;
        case 12: next.set(left, right); break;
        case 13: next.set(top, right); break;
        case 14: next.set(left, top); break;
        case 5:
        case 10: {
          // Bilinear asymptotic decider. At the exact saddle keep the
          // strictly higher regions separate, as for samples on the level.
          const connectHigh = code === 5 ? a * c > b * d : b * d > a * c;
          if (code === 5) {
            next.set(top, connectHigh ? right : left);
            next.set(bottom, connectHigh ? left : right);
          } else {
            next.set(right, connectHigh ? bottom : top);
            next.set(left, connectHigh ? top : bottom);
          }
        }
      }
    }
  }

  const rings: Point[][] = [];
  for (const start of next.keys()) {
    const ring: Point[] = [];
    let edge = start;
    do {
      const i = edge >> 1;
      const vertical = edge & 1;
      const end = i + (vertical ? width : 1);
      const t = (level - values[i]) / (values[end] - values[i]);
      ring.push({ x: i % width + (vertical ? 0 : t), y: Math.floor(i / width) + (vertical ? t : 0) });
      const successor = next.get(edge);
      if (successor === undefined) throw Error('Topography contour reached an unpadded boundary');
      next.delete(edge);
      edge = successor;
    } while (edge !== start);
    rings.push(ring);
  }
  return rings;
}
