import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generateWallpaper } from '../packages/cli/dist/generate.js';
import { normalizeWallpaperConfig } from '../packages/core/dist/index.js';

// Exercise a real WebGL compile after the Hybrid pass installs its uniforms.
// The CLI rejects Three.js shader errors, even when a partial frame exists.
export async function verifyHybridGlass(recipes) {
  const recipe = JSON.parse(await readFile(recipes + 'Candyfloss.json', 'utf8'));
  const config = normalizeWallpaperConfig({
    ...recipe, width: 320, height: 180, texture: 'glass',
    lighting: { ...recipe.lighting, traceSamples: 4 },
    environment: { ...recipe.environment, enabled: false },
    spheres: { ...recipe.spheres, count: 12 }
  });
  const { data } = await generateWallpaper(config, 'png', 'hybrid');
  const png = Buffer.from(data);
  assert.equal(png.readUInt32BE(16), config.width);
  assert.equal(png.readUInt32BE(20), config.height);
  console.log('Hybrid glass shader and PNG export verified.');
}
