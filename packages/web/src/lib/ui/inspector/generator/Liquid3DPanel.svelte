<script lang="ts">
  import type { Liquid3DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { liquidControls } from './liquidControls';

  let { config, isLocked, toggleLock }: {
    config: Liquid3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

<CollapsiblePanel id="liquid3d" title="Liquid" icon="droplets" defaultOpen={true}
  searchKeys="droplets size attraction blend radius viscosity turbulence rotation">
  {#each liquidControls as control}
    {@const path = 'liquid.' + control.key}
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)}
        onclick={() => toggleLock(path)} title="Click to lock/unlock for randomize">
        {control.label}: {Number(config.liquid[control.key].toFixed(2))}
      </button>
      <input type="range" aria-label={control.label} min={control.min} max={control.max}
        step={control.step} bind:value={config.liquid[control.key]} />
    </label>
  {/each}
</CollapsiblePanel>
