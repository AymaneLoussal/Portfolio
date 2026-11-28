(() => {
  const ENABLE_PROJECT_TURN = true;
  if (!ENABLE_PROJECT_TURN) return;

  const section = document.querySelector('#projects-scroll');
  const slides = [...section.querySelectorAll('.project-slide')];
  const pagination = section.querySelector('.project-pagination');
  const segments = [...pagination.querySelectorAll('button')];
  const counter = pagination.querySelector('.project-count');
  const dialog = document.querySelector('#project-dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const pad = number => String(number).padStart(2, '0');
  const last = slides.length - 1;
  let enabled = false;
  let frame = 0;
  let active = -1;
  let previous = -1;

  function draw() {
    frame = 0;
    if (!enabled || dialog.open) return;
    const rect = section.getBoundingClientRect();
    const progress = clamp(-rect.top / (rect.height - innerHeight));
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
    if (enabled && !frame && !dialog.open) frame = requestAnimationFrame(draw);
  }
  function configure() {
    section.style.setProperty('--project-count', slides.length);
    section.style.setProperty('--project-viewport', innerHeight + 'px');
    enabled = !reduced.matches && last > 0;
    section.classList.toggle('turn-enabled', enabled);
    if (enabled) {
      // Keep every action reachable at high zoom or on a short landscape screen.
      enabled = slides.every(slide => {
        const style = getComputedStyle(slide);
        const available = slide.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        return [...slide.children].reduce((sum, child) => sum + child.offsetHeight, 0) <= available + 1;
      });
    }
    section.classList.toggle('turn-enabled', enabled);
    pagination.hidden = !enabled;
    active = previous = -1;
    slides.forEach((slide, i) => {
      slide.inert = false;
      slide.style.removeProperty('transform');
      slide.style.removeProperty('filter');
      slide.style.removeProperty('visibility');
      slide.style.zIndex = enabled ? String(slides.length - i) : '';
    });
    draw();
  }

  function goTo(index) {
    if (!enabled || dialog.open) return;
    const rect = section.getBoundingClientRect();
    window.scrollTo({top:scrollY + rect.top + index / last * (rect.height - innerHeight), behavior:'smooth'});
  }
  segments.forEach((button, i) => button.addEventListener('click', () => goTo(i)));

  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', configure);
  window.addEventListener('pageshow', configure);
  reduced.addEventListener('change', configure);
  dialog.addEventListener('close', schedule);
  document.fonts.ready.then(configure);
  section.querySelectorAll('img').forEach(image => image.addEventListener('load', configure, {once:true}));
  configure();
})();
