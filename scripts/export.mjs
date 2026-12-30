import {cp, mkdir, readFile, writeFile, readdir, rm} from 'node:fs/promises';
import path from 'node:path';
import {transform} from 'esbuild';
import {checkVerification} from './check-verification.mjs';

// Publish only runtime files; keep backups and development tools private.
await rm('dist', {recursive:true, force:true});
await mkdir('dist', {recursive:true});
for (const entry of ['index.html', 'favicon.svg', 'sitemap.xml', 'robots.txt', 'src', 'assets']) {
  await cp(entry, `dist/${entry}`, {recursive:true});
}

// Online, the stylesheets travel as one small file and the scripts are minified. The sources stay readable here.
let html = await readFile('dist/index.html', 'utf8'), css = '';
const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
for (const [, file] of sheets) {
  const text = await readFile(file, 'utf8');
  css += text.replace(/^\uFEFF/, '').replace(/url\((["']?)(?!data:|#|https?:)([^"')]+)\1\)/g, (_, q, url) => `url(../${path.posix.join(path.posix.dirname(file), url)})`) + '\n';
}
await writeFile('dist/src/site.css', (await transform(css, {loader:'css', minify:true})).code);
sheets.forEach(([tag], i) => { html = html.replace(tag, i ? '' : '<link rel="stylesheet" href="src/site.css">'); });
const config = await readFile('src/config.js', 'utf8');
html = html.replace('<script src="src/config.js"></script>', () => `<script>${config.trim()}</script>`);
for (const file of await readdir('src')) {
  if (!file.endsWith('.js')) continue;
  const text = (await readFile(`src/${file}`, 'utf8')).replace(/^\uFEFF/, '');
  await writeFile(`dist/src/${file}`, (await transform(text, {loader:'js', minify:true, target:'es2022'})).code);
}
await writeFile('dist/index.html', html);
await checkVerification('dist/index.html');
console.log('Static site exported to dist/');
