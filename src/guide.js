/* Scroll guide: the brick-built character walks with the visitor and changes outfit between worlds. */
(() => {
  const root=document.getElementById('guide');
  if(!root) return;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),actor=root.querySelector('.guide-actor'),bubble=root.querySelector('.guide-bubble'),hideButton=root.querySelector('.guide-hide'),showButton=document.getElementById('guide-show');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
  const COLS=6,FPS=12;
  // Number of frames per clip. Every clip is a grid of square cells, drawn "on twos" like brick films.
  const CLIPS=/*CLIPS*/{"dev_flip":34,"dev_turn":24,"dev_walk":13,"dev_wave":20,"kit_dev":40,"kit_juggle":15,"kit_trick":15,"suit_dev":20,"suit_kit":24,"suit_spin":20,"suit_turn":19,"suit_walk":13}/*END*/;
  // He changes as the next world's colour takes over the screen.
  const gates=['editorial','stadium','reconnect'].map(name=>document.querySelector('[data-transition="'+name+'"]'));
  const outfits=['dev','suit','kit','dev'];
  const lines=['Scroll, I’ll walk with you.','Time for the runway.','Now, football.','Let’s build something.'];
  // What he says when he is clicked: [hoodie wave, hoodie flip, suit, kit].
  const replies={dev_wave:'Hey, I’m Aymane. Welcome!',dev_flip:'Watch this!',suit_spin:'How do I look?',kit_trick:'Eyes on the ball!'};
  // Sound effects on exact frames of each clip.
  const cues={dev_walk:{0:'step',6:'step'},suit_walk:{0:'step',6:'step'},suit_dev:{2:'whoosh',4:'bricks',7:'bricks',10:'bricks',13:'bricks'},suit_kit:{2:'whoosh',4:'bricks',7:'bricks',10:'bricks',13:'bricks',16:'touch',23:'touch'},suit_spin:{2:'whoosh',15:'step'},
    kit_dev:{1:'touch',16:'whoosh',18:'bricks',20:'bricks',22:'bricks',26:'land'},dev_flip:{10:'whoosh',20:'land'},kit_trick:{1:'touch',3:'whoosh',14:'touch'},kit_juggle:{0:'touch',7:'touch'}};
  const needs=[['dev_turn','dev_walk','dev_wave','dev_flip','suit_dev'],['suit_turn','suit_walk','suit_spin','suit_dev','suit_kit'],['kit_juggle','kit_trick','suit_kit','kit_dev'],['dev_turn','dev_walk','dev_wave','dev_flip','kit_dev']];
  const step=(from,to)=>({'0>1':['suit_dev',true],'1>0':['suit_dev',false],'1>2':['suit_kit',false],'2>1':['suit_kit',true],'2>3':['kit_dev',false],'3>2':['kit_dev',true]})[from+'>'+to];
  const sheets={},spoken=new Set();
  let act=0,goal=0,pose='front',back=false,wish=false,queue=[],now=null,clock=0,last=0,raf=0,shown=false,off=false,started=false;
  let y=scrollY,travel=0,walked=0,moved=0,loop=0,trick=0,bubbleTimer=0,drawn='';
  try{off=localStorage.getItem('portfolio-guide')==='hidden';}catch{}

  function load(name){
    if(sheets[name]) return;
    const image=new Image();sheets[name]={image,ready:false};
    image.onload=()=>{sheets[name].ready=true;wake();};
    image.src='assets/guide/'+(small.matches?'s':'l')+'/'+name+'.webp';
  }
  const ready=name=>sheets[name]?.ready;
  function draw(name,index,flip){
    if(!ready(name)) return false;
    const key=name+index+flip;if(key===drawn) return true;drawn=key;
    if(shown&&!reduced.matches&&cues[name]?.[index]) window.portfolioSound?.effect(cues[name][index]);
    const image=sheets[name].image,size=image.naturalWidth/COLS;
    if(canvas.width!==size){canvas.width=canvas.height=size;}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);if(flip)ctx.setTransform(-1,0,0,1,size,0);
    ctx.drawImage(image,index%COLS*size,Math.floor(index/COLS)*size,size,size,0,0,size,size);return true;
  }
  const outfit=()=>outfits[act];
  function rest(){
    if(outfit()==='kit') return draw('kit_juggle',reduced.matches?0:Math.floor(loop)%CLIPS.kit_juggle,false);
    return outfit()==='suit'?draw('suit_turn',CLIPS.suit_turn-1,false):draw('dev_turn',0,false);
  }
  function add(name,reverse=false,speed=1,done){queue.push({name,reverse,speed,done});}
  function turnFront(speed){
    if(pose==='front') return;
    if(outfit()==='suit') add('suit_turn',false,speed); else add('dev_turn',true,speed);
    pose='front';
  }
  function turnWalk(){
    if(pose==='walk'||outfit()==='kit') return;
    if(outfit()==='suit') add('suit_turn',true,2.2); else add('dev_turn',false,2.2);
    pose='walk';
  }
  // Spoken with the visitor's own system voice, in the language of the page.
  const speech=window.speechSynthesis;
  function voice(lang){
    const list=speech.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang));
    const male=/daniel|thomas|guy|ryan|david|mark|alex|aaron|arthur|henri|paul|claude|nicolas|google uk english male|\bmale\b/i;
    return list.find(v=>male.test(v.name)&&/natural|online|premium|enhanced/i.test(v.name))||list.find(v=>male.test(v.name))||list.find(v=>v.default)||list[0];
  }
  function hush(){speech?.cancel();root.classList.remove('is-talking');}
  function speak(text){
    if(!speech||!window.SpeechSynthesisUtterance||!window.portfolioSound?.on()) return;
    hush();
    const lang=document.documentElement.lang==='fr'?'fr':'en',line=new SpeechSynthesisUtterance(text),chosen=voice(lang);
    line.lang=lang==='fr'?'fr-FR':'en-US';if(chosen){line.voice=chosen;line.lang=chosen.lang;}
    line.pitch=1.12;line.rate=1.04;line.volume=.95;
    line.onstart=()=>root.classList.add('is-talking');line.onend=line.onerror=()=>root.classList.remove('is-talking');
    speech.speak(line);
  }
  function talk(line){
    const text=document.documentElement.lang==='fr'&&window.portfolioTranslations?.[line]||line;
    bubble.textContent=text;bubble.classList.add('is-on');clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>bubble.classList.remove('is-on'),3200);speak(text);
  }
  function say(index){
    if(spoken.has(index)||!shown) return;spoken.add(index);talk(lines[index]);
  }
  function plan(){
    // Home and contact share an outfit, so a jump between them needs no costume change.
    if(Math.abs(goal-act)===3) act=goal;
    if(act===goal||queue.length||now) return;
    const next=act+Math.sign(goal-act),[name,reverse]=step(act,next),hurry=(Math.abs(goal-act)>1?1.7:1.15)*(name==='kit_dev'?1.45:1);
    if(!shown||reduced.matches||!ready(name)){act=next;pose='front';loop=0;return plan();}
    turnFront(2.4);add(name,reverse,hurry,()=>{act=next;loop=0;});
  }
  function tick(time){
    raf=0;const dt=Math.min(.1,(time-last)/1000||0);last=time;
    if(off||document.hidden) return;
    plan();
    if(wish&&!queue.length&&!now&&act===goal) perform();
    // Juggling finishes its cycle before anything else starts, so the ball never jumps.
    const juggling=!now&&outfit()==='kit'&&ready('kit_juggle')&&!reduced.matches;
    if(juggling){
      if(act===goal&&!queue.length) say(act);
      const before=Math.floor(loop);loop+=dt*FPS*(queue.length?1.8:1);const after=Math.floor(loop);
      if(!queue.length||Math.floor(after/CLIPS.kit_juggle)===Math.floor(before/CLIPS.kit_juggle)){rest();return again();}
      loop=0;
    }
    if(!now&&queue.length){now=queue.shift();clock=0;}
    if(now){
      const count=CLIPS[now.name],index=Math.floor(clock);clock+=dt*FPS*now.speed;
      if(index>=count||!ready(now.name)){now.done?.();now=null;return tick(time);}
      draw(now.name,now.reverse?count-1-index:index,back&&pose==='walk'&&now.name.endsWith('_turn'));
      return again();
    }
    if(act===goal) say(act);
    if(pose==='walk'){
      const name=outfit()+'_walk';
      if(time-moved>700){turnFront(1.6);return again();}
      walked+=Math.max(-dt*30,Math.min(dt*30,travel/13-walked));if(Math.abs(travel/13-walked)>3) walked=travel/13;
      draw(name,((Math.floor(walked)%CLIPS[name])+CLIPS[name])%CLIPS[name],back);return again();
    }
    rest();if(juggling||time-moved<200) again();
  }
  function again(){if(!raf&&shown) raf=requestAnimationFrame(tick);}
  function wake(){if(!raf&&!off&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick);}}
  function aim(height){
    const next=gates.filter(gate=>gate&&gate.getBoundingClientRect().top<height*.42).length;
    if(next!==goal){goal=next;wake();}
    if(started) needs[goal].concat(needs[Math.min(3,goal+1)]).forEach(load);
  }
  function place(){
    const height=innerHeight,width=innerWidth,cell=root.offsetWidth,hero=document.getElementById('home').getBoundingClientRect();
    const visible=!off&&started&&hero.bottom<height*.55;
    if(visible!==shown){shown=visible;root.classList.toggle('is-on',shown);root.inert=!shown;if(shown)wake();else{bubble.classList.remove('is-on');hush();}}
    aim(height);
    const from=hero.height*.6,to=document.documentElement.scrollHeight-height,progress=Math.max(0,Math.min(1,(scrollY-from)/(to-from)));
    const left=width*(small.matches?.72:.74),right=width-(small.matches?cell*.3:88+cell*.3);
    const center=left+(right-left)*progress;
    root.style.setProperty('--x',Math.round(center-cell/2)+'px');
    root.style.setProperty('--bubble',Math.round(Math.min(0,width-center-(small.matches?92:118)))+'px');
  }
  function begin(){if(started||off) return;started=true;needs[0].forEach(load);place();}
  addEventListener('scroll',()=>{
    const delta=scrollY-y;y=scrollY;place();if(!shown||!delta) return;
    if(!reduced.matches&&Math.abs(delta)<innerHeight){
      travel+=Math.abs(delta);moved=performance.now();back=delta<0;
      if(!queue.length&&!now&&act===goal&&pose==='front'&&ready(outfit()+'_walk')){walked=travel/13;turnWalk();}
    }
    wake();
  },{passive:true});
  function perform(){
    wish=false;
    const name=outfit()==='kit'?'kit_trick':outfit()==='suit'?'suit_spin':trick%2?'dev_flip':'dev_wave';
    if(!ready(name)) return;
    if(outfit()==='dev') trick++;
    turnFront(2);add(name);wake();
    // The first click also switches the sound on, so give it a moment.
    setTimeout(()=>{if(shown)talk(replies[name]);},120);
  }
  actor.addEventListener('click',event=>{
    // A real link behind him always wins over a trick.
    const link=event.detail&&document.elementsFromPoint(event.clientX,event.clientY).map(node=>root.contains(node)?null:node.closest('main a[href],main button')).find(Boolean);
    if(link){event.stopPropagation();link.click();return;}
    if(reduced.matches) return;
    if(queue.length||now) wish=true; else perform();
  });
  function setOff(value){
    off=value;try{localStorage.setItem('portfolio-guide',value?'hidden':'shown');}catch{}
    showButton.hidden=!value;if(!value)begin();place();if(!value)wake();
  }
  hideButton.addEventListener('click',()=>{setOff(true);showButton.focus({preventScroll:true});});
  showButton.addEventListener('click',()=>{setOff(false);actor.focus({preventScroll:true});});
  showButton.hidden=!off;
  speech?.getVoices();
  document.addEventListener('portfolio:sound',event=>{if(!event.detail)hush();});
  document.addEventListener('portfolio:language',hush);
  addEventListener('pagehide',hush);
  addEventListener('resize',place,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;hush();}else wake();});
  // Artwork waits until the entrance film is over and the page has settled.
  const settle=()=>(window.requestIdleCallback||(f=>setTimeout(f,300)))(begin,{timeout:1500});
  if(document.querySelector('.intro')) document.addEventListener('portfolio:intro-end',settle,{once:true}); else settle();
  addEventListener('scroll',begin,{once:true,passive:true});

  // Coding scene in the hero: plays only while it can be seen.
  const film=document.querySelector('[data-hero-film]');
  if(film&&!reduced.matches&&'IntersectionObserver' in window){
    let seen=false;const sync=()=>{if(seen&&!document.querySelector('.intro')&&!document.hidden)film.play().catch(()=>{});else film.pause();};
    new IntersectionObserver(entries=>{seen=entries[0].isIntersecting;sync();},{threshold:.15}).observe(film);
    document.addEventListener('portfolio:intro-end',sync);document.addEventListener('visibilitychange',sync);
  }
})();
