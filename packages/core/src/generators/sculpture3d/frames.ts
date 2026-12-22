import { Quaternion, Vector3 } from 'three';
import type { Sculpture3DConfig } from '../../types.js';

type Shape = Sculpture3DConfig['sculpture'];
const turn = 2 * Math.PI;

function sample(shape: Shape, t: number) {
  const loop = shape.path === 'loop';
  const winding = loop ? 1 : 2;
  const lobes = loop ? shape.repeats : shape.path === 'trefoil' ? 3 : 5;
  const amplitude = loop ? shape.bend * 1.05 / Math.sqrt(lobes) : 1.2 + 0.55 * shape.bend;
  const depth = loop ? 1.65 * shape.bend : 1 + 1.05 * shape.bend;
  const angle = winding * t;
  const radius = 3 + amplitude * Math.cos(lobes * t);
  const radial = new Vector3(Math.cos(angle), Math.sin(angle), 0);
  const center = radial.clone().multiplyScalar(radius);
  center.z = depth * Math.sin(lobes * t);
  const tangent = new Vector3(-winding * center.y, winding * center.x, lobes * depth * Math.cos(lobes * t))
    .addScaledVector(radial, -lobes * amplitude * Math.sin(lobes * t)).normalize();
  // Winding is strictly positive, so the projected radial direction never vanishes.
  const normal = radial.projectOnPlane(tangent).normalize();
  return { center, tangent, normal, roll: 0, distance: 0 };
}

export function sweepFrames(shape: Shape, segments: number, startAngle: number) {
  const frames = Array.from({ length: segments + 1 }, (_, i) => sample(shape, turn * i / segments));
  const rotation = new Quaternion(), transported = new Vector3(), cross = new Vector3();
  // Track the reference's signed rotation relative to parallel transport.
  // Accumulating small angles keeps the turn count stable as bend changes.
  for (let i = 1; i <= segments; i++) {
    const prev = frames[i - 1], next = frames[i];
    rotation.setFromUnitVectors(prev.tangent, next.tangent);
    transported.copy(prev.normal).applyQuaternion(rotation);
    const sin = cross.crossVectors(transported, next.normal).dot(next.tangent);
    next.roll = prev.roll + Math.atan2(sin, transported.dot(next.normal));
    next.distance = prev.distance + prev.center.distanceTo(next.center);
  }
  const end = frames[segments];
  // Spread the closing correction and whole turns uniformly along the path.
  return frames.map(({ center, tangent, normal, roll, distance }) => {
    const u = distance / end.distance;
    normal.applyAxisAngle(tangent, startAngle + u * (end.roll + shape.twist * turn) - roll);
    return { center, tangent, normal, binormal: new Vector3().crossVectors(tangent, normal), u };
  });
}

// A sphere tangent to the curve at A and passing through B has radius
// |B-A|² / (2 * distance(B, tangent at A)). Nearby pairs bound curvature,
// distant pairs catch close approaches on opposite sides of a crossing.
// Use a fixed grid and leave clearance even at maximum width.
export function sweepRadius(shape: Shape) {
  const samples = Array.from({ length: 180 }, (_, i) => sample(shape, turn * i / 180));
  const delta = new Vector3();
  let radius = 2.25;
  for (const a of samples) {
    for (const b of samples) {
      if (a === b) continue;
      delta.subVectors(b.center, a.center);
      const lengthSq = delta.lengthSq();
      const height = Math.sqrt(Math.max(0, lengthSq - delta.dot(a.tangent) ** 2));
      if (height > 0) radius = Math.min(radius, lengthSq / (2 * height));
    }
  }
  return radius * 0.92 * shape.width;
}
