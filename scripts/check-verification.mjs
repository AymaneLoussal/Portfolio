import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

// Check the generated artifact, not just the template.
export async function checkVerification(path) {
  const html=await readFile(path,'utf8');
  const tags=[...html.matchAll(/<meta\b[^>]*\bname=["']google-site-verification["'][^>]*>/gi)];
  assert.equal(tags.length,1,`${path}: expected exactly one Google verification tag`);
  assert.match(tags[0][0],/\bcontent=["']0vMpNLK8LYtWHbHC287K7kt0RtGe6WmiEO1IrfIVFSI["']/,
    `${path}: Google verification token is missing or changed`);
}
