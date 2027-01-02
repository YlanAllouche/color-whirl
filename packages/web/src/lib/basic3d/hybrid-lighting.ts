import { createHybridView, hybridSamples, type HybridConfig, type HybridFrame } from '@wallpaper-maker/core';
import { sceneEnvironment, tracedEnvironment } from './environment-key';
import { LightingCache } from './lighting-cache';

type View = ReturnType<typeof createHybridView>;

export class HybridLighting extends LightingCache<HybridFrame> {
  async trace(config: HybridConfig, view: View, signal: AbortSignal, update: (frame: HybridFrame) => void) {
    // The light is evaluated in camera space. The shader applies shadow
    // visibility and postprocessing without changing the light paths.
    // Fill, rim and softbox only affect direct shading. Reuse the traced key and ambient light.
    const lighting = { ...config.lighting, fillColor: undefined, rimColor: undefined, rimStrength: undefined, softbox: undefined };
    const key = JSON.stringify({
      ...config, lighting, textureParams: { ...config.textureParams, satin: undefined, pearlescent: undefined, vellum: undefined, titanium: undefined },
      environment: tracedEnvironment(config.environment),
      studioFloor: null,
      shadows: null, bloom: null, rendering: null, backgroundColor: null, backgroundGradient: null
    });
    return this.run(key, hybridSamples(config), signal, update, () => {
      const input = view.input();
      const buffers: Transferable[] = [];
      for (const surface of input.surfaces) {
        buffers.push(surface.positions.buffer);
        if (surface.indices) buffers.push(surface.indices.buffer);
        if (surface.normals) buffers.push(surface.normals.buffer);
      }
      const worker = new Worker(new URL('./hybrid-light.worker.ts', import.meta.url), { type: 'module' });
      worker.postMessage(input, buffers);
      return worker;
    });
  }
}

export class HybridPreview {
  private view?: View;
  private controller?: AbortController;
  private key = '';
  private width = 1;
  private height = 1;
  private canvas = document.createElement('canvas');

  constructor(private lighting: HybridLighting) {
    this.canvas.style.display = 'block';
  }

  render(config: HybridConfig, host: HTMLElement, final: boolean,
    size: { previewWidth: number; previewHeight: number; cssWidth: number; cssHeight: number },
    onSamples: (count: number) => void, onError: (message: string | null) => void) {
    const key = JSON.stringify({
      ...config, lighting: { ...config.lighting, softbox: undefined },
      studioFloor: undefined,
      backgroundGradient: undefined,
      environment: sceneEnvironment(config.environment, true)
    });
    if (this.key !== key || !this.view) {
      this.controller?.abort();
      this.controller = undefined;
      this.view?.dispose();
      this.view = undefined;
      this.view = createHybridView(config, this.canvas);
      this.key = key;
      onSamples(0);
      onError(null);
    }
    const view = this.view;
    view.updateBackground(config);
    view.updateSoftbox(config.lighting);
    view.updateGradientEnvironment(config.environment);
    this.width = size.previewWidth;
    this.height = size.previewHeight;
    this.canvas.style.width = size.cssWidth + 'px';
    this.canvas.style.height = size.cssHeight + 'px';
    if (this.canvas.parentElement !== host) host.replaceChildren(this.canvas);
    view.draw(this.width, this.height);
    if (!final || this.controller) return;
    const controller = this.controller = new AbortController();
    this.lighting.trace(config, view, controller.signal, frame => {
      view.draw(this.width, this.height, frame);
      onSamples(frame.samples);
    }).catch(error => {
      if (!controller.signal.aborted) {
        this.controller = undefined;
        onError('Unable to trace lighting. ' + error.message);
      }
    });
  }

  dispose() {
    this.controller?.abort();
    this.view?.dispose();
    this.canvas.remove();
  }
}
