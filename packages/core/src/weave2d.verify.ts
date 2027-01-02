import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRandomizedWidgetPaths, DEFAULT_WEAVE2D_CONFIG as base, generateRandomConfigNoPresetsFromSeed,
  normalizeWallpaperConfig, pruneWallpaperConfigForType
} from './types.js';
import { horizontalOver, weaveLayout } from './generators/weave2d/loom.js';
import { generateWeave2DSVG, renderWeave2DToCanvas } from './generators/weave2d/index.js';
import { exportToSVG } from './export/svg.js';

test('Weave normalizes ranges and round-trips randomized settings', () => {
  const c = normalizeWallpaperConfig({ type: 'weave2d', weave: {
    width: 0, spacing: 900, pattern: 'invalid', trim: NaN, depth: -1, angleDeg: 120, scatter: 3
  } });
  assert.equal(c.type, 'weave2d');
  assert.deepEqual(c.weave, { ...base.weave, width: 0.2, spacing: 320, depth: 0, angleDeg: 90, scatter: 1 });
  const random = generateRandomConfigNoPresetsFromSeed(43, 'weave2d');
  assert.equal(random.type, 'weave2d');
  assert.deepEqual(random, generateRandomConfigNoPresetsFromSeed(43, 'weave2d'));
  assert.deepEqual(applyRandomizedWidgetPaths({
    currentConfig: base, randomizedConfig: random, widgetId: 'weave2d'
  }), { ...base, weave: random.weave });
  const saved = pruneWallpaperConfigForType(random);
  assert.ok(!('packing' in saved));
  assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
});

test('weaving drafts repeat on both sides of the origin and reverse at chevron tips', () => {
  const row = (pattern: typeof base.weave.pattern, y: number) =>
    Array.from({ length: 8 }, (_, x) => Number(horizontalOver(pattern, x - 8, y))).join('');
  assert.equal(row('plain', 0), '10101010');
  assert.equal(row('plain', -1), '01010101');
  assert.equal(row('basket', 1), '11001100');
  assert.equal(row('basket', -1), '00110011');
  assert.equal(row('twill', 0), '11001100');
  assert.equal(row('twill', 1), '01100110');
  assert.equal(row('chevron', 1), '00110110');
});

test('each painted crossing has one shaded lower strand and one continuous upper span', () => {
  for (const pattern of ['plain', 'basket', 'twill', 'chevron'] as const) {
    const { rectangles } = weaveLayout({ ...base, width: 500, height: 500, weave: { ...base.weave, pattern } });
    for (let y = -3; y <= 3; y++) {
      for (let x = -3; x <= 3; x++) {
        const layers = rectangles.filter(r => r.x < x && x < r.x + r.w && r.y < y && y < r.y + r.h);
        const shadows = layers.filter(r => r.ink === 'shadow');
        const crests = layers.filter(r => r.ink === 'crest');
        assert.equal(shadows.length, 1);
        assert.equal(crests.length, 1);
        const top = layers.filter(r => typeof r.ink === 'number').at(-1)!;
        assert.notEqual(shadows[0].vertical, top.vertical);
        assert.equal(layers.at(-1), crests[0]);
        assert.equal(top.vertical, crests[0].vertical);
        const span = top.vertical ? crests[0].h : crests[0].w;
        if (pattern !== 'chevron') assert.equal(span, pattern === 'plain' ? 1 : 2);
      }
    }
  }
});

test('Weave is seeded, style independent and bounded for extreme aspect ratios', () => {
  const layout = weaveLayout(base);
  assert.deepEqual(weaveLayout({ ...base, weave: { ...base.weave, trim: 0 } }), layout);
  assert.notEqual(weaveLayout({ ...base, seed: base.seed + 1 }).dx, layout.dx);
  const tiny = { ...base.weave, width: 0.95, spacing: 36, angleDeg: 45 };
  for (const [width, height] of [[1, 16384], [16384, 1], [8192, 8192]]) {
    const { w, h, rectangles } = weaveLayout({ ...base, width, height, weave: tiny });
    assert.ok(Math.max(w, h) <= 96 && rectangles.length < 16000);
    assert.ok(rectangles.every(r => r.w > 0 && r.h > 0));
  }
});

test('Weave preserves SVG geometry at 4K and canvas coordinates after preview rounding', async () => {
  const config = { ...base, width: 3840, height: 2160 };
  const full = String((await exportToSVG(config)).data);
  const preview = generateWeave2DSVG({ ...base, width: 320, height: 180 });
  assert.ok(full.slice(full.indexOf('viewBox')) === preview.slice(preview.indexOf('viewBox')));
  assert.match(full, /linearGradient/);
  assert.doesNotMatch(full, /NaN|Infinity|<image/);

  function draws(size: { width: number; height: number }) {
    const calls: number[][] = [];
    const ctx = {
      scale() {}, translate() {}, rotate() {},
      createLinearGradient() { return { addColorStop() {} }; },
      fillRect(...args: number[]) { calls.push(args); }
    };
    renderWeave2DToCanvas(config, { getContext: () => ctx } as unknown as HTMLCanvasElement, size);
    assert.deepEqual(calls.shift(), [0, 0, size.width, size.height]);
    assert.ok(calls.length > 0);
    return calls;
  }
  assert.deepEqual(draws(config), draws({ width: 391, height: 220 }));
});
