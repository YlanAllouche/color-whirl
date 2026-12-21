import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { finishes } from './fixture.mjs';

export async function contactSheet(browser, output, { spec, results }) {
  const { width, height, seed } = spec;
  const heading = (mode, title, unit) => {
    const samples = results.find(r => r.mode === mode && r.file)?.samples;
    return `<header>${title}<small>${samples ? samples + ' ' + unit : 'Unavailable'}</small></header>`;
  };
  const rows = Object.keys(finishes).map(name => {
    const cells = results.filter(r => r.name === name).map(r => r.file
      ? `<img src="${r.file}" alt="${name} / ${r.mode}">`
      : `<section>${r.unsupported ? 'Unsupported' : 'Failed'}<small>${r.unsupported || 'See report.json'}</small></section>`);
    return `<aside>${name}</aside>${cells.join('')}`;
  });
  const html = `<!doctype html><meta charset="utf-8"><title>ColorWhirl • Rendering studies</title>
    <style>
      body{margin:0;background:#121721;color:#f1f4fa;font:600 18px sans-serif}
      main{padding:30px;display:grid;width:max-content;gap:12px;grid-template-columns:86px repeat(3,${width}px)}
      h1{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;margin:0 0 16px;font-size:26px}
      small{font:14px monospace;color:#abbacc}
      header,aside,section{display:flex;align-items:center;text-transform:capitalize}
      header{gap:12px} small{text-transform:none}
      img,section{border-radius:6px;width:${width}px;height:${height}px}
      section{justify-content:center;flex-direction:column;gap:10px;background:#202a39;color:#ffbe7b}
    </style>
    <main><h1>ColorWhirl &nbsp; / &nbsp; Rendering studies <small>${width} × ${height} &nbsp; · &nbsp; Seed ${seed}</small></h1>
    <div></div>${heading('raster','Raster','draw')}${heading('hybrid','Hybrid','paths / probe')}
    ${heading('path','GPU path preview','samples / pixel')}${rows.join('')}</main>`;
  const file = join(output, 'index.html');
  await writeFile(file, html);
  const page = await browser.newPage();
  await page.goto(pathToFileURL(file).href);
  const sheet = await page.$('main');
  await sheet.screenshot({ path: join(output, 'comparison.webp'), quality: 88 });
  await page.close();
}
