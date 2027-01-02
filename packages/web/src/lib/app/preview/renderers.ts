import { Sampled2DPreview } from './sampled-2d';
import { renderWeave2DToCanvas } from '@wallpaper-maker/core';
import type { WallpaperConfig } from '@wallpaper-maker/core';
import {
  interactiveLiquid, interactiveRelief, renderPacking2DToCanvas, renderTopography2DToCanvas,
  renderWallpaperToCanvas, shouldSupersampleSheets, supportsHybrid
} from '@wallpaper-maker/core';

import type { PopsiclePreview, PreviewRenderMode } from '$lib/popsicle/preview';
import { Basic3DPreview, type Basic3DType } from '$lib/basic3d/preview';
import { HybridPreview, type HybridLighting } from '$lib/basic3d/hybrid-lighting';

export type FallbackQuality = 'interactive' | 'final';

export type RenderOnceOpts = { cameraOnly?: boolean };

export type PreviewRefs = {
  sampled2D?: Sampled2DPreview;
  hybridPreview: HybridPreview | null;
  preview: PopsiclePreview | null;
  basic3dPreview: Basic3DPreview | null;
  fallbackCanvas: HTMLCanvasElement | null;
};

export type PreviewRendererCtx = {
  hybridLighting: HybridLighting;
  sheetLighting: import('$lib/basic3d/sheet-lighting').SheetLighting;
  onLightSamples: (samples: number) => void;
  getConfig: () => WallpaperConfig;
  getRenderMode: () => PreviewRenderMode;
  setRenderError: (msg: string | null) => void;
  canvasContainer: () => HTMLDivElement | null;
  canvasHost: () => HTMLDivElement | null;
  refs: PreviewRefs;
};

// The legacy Popsicle preview uses a different light rig and bounds. Keep it
// for existing finishes, but shade titanium with the same scene as export.
export function usesPopsiclePreview(config: WallpaperConfig, mode: PreviewRenderMode) {
  return config.type === 'popsicle' && mode !== 'hybrid' && !(mode === 'raster' && config.texture === 'titanium');
}

export function disposeBasic3DPreview(refs: PreviewRefs): void {
  refs.basic3dPreview?.dispose();
  refs.basic3dPreview = null;
}

function getFallbackPreviewSize(
  canvasContainer: HTMLDivElement | null,
  aspect: number,
  quality: FallbackQuality,
  rasterScale?: number
): {
  previewWidth: number;
  previewHeight: number;
  cssWidth: number;
  cssHeight: number;
} {
  const cw = Math.max(1, canvasContainer?.clientWidth ?? 1);
  const ch = Math.max(1, canvasContainer?.clientHeight ?? 1);

  const safeAspect = Math.max(0.0001, aspect);
  const cssWidth = Math.min(cw, ch * safeAspect);
  const cssHeight = cssWidth / safeAspect;

  // Bound the drawing buffer to a 4K frame, including on high-DPI displays.
  let scale = quality === 'interactive' ? 0.6 : 1;
  if (quality === 'final' && rasterScale !== undefined) {
    scale = Math.min(
      rasterScale,
      Math.sqrt((3840 * 2160) / (cssWidth * cssHeight)),
      4096 / Math.max(cssWidth, cssHeight)
    );
  }
  const previewWidth = Math.max(1, Math.round(cssWidth * scale));
  const previewHeight = Math.max(1, Math.round(cssHeight * scale));

  return { previewWidth, previewHeight, cssWidth, cssHeight };
}

function ensureBasic3DPreview(refs: PreviewRefs, canvasHost: HTMLDivElement | null, type: Basic3DType): Basic3DPreview {
  if (!canvasHost) {
    // Should not happen; render calls are guarded.
    throw new Error('canvasHost not ready');
  }
  if (!refs.basic3dPreview) {
    refs.basic3dPreview = new Basic3DPreview(canvasHost, type);
    return refs.basic3dPreview;
  }
  refs.basic3dPreview.setType(type);
  return refs.basic3dPreview;
}

function renderBasic3DOnce(
  ctx: PreviewRendererCtx,
  quality: FallbackQuality,
  opts?: RenderOnceOpts
): void {
  const canvasContainer = ctx.canvasContainer();
  const canvasHost = ctx.canvasHost();
  if (!canvasContainer || !canvasHost) return;

  const current = ctx.getConfig();
  const config = quality !== 'interactive' ? current
    : current.type === 'liquid3d' ? interactiveLiquid(current)
    : current.type === 'relief3d' ? interactiveRelief(current) : current;
  const aspect = config.width / config.height;
  // The sheet highlights can be thinner than a CSS pixel. Supersample them
  // even at 1x, and let the browser resolve the image at its displayed size.
  const mode = ctx.getRenderMode();
  const supersample = config.type === 'sheets3d' && shouldSupersampleSheets(config);
  const scale = mode === 'path' && config.type !== 'sheets3d' ? undefined : Math.max(supersample ? 2 : 1, window.devicePixelRatio);
  const { previewWidth, previewHeight, cssWidth, cssHeight } = getFallbackPreviewSize(canvasHost, aspect, quality, scale);

  let effective: WallpaperConfig = { ...config } as any;

  // 3D collision masking is expensive; keep interactive renders snappy by previewing without collisions.
  if (quality === 'interactive' && (effective as any).collisions?.mode === 'carve') {
    effective = {
      ...(effective as any),
      collisions: { ...(effective as any).collisions, mode: 'none', carve: { ...(effective as any).collisions.carve } }
    } as any;
  }

  try {
    const type = effective.type as Basic3DType;
    const p = ensureBasic3DPreview(ctx.refs, canvasHost, type);
    p.setMode(mode === 'path' ? 'path' : 'raster');
    p.renderOnce(effective as any, quality, {
      lighting: ctx.sheetLighting,
      onSamples: ctx.onLightSamples,
      onTraceError: error => ctx.setRenderError('Unable to trace lighting. Showing raster preview. ' + error.message),
      cameraOnly: !!opts?.cameraOnly,
      renderSize: { width: previewWidth, height: previewHeight }
    });

    const el = p.getDomElement();
    if (el) {
      el.style.width = `${Math.max(1, Math.round(cssWidth))}px`;
      el.style.height = `${Math.max(1, Math.round(cssHeight))}px`;
    }

    ctx.setRenderError(null);
  } catch (err: any) {
    ctx.setRenderError(String(err?.message || err));
    console.error('Render failed:', err);
  }
}

function render2DOnce(ctx: PreviewRendererCtx, quality: FallbackQuality): void {
  const canvasContainer = ctx.canvasContainer();
  const canvasHost = ctx.canvasHost();
  if (!canvasContainer || !canvasHost) return;

  const config = ctx.getConfig();
  const aspect = config.width / config.height;
  const { previewWidth, previewHeight, cssWidth, cssHeight } = getFallbackPreviewSize(canvasHost, aspect, quality);
  // Pixel coordinates determine 2D placement and density. Scale the displayed
  // canvas, not the recipe, so changing panels cannot rearrange a wallpaper.
  const fullSize = config.width * config.height <= 16_777_216 &&
    (quality === 'final' || config.width * config.height <= 2_100_000);
  let effective: WallpaperConfig = fullSize ? config : { ...config, width: previewWidth, height: previewHeight };

  // Performance knobs for heavy 2D generators.
  // We intentionally bias the interactive preview toward responsiveness.
  if (quality === 'interactive' && effective.type === 'flowlines2d') {
    const f: any = (effective as any).flowlines ?? {};
    effective = {
      ...(effective as any),
      flowlines: {
        ...f,
        // Reduce work per frame; final render runs shortly after.
        octaves: Math.max(1, Math.min(2, Math.round(Number(f.octaves) || 1))),
        maxLines: Math.max(0, Math.min(700, Math.round(Number(f.maxLines) || 0))),
        maxSteps: Math.max(1, Math.min(220, Math.round(Number(f.maxSteps) || 0))),
        // Favor fewer streamlines.
        spacingPx: Math.max(Number(f.spacingPx) || 2, 8),
        stepPx: Math.max(Number(f.stepPx) || 0.05, 1.2)
      }
    } as any;
  }

  try {
    let next: HTMLCanvasElement;
    if (config.type === 'topography2d' && quality === 'interactive') {
      next = renderTopography2DToCanvas({ ...config, width: previewWidth, height: previewHeight },
        ctx.refs.fallbackCanvas ?? undefined, true);
    } else if (config.type === 'packing2d' && !fullSize) {
      next = renderPacking2DToCanvas(config, ctx.refs.fallbackCanvas ?? undefined, effective);
    } else if (config.type === 'weave2d' && !fullSize) {
      next = renderWeave2DToCanvas(config, ctx.refs.fallbackCanvas ?? undefined, effective);
    } else if (config.type === 'fluidink2d' || config.type === 'moire2d') {
      next = ctx.refs.fallbackCanvas ?? document.createElement('canvas');
      const preview = ctx.refs.sampled2D ??= new Sampled2DPreview();
      // Filter Moiré for the physical display pixels. Resampling an already
      // rendered fine grid in CSS can introduce unrelated interference.
      const budget = quality === 'interactive' ? 320 * 180 : 3840 * 2160;
      const scale = Math.min(1, cssWidth * window.devicePixelRatio / config.width,
        Math.sqrt(budget / (config.width * config.height)));
      preview.render(config, next, quality === 'interactive', {
        width: Math.max(1, Math.round(config.width * scale)),
        height: Math.max(1, Math.round(config.height * scale))
      }, ctx.setRenderError);
    } else {
      next = renderWallpaperToCanvas(effective, ctx.refs.fallbackCanvas ?? undefined);
    }
    next.style.width = `${Math.max(1, Math.round(cssWidth))}px`;
    next.style.height = `${Math.max(1, Math.round(cssHeight))}px`;
    ctx.refs.fallbackCanvas = next;
    if (!next.parentElement) {
      canvasHost.innerHTML = '';
      canvasHost.appendChild(next);
    }
    ctx.setRenderError(null);
  } catch (err: any) {
    ctx.setRenderError(String(err?.message || err));
    console.error('Render failed:', err);
  }
}

type PopsicleConfig = Extract<WallpaperConfig, { type: 'popsicle' }>;

export function renderCurrentOnce(ctx: PreviewRendererCtx, quality: FallbackQuality, opts?: RenderOnceOpts): void {
  ctx.refs.sampled2D?.dispose();
  const config = ctx.getConfig();

  if (ctx.getRenderMode() === 'hybrid' && supportsHybrid(config)) {
    const host = ctx.canvasHost();
    if (!host) return;
    disposeBasic3DPreview(ctx.refs);
    ctx.refs.preview?.dispose();
    ctx.refs.preview = null;
    ctx.refs.fallbackCanvas = null;
    const preview = ctx.refs.hybridPreview ??= new HybridPreview(ctx.hybridLighting);
    const size = getFallbackPreviewSize(host, config.width / config.height, quality, Math.max(1, window.devicePixelRatio));
    try {
      const effective = quality !== 'interactive' ? config
        : config.type === 'liquid3d' ? interactiveLiquid(config)
        : config.type === 'relief3d' ? interactiveRelief(config) : config;
      preview.render(effective, host, quality === 'final', size, ctx.onLightSamples, ctx.setRenderError);
    } catch (error) {
      ctx.setRenderError(error instanceof Error ? error.message : String(error));
    }
    return;
  }
  ctx.refs.hybridPreview?.dispose();
  ctx.refs.hybridPreview = null;

  if (usesPopsiclePreview(config, ctx.getRenderMode())) {
    // Popsicle has its own persistent preview.
    if (quality === 'interactive') {
      if ((config as any).collisions?.mode === 'carve' && config.colors.length <= 8) {
        const c = {
          ...(config as any),
          collisions: { ...(config as any).collisions, mode: 'none', carve: { ...(config as any).collisions.carve } }
        } as PopsicleConfig;
        ctx.refs.preview?.setMode(ctx.getRenderMode());
        ctx.refs.preview?.renderOnce(c, 'interactive');
      } else {
        ctx.refs.preview?.setMode(ctx.getRenderMode());
        ctx.refs.preview?.renderOnce(config as PopsicleConfig, 'interactive');
      }
    } else {
      ctx.refs.preview?.setMode(ctx.getRenderMode());
      ctx.refs.preview?.renderOnce(config as PopsicleConfig, 'final');
    }
    return;
  }

  if (config.type === 'popsicle' || config.type === 'liquid3d' || config.type === 'sculpture3d' || config.type === 'relief3d' || config.type === 'filaments3d' || config.type === 'papercut3d' || config.type === 'spheres3d' || config.type === 'sheets3d' || config.type === 'triangles3d' || config.type === 'svg3d') {
    ctx.refs.fallbackCanvas = null;
    renderBasic3DOnce(ctx, quality, opts);
    return;
  }

  // 2D types
  disposeBasic3DPreview(ctx.refs);
  render2DOnce(ctx, quality);
}
