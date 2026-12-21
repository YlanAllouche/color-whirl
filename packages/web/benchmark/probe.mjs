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
  if (!gl.getExtension('EXT_color_buffer_float')) return { backend, unsupported: 'Missing EXT_color_buffer_float' };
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
  const syncPixel = new Float32Array(4);
  try {
    await withTracer({ scene, camera, renderer }, job, async tracer => {
      // One complete sample per yield. Bound queued work by synchronizing
      // one pixel, without transferring the entire linear target to the CPU.
      tracer.tiles.set(1, 1);
      const begin = performance.now();
      for (const samples of checkpoints) {
        while (tracer.samples < samples) {
          await new Promise(resolve => setTimeout(resolve, 0));
          tracer.renderToCanvas = tracer.samples === samples - 1;
          const before = tracer.samples;
          tracer.renderSample();
          if (tracer.samples > before) renderer.readRenderTargetPixels(tracer.target, 0, 0, 1, 1, syncPixel);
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
          patches[label] = readPatch(renderer, target, box.map(v => v * scale));
        }
        if (gl.getError()) throw new Error('Linear target read failed');
        const encode = performance.now();
        const png = canvas.toDataURL('image/png');
        if (!png.startsWith('data:image/png;base64,')) throw new Error('PNG encoding failed');
        frames.push({ samples, elapsedMs: elapsed - start, traceMs: elapsed - begin,
          encodeMs: performance.now() - encode, patches, png });
      }
    });
    return { backend, limits, width, height, frames };
  } finally {
    renderer.dispose();
  }
}
