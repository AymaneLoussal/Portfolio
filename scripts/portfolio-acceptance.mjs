import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';

const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({viewport:{width,height:900}});
    const errors = [], requests = new Set();
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', res => { if (res.status() >= 400) errors.push(res.status()+' '+res.url()); });
    page.on('request', req => requests.add(new URL(req.url()).pathname));
    await page.addInitScript(() => {
      sessionStorage.setItem('portfolio-v5-intro','seen');
      window.sculptureDraws = 0;
      for (const gl of [window.WebGLRenderingContext,window.WebGL2RenderingContext]) {
        if (!gl) continue;
        for (const method of ['drawArrays','drawElements']) {
          const original = gl.prototype[method];
          gl.prototype[method] = function (...args) {
            if (this.canvas.closest('#threejs-container')) window.sculptureDraws++;
            return original.apply(this,args);
          };
        }
      }
    });
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#sound-toggle-btn').getAttribute('aria-pressed'),'false');
    const person = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    assert.equal(await page.title(),person.name+' | '+person.jobTitle);
    assert.equal(await page.locator('.project-slide .mini-case').count(),6);
    assert.equal(await page.locator('.project-slide .mini-case dd').count(),18);
    const missing = await page.evaluate(() => [...document.links].filter(a =>
      !a.getAttribute('href') || (a.hash && a.origin === location.origin && !document.getElementById(a.hash.slice(1)))
    ).map(a => a.outerHTML));
    assert.deepEqual(missing,[]);
    const local = await page.evaluate(() => [...new Set([...document.links].filter(a =>
      a.origin === location.origin && !a.hash).map(a => a.href))]);
    for (const url of [...local,'/robots.txt','/sitemap.xml','/assets/og-dev.jpg']) {
      assert((await page.request.get(new URL(url,page.url()).href)).ok(),url);
    }
    assert(![...requests].some(p => /modeling-beach|npqy0942|factorypulse|cv-(fr|en)\.webp/i.test(p)), 'Offscreen media fetched at startup');
    await page.locator('[data-site-lang=fr]').click();
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.locator('html').getAttribute('lang'),'fr');
    assert.equal(await page.locator('.hero-cv').getAttribute('href'),'assets/cv/cv-fr.pdf');
    assert.equal(await page.locator('.tech-tabs button').nth(2).textContent(),'Bases de données');
    await page.locator('[data-site-lang=en]').click();
    assert.equal(await page.locator('.tech-tabs button').nth(2).textContent(),'Databases');
    assert.equal(await page.locator('.hero-cv').getAttribute('href'),'assets/cv/cv-en.pdf');
    assert(!/Télécharger|Retourner|Et aussi|Mon CV, une page|Bases de données|Outils et méthode/.test(await page.locator('body').innerText()));
    await page.locator('#threejs-container').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => window.sculptureDraws > 0);
    const draws = () => page.evaluate(() => window.sculptureDraws);
    const stationary = async () => {
      await page.waitForTimeout(150);
      const count = await draws();
      await page.waitForTimeout(250);
      assert.equal(await draws(), count);
    };
    await page.evaluate(() => {
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await stationary();
    const hiddenCount = await draws();
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(n => window.sculptureDraws > n, hiddenCount);
    const photo = page.locator('.editorial-card').last();
    await page.locator('.portrait-dots button').last().click();
    await photo.scrollIntoViewIfNeeded();
    await photo.locator('img').evaluate(img => img.decode());
    await stationary();
    assert([...requests].some(p => p.includes('responsive/modeling-beach-')));
    assert(!requests.has('/assets/modeling-beach.jpeg'));
    await photo.click();
    await page.locator('#lightbox-img').evaluate(img => img.decode());
    assert(requests.has('/assets/modeling-beach.jpeg'));
    await page.keyboard.press('Escape');
    assert.deepEqual(errors,[]);
    console.log(width+'px passed language persistence, CV selection, image deferral, lightbox, WebGL and console checks');
    await page.close();
  }
} finally { await browser.close(); }
