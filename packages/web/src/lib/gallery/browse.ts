import type { WallpaperType } from '@wallpaper-maker/core';
import { dimension, looks, typeNames } from './catalog';

export const tabs = ['All', '2D', '3D'];

export function filterLooks(type: WallpaperType | '', filter: string, query: string) {
  const term = query.trim().toLowerCase();
  return looks.filter(({recipe:r, name}) =>
    (!type || r.type === type) &&
    (filter === 'All' || filter === dimension(r.type)) &&
    [name, typeNames[r.type], r.type, dimension(r.type), r.type === 'sheets3d' ? r.sheets.form : '',
      dimension(r.type) === '3D' ? r.texture : ''].join(' ').toLowerCase().includes(term)
  );
}
