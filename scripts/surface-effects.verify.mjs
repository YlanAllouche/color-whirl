import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generateWallpaper } from '../packages/cli/dist/generate.js';
import { normalizeWallpaperConfig } from '../packages/core/dist/index.js';

// Cel without shadow or environment maps omits Three's optional worldPosition.
// Exercise both effects on instanced geometry. The CLI fails on shader errors.
export async function verifySurfaceEffects(recipes) {
  const recipe = JSON.parse(await readFile(recipes + 'Candyfloss.json', 'utf8'));
  const config = normalizeWallpaperConfig({
    ...recipe, width: 320, height: 180, texture: 'cel',
    environment: { ...recipe.environment, enabled: false },
    shadows: { ...recipe.shadows, enabled: false },
    spheres: { ...recipe.spheres, count: 12 },
    bubbles: { ...recipe.bubbles, enabled: true },
    voronoi: { ...recipe.voronoi, enabled: true, space: 'world' }
  });
  const { data } = await generateWallpaper(config, 'png');
  const png = Buffer.from(data);
  assert.equal(png.readUInt32BE(16), config.width);
  assert.equal(png.readUInt32BE(20), config.height);
  console.log('Cel with Bubbles and Voronoi rendered without shadow or environment maps.');
}
