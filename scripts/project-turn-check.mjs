import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium, firefox, webkit} from '@playwright/test';
import {selectProject} from './select-project.mjs';

const engine = process.argv[2] || 'chromium';
const browser = await ({chromium, firefox, webkit})[engine].launch(engine === 'chromium' ? {channel:'chrome'} : {});
const ids = ['toolshare','ftmball','linkup','factorypulse','factoryflow','aetherion'];
await mkdir('qa/project-turn',{recursive:true});
try {
  for (const [width,height] of [[1440,900],[390,844],[430,932]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width < 760,isMobile:width < 760 && engine !== 'firefox'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {if (m.type() === 'error') errors.push(m.text());});
    let releaseAssets;
    const assetsReady = new Promise(resolve => { releaseAssets = resolve; });
    await page.route(/\.ttf$|\/(?:factorypulse|factoryflow)[/-].+\.(?:png|webp)$/, async route => {
      await assetsReady;
      await route.continue();
    });
    await page.addInitScript(() => sessionStorage.setItem('portfolio-v5-intro','seen'));
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
    const section = page.locator('#projects-scroll');
    const stage = page.locator('#projects-stage');
    const scrollBy = y => page.evaluate(top => window.scrollBy({top,behavior:'instant'}), y);
    assert.equal(await section.evaluate(el=>el.offsetHeight), height * ids.length);
    const state = () => section.evaluate(el => ({
      top: el.getBoundingClientRect().top,
      stage: el.querySelector('#projects-stage').getBoundingClientRect().top,
      height: el.offsetHeight,
      heading: el.querySelector('h3').getBoundingClientRect().top,
      progress: Number(el.querySelector('nav').style.getPropertyValue('--project-progress'))
    }));
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const seek = async offset => {
      await section.evaluate((el, offset) => scrollTo({top:scrollY + el.getBoundingClientRect().top + offset, behavior:'instant'}), offset);
      await settle();
    };
    await seek(-90);
    const pending = await state();
    releaseAssets();
    await page.evaluate(async () => {
      const images = [...document.querySelectorAll('.factory-preview img')];
      images.forEach(img => { img.loading = 'eager'; });
      await Promise.all([document.fonts.ready, ...images.map(img => img.decode())]);
    });
    await settle();
    const loaded = await state();
    assert.equal(loaded.height, pending.height);
    assert(Math.abs(loaded.heading - pending.heading) < 1, 'late assets moved ToolShare');
    // The first card must already be posed before it enters, and sticky must
    // take over at exactly zero in either direction, even across skipped frames.
    await seek(-height - 40);
    assert.equal(await section.locator('[data-project=toolshare]').evaluate(el => !el.inert && el.style.transform === 'scale(1)'), true);
    for (const offset of [-70,-8,-1,0,1,8,70,-8,400,height*4+120,height*1.8,2,-1,-70,0,40]) {
      await seek(offset);
      const s = await state();
      const travel = height * (ids.length - 1);
      assert(Math.abs(s.stage - Math.min(Math.max(s.top,0),s.top + travel)) < 1, 'sticky boundary at ' + offset);
      assert(Math.abs(s.progress - Math.min(1,Math.max(0,offset/travel))) < .001, 'turn position at ' + offset);
      assert(await section.locator('.project-slide:not([inert])').isVisible(), 'blank active card');
    }
    if (width < 760) {
      for (const offset of [-90, height * 1.43]) {
        await seek(offset);
        const before = await state();
        for (const change of [-18,-60,-32,0]) {
          await page.setViewportSize({width,height:height+change});
          await settle();
          const after = await state();
          assert.equal(after.height, before.height, 'toolbar changed the scroll range');
          assert(Math.abs(after.heading - before.heading) < 1, 'stationary heading jumped');
          assert(Math.abs(after.progress - before.progress) < .001, 'toolbar moved the page turn');
        }
      }
    }
    await seek(height*1.43);
    const beforeResize = await state();
    await page.setViewportSize({width:width+40,height:height+50});
    await settle();
    const resized = await state();
    assert.equal(resized.height, (height+50) * ids.length);
    assert(Math.abs(resized.progress - beforeResize.progress) < .001, 'lost mid-turn progress on resize');
    await page.setViewportSize({width,height});
    await settle();
    if (width < 760) {
      await page.setViewportSize({width:height,height:width});
      await settle();
      assert.equal(await section.locator('[inert]').count(),0, 'short landscape list is accessible');
      await page.setViewportSize({width,height});
      await settle();
      assert(Math.abs((await state()).progress - beforeResize.progress) < .002, 'lost turn across orientation changes');
    }
    for (const [i,id] of ids.entries()) {
      await selectProject(page,id);
      assert.equal(await section.locator('.project-count').textContent(), '0'+(i+1)+' / '+String(ids.length).padStart(2,'0'));
      assert.equal(await section.locator('.project-slide:not([inert])').count(),1);
      assert.equal(await section.locator('.project-slide:not([inert])').getAttribute('data-project'),id);
      assert(Math.abs((await stage.boundingBox()).y)<2);
      if (i===1) {
        await section.locator('[data-open-project=ftmball]').click();
        await page.locator('#project-dialog[open]').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('#project-dialog[open]').waitFor({state:'hidden'});
      }
      if (i===2 && engine==='chromium') {
        await page.mouse.move(1,1);
        await page.screenshot({path:`qa/project-turn/${width}-settled.png`});
        await scrollBy(height*.4);
        await page.waitForFunction(()=>document.querySelector('[data-project=linkup]').style.transform.startsWith('rotateY(-4'));
        await page.screenshot({path:`qa/project-turn/${width}-turn.png`});
      }
    }
    await scrollBy(height);
    await page.waitForFunction(()=>document.querySelector('#projects-stage').getBoundingClientRect().bottom<2);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('#projects-scroll').classList.contains('turn-enabled'));
    assert.equal(await section.locator('[inert]').count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(engine,width,'passed');
  }
} finally { await browser.close(); }
