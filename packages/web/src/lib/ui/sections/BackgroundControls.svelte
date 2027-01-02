<script lang="ts">
  import { MAX_BACKGROUND_STOPS, type BackgroundGradient, type BackgroundStop, type WallpaperConfig } from '@wallpaper-maker/core';

  let { config, isLocked, toggleLock }: {
    config: WallpaperConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();

  const gradient = $derived(config.backgroundGradient);
  const locked = $derived(isLocked('backgroundColor'));
  const modes = ['solid', 'linear', 'radial'] as const;
  const radial = [
    { key: 'centerX', label: 'Center X' }, { key: 'centerY', label: 'Center Y' }, { key: 'size', label: 'Size' }
  ] as const;

  function select(type: typeof modes[number]) {
    if (type === 'solid') {
      delete config.backgroundGradient;
      return;
    }
    config.backgroundGradient = gradient ? { ...gradient, type } : {
      type, angle: 35, centerX: 0.3, centerY: 0.35, size: 0.88,
      stops: [
        { position: 0, color: '#ffce86' }, { position: 0.46, color: '#dc6477' },
        { position: 1, color: config.backgroundColor }
      ]
    };
  }

  function edit(patch: Partial<BackgroundGradient>) {
    if (gradient) config.backgroundGradient = { ...gradient, ...patch };
  }

  function change(index: number, patch: Partial<BackgroundStop>) {
    if (gradient) edit({ stops: gradient.stops.map((s, i) => i === index ? { ...s, ...patch } : s) });
  }

  // Split the widest interval without shifting the existing color ramp.
  function add() {
    if (!gradient) return;
    const stops = [...gradient.stops];
    let slot = 0, gap = -1;
    for (let i = 0; i <= stops.length; i++) {
      const width = (stops[i]?.position ?? 1) - (stops[i - 1]?.position ?? 0);
      if (width > gap) { slot = i; gap = width; }
    }
    const a = stops[slot - 1], b = stops[slot];
    const color = !a ? b.color : !b ? a.color : '#' + [1, 3, 5].map(i => {
      const channel = (s: BackgroundStop) => parseInt(s.color.slice(i, i + 2), 16);
      return Math.round((channel(a) + channel(b)) / 2).toString(16).padStart(2, '0');
    }).join('');
    stops.splice(slot, 0, { position: (a?.position ?? 0) + gap / 2, color });
    edit({ stops });
  }
</script>

<div class="backdrop">
  <div class="heading">
    <button type="button" class="lock" aria-pressed={locked} title="Keep background during randomization"
      onclick={() => toggleLock('backgroundColor')}>Background{locked ? ' · Locked' : ''}</button>
    <select aria-label="Background type" value={gradient?.type ?? 'solid'}
      onchange={e => select(e.currentTarget.value as typeof modes[number])}>
      {#each modes as mode}<option value={mode}>{mode[0].toUpperCase() + mode.slice(1)}</option>{/each}
    </select>
  </div>
  {#if gradient}
    {@const stops = gradient.stops}
    <div class="ramp" style:background={'linear-gradient(to right,' + stops.map(s => s.color + ' ' + s.position * 100 + '%').join(',') + ')'}></div>
    {#each stops as stop, i}
      <div class="stop">
        <input type="color" aria-label={'Stop ' + (i + 1) + ' color'} value={stop.color}
          oninput={e => change(i, { color: e.currentTarget.value })} />
        <input type="range" aria-label={'Stop ' + (i + 1) + ' position'} min="0" max="100" step="0.5"
          value={stop.position * 100} oninput={e => change(i, {
            position: Math.min(stops[i + 1]?.position ?? 1, Math.max(stops[i - 1]?.position ?? 0, e.currentTarget.valueAsNumber / 100))
          })} />
        <output>{+(stop.position * 100).toFixed(1)}%</output>
        <button type="button" aria-label={'Remove stop ' + (i + 1)} disabled={stops.length <= 2}
          onclick={() => edit({ stops: stops.filter((_, j) => i !== j) })}>−</button>
      </div>
    {/each}
    <button type="button" class="add-stop" disabled={stops.length >= MAX_BACKGROUND_STOPS} onclick={add}>+ Add stop</button>
    {#if gradient.type === 'linear'}
      <label>Angle
        <input type="range" aria-label="Background angle" min="0" max="360" value={gradient.angle}
          oninput={e => edit({ angle: e.currentTarget.valueAsNumber })} />
        <output>{gradient.angle}°</output>
      </label>
    {:else}
      {#each radial as field}
        <label>{field.label}
          <input type="range" aria-label={'Background ' + field.label} min={field.key === 'size' ? 5 : 0}
            max={field.key === 'size' ? 200 : 100} value={gradient[field.key] * 100}
            oninput={e => edit({ [field.key]: e.currentTarget.valueAsNumber / 100 })} />
          <output>{Math.round(gradient[field.key] * 100)}%</output>
        </label>
      {/each}
    {/if}
  {/if}
</div>

<style>
  .backdrop { margin: 10px 0; color: var(--text1); font-size: 12px; }
  .heading, .stop, label { display: grid; align-items: center; gap: 6px; margin: 5px 0; }
  .heading { grid-template-columns: 1fr auto; }
  .stop { grid-template-columns: 30px minmax(0, 1fr) 42px 26px; }
  label { grid-template-columns: 56px minmax(0, 1fr) 38px; }
  .ramp { height: 24px; border-radius: 6px; margin: 9px 0; }
  button, select { color: var(--text0); background: var(--bg2, #222); font: inherit; cursor: pointer;
    border: 1px solid var(--stroke1); border-radius: 6px; padding: 4px; min-height: 27px; }
  button.lock { text-align: left; padding: 0; background: none; border: 0; }
  button[aria-pressed=true], button:hover { color: var(--accent); }
  button:disabled { opacity: 0.4; cursor: default; }
  .add-stop { width: 100%; margin: 2px 0 6px; }
  input { width: 100%; min-width: 0; margin: 0; height: 26px; cursor: pointer; accent-color: var(--accent); }
  input[type=color] { padding: 0; border-radius: 5px; border: 1px solid var(--stroke1); overflow: hidden; }
  input::-webkit-color-swatch-wrapper { padding: 0; }
  input::-webkit-color-swatch { border: 0; }
  output { font: 11px var(--font-mono); text-align: right; }
</style>
