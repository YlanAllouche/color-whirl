import { Camera, NormalBlending, Scene, Texture, type WebGLRenderer } from 'three';
import type { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// GPU path tracing interprets every scene background texture as a spherical
// light map. Give it a transparent view of the same scene and composite the
// screen-space paint behind its output. Keep the raster scene intact.
export function traceScene(scene: Scene): Scene {
  if (!scene.background) return scene;
  return Object.create(scene, { background: { value: null } });
}

export function drawOverBackground(renderer: WebGLRenderer, scene: Scene | null, quad: FullScreenQuad) {
  if (!(scene?.background instanceof Texture)) return false;
  const layer = new Scene();
  layer.background = scene.background;
  const { autoClear } = renderer;
  const { blending, transparent } = quad.material;
  try {
    renderer.render(layer, new Camera());
    renderer.autoClear = false;
    quad.material.transparent = true;
    quad.material.blending = NormalBlending;
    quad.render(renderer);
  } finally {
    renderer.autoClear = autoClear;
    quad.material.transparent = transparent;
    quad.material.blending = blending;
  }
  return true;
}
