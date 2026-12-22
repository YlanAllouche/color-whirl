import { version } from 'three-gpu-pathtracer/package.json';
import type { WebGLPathTracer } from 'three-gpu-pathtracer';
import { createSampledTracer } from './path-sampler.js';

export function createPreviewTracer(create: () => WebGLPathTracer) {
  const requested = import.meta.env.VITE_EXPERIMENTAL_PATH_SAMPLER;
  const { tracer, pcg } = createSampledTracer(create, version, requested);
  if (requested === 'pcg' && !pcg) {
    console.warn('Experimental PCG sampling unavailable. Using the default path sampler.');
  }
  return tracer;
}
