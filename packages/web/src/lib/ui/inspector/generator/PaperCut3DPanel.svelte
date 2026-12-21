<script lang="ts">
  import type { PaperCut3DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { paperControls } from './paperControls';

  let { config, isLocked, toggleLock }: {
    config: PaperCut3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

<CollapsiblePanel id="papercut3d" title="Paper Cut" icon="layers-3" defaultOpen={true}
  searchKeys="layers spacing opening outer cut lobes irregularity contour evolution edge curl stretch rotation">
  {#each paperControls as control}
    {@const path = 'paper.' + control.key}
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)}
        onclick={() => toggleLock(path)} title="Click to lock/unlock for randomize">
        {control.label}: {Number(config.paper[control.key].toFixed(2))}
      </button>
      <input type="range" aria-label={control.label} min={control.min} max={control.max}
        step={control.step} bind:value={config.paper[control.key]} />
    </label>
  {/each}
</CollapsiblePanel>
