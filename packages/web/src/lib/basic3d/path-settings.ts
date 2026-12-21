import type { WebGLPathTracer } from 'three-gpu-pathtracer';

export const finalPathSamples = 48;

export function configurePathPreview(tracer: WebGLPathTracer) {
  tracer.renderToCanvas = true;
  tracer.dynamicLowRes = true;
  tracer.lowResScale = 0.5;
  tracer.synchronizeRenderSize = true;
  tracer.rasterizeScene = true;
  tracer.enablePathTracing = true;
  tracer.pausePathTracing = false;
  tracer.bounces = 4;
  tracer.transmissiveBounces = 2;
  tracer.filterGlossyFactor = 0.5;

  // Reduce internal texture atlas size for previews.
  try {
    tracer.textureSize?.set?.(512, 512);
  } catch {
    // Ignore.
  }
}
