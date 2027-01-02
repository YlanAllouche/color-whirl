<script lang="ts">
  import type { Weave2DConfig } from '@wallpaper-maker/core';
  import CollapsiblePanel from '../CollapsiblePanel.svelte';
  import { weaveControls, weavePatterns } from './weaveControls';

  let { config, isLocked, toggleLock }: {
    config: Weave2DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();
  const weave = $derived(config.weave);
</script>

{#snippet lock(path: string, label: string)}
  <button type="button" class="setting-title" class:locked={isLocked(path)} aria-pressed={isLocked(path)}
    onclick={() => toggleLock(path)} title="Lock or unlock for randomization">{label}</button>
{/snippet}

<CollapsiblePanel id="weave2d" title="Weave (2D)" icon="grid" defaultOpen={true}
  searchKeys="ribbons crossing pattern plain basket twill chevron angle spacing width depth stripe scatter">
  <div class="control-row">
    {@render lock('weave.pattern', 'Crossing pattern')}
    <select aria-label="Crossing pattern" bind:value={weave.pattern}>
      {#each weavePatterns as pattern}<option value={pattern}>{pattern[0].toUpperCase() + pattern.slice(1)}</option>{/each}
    </select>
  </div>
  {#each weaveControls as { key, label, min, max, step }}
    <div class="control-row slider">
      {@render lock('weave.' + key, label + ': ' + Number(weave[key].toFixed(2)))}
      <input type="range" aria-label={label} bind:value={weave[key]} {min} {max} {step} />
    </div>
  {/each}
</CollapsiblePanel>
