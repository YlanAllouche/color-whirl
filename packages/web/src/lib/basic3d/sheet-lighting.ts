import { Scene } from 'three';
import { addSheetLayers, createSheetLightInput, type SheetLightFrame, type Sheets3DConfig } from '@wallpaper-maker/core';
import { tracedEnvironment } from './environment-key';
import { LightingCache } from './lighting-cache';

export class SheetLighting extends LightingCache<SheetLightFrame> {
  async trace(config: Sheets3DConfig, signal: AbortSignal, update: (frame: SheetLightFrame) => void, scene?: Scene) {
    // View-dependent finish and postprocessing are evaluated by the shader.
    // A change to these controls can reuse the completed diffuse solution.
    // Fill, rim and softbox only affect direct shading. Reuse the traced key and ambient light.
    const lighting = { ...config.lighting, fillColor: undefined, rimColor: undefined, rimStrength: undefined, softbox: undefined };
    const key = JSON.stringify({
      ...config, lighting, textureParams: { ...config.textureParams, satin: undefined, pearlescent: undefined, vellum: undefined, titanium: undefined },
      width: 0, height: 0, camera: null, bloom: null, rendering: null, backgroundColor: null, backgroundGradient: null,
      environment: tracedEnvironment(config.environment),
      sheets: { ...config.sheets, roughness: 0, rimLight: 0, occlusion: 0, halo: 0, sheen: 0, sheenColor: null }
    });
    return this.run(key, config.sheets.traceSamples, signal, update, () => {
      const source = scene ?? new Scene();
      if (!scene) addSheetLayers(source, config);
      const input = createSheetLightInput(source, config);
      const worker = new Worker(new URL('./sheet-light.worker.ts', import.meta.url), { type: 'module' });
      worker.postMessage(input, [input.positions.buffer, input.albedo.buffer, input.emission.buffer]);
      return worker;
    });
  }
}
