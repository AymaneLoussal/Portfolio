import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium, firefox, webkit} from '@playwright/test';
import {selectProject} from './select-project.mjs';

const engine = process.argv[2] || 'chromium';
const browser = await ({chromium, firefox, webkit})[engine].launch(engine === 'chromium' ? {channel:'chrome'} : {});
const ids = ['toolshare','ftmball','linkup','factorypulse','factoryflow'];
await mkdir('qa/project-turn',{recursive:true});
try {
  for (const [width,height] of [[1440,900],[390,844]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width < 760});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {if (m.type() === 'error') errors.push(m.text());});
    await page.goto('http://127.0.0.1:4173/#development',{waitUntil:'domcontentloaded'});
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator('#projects-scroll');
    const stage = page.locator('#projects-stage');
    const scrollBy = y => page.evaluate(top => window.scrollBy({top,behavior:'instant'}), y);
    assert.equal(await section.evaluate(el=>el.offsetHeight), height * 5);
    for (const [i,id] of ids.entries()) {
      await selectProject(page,id);
      assert.equal(await section.locator('.project-count').textContent(), '0'+(i+1)+' / 05');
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
