import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Matrix3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { HybridFrame, HybridInput } from './hybrid-light.js';
import { scatter } from './sheet-trace.js';

type Instance = HybridInput['objects'][number];
type Finish = Instance['finishes'][number];
interface Leaf {
  box: Box3;
  tree: MeshBVH;
  instance: Instance;
  inverse: Matrix4;
  direction: Matrix3;
  normal: Matrix3;
}
type Node = Leaf | { box: Box3; left: Node; right: Node };

// A small top-level hierarchy keeps the triangle BVH shared across instances.
// This avoids expanding every sphere and every high-resolution rounded stick.
function split(items: Leaf[]): Node {
  if (items.length === 1) return items[0];
  const box = new Box3();
  for (const leaf of items) box.union(leaf.box);
  const size = box.getSize(new Vector3());
  const axis = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z';
  items.sort((a, b) => (a.box.min[axis] + a.box.max[axis]) - (b.box.min[axis] + b.box.max[axis]));
  const mid = items.length >> 1;
  return { box, left: split(items.slice(0, mid)), right: split(items.slice(mid)) };
}

function intersector(input: HybridInput) {
  const trees = input.surfaces.map(s => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(s.positions, 3));
    if (s.normals) geometry.setAttribute('normal', new BufferAttribute(s.normals, 3));
    if (s.indices) geometry.setIndex(new BufferAttribute(s.indices, 1));
    // Keep original triangle numbers for meshes with separate cap materials.
    return new MeshBVH(geometry, { indirect: true });
  });
  const leaves = input.objects.map(instance => {
    const world = new Matrix4().fromArray(instance.matrix);
    const tree = trees[instance.surface];
    const box = tree.getBoundingBox(new Box3()).applyMatrix4(world);
    const inverse = world.clone().invert();
    return { instance, tree, box, normal: new Matrix3().getNormalMatrix(world), inverse, direction: new Matrix3().setFromMatrix4(inverse) };
  });
  const root = leaves.length ? split(leaves) : null;
  const local = new Ray(), entry = new Vector3(), normal = new Vector3();
  let distance = Infinity;
  let finish: Finish | null = null;
  function visit(node: Node, ray: Ray, near: number) {
    if (!node.box.containsPoint(ray.origin)) {
      if (!ray.intersectBox(node.box, entry) || entry.distanceToSquared(ray.origin) > distance * distance) return;
    }
    if ('left' in node) {
      visit(node.left, ray, near);
      visit(node.right, ray, near);
      return;
    }
    const { inverse, tree, instance } = node;
    local.origin.copy(ray.origin).applyMatrix4(inverse);
    local.direction.copy(ray.direction).applyMatrix3(node.direction);
    const scale = local.direction.length();
    local.direction.multiplyScalar(1 / scale);
    const hit = tree.raycastFirst(local, DoubleSide, near * scale, distance * scale);
    if (!hit?.face) return;
    let slot = 0;
    if (instance.finishes.length > 1) {
      const index = hit.faceIndex! * 3;
      slot = input.surfaces[instance.surface].groups.find(g => index >= g.start && index < g.start + g.count)?.materialIndex ?? 0;
    }
    finish = instance.finishes[slot] ?? instance.finishes[0];
    distance = hit.distance / scale;
    normal.copy(finish.flat ? hit.face.normal : hit.normal ?? hit.face.normal).applyNormalMatrix(node.normal);
    if (normal.dot(ray.direction) > 0) normal.negate();
  }
  return (ray: Ray, near: number, far = Infinity) => {
    distance = far;
    finish = null;
    if (root) visit(root, ray, near);
    return { distance, normal, finish: finish as Finish | null };
  };
}

// Resolve small neighborhoods on the same surface, including tilted planes.
// Never average a background pixel or a differently oriented face into a rim.
function resolve(input: HybridInput, surface: Float32Array, sums: Float32Array, incident: Float32Array, samples: number): HybridFrame {
  const { width, height, spanX, spanY } = input;
  const light = new Float32Array(sums.length);
  const dx = spanX / width, dy = spanY / height;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const k = (y * width + x) * 4;
    if (!surface[k + 3]) continue;
    const nx = surface[k], ny = surface[k + 1], nz = surface[k + 2];
    let total = 0;
    for (let j = Math.max(y - 3, 0); j <= Math.min(y + 3, height - 1); j++) {
      for (let i = Math.max(x - 3, 0); i <= Math.min(x + 3, width - 1); i++) {
        const p = (j * width + i) * 4;
        const dot = surface[p] * nx + surface[p + 1] * ny + surface[p + 2] * nz;
        if (dot < 0.80) continue;
        const plane = ((i - x) * dx * nx + (j - y) * dy * ny + (surface[p + 3] - surface[k + 3]) * nz) / dx;
        const d2 = (i - x) ** 2 + (j - y) ** 2;
        const w = Math.exp(-0.17 * d2 - 12 * (1 - dot) - 6 * plane * plane);
        for (let c = 0; c < 3; c++) light[k + c] += w * sums[p + c];
        light[k + 3] += w * sums[p + 3] * samples / incident[p / 4];
        total += w;
      }
    }
    if (total > 0) for (let c = 0; c < 4; c++) light[k + c] /= total * samples;
  }
  return { width, height, samples, light, surface };
}

// Independent rotations of a low-discrepancy sequence prevent nearby probes
// from following the same path, particularly on broad, flat prism faces.
function rotation(seed: number) {
  let x = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function traceHybridLight(input: HybridInput, publish?: (frame: HybridFrame) => void) {
  const { width, height, spanX, spanY, samples } = input;
  const intersect = intersector(input);
  const surface = new Float32Array(width * height * 4);
  const sums = new Float32Array(surface.length);
  const incident = new Float32Array(width * height);
  const color = input.keyColor ?? [1, 1, 1];
  const key = new Vector3().fromArray(input.light), up = new Vector3().fromArray(input.up);
  const ray = new Ray(), normal = new Vector3(), throughput = new Vector3();
  const epsilon = Math.max(0.00001, spanX * 0.00002);
  const xAt = (i: number) => ((i % width + 0.5) / width - 0.5) * spanX;
  const yAt = (i: number) => ((Math.floor(i / width) + 0.5) / height - 0.5) * spanY;
  for (let i = 0; i < width * height; i++) {
    ray.origin.set(xAt(i), yAt(i), 0);
    const hit = intersect(ray, input.near, input.far);
    if (!hit.finish) continue;
    hit.normal.toArray(surface, 4 * i);
    surface[4 * i + 3] = -hit.distance;
  }
  const shifts = new Float64Array(6);
  const steps = [0.754877666, 0.569840291, 0.414213562, 0.732050808, 0.236067978, 0.645751311];
  let completed = 0;
  while (true) {
    const end = Math.min(samples, completed ? completed * 3 : 3);
    for (let i = 0; i < width * height; i++) {
      const k = i * 4;
      if (!surface[k + 3]) continue;
      for (let d = 0; d < 6; d++) shifts[d] = rotation(6 * i + d + 1);
      for (let s = completed; s < end; s++) {
        normal.fromArray(surface, k);
        ray.origin.set(xAt(i), yAt(i), surface[k + 3]);
        throughput.setScalar(1);
        for (let bounce = 0; bounce <= 2; bounce++) {
          const d = bounce * 2;
          const u = (shifts[d] + s * steps[d]) % 1;
          const v = (shifts[d + 1] + s * steps[d + 1]) % 1;
          scatter(ray.direction, normal, u, v);
          ray.origin.addScaledVector(normal, epsilon);
          let hit = intersect(ray, epsilon);
          // A transmitted ray continues straight through without using a bounce.
          for (let skip = 0; hit.finish && hit.finish.opacity < 1 && skip < 16; skip++) {
            if (rotation(i + 7919 * s + 3911 * bounce + 101 * skip) < hit.finish.opacity) break;
            ray.origin.addScaledVector(ray.direction, hit.distance + epsilon);
            hit = intersect(ray, epsilon);
          }
          const mat = hit.finish;
          // The raster key already sets the direct brightness. Measure the
          // fraction of that broad light source visible from this surface.
          if (bounce === 0) {
            const weight = 0.2 + input.ambient + 2.5 * input.intensity * Math.max(0, ray.direction.dot(key)) ** 5;
            incident[i] += weight;
            if (!mat) sums[k + 3] += weight;
          }
          if (!mat) {
            if (bounce > 0) {
              const sky = input.ambient * (0.8 + 0.35 * ray.direction.dot(up));
              const direct = input.intensity * 1.6 * Math.max(0, ray.direction.dot(key)) ** 5;
              sums[k] += throughput.x * (sky + direct * color[0]);
              sums[k + 1] += throughput.y * (sky + direct * color[1]);
              sums[k + 2] += throughput.z * (sky + direct * color[2]);
            }
            break;
          }
          ray.origin.addScaledVector(ray.direction, hit.distance);
          normal.copy(hit.normal);
          sums[k] += throughput.x * mat.emission[0];
          sums[k + 1] += throughput.y * mat.emission[1];
          sums[k + 2] += throughput.z * mat.emission[2];
          throughput.x *= 0.86 * mat.color[0];
          throughput.y *= 0.86 * mat.color[1];
          throughput.z *= 0.86 * mat.color[2];
        }
      }
    }
    completed = end;
    if (completed === samples) return resolve(input, surface, sums, incident, completed);
    if (publish) publish(resolve(input, surface, sums, incident, completed));
  }
}
