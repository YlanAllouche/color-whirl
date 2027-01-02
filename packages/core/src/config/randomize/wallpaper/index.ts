import { createSculpture3dConfig } from './sculpture3d.js';
import { createRelief3dConfig } from './relief3d.js';
import { createFilaments3dConfig } from './filaments3d.js';
import { createLiquid3dConfig } from './liquid3d.js';
import { createPaperCut3dConfig } from './papercut3d.js';
import type { Sheets3DConfig, WallpaperConfig, WallpaperType } from '../../types.js';
import type { PaletteScheme } from '../colors.js';

import { createRandomConfigContext } from './helpers.js';
import { createBands2dConfig } from './bands2d.js';
import { createCircles2dConfig } from './circles2d.js';
import { createDiamondgrid2dConfig } from './diamondgrid2d.js';
import { createFlowlines2dConfig } from './flowlines2d.js';
import { createHexgrid2dConfig } from './hexgrid2d.js';
import { createPolygon2dConfig } from './polygon2d.js';
import { createPopsicleConfig } from './popsicle.js';
import { createMoire2dConfig } from './moire2d.js';
import { createTopography2dConfig } from './topography2d.js';
import { createPacking2dConfig } from './packing2d.js';
import { createWeave2dConfig } from './weave2d.js';
import { createFluidInk2dConfig } from './fluidink2d.js';
import { createRidges2dConfig } from './ridges2d.js';
import { createSpheres3dConfig } from './spheres3d.js';
import { createSheets3dConfig } from './sheets3d.js';
import { createSvg2dConfig } from './svg2d.js';
import { createSvg3dConfig } from './svg3d.js';
import { createTriangles2dConfig } from './triangles2d.js';
import { createTriangles3dConfig } from './triangles3d.js';

export type RandomizationProfile = 'safe' | 'exploratory';

export type RandomizeWallpaperOptions = {
  profile?: RandomizationProfile;
  sheetForm?: Sheets3DConfig['sheets']['form'];
  paletteScheme?: PaletteScheme;
  paletteSchemeSteps?: number;
  paletteSchemeAnchors?: [string, string] | string[];
};

/** Generate a random wallpaper configuration, including colors, without using presets. */
export function generateRandomConfigNoPresets(options?: RandomizeWallpaperOptions): WallpaperConfig {
  const seed = Math.floor(Math.random() * 0xffffffff) >>> 0;
  return generateRandomConfigNoPresetsFromSeed(seed, 'popsicle', options);
}

export function generateRandomConfigNoPresetsFromSeed(
  seed: number,
  type: WallpaperType = 'popsicle',
  options?: RandomizeWallpaperOptions
): WallpaperConfig {
  const context = createRandomConfigContext(seed, type, options);

  switch (type) {
    case 'spheres3d':
      return createSpheres3dConfig(context);
    case 'sheets3d':
      return createSheets3dConfig(context, options?.sheetForm);
    case 'bands2d':
      return createBands2dConfig(context);
    case 'flowlines2d':
      return createFlowlines2dConfig(context);
    case 'diamondgrid2d':
      return createDiamondgrid2dConfig(context);
    case 'circles2d':
      return createCircles2dConfig(context);
    case 'polygon2d':
      return createPolygon2dConfig(context);
    case 'triangles2d':
      return createTriangles2dConfig(context);
    case 'sculpture3d':
      return createSculpture3dConfig(context);
    case 'relief3d':
      return createRelief3dConfig(context);
    case 'filaments3d':
      return createFilaments3dConfig(context);
    case 'liquid3d':
      return createLiquid3dConfig(context);
    case 'papercut3d':
      return createPaperCut3dConfig(context);
    case 'triangles3d':
      return createTriangles3dConfig(context);
    case 'svg2d':
      return createSvg2dConfig(context);
    case 'svg3d':
      return createSvg3dConfig(context);
    case 'hexgrid2d':
      return createHexgrid2dConfig(context);
    case 'moire2d':
      return createMoire2dConfig(context);
    case 'topography2d':
      return createTopography2dConfig(context);
    case 'packing2d':
      return createPacking2dConfig(context);
    case 'weave2d':
      return createWeave2dConfig(context);
    case 'fluidink2d':
      return createFluidInk2dConfig(context);
    case 'ridges2d':
      return createRidges2dConfig(context);
    case 'popsicle':
    default:
      return createPopsicleConfig(context);
  }
}
