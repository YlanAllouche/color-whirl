import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from '@wallpaper-maker/core';
import { remixes } from './remixes.mjs';

export const gallery = new URL('../src/lib/gallery/', import.meta.url);

// Each spread varies a single setting in an existing gallery recipe.
const variations = [
  ['bands', 'Bands', 'Undertow', 'Mode', 'bands.mode', 'chevron'],
  ['circles', 'Circles', 'Eclipse', 'Crescents', 'circles.croissant.enabled', false],
  ['diamonds', 'Diamonds', 'Kite', 'Size variance', 'diamondgrid.sizeVariance', 0],
  ['flow-lines', 'Flow Lines', 'Nautilus', 'Vortex', 'flowlines.vortex', 0],
  ['fluid-ink', 'Fluid Ink', 'Riptide', 'Swirl', 'fluidInk.swirl', 0.12],
  ['hexagons', 'Hexagons', 'Moss', 'Radius', 'hexgrid.radiusPx', 72],
  ['moire', 'Moiré', 'Tidal Light', 'Angle B', 'moire.b.angleDeg', -9],
  ['packing', 'Packing', 'Moonlet', 'Rings', 'packing.rings', 2],
  ['polygons', 'Polygons', 'Marigold', 'Edges', 'polygons.edges', 5],
  ['ridges', 'Ridges', 'Dunes', 'Levels', 'ridges.levels', 28],
  ['svg-patterns', 'SVG Patterns', 'Stardust', 'Count', 'svg.count', 36],
  ['topography', 'Topography', 'Skerries', 'Elevation', 'topography.elevation', 0.08],
  ['triangles', 'Triangles', 'Glacier Lake', 'Scale', 'triangles.scalePx', 68],
  ['weave', 'Weave', 'Loom', 'Crossing pattern', 'weave.pattern', 'basket'],

  ['extruded-svg', 'Extruded SVG', 'Petals', 'Tilt', 'svg.tiltDeg', 65],
  ['filaments', 'Filaments', 'Whorl', 'Curl', 'filaments.curl', 0.78],
  ['liquid', 'Liquid', 'Ion Bloom', 'Blend radius', 'liquid.blendRadius', 0.1],
  ['paper-cut', 'Paper Cut', 'Papaya', 'Lobes', 'paper.lobes', 7],
  ['popsicle', 'Popsicle', 'Domino', 'Overhang', 'stickOverhang', 24],
  ['prisms', 'Prisms', 'Citadel', 'Height', 'prisms.height', 0.42],
  ['relief', 'Relief', 'Aureus', 'Repeats', 'relief.repeats', 3],
  ['sculpture', 'Sculpture', 'Parade', 'Twist turns', 'sculpture.twist', 3],
  ['sheets', 'Sheets', 'Cobalt', 'Layers', 'sheets.layers', 4],
  ['spheres', 'Spheres', 'Candyfloss', 'Count', 'spheres.count', 24]
];

function readLook(name) {
  return JSON.parse(readFileSync(new URL('recipes/' + encodeURIComponent(name) + '.json', gallery)));
}

export const examples = variations.map(([slug, title, look, label, path, value]) => {
  const recipe = readLook(look);
  const changed = structuredClone(recipe);
  const keys = path.split('.');
  const key = keys.pop();
  const parent = keys.reduce((obj, k) => obj[k], changed);
  const original = parent[key];
  if (typeof original !== typeof value || original === value) throw Error('Invalid example ' + look + ' ' + path);
  parent[key] = value;
  const { originalCaption, also, name, caption, tip, edits } = remixes[slug];
  const related = also.map(([name, caption]) => {
    if (readLook(name).type !== recipe.type) throw Error('Wrong wallpaper type for ' + name);
    return { name, caption };
  });
  if (related.length !== 2 || new Set([look, name, ...related.map(r => r.name)]).size !== 4)
    throw Error('Expected four different looks for ' + slug);

  const remix = { name, caption, tip, edits, recipe: remixRecipe(recipe, edits) };
  const normalized = pruneWallpaperConfigForType(normalizeWallpaperConfig(remix.recipe));
  if (!isDeepStrictEqual(normalized, remixRecipe(normalized, edits)))
    throw Error('Remix settings outside the supported range for ' + slug);

  return { slug, title, look, label, path, original, value, recipe, changed, originalCaption, related, remix };
});

function remixRecipe(original, edits) {
  const result = structuredClone(original);
  function apply(target, patch) {
    for (const [key, value] of Object.entries(patch)) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        apply(target[key] ??= {}, value);
      } else target[key] = value;
    }
  }
  apply(result, edits);
  return result;
}
