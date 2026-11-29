(() => {
  'use strict';
  const intro = document.querySelector('.intro');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const options = {signal: events.signal};
  let frame;

  function dismiss() {
    if (!intro.isConnected) return;
    cancelAnimationFrame(frame);
    events.abort();
    const restoreFocus = intro.contains(document.activeElement);
    // Removing this one subtree reveals the original in the same paint.
    intro.remove();
    if (restoreFocus) document.querySelector('.brand')?.focus({preventScroll: true});
    document.dispatchEvent(new Event('portfolio:intro-end'));
  }

  try {
    if (reduced.matches || location.hash || scrollY || sessionStorage.getItem('portfolio-v5-intro')) {
      dismiss();
      return;
    }
    sessionStorage.setItem('portfolio-v5-intro', 'seen');
  } catch {
    dismiss();
    return;
  }

  const skip = intro.querySelector('button');
  intro.classList.add('show');
  intro.removeAttribute('aria-hidden');
  skip.tabIndex = 0;
  skip.addEventListener('click', dismiss, options);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'Tab') dismiss();
  }, options);
  for (const event of ['hashchange', 'scroll', 'pagehide']) {
    window.addEventListener(event, dismiss, {...options, passive: true});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dismiss();
  }, options);
  reduced.addEventListener('change', dismiss, options);

  const name = intro.querySelector('.intro-name');
  const fullName = name.textContent;
  const letters = 'AEFILMNORSTUVXY';
  const entrance = 1450, parked = 2900, landing = 6380, end = 8600;
  const started = performance.now();
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
  const fraction = (value, duration) => Math.max(0, Math.min(1, value / duration));
  let lastScramble = -1;
  let hero, portrait;
  let entryStart = entrance;
  let parkedViewport;
  let revealing = false;

  // All decorative cues share the same clock, including after a long first frame.
  function cue(element, frames, delay, duration) {
    const animation = element.animate(frames, {
      delay, duration, fill: 'both', easing: 'cubic-bezier(.45,0,.2,1)'
    });
    animation.startTime = started;
  }
  cue(name, [{opacity: 1}, {opacity: 0}], 1090, 360);
  const titleDuration = (landing - parked) / 3;
  intro.querySelectorAll('.intro-titles span').forEach((title, index) => {
    cue(title, [
      {opacity: 0, transform: 'translateY(.22em)'},
      {opacity: 1, transform: 'none', offset: .28},
      {opacity: 1, transform: 'none', offset: .75},
      {opacity: 0, transform: 'translateY(-.15em)'}
    ], parked + index * titleDuration, titleDuration);
  });
  cue(intro.querySelector('.intro-backdrop'), [{opacity: 1}, {opacity: 0}], landing, end - landing);
  cue(skip, [{opacity: 1}, {opacity: 0}], end - 450, 450);

  function preparePortrait() {
    hero = document.querySelector('.hero-portrait img');
    if (!hero || !hero.complete || !hero.naturalWidth) return false;
    const style = getComputedStyle(hero);
    portrait = new Image();
    portrait.src = hero.currentSrc || hero.src;
    portrait.alt = '';
    portrait.className = 'intro-portrait';
    portrait.style.border = style.border;
    portrait.style.objectFit = style.objectFit;
    portrait.style.objectPosition = style.objectPosition;
    intro.insertBefore(portrait, name);
    cue(portrait, [{filter: 'grayscale(0)'}, {filter: style.filter}], landing, end - landing);
    return true;
  }

  function positionPortrait(time) {
    const vw = intro.clientWidth, vh = intro.clientHeight;
    if (time >= parked && time < landing) {
      if (parkedViewport?.width === vw && parkedViewport.height === vh) return;
      parkedViewport = {width: vw, height: vh};
    }
    // Last: the rotated bounding box gives the true center. CSS dimensions give
    // the unrotated image box, including its border. Both change at breakpoints.
    const rect = hero.getBoundingClientRect();
    const style = getComputedStyle(hero);
    const width = parseFloat(style.width), height = parseFloat(style.height);
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(hero.closest('.hero-portrait')).transform);
    const angle = Math.atan2(matrix.b, matrix.a);
    portrait.style.width = width + 'px';
    portrait.style.height = height + 'px';
    portrait.style.left = (cx - width / 2) + 'px';
    portrait.style.top = (cy - height / 2) + 'px';

    // First: a full-color print on the left. Invert its offset and size against
    // the live hero box, then play that transform down to the hero's own tilt.
    const printWidth = Math.min(vw * .36, vh * .74 * width / height);
    const parkedX = vw * .245;
    const entry = ease(fraction(time - entryStart, parked - entryStart));
    const firstX = parkedX + (vw + printWidth / 2 + 2 - parkedX) * (1 - entry);
    const progress = ease(fraction(time - landing, end - landing));
    const inverse = 1 - progress;
    const dx = (firstX - cx) * inverse;
    const dy = (vh / 2 - cy) * inverse;
    const scale = 1 + (printWidth / width - 1) * inverse;
    portrait.style.transform = `translate(${dx}px,${dy}px) rotate(${angle * progress}rad) scale(${scale})`;
  }

  function draw(now) {
    const time = now - started;
    const step = Math.min(14, Math.floor(time / 56));
    if (step !== lastScramble) {
      lastScramble = step;
      name.textContent = Array.from(fullName, (letter, i) =>
        letter === ' ' || i < step ? letter : letters[(i * 7 + step * 3) % letters.length]
      ).join('');
    }
    if (time >= entrance) {
      if (!portrait) {
        if (!preparePortrait()) {
          // Keep a short loading allowance inside the existing entrance slot.
          if (time >= parked - 750) return dismiss();
          frame = requestAnimationFrame(draw);
          return;
        }
        entryStart = Math.min(time, parked - 750);
      }
      if (time >= landing && !revealing) {
        revealing = true;
        intro.classList.add('landing');
        document.dispatchEvent(new Event('portfolio:hero-reveal'));
      }
      positionPortrait(time);
    }
    frame = requestAnimationFrame(time >= end ? dismiss : draw);
  }
  draw(started);
})();
