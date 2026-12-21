// Top-left coordinates on the 384 × 240 fixture, away from silhouettes.
export const regions = {
  diffuse: { stripe: [52, 10, 16, 24], sphere: [102, 79, 24, 24] },
  glass: { overlap: [181, 108, 24, 24] },
  mirror: { card: [183, 124, 16, 16], beside: [160, 124, 16, 16] }
};

// Average the unbiased variance at corresponding pixels, so a gradient or
// stripe edge within the patch does not count as sampling noise.
export function variance(planes) {
  const count = planes[0]?.length;
  if (planes.length < 2 || !count || planes.some(p => p.length !== count || !p.every(Number.isFinite))) {
    throw new Error('Expected matching finite samples from multiple seeds');
  }
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const mean = planes.reduce((a, p) => a + p[i], 0) / planes.length;
    for (const p of planes) sum += (p[i] - mean) ** 2;
  }
  return sum / (count * (planes.length - 1));
}
