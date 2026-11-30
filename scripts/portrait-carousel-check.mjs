import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';

const browser = await chromium.launch({channel: 'chrome'});
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({viewport: {width, height: mobile ? 844 : 900}, isMobile: mobile, hasTouch: mobile});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('http://127.0.0.1:4173/');
    const gallery = page.locator('.portrait-carousel');
    const stage = gallery.locator('.portrait-stage');
    const cards = gallery.locator('.editorial-card');
    const active = gallery.locator('.editorial-card:not([inert])');
    const play = gallery.locator('.portrait-play');
    const dots = gallery.locator('.portrait-dots button');
    const titles = await page.evaluate(() => window.portfolioContent.gallery.map(photo => photo.title));
    async function selected(i) {
      await expect(active).toHaveAttribute('data-gallery', String(i));
      await expect(dots.nth(i)).toHaveAttribute('aria-current', 'true');
      await expect(gallery.locator('.portrait-count')).toHaveText(`0${i + 1} / 05`);
      await expect(gallery.locator('.portrait-caption:visible h3')).toHaveText([titles[i]]);
      await expect.poll(() => active.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);
    }
    // Reproduce a first visit with the mouse parked where the gallery will appear.
    if (!mobile) await page.mouse.move(width / 2, 450);
    await page.locator('.intro').waitFor({state: 'detached', timeout: 15000});
    await stage.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
    for (let step = 0; step <= titles.length + 1; step++) {
      await selected(step % titles.length);
    }
    console.log(width + 'px advanced unattended after the intro: 01 → 02 → 03 → 04 → 05 → 01 → 02');
    await play.click();
    await dots.first().click();
    for (let i = 0; i < titles.length; i++) {
      await selected(i);
      const layout = await stage.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const shown = [...el.children].filter(card => Number(card.style.opacity) > .1);
        const center = el.querySelector('.editorial-card:not([inert])').getBoundingClientRect();
        return {count: shown.length, overflow: document.documentElement.scrollWidth - innerWidth,
          center: Math.abs(center.x + center.width / 2 - (rect.left + rect.width / 2)),
          allInFrame: shown.every(card => {
            const box = card.getBoundingClientRect();
            return Math.min(box.right, rect.right) - Math.max(box.left, rect.left) > 10;
          })};
      });
      assert(layout.count === 3 && layout.center < 2 && layout.allInFrame && layout.overflow === 0, JSON.stringify(layout));
      await gallery.locator('.portrait-next').click();
    }
    await selected(0);
    await page.keyboard.press('ArrowLeft');
    await selected(4);
    await active.click();
    await expect(page.locator('#lightbox-title')).toHaveText(titles[4]);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#lightbox-title')).toHaveText(titles[0]);
    await page.keyboard.press('Escape');
    await expect(active).toBeFocused();
    await dots.nth(2).click();
    await selected(2);
    const box = await cards.nth(2).boundingBox();
    const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      for (const [type, dx] of [['touchStart', 0], ['touchMove', -25], ['touchMove', -85], ['touchEnd', 0]]) {
        await session.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: x + dx, y}]});
      }
      await session.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 85, y + 3, {steps: 7});
      await page.mouse.up();
    }
    await selected(3);
    await expect(page.locator('#lightbox')).toBeHidden();

    await play.click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(1600);
    await gallery.locator('.portrait-next').click();
    const progress = gallery.locator('.portrait-progress i');
    assert(await progress.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a < .25), 'Manual navigation restarts the countdown');
    await page.mouse.move(0, 0);
    await selected(4);
    await active.click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(3600);
    await selected(4);
    await page.keyboard.press('Escape');
    await selected(0);
    if (!mobile) {
      await stage.hover();
      const before = await gallery.locator('.portrait-progress i').evaluate(el => el.style.transform);
      await page.waitForTimeout(3600);
      assert.equal(await gallery.locator('.portrait-progress i').evaluate(el => el.style.transform), before);
      await page.mouse.move(0, 0);
      await selected(1);
    }
    await play.click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(3700);
    await selected(mobile ? 0 : 1);
    await page.emulateMedia({reducedMotion: 'reduce'});
    await gallery.locator('.portrait-prev').click();
    await selected(mobile ? 4 : 0);
    await expect(play).toHaveAttribute('data-paused', 'true');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + 'px passed portrait framing, circular navigation, captions, gestures, lightbox, autoplay and reduced motion');
  }
} finally {
  await browser.close();
}
