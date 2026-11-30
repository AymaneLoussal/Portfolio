import gsap from 'gsap';
import './portrait-carousel.css';

export function setupPortraitCarousel() {
  const root = document.querySelector('.portrait-carousel');
  if (!root) return;
  const stage = root.querySelector('.portrait-stage');
  const cards = [...stage.querySelectorAll('[data-gallery]')];
  const photos = cards.map(card => card.querySelector('img'));
  const dots = [...root.querySelectorAll('[data-photo]')];
  const captions = [...root.querySelectorAll('.portrait-caption')];
  const count = root.querySelector('.portrait-count');
  const play = root.querySelector('.portrait-play');
  const info = root.querySelector('.portrait-info');
  const lightbox = document.querySelector('#lightbox');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const options = {signal: controller.signal};
  const length = cards.length;
  if (length < 2) return;

  const wrap = gsap.utils.wrap(0, length);
  const distance = gsap.utils.wrap(-length / 2, length / 2);
  const position = {value: 0};
  let target = 0, active = 0, widths = [], heights = [];
  let glide, captionMotion, pointer;
  let hovered = false, paused = reduced.matches;
  let suppressClick = false;

  // The two rear slots cross the seam at zero opacity, including during a drag.
  function render() {
    const base = Math.floor(position.value);
    const fraction = position.value - base;
    const first = wrap(base), next = wrap(base + 1);
    const centerWidth = gsap.utils.interpolate(widths[first], widths[next], fraction);
    const centerHeight = gsap.utils.interpolate(heights[first], heights[next], fraction);
    cards.forEach((card, i) => {
      const offset = distance(i - position.value);
      const depth = Math.abs(offset);
      const side = Math.min(depth, 1);
      // Keep a landscape neighbor behind a portrait, and vice versa.
      const sideScale = Math.min(.78, .88 * centerWidth / widths[i], .78 * centerHeight / heights[i]);
      const scale = 1 - side * (1 - sideScale);
      const x = offset * (centerWidth * .47 + widths[i] * sideScale * .45);
      const opacity = depth <= 1 ? 1 - side * .41 : Math.max(0, .59 * (2 - depth));
      const tilt = reduced.matches ? 0 : -8 * Math.sign(offset) * side;
      card.style.transform = `perspective(1050px) translate3d(${x}px,0,0) rotateY(${tilt}deg) scale(${scale})`;
      card.style.opacity = opacity;
      card.style.zIndex = Math.round(100 - depth * 30);
      photos[i].style.transform = reduced.matches ? '' : `translate3d(${-offset * 1.5}%,0,0) scale(${1 + depth * .035})`;
    });
  }

  root.classList.add('is-ready');
  root.querySelector('.portrait-panel').hidden = false;
  function measure() {
    widths = cards.map(card => card.offsetWidth);
    heights = cards.map(card => card.offsetHeight);
    render();
  }
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(stage);

  const bounds = root.getBoundingClientRect();
  let visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
  const clock = gsap.fromTo(root.querySelector('.portrait-progress i'), {scaleX: 0}, {
    scaleX: 1, duration: 3.5, ease: 'none', paused: true, onComplete: () => navigate(target + 1)
  });
  function syncClock() {
    clock.paused(paused || hovered || !visible || !!pointer || document.hidden || lightbox.open);
    info.setAttribute('aria-live', clock.paused() ? 'polite' : 'off');
  }
  function resetClock() {
    clock.pause(0);
    syncClock();
  }
  function updatePlay() {
    play.dataset.paused = String(paused);
    play.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    syncClock();
  }
  function select(index, animate) {
    const previous = active;
    active = index;
    const followFocus = cards.includes(document.activeElement);
    cards.forEach((card, i) => {
      card.inert = i !== active;
      dots[i].setAttribute('aria-current', String(i === active));
    });
    if (followFocus) cards[active].focus({preventScroll: true});
    count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(length).padStart(2, '0');
    captionMotion?.kill();
    captions.forEach((caption, i) => {
      caption.hidden = i !== active && !(animate && i === previous);
    });
    const next = captions[active];
    if (animate && previous !== active) {
      const old = captions[previous];
      captionMotion = gsap.timeline()
        .to(old, {opacity: 0, y: -5, duration: .16, onComplete: () => { old.hidden = true; }})
        .fromTo(next, {opacity: 0, y: 10}, {opacity: 1, y: 0, duration: .55, ease: 'power3.out'}, .16);
    } else {
      gsap.set(next, {opacity: 1, y: 0});
    }
  }
  function navigate(next) {
    target = next;
    glide?.kill();
    select(wrap(target), !reduced.matches);
    if (reduced.matches) {
      position.value = target;
      render();
    } else {
      glide = gsap.to(position, {value: target, duration: .9, ease: 'power4.out', onUpdate: render});
    }
    resetClock();
  }
  select(0, false);
  updatePlay();
  root.querySelector('.portrait-prev').addEventListener('click', () => navigate(target - 1), options);
  root.querySelector('.portrait-next').addEventListener('click', () => navigate(target + 1), options);
  dots.forEach((dot, i) => dot.addEventListener('click', () => navigate(target + distance(i - active)), options));
  play.addEventListener('click', () => { paused = !paused; updatePlay(); }, options);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    if (!root.contains(event.target) && !(visible && event.target === document.body)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigate(target + (event.key === 'ArrowRight' ? 1 : -1));
  }, options);

  // Scrolling under a stationary cursor fires pointerenter without a mouse move.
  root.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && !hovered) { hovered = true; syncClock(); }
  }, options);
  root.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') { hovered = false; syncClock(); }
  }, options);
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY, start: position.value, dragging: false};
    suppressClick = false;
    syncClock();
  }, options);
  window.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    if (!pointer.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - pointer.y)) return;
      glide?.kill();
      stage.setPointerCapture(event.pointerId);
      pointer.start = position.value;
      pointer.dragging = true;
      suppressClick = true;
      root.classList.add('is-dragging');
    }
    if (!reduced.matches) {
      position.value = pointer.start - gsap.utils.clamp(-1, 1, dx / widths[active]);
      render();
    }
  }, options);
  function release(event) {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const advance = pointer.dragging && event.type === 'pointerup' && Math.abs(dx) > Math.min(55, widths[active] * .15);
    const dragged = pointer.dragging;
    pointer = null;
    root.classList.remove('is-dragging');
    if (dragged) navigate(target + (advance ? -Math.sign(dx) : 0));
    else resetClock();
  }
  window.addEventListener('pointerup', release, options);
  window.addEventListener('pointercancel', release, options);
  stage.addEventListener('click', event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }
  }, {capture: true, signal: controller.signal});

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncClock();
  });
  visibility.observe(root);
  const viewer = new MutationObserver(syncClock);
  viewer.observe(lightbox, {attributes: true, attributeFilter: ['open']});
  document.addEventListener('visibilitychange', syncClock, options);
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    navigate(target);
    updatePlay();
  }, options);
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    controller.abort();
    resize.disconnect();
    visibility.disconnect();
    viewer.disconnect();
    clock.kill();
    glide?.kill();
    captionMotion?.kill();
  }, options);
}
