import { fluidInkPixels, moirePixels, type FluidInk2DConfig, type Moire2DConfig } from '@wallpaper-maker/core';

export class Sampled2DPreview {
  private worker?: Worker;

  dispose() {
    this.worker?.terminate();
    this.worker = undefined;
  }

  render(config: FluidInk2DConfig | Moire2DConfig, canvas: HTMLCanvasElement, interactive: boolean,
    size: { width: number; height: number }, onError: (error: string | null) => void) {
    const paint = ({ width, height, pixels }: ReturnType<typeof fluidInkPixels>) => {
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0);
      onError(null);
    };
    if (interactive) {
      paint(config.type === 'moire2d'
        ? moirePixels(config, size.width, size.height)
        : fluidInkPixels(config, true));
      return;
    }

    const worker = this.worker = new Worker(new URL('./sampled-2d.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (this.worker !== worker) return;
      this.dispose();
      paint(data);
    };
    worker.onerror = event => {
      if (this.worker !== worker) return;
      this.dispose();
      onError(event.message || 'Unable to render 2D preview');
    };
    worker.postMessage({ config: JSON.parse(JSON.stringify(config)), ...size });
  }
}
