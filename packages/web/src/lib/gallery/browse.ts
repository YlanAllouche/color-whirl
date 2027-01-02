import type { WallpaperType } from '@wallpaper-maker/core';
import { dimension, looks, typeNames } from './catalog';
import { readLocalStorageJson, writeLocalStorageJson } from '$lib/ui/prefs/storage';

export const tabs = ['All', '2D', '3D', 'Favorites'];
const favoritesKey = 'ui.gallery.favorites';

export function readFavorites() {
  const stored = readLocalStorageJson<string[]>(favoritesKey);
  return Array.isArray(stored) ? stored : [];
}

export function toggleFavorite(favorites: string[], name: string) {
  const next = favorites.includes(name) ? favorites.filter(n => n !== name) : [...favorites, name];
  writeLocalStorageJson(favoritesKey, next);
  return next;
}

export function filterLooks(type: WallpaperType | '', filter: string, query: string, favorites: string[]) {
  const term = query.trim().toLowerCase();
  return looks.filter(({recipe:r, name}) =>
    (!type || r.type === type) &&
    (filter === 'All' || filter === dimension(r.type) || (filter === 'Favorites' && favorites.includes(name))) &&
    [name, typeNames[r.type], r.type, dimension(r.type), r.type === 'sheets3d' ? r.sheets.form : '',
      dimension(r.type) === '3D' ? r.texture : ''].join(' ').toLowerCase().includes(term)
  );
}
