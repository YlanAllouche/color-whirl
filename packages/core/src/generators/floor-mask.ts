import { Box3, Vector3, type Mesh } from 'three';

// Half of the texture covers the object. The clear border accommodates
// three blur passes even at maximum softness without a visible plane edge.
export const MASK_SIZE = 384;
const N = MASK_SIZE;

// Bottom-up orthographic depth buffer. Project the actual triangles rather
// than vertices so that sparse caps and densely tessellated surfaces agree.
export function floorFootprint(mesh: Mesh) {
  const { geometry } = mesh;
  const pos = geometry.getAttribute('position');
  const box = new Box3().setFromObject(mesh, true);
  if (box.isEmpty()) return;
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const span = Math.max(size.x, size.y, size.z);
  if (!(span > 0)) return;
  const p = new Vector3();
  const vertices = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    vertices[3 * i] = N / 2 + (p.x - center.x) * N / (2 * span);
    vertices[3 * i + 1] = N / 2 - (p.z - center.z) * N / (2 * span);
    vertices[3 * i + 2] = (p.y - box.min.y) / span;
  }
  const depth = new Float32Array(N * N).fill(Infinity);
  const index = geometry.index;
  const count = index?.count ?? pos.count;
  for (let i = 0; i < count; i += 3) {
    const a = 3 * (index ? index.getX(i) : i);
    const b = 3 * (index ? index.getX(i + 1) : i + 1);
    const c = 3 * (index ? index.getX(i + 2) : i + 2);
    const x = vertices[a], y = vertices[a + 1];
    const bx = vertices[b], by = vertices[b + 1], cx = vertices[c], cy = vertices[c + 1];
    const det = (bx - x) * (cy - y) - (cx - x) * (by - y);
    if (!det) continue;
    const left = Math.ceil(Math.min(x, bx, cx) - 0.5), right = Math.max(x, bx, cx) - 0.5;
    const top = Math.ceil(Math.min(y, by, cy) - 0.5), bottom = Math.max(y, by, cy) - 0.5;
    for (let v = top; v <= bottom; v++) {
      for (let u = left; u <= right; u++) {
        const dx = u + 0.5 - x, dy = v + 0.5 - y;
        const s = (dx * (cy - y) - dy * (cx - x)) / det;
        const t = (dy * (bx - x) - dx * (by - y)) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const h = (1 - s - t) * vertices[a + 2] + s * vertices[b + 2] + t * vertices[c + 2];
        depth[v * N + u] = Math.min(depth[v * N + u], h);
      }
    }
  }
  return { depth, center, span, base: box.min.y };
}

// Transpose on each pass to apply the same running average on both axes.
function blur(src: Float32Array, dst: Float32Array, radius: number) {
  const width = 2 * radius + 1;
  for (let row = 0; row < N; row++) {
    const offset = row * N;
    let sum = 0;
    for (let i = 0; i < radius; i++) sum += src[offset + i];
    for (let x = 0; x < N; x++) {
      if (x + radius < N) sum += src[offset + x + radius];
      if (x > radius) sum -= src[offset + x - radius - 1];
      dst[x * N + row] = sum / width;
    }
  }
}

// Tight contact and broad ambient occlusion decay at different heights.
// Keep both channels so moving the floor needs only a uniform update.
export function paintFloorMask(depth: Float32Array, softness: number, pixels: Uint8Array) {
  const mask = new Float32Array(N * N), temp = new Float32Array(N * N);
  for (const channel of [0, 1]) {
    const radius = Math.round(channel ? 9 + softness * 21 : 1 + softness * 8);
    const falloff = channel ? 4 : 22;
    for (let i = 0; i < mask.length; i++) mask[i] = Math.exp(-falloff * depth[i]);
    for (let pass = 0; pass < 3; pass++) {
      blur(mask, temp, radius);
      blur(temp, mask, radius);
    }
    for (let i = 0; i < mask.length; i++) pixels[i * 2 + channel] = Math.round(mask[i] * 255);
  }
}
