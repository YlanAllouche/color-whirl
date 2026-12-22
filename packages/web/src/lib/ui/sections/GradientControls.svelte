<script lang="ts">
  import { GRADIENT_PRESETS, type GradientEnvironment, type WallpaperConfig } from '@wallpaper-maker/core';

  let { config }: { config: WallpaperConfig } = $props();
  const gradient = $derived(config.environment.gradient ?? GRADIENT_PRESETS.Aurora);
  const stops = ['sky', 'horizon', 'ground'] as const;

  function edit(patch: Partial<GradientEnvironment>) {
    config.environment.gradient = { ...gradient, ...patch };
  }

  function matches(preset: GradientEnvironment) {
    return stops.every(stop => preset[stop] === gradient[stop]) && preset.tilt === gradient.tilt;
  }
</script>

<div class="gradient-environment">
  <div class="choices">
    {#each Object.entries(GRADIENT_PRESETS) as [name, preset]}
      <button type="button" aria-pressed={matches(preset)} onclick={() => edit(preset)}>
        <span style:background={'linear-gradient(' + preset.sky + ', ' + preset.horizon + ', ' + preset.ground + ')'}></span>
        {name}
      </button>
    {/each}
  </div>
  <div class="stops">
    {#each stops as stop}
      <label>
        {stop}
        <input type="color" aria-label={'Environment ' + stop} value={gradient[stop]}
          oninput={event => edit({ [stop]: event.currentTarget.value })} />
      </label>
    {/each}
  </div>
  <label class="tilt">
    Tilt <output>{gradient.tilt}°</output>
    <input type="range" min="-90" max="90" step="1" value={gradient.tilt} aria-label="Environment tilt"
      oninput={event => edit({ tilt: event.currentTarget.valueAsNumber })} />
  </label>
  <p>{config.texture === 'cel' ? 'Cel surfaces ignore reflections. Try Glossy or Pearl.' :
    'Rotate the glow around the scene or tilt it up and down. The backdrop stays fixed.'}</p>
</div>

<style>
  .gradient-environment { color: var(--text1); font-size: 13px; margin: 10px 0; }
  .choices, .stops { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  button { display: grid; gap: 5px; padding: 4px 4px 6px; color: var(--text1); font: inherit; font-size: 12px;
    background: #25262b; border: 1px solid var(--stroke1); border-radius: var(--radius-md); cursor: pointer; }
  button span { height: 28px; border-radius: 4px; }
  button:hover, button[aria-pressed=true] { color: var(--text0); border-color: var(--accent-stroke); }
  button[aria-pressed=true] { background: var(--accent-soft); }
  .stops { margin: 12px 0; }
  .stops label { display: grid; text-transform: capitalize; font-size: 12px; gap: 5px; }
  input[type=color] { width: 100%; min-width: 0; height: 28px; padding: 0; cursor: pointer; background: none;
    border: 1px solid var(--stroke1); border-radius: 6px; overflow: hidden; }
  input::-webkit-color-swatch-wrapper { padding: 0; }
  input::-webkit-color-swatch { border: 0; }
  .tilt { display: grid; grid-template-columns: 1fr auto; align-items: center; }
  output { font: 12px var(--font-mono); color: var(--text0); }
  input[type=range] { grid-column: 1 / -1; width: 100%; height: 24px; margin: 0; accent-color: var(--accent); cursor: pointer; }
  p { color: var(--text2); margin: 4px 0 0; font-size: 12px; line-height: 1.5; }
</style>
