<script lang="ts">
  import type { FluidInk2DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { fluidInkControls } from './fluidInk';

  let { config, isLocked, toggleLock }: {
    config: FluidInk2DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

<CollapsiblePanel id="fluidink2d" title="Fluid Ink (2D)" icon="waves" defaultOpen={true} searchKeys="swirl mixing flow steps scale dye">
  {#each fluidInkControls as { key, label, min, max, step }}
    {@const path = 'fluidInk.' + key}
    <div class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
        onclick={() => toggleLock(path)} title="Lock or unlock for randomization">
        {label}: {Number(config.fluidInk[key].toFixed(2))}
      </button>
      <input type="range" aria-label={label} bind:value={config.fluidInk[key]} {min} {max} {step} />
    </div>
  {/each}
</CollapsiblePanel>
