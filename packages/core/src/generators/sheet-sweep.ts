import * as THREE from 'three';
import { createRng, type Sheets3DConfig } from '../types.js';

// The last drape is nearest when viewed from +Z. Reverse the stack from
// behind, easing back to the full physical depth range for side views.
export function sheetDepthRange(index: number, count: number, facing: number): [number, number] {
  const rank = facing < 0 ? index : count - 1 - index;
  const order = THREE.MathUtils.smoothstep(Math.abs(facing), 0.05, 0.6);
  return [order * (rank / count), 1 - order + order * ((rank + 1) / count)];
}

// Each section describes the free edge of a drape, from the left return
// across the crest and throat to the right return. Adjacent cubic spans
// share a knot. Interpolate between sections to fan out a stack of any size.
const cascade = [
  [440,1070, 430,770, 272,487, 331,411,
   365,367, 471,274, 587,300, 650,315, 480,317, 515,356,
   526,368, 663,184, 756,186, 861,188, 943,291, 923,385,
   900,493, 656,562, 653,633, 650,734, 775,520, 887,494,
   1040,451, 1140,603, 1028,707, 956,775, 865,804, 869,1070],
  [450,1070, 442,795, 340,518, 364,410,
   373,366, 502,300, 540,320, 563,332, 455,335, 515,383,
   539,402, 648,231, 773,229, 882,227, 934,316, 883,409,
   823,520, 639,545, 635,630, 643,808, 805,500, 931,509,
   1022,487, 1118,586, 1015,697, 928,790, 873,811, 838,1070],
  [445,1070, 440,742, 274,429, 318,424,
   350,420, 381,443, 437,409, 455,398, 483,395, 517,383,
   571,364, 638,277, 711,285, 789,294, 804,359, 740,435,
   658,532, 614,540, 612,626, 625,852, 777,563, 930,602,
   1083,641, 1021,684, 933,767, 869,807, 818,888, 812,1070],
  [445,1070, 440,742, 252,474, 326,456,
   400,438, 424,411, 470,398, 496,391, 527,390, 553,385,
   608,375, 662,349, 701,373, 755,406, 708,463, 663,505,
   630,536, 594,589, 604,642, 637,817, 791,685, 934,689,
   1031,691, 953,742, 908,791, 865,838, 808,881, 798,1070],
  [458,1070, 467,771, 229,524, 285,528,
   354,533, 420,476, 478,471, 516,468, 536,478, 553,494,
   576,515, 579,551, 584,588, 589,625, 597,665, 603,688,
   622,764, 672,771, 727,767, 782,763, 851,746, 902,746,
   982,746, 917,793, 868,818, 828,817, 788,927, 775,1070],
  [453,1070, 474,731, 192,726, 298,614,
   346,563, 427,529, 483,553, 539,577, 551,678, 584,754,
   604,800, 628,835, 659,855, 690,875, 714,873, 748,850,
   782,827, 796,818, 829,810, 865,802, 857,842, 840,874,
   840,902, 814,917, 772,950, 730,983, 749,1032, 739,1070],
  [460,1070, 490,779, 156,742, 277,625,
   315,588, 414,528, 474,552, 514,568, 518,611, 540,666,
   559,714, 574,765, 585,833, 596,901, 660,953, 687,948,
   714,943, 726,928, 765,893, 804,858, 799,892, 821,909,
   863,843, 785,921, 735,954, 692,982, 721,1022, 723,1070]
];

// A wider, open wave. The leading and trailing curves turn under the crest.
const wave = [
  [-250,1060, 145,610, 536,350, 880,220, 1090,141, 1425,110, 1483,266,
   1532,398, 1321,490, 1280,717, 1250,883, 1327,983, 1461,1190],
  [46,1060, 89,681, 432,370, 764,227, 1008,122, 1340,134, 1357,285,
   1372,418, 1200,493, 1251,710, 1297,905, 1477,933, 1622,1040],
  [114,1060, 108,568, 628,102, 967,181, 1177,230, 1188,428, 1243,620,
   1298,812, 1403,873, 1538,911, 1673,949, 1734,1002, 1803,1087],
  [770,1060, 466,683, 86,720, 394,426, 579,292, 831,210, 1106,557,
   1211,690, 1344,882, 1596,908, 1750,924, 1786,1030, 1831,1100],
  [738,1120, 478,806, 131,585, 381,572, 620,560, 978,313, 1132,672,
   1195,888, 1419,933, 1593,957, 1767,981, 1800,1041, 1810,1120],
  [740,1170, 396,852, 126,700, 300,717, 521,739, 955,366, 1108,690,
   1164,830, 1131,989, 1122,1100, 1113,1211, 1147,1287, 1183,1330]
];

function profile(sections: number[][], t: number) {
  const pos = t * (sections.length - 1);
  const i = Math.min(sections.length - 2, Math.floor(pos));
  const f = pos - i;
  const prev = sections[Math.max(0, i - 1)];
  const next = sections[Math.min(sections.length - 1, i + 2)];
  return sections[i].map((v, k) => {
    const w = sections[i + 1][k];
    const a = (w - prev[k]) / 2;
    const b = (next[k] - v) / 2;
    return v + f * (a + f * (3 * (w - v) - 2 * a - b + f * (2 * (v - w) + a + b)));
  });
}

// Interpolating the two handles independently can introduce a small corner
// at a join. Bisect their directions while keeping the knot and both lengths.
function alignTangents(path: number[]) {
  const knot = new THREE.Vector2();
  const incoming = new THREE.Vector2(), outgoing = new THREE.Vector2();
  for (let k = 6; k < path.length - 2; k += 6) {
    knot.fromArray(path, k);
    incoming.fromArray(path, k - 2).sub(knot).negate();
    outgoing.fromArray(path, k + 2).sub(knot);
    const before = incoming.length(), after = outgoing.length();
    const tangent = incoming.normalize().add(outgoing.normalize());
    if (tangent.lengthSq() < 1e-10) continue;
    tangent.normalize();
    knot.clone().addScaledVector(tangent, -before).toArray(path, k - 2);
    knot.addScaledVector(tangent, after).toArray(path, k + 2);
  }
}

function cubic(path: number[], offset: number, t: number) {
  const a = 1 - t;
  return a*a*a*path[offset] + 3*a*a*t*path[offset + 2] + 3*a*t*t*path[offset + 4] + t*t*t*path[offset + 6];
}

// The returning flap can dip behind the next lip, exposing a hairline of
// another color. Measure their separation in object space before framing.
function clearReturnFold(front: THREE.PlaneGeometry, inner: THREE.PlaneGeometry) {
  const { widthSegments: columns, heightSegments: rows } = front.parameters;
  const positions = front.getAttribute('position');
  const turn = front.getAttribute('returnFold');
  const rim = inner.getAttribute('position');
  const index = front.getIndex()!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const count = Math.floor(columns / 3) + 1;
  const surface = new Float32Array(count).fill(-Infinity);

  // Only the first third of the cascade rolls back. Restrict tests to its
  // upper wall, before the fabric bends over itself to form the pocket.
  for (let k = 0; k < Math.ceil(rows / 3) * columns * 6; k += 3) {
    if (turn.getX(index.getX(k)) < 1) continue;
    a.fromBufferAttribute(positions, index.getX(k));
    b.fromBufferAttribute(positions, index.getX(k + 1));
    c.fromBufferAttribute(positions, index.getX(k + 2));
    const minX = Math.min(a.x, b.x, c.x), maxX = Math.max(a.x, b.x, c.x);
    const minY = Math.min(a.y, b.y, c.y), maxY = Math.max(a.y, b.y, c.y);
    for (let i = 0; i < count; i++) {
      const x = rim.getX(i), y = rim.getY(i);
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      ray.origin.set(x, y, Math.max(a.z, b.z, c.z) + 1);
      if (ray.intersectTriangle(a, b, c, false, hit)) surface[i] = Math.max(surface[i], hit.z);
    }
  }

  // Move the whole return together so contact doesn't dent its profile.
  let lift = 0;
  for (let i = 0; i < count; i++) {
    if (Number.isFinite(surface[i])) lift = Math.max(lift, rim.getZ(i) + 0.05 - surface[i]);
  }
  if (!lift) return;
  for (let i = 0; i < positions.count; i++) {
    positions.setZ(i, positions.getZ(i) + lift * turn.getX(i));
  }
}

export function createSweptLayers(config: Sheets3DConfig, quality: number) {
  const s = config.sheets;
  const rng = createRng(config.seed);
  const phase = rng() * Math.PI * 2;
  const twist = THREE.MathUtils.degToRad(s.twistDeg);
  const isWave = s.form === 'wave';
  const orderedCascade = !isWave && s.keepLayerOrder !== false;
  const sections = isWave ? wave : cascade;
  const segments = (sections[0].length - 2) / 6;
  // At steep ripple slopes adjacent rims no longer run parallel. Tightening
  // the rear fan then opens a crease at the crest. Ease back to guiding
  // only the middle layers as the extra rise per cubic span grows.
  const rippleHeight = 0.46 * (s.fluting || 0);
  const rippleSlope = rippleHeight * (s.fluteCount || 0) * 2 * Math.PI / segments;
  const follow = 1 - THREE.MathUtils.smoothstep(rippleSlope, 1, 4);
  const columns = segments * Math.round(24 + 36 * quality);
  const rows = Math.round(24 + 42 * quality);
  const layers: THREE.PlaneGeometry[] = [];
  for (let layer = 0; layer < s.layers; layer++) {
    const t = s.layers === 1 ? 0.5 : layer / (s.layers - 1);
    const path = profile(sections, isWave ? t : t ** 1.84);
    if (orderedCascade) alignTangents(path);
    const rear = follow * (1 - THREE.MathUtils.smoothstep(t, 0.12, 0.38));
    const guideWeight = orderedCascade && layer > 0
      ? THREE.MathUtils.lerp(THREE.MathUtils.smoothstep(t, 0.08, 0.42), 1, follow)
        * (1 - THREE.MathUtils.smoothstep(t, 0.7, 0.8))
      : 0;
    const overlap = orderedCascade && s.layers > 1 ? follow * (1 - THREE.MathUtils.smoothstep(t, 0, 0.1)) : 0;
    const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
    const positions = geometry.getAttribute('position');
    const light = isWave ? null : new Float32Array(positions.count);
    const returns = isWave ? null : new Float32Array(positions.count);
    const gaps = new Float32Array(positions.count);
    for (let i = 0; i <= columns; i++) {
      const u = 0.5 + (i / columns - 0.5) * s.wrap;
      const h = u * segments;
      const segment = Math.min(segments - 1, Math.floor(h));
      const x = (cubic(path, segment * 6, h - segment) - (isWave ? 784 : 650)) / 100;
      const y = (630 - cubic(path, segment * 6 + 1, h - segment)) / 100;
      const flute = rippleHeight ? rippleHeight * Math.sin(s.fluteCount * u * 2 * Math.PI + t * Math.PI) : 0;
      const fold = Math.sin(u * s.folds * Math.PI * 2 + phase);
      const arch = isWave ? 0 : Math.exp(-Math.pow((h - 5.0) / 0.85, 4)) * (1 - THREE.MathUtils.smoothstep(t, 0.66, 0.76));
      const flank = isWave ? 0 : Math.exp(-Math.pow((h - 1.35) / 0.73, 4));
      const wing = Math.exp(-Math.pow((h - 6.85) / 0.75, 4));
      const sweep = Math.exp(-Math.pow((h - 4.85) / 0.9, 2));
      // Keep the lips close at the throat while giving each fan room to open.
      const fan = THREE.MathUtils.smoothstep(t, 0, 0.3);
      const turn = isWave ? 0 : THREE.MathUtils.smoothstep(t, 0.87, 1) * (1 - THREE.MathUtils.smoothstep(h, 3, 4.5));
      const contraction = isWave ? s.pinch * 0.18 : s.pinch * (0.35 + 1.10 * arch * (0.07 + 0.93 * fan));
      // Carry the rear walls farther around the bend at knot 6. Releasing
      // them early exposes the deep interior between nearly parallel rims.
      const guide = guideWeight * THREE.MathUtils.smoothstep(h, 2.8, 4.4)
        * (1 - THREE.MathUtils.smoothstep(h, 5.3 + 0.66 * rear, 6.15 + 0.33 * rear));
      // The last surface behind the stack closes the pocket. Tuck it left
      // on the descent and down on the return so its rim stays under the turn.
      const tuckX = overlap ? 0.10 * overlap * Math.exp(-Math.pow((h - 5.73) / 0.62, 4)) : 0;
      const tuckY = overlap && layer === 0 ? 0.14 * overlap * Math.exp(-Math.pow((h - 6.26) / 0.34, 4)) : 0;
      const span = 0.55 + 0.45 * s.amplitude / 0.67;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        const depth = v * 6;
        const index = j * (columns + 1) + i;
        const taper = Math.exp(-depth * contraction);
        const roll = 1 - Math.exp(-1.7 * depth);
        let px = (x + 0.58) * taper - 0.58 + wing * roll * 0.78 + 0.18 * flank * roll - 0.28 * arch * roll * fan;
        let py = y - depth + 0.45 * arch * roll * fan;
        if (guide > 0) {
          px = THREE.MathUtils.lerp(px, (x + 0.67) * Math.exp(-depth * 1.45) - 0.67, guide);
          py = THREE.MathUtils.lerp(py, y - 0.74 * depth, guide);
        }
        let pz = (layer - (s.layers - 1) / 2) * s.spacing * 2 - depth * 0.80 + 0.25 * Math.cos(u * 8)
          + 0.4 * s.curlStrength * roll * Math.sin(2.45 * h) + 0.50 * arch * depth * fan;
        if (isWave) {
          const drift = 0.38 * s.curlStrength * Math.cos(h * 1.9 + 0.5) + (1 - t) * 0.55 * THREE.MathUtils.smoothstep(h, 1.4, 2.2);
          px = x * taper + depth * drift + 0.42 * roll * Math.cos(h);
          pz = (layer - (s.layers - 1) / 2) * s.spacing * 2.6 - 0.37 * depth;
          pz += 0.44 * Math.cos(h * 2.1 + v * 4.5);
        }
        // Roll the outer lip back toward the viewer to form a second pocket.
        if (returns && turn > 0) {
          returns[index] = turn;
          const shrink = 1 - Math.exp(-0.64 * depth);
          const bend = THREE.MathUtils.smoothstep(depth, 0.7, 2.9);
          const rollX = -2.19 + 0.41 * (h - 0.62) ** 2 + 0.13 * (depth - 2.6);
          const rollY = -0.78 - 1.07 * (h - 1.67) ** 2 - (depth - 2.9) * 0.9;
          px += turn * (THREE.MathUtils.lerp(x + (-1.68 - x) * shrink, rollX, bend) - px);
          py += turn * (THREE.MathUtils.lerp(y - 1.57 * shrink - 0.43 * depth, rollY, bend) - py);
          pz += turn * (0.86 * depth - 0.69 * Math.sin(depth * 1.54) + 0.72 * bend);
        }
        const angle = twist * (0.52 * t + 0.5 * v - 0.26);
        const lateral = (px - tuckX) * span + s.asymmetry * fold + (s.amplitude - 0.67) * Math.sin(h * 1.35);
        const height = py - tuckY + s.asymmetry * Math.cos(phase + h) + (s.amplitude - 0.67) * fold
          + flute * (1 - v) + (s.layerRise || 0) * (t - 0.5);
        positions.setXYZ(index, lateral * Math.cos(angle) - height * Math.sin(angle),
          lateral * Math.sin(angle) + height * Math.cos(angle), pz);
        if (light) {
          const curl = turn * Math.exp(-(((h - 1.7) / 0.58) ** 2 + ((depth - 1.29) / 0.64) ** 2));
          const bounce = Math.exp(-(((h - 6.91) / 0.34) ** 2 + ((depth - 0.48) / 0.32) ** 2));
          light[index] = 1.4 * curl + bounce * (0.21 + 0.21 * Math.cos(t * 15))
            + turn * (0.12 * Math.exp(-(((depth - 3.15) / 0.19) ** 2))
              + 0.04 * Math.exp(-(((depth - 4.6) / 0.8) ** 2)));
        }
        gaps[index] = isWave
          ? 0.16 + 1.5 * (1 - THREE.MathUtils.smoothstep(h, 1.4, 2.13))
            + 0.8 * (1 - t) * THREE.MathUtils.smoothstep(depth, 0.7, 3)
          : (0.5 - 0.28 * sweep - 0.39 * wing) * (1 + 0.4 * Math.cos(h * 3 + t * 4));
      }
    }
    if (light && returns) {
      geometry.setAttribute('bounceLight', new THREE.BufferAttribute(light, 1));
      geometry.setAttribute('returnFold', new THREE.BufferAttribute(returns, 1));
    }
    geometry.setAttribute('sheetGap', new THREE.BufferAttribute(gaps, 1));
    geometry.rotateZ(THREE.MathUtils.degToRad(s.tiltDeg));
    if (!isWave && layer > 0 && layer === s.layers - 1) clearReturnFold(geometry, layers[layer - 1]);
    geometry.computeVertexNormals();
    layers.push(geometry);
  }
  return layers;
}
