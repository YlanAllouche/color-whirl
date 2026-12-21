<script lang="ts">
  import {
    applyStudioPreset, studioSettings, STUDIO_CHANNELS, STUDIO_PRESETS, type WallpaperConfig
  } from '@wallpaper-maker/core';

  let { config, isLocked, toggleLock }: {
    config: WallpaperConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();

  const labels = { keyColor: 'Key', fillColor: 'Fill', rimColor: 'Rim' };
  const studio = $derived(studioSettings(config.lighting));

  function changeColor(channel: typeof STUDIO_CHANNELS[number], value: string) {
    config.lighting[channel] = value;
    if (channel === 'rimColor' && !config.lighting.rimStrength) config.lighting.rimStrength = 1;
  }
</script>

<div class="studio">
  <div class="caption">Studio presets</div>
  <div class="presets">
    {#each STUDIO_PRESETS as preset}
      <button type="button" class="preset"
        aria-pressed={preset.rimStrength === studio.rimStrength && STUDIO_CHANNELS.every(k => studio[k] === preset[k])}
        onclick={() => config.lighting = applyStudioPreset(config.lighting, preset)}>
        <span class="dots" aria-hidden="true">
          {#each STUDIO_CHANNELS as channel}
            <span style:background={preset[channel]}></span>
          {/each}
        </span>
        {preset.name}
      </button>
    {/each}
  </div>
  <div class="colors">
    {#each STUDIO_CHANNELS as channel}
      <div>
        <button type="button" class="setting-title" class:locked={isLocked('lighting.' + channel)}
          title="Click to lock/unlock for randomize" onclick={() => toggleLock('lighting.' + channel)}>
          {labels[channel]}
        </button>
        <input type="color" aria-label={labels[channel] + ' light color'} value={studio[channel]}
          oninput={e => changeColor(channel, e.currentTarget.value)} />
      </div>
    {/each}
  </div>
  <div class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('lighting.rimStrength')}
      onclick={() => toggleLock('lighting.rimStrength')} title="Click to lock/unlock for randomize">
      Rim: {studio.rimStrength ? studio.rimStrength.toFixed(2) + '×' : 'Off'}
    </button>
    <input aria-label="Rim strength" type="range" value={studio.rimStrength} min="0" max="2" step="0.05"
      oninput={e => config.lighting.rimStrength = e.currentTarget.valueAsNumber} />
  </div>
</div>

<style>
  .studio { container-type: inline-size; margin-bottom: 14px; display: grid; gap: 9px; color: var(--text1); font-size: 13px; }
  .caption { color: var(--text2); }
  .presets, .colors { display: grid; gap: 7px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .preset {
    display: flex; align-items: center; gap: 8px; padding: 8px;
    color: var(--text1); background: rgba(255,255,255,.03); font: inherit;
    border: 1px solid var(--stroke1); border-radius: var(--radius-md); cursor: pointer;
  }
  @container (max-width: 235px) {
    .preset { flex-direction: column; gap: 5px; font-size: 12px; padding: 7px 2px; }
  }
  .preset:hover, .preset[aria-pressed=true] { border-color: var(--accent-stroke); color: var(--text0); }
  .preset[aria-pressed=true] { background: var(--accent-soft); }
  .dots { display: flex; padding-left: 3px; }
  .dots span { width: 11px; height: 11px; margin-left: -3px; border-radius: 50%; box-shadow: 0 0 0 1px #232328; }
  .colors { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .colors button { height: 26px; }
  .studio input[type=range] { margin-inline: 0; }
  input[type=color] {
    display: block; width: 100%; height: 32px; padding: 2px; background: transparent;
    border: 1px solid var(--stroke1); border-radius: var(--radius-md); cursor: pointer;
  }
  input::-webkit-color-swatch-wrapper { padding: 0; }
  input::-webkit-color-swatch { border: none; border-radius: 4px; }
</style>
