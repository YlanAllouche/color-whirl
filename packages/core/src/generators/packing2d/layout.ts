import type { PackingSettings } from '../../types.js';
import { createRng } from '../../config/randomize/rng.js';

export interface PackingDisk {
  x: number;
  y: number;
  radius: number;
}

/** One edge per nearby pair, with the unit normal pointing from a to b. */
export interface PackingNeighbor {
  a: number;
  b: number;
  nx: number;
  ny: number;
  separation: number;
  touching: boolean;
}

const epsilon = 1e-8;
const limit = 4096;

/** Use normalized settings. All distances, including separation between
 * surfaces, are in the same 1000-unit short-axis frame as the returned disks. */
export function buildPackingLayout(seed: number, aspect: number, settings: PackingSettings) {
  const { density, minRadius, maxRadius, gap } = settings;
  const width = 1000 * Math.max(1, aspect);
  const height = 1000 * Math.max(1, 1 / aspect);
  // Cell indices must be finite and small enough that incrementing advances them.
  if (!(aspect > 0) || !(Math.max(width, height) <= Number.MAX_SAFE_INTEGER)) {
    throw new RangeError('Invalid Packing aspect ratio');
  }
  const disks: PackingDisk[] = [];
  const neighbors: PackingNeighbor[] = [];
  if (!density) return { width, height, disks, neighbors };

  const random = createRng(seed ^ 0x5bc091);
  // Index each bounding box in every cell it spans. Queries expand by
  // clearance, so large and small disks can share the same sparse grid.
  const cell = Math.max(24, (maxRadius + gap) / 2);
  const stride = Math.ceil(width / cell) + 1;
  const grid = new Map<number, number[]>();
  const seen = new Int32Array(limit);
  let stamp = 0;
  function cells(x: number, y: number, reach: number, visit: (id: number) => void) {
    const right = Math.floor((x + reach) / cell), bottom = Math.floor((y + reach) / cell);
    for (let j = Math.max(0, Math.floor((y - reach) / cell)); j <= bottom; j++) {
      for (let i = Math.max(0, Math.floor((x - reach) / cell)); i <= right; i++) visit(j * stride + i);
    }
  }

  // Tangent proposals form clusters even for fixed radii. Uniform probes
  // seed new clusters and shrink into the spaces between larger disks.
  let misses = 0;
  for (let attempt = 0; attempt < 24000 && misses < 900 && disks.length < limit; attempt++) {
    misses++;
    let radius = minRadius + (maxRadius - minRadius) * Math.sqrt(random());
    let x = random() * width, y = random() * height;
    if (disks.length && attempt % 2) {
      const anchor = disks[Math.floor(random() * disks.length)];
      const angle = random() * 2 * Math.PI;
      const distance = anchor.radius + radius + gap;
      x = anchor.x + distance * Math.cos(angle);
      y = anchor.y + distance * Math.sin(angle);
    }
    radius = Math.min(radius, Math.min(x, width - x, y, height - y) - gap / 2);
    if (radius < minRadius) continue;
    stamp++;
    cells(x, y, radius + gap, id => {
      const bucket = grid.get(id);
      if (!bucket) return;
      for (const index of bucket) {
        if (radius < minRadius - epsilon) break;
        if (seen[index] === stamp) continue;
        seen[index] = stamp;
        const disk = disks[index];
        radius = Math.min(radius, Math.hypot(x - disk.x, y - disk.y) - disk.radius - gap);
      }
    });
    if (radius < minRadius - epsilon) continue;
    radius = Math.max(minRadius, radius);
    const index = disks.length;
    disks.push({ x, y, radius });
    cells(x, y, radius, id => {
      const bucket = grid.get(id);
      if (bucket) bucket.push(index);
      else grid.set(id, [index]);
    });
    misses = 0;
  }

  // Weight coverage and count together. Low density leaves open space,
  // while the final part of the slider introduces the smaller infill.
  const area = disks.reduce((sum, d) => sum + d.radius ** 2, 0);
  let covered = 0;
  for (const [i, disk] of disks.entries()) {
    covered += disk.radius ** 2;
    if ((covered / area + (i + 1) / disks.length) / 2 >= density) {
      disks.length = i + 1;
      break;
    }
  }

  // Reuse the index, ignoring trimmed disks. Keep close pairs within a
  // quarter of the smaller radius beyond the requested contact distance.
  disks.forEach(({ x, y, radius }, b) => {
    stamp++;
    cells(x, y, radius * 1.25 + gap, id => {
      for (const a of grid.get(id) ?? []) {
        if (a >= b || seen[a] === stamp) continue;
        seen[a] = stamp;
        const other = disks[a];
        const dx = x - other.x, dy = y - other.y;
        const distance = Math.hypot(dx, dy);
        const separation = distance - radius - other.radius;
        if (separation <= gap + Math.min(radius, other.radius) / 4) {
          neighbors.push({ a, b, nx: dx / distance, ny: dy / distance, separation, touching: separation <= gap + epsilon });
        }
      }
    });
  });
  return { width, height, disks, neighbors };
}
