import * as THREE from 'three';
import { createRng } from '@wallpaper-maker/core';
import { fixture, spec } from './fixture.mjs';
import { withTracer } from './render.mjs';
import { regions } from './metrics.mjs';

function readPatch(renderer, target, [x, y, w, h]) {
  const rgba = new Float32Array(w * h * 4);
  renderer.readRenderTargetPixels(target, x, target.height - y - h, w, h, rgba);
  if (!rgba.every(Number.isFinite) || !rgba.some(Boolean)) throw new Error('Invalid linear readback');
  const luminance = [];
  let red = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
    luminance.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
    red += r - (g + b) / 2;
  }
  return { luminance, redExcess: red / (w * h) };
}

export async function probe(job) {
  const { name, noiseSeed, scale = 1, checkpoints } = job;
  const width = spec.width * scale, height = spec.height * scale;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  if (!gl) return { unsupported: 'WebGL 2 unavailable' };
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const backend = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const limits = { maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE), maxRenderbuffer: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) };
  for (const extension of ['EXT_color_buffer_float', 'EXT_float_blend']) {
    if (!gl.getExtension(extension)) return { backend, unsupported: 'Missing ' + extension };
  }
  if (/SwiftShader|llvmpipe|software/i.test(backend)) return { backend, unsupported: 'Software backend outside study budget' };
  if (Math.max(width, height) > Math.min(limits.maxTexture, limits.maxRenderbuffer)) {
    return { backend, limits, unsupported: 'Target exceeds WebGL limits' };
  }
  const start = performance.now();
  // Fixed geometry and light UUIDs (the path tracer sorts lights by UUID).
  Math.random = createRng(spec.seed);
  const { scene, camera } = fixture(name, 24);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  Math.random = createRng(noiseSeed);
  const frames = [];
  const controller = new AbortController();
  let cancelAt, cancelledAfter, deliveredAt;
  let maxStepMs = 0;
  const syncPixel = new Float32Array(4);
  try {
    await withTracer({ scene, camera, renderer }, { stableNoise: job.sampler === 'stable', extra: job.extra }, async tracer => {
      if (job.sampler === 'pcg') {
        // Research only. three-gpu-pathtracer 0.0.24 exposes this choice only
        // on the internal material. Fail closed if that interface changes.
        const material = tracer._pathTracer?.material;
        if (material?.defines.RANDOM_TYPE !== 2) throw new Error('Unexpected tracer sampler interface');
        material.setDefine('RANDOM_TYPE', 0);
        material.seed = noiseSeed;
      }
      // One complete sample per yield. Bound queued work by synchronizing
      // one pixel, without transferring the entire linear target to the CPU.
      tracer.tiles.set(1, 1);
      const begin = performance.now();
      for (const samples of checkpoints) {
        while (tracer.samples < samples) {
          await new Promise(resolve => setTimeout(resolve, 0));
          controller.signal.throwIfAborted();
          const step = performance.now();
          tracer.renderToCanvas = tracer.samples === samples - 1;
          const before = tracer.samples;
          if (job.cancel && before === 1 && !cancelAt) {
            // Enqueue a request just before the second synchronous sample.
            cancelAt = performance.now();
            setTimeout(() => {
              deliveredAt = performance.now();
              cancelledAfter = tracer.samples;
              controller.abort();
            }, 0);
          }
          tracer.renderSample();
          if (tracer.samples > before) {
            renderer.readRenderTargetPixels(tracer.target, 0, 0, 1, 1, syncPixel);
            maxStepMs = Math.max(maxStepMs, performance.now() - step);
          }
          if (gl.isContextLost() || gl.getError()) throw new Error('WebGL failure while tracing');
        }
        const target = tracer.target;
        if (tracer.samples !== samples || target.width !== width || target.height !== height ||
            target.texture.type !== THREE.FloatType || gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) {
          throw new Error('Incomplete sample, precision or size mismatch');
        }
        const elapsed = performance.now();
        const patches = {};
        for (const [label, box] of Object.entries(regions[name])) {
          const patch = readPatch(renderer, target, box.map(v => v * scale));
          const mean = patch.luminance.reduce((a, b) => a + b) / patch.luminance.length;
          patches[label] = { mean, redExcess: patch.redExcess };
          if (name === 'diffuse') patches[label].luminance = patch.luminance;
        }
        if (gl.getError()) throw new Error('Linear target read failed');
        const encode = performance.now();
        const png = canvas.toDataURL('image/png');
        if (!png.startsWith('data:image/png;base64,')) throw new Error('PNG encoding failed');
        frames.push({ samples, elapsedMs: elapsed - start, traceMs: elapsed - begin,
          encodeMs: performance.now() - encode, patches, png });
      }
    });
    if (job.cancel) throw new Error('Aborted run produced output');
  } catch (error) {
    if (!controller.signal.aborted || error !== controller.signal.reason || frames.length) throw error;
  } finally {
    renderer.dispose();
  }
  const cancellation = job.cancel ? {
    cancelledAfter, dispatchMs: deliveredAt - cancelAt, cleanupMs: performance.now() - deliveredAt
  } : undefined;
  return { backend, limits, width, height, maxStepMs, cancellation, frames };
}
