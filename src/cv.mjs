import gsap from 'gsap';

export function setupCV() {
  const section = document.querySelector('#cv');
  const dialog = document.querySelector('.cv-dialog');
  const paper = section.querySelector('.paper');
  const image = paper.querySelector('img');
  const download = section.querySelector('.back [download]');
  const buttons = section.querySelectorAll('[data-lang]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer:fine) and (hover:hover)');
  const controller = new AbortController();
  const options = {signal:controller.signal};
  let language = 'en';
  let opener, previous, transition;
  function finish() {
    transition?.kill();
    previous?.remove();
    gsap.set(image,{clearProps:'transform,opacity'});
  }
  function select(lang) {
    if (lang === language) return;
    finish();
    language = lang;
    const french = lang === 'fr';
    const name = french ? 'French' : 'English';
    const code = lang.toUpperCase();
    const base = 'assets/cv/cv-' + lang;
    if (!reduced.matches) {
      previous = image.cloneNode();
      previous.alt = '';
      previous.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none';
      paper.append(previous);
    }
    image.src = base + '.webp';
    image.alt = 'First page of the ' + name + ' CV';
    paper.setAttribute('aria-label','Preview ' + name + ' CV');
    section.querySelector('.file-actions .mono').textContent = french ? 'Français · PDF · 256 KiB' : 'English · PDF · 68 KiB';
    for (const link of document.querySelectorAll('[data-cv-preview],[data-cv-native],[data-cv-download]')) {
      link.href = base + (link.hasAttribute('data-cv-preview') ? '.webp' : '.pdf');
      if (link.hasAttribute('download')) link.download = 'Aymane-Loussal-CV-' + code + '.pdf';
    }
    const labels = french ? {flip:'Retourner ↻',role:'Développeur Full-Stack JavaScript',title:'Mon CV, une page',download:'Télécharger le CV (FR)'} : {flip:'Click to flip ↻',role:'Full-Stack JavaScript Developer',title:'My CV, one page',download:'Download CV (EN)'};
    section.querySelectorAll('[data-copy]').forEach(el => {
      el.textContent = labels[el.dataset.copy];
      el.lang = lang;
    });
    backButton.setAttribute('aria-label', french ? 'Afficher le portrait' : 'Show portrait');
    front.setAttribute('aria-label', french ? 'Retourner la carte' : 'Flip identity card');
    dialog.querySelector('[data-cv-code]').textContent = code;
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
    if (!reduced.matches) {
      transition = gsap.timeline({onComplete:finish})
        .to(previous,{opacity:0,x:-8,rotation:-2,duration:.22},0)
        .fromTo(image,{opacity:.1,y:8,rotation:2},{opacity:1,y:0,rotation:0,duration:.34},0);
    }
  }
  buttons.forEach(btn => btn.addEventListener('click',()=>window.portfolioLanguage.set(btn.dataset.lang),options));
  document.addEventListener('portfolio:language', e => select(e.detail), options);
  const card = section.querySelector('.card');
  const front = section.querySelector('.front');
  const back = section.querySelector('.back');
  const backButton = back.querySelector('button');
  function flip(showBack) {
    card.classList.toggle('flip',showBack);
    front.inert = showBack;
    back.inert = !showBack;
    (showBack ? backButton : front).focus({preventScroll:true});
  }
  front.addEventListener('click',()=>flip(true),options);
  backButton.addEventListener('click',()=>flip(false),options);
  const scene = section.querySelector('.scene');
  scene.addEventListener('pointermove',e=>{
    if (reduced.matches || !fine.matches || e.pointerType==='touch') return;
    const box = scene.getBoundingClientRect();
    front.style.setProperty('--x',(e.clientX-box.left)*100/box.width+'%');
    front.style.setProperty('--y',(e.clientY-box.top)*100/box.height+'%');
    front.style.setProperty('--foil','1');
  },options);
  scene.addEventListener('pointerleave',()=>front.style.removeProperty('--foil'),options);
  function follow(area,target,amount,tilt) {
    area.addEventListener('pointermove', e => {
      if (reduced.matches || !fine.matches || e.pointerType === 'touch') return;
      const box = area.getBoundingClientRect();
      const x = (e.clientX-box.left)/box.width-.5;
      const y = (e.clientY-box.top)/box.height-.5;
      gsap.to(target,{x:x*amount,y:y*amount,rotationX:-y*tilt,rotationY:x*tilt,duration:.35,overwrite:true});
    },options);
    area.addEventListener('pointerleave',()=>gsap.to(target,{x:0,y:0,rotationX:0,rotationY:0,duration:reduced.matches?0:.35,overwrite:true}),options);
  }
  follow(section.querySelector('.scene'),section.querySelector('.tilt'),4,14);
  follow(download,download,5,0);
  const viewer = dialog.querySelector('.cv-image-view');
  const zoom = dialog.querySelector('[data-cv-zoom]');
  function setZoom(enlarged) {
    viewer.classList.toggle('enlarged', enlarged);
    zoom.setAttribute('aria-pressed', String(enlarged));
    viewer.scrollTo(0, 0);
  }
  zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('enlarged')), options);
  for (const link of section.querySelectorAll('[data-cv-preview]')) {
    link.addEventListener('click', e => {
      if (!dialog.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener = link;
      const page = new Image();
      page.width = 1191; page.height = 1684; page.loading = 'lazy'; page.decoding = 'async';
      page.src = link.href;
      page.alt = language === 'fr' ? 'Curriculum vitae — Aymane Loussal, français' : 'Curriculum vitae — Aymane Loussal, English';
      page.lang = language;
      viewer.replaceChildren(page);
      setZoom(false);
      const from = opener.getBoundingClientRect();
      dialog.showModal();
      const to = dialog.getBoundingClientRect();
      if (!reduced.matches) gsap.from(dialog,{x:from.left+from.width/2-to.left-to.width/2,y:from.top+from.height/2-to.top-to.height/2,scale:Math.min(1,from.width/to.width),opacity:.35,duration:.35,clearProps:'transform,opacity'});
    },options);
  }

  dialog.addEventListener('close',()=>{
    gsap.killTweensOf(dialog);
    gsap.set(dialog,{clearProps:'transform,opacity'});
    viewer.replaceChildren();
    opener?.focus({preventScroll:true});
  },options);
  function reset() {
    finish();
    gsap.killTweensOf([paper,download,dialog]);
    gsap.set([paper,download,dialog],{clearProps:'transform,opacity'});
  }
  reduced.addEventListener('change',reset,options);
  window.addEventListener('pagehide',e=>{
    if (e.persisted) return;

    gsap.killTweensOf(section.querySelectorAll('.tilt'));
    controller.abort();
    reset();
  },options);
}
