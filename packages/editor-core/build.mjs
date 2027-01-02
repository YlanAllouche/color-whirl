import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const { name, version, dependencies } = JSON.parse(await readFile('package.json', 'utf8'));
await build({
  root: 'embed',
  base: './',
  configFile: false,
  plugins: [svelte({ configFile: false, preprocess: vitePreprocess() })],
  resolve: { alias: { $lib: resolve('../web/src/lib') } },
  mode: 'embedded',
  build: { outDir: resolve('dist/static'), emptyOutDir: true }
});

for (const file of ['Editor.svelte', 'index.js', 'index.d.ts', 'assets.mjs']) {
  await cp('embed/' + file, 'dist/' + file);
}
await cp('../core/dist/config', 'dist/config', {
  recursive: true, filter: path => !path.endsWith('.js') && !path.endsWith('.map')
});
await writeFile('dist/package.json', JSON.stringify({
  name, version, type: 'module', private: true,
  exports: { '.': { types: './index.d.ts', svelte: './index.js', default: './index.js' } },
  bin: { 'colorwhirl-assets': './assets.mjs' },
  peerDependencies: { svelte: dependencies.svelte }
}, null, 2));
