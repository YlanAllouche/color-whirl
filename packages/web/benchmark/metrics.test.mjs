import assert from 'node:assert/strict';
import test from 'node:test';
import { variance } from './metrics.mjs';

test('variance compares matched pixels across noise seeds', () => {
  assert.equal(variance([[1, 30], [1, 30]]), 0);
  assert.equal(variance([[0, 10], [1, 12], [2, 14]]), 2.5);
  for (const invalid of [[[1]], [[], []], [[1], [1, 2]], [[1], [NaN]]]) {
    assert.throws(() => variance(invalid));
  }
});
