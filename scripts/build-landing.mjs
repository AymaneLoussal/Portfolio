import {readFile, writeFile} from 'node:fs/promises';
import {pages, person, site} from '../src/landing-pages.mjs';

const email = 'aymanloussal552@gmail.com';
const manifest = JSON.parse(await readFile('assets/responsive/manifest.json', 'utf8'));
const escape = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function image({src, alt, width, height}, {eager = false, sizes = '(max-width:760px) 90vw, 440px'} = {}) {
  const variants = manifest[src]?.variants.map(v => `/${v.src} ${v.width}w`).join(', ');
  const tag = `<img src="/${src}" alt="${escape(alt)}" width="${width}" height="${height}" decoding="async" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  return variants ? `<picture><source type="image/webp" srcset="${variants}" sizes="${sizes}">${tag}</picture>` : tag;
}
const fill = html => html.replace(/\{\{img:([^}]+)\}\}/g, (_, data) => {
  const [src, alt, width, height, caption] = data.split('|');
  return `<figure>${image({src, alt, width, height})}<figcaption>${caption}</figcaption></figure>`;
});

for (const page of pages) {
  const url = `${site}/${page.slug}`;
  const graph = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'ProfilePage', '@id': url, url, name: page.title, description: page.description, inLanguage: ['en', 'fr'], primaryImageOfPage: `${site}/${page.image.src}`, mainEntity: {'@id': person['@id']}},
    person,
    {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'Aymane Loussal', item: site + '/'},
      {'@type': 'ListItem', position: 2, name: page.link, item: url}]},
  ]};
  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(page.title)}</title><meta name="description" content="${escape(page.description)}"><link rel="canonical" href="${url}"><meta name="theme-color" content="#090b10">
<meta property="og:type" content="profile"><meta property="og:title" content="${escape(page.title)}"><meta property="og:description" content="${escape(page.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}/${page.og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg"><link rel="preload" as="font" type="font/ttf" href="/assets/fonts/font-0.ttf" crossorigin><link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/src/styles.css"><link rel="stylesheet" href="/src/landing.css">
<script type="application/ld+json">${JSON.stringify(graph)}</script></head>
<body><a class="skip-link" href="#main">Skip to content</a>
<header class="site-header landing-header"><a class="brand" href="/" aria-label="Aymane Loussal home"><span class="brand-mark">a<span>l</span></span><span>AYMANE<br>LOUSSAL</span></a><nav class="desktop-nav" aria-label="Main navigation"><a href="/#development">Development</a><a href="/#modeling">Modeling</a><a href="/#football">Football</a><a href="/#contact">Contact</a></nav></header>
<main id="main" class="landing ${page.world}"><div class="wrap">
<nav class="crumbs mono" aria-label="Breadcrumb"><a href="/">Aymane Loussal</a><span aria-hidden="true">/</span><span aria-current="page">${page.link}</span></nav>
<div class="landing-hero"><div><h1>${page.h1}</h1><p class="lead">${page.lead}</p><div class="landing-actions"><a class="button" href="mailto:${email}?subject=${encodeURIComponent(page.subject + ' inquiry — Aymane Loussal')}">${page.cta}</a>${page.extra}</div></div><figure>${image(page.image, {eager: true})}</figure></div>
<div class="landing-body"><div>${page.sections.map(([title, body]) => `<section><h2>${title}</h2>${fill(body)}</section>`).join('')}<section lang="fr"><h2>${page.fr[0]}</h2><p>${page.fr[1]}</p></section></div>
<aside class="landing-facts" aria-label="At a glance"><dl>${page.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></aside></div>
<nav class="landing-links" aria-label="More about Aymane Loussal"><a href="/">Portfolio home</a>${pages.filter(p => p !== page).map(p => `<a href="/${p.slug}">${p.link}</a>`).join('')}</nav>
</div></main>
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script><script defer src="/_vercel/insights/script.js"></script>
</body></html>
`;
  await writeFile(`${page.slug}.html`, html);
}
const urls = [site + '/', ...pages.map(p => `${site}/${p.slug}`)];
await writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>
`);
console.log(`Built ${pages.length} landing pages and sitemap.`);
