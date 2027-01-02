import { createPreviewTracer } from '../preview-tracer';
import { configurePathPreview, finalPathSamples } from './path-settings';
import * as THREE from 'three';
import { drawOverBackground, traceScene } from './path-background';
import { sceneEnvironment } from './environment-key';
import type { SheetLighting } from './sheet-lighting';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import type { PopsicleConfig, Liquid3DConfig, Sculpture3DConfig, Relief3DConfig, Filaments3DConfig, PaperCut3DConfig, Spheres3DConfig, Sheets3DConfig, Triangles3DConfig, Svg3DConfig } from '@wallpaper-maker/core';
import {
  applyPaperCutCamera,
  createLiquid3DScene,
  createPopsicleScene,
  createSculpture3DScene,
  createRelief3DScene,
  createFilaments3DScene,
  createPaperCut3DScene,
  createPathPreviewScene,
  applySheetLight,
  updateSatin,
  updatePearlescent,
  updateTitanium,
  updateVellum,
  updateSoftbox,
  updateGradientEnvironment,
  studioFloorSubject, updateStudioFloor,
  updateSceneBackground,
  applyOrthographicCameraFromConfig,
  autoFitOrthographicCameraToBox,
  createSpheres3DScene,
  createSheets3DScene,
  createTriangles3DScene,
  createSvg3DScene
} from '@wallpaper-maker/core';

export type Basic3DType = 'popsicle' | 'liquid3d' | 'sculpture3d' | 'relief3d' | 'filaments3d' | 'papercut3d' | 'spheres3d' | 'sheets3d' | 'triangles3d' | 'svg3d';
export type Basic3DConfig = PopsicleConfig | Liquid3DConfig | Sculpture3DConfig | Relief3DConfig | Filaments3DConfig | PaperCut3DConfig | Spheres3DConfig | Sheets3DConfig | Triangles3DConfig | Svg3DConfig;
export type PreviewQuality = 'interactive' | 'final';
export type RenderMode = 'raster' | 'path';

export type RenderSize = { width: number; height: number };

function disposeMaterial(mat: any): void {
  if (!mat) return;
  if (Array.isArray(mat)) {
    for (const m of mat) disposeMaterial(m);
    return;
  }

  try {
    // Common texture fields.
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'envMap']) {
      const tex = (mat as any)[k];
      if (tex && typeof tex.dispose === 'function') tex.dispose();
    }
  } catch {
    // Ignore.
  }

  try {
    if (typeof mat.dispose === 'function') mat.dispose();
  } catch {
    // Ignore.
  }
}

function disposeSceneDeep(scene: THREE.Scene): void {
  if (scene.background instanceof THREE.Texture) scene.background.dispose();
  scene.traverse((obj: THREE.Object3D) => {
    const anyObj = obj as any;
    if (anyObj.geometry && typeof anyObj.geometry.dispose === 'function') {
      try {
        anyObj.geometry.dispose();
      } catch {
        // Ignore.
      }
    }
    if (anyObj.material) disposeMaterial(anyObj.material);
  });
}

function signatureWithoutCameraAndBloom(config: Basic3DConfig): string {
  // These configs are plain data; JSON.stringify is stable enough here.
  const normalized: any = {
    ...config,
    textureParams: { ...config.textureParams, satin: undefined, pearlescent: undefined, vellum: undefined, titanium: undefined },
    lighting: { ...config.lighting, softbox: undefined },
    environment: sceneEnvironment(config.environment, config.type === 'sheets3d'),
    studioFloor: undefined,
    backgroundGradient: !!config.backgroundGradient,
    camera: {}
  };
  if (normalized.bloom) {
    normalized.bloom = { ...normalized.bloom, enabled: false, strength: 0, radius: 0, threshold: 0 };
  }
  return JSON.stringify(normalized);
}

export class Basic3DPreview {
  private container: HTMLElement;
  private type: Basic3DType;

  private mode: RenderMode = 'raster';

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;

  private sheetTrace: AbortController | null = null;

  // Path tracing state
  private pathTracer: any = null;
  private bvhWorker: any = null;
  private pathInitPromise: Promise<void> | null = null;
  private pathRenderToken = 0;
  private pathBuild: Promise<unknown> | null = null;
  private pathView: ReturnType<typeof createPathPreviewScene> | null = null;
  private lastPathKey: string | null = null;
  private lastPathQuality: PreviewQuality | null = null;
  private pathLoopId: number | null = null;

  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private lastSig: string | null = null;
  private lastBloomEnabled: boolean | null = null;

  constructor(container: HTMLElement, type: Basic3DType) {
    this.container = container;
    this.type = type;
  }

  setMode(mode: RenderMode): void {
    const next: RenderMode = mode === 'path' ? 'path' : 'raster';
    if (this.mode === next) return;
    this.mode = next;
    if (this.type === 'sheets3d') {
      this.stopSheetTrace();
      // A traced material has additional shader attributes.
      this.lastSig = null;
    }
    if (next === 'raster') {
      this.pathRenderToken++;
      this.stopPathTracingLoop();
    }
    // Reset accumulation on mode change.
    this.pathTracer?.reset?.();
  }

  getDomElement(): HTMLCanvasElement | null {
    return (this.renderer?.domElement as HTMLCanvasElement | undefined) ?? null;
  }

  setType(type: Basic3DType): void {
    if (this.type === type) return;
    this.type = type;
    this.dispose();
  }

  private stopSheetTrace() {
    this.sheetTrace?.abort();
    this.sheetTrace = null;
  }

  dispose(): void {
    this.stopSheetTrace();
    const prev = {
      renderer: this.renderer,
      scene: this.scene,
      composer: this.composer
    };

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.lastSig = null;
    this.lastBloomEnabled = null;

    this.stopPathTracingLoop();
    try {
      this.pathTracer?.dispose?.();
    } catch {
      // Ignore.
    }
    this.pathTracer = null;

    try {
      this.bvhWorker?.dispose?.();
    } catch {
      // Ignore.
    }
    this.bvhWorker = null;

    this.pathInitPromise = null;
    this.lastPathKey = null;
    this.lastPathQuality = null;

    try {
      prev.composer?.dispose();
    } catch {
      // Ignore.
    }

    this.disposeSceneAndRenderer(prev.scene, prev.renderer);

    // Best-effort: ensure the host is clean.
    try {
      this.container.innerHTML = '';
    } catch {
      // Ignore.
    }
  }

  renderOnce(
    config: Basic3DConfig,
    quality: PreviewQuality,
    opts?: {
      cameraOnly?: boolean;
      renderSize?: RenderSize;
      lighting?: SheetLighting;
      onSamples?: (samples: number) => void;
      onTraceError?: (error: Error) => void;
    }
  ): void {
    const renderW = Math.max(1, Math.round(Number(opts?.renderSize?.width ?? config.width) || 1));
    const renderH = Math.max(1, Math.round(Number(opts?.renderSize?.height ?? config.height) || 1));

    const bloomEnabled = !!config.bloom?.enabled;
    const shouldComputeSig = !(opts?.cameraOnly === true);
    const nextSig = shouldComputeSig ? signatureWithoutCameraAndBloom(config) : null;

    const needsBuild = !this.renderer || !this.scene || !this.camera || (shouldComputeSig && nextSig !== this.lastSig);

    if (needsBuild) {
      this.rebuild(config);
      this.lastSig = shouldComputeSig ? nextSig : signatureWithoutCameraAndBloom(config);
      this.lastBloomEnabled = null;
    }

    if (!this.renderer || !this.scene || !this.camera) return;

    if (!needsBuild && shouldComputeSig) {
      updateStudioFloor(this.scene, config.studioFloor);
      updateSceneBackground(this.scene, config);
      updateGradientEnvironment(this.scene, config.environment);
      updateSoftbox(this.scene, config.lighting);
      const { satin, pearlescent, vellum, titanium } = config.textureParams;
      if (titanium) updateTitanium(this.scene, titanium);
      if (vellum) updateVellum(this.scene, vellum);
      if (satin) updateSatin(this.scene, satin);
      if (pearlescent) updatePearlescent(this.scene, pearlescent);
    }

    // Size (keep consistent with config dimensions).
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(renderW, renderH, false);

    // Camera (matches generator setup).
    const aspect = renderW / renderH;
    const frustumSize = 10;
    this.camera.left = (frustumSize * aspect) / -2;
    this.camera.right = (frustumSize * aspect) / 2;
    this.camera.top = frustumSize / 2;
    this.camera.bottom = frustumSize / -2;

    if (config.type === 'papercut3d') applyPaperCutCamera(this.camera, config.camera);
    else applyOrthographicCameraFromConfig(this.camera, config.camera);

    if (config.type !== 'papercut3d' && config.camera.mode !== 'manual') {
      // Auto-fit after applying user camera settings.
      try {
        const bounds = new THREE.Box3().setFromObject(studioFloorSubject(this.scene) ?? this.scene);
        const padding = Math.max(0.5, Math.min(0.999, Number(config.camera.padding) || 0.92));
        autoFitOrthographicCameraToBox(this.camera, bounds, { padding, minNear: 0.001, pushBackIfSlicing: true });
      } catch {
        // Ignore.
      }
    }

    // Bloom wiring is outside the generators; toggle/update without rebuilding.
    if (this.lastBloomEnabled !== bloomEnabled) {
      if (bloomEnabled) {
        this.composer = new EffectComposer(this.renderer);
        this.composer.setPixelRatio(1);
        this.composer.setSize(renderW, renderH);
        this.renderPass = new RenderPass(this.scene, this.camera as any);
        this.composer.addPass(this.renderPass);

        this.bloomPass = new UnrealBloomPass(new THREE.Vector2(renderW, renderH), config.bloom.strength, config.bloom.radius, config.bloom.threshold);
        this.composer.addPass(this.bloomPass);
      } else {
        try {
          this.composer?.dispose();
        } catch {
          // Ignore.
        }
        this.composer = null;
        this.renderPass = null;
        this.bloomPass = null;
      }
      this.lastBloomEnabled = bloomEnabled;
    }

    if (this.composer) {
      this.composer.setSize(renderW, renderH);
      if (this.renderPass) this.renderPass.camera = this.camera as any;
      if (this.bloomPass) {
        this.bloomPass.strength = config.bloom.strength;
        this.bloomPass.radius = config.bloom.radius;
        this.bloomPass.threshold = config.bloom.threshold;
        this.bloomPass.resolution.set(renderW, renderH);
      }
    }

    if (this.mode === 'path' && config.type !== 'sheets3d') {
      const token = ++this.pathRenderToken;
      void this.renderPath(config, quality, renderW, renderH, token).catch((err) => {
        if (token !== this.pathRenderToken) return;
        // Never leave the UI blank if path tracing setup fails.
        if (!(err instanceof RangeError)) console.error('Path traced preview failed:', err);
        try {
          this.stopPathTracingLoop();
          this.mode = 'raster';
          this.renderOnce(config, quality, opts);
          opts?.onTraceError?.(err);
        } catch {
          // Ignore.
        }
      });
      return;
    }

    // Generator hooks (collision masking, etc.).
    try {
      (this.scene.userData as any).__wmBeforeRender?.(this.renderer, this.scene, this.camera);
    } catch {
      // Ignore.
    }

    this.draw();
    if (config.type === 'sheets3d' && this.mode === 'path' && opts?.lighting && !this.sheetTrace) {
      opts.onSamples?.(0);
      if (quality !== 'final') return;
      const scene = this.scene;
      const controller = this.sheetTrace = new AbortController();
      void opts.lighting.trace(config, controller.signal, frame => {
        applySheetLight(scene, config.sheets, frame);
        this.draw();
        opts.onSamples?.(frame.samples);
      }, scene).catch(error => {
        if (controller.signal.aborted) return;
        this.stopSheetTrace();
        opts.onTraceError?.(error);
      });
    }
  }

  private draw() {
    if (this.composer) this.composer.render();
    else if (this.renderer && this.scene && this.camera) this.renderer.render(this.scene, this.camera);
  }

  private getPathKey(config: Basic3DConfig): string {
    // The screen-space paint is composited after sampling.
    return JSON.stringify({ ...config, backgroundGradient: !!config.backgroundGradient });
  }

  private async initPathTracer(): Promise<void> {
    if (this.pathTracer) return;
    const renderer = this.renderer;
    const [mod, bvhMod] = await Promise.all([
      import('three-gpu-pathtracer'),
      import('three-mesh-bvh/src/workers/GenerateMeshBVHWorker.js')
    ]);
    if (!renderer || renderer !== this.renderer) return;
    const WebGLPathTracer = (mod as any).WebGLPathTracer ?? (mod as any).default?.WebGLPathTracer;
    if (!WebGLPathTracer) throw new Error('WebGLPathTracer export not found in three-gpu-pathtracer');
    this.pathTracer = createPreviewTracer(() => new WebGLPathTracer(renderer));

    // Required for setSceneAsync.
    if (!this.bvhWorker) {
      const GenerateMeshBVHWorker = (bvhMod as any).GenerateMeshBVHWorker ?? (bvhMod as any).default;
      if (!GenerateMeshBVHWorker) {
        throw new Error('GenerateMeshBVHWorker export not found in three-mesh-bvh');
      }
      this.bvhWorker = new GenerateMeshBVHWorker();
    }
    try {
      this.pathTracer.setBVHWorker?.(this.bvhWorker);
    } catch {
      // Ignore; setSceneAsync will throw if unsupported.
    }

    configurePathPreview(this.pathTracer);
    const present = this.pathTracer.renderToCanvasCallback;
    this.pathTracer.renderToCanvasCallback = (target: THREE.WebGLRenderTarget, renderer: THREE.WebGLRenderer,
      quad: Parameters<typeof drawOverBackground>[2]) => {
      if (!drawOverBackground(renderer, this.scene, quad)) present(target, renderer, quad);
    };
  }

  private stopPathTracingLoop(): void {
    if (this.pathLoopId != null) {
      try {
        cancelAnimationFrame(this.pathLoopId);
      } catch {
        // Ignore
      }
      this.pathLoopId = null;
    }
  }

  private startPathTracingLoop(sampleBudget: number): void {
    this.stopPathTracingLoop();
    const loop = () => {
      if (!this.pathTracer) return;
      if (this.pathTracer.pausePathTracing) return;
      if (this.pathTracer.samples >= sampleBudget) {
        this.stopPathTracingLoop();
        return;
      }
      this.pathTracer.renderSample();
      this.pathLoopId = requestAnimationFrame(loop);
    };
    this.pathLoopId = requestAnimationFrame(loop);
  }

  private async renderPath(config: Basic3DConfig, quality: PreviewQuality, renderW: number, renderH: number, token: number): Promise<void> {
    if (!this.renderer || !this.scene || !this.camera) return;

    this.stopPathTracingLoop();
    // Reject expensive expansion before allocating a tracer or BVH worker.
    this.pathView ??= createPathPreviewScene(this.scene, config.environment);
    // Lazy init path tracer.
    if (!this.pathInitPromise) this.pathInitPromise = this.initPathTracer();
    await this.pathInitPromise;
    // Only one BVH build can own this worker. Coalesce edits while it runs.
    // The superseded request handles its own errors. Retry with the latest view.
    if (this.pathBuild) await this.pathBuild.catch(() => {});
    if (token !== this.pathRenderToken) return;
    if (!this.pathTracer) return;

    // Size.
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(renderW, renderH, false);

    const key = this.getPathKey(config);
    const changed = key !== this.lastPathKey;
    const qualityChanged = quality !== this.lastPathQuality;
    this.lastPathQuality = quality;

    if (changed) {
      // A cancelled build may still replace the tracer's internal scene.
      this.lastPathKey = null;
      this.pathView.refresh();
      const build = this.pathTracer.setSceneAsync(traceScene(this.pathView.scene), this.camera);
      this.pathBuild = build;
      try {
        await build;
      } finally {
        if (this.pathBuild === build) this.pathBuild = null;
      }
      if (token !== this.pathRenderToken) return;
      this.lastPathKey = key;
      this.pathTracer.reset();
    } else if (qualityChanged) {
      this.pathTracer.reset();
    } else if (config.backgroundGradient && this.pathTracer.samples >= finalPathSamples) {
      // Present a changed backdrop even after the animation loop has settled.
      this.pathTracer.renderSample();
    }

    if (quality === 'interactive') {
      this.pathTracer.renderScale = 0.65;
      this.startPathTracingLoop(2);
    } else {
      this.pathTracer.renderScale = 1.0;
      this.startPathTracingLoop(finalPathSamples);
    }
  }

  private rebuild(config: Basic3DConfig): void {
    this.stopSheetTrace();
    const collisionMaskScale = config.collisions?.mode === 'carve' ? 0.6 : 1;
    const built =
      this.type === 'popsicle'
        ? createPopsicleScene(config as PopsicleConfig, { preserveDrawingBuffer: true, pixelRatio: 1, collisionMaskScale })
        : this.type === 'spheres3d'
        ? createSpheres3DScene(config as Spheres3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1, collisionMaskScale })
        : this.type === 'liquid3d'
          ? createLiquid3DScene(config as Liquid3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1 })
        : this.type === 'sculpture3d'
          ? createSculpture3DScene(config as Sculpture3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1 })
        : this.type === 'relief3d'
          ? createRelief3DScene(config as Relief3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1 })
        : this.type === 'filaments3d'
          ? createFilaments3DScene(config as Filaments3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1 })
        : this.type === 'papercut3d'
          ? createPaperCut3DScene(config as PaperCut3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1 })
        : this.type === 'sheets3d'
          ? createSheets3DScene(config as Sheets3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1, collisionMaskScale })
        : this.type === 'svg3d'
          ? createSvg3DScene(config as Svg3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1, collisionMaskScale })
          : createTriangles3DScene(config as Triangles3DConfig, { preserveDrawingBuffer: true, pixelRatio: 1, collisionMaskScale });

    const nextScene = built.scene;
    const nextCamera = built.camera;
    const nextRenderer = built.renderer;

    const nextEl = nextRenderer.domElement;
    nextEl.style.display = 'block';
    nextEl.style.touchAction = 'none';

    const prev = {
      renderer: this.renderer,
      scene: this.scene,
      composer: this.composer
    };

    // Swap in the new canvas first so a failed dispose doesn't blank the UI.
    try {
      const prevEl = prev.renderer?.domElement;
      if (prevEl && prevEl.parentElement === this.container) {
        this.container.replaceChild(nextEl, prevEl);
      } else {
        this.container.innerHTML = '';
        this.container.appendChild(nextEl);
      }
    } catch {
      // Last resort.
      try {
        this.container.innerHTML = '';
        this.container.appendChild(nextEl);
      } catch {
        // Ignore.
      }
    }

    this.scene = nextScene;
    this.camera = nextCamera;
    this.renderer = nextRenderer;

    // Path tracer is tied to a renderer; reset on rebuild.
    if (this.pathTracer) {
      this.stopPathTracingLoop();
      try {
        this.pathTracer.dispose?.();
      } catch {
        // Ignore.
      }
      this.pathTracer = null;
      this.pathInitPromise = null;
      this.lastPathKey = null;
      this.lastPathQuality = null;
    }

    try {
      this.bvhWorker?.dispose?.();
    } catch {
      // Ignore.
    }
    this.bvhWorker = null;

    // Recreate composer wiring lazily after rebuild.
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;

    try {
      prev.composer?.dispose();
    } catch {
      // Ignore.
    }

    this.disposeSceneAndRenderer(prev.scene, prev.renderer);
  }

  private disposeSceneAndRenderer(scene: THREE.Scene | null, renderer: THREE.WebGLRenderer | null): void {
    this.pathRenderToken++;
    this.pathBuild = null;
    this.pathInitPromise = null;
    this.pathView?.dispose();
    this.pathView = null;
    if (scene) {
      try {
        (scene.userData as any).__wmDisposeCollisionMasking?.();
      } catch {
        // Ignore.
      }
      try {
        (scene.userData as any).__wmDisposeProceduralEnvironment?.();
      } catch {
        // Ignore.
      }
      try {
        delete (scene.userData as any).__wmDisposeProceduralEnvironment;
      } catch {
        // Ignore.
      }

      try {
        disposeSceneDeep(scene);
      } catch {
        // Ignore.
      }
    }

    if (renderer) {
      try {
        renderer.dispose();
      } catch {
        // Ignore.
      }
    }
  }
}
