<script lang="ts">
  import { untrack } from 'svelte';
  import { Color, SRGBColorSpace } from 'three';
  import type { WallpaperConfig } from '@wallpaper-maker/core';

  let { config }: { config: WallpaperConfig } = $props();
  const controls = [
    { key: 'hue', name: 'Hue', limit: 180, suffix: '°' },
    { key: 'saturation', name: 'Saturation', limit: 100, suffix: '%' },
    { key: 'lightness', name: 'Lightness', limit: 100, suffix: '%' }
  ] as const;
  const neutral = { hue: 0, saturation: 0, lightness: 0 };
  let values = $state({ ...neutral });
  let background = $state(true);
  let original: string[] = [];
  let previous = '';

  // Work from the original swatches on every frame to avoid rounding drift.
  // External actions (picker, gallery, history) establish a fresh starting point.
  $effect(() => {
    const swatches = [...config.colors, config.backgroundColor, ...(config.backgroundGradient?.stops.map(s => s.color) ?? [])];
    const signature = swatches.join(',');
    untrack(() => {
      if (signature !== previous) {
        original = swatches;
        previous = signature;
        values = { ...neutral };
      }
    });
  });

  function transform(hex: string) {
    if (!values.hue && !values.saturation && !values.lightness) return hex;
    const color = new Color(hex);
    const {h,s,l} = color.getHSL({h:0,s:0,l:0}, SRGBColorSpace);
    const offset = values.lightness / 100;
    const light = offset > 0 ? l + (1-l)*offset : l*(1+offset);
    return '#' + color.setHSL(h + values.hue / 360, s * (1 + values.saturation / 100), light, SRGBColorSpace).getHexString();
  }

  function apply() {
    const count = config.colors.length;
    const colors = original.slice(0, count).map(transform);
    const base = original[count];
    const bg = background ? transform(base) : base;
    const stopColors = original.slice(count + 1).map(c => background ? transform(c) : c);
    previous = [...colors, bg, ...stopColors].join(',');
    const gradient = config.backgroundGradient;
    if (gradient) config.backgroundGradient = {
      ...gradient, stops: gradient.stops.map((s, i) => ({ ...s, color: stopColors[i] }))
    };
    config.colors = colors;
    config.backgroundColor = bg;
  }
</script>

<details>
  <summary>Adjust palette</summary>
  {#each controls as {key,name,limit,suffix}}
    <label>
      {name}
      <input type="range" aria-label={name} min={-limit} max={limit} value={values[key]} oninput={e => { values[key] = e.currentTarget.valueAsNumber; apply(); }} />
      <output>{values[key]}{suffix}</output>
    </label>
  {/each}
  <div>
    <label><input type="checkbox" checked={background} onchange={e => { background = e.currentTarget.checked; apply(); }} /> Include background</label>
    <button type="button" onclick={() => { values = { ...neutral }; apply(); }}>Reset</button>
  </div>
</details>

<style>
  details { color:#d5d6dc; font-size:12px; margin-top:10px; }
  summary, button, input { cursor:pointer; }
  summary { padding:4px 0; }
  label,div { display:flex; align-items:center; gap:7px; min-height:32px; }
  div { justify-content:space-between; flex-wrap:wrap; }
  input { accent-color:var(--accent); }
  input[type=range] { flex:1; min-width:25px; width:100%; }
  output { min-width:42px; font:11px var(--font-mono); text-align:right; }
  button { border:none; padding:5px; background:transparent; color:inherit; font-size:12px; }
  button:hover,summary:hover { color:white; text-decoration:underline; }
</style>
