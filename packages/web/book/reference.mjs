import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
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

const thumbnail = name => new URL('thumbnails/' + encodeURIComponent(name) + '.webp', gallery);
const artwork = name => new URL('artwork/' + encodeURIComponent(name) + '.webp', gallery);
const lookQuery = name => 'look=' + encodeURIComponent(name);
const configQuery = c => 'cfg=' + encodeAppStateToBase64Url({ v: 1, c, f: 'png', m: 'raster' });

export function wallpaperIndex(output) {
  mkdirSync(new URL('thumbs/', output));
  const grids = dimensions.map(({ label, entries }) => {
    const cards = entries.map(({ slug, title, look, related }) => {
      const names = [look, ...related.map(r => r.name)];
      const previews = names.map(name => {
        const src = 'thumbs/' + encodeURIComponent(name) + '.webp';
        copyFileSync(thumbnail(name), new URL(src, output));
        return `<img src="${src}" alt="${escape(name)}" loading="lazy" width="320" height="180">`;
      });
      return `<a href="${page(slug)}"><span class="triptych">${previews.join('')}</span>${escape(title)}</a>`;
    });
    return `<h2 id="${label.toLowerCase()}">${label} wallpapers</h2><div class="grid">${cards.join('')}</div>`;
  });
  return `<h1>Wallpaper types</h1>
    <p>Choose a type, then open any of its four looks in the editor.</p>
    <nav aria-label="Shortcuts"><a href="#2d">2D wallpapers</a><a href="#3d">3D wallpapers</a>
    <a href="./editor.html">Editor basics</a></nav>${grids.join('')}`;
}

function editorLink(src, query, alt, label) {
  return `<a href="${editor}?${query}" target="_blank" rel="noopener noreferrer">
    <img src="${src}" width="960" height="540" alt="${escape(alt)}">${label}</a>`;
}

export function showcase(example, output) {
  const { slug, look, originalCaption, related, remix, label, recipe, changed, path, original, value } = example;
  const config = normalizeWallpaperConfig(changed);
  if (path.split('.').reduce((obj, key) => obj[key], config) !== value) {
    throw Error('Invalid example setting ' + path + ' for ' + look);
  }

  const dest = new URL('images/' + slug + '/', output);
  mkdirSync(dest, { recursive: true });
  const save = (source, file) => {
    copyFileSync(source, new URL(file, dest));
    return 'images/' + slug + '/' + file;
  };
  const base = save(artwork(look), 'original.webp');
  const variant = save(new URL('../../../docs/examples/' + slug + '.webp', import.meta.url), 'variant.webp');
  const custom = save(new URL('../../../docs/examples/remixes/' + slug + '.webp', import.meta.url), 'remix.webp');
  const tile = (src, name, caption, query = lookQuery(name)) => editorLink(src, query, caption,
    `<strong>${escape(name)}</strong> <span aria-hidden="true">${escape(caption)}</span>`);
  const extra = related.map(({ name, caption }) => {
    // Pages renders the whole gallery. A clean checkout only has the featured artwork.
    const file = encodeURIComponent(name) + '.webp';
    const src = existsSync(artwork(name)) ? save(artwork(name), file) : 'thumbs/' + file;
    return tile(src, name, caption);
  });
  const display = setting => {
    if (typeof setting === 'boolean') return setting ? 'On' : 'Off';
    if (path.endsWith('Deg')) return setting + '°';
    return escape(String(setting));
  };
  const settingLabel = v => `${escape(label)} <strong>${display(v)}</strong>`;

  return `<figure class="showcase">
    <div class="looks">
      ${tile(base, look, originalCaption)}
      ${tile(custom, remix.name, remix.caption, configQuery(remix.recipe))}
      ${extra.join('')}
    </div>
    <figcaption><strong>From ${escape(look)} to ${escape(remix.name)}</strong> · ${escape(remix.tip)}</figcaption>
  </figure>
  <details class="compare">
    <summary>Compare ${escape(label)} · ${display(original)} vs ${display(value)}</summary>
    <div class="pair">
      ${editorLink(base, lookQuery(look), look, settingLabel(original))}
      ${editorLink(variant, configQuery(changed), look, settingLabel(value))}
    </div>
    <p>${escape(look)} · Seed ${recipe.seed} · All other settings stay fixed.</p>
  </details>`;
}

export function recipeDetails({ look, recipe, path, remix }) {
  return `<details class="recipe"><summary>${escape(look)} recipe</summary>
    <p>The comparison changes <code>${escape(path)}</code>. Here are the original settings.</p>
    <pre><code>${escape(JSON.stringify(recipe, null, 2))}</code></pre></details>
  <details class="recipe changes"><summary>Changes for ${escape(remix.name)}</summary>
    <p>Apply these fields to ${escape(look)}. Keep the other settings unchanged.</p>
    <pre><code>${escape(JSON.stringify(remix.edits, null, 2))}</code></pre></details>`;
}
