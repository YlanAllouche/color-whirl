import { fluidInkPixels, type FluidInk2DConfig } from '@wallpaper-maker/core';

export class FluidInkPreview {
  private worker?: Worker;

  dispose() {
    this.worker?.terminate();
    this.worker = undefined;
  }

  render(config: FluidInk2DConfig, canvas: HTMLCanvasElement, interactive: boolean, onError: (error: string | null) => void) {
    const paint = ({ width, height, pixels }: ReturnType<typeof fluidInkPixels>) => {
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0);
      onError(null);
    };
    if (interactive) {
      paint(fluidInkPixels(config, true));
      return;
    }

    const worker = this.worker = new Worker(new URL('./fluid-ink.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (this.worker !== worker) return;
      this.dispose();
      paint(data);
    };
    worker.onerror = event => {
      if (this.worker !== worker) return;
      this.dispose();
      onError(event.message || 'Unable to render Fluid Ink preview');
    };
    worker.postMessage(JSON.parse(JSON.stringify(config)));
  }
}
