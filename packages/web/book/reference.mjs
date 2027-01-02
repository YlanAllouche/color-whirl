import { copyFileSync, mkdirSync } from 'node:fs';
import { DEFAULT_CONFIG_BY_TYPE, encodeAppStateToBase64Url, normalizeWallpaperConfig } from '@wallpaper-maker/core';
import { examples, gallery } from './examples.mjs';

export const editor = 'https://ylanallouche.github.io/color-whirl/';
export const page = name => './' + name + '.html';
export const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const dimensions = ['2D', '3D'].map(label => ({
  label,
  entries: examples.filter(({ recipe }) => (recipe.type.endsWith('2d') ? '2D' : '3D') === label)
}));

const groups = [
  ['Start here', [
    ['index', 'Wallpaper types'],
    ['editor', 'Editor basics'],
    ['colors', 'Color and palette'],
    ['export', 'Rendering and export']
  ]],
  ...dimensions.map(({ label, entries }) => [label + ' wallpapers', entries.map(e => [e.slug, e.title])]),
  ['Light and surface', [
    ['materials', 'Materials'],
    ['brushed-titanium', 'Brushed titanium'],
    ['effects', 'Surface effects'],
    ['lighting', 'Lighting and camera'],
    ['gradient-backgrounds', 'Gradient backgrounds'],
    ['studio-floor', 'Studio floor']
  ]],
  ['Recipes and code', [
    ['wallpaper-automation', 'Wallpaper as code'],
    ['render-version', 'Recipe compatibility'],
    ['embedding', 'Embed the editor'],
    ['gallery', 'Maintain the gallery']
  ]],
  ['Rendering studies', [
    ['fluted-glass', 'Fluted glass'],
    ['rendering', 'Reference scenes'],
    ['path-export', 'GPU export'],
    ['preview-sampling', 'Preview sampling'],
    ['path-environment', 'Path preview environments']
  ]]
];
const entries = groups.flatMap(([, links]) => links);
export const chapters = new Map(entries);
if (chapters.size !== entries.length) throw Error('Duplicate documentation page');
const missing = new Set(Object.keys(DEFAULT_CONFIG_BY_TYPE));
for (const { recipe, slug } of examples) {
  if (!missing.delete(recipe.type)) throw Error('Unknown or duplicate wallpaper type at ' + slug);
}
if (missing.size) throw Error('Missing wallpaper documentation for ' + [...missing].join(', '));

export function navigation(name) {
  return groups.map(([title, links], i) => {
    const menu = links.map(([key, label]) =>
      `<a href="${page(key)}"${key === name ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('');
    if (!i) return menu;
    const open = links.some(([key]) => key === name);
    return `<details${open ? ' open' : ''}><summary>${title}</summary>${menu}</details>`;
  }).join('');
}

export function wallpaperIndex() {
  const grids = dimensions.map(({ label, entries }) => {
    const cards = entries.map(({ slug, title, look }) =>
      `<a href="${page(slug)}"><img src="images/${slug}/original.webp" alt="${escape(look)}" width="960" height="540">${escape(title)}</a>`);
    return `<h2 id="${label.toLowerCase()}">${label} wallpapers</h2><div class="grid">${cards.join('')}</div>`;
  });
  return `<h1>Wallpaper types</h1>
    <p>Pick a design to compare settings and open either version in the editor.</p>
    <nav aria-label="Shortcuts"><a href="#2d">2D wallpapers</a><a href="#3d">3D wallpapers</a>
    <a href="./editor.html">Editor basics</a></nav>${grids.join('')}`;
}

export function comparison(example, output) {
  const { slug, look, label, recipe, changed, path, original, value } = example;
  const config = normalizeWallpaperConfig(changed);
  if (path.split('.').reduce((obj, key) => obj[key], config) !== value) {
    throw Error('Invalid example setting ' + path + ' for ' + look);
  }
  const dest = new URL('images/' + slug + '/', output);
  mkdirSync(dest, { recursive: true });
  copyFileSync(new URL('artwork/' + encodeURIComponent(look) + '.webp', gallery), new URL('original.webp', dest));
  copyFileSync(new URL('../../../docs/examples/' + slug + '.webp', import.meta.url), new URL('variant.webp', dest));
  const cfg = encodeAppStateToBase64Url({ v: 1, c: changed, f: 'png', m: 'raster' });
  const image = (file, setting, query) => {
    const display = setting === true ? 'On' : setting === false ? 'Off' : String(setting);
    const src = 'images/' + slug + '/' + file + '.webp';
    return `<a href="${editor}?${query}" target="_blank" rel="noopener noreferrer">
      <img src="${src}" width="960" height="540" alt="${escape(look)}">
      ${escape(label)} <strong>${escape(display)}</strong></a>`;
  };
  return `<figure><div class="pair">${image('original', original, 'look=' + encodeURIComponent(look))}
    ${image('variant', value, 'cfg=' + cfg)}</div>
    <figcaption>${escape(look)} · Seed ${recipe.seed} · Open either image in the editor</figcaption></figure>`;
}

export function recipeDetails({ look, recipe, path }) {
  return `<details class="recipe"><summary>${escape(look)} recipe</summary>
    <p>The comparison changes <code>${escape(path)}</code>. Here are the original settings.</p>
    <pre><code>${escape(JSON.stringify(recipe, null, 2))}</code></pre></details>`;
}
