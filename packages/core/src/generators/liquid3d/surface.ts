import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { liquidField } from './field.js';

// Split every cube around the same body diagonal. Adjacent cubes then
// agree on all face diagonals, including saddle cases at merging necks.
const tetrahedra = [
  [0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7],
  [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]
];

export function liquidSurface({ bounds, sample }: ReturnType<typeof liquidField>, quality: number) {
  const size = bounds.getSize(new Vector3());
  const resolution = Math.round(72 + quality * 96);
  const step = Math.max(size.x, size.y, size.z) / resolution;
  const origin = bounds.min.clone().addScalar(-step);
  const [nx, ny, nz] = size.toArray().map(s => Math.ceil(s / step) + 3);
  const plane = nx * ny;
  const values = new Float32Array(plane * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    values[x + nx * y + plane * z] = sample(origin.x + step * x, origin.y + step * y, origin.z + step * z);
  }

  const positions: number[] = [], normals: number[] = [], uv: number[] = [];
  const tangents: number[] = [];
  const parent: number[] = [], triangles: number[] = [];
  const edges = new Map<number, number>();
  const normal = new Vector3(), tangent = new Vector3();
  function vertex(i: number, j: number) {
    const key = Math.min(i, j) * values.length + Math.max(i, j);
    const found = edges.get(key);
    if (found !== undefined) return found;
    const id = parent.length;
    edges.set(key, id);
    parent.push(id);
    const x0 = origin.x + step * (i % nx);
    const y0 = origin.y + step * (Math.floor(i / nx) % ny);
    const z0 = origin.z + step * Math.floor(i / plane);
    const dx = step * (j % nx - i % nx);
    const dy = step * (Math.floor(j / nx) % ny - Math.floor(i / nx) % ny);
    const dz = step * (Math.floor(j / plane) - Math.floor(i / plane));
    // Refine the crossing on the edge, especially for narrow kernels
    // whose support can end inside the cell.
    let lo = 0, hi = 1, left = values[i], right = values[j];
    for (let n = 0; n < 2; n++) {
      const t = lo + (hi - lo) * left / (left - right);
      const value = sample(x0 + dx * t, y0 + dy * t, z0 + dz * t);
      if ((value < 0) === (left < 0)) { lo = t; left = value; }
      else { hi = t; right = value; }
    }
    const t = Math.max(0.0001, Math.min(0.9999, lo + (hi - lo) * left / (left - right)));
    const x = x0 + dx * t, y = y0 + dy * t, z = z0 + dz * t;
    positions.push(x, y, z);
    uv.push(x / 5, y / 5);
    sample(x, y, z, normal);
    if (!normal.lengthSq()) normal.set(dx, dy, dz).normalize().multiplyScalar(values[i] < 0 ? 1 : -1);
    // Smooth tangent frame for Satin, without per-triangle UV derivatives.
    tangent.set(normal.z, 0, -normal.x).normalize();
    if (!tangent.lengthSq()) tangent.set(1, 0, 0);
    tangents.push(tangent.x, tangent.y, tangent.z, 1);
    normals.push(normal.x, normal.y, normal.z);
    return id;
  }

  function root(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  function triangle(a: number, b: number, c: number) {
    triangles.push(a, b, c);
    const r = root(a);
    parent[root(b)] = r;
    parent[root(c)] = r;
  }

  const offsets = [0, 1, nx, nx + 1, plane, plane + 1, plane + nx, plane + nx + 1];
  const inside: number[] = [], outside: number[] = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const base = x + y * nx + z * plane;
    const sign = values[base] < 0;
    if (offsets.every(o => (values[base + o] < 0) === sign)) continue;
    for (const tet of tetrahedra) {
      inside.length = outside.length = 0;
      // Track parity of the partition so every triangle faces outwards.
      let swaps = 0;
      for (const corner of tet) {
        const i = base + offsets[corner];
        if (values[i] < 0) {
          inside.push(i);
          swaps += outside.length;
        } else outside.push(i);
      }
      if (!inside.length || !outside.length) continue;
      const face = (a: number, b: number, c: number) => swaps % 2 ? triangle(a, c, b) : triangle(a, b, c);
      if (inside.length === 2) {
        const [a, b] = inside, [c, d] = outside;
        const ac = vertex(a, c), ad = vertex(a, d), bc = vertex(b, c), bd = vertex(b, d);
        face(ac, ad, bc);
        face(bc, ad, bd);
      } else {
        const [single] = inside.length === 1 ? inside : outside;
        const [a, b, c] = inside.length === 1 ? outside : inside;
        face(vertex(single, a), vertex(single, b), vertex(single, c));
      }
    }
  }

  // One material per connected skin. Never cut a palette seam through
  // a neck. Largest components get the first swatches.
  const islands = new Map<number, number[]>();
  for (let i = 0; i < triangles.length; i += 3) {
    const key = root(triangles[i]);
    if (!islands.has(key)) islands.set(key, []);
    islands.get(key)!.push(triangles[i], triangles[i + 1], triangles[i + 2]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('tangent', new Float32BufferAttribute(tangents, 4));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  let offset = 0;
  for (const group of [...islands.values()].sort((a, b) => b.length - a.length)) {
    geometry.addGroup(offset, group.length, geometry.groups.length);
    for (const index of group) triangles[offset++] = index;
  }
  geometry.setIndex(triangles);
  return geometry;
}
