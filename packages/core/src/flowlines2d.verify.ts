import assert from 'node:assert/strict';
import { normalizeWallpaperConfig } from './types.js';
import { buildFlowlines2D } from './generators/flowlines2d.js';

function currents(extra: Record<string, number>) {
  const config = normalizeWallpaperConfig({
    type: 'flowlines2d', width: 320, height: 180, seed: 401,
    flowlines: { maxSteps: 60, minLengthPx: 4, maxLines: 100, ...extra }
  });
  assert.equal(config.type, 'flowlines2d');
  return config;
}

const original = buildFlowlines2D(currents({}));
assert.ok(original.length);
assert.deepEqual(buildFlowlines2D(currents({ vortex: 0, spiralDeg: 38 })), original);
assert.equal(currents({ vortex: 4, spiralDeg: 111 }).flowlines.vortex, 1);
assert.equal(currents({ spiralDeg: -110 }).flowlines.spiralDeg, -90);
for (const spiralDeg of [-90, 0, 45, 90]) {
  const config = currents({ vortex: 1, spiralDeg });
  const paths = buildFlowlines2D(config);
  assert.ok(paths.length);
  assert.notDeepEqual(paths, original);
  assert.deepEqual(paths, buildFlowlines2D(config));
  for (const line of paths) {
    assert.ok(line.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
}
console.log('Legacy flow, vortex bounds and deterministic spiral paths verified.');
