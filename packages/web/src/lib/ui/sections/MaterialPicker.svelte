<script lang="ts">
  import { MATERIAL_PRESETS, materialPreset, type TextureType, type WallpaperConfig } from '@wallpaper-maker/core';

  let { config, isLocked, toggleLock }: {
    config: WallpaperConfig;
    isLocked?: (path: string) => boolean;
    toggleLock?: (path: string) => void;
  } = $props();
</script>

<div class="material">
  {#if toggleLock}
    <button type="button" class="setting-title" class:locked={isLocked?.('texture')}
      onclick={() => toggleLock?.('texture')} title="Click to lock/unlock for randomize">Material</button>
  {:else}
    <span>Material</span>
  {/if}
  <select aria-label="Material" value={config.texture}
    onchange={e => Object.assign(config, materialPreset(e.currentTarget.value as TextureType, config.textureParams))}>
    {#each MATERIAL_PRESETS as preset}
      <option value={preset.value}>{preset.label}</option>
    {/each}
  </select>
</div>
{#if config.texture === 'satin' && config.textureParams.satin}
  {@const satin = config.textureParams.satin}
  <label>
    Stretch
    <input type="range" aria-label="Satin stretch" min="0" max="1" step="0.01" bind:value={satin.strength} />
    <output>{satin.strength.toFixed(2)}</output>
  </label>
  <label>
    Direction
    <input type="range" aria-label="Satin direction" min="0" max="180" step="1" bind:value={satin.direction} />
    <output>{satin.direction}°</output>
  </label>
{:else if config.texture === 'pearlescent' && config.textureParams.pearlescent}
  {@const pearl = config.textureParams.pearlescent}
  <label title="Turn the tint from face to edge. Negative values reverse the color sequence.">
    Color shift
    <input type="range" aria-label="Pearl color shift" min="-300" max="300" step="1" bind:value={pearl.shift} />
    <output>{pearl.shift}°</output>
  </label>
  <label>
    Strength
    <input type="range" aria-label="Pearl strength" min="0" max="1" step="0.01" bind:value={pearl.strength} />
    <output>{pearl.strength.toFixed(2)}</output>
  </label>
  <label>
    Softness
    <input type="range" aria-label="Pearl softness" min="0" max="1" step="0.01" bind:value={pearl.softness} />
    <output>{pearl.softness.toFixed(2)}</output>
  </label>
{:else if config.texture === 'vellum' && config.textureParams.vellum}
  {@const vellum = config.textureParams.vellum}
  <label title="Scatter more light through the back and around the edges of the paper.">
    Diffusion
    <input type="range" aria-label="Vellum diffusion" min="0" max="1" step="0.01" bind:value={vellum.diffusion} />
    <output>{vellum.diffusion.toFixed(2)}</output>
  </label>
  <label title="Adjust the contrast of the fine paper fibers.">
    Fibers
    <input type="range" aria-label="Vellum fibers" min="0" max="1" step="0.01" bind:value={vellum.fibers} />
    <output>{vellum.fibers.toFixed(2)}</output>
  </label>
{:else if config.texture === 'titanium' && config.textureParams.titanium}
  {@const titanium = config.textureParams.titanium}
  <label title="Turn the brush marks and their reflection together.">
    Angle
    <input type="range" aria-label="Titanium angle" min="0" max="180" step="1" bind:value={titanium.angle} />
    <output>{titanium.angle}°</output>
  </label>
  <label title="Raise the grain for stronger marks and a wider directional highlight.">
    Grain
    <input type="range" aria-label="Titanium grain" min="0" max="1" step="0.01" bind:value={titanium.grain} />
    <output>{titanium.grain.toFixed(2)}</output>
  </label>
  <label title="Move from broad strokes to closely spaced hairlines.">
    Detail
    <input type="range" aria-label="Titanium detail" min="0" max="1" step="0.01" bind:value={titanium.detail} />
    <output>{titanium.detail.toFixed(2)}</output>
  </label>
{/if}

<style>
  .material { display:flex; align-items:center; justify-content:space-between; gap:9px; margin:12px 0 5px; }
  select { color-scheme:dark; font:500 13px var(--font-ui); background:#25262b; color:#f0f0f2; border:1px solid #404147; border-radius:6px; padding:0 6px; height:34px; cursor:pointer; }
  select:hover { border-color:#8d8f95; }
  label { display:grid; grid-template-columns: minmax(60px, 30%) 1fr 43px; align-items:center; gap:7px; min-height:38px; font-size:12px; }
  input { accent-color:var(--accent); width:100%; min-width:0; margin:0; padding:0; height:24px; cursor:pointer; }
  output { text-align:right; font:12px var(--font-mono); color:var(--text0); }
</style>
