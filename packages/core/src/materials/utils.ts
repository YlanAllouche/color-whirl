import * as THREE from 'three';

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

// Three only declares worldPosition for some lighting and material variants.
// Bubbles and Voronoi share this varying even on unshadowed Cel surfaces.
export function addSurfaceWorldPosition(shader: { vertexShader: string; fragmentShader: string }) {
  const varying = 'varying vec3 wmSurfaceWorldPos;\n';
  if (shader.vertexShader.includes(varying)) return;

  const anchor = shader.vertexShader.includes('#include <project_vertex>')
    ? '#include <project_vertex>' : '#include <begin_vertex>';
  shader.vertexShader = varying + shader.vertexShader.replace(anchor, `${anchor}
    vec4 wmSurfacePosition = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      wmSurfacePosition = batchingMatrix * wmSurfacePosition;
    #endif
    #ifdef USE_INSTANCING
      wmSurfacePosition = instanceMatrix * wmSurfacePosition;
    #endif
    wmSurfaceWorldPos = (modelMatrix * wmSurfacePosition).xyz;
  `);
  shader.fragmentShader = varying + shader.fragmentShader;
}

export function chainOnBeforeCompile(
  material: THREE.Material,
  fn: (shader: any) => void,
  keyPart: string
): void {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader: any, renderer: any) => {
    (prev as any)?.(shader, renderer);
    fn(shader);
  };

  const prevKey = (material as any).customProgramCacheKey;
  (material as any).customProgramCacheKey = () => {
    const a = typeof prevKey === 'function' ? String(prevKey.call(material)) : '';
    return a ? `${a}|${keyPart}` : keyPart;
  };
  material.needsUpdate = true;
}
