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
    intro.remove();
    document.dispatchEvent(new Event('portfolio:hero-reveal'));
    document.dispatchEvent(new Event('portfolio:intro-end'));
    document.querySelector('.brand')?.focus({preventScroll:true});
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
  intro.className = 'intro entry-gate';
  intro.removeAttribute('aria-hidden');
  intro.setAttribute('role','dialog');
  intro.setAttribute('aria-modal','true');
  intro.setAttribute('aria-label','Enter portfolio');
  // The film (runway, then football) is the entrance. Load it while the visitor is still on the gate.
  let seen = false;
  try { seen = sessionStorage.getItem('portfolio-film-v9-intro') === 'seen'; } catch {}
  const mobile = matchMedia('(max-width:767px) and (orientation:portrait)').matches;
  const file = 'assets/film/entrance';
  const film = document.createElement('video');
  const wanted = !seen && !location.hash && !reduced.matches;
  film.muted = true; film.playsInline = true; film.setAttribute('aria-hidden','true'); film.tabIndex = -1;
  film.poster = file+'-start'+(mobile?'-mobile':'')+'.webp';
  if (wanted) { film.preload = 'auto'; film.src = file+(mobile?'-mobile':'')+'.mp4'; }
  intro.innerHTML = '<div class="entry-content"><p class="mono">AYMANE LOUSSAL / 2026</p><strong>THREE WORLDS.<br>ONE IDENTITY.</strong><button id="portfolio-enter" type="button"><span aria-hidden="true">◖))</span> Enter</button><small>with sound · headphones recommended</small></div>';
  const stage = document.createElement('div');
  stage.className = 'film-stage'; stage.append(film); intro.prepend(stage);
  document.addEventListener('DOMContentLoaded',()=>{ if(!ended) {lock(); intro.querySelector('button')?.focus({preventScroll:true});} },{once:true,...options});
  intro.querySelector('button').addEventListener('click',event=>{
    event.stopPropagation();
    if(entered) return;
    entered=true;
    window.portfolioSound?.enter();
    if(!wanted) { fade(reduced.matches?1000:250); return; }
    intro.className='intro film-opening';
    intro.setAttribute('aria-label','Portfolio opening');
    intro.querySelector('.entry-content').remove();
    intro.insertAdjacentHTML('beforeend','<div class="film-name" aria-hidden="true"><span data-first></span><span data-last></span></div><p class="film-line film-line--left" aria-hidden="true">THREE WORLDS.</p><p class="film-line film-line--right" aria-hidden="true">ONE IDENTITY.</p><button id="skip-intro" type="button">Skip intro ↗</button>');
    const q=s=>intro.querySelector(s);
    q('#skip-intro').focus({preventScroll:true});
    intro.addEventListener('click',finish,options);
    let running=false;
    // Slow or blocked video never holds the visitor at the door.
    const stalled=setTimeout(()=>{if(!running)fade();},4000); timers.add(stalled);
    film.addEventListener('error',()=>fade(250),options);
    film.addEventListener('playing',()=>{
      if(running) return;
      running=true; clearTimeout(stalled);
      try { sessionStorage.setItem('portfolio-film-v9-intro','seen'); } catch {}
      later(()=>scramble(q('[data-first]'),'AYMANE',800),900);
      later(()=>scramble(q('[data-last]'),'LOUSSAL',900),1500);
      cue(q('.film-name'),[{opacity:1},{opacity:0,transform:'translateY(-18px)'}],450,3700);
      cue(q('.film-line--left'),[{opacity:0,transform:'translateX(-24px)'},{opacity:1,transform:'none'}],600,15900);
      cue(q('.film-line--right'),[{opacity:0,transform:'translateX(24px)'},{opacity:1,transform:'none'}],600,16450);
      // One footstep click per landing foot.
      for(const t of [.21,.75,1.29,1.83,2.38,2.92,3.46,4.04,4.67,5.46]) later(()=>window.portfolioSound?.play('tick'),t*1000);
      // One tap per ball touch: ground, feet, knee, head, sole. Film frame f of the football scene is at 7.33 + (f-2)/24.
      for(const f of [38,52,67,82,97,112,126,144,162,178,205,216,228]) later(()=>window.portfolioSound?.play('tick'),(7.333+(f-2)/24)*1000);
    },options);
    film.addEventListener('ended',()=>later(()=>fade(700),500),options);
    film.play().catch(()=>fade(250));
  },options);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && entered) finish();
    if(e.key==='Tab' && !ended){e.preventDefault();intro.querySelector('button')?.focus({preventScroll:true});}
  },options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&entered)finish();},options);
  reduced.addEventListener('change',()=>{if(entered)finish();},options);
  addEventListener('pagehide',finish,options);
})();
