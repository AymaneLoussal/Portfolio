(() => {
  'use strict';
  const intro = document.querySelector('.intro');
  if (!intro) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const options = {signal: controller.signal};
  const timers = new Set(), animations = new Set();
  let entered = false, ended = false, previousOverflow = document.documentElement.style.overflow;
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!ended) fn(); }, ms); timers.add(id); };
  const cue = (el, frames, duration, delay = 0) => {
    const a = el.animate(frames, {duration, delay, fill:'both', easing:'cubic-bezier(.22,.8,.2,1)'});
    animations.add(a); return a;
  };
  const siblings = new Map();
  function lock() {
    document.documentElement.style.overflow = 'hidden';
    for (const el of document.body.children) {
      if (el !== intro && !['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName)) {
        siblings.set(el, el.inert); el.inert = true;
      }
    }
  }
  function finish() {
    if (ended) return;
    ended = true; controller.abort();
    timers.forEach(clearTimeout); animations.forEach(a => a.cancel());
    document.documentElement.style.overflow = previousOverflow;
    siblings.forEach((value, el) => { el.inert = value; });
    const hadFocus = intro.contains(document.activeElement) && document.activeElement !== intro;
    intro.remove();
    document.dispatchEvent(new Event('portfolio:hero-reveal'));
    document.dispatchEvent(new Event('portfolio:intro-end'));
    if (hadFocus) document.querySelector('.brand')?.focus({preventScroll:true});
  }
  function fade(ms = 600) { if (ended) return; cue(intro,[{opacity:1},{opacity:0}],ms); later(finish,ms); }
  function scramble(el, text, ms) {
    const start = performance.now(), alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    function tick() {
      const p = Math.min(1,(performance.now()-start)/ms);
      el.textContent = Array.from(text,(c,i)=>c===' '||i<Math.floor(text.length*p)?c:alphabet[Math.floor(Math.random()*26)]).join('');
      if (p < 1) later(tick,45); else el.textContent=text;
    }
    tick();
  }
  // The film (runway, football, backflip, desk, into the laptop) is the entrance and starts by itself. Browsers only allow that without sound.
  let seen = false;
  try { seen = sessionStorage.getItem('portfolio-film-v12-intro') === 'seen'; } catch {}
  const wanted = !seen && !location.hash && !reduced.matches;
  if (!wanted) {
    intro.style.display = 'none';
    document.addEventListener('DOMContentLoaded',finish,{once:true});
    return;
  }
  const mobile = matchMedia('(max-width:767px) and (orientation:portrait)').matches;
  const file = 'assets/film/entrance';
  const film = document.createElement('video');
  film.muted = true; film.playsInline = true; film.preload = 'auto'; film.tabIndex = -1; film.setAttribute('aria-hidden','true');
  film.poster = file+'-start'+(mobile?'-mobile':'')+'.webp';
  film.src = file+(mobile?'-mobile':'')+'.mp4';
  intro.className = 'intro film-opening';
  intro.removeAttribute('aria-hidden');
  intro.setAttribute('role','dialog');
  intro.setAttribute('aria-modal','true');
  intro.setAttribute('aria-label','Portfolio opening');
  intro.tabIndex = -1;
  intro.innerHTML = '<div class="film-stage"></div><div class="film-name" aria-hidden="true"><span data-first></span><span data-last></span></div><p class="film-line film-line--left" aria-hidden="true">THREE WORLDS.</p><p class="film-line film-line--right" aria-hidden="true">ONE IDENTITY.</p><button id="skip-intro" type="button">Skip intro ↗</button>';
  const q = s => intro.querySelector(s);
  q('.film-stage').append(film);
  function start() {
    if (entered || ended) return;
    entered = true;
    lock(); intro.focus({preventScroll:true});
    intro.addEventListener('click',finish,options);
    let running = false;
    // Slow or blocked video never holds the visitor at the door.
    const stalled = setTimeout(()=>{if(!running)fade();},6000); timers.add(stalled);
    film.addEventListener('error',()=>fade(250),options);
    film.addEventListener('playing',()=>{
      if(running) return;
      running=true; clearTimeout(stalled);
      try { sessionStorage.setItem('portfolio-film-v12-intro','seen'); } catch {}
      later(()=>scramble(q('[data-first]'),'AYMANE',800),900);
      later(()=>scramble(q('[data-last]'),'LOUSSAL',900),1500);
      cue(q('.film-name'),[{opacity:1},{opacity:0,transform:'translateY(-18px)'}],450,3700);
    },options);
    let lines = false;
    film.addEventListener('timeupdate',()=>{
      if (lines || film.currentTime < 21.5) return;
      lines = true;
      // Third outfit revealed: he stands in the hoodie, just before he turns to the desk.
      cue(q('.film-line--left'),[{opacity:0,transform:'translateX(-24px)',offset:0},{opacity:1,transform:'none',offset:.22},{opacity:1,transform:'none',offset:.84},{opacity:0,transform:'none',offset:1}],2700);
      cue(q('.film-line--right'),[{opacity:0,transform:'translateX(24px)',offset:0},{opacity:1,transform:'none',offset:.25},{opacity:1,transform:'none',offset:.8},{opacity:0,transform:'none',offset:1}],2300,400);
    },options);
    // The film ends inside the laptop screen on the page's own background, so the switch cannot be seen.
    film.addEventListener('ended',()=>{intro.classList.add('film-done');document.dispatchEvent(new Event('portfolio:hero-reveal'));fade(650);},options);
    film.play().catch(()=>fade(250));
  }
  // Opened in a background tab: wait until the visitor is looking.
  document.addEventListener('DOMContentLoaded',()=>{
    if(!document.hidden) start();
    else document.addEventListener('visibilitychange',()=>{if(!document.hidden)start();},options);
  },{once:true,...options});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && entered) finish();
    if(e.key==='Tab' && entered && !ended){e.preventDefault();intro.querySelector('button')?.focus({preventScroll:true});}
  },options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&entered)finish();},options);
  reduced.addEventListener('change',()=>{if(entered)finish();},options);
  addEventListener('pagehide',finish,options);
})();
