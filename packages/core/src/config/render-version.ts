/** Unversioned recipes always use v1, even when new recipes use a later renderer. */
export const CURRENT_RENDER_VERSION = 1;

export class UnsupportedRenderVersionError extends Error {
  constructor(value: unknown) {
    const version = typeof value === 'number' ? ' ' + value : '';
    super(`Unsupported renderVersion${version}. This build accepts only the number 1 or an omitted field.`);
  }
}

export function resolveRenderVersion(value: unknown): 1 {
  if (value === undefined || value === 1) return 1;
  throw new UnsupportedRenderVersionError(value);
}
