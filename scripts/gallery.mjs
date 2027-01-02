// Run after build:cli. Originals stay outside git, while recipes and visual
// baselines live together. Never replace a baseline during verification.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, readdir, mkdir, mkdtemp, rm, copyFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from '../packages/core/dist/index.js';
import { isDeepStrictEqual } from 'node:util';

const exec = promisify(execFile);
// ImageMagick 6 exposes separate commands on Ubuntu. Only fall back when
// the v7 executable is missing, never when a comparison itself fails.
const hasMagick = await exec('magick', ['-version']).then(() => true, error => {
  if (error.code !== 'ENOENT') throw error;
  return false;
});
function imageCommand(command, args) {
  if (!hasMagick) return exec(command, args);
  return exec('magick', command === 'compare' ? ['compare', ...args] : args);
}

const base = 'packages/web/src/lib/gallery';
const args = process.argv.slice(2);
const update = args.includes('--update');
const artwork = args.includes('--artwork');
if (artwork && update) throw Error('Generate artwork separately from regression baselines.');
if (artwork) await mkdir(base + '/artwork', { recursive: true });
const selected = args.filter(a => !a.startsWith('--'));
const destination = process.env.GALLERY_OUTPUT || await mkdtemp(join(tmpdir(), 'colorwhirl-'));
await mkdir(destination, {recursive:true});
const files = (await readdir(base + '/recipes')).filter(file => file.endsWith('.json'));
if (!files.length) throw Error('No gallery recipes found');
if (!update) {
  const expected = files.map(file => file.slice(0, -5) + '.webp').sort();
  const actual = (await readdir(base + '/thumbnails')).filter(file => file.endsWith('.webp')).sort();
  if (!isDeepStrictEqual(expected, actual)) {
    const missing = expected.filter(file => !actual.includes(file));
    const orphaned = actual.filter(file => !expected.includes(file));
    throw Error('Missing thumbnails: ' + missing.join(', ') + '. Orphaned thumbnails: ' + orphaned.join(', '));
  }
}
const jobs = files.filter(file => !selected.length || selected.includes(file.slice(0,-5)));
if (selected.some(name => !files.includes(name + '.json'))) throw Error('Unknown gallery recipe');
const total = jobs.length;
// Software WebGL can spend several minutes on a single full-resolution frame.
// Give Chromium time to report a timeout and close before terminating the CLI.
const renderTimeoutMs = 5 * 60_000;
const cliTimeoutMs = renderTimeoutMs + 60_000;
let failures = 0;
let artworkBytes = 0;
async function worker() {
  while (jobs.length) {
    const file = jobs.shift();
    const name = file.slice(0,-5);
    const source = base + '/recipes/' + file;
    const baseline = base + '/thumbnails/' + name + '.webp';
    const png = join(destination, name + '.png');
    const candidate = join(destination, name + '.webp');
    try {
      const saved = JSON.parse(await readFile(source, 'utf8'));
      const current = pruneWallpaperConfigForType(normalizeWallpaperConfig(saved));
      if (!isDeepStrictEqual({ renderVersion: 1, ...saved }, JSON.parse(JSON.stringify(current)))) {
        console.warn(name, 'normalization changed the saved fields');
      }
      await exec(process.execPath, ['packages/cli/dist/index.js','--config','@'+source,'--output',png], {
        env: { ...process.env, COLORWHIRL_RENDER_TIMEOUT_MS: String(renderTimeoutMs) },
        timeout: cliTimeoutMs
      });
      if (artwork) {
        const output = base + '/artwork/' + name + '.webp';
        await imageCommand('convert', [png, '-resize', '960x540>', '-strip', '-quality', '82', output]);
        const { size } = await stat(output);
        artworkBytes += size;
        console.log(name, size, 'bytes');
        if (!process.env.GALLERY_OUTPUT) await rm(png);
        continue;
      }
      await imageCommand('convert', [png,'-resize','320x180','-strip','-quality','85',candidate]);
      if (update) {
        await copyFile(candidate, baseline);
        console.log(name, 'updated');
      } else {
        // ImageMagick reports a nonzero status even for a one-pixel change.
        const result = await imageCommand('compare', ['-metric','MAE',baseline,candidate,'null:'])
          .catch(e => { if (e.code !== 1) throw e; return e; });
        const error = Number(result.stderr.match(/\(([\d.e+-]+)\)/i)?.[1]);
        if (!Number.isFinite(error)) throw Error(result.stderr);
        console.log(name, (100 * error).toFixed(3) + '% mean absolute channel change');
        if (error > 0.01) failures++;
      }
    } catch (error) {
      failures++;
      // Keep the renderer's first error. A stack frame can include the entire recipe URL.
      const detail = (error.stderr || error.message).replace(/\?cfg=[\w-]+/g, '?cfg=…').slice(0, 800);
      console.error(name, error.killed ? `CLI exceeded ${cliTimeoutMs / 1000}s` : detail);
    }
  }
}
await Promise.all([worker(), worker()]);
if (artwork) console.log(total, 'wallpapers,', artworkBytes, 'bytes,', failures, 'failed');
else console.log(total, 'renders,', failures, 'failed or above 1% error');
if (process.env.GALLERY_OUTPUT || failures) console.log('Renders in', destination);
else await rm(destination, {recursive:true, force:true});
if (failures) process.exitCode = 1;
