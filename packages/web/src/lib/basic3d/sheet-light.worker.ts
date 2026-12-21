import type { SheetLightInput } from '@wallpaper-maker/core';
import { traceSheetLight } from '@wallpaper-maker/core/sheet-trace';

self.onmessage = ({ data }: MessageEvent<SheetLightInput>) => {
  traceSheetLight(data, frame => self.postMessage(frame, { transfer: [frame.irradiance.buffer] }));
};
