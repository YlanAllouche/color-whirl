import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRandomizedWidgetPaths, DEFAULT_PACKING2D_CONFIG as base, generateRandomConfigNoPresetsFromSeed,
  normalizeWallpaperConfig, pruneWallpaperConfigForType, type PackingSettings
} from './types.js';
import { buildPackingLayout, generatePacking2DSVG, renderPacking2DToCanvas } from './generators/packing2d/index.js';
import { exportToSVG } from './export/svg.js';

test('Packing normalizes malformed ranges and round-trips seeded settings', () => {
  const c = normalizeWallpaperConfig({ type: 'packing2d', packing: {
    minRadius: 210, maxRadius: 0, gap: -1, density: 2, rings: 6.6, motif: 'bad', variation: NaN
  } });
  assert.equal(c.type, 'packing2d');
  assert.deepEqual(c.packing, { ...base.packing, minRadius: 4, maxRadius: 200, gap: 0, density: 1, rings: 7 });
  const random = generateRandomConfigNoPresetsFromSeed(91, 'packing2d');
  assert.equal(random.type, 'packing2d');
  assert.deepEqual(random, generateRandomConfigNoPresetsFromSeed(91, 'packing2d'));
  assert.deepEqual(applyRandomizedWidgetPaths({
    currentConfig: base, randomizedConfig: random, widgetId: 'packing2d'
  }), { ...base, packing: random.packing });
  const saved = pruneWallpaperConfigForType(random);
  assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
  assert.ok(!('topography' in saved));
});

function checkLayout(aspect: number, settings: PackingSettings) {
  const { disks, neighbors, width, height } = buildPackingLayout(101, aspect, settings);
  const { gap, minRadius, maxRadius } = settings;
  assert.ok(disks.length > 0 && disks.length <= 4096);
  const edges = new Map(neighbors.map(edge => [edge.a + ':' + edge.b, edge]));
  assert.equal(edges.size, neighbors.length);
  const eps = 1e-7;
  // Compare the sparse index against all pairs, including on narrow frames.
  for (const [b, d] of disks.entries()) {
    assert.ok(d.radius >= minRadius && d.radius <= maxRadius);
    assert.ok(Math.min(d.x, d.y, width - d.x, height - d.y) >= d.radius + gap / 2 - eps);
    for (let a = 0; a < b; a++) {
      const other = disks[a];
      const dx = d.x - other.x, dy = d.y - other.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const separation = distance - d.radius - other.radius;
      assert.ok(separation >= gap - eps);
      if (separation > gap + Math.min(d.radius, other.radius) / 4) continue;
      const id = a + ':' + b;
      const edge = edges.get(id);
      assert.ok(edge);
      assert.equal(edge.touching, separation <= gap + eps);
      assert.ok(Math.abs(edge.separation - separation) < eps);
      assert.ok(Math.abs(edge.nx * distance - dx) < eps && Math.abs(edge.ny * distance - dy) < eps);
      edges.delete(id);
    }
  }
  assert.equal(edges.size, 0);
  return { disks, neighbors };
}

test('Packing respects bounds, gaps and exact neighbor sets at extreme sizes', () => {
  const fixed = checkLayout(1, { density: 1, minRadius: 50, maxRadius: 50, gap: 0 });
  assert.ok(fixed.neighbors.some(edge => edge.touching));
  checkLayout(9 / 16, { density: 1, minRadius: 200, maxRadius: 200, gap: 80 });
  checkLayout(16 / 9, { density: 1, minRadius: 4, maxRadius: 200, gap: 0 });
  const small = { density: 1, minRadius: 4, maxRadius: 4, gap: 0 };
  assert.equal(checkLayout(1 / 16384, small).disks.length, 4096);
});

test('Packing density adds disks without moving existing ones', () => {
  const build = (density: number, seed = 24) => buildPackingLayout(seed, 16 / 9, { ...base.packing, density });
  assert.deepEqual(build(0).disks, []);
  const sparse = build(0.42);
  const dense = build(1);
  assert.deepEqual(dense, build(1));
  assert.notDeepEqual(dense.disks[0], build(1, 25).disks[0]);
  assert.ok(sparse.disks.length < dense.disks.length);
  assert.deepEqual(sparse.disks, dense.disks.slice(0, sparse.disks.length));
  assert.deepEqual(sparse.neighbors, dense.neighbors.filter(edge => edge.b < sparse.disks.length));
});

test('Packing exports the same native geometry at preview and 4K sizes', async () => {
  for (const motif of ['solid', 'split', 'orbit'] as const) {
    const config = { ...base, packing: { ...base.packing, motif } };
    const preview = generatePacking2DSVG({ ...config, width: 320, height: 180 });
    const large = await exportToSVG({ ...config, width: 3840, height: 2160 });
    assert.ok(preview.slice(preview.indexOf('viewBox')) === String(large.data).slice(String(large.data).indexOf('viewBox')));
    assert.doesNotMatch(preview, /NaN|Infinity|<image/);
    assert.match(preview, /<circle /);
    assert.equal(preview.includes('<path '), motif === 'split');
  }
});

test('a rounded interactive preview preserves every canvas arc from the export', () => {
  const recipe = { ...base, width: 3840, height: 2160 };
  function arcs(size: { width: number; height: number }) {
    const calls: number[][] = [];
    const ctx = {
      fillRect() {}, scale() {}, beginPath() {}, fill() {},
      arc(...args: number[]) { calls.push(args); }
    };
    const canvas = { getContext: () => ctx } as unknown as HTMLCanvasElement;
    renderPacking2DToCanvas(recipe, canvas, size);
    assert.equal(canvas.width, size.width);
    assert.equal(canvas.height, size.height);
    assert.ok(calls.length > 0);
    return calls;
  }
  assert.deepEqual(arcs({ width: 391, height: 220 }), arcs(recipe));
});

test('Packing gradients use canvas pixels and the equivalent SVG viewBox coordinates', () => {
  const stops = [{ position: 0, color: '#111111' }, { position: 1, color: '#abcdef' }];
  const calls: unknown[] = [];
  const paint = { addColorStop(position: number, color: string) { calls.push([position, color]); } };
  const ctx = {
    canvas: { width: 0, height: 0, getContext: () => ctx },
    fillStyle: null, fillRect() { calls.push(this.fillStyle); }, scale() { calls.push('scale'); },
    createLinearGradient(...args: number[]) { calls.push(args); return paint; },
    createRadialGradient(...args: number[]) { calls.push(args); return paint; }
  };
  for (const type of ['linear', 'radial'] as const) {
    const recipe = {
      ...base, width: 2000, height: 1000, packing: { ...base.packing, density: 0 },
      backgroundGradient: { type, angle: 0, centerX: 0.25, centerY: 0.5, size: 0.75, stops }
    };
    calls.length = 0;
    renderPacking2DToCanvas(recipe, ctx.canvas as unknown as HTMLCanvasElement, { width: 320, height: 160 });
    const coords = type === 'linear' ? [0, 80, 320, 80] : [80, 80, 0, 80, 80, 120];
    assert.deepEqual(calls, [coords, [0, '#111111'], [1, '#abcdef'], paint, 'scale']);
    const svg = generatePacking2DSVG({ ...recipe, width: 640, height: 320 });
    assert.match(svg, /viewBox="0 0 2000 1000"/);
    assert.match(svg, type === 'linear' ? /x1="0" y1="500" x2="2000" y2="500"/ : /cx="500" cy="500" r="750"/);
    assert.match(svg, /fill="url\(#cw-background\)"/);
  }
});

test('Packing rejects unbounded grids and keeps palette input inside SVG attributes', () => {
  for (const aspect of [0, -1, Infinity, NaN, 1e30]) {
    assert.throws(() => buildPackingLayout(1, aspect, base.packing), RangeError);
  }
  const svg = generatePacking2DSVG({
    ...base, backgroundColor: 'navy', colors: ['"><image/>'],
    backgroundGradient: {
      type: 'linear', angle: 0, centerX: 0, centerY: 0, size: 1,
      stops: [{ position: 0, color: '#111111' }, { position: 1, color: '"><image/>' }]
    }
  });
  assert.match(svg, /fill="navy"/);
  assert.doesNotMatch(svg, /<image/);
});
