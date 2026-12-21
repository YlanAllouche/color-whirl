import type { TextureParams } from '@wallpaper-maker/core';

// Each texture owns a flat block of scalar controls. Copy every block for
// snapshots, including settings retained while another finish is selected.
export function cloneTextureParams(params: TextureParams): TextureParams {
  return Object.fromEntries(Object.entries(params).map(([key, block]) => [key, { ...block }])) as TextureParams;
}
