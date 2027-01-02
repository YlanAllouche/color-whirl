import { BufferGeometry, Float32BufferAttribute, BufferAttribute } from 'three';
import type { Relief3DConfig } from '../../types.js';
import { createTopographyField } from '../topography2d/field.js';

type Relief = Relief3DConfig['relief'];
const unit = 512;

export function reliefMesh(r: Relief, seed: number, quality: number) {
  const field = createTopographyField(seed, r);
  const disc = r.shape === 'disc';
  const aspect = disc ? 1 : 1.6;
  // Keep one motif in Topography coordinates. Mirrored repeats turn smoothly
  // at the tile boundaries. World +Y is up, Topography's +Y points down.
  const tile = (x: number) => r.repeats === 1 ? x : -0.5 * Math.cos(Math.PI * r.repeats * (x + 0.5));
  const sample = (x: number, y: number) => field(aspect * tile(x / aspect), tile(-y));
  const rows = (16 + Math.round(24 * quality)) * 4;
  const cols = Math.round(rows * aspect);
  const stride = cols + 1;
  const size = stride * (rows + 1);
  const heights = new Float64Array(size);
  const bands = Array.from({ length: r.levels + 1 }, () => [] as number[]);
  const positions: number[] = [], normals: number[] = [], tangents: number[] = [];
  // Rounded shoulders need a finite run even at minimum bevel.
  const half = Math.round(20 + 232 * r.bevel);
  // On steep bevels the normal turns most rapidly at each shoulder.
  // Sample there explicitly so a stray grid vertex cannot move the
  // specular highlight across an entire riser.
  const offsets = [-1, -0.92, -0.6, 0, 0.6, 0.92, 1];
  const cuts: number[] = [];
  for (let i = 0; i < r.levels; i++) {
    const mid = (i + 0.5) * unit;
    for (const offset of offsets) cuts.push(mid + Math.round(offset * half));
  }

  function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    const length = Math.hypot(nx, ny, nz);
    normals.push(nx / length, ny / length, nz / length);
    const d = Math.hypot(nz, nx);
    if (nz === 0) tangents.push(-ny / length, nx / length, 0, 1);
    else tangents.push(nz / d, 0, -nx / d, 1);
    return index;
  }

  function surface(x: number, y: number, value: number) {
    const level = Math.floor(value / unit);
    const t = Math.max(0, Math.min(1, 0.5 + (value - (level + 0.5) * unit) / (2 * half)));
    const height = r.height * ((level + t * t * (3 - 2 * t)) / r.levels - 0.5);
    if (t === 0 || t === 1) return vertex(x, y, height, 0, 0, 1);
    // Differentiate the eased height along the continuous field, independent
    // of the triangulation and the palette used on either side of a contour.
    const h = 0.001;
    const slope = r.height * 6 * t * (1 - t) * unit / (2 * half * 8 * 2 * h);
    const u = x / 8, v = y / 8;
    return vertex(x, y, height,
      slope * (sample(u - h, v) - sample(u + h, v)),
      slope * (sample(u, v - h) - sample(u, v + h)), 1);
  }

  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5, v = j / rows - 0.5;
      const x = disc ? u * Math.sqrt(1 - 2 * v * v) : aspect * u;
      const y = disc ? v * Math.sqrt(1 - 2 * u * u) : v;
      // Half units keep grid vertices strictly off the integer clipping planes.
      const elevation = Math.min(1, Math.max(0, sample(x, y)));
      const value = Math.floor(elevation * r.levels * unit) + 0.5;
      heights[j * stride + i] = value;
      surface(8 * x, 8 * y, value);
    }
  }

  // Split each triangle at the foot, midpoint and crest of every crossed
  // bevel. Cache by undirected grid edge and plane, including the rim.
  const crossings = new Map<number, number>();
  function crossing(a: number, b: number, plane: number) {
    if (a > b) [a, b] = [b, a];
    const key = (a * size + b) * (r.levels * unit) + plane;
    const old = crossings.get(key);
    if (old !== undefined) return old;
    const t = (plane - heights[a]) / (heights[b] - heights[a]);
    const lerp = (axis: number) => (1 - t) * positions[3 * a + axis] + t * positions[3 * b + axis];
    const id = surface(lerp(0), lerp(1), plane);
    crossings.set(key, id);
    return id;
  }

  const polygon: number[] = [];
  function edge(a: number, b: number, low: number, high: number) {
    const start = heights[a], end = heights[b];
    if (start > low && start < high) polygon.push(a);
    if (start < low && end > low) polygon.push(crossing(a, b, low));
    if (start < high && end > high) polygon.push(crossing(a, b, high));
    if (start > high && end < high) polygon.push(crossing(a, b, high));
    if (start > low && end < low) polygon.push(crossing(a, b, low));
  }

  function triangle(a: number, b: number, c: number) {
    const min = Math.min(heights[a], heights[b], heights[c]);
    const max = Math.max(heights[a], heights[b], heights[c]);
    let i = 0;
    while (cuts[i] < min) i++;
    do {
      const low = cuts[i - 1] ?? -Infinity, high = cuts[i] ?? Infinity;
      const indices = bands[Math.round(i / offsets.length)];
      if (min > low && max < high) {
        indices.push(a, b, c);
        return;
      }
      polygon.length = 0;
      edge(a, b, low, high);
      edge(b, c, low, high);
      edge(c, a, low, high);
      for (let p = 2; p < polygon.length; p++) indices.push(polygon[0], polygon[p - 1], polygon[p]);
    } while (cuts[i++] < max);
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * stride + i;
      triangle(a, a + 1, a + stride + 1);
      triangle(a, a + stride + 1, a + stride);
    }
  }

  // Follow the perimeter counterclockwise. Duplicate the lip for sharp
  // normals and reuse the exact surface coordinates for a watertight join.
  const bottom = -r.height / 2 - 0.3;
  const center = vertex(0, 0, bottom, 0, 0, -1);
  function wall(a: number, b: number, nx: number, ny: number) {
    const rim: number[] = [];
    for (const plane of cuts) {
      if ((heights[a] < plane) !== (heights[b] < plane)) rim.push(crossing(a, b, plane));
    }
    if (heights[a] > heights[b]) rim.reverse();
    rim.unshift(a);
    rim.push(b);
    let prev = 0;
    for (const id of rim) {
      const x = positions[3 * id], y = positions[3 * id + 1];
      const normalX = disc ? x / 4 : nx, normalY = disc ? y / 4 : ny;
      const top = vertex(x, y, positions[3 * id + 2], normalX, normalY, 0);
      vertex(x, y, bottom, normalX, normalY, 0);
      vertex(x, y, bottom, 0, 0, -1);
      if (id !== a) bands[0].push(prev, prev + 1, top, top, prev + 1, top + 1, center, top + 2, prev + 2);
      prev = top;
    }
  }
  for (let i = 0; i < cols; i++) {
    wall(i, i + 1, 0, -1);
    wall(size - 1 - i, size - 2 - i, 0, 1);
  }
  for (let j = 0; j < rows; j++) {
    wall(j * stride + cols, (j + 1) * stride + cols, 1, 0);
    wall((j + 1) * stride, j * stride, -1, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('tangent', new Float32BufferAttribute(tangents, 4));
  const indices = new Uint32Array(bands.reduce((n, band) => n + band.length, 0));
  let start = 0;
  for (const band of bands) {
    geometry.addGroup(start, band.length, geometry.groups.length);
    indices.set(band, start);
    start += band.length;
  }
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
}
