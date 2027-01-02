<script lang="ts">
  import type { Filaments3DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { filamentsControls } from './filamentsControls';

  let { config, isLocked, toggleLock }: {
    config: Filaments3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

<CollapsiblePanel id="filaments3d" title="Filaments" icon="waves" defaultOpen={true}
  searchKeys="density bundles curl taper stiffness bend spread thickness rotation">
  {#each filamentsControls as control}
    {@const path = 'filaments.' + control.key}
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)}
        aria-pressed={isLocked(path)} onclick={() => toggleLock(path)} title="Lock or unlock for randomization">
        {control.label}: {Number(config.filaments[control.key].toFixed(3))}
      </button>
      <input type="range" aria-label={control.label} min={control.min} max={control.max}
        step={control.step} bind:value={config.filaments[control.key]} />
    </label>
  {/each}
</CollapsiblePanel>
