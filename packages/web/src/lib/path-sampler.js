// WebGLPathTracer has no public sampler selector in 0.0.24. Keep this
// experiment confined to fresh tracers, before attaching a worker or scene.
/**
 * @template {{ dispose(): void }} T
 * @param {() => T} create
 * @param {string} version
 * @param {string | undefined} requested
 * @param {number} [seed]
 */
export function createSampledTracer(create, version, requested, seed = 0) {
  const tracer = create();
  if (requested !== 'pcg' || version !== '0.0.24') return { tracer, pcg: false };

  try {
    const privateApi = /** @type {{ _pathTracer?: { material?: {
     * defines?: { RANDOM_TYPE?: number }, seed: number,
     * setDefine(key: string, value: number): boolean
     * } } }} */ (tracer);
    const material = privateApi._pathTracer?.material;
    const sampler = () => material?.defines?.RANDOM_TYPE;
    if (!material || sampler() !== 2 || typeof material.setDefine !== 'function' ||
        material.seed !== 0) return { tracer, pcg: false };

    material.seed = seed;
    if (material.seed === seed && material.setDefine('RANDOM_TYPE', 0) &&
        sampler() === 0) return { tracer, pcg: true };
  } catch {
    // A setter may have changed the program or seed before throwing.
  }
  tracer.dispose();
  return { tracer: create(), pcg: false };
}
