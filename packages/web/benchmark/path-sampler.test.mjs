import assert from 'node:assert/strict';
import test from 'node:test';
import { createSampledTracer } from '../src/lib/path-sampler.js';

function create() {
  return {
    disposed: false,
    dispose() { this.disposed = true; },
    _pathTracer: { material: {
      defines: { RANDOM_TYPE: 2 }, seed: 0,
      setDefine(key, value) { this.defines[key] = value; return true; }
    } }
  };
}

test('default, unknown option and unverified versions never inspect internals', () => {
  for (const [version, option] of [['0.0.24'], ['0.0.24', 'other'], ['0.0.25', 'pcg']]) {
    const original = { get _pathTracer() { assert.fail(); } };
    const result = createSampledTracer(() => original, version, option);
    assert.equal(result.tracer, original);
    assert.equal(result.pcg, false);
  }
});

test('only a known fresh material receives PCG and the requested seed', () => {
  const { tracer, pcg } = createSampledTracer(create, '0.0.24', 'pcg', 5178);
  assert.equal(pcg, true);
  assert.equal(tracer._pathTracer.material.defines.RANDOM_TYPE, 0);
  assert.equal(tracer._pathTracer.material.seed, 5178);
  for (const material of [undefined, {}, { ...create()._pathTracer.material, seed: 1 },
    { ...create()._pathTracer.material, defines: { RANDOM_TYPE: 1 } }]) {
    const original = create();
    original._pathTracer.material = material;
    const result = createSampledTracer(() => original, '0.0.24', 'pcg');
    assert.equal(result.tracer, original);
    assert.equal(result.pcg, false);
  }
});

test('a failed or ignored change discards the partially configured tracer', () => {
  for (const setDefine of [() => true, () => { throw Error('setter failed'); }]) {
    const first = create();
    first._pathTracer.material.setDefine = setDefine;
    const result = createSampledTracer(() => first.disposed ? create() : first, '0.0.24', 'pcg', 8093);
    assert.equal(first.disposed, true);
    assert.equal(result.pcg, false);
    assert.equal(result.tracer._pathTracer.material.seed, 0);
    assert.equal(result.tracer._pathTracer.material.defines.RANDOM_TYPE, 2);
  }
});
