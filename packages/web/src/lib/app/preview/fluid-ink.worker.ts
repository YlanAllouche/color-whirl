import { fluidInkPixels, type FluidInk2DConfig } from '@wallpaper-maker/core';

self.onmessage = ({ data }: MessageEvent<FluidInk2DConfig>) => {
  const frame = fluidInkPixels(data);
  self.postMessage(frame, { transfer: [frame.pixels.buffer] });
};
