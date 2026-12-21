// Run after build:cli. Originals stay outside git, while recipes and visual
// baselines live together. Never replace a baseline during verification.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, readdir, mkdir, mkdtemp, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from '../packages/core/dist/index.js';
import { isDeepStrictEqual } from 'node:util';

const exec = promisify(execFile);
const base = 'packages/web/src/lib/gallery';
const args = process.argv.slice(2);
const update = args.includes('--update');
const selected = args.filter(a => !a.startsWith('--'));
const destination = process.env.GALLERY_OUTPUT || await mkdtemp(join(tmpdir(), 'colorwhirl-'));
await mkdir(destination, {recursive:true});
const files = (await readdir(base + '/recipes')).filter(file => file.endsWith('.json'));
const jobs = files.filter(file => !selected.length || selected.includes(file.slice(0,-5)));
if (selected.some(name => !files.includes(name + '.json'))) throw Error('Unknown gallery recipe');
const total = jobs.length;
let failures = 0;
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
      if (!isDeepStrictEqual(saved, JSON.parse(JSON.stringify(current)))) {
        console.warn(name, 'normalization changed the saved fields');
      }
      await exec(process.execPath, ['packages/cli/dist/index.js','--config','@'+source,'--output',png], { timeout:120000 });
      await exec('magick', [png,'-resize','320x180','-strip','-quality','85',candidate]);
      if (update) {
        await copyFile(candidate, baseline);
        console.log(name, 'updated');
      } else {
        // ImageMagick reports a nonzero status even for a one-pixel change.
        const result = await exec('magick', ['compare','-metric','MAE',baseline,candidate,'null:'])
          .catch(e => { if (e.code !== 1) throw e; return e; });
        const error = Number(result.stderr.match(/\(([\d.e+-]+)\)/i)?.[1]);
        if (!Number.isFinite(error)) throw Error(result.stderr);
        console.log(name, (100 * error).toFixed(3) + '% mean absolute channel change');
        if (error > 0.01) failures++;
      }
    } catch (error) {
      failures++;
      console.error(name, error.message.slice(-500));
    }
  }
}
await Promise.all([worker(), worker()]);
console.log(total, 'renders,', failures, 'failed or above 1% error');
if (process.env.GALLERY_OUTPUT || failures) console.log('Renders in', destination);
else await rm(destination, {recursive:true, force:true});
if (failures) process.exitCode = 1;
