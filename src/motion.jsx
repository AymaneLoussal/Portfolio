import {setupCV} from './cv.mjs';
import {setupPortraitCarousel} from './portrait-carousel.mjs';
import {createRoot} from 'react-dom/client';
import {useEffect, useState} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import SpotlightCard from './components/react-bits/SpotlightCard';
import ShinyText from './components/react-bits/ShinyText';
import './motion.css';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ignoreMobileResize:true});
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const roots = [];

function Signature() {
  const [reduced, setReduced] = useState(preference.matches);
  useEffect(() => {
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  return <ShinyText text="THREE WORLDS. ONE IDENTITY." color="#9ba1ae" shineColor="#e0eaff" speed={3} delay={2} disabled={reduced} />;
}

const signature = document.querySelector('[data-react-signature]');
if (signature) {
  const root = createRoot(signature);
  root.render(<Signature />);
  roots.push(root);
}
document.querySelectorAll('.hero-gateways > a').forEach((link, index) => {
  const name = link.querySelector('strong').textContent;
  const description = link.lastElementChild.firstChild.textContent;
  const root = createRoot(link);
  root.render(<SpotlightCard className="world-spotlight" spotlightColor={['#9db9ff', '#e6c9a4', '#b4d99c'][index]} intensity={0.15} borderGlow={0.4} proximity={35}>
    <span className="mono">WORLD 0{index + 1}</span>
    <strong>{name}</strong>
    <span className="gateway-caption">{description}<i aria-hidden="true">↗</i></span>
  </SpotlightCard>);
  roots.push(root);
});

const progress = document.createElement('div');
progress.className = 'reading-progress';
progress.setAttribute('aria-hidden', 'true');
document.body.append(progress);
const media = gsap.matchMedia();
let lenis;
window.portfolioMotion = {
  stop() { lenis?.stop(); },
  start() { if (!document.querySelector('dialog[open]')) lenis?.start(); },
  scrollTo(top, immediate, duration) {
    if (!lenis) return window.scrollTo({top, behavior: immediate ? 'instant' : 'smooth'});
    if (immediate) lenis.resize();
    lenis.scrollTo(top, {immediate, force: immediate, ...(duration ? {duration, easing: t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2} : {})});
  }
};

media.add('(prefers-reduced-motion: no-preference)', () => {
  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    syncTouch: false,
    prevent: node => node.closest('dialog, #mobile-menu-drawer')
  });
  document.documentElement.classList.add('motion-ready');
  lenis.on('scroll', ScrollTrigger.update);
  const tick = time => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);

  gsap.utils.toArray('.dev-heading h2, .editorial-heading h2, .football-heading h2, .contact h2').forEach(heading => {
    gsap.from(heading, {y: 38, opacity: 0.3, duration: 1.1, ease: 'power3.out',
      scrollTrigger: {trigger: heading, start: 'top 92%', once: true}});
  });
  gsap.utils.toArray('.contact-paths').forEach((element) => {
    gsap.from(element, {y: 32, opacity: 0.25, duration: 0.85, ease: 'power2.out',
      scrollTrigger: {trigger: element, start: 'top 96%', once: true}});
  });
  // Plates swing up out of the floor and settle, like set pieces being put in place.
  gsap.utils.toArray('.hero-gateways, .experience, .toolkit, .portrait-panel, .modeling-booking, .athlete-profile, .position-copy, .pitch, .cv-showcase .stage, .contact-bottom').forEach(plate => {
    gsap.fromTo(plate, {rotationX: 34, y: 90, z: -160, opacity: .2, transformPerspective: 1300, transformOrigin: '50% 100%'},
      {rotationX: 0, y: 0, z: 0, opacity: 1, ease: 'power2.out', clearProps: 'transform',
        scrollTrigger: {trigger: plate, start: 'top 98%', end: 'top 66%', scrub: .5}});
  });
  gsap.utils.toArray('.football-frame, .transition-editorial img').forEach(frame => {
    gsap.fromTo(frame, {rotationY: -26}, {rotationY: 10, ease: 'none', transformPerspective: 1100,
      scrollTrigger: {trigger: frame, start: 'top bottom', end: 'bottom top', scrub: .6}});
  });
  // Bricks lean towards the pointer.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelectorAll('.contact-path, .hero-gateways > a').forEach(card => {
    const lean = {transformPerspective: 800, duration: .45, ease: 'power2.out'};
    card.addEventListener('pointermove', event => {
      const box = card.getBoundingClientRect();
      gsap.to(card, {...lean, rotationY: ((event.clientX - box.left) / box.width - .5) * 18, rotationX: (.5 - (event.clientY - box.top) / box.height) * 16, z: 24});
    });
    card.addEventListener('pointerleave', () => gsap.to(card, {...lean, duration: .8, rotationX: 0, rotationY: 0, z: 0}));
  });
  gsap.fromTo(progress, {scaleX: 0}, {scaleX: 1, ease: 'none',
    scrollTrigger: {start: 0, end: 'max', scrub: true}});

  const onAnchor = event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.classList.contains('skip-link')) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    history.pushState(null, '', link.hash);
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 100;
    // Read the actual position after responsive reflow, rather than an in-flight scroll value.
    const story = document.getElementById('story');
    const destination = target.id === 'home' ? (story ? story.offsetTop + story.offsetHeight : 0) : target.getBoundingClientRect().top + scrollY - padding;
    lenis.scrollTo(destination, {onComplete: () => {
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
      }
      target.focus({preventScroll: true});
    }});
  };
  document.addEventListener('click', onAnchor);
  const syncDialogs = () => document.querySelector('dialog[open]') || document.documentElement.classList.contains('story-locked') ? lenis.stop() : lenis.start();
  const dialogs = new MutationObserver(syncDialogs);
  document.querySelectorAll('dialog').forEach(dialog => dialogs.observe(dialog, {attributes: true, attributeFilter: ['open']}));
  syncDialogs();
  return () => {
    dialogs.disconnect();
    document.removeEventListener('click', onAnchor);
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = undefined;
    document.documentElement.classList.remove('motion-ready');
  };
});

let heroStarted = false;
function revealHero() {
  if (heroStarted) return;
  heroStarted = true;
  document.fonts.ready.then(() => {
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const stage = document.querySelector('.name-stage');
      const track = stage.querySelector('.name-track');
      const pause = stage.querySelector('button');
      const controller = new AbortController();
      const options = {signal: controller.signal};
      let visible = true;
      let paused = false;
      let revealed = false;
      const loop = gsap.fromTo(track, {xPercent: -100 / 3}, {xPercent: 0, duration: 32, repeat: -1, ease: 'none', paused: true});
      const spin = gsap.to('.name-mark', {rotation: '+=360', duration: 22, repeat: -1, ease: 'none', paused: true});
      const sync = () => [loop, spin].forEach(tween => tween.paused(paused || !visible || !revealed));
      const split = SplitText.create(track.querySelectorAll('.name-word'), {type: 'chars', aria: 'none'});
      const reveal = gsap.from(split.chars, {yPercent: 45, opacity: 0, stagger: .018, duration: .7, ease: 'power3.out', onComplete() {
        split.revert();
        revealed = true;
        sync();
      }});
      const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
      observer.observe(stage);
      const speed = gsap.quickTo(loop, 'timeScale', {duration: .45});
      ScrollTrigger.create({trigger: stage, start: 'top bottom', end: 'bottom top', onUpdate(self) {
        if (!paused && revealed) speed(1 + Math.min(Math.abs(self.getVelocity()) / 2200, .65));
      }});
      const settle = () => { if (!paused) speed(1); };
      ScrollTrigger.addEventListener('scrollEnd', settle);
      pause.hidden = false;
      pause.addEventListener('click', () => {
        paused = !paused;
        speed.tween.pause();
        loop.timeScale(1);
        if (!revealed) reveal.progress(1);
        sync();
        pause.textContent = paused ? 'Resume motion' : 'Pause motion';
      }, options);
      track.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const word = event.target.closest('.surname');
        if (!word) return;
        const box = word.getBoundingClientRect();
        word.style.setProperty('--fill', Math.max(0, Math.min(100, 100 * (event.clientX - box.left) / box.width)) + '%');
      }, options);
      track.addEventListener('pointerout', event => {
        const word = event.target.closest('.surname');
        if (word && !word.contains(event.relatedTarget)) word.style.removeProperty('--fill');
      }, options);
      return () => {
        controller.abort();
        observer.disconnect();
        ScrollTrigger.removeEventListener('scrollEnd', settle);
        if (!revealed) split.revert();
        pause.hidden = true;
        pause.textContent = 'Pause motion';
        track.querySelectorAll('.surname').forEach(word => word.style.removeProperty('--fill'));
      };
    });
  });
}
document.addEventListener('portfolio:hero-reveal', revealHero, {once: true});
document.addEventListener('portfolio:intro-end', revealHero, {once: true});
addEventListener('DOMContentLoaded', () => {if (!document.documentElement.classList.contains('story-on')) revealHero();});
document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh(), {once: true});
addEventListener('pagehide', event => {
  if (event.persisted) return;
  media.revert();
  roots.forEach(root => root.unmount());
});

const techTabs = Array.from(document.querySelectorAll('.tech-tabs [role=tab]'));
function selectTechnology(tab) {
  for (const item of techTabs) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    panel.hidden = !active;
    if (active && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(panel, {opacity: .65, y: 4}, {opacity: 1, y: 0, duration: .22, overwrite: true, clearProps: 'transform,opacity'});
    }
  }
}
techTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTechnology(tab));
  tab.addEventListener('keydown', event => {
    const targets = {Home: 0, End: techTabs.length - 1, ArrowLeft: (index + techTabs.length - 1) % techTabs.length, ArrowRight: (index + 1) % techTabs.length};
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = techTabs[targets[event.key]];
    next.focus();
    selectTechnology(next);
  });
});

setupCV();
setupPortraitCarousel();
