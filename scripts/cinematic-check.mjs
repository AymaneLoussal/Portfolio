import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try{
for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:1000},hasTouch:width===390});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});
 await page.evaluate(() => {
   const overlay = document.querySelector('.intro');
   const hero = document.querySelector('.hero-portrait img');
   const samples = window.opening = {titles: [], duplicate: false, crossfade: false};
   function sample() {
     const moving = overlay.querySelector('.intro-portrait');
     if (!overlay.isConnected) return;
     if (moving) {
       const box = moving.getBoundingClientRect();
       const target = hero.getBoundingClientRect();
       const backdrop = Number(getComputedStyle(overlay.querySelector('.intro-backdrop')).opacity);
       samples.duplicate ||= getComputedStyle(hero).visibility !== 'hidden';
       samples.crossfade ||= backdrop > .1 && backdrop < .9 && getComputedStyle(moving).opacity === '1';
       samples.error = Math.max(...['left','top','right','bottom'].map(key => Math.abs(box[key] - target[key])));
       samples.filter = getComputedStyle(moving).filter;
       const title = [...overlay.querySelectorAll('.intro-titles span')].find(el => Number(getComputedStyle(el).opacity) > .9);
       if (title && !samples.titles.includes(title.textContent)) {
         samples.titles.push(title.textContent);
         samples.parkedRight = Math.max(samples.parkedRight || 0, box.right / innerWidth);
       }
     }
     requestAnimationFrame(sample);
   }
   requestAnimationFrame(sample);
 });
 await page.waitForTimeout(150);await page.screenshot({path:'qa/v5.3-correction/intro-start-'+width+'.png'});
 assert(await page.locator('#skip-intro').isVisible());
 await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.intro-titles span')).opacity) > .9);
 await page.screenshot({path:'qa/v5.3-correction/intro-middle-'+width+'.png'});
 if (width === 390) {
   await page.locator('.intro.landing').waitFor();
   await page.setViewportSize({width:430,height:850});
 }
 await page.locator('.intro').waitFor({state:'detached',timeout:11000});
 const opening = await page.evaluate(() => window.opening);
 assert.deepEqual(opening.titles, ['Development','Modeling','Football']);
 assert(opening.parkedRight < .46 && opening.crossfade && !opening.duplicate);
 assert(opening.error < .1, 'Portrait edges at handoff: ' + opening.error + ' CSS px');
 assert.equal(opening.filter, await page.locator('.hero-portrait img').evaluate(el => getComputedStyle(el).filter));
 assert(await page.locator('.hero-portrait img').isVisible());
 console.log('Portrait handoff at ' + width + 'px: ' + opening.error.toFixed(3) + ' CSS px');
 if (width === 390) await page.setViewportSize({width,height:1000});
 await page.screenshot({path:'qa/v5.3-correction/intro-end-'+width+'.png'});
 for(const [name,selector] of [['artwork','.story-art'],['transition','.football-frame'],['player','.athlete-photo']]){
  await page.locator(selector).scrollIntoViewIfNeeded();await page.waitForTimeout(250);
  await page.screenshot({path:'qa/v5.3-correction/football-'+name+'-'+width+'.png'});
 }
 await page.locator('.athlete-photo').evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-innerHeight,behavior:'instant'}));await page.waitForTimeout(80);
 const a=Number(await page.locator('.football-story').getAttribute('data-progress'));
 await page.evaluate(()=>scrollBy({top:400,behavior:'instant'}));await page.waitForTimeout(80);
 assert(Number(await page.locator('.football-story').getAttribute('data-progress'))>a);
 for(const selector of ['img.story-art','img.athlete-photo']){
  assert(await page.locator(selector).evaluate(async i=>{await i.decode();return i.naturalWidth>0&&getComputedStyle(i).objectFit==='contain';}));
 }
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.athlete-photo').evaluate(e=>getComputedStyle(e).opacity),'0');
 await page.close();
}
for(const action of ['skip','escape','tab','anchor','reduce']){
 const page=await browser.newPage();await page.goto('http://127.0.0.1:4173'+(action==='anchor'?'#football':''),{waitUntil:'domcontentloaded'});
 if(action==='skip')await page.locator('#skip-intro').click();
 if(action==='escape')await page.keyboard.press('Escape');
 if(action==='tab')await page.keyboard.press('Tab');
 if(action==='reduce') {
   await page.locator('.intro-portrait').waitFor();
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.locator('.intro').waitFor({state:'detached'});
 }
 assert.equal(await page.locator('.intro').count(),0);await page.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto('http://127.0.0.1:4173/#football');assert(await plain.locator('img.story-art').isVisible());assert(await plain.locator('img.athlete-photo').isVisible());assert.equal(await plain.locator('.athlete-photo').evaluate(e=>getComputedStyle(e).opacity),'0');assert.equal(await plain.locator('.football-image-links a').count(),2);for(const link of await plain.locator('.football-image-links a').all()){const response=await plain.request.get(new URL(await link.getAttribute('href'),plain.url()).href);assert(response.ok());}await plain.close();
 assert.deepEqual(errors,[]);console.log('V5.3 opening, framing, reduced motion, anchors, overflow and screenshot checks passed.');
}finally{await browser.close();}
