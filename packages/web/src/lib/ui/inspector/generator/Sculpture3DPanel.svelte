<script lang="ts">
  import type { Sculpture3DConfig } from '@wallpaper-maker/core';
  import Dropdown from '$lib/ui/components/Dropdown.svelte';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { sculptureChoices, sculptureControls } from './sculptureControls';

  let { config, isLocked, toggleLock }: {
    config: Sculpture3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="sculpture3d" title="Sculpture" icon="orbit" defaultOpen={true}
  searchKeys="loop knot trefoil cinquefoil path profile width thickness twist bend taper repeats color bands rotation">
  {#each sculptureChoices as { key, label, options }}
    <div class="control-row">
      {@render lock('sculpture.' + key, label)}
      <Dropdown bind:value={config.sculpture[key]} ariaLabel={label} {options} />
    </div>
  {/each}
  {#each sculptureControls as { key, label, min, max, step }}
    <div class="control-row slider">
      {@render lock('sculpture.' + key, label + ' ' + Number(config.sculpture[key].toFixed(2)))}
      <input type="range" aria-label={label} bind:value={config.sculpture[key]} {min} {max} {step} />
    </div>
  {/each}
</CollapsiblePanel>
