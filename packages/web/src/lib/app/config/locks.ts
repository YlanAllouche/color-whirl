import { cloneTextureParams } from '$lib/app/config/materials';
import { STUDIO_CHANNELS, supportsStudioFloor, type WallpaperConfig } from '@wallpaper-maker/core';

const studioPaths = new Set([...STUDIO_CHANNELS, 'rimStrength', 'softbox'].map(key => 'lighting.' + key));

export type LockMap = Record<string, boolean>;

function cloneAny<T>(value: T): T {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
}

export function isLocked(locks: LockMap, path: string): boolean {
  return !!locks[path];
}

export function toggleLock(locks: LockMap, path: string): LockMap {
  return { ...locks, [path]: !locks[path] };
}

function getAtPath(obj: any, path: string): any {
  const parts = path.split('.').filter(Boolean);
  let cur = obj;
  for (const p of parts) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return cur;
}

function setAtPath(obj: any, path: string, value: any): void {
  const parts = path.split('.').filter(Boolean);
  if (parts.length === 0) return;
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (cur[p] == null || typeof cur[p] !== 'object') cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

export function mergeWithLocks(current: WallpaperConfig, next: WallpaperConfig, locks: LockMap): WallpaperConfig {
  const merged: WallpaperConfig = {
    ...next,
    colors: [...next.colors],
    palette: {
      overrides: Array.isArray((next as any).palette?.overrides) ? cloneAny((next as any).palette.overrides) : []
    } as any,
    textureParams: cloneTextureParams(next.textureParams),
    voronoi: {
      ...((next as any).voronoi ?? {}),
      nucleus: { ...(((next as any).voronoi?.nucleus ?? { enabled: false }) as any) }
    } as any,
    facades: {
      side: { ...next.facades.side },
      grazing: { ...next.facades.grazing },
      outline: { ...next.facades.outline }
    },
    edge: { ...next.edge, seam: { ...next.edge.seam }, band: { ...next.edge.band } },
    bubbles: { ...(next as any).bubbles, interior: { ...((next as any).bubbles?.interior ?? { enabled: true }) } },
    emission: { ...next.emission },
    bloom: { ...next.bloom },
    collisions: { ...next.collisions, carve: { ...next.collisions.carve } },
    lighting: {
      ...next.lighting,
      position: { ...next.lighting.position }
    },
    camera: { ...next.camera },
    environment: { ...next.environment },
    shadows: { ...next.shadows },
    rendering: { ...next.rendering },
    geometry: { ...next.geometry }
  };

  // The existing background lock covers the solid fallback and the entire ramp.
  if (locks.backgroundColor && current.backgroundGradient) merged.backgroundGradient = current.backgroundGradient;

  if (locks.studioFloor && current.studioFloor && supportsStudioFloor(merged.type)) {
    merged.studioFloor = { ...current.studioFloor };
  }

  // Resolution is not randomized; always preserve the current values.
  merged.width = current.width;
  merged.height = current.height;

  // Geometry quality is not randomized; always preserve the current value.
  merged.geometry = { ...current.geometry };

  // 3D collisions are not randomized; preserve them when the type stays 3D.
  const currentIs3D =
    current.type === 'popsicle' ||
    current.type === 'spheres3d' ||
    current.type === 'liquid3d' ||
    current.type === 'sculpture3d' ||
    current.type === 'relief3d' ||
    current.type === 'filaments3d' ||
    current.type === 'papercut3d' ||
    current.type === 'sheets3d' ||
    current.type === 'triangles3d' ||
    current.type === 'svg3d';
  const nextIs3D =
    merged.type === 'popsicle' ||
    merged.type === 'spheres3d' ||
    merged.type === 'liquid3d' ||
    merged.type === 'sculpture3d' ||
    merged.type === 'relief3d' ||
    merged.type === 'filaments3d' ||
    merged.type === 'papercut3d' ||
    merged.type === 'sheets3d' ||
    merged.type === 'triangles3d' ||
    merged.type === 'svg3d';
  if (currentIs3D && nextIs3D) {
    merged.collisions = cloneAny(current.collisions);
    // Randomization selects only legacy styles. Keep custom gradient stops for reuse.
    if (current.environment.gradient) merged.environment.gradient = { ...current.environment.gradient };
  }

  // Retain adjustments for finishes that randomization never generates.
  if (current.textureParams.titanium) merged.textureParams.titanium = { ...current.textureParams.titanium };
  if (current.textureParams.vellum) merged.textureParams.vellum = { ...current.textureParams.vellum };
  if (current.textureParams.pearlescent) merged.textureParams.pearlescent = { ...current.textureParams.pearlescent };
  if (current.textureParams.satin) merged.textureParams.satin = { ...current.textureParams.satin };

  // Random recipes omit the opt-in studio fields. Locked colors still
  // belong to the incoming rig when switching between 3D generators.
  for (const [path, locked] of Object.entries(locks)) {
    if (!locked) continue;
    const curVal = getAtPath(current as any, path);
    if (typeof curVal === 'undefined') continue;
    const nextVal = getAtPath(merged as any, path);
    if (typeof nextVal === 'undefined' && !(currentIs3D && nextIs3D && studioPaths.has(path))) continue;
    setAtPath(merged as any, path, cloneAny(curVal));
  }

  // A locked radius may lie outside the generated range. Move only the free endpoint.
  if (merged.type === 'packing2d' && merged.packing.minRadius > merged.packing.maxRadius) {
    if (locks['packing.minRadius']) merged.packing.maxRadius = merged.packing.minRadius;
    else merged.packing.minRadius = merged.packing.maxRadius;
  }

  // Randomize-current special case: never randomize the SVG source.
  if ((current.type === 'svg2d' || current.type === 'svg3d') && merged.type === current.type) {
    try {
      (merged as any).svg = { ...(merged as any).svg, source: (current as any).svg?.source };
    } catch {
      // Ignore.
    }
  }

  return merged;
}
