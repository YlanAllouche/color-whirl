<script lang="ts">
  import type { Moire2DConfig } from '@wallpaper-maker/core';
  import Dropdown from '$lib/ui/components/Dropdown.svelte';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { grids, gridControls, patterns } from './moire';

  let { config, isLocked, toggleLock }: {
    config: Moire2DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="moire2d" title="Moiré (2D)" icon="waves" defaultOpen={true} searchKeys="grid pattern pitch angle phase detail">
  {#each grids as id}
    {@const grid = config.moire[id]}
    {@const name = id.toUpperCase()}
    <div class="control-row">
      {@render lock('moire.' + id + '.pattern', 'Grid ' + name)}
      <Dropdown bind:value={grid.pattern} ariaLabel={'Pattern ' + name} options={patterns} />
    </div>
    {#each gridControls as { key, label, min, max, step }}
      <div class="control-row slider">
        {@render lock('moire.' + id + '.' + key, label + ' ' + name + ': ' + Number(grid[key].toFixed(2)))}
        <input type="range" aria-label={label + ' ' + name} bind:value={grid[key]} {min} {max} {step} />
      </div>
    {/each}
  {/each}
  <div class="control-row slider">
    {@render lock('moire.detail', 'Grid detail: ' + Number(config.moire.detail.toFixed(2)))}
    <input type="range" aria-label="Grid detail" bind:value={config.moire.detail} min="0" max="1" step="0.01" />
  </div>
</CollapsiblePanel>
