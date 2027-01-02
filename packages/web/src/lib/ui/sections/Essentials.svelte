<script lang="ts">
  import { grids, patterns } from '../inspector/generator/moire';
  import { weavePatterns } from '../inspector/generator/weaveControls';
  import { reliefShapes } from '../inspector/generator/reliefControls';
  import { sculptureChoices } from '../inspector/generator/sculptureControls';
  import MaterialPicker from '$lib/ui/sections/MaterialPicker.svelte';
  import { supportsSvgExport } from '$lib/app/config/config';
  import StudioFloorControls from './StudioFloorControls.svelte';
  import LightingControls from './LightingControls.svelte';
  import BackgroundControls from './BackgroundControls.svelte';
  import PaletteAdjustments from './PaletteAdjustments.svelte';
  import { supportsHybrid, DEFAULT_SHEETS3D_CONFIG, RESOLUTION_PRESETS, SHEET_SWEEP_CAMERAS, type ResolutionPreset, type WallpaperType } from '@wallpaper-maker/core';
  import type { PageState } from '$lib/app/pageState.svelte';
  import { looks, typeNames, dimension, wallpaperTypes, type OpenGallery } from '$lib/gallery/catalog';
  import { controls } from './essentials';

  let { editor, openGallery }: { editor: PageState; openGallery: OpenGallery } = $props();
  const config = $derived(editor.state.config);
  const actions = $derived(editor.actions);
  const matching = $derived(looks.filter(l => l.recipe.type === config.type));
  const resolution = $derived(Object.entries(RESOLUTION_PRESETS).find(([,r]) => r.width === config.width && r.height === config.height)?.[0] || '');
  function formChanged(e: Event) {
    if (config.type !== 'sheets3d') return;
    const form = (e.currentTarget as HTMLSelectElement).value as typeof config.sheets.form;
    config.sheets.form = form;
    config.camera = { ...DEFAULT_SHEETS3D_CONFIG.camera, ...(form === 'radial' ? {} : SHEET_SWEEP_CAMERAS[form]) };
  }
</script>

<aside aria-label="Essentials">
  <section>
    <div class="line">
      <select aria-label="Generator" class="generator" value={config.type} onchange={e => actions.switchType(e.currentTarget.value as WallpaperType)}>
        {#each wallpaperTypes as type}<option value={type}>{typeNames[type]} · {dimension(type)}</option>{/each}
      </select>
      <button type="button" onclick={actions.generateRandomGeneratedColors}>Randomize</button>
    </div>
    <div class="examples">
      {#each matching.slice(0,3) as look (look.name)}
        <button type="button" title={look.name} onclick={() => actions.applyLook(look.recipe,'look')}>
          <img src={look.thumbnail} alt={look.name} width="320" height="180" />
        </button>
      {/each}
    </div>
    <button class="link" type="button" onclick={() => openGallery(config.type)}>Browse {matching.length} {typeNames[config.type]} looks</button>
  </section>
  {#if config.type === 'sheets3d' || supportsHybrid(config)}
    <section>
      <label class="line">Lighting
        <select aria-label="Render mode" bind:value={editor.state.renderMode}>
          <option value="raster">Raster</option>
          {#if supportsHybrid(config)}
            <option value="hybrid">Hybrid</option>
            {#if config.type !== 'liquid3d' && config.type !== 'sculpture3d' && config.type !== 'relief3d' && config.type !== 'filaments3d' && config.type !== 'papercut3d'}<option value="path">Path traced · preview</option>{/if}
          {:else}
            <option value="path">Path traced</option>
          {/if}
        </select>
      </label>
      {#if editor.state.renderMode === 'hybrid' || (config.type === 'sheets3d' && editor.state.renderMode === 'path')}
        <LightingControls {config} />
      {/if}
      <StudioFloorControls {config} isLocked={actions.isLocked} toggleLock={actions.toggleLock} />
    </section>
  {/if}
  <section>
    <div class="line"><h3>Palette</h3><button type="button" class="link" onclick={actions.generateRandomColorsOnly}>Shuffle colors</button></div>
    <div class="palette">
      <input type="color" aria-label="Background" title={config.backgroundGradient ? 'Solid fallback color' : 'Background'} bind:value={config.backgroundColor} />
      <div class="colors">
        {#each config.colors as color,i}
          <input type="color" aria-label={'Color ' + (i+1)} title={color} value={color} oninput={e => actions.updateColor(i,e.currentTarget.value)} />
        {/each}
      </div>
      <button class="add" type="button" onclick={actions.addColor} aria-label="Add color">+</button>
    </div>
    <BackgroundControls {config} isLocked={actions.isLocked} toggleLock={actions.toggleLock} />
    <PaletteAdjustments {config} />
  </section>
  <section>
    <div class="line"><h3>Shape</h3>
      {#if config.type === 'sheets3d'}
        <select aria-label="Form" value={config.sheets.form} onchange={formChanged}>
          <option value="radial">Radial</option><option value="wave">Wave</option><option value="cascade">Cascade</option>
        </select>
      {:else if config.type === 'packing2d'}
        <select aria-label="Motif" bind:value={config.packing.motif}>
          <option value="solid">Solid</option><option value="split">Split</option><option value="orbit">Orbit</option>
        </select>
      {:else if config.type === 'weave2d'}
        <select aria-label="Crossing pattern" bind:value={config.weave.pattern}>
          {#each weavePatterns as pattern}<option value={pattern}>{pattern[0].toUpperCase() + pattern.slice(1)}</option>{/each}
        </select>
      {:else if config.type === 'bands2d'}
        <select aria-label="Band shape" bind:value={config.bands.mode}>
          <option value="straight">Straight</option><option value="waves">Waves</option><option value="chevron">Chevron</option>
        </select>
      {:else if config.type === 'spheres3d'}
        <select aria-label="Object shape" bind:value={config.spheres.shape.kind}>
          <option value="uvSphere">Sphere</option><option value="geodesicPoly">Faceted</option><option value="spherifiedBox">Rounded box</option>
        </select>
      {:else if config.type === 'polygon2d'}
        <select aria-label="Shape" bind:value={config.polygons.shape}><option value="star">Star</option><option value="polygon">Polygon</option></select>
      {:else if config.type === 'circles2d'}
        <label class="check"><input type="checkbox" bind:checked={config.circles.croissant.enabled} /> Crescents</label>
      {/if}
    </div>
    {#if config.type === 'relief3d'}
      <label class="line">Base shape
        <select aria-label="Base shape" bind:value={config.relief.shape}>
          {#each reliefShapes as option}<option value={option.value}>{option.label}</option>{/each}
        </select>
      </label>
    {:else if config.type === 'sculpture3d'}
      {#each sculptureChoices as { key, label, options }}
        <label class="line">{label}
          <select aria-label={label} bind:value={config.sculpture[key]}>
            {#each options as option}<option value={option.value}>{option.label}</option>{/each}
          </select>
        </label>
      {/each}
    {/if}
    {#if config.type === 'sheets3d' && config.sheets.form !== 'radial'}
      <label class="check order" title="Keep back sheets from cutting through the front folds. Turn off to let sheets interweave.">
        <input type="checkbox" bind:checked={config.sheets.keepLayerOrder} /> Keep layer order
      </label>
    {/if}
    {#if config.type === 'moire2d'}
      <div class="line">
        {#each grids as id}
          <label>Grid {id.toUpperCase()}
            <select aria-label={'Pattern ' + id.toUpperCase()} bind:value={config.moire[id].pattern}>
              {#each patterns as option}<option value={option.value}>{option.label}</option>{/each}
            </select>
          </label>
        {/each}
      </div>
    {/if}
    {#each controls(config) as control (control.label)}
      <label class="slider">
        <span>{control.label}</span>
        <input type="range" aria-label={control.label} min={Math.min(control.min,control.value)} max={Math.max(control.max,control.value)} step={control.step}
          value={control.value} oninput={e => control.value = e.currentTarget.valueAsNumber} />
        <output>{Number(control.value.toFixed(2))}</output>
      </label>
    {/each}
    {#if editor.derived.is3DType}
      <MaterialPicker {config} />
    {/if}
  </section>
  <section>
    <div class="line">
      <select aria-label="Resolution" value={resolution} onchange={e => actions.applyResolutionPreset(e.currentTarget.value as ResolutionPreset)}>
        {#if !resolution}<option value="">{config.width} × {config.height}</option>{/if}
        {#each Object.entries(RESOLUTION_PRESETS) as [key, size]}<option value={key}>{size.width} × {size.height}</option>{/each}
      </select>
      <select aria-label="Export format" bind:value={editor.state.exportFormat}>
        <option value="png">PNG</option><option value="jpg">JPEG</option><option value="webp">WebP</option>
        {#if supportsSvgExport(config.type)}<option value="svg">SVG</option>{/if}
      </select>
      <button class="link mobile-save" type="button" onclick={actions.saveRecipe}>Save JSON</button>
    </div>
    {#if editor.state.renderError}<p role="alert">{editor.state.renderError}</p>{/if}
  </section>
</aside>

<style>
  aside { color-scheme:dark; overflow:auto; min-height:0; height:100%; background:#17181b; border-left:1px solid var(--stroke0); padding:0 19px; font-size:13px; color:#d5d6dc; scrollbar-width:thin; }
  section { padding:17px 0; border-bottom:1px solid var(--stroke0); }
  section:last-child { border:none; }
  .line,.palette,.colors,.examples,.check { display:flex; align-items:center; gap:9px; }
  .line { justify-content:space-between; }
  h3 { margin:0; font:600 14px var(--font-ui); color:var(--text0); }
  select,button { font:500 13px var(--font-ui); background:#25262b; border:1px solid #404147; border-radius:6px; padding:0 10px; color:#f0f0f2; height:34px; cursor:pointer; min-width:0; }
  select { padding-right:5px; }
  .generator { flex:1; font-weight:600; }
  button:hover, select:hover { border-color: #8d8f95; }
  .link { font-size:12px; padding:0; border:none; background:none; height:24px; color:#d4d5de; }
  .link:hover { text-decoration:underline; color:white; }
  .examples { margin:14px 0 5px; }
  .examples button { flex:1; height:auto; padding:0; border:none; overflow:hidden; }
  .examples button:hover, :focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  img { width:100%; height:auto; display:block; }
  .palette { margin-top:9px; }
  .colors { flex:1; overflow:auto; gap:2px; border-radius:5px; }
  input[type=color] { cursor:pointer; background:transparent; border:0; padding:0; height:35px; min-width:24px; flex:1; }
  input[type=color]::-webkit-color-swatch-wrapper { padding:0; }
  input[type=color]::-webkit-color-swatch { border:1px solid #ffffff30; }
  .palette > input { flex:0 0 35px; border-radius:50%; overflow:hidden; }
  .add { width:31px; padding:0; font-size:18px; }
  .slider { display:grid; grid-template-columns:92px 1fr 43px; align-items:center; gap:7px; min-height:36px; font-size:12px; }
  .line + .slider { margin-top:7px; }
  .order { margin:12px 0 6px; cursor:pointer; }
  .order input { margin:0; }
  input[type=range] { width:100%; min-width:0; height:24px; padding:0; margin:0; cursor:pointer; }
  input { accent-color:var(--accent); }
  output { text-align:right; font:12px var(--font-mono); font-variant-numeric:tabular-nums; color:var(--text0); }
  p { overflow-wrap:anywhere; color:#ffb69f; }
  @media(max-width:750px){ aside { border-left:none; border-top:1px solid var(--stroke1); } section { padding:12px 0; } .slider { min-height:40px; } }
  @media(min-width:881px){ .mobile-save {display:none;} section:last-child select:first-child {flex:1;} }
</style>
