<script lang="ts">
  import type { Topography2DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { topographyControls } from './topographyControls';

  let { config, isLocked, toggleLock }: {
    config: Topography2DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
  const terrain = $derived(config.topography);
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="topography2d" title="Topography (2D)" icon="waves" defaultOpen={true}
  searchKeys="terrain elevation island contours ruggedness scale warp levels spacing line width opacity major band color palette">
  {#each topographyControls as { key, label, min, max, step }}
    <div class="control-row slider">
      {@render lock('topography.' + key, label + ': ' + Number(terrain[key].toFixed(2)))}
      <input type="range" aria-label={label} bind:value={terrain[key]} {min} {max} {step} />
    </div>
  {/each}
  <div class="control-row">
    {@render lock('topography.paletteLines', 'Palette lines')}
    <input type="checkbox" aria-label="Palette lines" bind:checked={terrain.paletteLines} />
  </div>
  {#if !terrain.paletteLines}
    <div class="control-row">
      {@render lock('topography.lineColor', 'Line color')}
      <input type="color" aria-label="Line color" bind:value={terrain.lineColor} />
    </div>
  {/if}
</CollapsiblePanel>
