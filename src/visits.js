/* The visitor counter: each person counts once, and the number is built from bricks. Without the database it stays hidden. */
(()=>{
  const box=document.querySelector('#visits');if(!box) return;
  const row=box.querySelector('.visits-digits'),words=box.querySelector('.visits-words'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tr=key=>document.documentElement.lang==='fr'&&window.portfolioTranslations?.[key]||key;
  let people=0,played=false;
  function show(){
    const fr=document.documentElement.lang==='fr',text=String(people).padStart(4,'0');
    row.replaceChildren(...[...text].map((d,i)=>{const b=document.createElement('i');b.textContent=d;b.style.setProperty('--i',i);if(i<text.length-String(people).length) b.className='empty';return b;}));
    words.textContent=tr(people===1?'person has visited this portfolio':'people have visited this portfolio');
    box.setAttribute('aria-label',people.toLocaleString(fr?'fr':'en')+' '+words.textContent);
  }
  async function visit(){
    try{const res=await fetch('api/visits',{method:navigator.webdriver&&!window.countMe?'GET':'POST'});if(!res.ok) return;const data=await res.json();if(!(data.people>0)) return;people=data.people;}catch{return;}
    show();box.hidden=false;
    if(still) return;
    box.classList.add('waiting');
    new IntersectionObserver((e,o)=>{if(!e[e.length-1].isIntersecting||played) return;played=true;o.disconnect();box.classList.replace('waiting','built');},{threshold:.4}).observe(box);
  }
  document.addEventListener('portfolio:language',()=>setTimeout(()=>people&&show()));
  // Counted once the page has been open and visible for a moment, so it never slows the start.
  const soon=()=>{if(document.visibilityState!=='visible') return document.addEventListener('visibilitychange',soon,{once:true});setTimeout(visit,2500);};
  document.readyState==='complete'?soon():addEventListener('load',soon,{once:true});
})();
