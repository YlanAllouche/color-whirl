import assert from 'node:assert/strict';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';

const collisions = {
  mode: 'carve',
  carve: { direction: 'twoWay', marginPx: 7, edge: 'soft', featherPx: 3 }
} as const;

for (const type of ['circles2d', 'polygon2d', 'triangles2d'] as const) {
  const original = normalizeWallpaperConfig({ type, collisions });
  const saved = JSON.stringify(pruneWallpaperConfigForType(original));
  const restored = normalizeWallpaperConfig(JSON.parse(saved));
  assert.deepEqual(restored.collisions, original.collisions, type);
  assert.ok(!('collisions' in pruneWallpaperConfigForType(normalizeWallpaperConfig({ type }))));
}

const lines = normalizeWallpaperConfig({ type: 'flowlines2d', collisions });
assert.ok(!('collisions' in pruneWallpaperConfigForType(lines)));
