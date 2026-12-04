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
  intro.innerHTML = '<div class="entry-content"><p class="mono">AYMANE LOUSSAL / 2026</p><strong>THREE WORLDS.<br>ONE IDENTITY.</strong><button id="portfolio-enter" type="button"><span aria-hidden="true">◖))</span> Enter</button><small>with sound · headphones recommended</small></div>';
  document.addEventListener('DOMContentLoaded',()=>{ if(!ended) {lock(); intro.querySelector('button')?.focus({preventScroll:true});} },{once:true,...options});
  intro.querySelector('button').addEventListener('click',event=>{
    event.stopPropagation();
    if(entered) return;
    entered=true;
    window.portfolioSound?.enter();
    let seen=false;
    try { seen=sessionStorage.getItem('portfolio-poster-v7-intro')==='seen'; } catch {}
    if(seen || location.hash || reduced.matches) { fade(reduced.matches?1000:250); return; }
    try { sessionStorage.setItem('portfolio-poster-v7-intro','seen'); } catch {}
    intro.className='intro poster-opening';
    intro.setAttribute('aria-label','Portfolio opening');
    intro.innerHTML='<div class="poster-star" aria-hidden="true">✦</div><div class="poster-meta mono">DEVELOPMENT · MODELING · FOOTBALL</div><div class="poster-type" aria-hidden="true"><span data-first></span><span data-last></span></div><div class="poster-tag mono">THREE WORLDS. ONE IDENTITY.<br>2026</div><span class="poster-arrow" aria-hidden="true">↗</span><div class="poster-worlds" aria-hidden="true"><img alt="" class="poster-photo"><div class="poster-world-title"><strong></strong><p></p></div></div><button id="skip-intro" type="button">Skip intro ↗</button>';
    const q=s=>intro.querySelector(s);
    q('#skip-intro').focus({preventScroll:true});
    q('#skip-intro').addEventListener('click',finish,options);
    intro.addEventListener('click',e=>{if(e.target!==q('#skip-intro')) finish();},options);
    const hero=document.querySelector('.hero-portrait img');
    if(hero) q('.poster-photo').src=hero.currentSrc||hero.src;
    const first=q('[data-first]'),last=q('[data-last]'),type=q('.poster-type'),worlds=q('.poster-worlds');
    later(()=>scramble(first,'AYMANE',900),300);
    later(()=>scramble(last,'LOUSSAL',1000),1000);
    for(const el of [q('.poster-meta'),q('.poster-tag'),q('.poster-arrow')]) cue(el,[{opacity:0},{opacity:1}],500,2100);
    cue(type,[{opacity:1},{opacity:0,transform:'translateY(-25px)'}],500,4200);
    cue(worlds,[{opacity:0},{opacity:1}],400,4600);
    cue(q('.poster-photo'),[{transform:'translateX(100vw) scale(.75)'},{transform:'translateX(0) scale(1)'}],900,4700);
    const labels=[['01 DEVELOPMENT','Ideas into working things.'],['02 MODELING','Light, shadow, presence.'],['03 FOOTBALL','Develop. Create. Compete.']];
    labels.forEach(([title,desc],i)=>later(()=>{
      scramble(q('.poster-world-title strong'),title,550);
      q('.poster-world-title p').textContent=desc;
      cue(q('.poster-world-title'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],250);
    },5500+i*850));
    for(let i=0;i<14;i++) later(()=>window.portfolioSound?.play('tick'),300+i*100);
    later(()=>fade(),8000);
  },options);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && entered) finish();
    if(e.key==='Tab' && !ended){e.preventDefault();intro.querySelector('button')?.focus({preventScroll:true});}
  },options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&entered)finish();},options);
  reduced.addEventListener('change',()=>{if(entered)finish();},options);
  addEventListener('pagehide',finish,options);
})();
