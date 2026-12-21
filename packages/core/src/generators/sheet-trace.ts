import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { SheetLightFrame, SheetLightInput } from './sheet-light.js';

function surface(input: SheetLightInput) {
  const { columns, rows, layers, positions } = input;
  const stride = columns + 1;
  const indices = [];
  for (let layer = 0; layer < layers; layer++) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = (layer * (rows + 1) + y) * stride + x;
        indices.push(i, i + stride, i + 1, i + stride, i + stride + 1, i + 1);
      }
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new BufferAttribute(positions, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

// Cosine-weighted hemisphere sampling cancels the cosine and 1/pi of a
// Lambertian bounce. Rotate the low-discrepancy sequence independently at
// each grid point to avoid bands. The sequence is stable across exports.
export function scatter(out: Vector3, n: Vector3, u: number, v: number) {
  const sign = n.z < 0 ? -1 : 1;
  const a = -1 / (sign + n.z), b = n.x * n.y * a;
  const x = Math.sqrt(u) * Math.cos(v * 2 * Math.PI);
  const y = Math.sqrt(u) * Math.sin(v * 2 * Math.PI);
  const z = Math.sqrt(1 - u);
  out.set(
    x * (1 + sign * n.x * n.x * a) + y * b + z * n.x,
    x * sign * b + y * (sign + n.y * n.y * a) + z * n.y,
    -x * sign * n.x - y * n.y + z * n.z
  );
}

// Filter only in sheet coordinates. Pixels adjacent on screen can belong to
// opposite faces or different folds and must never share a denoising kernel.
function resolve(input: SheetLightInput, sums: Float32Array, samples: number): SheetLightFrame {
  const { columns, rows, layers, closed } = input;
  const stride = columns + 1;
  const irradiance = new Float32Array(sums.length);
  for (let face = 0; face < layers * 2; face++) {
    const base = face * (rows + 1);
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= columns; x++) {
        const dst = ((base + y) * stride + x) * 3;
        let weight = 0;
        for (let j = Math.max(0, y - 1); j <= Math.min(rows, y + 1); j++) {
          for (let i = x - 2; i <= x + 2; i++) {
            if (!closed && (i < 0 || i > columns)) continue;
            const col = closed ? (i + columns) % columns : i;
            const src = ((base + j) * stride + col) * 3;
            const w = (3 - Math.abs(i - x)) * (j === y ? 3 : 1);
            weight += w;
            for (let c = 0; c < 3; c++) irradiance[dst + c] += w * sums[src + c];
          }
        }
        for (let c = 0; c < 3; c++) irradiance[dst + c] /= weight * samples;
      }
    }
  }
  return { columns, rows, layers, closed, samples, irradiance };
}

export function traceSheetLight(input: SheetLightInput, publish?: (frame: SheetLightFrame) => void) {
  const mesh = surface(input);
  const tree = new MeshBVH(mesh);
  const normals = mesh.getAttribute('normal');
  mesh.deleteAttribute('normal'); // Secondary hits only need the face normal.
  const { columns, rows, positions, albedo, emission, samples } = input;
  const size = (columns + 1) * (rows + 1);
  const sums = new Float32Array(positions.length * 2);
  const color = input.keyColor ?? [1, 1, 1];
  const key = new Vector3(...input.light).normalize();
  const normal = new Vector3(), throughput = new Vector3(), ray = new Ray();
  let completed = 0;
  let frame: SheetLightFrame;
  while (completed < samples) {
    const end = Math.min(samples, completed ? completed * 3 : 3);
    for (let i = 0; i < normals.count; i++) {
      const layer = Math.floor(i / size);
      for (let side = 0; side < 2; side++) {
        const dst = (i + (layer + side) * size) * 3;
        const shift = (dst * 0.61803398875) % 1;
        for (let s = completed; s < end; s++) {
          normal.fromBufferAttribute(normals, i);
          if (side) normal.negate();
          ray.origin.fromArray(positions, i * 3);
          throughput.setScalar(1);
          for (let bounce = 0; bounce <= 2; bounce++) {
            const u = (shift + (s + 1) * (bounce === 0 ? 0.754877666 : 0.414213562) + bounce * 0.31) % 1;
            const v = (dst * 0.414213562 + (s + 1) * (bounce === 0 ? 0.569840291 : 0.732050808) + bounce * 0.47) % 1;
            scatter(ray.direction, normal, u, v);
            ray.origin.addScaledVector(normal, 0.001);
            let hit = tree.raycastFirst(ray, DoubleSide, 0.0001);
            // A transparent pass-through keeps its direction and bounce count.
            for (let skip = 0; hit && input.opacity < 1 && skip < 16; skip++) {
              if ((shift + s * 0.324717957 + skip * 0.521 + bounce * 0.17) % 1 < input.opacity) break;
              ray.origin.copy(hit.point).addScaledVector(ray.direction, 0.001);
              hit = tree.raycastFirst(ray, DoubleSide, 0.0001);
            }
            if (!hit?.face) {
              // Broad softbox in the same direction as the raster key.
              const sky = input.ambient * (0.8 + 0.35 * ray.direction.y);
              const direct = input.intensity * 1.6 * Math.pow(Math.max(0, ray.direction.dot(key)), 5);
              sums[dst] += throughput.x * (sky + direct * color[0]);
              sums[dst + 1] += throughput.y * (sky + direct * color[1]);
              sums[dst + 2] += throughput.z * (sky + direct * color[2]);
              break;
            }
            const index = hit.face.a;
            const k = Math.floor(index / size) * 3;
            sums[dst] += emission[k] * throughput.x;
            sums[dst + 1] += emission[k + 1] * throughput.y;
            sums[dst + 2] += emission[k + 2] * throughput.z;
            if (bounce === 2) break;
            ray.origin.copy(hit.point);
            normal.copy(hit.face.normal);
            if (normal.dot(ray.direction) > 0) normal.negate();
            const choice = (shift + s * 0.324717957 + bounce * 0.521) % 1;
            if (choice < input.transmission) normal.negate();
            throughput.x *= 0.9 * albedo[3 * index];
            throughput.y *= 0.9 * albedo[3 * index + 1];
            throughput.z *= 0.9 * albedo[3 * index + 2];
          }
        }
      }
    }
    completed = end;
    if (publish || completed === samples) {
      frame = resolve(input, sums, completed);
      publish?.(frame);
    }
  }
  mesh.dispose();
  return frame!;
}
