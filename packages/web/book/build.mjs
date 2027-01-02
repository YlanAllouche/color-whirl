import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { examples } from './examples.mjs';
import { chapters, editor, escape, navigation, page, recipeDetails, showcase, wallpaperIndex } from './reference.mjs';
import { Marked, Renderer } from 'marked';

const docs = new URL('../../../docs/', import.meta.url);
const output = new URL('../static/book/', import.meta.url);
const ids = new Map();
const references = [];
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
copyFileSync(new URL('book.css', import.meta.url), new URL('book.css', output));

for (const [name, title] of chapters) {
  const example = examples.find(e => e.slug === name);
  const sections = new Map();
  ids.set(name, sections);
  const renderer = new Renderer();
  renderer.html = () => { throw new Error('Use Markdown instead of raw HTML in ' + name); };
  renderer.heading = ({ text, tokens, depth }) => {
    const id = text.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replaceAll(' ', '-');
    if (!id || sections.has(id)) throw new Error('Invalid or duplicate heading in ' + name + ': ' + text);
    sections.set(id, { depth, text });
    const spread = example && depth === 1 ? showcase(example, output) : '';
    return `<h${depth} id="${id}">${renderer.parser.parseInline(tokens)}</h${depth}>\n${spread}`;
  };
  renderer.link = token => {
    const { href } = token;
    if (href.startsWith(editor)) {
      const look = new URL(href).searchParams.get('look');
      if (look) statSync(new URL('../src/lib/gallery/recipes/' + encodeURIComponent(look) + '.json', import.meta.url));
      return Renderer.prototype.link.call(renderer, token).replace('<a ',
        '<a target="_blank" rel="noopener noreferrer" ');
    }
    if (href.startsWith('../packages/')) {
      const source = new URL(href, docs);
      const kind = statSync(source).isDirectory() ? 'tree' : 'blob';
      token.href = 'https://github.com/YlanAllouche/color-whirl/' + kind + '/main/' + href.slice(3);
    } else if (!href.startsWith('https://')) {
      const [file, anchor] = href.split('#');
      const target = file ? file.replace(/\.md$/, '') : name;
      if (!chapters.has(target)) throw new Error('Unsupported book link ' + href);
      references.push({ target, anchor });
      token.href = (file ? page(target) : '') + (anchor ? '#' + anchor : '');
    }
    return Renderer.prototype.link.call(renderer, token);
  };
  renderer.table = token => `<div class="table" role="region" aria-label="Scrollable table" tabindex="0">${Renderer.prototype.table.call(renderer, token)}</div>`;
  renderer.image = token => {
    const src = new URL(token.href, docs);
    if (!src.href.startsWith(docs.href) || !/\.(webp|png|jpe?g)$/i.test(src.pathname) || !token.text.trim())
      throw new Error('Expected a local image with alt text in ' + name);
    const dest = new URL('images/' + src.href.slice(docs.href.length), output);
    mkdirSync(new URL('.', dest), { recursive: true });
    copyFileSync(src, dest);
    token.href = dest.href.slice(output.href.length);
    return Renderer.prototype.image.call(renderer, token);
  };
  const md = new Marked().setOptions({ renderer });
  const article = name === 'index' ? wallpaperIndex(output) : md.parse(readFileSync(new URL(name + '.md', docs), 'utf8'));
  if (name !== 'index' && [...sections.values()].filter(s => s.depth === 1).length !== 1)
    throw Error('Expected one title in ' + name);
  const toc = Array.from(sections, ([id, { depth, text }]) =>
    depth === 2 ? `<a href="#${id}">${escape(text)}</a>` : '').join('');
  writeFileSync(new URL(page(name), output), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · ColorWhirl Documentation</title>
<link rel="stylesheet" href="book.css">
<link rel="icon" href="../favicon.svg">
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<header>
<a class="brand" href="./index.html"><img src="../favicon.svg" width="34" height="34" alt=""><span>ColorWhirl</span> Documentation</a>
<a class="open" href="../?editor" target="_blank" rel="noopener noreferrer">Open editor</a>
</header>
<div class="layout">
<a class="mobile" href="#contents">Contents</a>
<nav id="contents" aria-label="Documentation">
<a class="mobile" href="#content">Close contents</a>
${navigation(name)}
</nav>
<main id="content" tabindex="-1"${name === 'index' ? ' class="index"' : ''}>
${article}
${example ? recipeDetails(example) : ''}
<footer><a href="#content">Back to top</a><span>Editor links open in a new tab.</span></footer>
</main>
${toc && sections.size > 3 ? `<nav class="toc" aria-label="On this page"><strong>On this page</strong>${toc}</nav>` : ''}
</div>
</body>
</html>\n`);
}
for (const { target, anchor } of references) {
  if (anchor && !ids.get(target).has(anchor)) throw new Error('Missing heading ' + target + '#' + anchor);
}
