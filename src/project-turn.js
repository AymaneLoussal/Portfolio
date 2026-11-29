(() => {
  const ENABLE_PROJECT_TURN = true;
  if (!ENABLE_PROJECT_TURN) return;

  const section = document.querySelector('#projects-scroll');
  const stage = section.querySelector('#projects-stage');
  const slides = [...section.querySelectorAll('.project-slide')];
  const pagination = section.querySelector('.project-pagination');
  const segments = [...pagination.querySelectorAll('button')];
  const counter = pagination.querySelector('.project-count');
  const dialog = document.querySelector('#project-dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const pad = number => String(number).padStart(2, '0');
  const last = slides.length - 1;
  let enabled = false;
  let frame = 0;
  let resizeFrame = 0;
  let active = -1;
  let previous = -1;
  let readingProgress = null;
  let travel = 0;
  let width = 0;
  let height = 0;

  // Independent of the deck, including when short screens use the unpinned list.
  const viewport = document.createElement('div');
  viewport.className = 'project-viewport';
  viewport.setAttribute('aria-hidden', 'true');
  section.prepend(viewport);

  function draw() {
    frame = 0;
    const bounds = section.getBoundingClientRect();
    const offset = -bounds.top;
    if (!enabled) {
      // Short landscape windows use the original list. Track the same reading
      // position there so rotating back restores the appropriate page turn.
      readingProgress = null;
      if (last > 0 && offset >= 0 && bounds.bottom > 0) {
        const next = slides.findIndex(slide => slide.getBoundingClientRect().top > 0);
        readingProgress = 1;
        if (next > 0) {
          const top = slides[next - 1].getBoundingClientRect().top;
          const span = slides[next].getBoundingClientRect().top - top;
          readingProgress = (next - 1 + clamp(-top / span)) / last;
        }
      }
      return;
    }
    const progress = clamp(offset / travel);
    readingProgress = offset >= -.5 && offset <= travel + .5 ? progress : null;
    if (progress === previous) return;
    previous = progress;
    const position = progress * last;
    const current = Math.round(position);
    slides.forEach((slide, i) => {
      const t = position - i;
      const leaving = clamp(t);
      const approach = clamp(1 + t);
      slide.style.visibility = t >= 1 || t < -1 ? 'hidden' : 'visible';
      slide.style.transform = t > 0
        ? `rotateY(${-105 * leaving}deg)`
        : `scale(${0.92 + 0.08 * approach})`;
      slide.style.filter = `brightness(${t > 0 ? 1 - .5 * leaving : .55 + .45 * approach})`;
    });
    if (current !== active) {
      const moveFocus = active >= 0 && slides[active].contains(document.activeElement);
      slides.forEach((slide, i) => { slide.inert = i !== current; });
      segments.forEach((button, i) => {
        if (i === current) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      counter.textContent = pad(current + 1) + ' / ' + pad(slides.length);
      if (moveFocus) segments[current].focus({preventScroll:true});
      active = current;
    }
    pagination.style.setProperty('--project-progress', progress);
  }
  function schedule() {
    if (!frame && !dialog.open) frame = requestAnimationFrame(draw);
  }
  function fitsStage() {
    return slides.every(slide => {
      const style = getComputedStyle(slide);
      const available = height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      return [...slide.children].reduce((sum, child) => sum + child.offsetHeight, 0) <= available + 1;
    });
  }

  function scrollToOffset(offset, immediate) {
    const top = scrollY + section.getBoundingClientRect().top + offset;
    if (window.portfolioMotion?.scrollTo) window.portfolioMotion.scrollTo(top, immediate);
    else window.scrollTo({top, behavior: immediate ? 'instant' : 'smooth'});
  }

  function configure(force = false) {
    const nextWidth = viewport.clientWidth;
    const nextHeight = viewport.clientHeight;
    if (!force && width === nextWidth) {
      // svh normally filters browser chrome. Some mobile WebViews still resize
      // their layout viewport for each toolbar step. Compare to the accepted
      // height so multiple steps in a genuine window resize can accumulate.
      const tolerance = touch.matches ? height * .18 : 0;
      if (Math.abs(nextHeight - height) <= tolerance) return;
    }
    const saved = readingProgress;
    width = nextWidth;
    height = nextHeight;
    section.style.setProperty('--project-viewport', height + 'px');
    const candidate = !reduced.matches && last > 0;
    section.classList.toggle('turn-enabled', candidate);
    const fits = candidate && fitsStage();
    section.classList.toggle('turn-enabled', fits);
    pagination.hidden = !fits;
    if (enabled && !fits) {
      slides.forEach(slide => {
        slide.inert = false;
        for (const property of ['transform', 'filter', 'visibility']) slide.style.removeProperty(property);
      });
      active = previous = -1;
    }
    enabled = fits;
    if (enabled) {
      travel = section.offsetHeight - stage.offsetHeight;
      if (saved !== null) scrollToOffset(saved * travel, true);
    } else if (saved !== null) {
      const position = saved * last;
      const index = Math.min(Math.floor(position), last - 1);
      const top = slides[index].offsetTop;
      scrollToOffset(top + (position - index) * (slides[index + 1].offsetTop - top), true);
    }
    draw();
  }

  function goTo(index) {
    if (!enabled || dialog.open) return;
    scrollToOffset(index / last * travel, false);
  }
  segments.forEach((button, i) => button.addEventListener('click', () => goTo(i)));

  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      configure();
    });
  });
  window.addEventListener('pageshow', schedule);
  reduced.addEventListener('change', () => configure(true));
  let layoutLanguage = document.documentElement.lang;
  document.addEventListener('portfolio:language', ({detail}) => {
    if (detail === layoutLanguage) return;
    layoutLanguage = detail;
    requestAnimationFrame(() => configure(true));
  });
  dialog.addEventListener('close', schedule);
  section.style.setProperty('--project-count', slides.length);
  slides.forEach((slide, i) => slide.style.setProperty('--project-layer', slides.length - i));
  configure();
})();
