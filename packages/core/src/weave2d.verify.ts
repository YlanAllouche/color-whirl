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

test('each crossing shades only the continuous upper span and leaves the lower strand covered', () => {
  for (const pattern of ['plain', 'basket', 'twill', 'chevron'] as const) {
    const { rectangles } = weaveLayout({ ...base, width: 500, height: 500, weave: { ...base.weave, pattern } });
    for (let y = -3; y <= 3; y++) {
      for (let x = -3; x <= 3; x++) {
        const layers = rectangles.filter(r => r.x < x && x < r.x + r.w && r.y < y && y < r.y + r.h);
        const crests = layers.filter(r => 'span' in r);
        assert.equal(crests.length, 1);
        const top = layers.filter(r => 'ink' in r).at(-1)!;
        assert.equal(layers.at(-1), crests[0]);
        assert.equal(top.vertical, crests[0].vertical);
        const span = (top.vertical ? crests[0].h : crests[0].w) - 1 + base.weave.width;
        if (pattern !== 'chevron') assert.ok(Math.abs(span - (pattern === 'plain' ? 1 : 2)) < 1e-8);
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

test('a shared backdrop paints the frame before the rotated Weave group', () => {
  const config = normalizeWallpaperConfig({ type: 'weave2d', backgroundGradient: {
    type: 'linear', angle: 0, stops: [{ position: 0, color: '#1e4267' }, { position: 1, color: '#fff2b7' }]
  } });
  assert.equal(config.type, 'weave2d');
  const svg = generateWeave2DSVG(config);
  assert.match(svg, /fill="url\(#cw-background\)"/);
  assert.ok(svg.indexOf('#1e4267') < svg.indexOf('<g transform'));
  const stops: string[] = [];
  const ctx = {
    canvas: { width: 391, height: 220 },
    createLinearGradient() { return { addColorStop(_: number, color: string) { stops.push(color); } }; },
    fillRect() {}, scale() {}, translate() {}, rotate() {}
  };
  renderWeave2DToCanvas(config, { getContext: () => ctx } as unknown as HTMLCanvasElement, ctx.canvas);
  assert.deepEqual(stops.slice(0, 2), ['#1e4267', '#fff2b7']);
});
