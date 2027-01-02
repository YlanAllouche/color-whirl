// Candyfloss has colored spheres at both edges. The collapsed unit sphere
// leaves these strips empty. Check the presented pixels after tracing settles.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { encodeAppStateToBase64Url, hybridSamples } from '@wallpaper-maker/core';

export async function verifyInstances(page, base, c, capture, controls) {
  async function checkEdges(name) {
    // Interactive draws use a scaled buffer. Wait for the final frame at DPR 1.
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.canvas-host canvas');
      return canvas && canvas.width === canvas.clientWidth;
    });
    await frames();
    const png = await (await page.$('.canvas-host canvas')).screenshot({
      path: join(capture, 'Candyfloss-' + name + '.png')
    });
    const coverage = await page.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const width = Math.floor(image.width / 5);
      return [0, image.width - width].map(x => {
        const pixels = ctx.getImageData(x, 0, width, image.height).data;
        let bright = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 100) bright++;
        }
        return bright / (width * image.height);
      });
    }, png.toString('base64'));
    assert.ok(coverage.every(n => n > 0.12), name + ' missing edge spheres: ' + coverage);
  }
  const select = mode => page.select('select[aria-label="Render mode"]', mode);
  const frames = () => page.evaluate(async () => {
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    return window.pathPrograms.length;
  });
  if (!controls) {
    await checkEdges('studio');
    await select('raster');
    const previous = await frames();
    await select('path');
    await page.waitForFunction(n => window.pathPrograms.length > n + 3, {}, previous);
    await select('raster');
    const stopped = await frames();
    assert.equal(await frames(), stopped, 'path draws continued after cancellation');
    return;
  }

  await page.waitForSelector('.canvas-host canvas');
  await checkEdges('raster');
  await page.evaluate(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (input, ...args) {
      if (input.surfaces) this.addEventListener('message', e => { window.hybridSamples = e.data.samples; });
      return post.call(this, input, ...args);
    };
  });
  await select('hybrid');
  await page.waitForFunction(n => window.hybridSamples === n, { timeout: 120000 }, hybridSamples(c));
  await checkEdges('hybrid');

  const dense = { ...c, geometry: { ...c.geometry, quality: 1 } };
  const cfg = encodeAppStateToBase64Url({ v: 1, c: dense, m: 'path', f: 'png' });
  await page.goto(base + '/?cfg=' + cfg, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('[role=alert]')?.textContent.includes(
    'Showing raster preview. GPU path preview exceeds 300000 triangles'));
  await checkEdges('fallback');
  console.log('Raster, Hybrid and oversized fallback checked on', await page.evaluate(() => {
    const gl = document.querySelector('.canvas-host canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  }));
  assert.equal(await frames(), 0, 'oversized scene started tracing');
}
