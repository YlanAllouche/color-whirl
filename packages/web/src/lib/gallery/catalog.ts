import type { WallpaperConfig, WallpaperType } from '@wallpaper-maker/core';

export const typeNames: Record<WallpaperType, string> = {
  sheets3d: 'Sheets', papercut3d: 'Paper Cut', liquid3d: 'Liquid', sculpture3d: 'Sculpture', relief3d: 'Relief', filaments3d: 'Filaments', popsicle: 'Popsicle', spheres3d: 'Spheres', triangles3d: 'Prisms', svg3d: 'Extruded SVG',
  bands2d: 'Bands', circles2d: 'Circles', diamondgrid2d: 'Diamonds', flowlines2d: 'Flow Lines',
  fluidink2d: 'Fluid Ink',
  moire2d: 'Moiré',
  topography2d: 'Topography',
  packing2d: 'Packing',
  weave2d: 'Weave',
  hexgrid2d: 'Hexagons', polygon2d: 'Polygons', ridges2d: 'Ridges', triangles2d: 'Triangles', svg2d: 'SVG Patterns'
};
export const wallpaperTypes = Object.keys(typeNames) as WallpaperType[];
export const dimension = (type: WallpaperType) => type.endsWith('2d') ? '2D' : '3D';
export type Look = { name: string; thumbnail: string; recipe: WallpaperConfig };
export type ApplyMode = 'look' | 'colors' | 'shape';
export const galleryKey = Symbol('gallery');
export type OpenGallery = (type?: WallpaperType) => void;

const recipes = import.meta.glob<WallpaperConfig>('./recipes/*.json', { eager: true, import: 'default' });
const thumbnails = import.meta.glob<string>('./thumbnails/*.webp', { eager: true, query: '?url', import: 'default' });
const featured = ['Cobalt', 'Dunes', 'Nautilus', 'Candyfloss', 'Marigold', 'Domino', 'Moss', 'Aurora',
  'Undertow', 'Arcade', 'Glacier Lake', 'Spires', 'Kite', 'Stardust', 'Eclipse', 'Ink', 'Glacier', 'Pearl', 'Mist'];
export const looks: Look[] = Object.entries(recipes).map(([path, recipe]) => {
  const name = path.slice('./recipes/'.length, -5);
  return { name, recipe, thumbnail: thumbnails['./thumbnails/' + name + '.webp'] };
}).sort((a,b) => {
  const rank = (name: string) => featured.includes(name) ? featured.indexOf(name) : featured.length;
  return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);
});
