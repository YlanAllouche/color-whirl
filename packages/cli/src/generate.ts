import { WallpaperConfig, type PreviewMode, supportsHybrid, exportToSVG, encodeAppStateToBase64Url } from '@wallpaper-maker/core';
import puppeteer from 'puppeteer';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, normalize, relative, resolve, sep } from 'node:path';

export interface GenerateResult {
  data: Uint8Array | string;
  format: string;
  mimeType: string;
}

export async function generateWallpaper(
  config: WallpaperConfig,
  format: 'png' | 'jpg' | 'webp' | 'svg',
  mode: PreviewMode = 'raster'
): Promise<GenerateResult> {
  if (format === 'svg') {
    const result = await exportToSVG(config);
    return { data: result.data as string, format: 'svg', mimeType: 'image/svg+xml' };
  }
  
  const traced = (mode === 'path' && config.type === 'sheets3d') || (mode === 'hybrid' && supportsHybrid(config));
  return generateRaster(config, format, traced ? mode : 'raster');
}

async function generateRaster(
  config: WallpaperConfig,
  format: 'png' | 'jpg' | 'webp',
  mode: PreviewMode
): Promise<GenerateResult> {
  const cfg = encodeAppStateToBase64Url({ v: 1, c: config, f: format, m: mode });

  // Gallery checks on software WebGL can also block the screenshot protocol call.
  const requestedTimeout = Number(process.env.COLORWHIRL_RENDER_TIMEOUT_MS);
  const timeout = Number.isFinite(requestedTimeout) && requestedTimeout > 0 ? requestedTimeout : undefined;
  const server = await startRendererServer();
  const browser = await puppeteer.launch({
    headless: 'new',
    protocolTimeout: timeout,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  let pageErrors: string[] = [];
  try {
    const page = await browser.newPage();

    pageErrors = [];
    page.on('console', (msg) => {
      try {
        const txt = msg.text();
        if (txt) pageErrors.push(`[console:${msg.type()}] ${txt}`);
      } catch {
        // Ignore
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`[pageerror] ${String((err as any)?.stack || err)}`);
    });
    page.on('error', (err) => {
      pageErrors.push(`[error] ${String((err as any)?.stack || err)}`);
    });

    await page.goto(`${server.url}/index.html?cfg=${encodeURIComponent(cfg)}`, { waitUntil: 'domcontentloaded', timeout });
    
    await page.setViewport({
      width: config.width,
      height: config.height,
      deviceScaleFactor: 1
    });
    
    await page.waitForFunction(
      () => {
        return (globalThis as any).wallpaperRendered === true;
      },
      { timeout: timeout ?? (mode === 'raster' ? 30000 : 300000) }
    );

    // If the renderer hit runtime errors, don't silently output a blank image.
    const hardErrors = pageErrors.filter((l) => {
      if (l.startsWith('[pageerror]')) return true;
      if (!l.startsWith('[console:error]')) return false;
      // Ignore benign browser noise (e.g. favicon 404).
      if (l.includes('Failed to load resource') && l.includes('404')) return false;
      return true;
    });
    if (hardErrors.length) {
      throw new Error(`Renderer runtime errors:\n${hardErrors.join('\n')}`);
    }
    
    const screenshotOptions: any = {
      type: format === 'jpg' ? 'jpeg' : format,
      omitBackground: false
    };
    
    if (format === 'jpg' || format === 'webp') {
      screenshotOptions.quality = 95;
    }
    
    const buffer = await page.screenshot(screenshotOptions) as unknown as Buffer;
    
    const mimeType = format === 'jpg' ? 'image/jpeg' : `image/${format}`;
    
    return {
      data: new Uint8Array(buffer),
      format,
      mimeType
    };
  } catch (err: any) {
    // Bubble up renderer issues with browser-side logs.
    const details = (err?.stack || String(err)) + (pageErrors.length ? `\n\nRenderer logs:\n${pageErrors.join('\n')}` : '');
    throw new Error(details);
  } finally {
    await browser.close();
    await server.close();
  }
}

async function startRendererServer(): Promise<{ url: string; close: () => Promise<void> }> {
  const coreEntryPath = fileURLToPath(import.meta.resolve('@wallpaper-maker/core'));
  const coreDistDirPath = dirname(coreEntryPath);
  const coreRequire = createRequire(coreEntryPath);
  const bvhBuildDir = dirname(coreRequire.resolve('three-mesh-bvh'));
  const threeEntryPath = coreRequire.resolve('three');
  const threePackageDirPath = resolve(join(dirname(threeEntryPath), '..'));
  const threeBuildDirPath = resolve(join(threePackageDirPath, 'build'));
  const threeExamplesJsmDirPath = resolve(join(threePackageDirPath, 'examples', 'jsm'));

  const contentTypeByExt: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.wasm': 'application/wasm'
  };

  const importMapJson = JSON.stringify(
    {
      imports: {
        three: '/three/build/three.module.js',
        'three-mesh-bvh': '/bvh.js',
        'three/examples/jsm/': '/three/examples/jsm/'
      }
    },
    null,
    2
  );

  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body { margin: 0; padding: 0; overflow: hidden; }
      canvas { display: block; }
    </style>
    <script type="importmap">${importMapJson}</script>
  </head>
  <body>
    <canvas id="c"></canvas>
    <script type="module">
      import { renderWallpaperToCanvas, renderSheets3DToCanvas, addSheetLayers,
        createHybridView, createSheetLightInput, decodeAppStateFromBase64Url } from '/core/index.js';
      import { Scene } from 'three';

      try {
        const sp = new URLSearchParams(location.search);
        const cfg = sp.get('cfg');
        if (!cfg) throw new Error('Missing cfg');

        const state = decodeAppStateFromBase64Url(cfg);
        const config = state.c;

        const canvas = document.getElementById('c');
        if (state.m === 'path' && config.type === 'sheets3d') {
          const { traceSheetLight } = await import('/core/generators/sheet-trace.js');
          const scene = new Scene();
          addSheetLayers(scene, config);
          const frame = traceSheetLight(createSheetLightInput(scene, config));
          renderSheets3DToCanvas(config, canvas, frame);
        } else if (state.m === 'hybrid') {
          const { traceHybridLight } = await import('/core/generators/hybrid-trace.js');
          const view = createHybridView(config, canvas);
          try {
            view.draw(config.width, config.height, traceHybridLight(view.input()));
          } finally {
            view.dispose();
          }
        } else {
          renderWallpaperToCanvas(config, canvas);
        }
      } catch (error) {
        console.error(error.stack || error.message);
      } finally {
        globalThis.wallpaperRendered = true;
      }
    </script>
  </body>
</html>`;

  const serveFileFromDir = async (baseDir: string, relPath: string, res: ServerResponse) => {
    const safeRel = normalize(relPath).replace(/^([/\\])+/, '');
    const abs = resolve(join(baseDir, safeRel));
    const relToBase = relative(baseDir, abs);
    if (relToBase === '..' || relToBase.startsWith(`..${sep}`) || relToBase.includes(`..${sep}`) || relToBase.includes(`${sep}..`)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    const data = await readFile(abs);
    const ext = extname(abs);
    res.statusCode = 200;
    res.setHeader('Content-Type', contentTypeByExt[ext] || 'application/octet-stream');
    res.end(data);
  };

  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname === '/' || url.pathname === '/index.html') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
        return;
      }

      if (url.pathname === '/bvh.js') {
        await serveFileFromDir(bvhBuildDir, 'index.module.js', res);
        return;
      }

      if (url.pathname.startsWith('/core/')) {
        const rel = url.pathname.slice('/core/'.length);
        await serveFileFromDir(coreDistDirPath, rel, res);
        return;
      }

      if (url.pathname.startsWith('/three/build/')) {
        const rel = url.pathname.slice('/three/build/'.length);
        await serveFileFromDir(threeBuildDirPath, rel, res);
        return;
      }

      if (url.pathname.startsWith('/three/examples/jsm/')) {
        const rel = url.pathname.slice('/three/examples/jsm/'.length);
        await serveFileFromDir(threeExamplesJsmDirPath, rel, res);
        return;
      }

      res.statusCode = 404;
      res.end('Not found');
    } catch (err: any) {
      res.statusCode = 500;
      res.end(String(err?.stack || err));
    }
  });

  await new Promise<void>((resolveListen) => {
    server.listen(0, '127.0.0.1', () => resolveListen());
  });

  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to bind renderer server');
  }

  const url = `http://127.0.0.1:${addr.port}`;
  return {
    url,
    close: () => new Promise<void>((resolveClose, rejectClose) => {
      server.close((err) => (err ? rejectClose(err) : resolveClose()));
    })
  };
}
