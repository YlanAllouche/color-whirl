import { version } from 'three-gpu-pathtracer/package.json';
import { createSampledTracer } from '../src/lib/path-sampler.js';
import * as THREE from 'three';
import { createHybridView, createRng } from '@wallpaper-maker/core';
import { HybridLighting } from '../src/lib/basic3d/hybrid-lighting.ts';
import { configurePathPreview, finalPathSamples } from '../src/lib/basic3d/path-settings.ts';
import { fixture, spec } from './fixture.mjs';

export async function withTracer(built, options, run) {
  const { WebGLPathTracer } = await import('three-gpu-pathtracer');
  const { GenerateMeshBVHWorker } = await import('three-mesh-bvh/src/workers/GenerateMeshBVHWorker.js');
  const worker = new GenerateMeshBVHWorker();
  const { tracer, pcg } = createSampledTracer(
    () => new WebGLPathTracer(built.renderer), version, options.sampler, options.noiseSeed
  );
  try {
    if (options.sampler === 'pcg' && !pcg) throw new Error('Experimental PCG unavailable on ' + version);
    configurePathPreview(tracer);
    tracer.setBVHWorker(worker);
    // Exclude transitional frames, even at budgets below the editor's fade-in.
    tracer.stableNoise = options.stableNoise ?? true;
    tracer.transmissiveBounces = options.extra ?? tracer.transmissiveBounces;
    tracer.dynamicLowRes = tracer.rasterizeScene = false;
    tracer.renderDelay = tracer.fadeDuration = 0;
    tracer.minSamples = 1;
    await tracer.setSceneAsync(built.scene, built.camera);
    tracer.reset();
    return await run(tracer);
  } finally {
    worker.dispose();
    tracer.dispose();
  }
}

function pathPreview(built, samples) {
  return withTracer(built, {}, async tracer => {
    while (tracer.samples < samples) {
      await new Promise(requestAnimationFrame);
      tracer.renderSample();
    }
    if (tracer.samples !== samples || tracer.target.width !== spec.width || tracer.target.height !== spec.height) {
      throw new Error('Incomplete path accumulation or unexpected target size');
    }
    return { samples: tracer.samples, bounces: tracer.bounces, transmissiveBounces: tracer.transmissiveBounces };
  });
}

export async function capture(name, mode, budget) {
  const { width, height, seed } = spec;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) return { unsupported: 'WebGL 2 unavailable' };
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const backend = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  if (mode === 'path' && !gl.getExtension('EXT_color_buffer_float')) {
    return { backend, unsupported: 'Missing EXT_color_buffer_float' };
  }
  // Each capture runs in a fresh, disposable page. Seed the tracer's blue-noise initialization too.
  Math.random = createRng(seed);
  const { config, scene, camera } = fixture(name, budget ?? 24);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const shaderErrors = [];
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    shaderErrors.push([gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)]
      .filter(Boolean).join('\n').replaceAll('\0', '').trim());
  };
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const built = { scene, camera, renderer };
  const view = createHybridView(config, canvas, built);
  const start = performance.now();
  let details = { samples: 1 };
  if (mode === 'path') {
    details = await pathPreview(built, budget ?? finalPathSamples);
  } else if (mode === 'hybrid') {
    const frame = await new HybridLighting().trace(config, view, new AbortController().signal, () => {});
    if (frame.samples !== config.lighting.traceSamples) throw new Error('Incomplete Hybrid frame');
    view.draw(width, height, frame);
    details = { samples: frame.samples, grid: [frame.width, frame.height] };
  } else {
    view.draw(width, height);
  }
  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const ms = Math.round(performance.now() - start);
  const error = gl.getError();
  if (name === 'glass' && mode === 'hybrid' && !gl.isContextLost() &&
      shaderErrors.length === 1 && /projectionMatrix.*redefinition/.test(shaderErrors[0])) {
    return { backend, ...details, unsupported: 'Duplicate projectionMatrix uniform', diagnostic: shaderErrors[0] };
  }
  if (shaderErrors.length) throw new Error(shaderErrors.join('\n'));
  if (error || gl.isContextLost() || gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height ||
      !pixels.some((v, i) => v !== pixels[i % 4])) {
    throw new Error(`Invalid framebuffer (GL error ${error})`);
  }
  const png = canvas.toDataURL();
  view.dispose();
  return { backend, ms, ...details, png };
}
