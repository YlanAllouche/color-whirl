import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRandomizedWidgetPaths, DEFAULT_TOPOGRAPHY2D_CONFIG, generateRandomConfigNoPresetsFromSeed,
  normalizeWallpaperConfig, pruneWallpaperConfigForType
} from './types.js';
import { contourRings, type Point } from './generators/topography2d/contours.js';
import { createTopographyField, generateTopography2DSVG } from './generators/topography2d/index.js';
import { exportToSVG } from './export/svg.js';

function trace(rows: number[][]) {
  const width = rows[0].length + 2;
  const height = rows.length + 2;
  const values = new Float64Array(width * height).fill(-1);
  rows.forEach((row, y) => values.set(row, (y + 1) * width + 1));
  return contourRings(values, width, height, 0);
}

function area(ring: Point[]) {
  return ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length];
    return sum + a.x * b.y - a.y * b.x;
  }, 0) / 2;
}

test('islands close independently, holes reverse winding and equal samples stay outside', () => {
  assert.deepEqual(trace([[0, 0], [0, 0]]), []);
  const islands = trace([[1, -1, 1]]);
  assert.equal(islands.length, 2);
  assert.ok(islands.every(ring => ring.length === 4 && Math.abs(area(ring)) === 0.5));
  const lake = trace([[1, 1, 1], [1, -1, 1], [1, 1, 1]]);
  assert.equal(lake.length, 2);
  assert.ok(area(lake[0]) * area(lake[1]) < 0);
});

test('boundary crossings close beyond the frame without chords through the interior', () => {
  const [all] = trace([[1, 1], [1, 1]]);
  assert.equal(all.length, 8);
  assert.ok(all.every(p => p.x < 1 || p.x > 2 || p.y < 1 || p.y > 2));
  const [half] = trace([[1, -1], [1, -1], [1, -1]]);
  assert.deepEqual(half.filter(p => p.x === 1.5).map(p => p.y).sort(), [1, 2, 3]);
  assert.ok(half.some(p => p.x < 1));
});

test('both saddle orientations use the bilinear determinant, with a deterministic tie', () => {
  // The average is positive but the saddle itself is below zero.
  for (const rows of [[[8, -3], [-3, 1]], [[-3, 8], [1, -3]]]) {
    assert.equal(trace(rows).length, 2);
    assert.equal(trace(rows.map(row => row.map(v => -v))).length, 1);
  }
  assert.equal(trace([[1, -1], [-1, 1]]).length, 2);
  assert.equal(trace([[-1, 1], [1, -1]]).length, 2);
});

function recipe(topography: unknown = {}) {
  const config = normalizeWallpaperConfig({ type: 'topography2d', topography });
  assert.equal(config.type, 'topography2d');
  return config;
}

test('normalize, round-trip and randomize only the intended settings', () => {
  const base = recipe();
  assert.deepEqual(base.topography, DEFAULT_TOPOGRAPHY2D_CONFIG.topography);
  const invalid = recipe({ scale: 0, levels: 999, majorEvery: 3.7, warp: Infinity, lineColor: '<svg>' });
  assert.equal(invalid.topography.scale, 0.4);
  assert.equal(invalid.topography.levels, 48);
  assert.equal(invalid.topography.majorEvery, 4);
  assert.equal(invalid.topography.warp, base.topography.warp);
  assert.equal(invalid.topography.lineColor, base.topography.lineColor);
  const random = generateRandomConfigNoPresetsFromSeed(47, 'topography2d');
  assert.equal(random.type, 'topography2d');
  assert.deepEqual(random, generateRandomConfigNoPresetsFromSeed(47, 'topography2d'));
  assert.deepEqual(applyRandomizedWidgetPaths({
    currentConfig: base, randomizedConfig: random, widgetId: 'topography2d'
  }), { ...base, topography: random.topography });
  const saved = pruneWallpaperConfigForType(random);
  assert.ok(!('moire' in saved));
  assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
});

test('height is repeatable, independent of styling and translated by elevation', () => {
  const base = recipe();
  const field = createTopographyField(24, base.topography);
  const sample = field(0.35, -0.12);
  assert.equal(sample, createTopographyField(24, recipe({ levels: 4, fill: 0 }).topography)(0.35, -0.12));
  assert.notEqual(sample, createTopographyField(25, base.topography)(0.35, -0.12));
  assert.ok(Math.abs(createTopographyField(24, recipe({ elevation: 0.1 }).topography)(0.35, -0.12) - sample - 0.1) < 1e-12);
});

test('SVG keeps the same closed paths at thumbnail and 4K sizes', async () => {
  const base = recipe({ levels: 8 });
  const small = generateTopography2DSVG({ ...base, width: 320, height: 180 });
  const paths = (svg: string) => svg.split('<defs>')[1].split('</defs>')[0];
  const changed = generateTopography2DSVG(recipe({ levels: 8, spacing: 0.54 }));
  assert.ok(paths(small) !== paths(changed));
  const large = await exportToSVG({ ...base, width: 3840, height: 2160 });
  assert.equal(typeof large.data, 'string');
  assert.ok(paths(small) === paths(String(large.data)));
  assert.match(small, /Z"/);
  assert.doesNotMatch(small, /NaN|Infinity/);
  assert.equal((small.match(/<path /g) ?? []).length, 8);
});
