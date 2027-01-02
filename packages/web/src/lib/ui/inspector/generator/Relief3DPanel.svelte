<script lang="ts">
  import type { Relief3DConfig } from '@wallpaper-maker/core';
  import Dropdown from '$lib/ui/components/Dropdown.svelte';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { reliefShapes, reliefControls } from './reliefControls';

  let { config, isLocked, toggleLock }: {
    config: Relief3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="relief3d" title="Relief" icon="layers-3" defaultOpen={true}
  searchKeys="terrain height bevel terraces repeats disc panel island warp roughness rotation elevation">
  <div class="control-row">
    {@render lock('relief.shape', 'Base shape')}
    <Dropdown bind:value={config.relief.shape} ariaLabel="Base shape" options={reliefShapes} />
  </div>
  {#each reliefControls as { key, label, min, max, step }}
    <div class="control-row slider">
      {@render lock('relief.' + key, label + ' ' + Number(config.relief[key].toFixed(2)))}
      <input type="range" aria-label={label} bind:value={config.relief[key]} {min} {max} {step} />
    </div>
  {/each}
</CollapsiblePanel>
