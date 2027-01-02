import { BufferAttribute, BufferGeometry, Quaternion, Vector3 } from 'three';
import { createFlow, type Shape } from './flow.js';

export function filamentMesh(shape: Shape, seed: number, quality: number) {
  // One indexed tube per strand, including rounded tips. At most
  // 112 * (108 + 3) * 9 * 2 = 223,776 triangles, at any output size.
  const segments = 64 + Math.round(44 * quality);
  const sides = 6 + Math.round(3 * quality);
  const vertices = shape.density * ((segments + 3) * sides + 2);
  const stride = (segments + 3) * sides * 6;
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const tangents = new Float32Array(vertices * 4);
  const indices = new Uint32Array(shape.density * stride);
  const geometry = new BufferGeometry();
  const flow = createFlow(shape, seed);
  const circle = Array.from({ length: sides }, (_, j) => {
    const a = j * 2 * Math.PI / sides;
    return [Math.cos(a), Math.sin(a)];
  });
  const points = Array.from({ length: segments + 1 }, () => new Vector3());
  const tangent = new Vector3(), prev = new Vector3(), normal = new Vector3(), binormal = new Vector3();
  const radial = new Vector3(), surface = new Vector3(), rotation = new Quaternion();
  let vertex = 0, index = 0, lastRing = 0;

  function emit(point: Vector3, radius: number, axial: number, slope: number) {
    surface.copy(point).addScaledVector(radial, radius).addScaledVector(tangent, axial).toArray(positions, 3 * vertex);
    surface.copy(radial).addScaledVector(tangent, -slope).normalize().toArray(normals, 3 * vertex);
    surface.copy(tangent).addScaledVector(radial, slope).normalize().toArray(tangents, 4 * vertex);
    tangents[4 * vertex++ + 3] = 1;
  }

  function ring(point: Vector3, radius: number, slope: number, cap = 0) {
    const start = vertex;
    for (const [x, y] of circle) {
      radial.copy(normal).multiplyScalar(x).addScaledVector(binormal, y);
      emit(point, radius, cap * radius, slope);
    }
    const previous = lastRing;
    lastRing = start;
    if (cap === -1) return;
    for (let j = 0; j < sides; j++) {
      const a = start + j, b = start + (j + 1) % sides;
      indices[index++] = previous + j;
      indices[index++] = previous + (j + 1) % sides;
      indices[index++] = a;
      indices[index++] = a;
      indices[index++] = previous + (j + 1) % sides;
      indices[index++] = b;
    }
  }

  function tip(point: Vector3, radius: number, sign: number) {
    const pole = vertex++, start = pole - sides;
    surface.copy(point).addScaledVector(tangent, sign * radius).toArray(positions, 3 * pole);
    surface.copy(tangent).multiplyScalar(sign).toArray(normals, 3 * pole);
    normal.toArray(tangents, 4 * pole);
    tangents[4 * pole + 3] = 1;
    for (let j = 0; j < sides; j++) {
      indices[index++] = pole;
      indices[index++] = start + j;
      indices[index++] = start + (j + sign + sides) % sides;
    }
  }

  // Bucket indices by bundle to limit draw calls without changing vertex
  // order when the user adds strands. Each bundle uses one palette swatch.
  let offset = 0;
  for (let bundle = 0; bundle < Math.min(shape.bundles, shape.density); bundle++) {
    const count = Math.ceil((shape.density - bundle) / shape.bundles) * stride;
    geometry.addGroup(offset, count, bundle);
    offset += count;
  }
  for (let n = 0; n < shape.density; n++) {
    index = geometry.groups[n % shape.bundles].start + Math.floor(n / shape.bundles) * stride;
    const strand = flow(n);
    for (let i = 0; i <= segments; i++) strand.sample(i / segments, points[i]);
    for (let i = 0; i <= segments; i++) {
      const lo = Math.max(0, i - 1), hi = Math.min(segments, i + 1);
      tangent.subVectors(points[hi], points[lo]);
      const distance = tangent.length();
      tangent.normalize();
      if (i === 0) {
        normal.set(0, 0, 1).projectOnPlane(tangent).normalize();
      } else {
        rotation.setFromUnitVectors(prev, tangent);
        normal.applyQuaternion(rotation);
      }
      binormal.crossVectors(tangent, normal);
      prev.copy(tangent);
      const radius = strand.radius(i / segments);
      if (i === 0) {
        ring(points[i], radius * Math.SQRT1_2, 1, -1);
        tip(points[i], radius, -1);
      }
      const slope = (strand.radius(hi / segments) - strand.radius(lo / segments)) / distance;
      ring(points[i], radius, slope);
      if (i === segments) {
        ring(points[i], radius * Math.SQRT1_2, -1, 1);
        tip(points[i], radius, 1);
      }
    }
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('tangent', new BufferAttribute(tangents, 4));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
}
