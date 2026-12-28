import {cp, mkdir} from 'node:fs/promises';
import {pages} from '../src/landing-pages.mjs';
import {checkVerification} from './check-verification.mjs';

// Publish only runtime files; keep backups and development tools private.
await mkdir('dist', {recursive:true});
for (const entry of ['index.html', 'favicon.svg', 'sitemap.xml', 'robots.txt', 'src', 'assets', ...pages.map(p => p.slug+'.html')]) {
  await cp(entry, `dist/${entry}`, {recursive:true});
}
await checkVerification('dist/index.html');
console.log('Static site exported to dist/');
