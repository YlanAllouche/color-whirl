// Run only when a documentation example changes. Never write to gallery baselines.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generateWallpaper } from '../../cli/dist/generate.js';
import { normalizeWallpaperConfig } from '@wallpaper-maker/core';
import { examples } from './examples.mjs';

const output = new URL('../../../docs/examples/', import.meta.url);
mkdirSync(output, { recursive: true });
for (const slug of process.argv.slice(2)) {
  const example = examples.find(entry => entry.slug === slug);
  if (!example) throw Error('Unknown wallpaper ' + slug);
  const config = normalizeWallpaperConfig(example.changed);
  const actual = example.path.split('.').reduce((obj, k) => obj[k], config);
  if (actual !== example.value) throw Error('Setting outside the range for ' + slug);
  const { data } = await generateWallpaper(config, 'png');
  execFileSync('magick', ['png:-', '-resize', '960x540>', '-strip', '-quality', '82',
    fileURLToPath(new URL(slug + '.webp', output))], { input: Buffer.from(data) });
  console.log(slug, example.label, example.original, example.value);
}
