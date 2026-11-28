import {selectProject} from '../scripts/select-project.mjs';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
for(const id of ["factorypulse","factoryflow","ftmball"]) for(const width of [1440,1024,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===320?'reduce':'no-preference'});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:4173/#development');await selectProject(page,id);await page.locator('[data-open-project='+id+']').click();
 const showcase=page.locator('.project-showcase');await showcase.scrollIntoViewIfNeeded();await page.waitForTimeout(900);
 if(id!=="ftmball" && [390,1440].includes(width)) await showcase.screenshot({path:`qa/${id}-after-${width}.png`});
 console.log(JSON.stringify({id,width,errors,overflow:await page.locator('#project-dialog').evaluate(e=>e.scrollWidth>e.clientWidth),screens:await page.locator('.ftmball-screen').count(),motion:await page.locator('.ftmball-screen').first().evaluate(e=>getComputedStyle(e).animationName)}));
 await page.locator('.ftmball-screen').first().click();if(!(await page.locator('#lightbox').evaluate(e=>e.open)))throw Error('lightbox failed');await page.keyboard.press('Escape');await page.close();
}
await browser.close();
