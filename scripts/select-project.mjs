export async function selectProject(page, id) {
  const section = page.locator('#projects-scroll');
  const target = section.locator(`[data-project="${id}"]`);
  if (await section.evaluate(el => el.classList.contains('turn-enabled'))) {
    await section.locator(`[data-show-project="${id}"]`).click();
    await page.waitForFunction(key => {
      const section = document.querySelector('#projects-scroll');
      const slides = [...section.querySelectorAll('.project-slide')];
      const index = slides.findIndex(slide => slide.dataset.project === key);
      const rect = section.getBoundingClientRect();
      const travel = rect.height - section.querySelector('#projects-stage').offsetHeight;
      return !document.documentElement.classList.contains('lenis-smooth') &&
        Math.abs(rect.top + index * travel / (slides.length - 1)) < 2;
    }, id);
  }
  return target;
}
