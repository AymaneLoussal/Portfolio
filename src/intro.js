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
  // The visitor presses Enter: that one click starts the short film and allows sound.
  let seen = false;
  try { seen = sessionStorage.getItem('portfolio-film-v13-short') === 'seen'; } catch {}
  const wanted = !seen && !location.hash && !reduced.matches;
  if (!wanted) {
    intro.style.display = 'none';
    document.addEventListener('DOMContentLoaded',finish,{once:true});
    return;
  }
  const mobile = matchMedia('(max-width:767px) and (orientation:portrait)').matches;
  const file = 'assets/film/intro-short';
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
  intro.innerHTML = '<div class="film-stage"></div><div class="film-name" aria-hidden="true"><span data-first></span><span data-last></span></div><p class="film-line film-line--left" aria-hidden="true">THREE WORLDS.</p><p class="film-line film-line--right" aria-hidden="true">ONE IDENTITY.</p><button id="film-enter" type="button">Enter</button><button id="skip-intro" type="button" hidden>Skip intro ↗</button>';
  const q = s => intro.querySelector(s);
  q('.film-stage').append(film);
  const enterButton = q('#film-enter');
  q('[data-first]').textContent = 'AYMANE'; q('[data-last]').textContent = 'LOUSSAL';
  // Moments in the film, in seconds (24 fps), played with the site's own character sounds.
  const cues = [[.38,'step'],[1,'step'],[1.79,'step'],
    [2.58,'bricks'],[2.88,'bricks'],[3.13,'bricks'],[3.38,'touch'],[3.96,'touch'],
    [4.29,'touch'],[4.83,'touch'],[7.75,'touch'],
    [9.54,'bricks'],[9.71,'bricks'],[9.83,'land']];
  let next = 0, lines = false;
  function follow() {
    if (ended) return;
    const t = film.currentTime;
    while (next < cues.length && t >= cues[next][0]-.02) {
      // After a stall, late sounds are dropped rather than played in a burst.
      if (t-cues[next][0] < .2) window.portfolioSound?.effect(cues[next][1]);
      next++;
    }
    if (!lines && t >= 10.1) { lines = true; showLines(); }
    requestAnimationFrame(follow);
  }
  // He stands in the hoodie from here until the cut to the desk at 12.2 s.
  function showLines() {
    cue(q('.film-line--left'),[{opacity:0,transform:'translateX(-24px)',offset:0},{opacity:1,transform:'none',offset:.16},{opacity:1,transform:'none',offset:.87},{opacity:0,transform:'none',offset:1}],2050);
    cue(q('.film-line--right'),[{opacity:0,transform:'translateX(24px)',offset:0},{opacity:1,transform:'none',offset:.18},{opacity:1,transform:'none',offset:.85},{opacity:0,transform:'none',offset:1}],1850,200);
  }
  function start() {
    if (entered || ended) return;
    entered = true;
    window.portfolioSound?.enter();
    enterButton.remove(); q('#skip-intro').hidden = false;
    intro.focus({preventScroll:true});
    // A double click on Enter must not skip the film it just started.
    later(()=>intro.addEventListener('click',finish,options),600);
    q('#skip-intro').addEventListener('click',finish,options);
    let running = false;
    // Slow or blocked video never holds the visitor at the door.
    const stalled = setTimeout(()=>{if(!running)fade();},6000); timers.add(stalled);
    film.addEventListener('error',()=>fade(250),options);
    film.addEventListener('playing',()=>{
      if(running) return;
      running=true; clearTimeout(stalled);
      try { sessionStorage.setItem('portfolio-film-v13-short','seen'); } catch {}
      // The name is gone before the first cut at 1.96 s.
      scramble(q('[data-first]'),'AYMANE',600);
      later(()=>scramble(q('[data-last]'),'LOUSSAL',650),150);
      cue(q('.film-name'),[{opacity:1},{opacity:0,transform:'translateY(-18px)'}],400,1450);
      follow();
      // A film that freezes part-way opens the site too.
      let last = -1, still = 0;
      (function watch() {
        still = film.currentTime === last ? still+500 : 0; last = film.currentTime;
        if (still >= 3000) { document.dispatchEvent(new Event('portfolio:hero-reveal')); fade(); } else later(watch,500);
      })();
    },options);
    // The film ends inside the laptop screen on the page's own background, so the switch cannot be seen.
    film.addEventListener('ended',()=>{intro.classList.add('film-done');document.dispatchEvent(new Event('portfolio:hero-reveal'));fade(650);},options);
    film.play().catch(()=>fade(250));
  }
  enterButton.addEventListener('click',start,options);
  document.addEventListener('DOMContentLoaded',()=>{ lock(); intro.focus({preventScroll:true}); },{once:true,...options});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && entered) finish();
    if(e.key==='Enter' && !entered && document.activeElement!==enterButton) {e.preventDefault();start();}
    if(e.key==='Tab' && !ended){e.preventDefault();intro.querySelector('button:not([hidden])')?.focus({preventScroll:true});}
  },options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&entered)finish();},options);
  reduced.addEventListener('change',()=>{if(entered)finish();},options);
  addEventListener('pagehide',finish,options);
})();
