import { Scene } from 'three';
import { addSheetLayers, createSheetLightInput, type SheetLightFrame, type Sheets3DConfig } from '@wallpaper-maker/core';

interface Task {
  key: string;
  worker: Worker;
  listeners: Set<(frame: SheetLightFrame | Error) => void>;
  latest?: SheetLightFrame;
}

// One cache per editor. Preview and export can follow the same computation,
// but editing during an export must not cancel or mutate its snapshot.
export class SheetLighting {
  private current?: Task;

  private start(key: string, config: Sheets3DConfig, scene?: Scene): Task {
    const source = scene ?? new Scene();
    if (!scene) addSheetLayers(source, config);
    const input = createSheetLightInput(source, config);
    const worker = new Worker(new URL('./sheet-light.worker.ts', import.meta.url), { type: 'module' });
    const task: Task = { key, worker, listeners: new Set() };
    worker.onmessage = ({ data }: MessageEvent<SheetLightFrame>) => {
      task.latest = data;
      if (data.samples === input.samples) worker.terminate();
      for (const listener of task.listeners) listener(data);
    };
    worker.onerror = event => {
      worker.terminate();
      if (this.current === task) this.current = undefined;
      for (const listener of task.listeners) listener(new Error(event.message || 'Lighting worker failed'));
    };
    worker.postMessage(input, [input.positions.buffer, input.albedo.buffer, input.emission.buffer]);
    return task;
  }

  async trace(config: Sheets3DConfig, signal: AbortSignal, update: (frame: SheetLightFrame) => void, scene?: Scene) {
    signal.throwIfAborted();
    // View-dependent finish and postprocessing are evaluated by the shader.
    // A change to these controls can reuse the completed diffuse solution.
    const key = JSON.stringify({
      ...config, width: 0, height: 0, camera: null, bloom: null, rendering: null, backgroundColor: null,
      sheets: { ...config.sheets, roughness: 0, rimLight: 0, occlusion: 0, halo: 0, sheen: 0, sheenColor: null }
    });
    const samples = config.sheets.traceSamples;
    if (this.current?.key !== key) this.current = this.start(key, config, scene);
    const task = this.current;
    return new Promise<SheetLightFrame>((resolve, reject) => {
      const stop = () => {
        signal.removeEventListener('abort', abort);
        task.listeners.delete(listener);
        if (!task.listeners.size && task.latest?.samples !== samples) {
          task.worker.terminate();
          if (this.current === task) this.current = undefined;
        }
      };
      const abort = () => {
        stop();
        reject(signal.reason);
      };
      const listener = (frame: SheetLightFrame | Error) => {
        try {
          if (frame instanceof Error) throw frame;
          update(frame);
          if (frame.samples === samples) {
            stop();
            resolve(frame);
          }
        } catch (error) {
          stop();
          reject(error);
        }
      };
      signal.addEventListener('abort', abort);
      task.listeners.add(listener);
      if (task.latest) listener(task.latest);
    });
  }
}
