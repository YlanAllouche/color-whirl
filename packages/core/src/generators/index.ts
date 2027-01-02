import { resolveRenderVersion } from '../config/render-version.js';
import { createSculpture3DScene, renderSculpture3DToCanvas } from './sculpture3d/index.js';
import { createRelief3DScene, renderRelief3DToCanvas } from './relief3d/index.js';
import { createFilaments3DScene, renderFilaments3DToCanvas } from './filaments3d/index.js';
import { createLiquid3DScene, renderLiquid3DToCanvas } from './liquid3d/index.js';
import { createPaperCut3DScene, renderPaperCut3DToCanvas } from './papercut3d/index.js';
import * as THREE from 'three';
import type {
  WallpaperConfig,
  PopsicleConfig,
  Sheets3DConfig,
  Spheres3DConfig,
  Triangles3DConfig,
  Bands2DConfig,
  Flowlines2DConfig,
  DiamondGrid2DConfig,
  Circles2DConfig,
  Polygon2DConfig,
  Triangles2DConfig,
  HexGrid2DConfig,
  Ridges2DConfig,
  Svg2DConfig,
  Svg3DConfig
} from '../types.js';

import { createPopsicleScene, renderPopsicleToCanvas } from './popsicle/index.js';
import { createSpheres3DScene, renderSpheres3DToCanvas } from './spheres3d/index.js';
import { createSheets3DScene, renderSheets3DToCanvas } from './sheets3d.js';
import { createTriangles3DScene, renderTriangles3DToCanvas } from './triangles3d/index.js';
import { renderCircles2DToCanvas } from './circles2d.js';
import { renderPolygon2DToCanvas } from './polygon2d.js';
import { renderTriangles2DToCanvas } from './triangles2d.js';
import { renderHexGrid2DToCanvas } from './hexgrid2d.js';
import { renderMoire2DToCanvas } from './moire2d.js';
import { renderTopography2DToCanvas } from './topography2d/index.js';
import { renderPacking2DToCanvas } from './packing2d/index.js';
import { renderWeave2DToCanvas } from './weave2d/index.js';
import { renderFluidInk2DToCanvas } from './fluidink2d.js';
import { renderRidges2DToCanvas } from './ridges2d.js';
import { renderSvg2DToCanvas } from './svg2d.js';
import { createSvg3DScene, renderSvg3DToCanvas } from './svg3d.js';
import { renderBands2DToCanvas } from './bands2d.js';
import { renderFlowlines2DToCanvas } from './flowlines2d.js';
import { renderDiamondGrid2DToCanvas } from './diamondgrid2d.js';

export function createWallpaperScene(
  config: WallpaperConfig,
  options?: {
    canvas?: HTMLCanvasElement;
    preserveDrawingBuffer?: boolean;
    pixelRatio?: number;
    /**
     * Optional scale factor for collision masking depth targets (3D only).
     * Keeps previews snappy without affecting export.
     */
    collisionMaskScale?: number;
  }
): {
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
} {
  resolveRenderVersion(config.renderVersion);
  switch (config.type) {
    case 'popsicle':
      return createPopsicleScene(config as PopsicleConfig, options);
    case 'papercut3d':
      return createPaperCut3DScene(config, options);
    case 'liquid3d':
      return createLiquid3DScene(config, options);
    case 'sculpture3d':
      return createSculpture3DScene(config, options);
    case 'relief3d':
      return createRelief3DScene(config, options);
    case 'filaments3d':
      return createFilaments3DScene(config, options);
    case 'spheres3d':
      return createSpheres3DScene(config as Spheres3DConfig, options);
    case 'sheets3d':
      return createSheets3DScene(config as Sheets3DConfig, options);
    case 'triangles3d':
      return createTriangles3DScene(config as Triangles3DConfig, options);
    case 'svg3d':
      return createSvg3DScene(config as Svg3DConfig, options);
    default:
      throw new Error(`createWallpaperScene not supported for type: ${config.type}`);
  }
}

export function renderWallpaperToCanvas(config: WallpaperConfig, canvas?: HTMLCanvasElement): HTMLCanvasElement {
  resolveRenderVersion(config.renderVersion);
  switch (config.type) {
    case 'popsicle':
      return renderPopsicleToCanvas(config as PopsicleConfig, canvas);
    case 'papercut3d':
      return renderPaperCut3DToCanvas(config, canvas);
    case 'liquid3d':
      return renderLiquid3DToCanvas(config, canvas);
    case 'sculpture3d':
      return renderSculpture3DToCanvas(config, canvas);
    case 'relief3d':
      return renderRelief3DToCanvas(config, canvas);
    case 'filaments3d':
      return renderFilaments3DToCanvas(config, canvas);
    case 'spheres3d':
      return renderSpheres3DToCanvas(config as Spheres3DConfig, canvas);
    case 'sheets3d':
      return renderSheets3DToCanvas(config as Sheets3DConfig, canvas);
    case 'triangles3d':
      return renderTriangles3DToCanvas(config as Triangles3DConfig, canvas);
    case 'bands2d':
      return renderBands2DToCanvas(config as Bands2DConfig, canvas);
    case 'flowlines2d':
      return renderFlowlines2DToCanvas(config as Flowlines2DConfig, canvas);
    case 'diamondgrid2d':
      return renderDiamondGrid2DToCanvas(config as DiamondGrid2DConfig, canvas);
    case 'circles2d':
      return renderCircles2DToCanvas(config as Circles2DConfig, canvas);
    case 'polygon2d':
      return renderPolygon2DToCanvas(config as Polygon2DConfig, canvas);
    case 'triangles2d':
      return renderTriangles2DToCanvas(config as Triangles2DConfig, canvas);
    case 'hexgrid2d':
      return renderHexGrid2DToCanvas(config as HexGrid2DConfig, canvas);
    case 'moire2d':
      return renderMoire2DToCanvas(config, canvas);
    case 'topography2d':
      return renderTopography2DToCanvas(config, canvas);
    case 'packing2d':
      return renderPacking2DToCanvas(config, canvas);
    case 'weave2d':
      return renderWeave2DToCanvas(config, canvas);
    case 'fluidink2d':
      return renderFluidInk2DToCanvas(config, canvas);
    case 'ridges2d':
      return renderRidges2DToCanvas(config as Ridges2DConfig, canvas);
    case 'svg2d':
      return renderSvg2DToCanvas(config as Svg2DConfig, canvas);
    case 'svg3d':
      return renderSvg3DToCanvas(config as Svg3DConfig, canvas);
    default:
      throw new Error(`Unknown wallpaper type: ${(config as any).type}`);
  }
}
