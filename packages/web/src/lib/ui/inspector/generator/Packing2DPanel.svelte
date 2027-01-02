<script lang="ts">
  import type { Packing2DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { packingControls } from './packingControls';

  let { config, isLocked, toggleLock }: {
    config: Packing2DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
  const packing = $derived(config.packing);
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="packing2d" title="Packing (2D)" icon="circle" defaultOpen={true}
  searchKeys="disks circles size density radius gap motif solid split orbit rings offset angle variation">
  <div class="control-row">
    {@render lock('packing.motif', 'Motif')}
    <select aria-label="Motif" bind:value={packing.motif}>
      <option value="solid">Solid</option><option value="split">Split</option><option value="orbit">Orbit</option>
    </select>
  </div>
  {#each packingControls(packing) as { key, label, min, max, step }}
    <div class="control-row slider">
      {@render lock('packing.' + key, label + ': ' + Number(packing[key].toFixed(2)))}
      <input type="range" aria-label={label} bind:value={packing[key]} {min} {max} {step} />
    </div>
  {/each}
</CollapsiblePanel>
