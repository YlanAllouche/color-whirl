import type { HybridFrame, HybridInput } from '@wallpaper-maker/core';
import { traceHybridLight } from '@wallpaper-maker/core/hybrid-trace';

self.onmessage = ({ data }: MessageEvent<HybridInput>) => {
  // The surface buffer is shared by successive passes, only detach the light.
  const send = (frame: HybridFrame) => self.postMessage(frame, { transfer: [frame.light.buffer] });
  send(traceHybridLight(data, send));
};
