import { fluidInkPixels, moirePixels, type FluidInk2DConfig, type Moire2DConfig } from '@wallpaper-maker/core';

type Request = { config: FluidInk2DConfig | Moire2DConfig; width: number; height: number };

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { config, width, height } = data;
  const frame = config.type === 'moire2d' ? moirePixels(config, width, height) : fluidInkPixels(config);
  self.postMessage(frame, { transfer: [frame.pixels.buffer] });
};
