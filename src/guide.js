/* Scroll guide: the live 3D character walks with the visitor, changes outfit between worlds, and can be turned by hand. */
(() => {
  const root=document.getElementById('guide');
  if(!root) return;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),actor=root.querySelector('.guide-actor'),bubble=root.querySelector('.guide-bubble'),hideButton=root.querySelector('.guide-hide'),showButton=document.getElementById('guide-show');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
  const FPS=12,brick=window.brick;
  // Length of each movement, counted at 12 pictures a second; positions in between are interpolated.
  const CLIPS=/*CLIPS*/{"dev_flip":34,"dev_turn":24,"dev_walk":13,"dev_wave":20,"kit_dev":40,"kit_juggle":15,"kit_trick":15,"suit_dev":20,"suit_kit":24,"suit_spin":20,"suit_turn":19,"suit_walk":13,"tired":132}/*END*/;
  // He changes as the next world's colour takes over the screen.
  const gates=['editorial','stadium','reconnect'].map(name=>document.querySelector('[data-transition="'+name+'"]'));
  const outfits=['dev','suit','kit','dev'];
  const lines=['Scroll, I’ll walk with you.','Time for the runway.','Now, football.','Let’s build something.'];
  // What he says when he is clicked: [hoodie wave, hoodie flip, suit, kit].
  const replies={dev_wave:'Hey, I’m Aymane. Welcome!',dev_flip:'Watch this!',suit_spin:'How do I look?',kit_trick:'Eyes on the ball!'};
  // Scrolling too fast wears him out.
  const hurried=['Hey, slow down!','Slow down! I’m running here!','Wait for me!'],breathless=['Phew… let me catch my breath.','I’m so tired…','Okay… one minute, please.'];
  // Sound effects on exact frames of each clip.
  const cues={dev_walk:{0:'step',6:'step'},suit_walk:{0:'step',6:'step'},suit_dev:{2:'whoosh',4:'bricks',7:'bricks',10:'bricks',13:'bricks'},suit_kit:{2:'whoosh',4:'bricks',7:'bricks',10:'bricks',13:'bricks',16:'touch',23:'touch'},suit_spin:{2:'whoosh',15:'step'},
    kit_dev:{1:'touch',16:'whoosh',18:'bricks',20:'bricks',22:'bricks',26:'land'},dev_flip:{10:'whoosh',20:'land'},tired:{6:'breath',24:'breath',42:'breath',60:'breath',78:'breath',121:'step'},kit_trick:{1:'touch',3:'whoosh',14:'touch'},kit_juggle:{0:'touch',7:'touch'}};
  const step=(from,to)=>({'0>1':['suit_dev',true],'1>0':['suit_dev',false],'1>2':['suit_kit',false],'2>1':['suit_kit',true],'2>3':['kit_dev',false],'3>2':['kit_dev',true]})[from+'>'+to];
  const spoken=new Set();
  let act=0,goal=0,pose='front',back=false,wish=false,queue=[],now=null,clock=0,last=0,raf=0,shown=false,off=false,started=false;
  let y=scrollY,travel=0,walked=0,moved=0,loop=0,trick=0,bubbleTimer=0,cued={},yaw=0,spin=0,grab=null,dragged=false,rush=[],worn=false,shouted=-1e5,rested=-1e5,ignore=0,tale=0,look=[0,0],aimed=[0,0],blinkAt=2,beat=0,painted=0;
  try{off=localStorage.getItem('portfolio-guide')==='hidden';}catch{}

  const ready=()=>!!brick?.ready;
  function draw(name,index,flip,rest){
    if(!ready()) return false;
    // Every sound between the last picture and this one, so none is lost on a slow device.
    const at=Math.floor(index);
    if(name!==cued.name||at!==cued.at){
      const from=name===cued.name&&Math.abs(at-cued.at)<10?cued.at:null,way=from===null?0:Math.sign(at-from);let sound=null;
      for(let i=from===null?at:from+way;;i+=way){sound=cues[name]?.[i]||sound;if(i===at||!way) break;}
      cued={name,at};if(sound&&shown&&!reduced.matches) window.portfolioSound?.effect(sound);
    }
    // Walking back up the page he really turns the other way.
    const part=index/(CLIPS[name]-1),away=!flip?0:name==='dev_turn'?part:name==='suit_turn'?1-part:1;
    const wave=t=>t*t*(3-2*t),blink=rest?Math.max(0,1-Math.abs(beat-blinkAt)/.09):0;if(beat>blinkAt+.1) blinkAt=beat+2.2+Math.random()*3.4;
    brick.guide(ctx,canvas.clientWidth||300,{clip:name,index,yaw:yaw-Math.PI*wave(away)-(name==='tired'?.5*wave(Math.min(1,index/12))*(1-wave(Math.max(0,Math.min(1,(index-104)/18)))):0),outfit:outfit(),clock:beat,look:rest?look:null,blink,world:document.body.dataset.set||'home'});return true;
  }
  const outfit=()=>outfits[act];
  function rest(){
    if(outfit()==='kit') return draw('kit_juggle',reduced.matches?0:loop%CLIPS.kit_juggle,false);
    return outfit()==='suit'?draw('suit_turn',CLIPS.suit_turn-1,false,true):draw('dev_turn',0,false,true);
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
  function speak(text,weary){
    if(!speech||!window.SpeechSynthesisUtterance||!window.portfolioSound?.on()) return;
    hush();
    const lang=document.documentElement.lang==='fr'?'fr':'en',line=new SpeechSynthesisUtterance(text),chosen=voice(lang);
    line.lang=lang==='fr'?'fr-FR':'en-US';if(chosen){line.voice=chosen;line.lang=chosen.lang;}
    line.pitch=weary?.92:1.12;line.rate=weary?.82:1.04;line.volume=.95;
    line.onstart=()=>root.classList.add('is-talking');line.onend=line.onerror=()=>root.classList.remove('is-talking');
    speech.speak(line);
  }
  function talk(line,weary){
    const text=document.documentElement.lang==='fr'&&window.portfolioTranslations?.[line]||line;
    bubble.textContent=text;bubble.classList.add('is-on');clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>bubble.classList.remove('is-on'),3200);speak(text,weary);
  }
  function say(index){
    if(spoken.has(index)||!shown) return;spoken.add(index);talk(lines[index]);
  }
  // Speed over the last moments, in screens per second. Jumps from the menu do not count.
  function hurry(delta){
    const now=performance.now();rush.push([now,Math.abs(delta)]);while(rush.length&&now-rush[0][0]>650) rush.shift();
    if(reduced.matches||now<ignore||!ready()) return;
    const span=(now-rush[0][0])/1000,speed=rush.reduce((sum,r)=>sum+r[1],0)/innerHeight/Math.max(.35,span),opening=document.documentElement.classList.contains('story-on');
    if(span<.35||speed<(opening?4.2:small.matches?4.6:3.3)) return;
    if(!opening&&shown&&now-rested>5000) worn=true;
    if(now-shouted<6500||(!opening&&!shown)) return;
    shouted=now;const line=hurried[tale%hurried.length];
    if(opening){const text=document.documentElement.lang==='fr'&&window.portfolioTranslations?.[line]||line;document.dispatchEvent(new CustomEvent('portfolio:hurry',{detail:text}));speak(text);tale++;}
    else talk(line);
  }
  function collapse(){
    worn=false;wish=false;turnFront(2.6);loop=0;const line=breathless[tale++%breathless.length];
    add('tired',false,2,()=>{rested=performance.now();});setTimeout(()=>{if(shown&&now?.name==='tired') talk(line,true);},1100);
  }
  function plan(){
    // Home and contact share an outfit, so a jump between them needs no costume change.
    if(Math.abs(goal-act)===3) act=goal;
    if(act===goal||queue.length||now) return;
    const next=act+Math.sign(goal-act),[name,reverse]=step(act,next),hurry=(Math.abs(goal-act)>1?1.7:1.15)*(name==='kit_dev'?1.45:1);
    if(!shown||reduced.matches||!ready()){act=next;pose='front';loop=0;return plan();}
    turnFront(2.4);add(name,reverse,hurry,()=>{act=next;loop=0;});
  }
  // ---- When he stands on a button he hops behind it, peeks over the edge and is about to press it himself.
  const EDGE=.422,bodyArt=document.createElement('canvas').getContext('2d'),armArt=document.createElement('canvas').getContext('2d'),greeted=new WeakSet();
  let hide=null,fade=1,sought=0,armKey='';
  const soft=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  function invitation(el){
    const href=el.getAttribute('href')||'';
    if(el.dataset.guide==='print') return 'Want it on paper? Click, I’ll print it.';
    if(el.matches('[data-save-contact]')) return 'Want to keep my contact? Click, it goes in your phone.';
    if(el.matches('[data-cv-download],[data-cv-preview],.hero-cv')) return 'Want my CV? Click, it’s yours.';
    if(/github\.com/.test(href)) return 'Curious about the code? Click, it’s all there.';
    if(/^mailto:|wa\.me|linkedin|instagram/.test(href)) return 'A project in mind? Click, write to me.';
    if(el.matches('.project-open,[data-project]')) return 'Want to see inside? Click, I’ll open it.';
    if(/^https?:/.test(href)) return 'Want to try it? Click, it’s live.';
    if(/^#/.test(href)) return 'Want to see more? Click, I’ll follow you.';
    return 'Go on, click… or I will!';
  }
  function hiding(){
    const him=actor.getBoundingClientRect(),room=root.offsetWidth*.32;let best=null,most=0;
    const usable=(el,r)=>r.width>56&&r.height>16&&r.height<110&&r.top>room+70&&r.bottom<innerHeight-6&&!el.disabled&&!el.closest('[inert],[hidden],.set-scene')&&(!el.checkVisibility||el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}));
    for(const el of document.querySelectorAll('main a[href],main button')){
      const r=el.getBoundingClientRect(),w=Math.min(r.right,him.right)-Math.max(r.left,him.left),h=Math.min(r.bottom,him.bottom)-Math.max(r.top,him.top);
      if(w<16||h<10||w*h<=most||!usable(el,r)) continue;
      const seen=document.elementsFromPoint(Math.max(r.left,him.left)+w/2,Math.max(r.top,him.top)+h/2).find(node=>!root.contains(node));
      if(seen&&(el===seen||el.contains(seen))){best=el;most=w*h;}
    }
    if(best) return best;
    // The printer is worth crossing the page for, every time.
    const open=el=>{const r=el.getBoundingClientRect();if(!usable(el,r)||r.left<0||r.right>innerWidth) return false;const seen=document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2).find(node=>!root.contains(node));return !!seen&&(el===seen||el.contains(seen));};
    const printer=[...document.querySelectorAll('[data-guide]')].find(open);if(printer||small.matches) return printer||null;
    // On a computer he stands in the margin, so he walks over to the nearest button. Once each, or he would never stand still.
    const x=him.left+him.width/2,y=him.top+him.height/2,far=el=>{const r=el.getBoundingClientRect();return Math.hypot(Math.max(r.left-x,0,x-r.right),(Math.max(r.top-y,0,y-r.bottom))*.6);};
    return [...document.querySelectorAll('main .project-open,main .button,main .brick-button,main .text-link,main .project-links a,main .project-slide a,main .world-outro a,main .socials a,main .dev-heading a,main [data-save-contact],main #copy-email-btn')].filter(el=>!greeted.has(el)&&far(el)<innerWidth*.62&&open(el)).sort((a,b)=>far(a)-far(b))[0]||null;
  }
  function measure(){
    const r=hide.el.getBoundingClientRect(),pad=hide.pad,cell=root.offsetWidth,left=r.left-pad,right=r.right+pad,half=cell*.1;
    hide.top=r.top-pad;hide.height=r.height+pad*2;
    if(hide.center===undefined){const wish=hide.from+cell/2;hide.center=right-left<cell*.42?(left+right)/2-cell*.04:Math.max(left+cell*.2,Math.min(right-cell*.24,wish));hide.hand=Math.min(cell*.17,right-hide.center-cell*.045);hide.grip=hide.center-cell*.15>left+cell*.04;hide.offset=hide.center-r.left;}
    hide.center=r.left+hide.offset;
    return [hide.center-cell/2-hide.from,hide.top-EDGE*cell-(innerHeight-cell)];
  }
  function startHiding(el){
    const style=getComputedStyle(el),bare=style.backgroundImage==='none'&&/, 0\)$|transparent/.test(style.backgroundColor);
    hide={el,t:0,pad:bare?8:0,from:parseFloat(root.style.getPropertyValue('--x'))||0,out:0,hit:0,tap:0,said:greeted.has(el)};
    const [dx]=measure();hide.jump=.5+Math.min(.45,Math.abs(dx)/1800);el.classList.toggle('guide-cover',bare);
    root.classList.add('is-hiding');bubble.classList.remove('is-on');
    hide.press=()=>{if(hide){hide.hit=.55;if(!reduced.matches)window.portfolioSound?.effect('snap');}};el.addEventListener('click',hide.press);
    window.portfolioSound?.effect('whoosh');
  }
  function stopHiding(){
    if(!hide) return;const el=hide.el;el.classList.remove('guide-cover','guide-tap');el.removeEventListener('click',hide.press);
    hide=null;fade=0;root.classList.remove('is-hiding');root.style.translate='';bubble.classList.remove('is-on');canvas.style.opacity='0';if(shown)place();
  }
  function peek(rise,reach,look){
    const size=canvas.clientWidth||300,o={index:0,clip:'peek_'+outfit()+'_turn',outfit:outfit(),clock:beat,world:document.body.dataset.set||'home'};
    let blink=Math.max(0,1-Math.abs(beat-blinkAt)/.09);if(beat>blinkAt+.1) blinkAt=beat+2+Math.random()*3;
    brick.guide(bodyArt,size,{...o,look,blink,only:reach>0?'rest':undefined});
    const px=bodyArt.canvas.width,k=px/size;if(canvas.width!==px||canvas.height!==px){canvas.width=canvas.height=px;}
    ctx.clearRect(0,0,px,px);const edge=EDGE*px;
    ctx.save();ctx.beginPath();ctx.rect(0,0,px,edge);ctx.clip();ctx.drawImage(bodyArt.canvas,0,(1-rise)*.17*px);ctx.restore();
    if(reach<=0&&rise<.7) return;
    // The arm itself never changes, so one picture of it is enough.
    const key=[o.outfit,o.world,size,px].join();if(key!==armKey){armKey=key;brick.guide(armArt,size,{...o,only:'arm'});}
    // Only what has come over the edge can be seen: his fingers holding on, and the arm that reaches down.
    const limb=(x,out,mirror)=>{if(out<=0) return;ctx.save();ctx.beginPath();ctx.rect(0,edge-px*.012,px,px);ctx.clip();ctx.translate(px/2+x*k,edge+out*k);if(mirror)ctx.scale(-1,1);ctx.rotate(ARM[2]);ctx.shadowColor='#0008';ctx.shadowBlur=7*k;ctx.shadowOffsetY=3*k;
      ctx.drawImage(armArt.canvas,.56*px,.42*px,.2*px,.3*px,(.56-ARM[0])*px,(.42-ARM[1])*px,.2*px,.3*px);ctx.restore();};
    if(hide.grip) limb(-size*.15,size*.04*soft((rise-.7)/.3),true);
    limb(hide.hand,reach,false);
  }
  // Where the fingertips are in the arm picture, and the turn that makes the arm hang straight.
  const ARM=[.69,.694,.3];
  function hideStep(dt){
    const h=hide,[dx,dy]=measure(),cell=root.offsetWidth;h.t+=dt;
    if(!h.el.isConnected||document.querySelector('dialog[open]')||act!==goal) h.out=h.out||.001;
    if(h.out){h.out+=dt;const r=1-h.out/.16;if(r<=0) return stopHiding();root.style.translate=dx+'px '+dy+'px';peek(r,0,[0,0]);return;}
    if(h.t<h.jump){
      // One hop: up in front of the page, down behind the button.
      const p=h.t/h.jump,e=soft(p),arc=Math.sin(Math.PI*Math.min(1,p))*cell*.34;root.style.translate=dx*e+'px '+(dy*e-arc)+'px';
      brick.guide(bodyArt,cell,{clip:'peek_'+outfit()+'_turn',index:0,outfit:outfit(),yaw:Math.sin(Math.PI*p)*.5*Math.sign(dx||1),clock:beat,world:document.body.dataset.set||'home'});
      const px=bodyArt.canvas.width;if(canvas.width!==px||canvas.height!==px){canvas.width=canvas.height=px;}ctx.clearRect(0,0,px,px);
      ctx.save();if(p>.5){ctx.beginPath();ctx.rect(0,0,px,Math.max(0,(EDGE*cell+arc-dy*(e-1))/cell*px));ctx.clip();}ctx.drawImage(bodyArt.canvas,0,0);ctx.restore();return;
    }
    if(!h.landed){h.landed=true;window.portfolioSound?.effect('land');}
    root.style.translate=dx+'px '+dy+'px';
    const u=h.t-h.jump,rise=soft((u-.35)/.35),round=(u-1.9)%5.5,going=u>1.9&&u<1.9+11,most=Math.min(h.height*.72,cell*.2);
    let reach=0,gaze=look;
    if(u<.9) gaze=[0,0];else if(u<1.35) gaze=[-.55,0];else if(u<1.9) gaze=[.55,0];
    if(going&&round<2.6){
      const over=soft(round/.5)*(1-soft((round-2.1)/.5)),tap=Math.max(0,Math.sin((round-.9)*Math.PI/.3))*(round>.9&&round<1.2||round>1.5&&round<1.8?1:0);
      reach=most*over*(.72+.28*tap);gaze=[.3,.24];
      const down=tap>.75;if(down!==h.down){h.down=down;h.el.classList.toggle('guide-tap',down);if(down) window.portfolioSound?.effect('key');}
    }
    if(h.hit>0){h.hit-=dt;reach=most;gaze=[.1,.2];h.el.classList.toggle('guide-tap',h.hit>.3);}
    if(u>.95&&!h.said){h.said=true;greeted.add(h.el);const c=h.center,half=innerWidth<760?92:118;root.style.setProperty('--bubble',Math.round(Math.max(half-c,Math.min(0,innerWidth-c-half)))+'px');talk(invitation(h.el));}
    peek(rise+(h.hit>0?.35:0),reach,gaze);
  }
  function tick(time){
    raf=0;if(off||document.hidden) return;
    // Thirty pictures a second is enough for him and leaves room for the page.
    if(time-painted<30&&!grab) return again();
    const dt=Math.min(.1,(time-last)/1000||0);last=painted=time;beat+=dt;
    if(!grab){yaw+=spin*dt;spin*=Math.exp(-dt*2.6);if(Math.abs(spin)<.02)spin=0;if(time-moved<500){const home=Math.round(yaw/(2*Math.PI))*2*Math.PI;yaw=home+(yaw-home)*Math.exp(-dt*5);}}
    look=look.map((v,i)=>v+(aimed[i]*Math.max(0,Math.cos(yaw))-v)*(1-Math.exp(-dt*6)));
    if(fade<1){fade=Math.min(1,fade+dt/.22);canvas.style.opacity=fade<1?String(fade):'';}
    if(hide){hideStep(dt);return again();}
    plan();
    if(worn&&!queue.length&&!now&&act===goal&&time-moved>260) collapse();
    // In a hurry again? He pulls himself together faster.
    if(now?.name==='tired') now.speed=time-moved<200?5:2;
    if(wish&&!queue.length&&!now&&act===goal) perform();
    // Juggling finishes its cycle before anything else starts, so the ball never jumps.
    const juggling=!now&&outfit()==='kit'&&ready()&&!reduced.matches;
    if(juggling){
      if(act===goal&&!queue.length) say(act);
      if(act===goal&&!queue.length&&!grab&&!wish&&time-moved>520&&time-sought>400){sought=time;const el=hiding();if(el){loop=0;startHiding(el);return again();}}
      const before=Math.floor(loop);loop+=dt*FPS*(queue.length?1.8:1);const after=Math.floor(loop);
      if(!queue.length||Math.floor(after/CLIPS.kit_juggle)===Math.floor(before/CLIPS.kit_juggle)){rest();return again();}
      loop=0;
    }
    if(!now&&queue.length){now=queue.shift();clock=0;}
    if(now){
      const count=CLIPS[now.name],index=clock;clock+=dt*FPS*now.speed;
      if(index>count-1||!ready()){now.done?.();now=null;painted=0;return tick(time);}
      draw(now.name,now.reverse?count-1-index:index,back&&pose==='walk'&&now.name.endsWith('_turn'));
      return again();
    }
    if(act===goal) say(act);
    if(!reduced.matches&&!grab&&!wish&&pose==='front'&&act===goal&&time-moved>520&&time-sought>400){sought=time;const el=hiding();if(el){startHiding(el);return again();}}
    if(pose==='walk'){
      const name=outfit()+'_walk';
      if(time-moved>700){turnFront(1.6);return again();}
      walked+=Math.max(-dt*30,Math.min(dt*30,travel/13-walked));if(Math.abs(travel/13-walked)>3) walked=travel/13;
      draw(name,((walked%CLIPS[name])+CLIPS[name])%CLIPS[name],back);return again();
    }
    rest();if(!reduced.matches||time-moved<200) again();
  }
  function again(){if(!raf&&shown) raf=requestAnimationFrame(tick);}
  function wake(){if(!raf&&!off&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick);}}
  function aim(height){
    const next=gates.filter(gate=>gate&&gate.getBoundingClientRect().top<height*.42).length;
    if(next!==goal){goal=next;wake();}
  }
  function place(){
    const height=innerHeight,width=innerWidth,cell=root.offsetWidth,hero=document.getElementById('home').getBoundingClientRect();
    // He is already on stage in the live scenes, so the guide steps aside.
    const busy=[...document.querySelectorAll('.set-scene,.tech-stage:not([hidden])')].some(n=>{const r=n.getBoundingClientRect();return r.top<height*.62&&r.bottom>height*.5;});
    const visible=!off&&started&&ready()&&hero.bottom<height*.55&&!busy;
    if(visible!==shown){shown=visible;root.classList.toggle('is-on',shown);root.inert=!shown;if(shown)wake();else{stopHiding();bubble.classList.remove('is-on');hush();}}
    aim(height);if(hide) return;
    const from=hero.top+scrollY+hero.height*.6,to=document.documentElement.scrollHeight-height,progress=Math.max(0,Math.min(1,(scrollY-from)/(to-from)));
    const left=width*(small.matches?.74:.84),right=width-(small.matches?cell*.3:88+cell*.3);
    const center=left+(right-left)*progress;
    root.style.setProperty('--x',Math.round(center-cell/2)+'px');
    root.style.setProperty('--bubble',Math.round(Math.min(0,width-center-(small.matches?92:118)))+'px');
  }
  document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="#"],.story-enter,.story-skip,[data-show-project]')){ignore=performance.now()+2600;rush=[];}},true);
  function begin(){if(started||off||!brick) return;started=true;brick.onReady(place);}
  addEventListener('scroll',()=>{
    const delta=scrollY-y;y=scrollY;place();if(delta) hurry(delta);if(!shown||!delta) return;
    if(hide){moved=performance.now();if(!hide.out)hide.out=.001;return wake();}
    if(!reduced.matches&&Math.abs(delta)<innerHeight){
      travel+=Math.abs(delta);moved=performance.now();back=delta<0;
      if(!queue.length&&!now&&act===goal&&pose==='front'&&ready()){walked=travel/13;turnWalk();}
    }
    wake();
  },{passive:true});
  function perform(){
    wish=false;
    const name=outfit()==='kit'?'kit_trick':outfit()==='suit'?'suit_spin':trick%2?'dev_flip':'dev_wave';
    if(!ready()) return;
    if(outfit()==='dev') trick++;
    turnFront(2);add(name);wake();
    // The first click also switches the sound on, so give it a moment.
    setTimeout(()=>{if(shown)talk(replies[name]);},120);
  }
  // Drag him sideways to turn him all the way round; a plain click is still a trick.
  actor.addEventListener('pointerdown',event=>{grab={x:event.clientX,from:event.clientX,t:event.timeStamp};dragged=false;spin=0;actor.setPointerCapture(event.pointerId);wake();});
  actor.addEventListener('pointermove',event=>{
    if(!grab) return;const dx=event.clientX-grab.x;if(Math.abs(event.clientX-grab.from)>6) dragged=true;
    if(dragged){const r=dx/150*Math.PI,dt=Math.max(8,event.timeStamp-grab.t)/1000;yaw+=r;spin=spin*.5+Math.max(-9,Math.min(9,r/dt))*.5;root.classList.add('is-turning');}
    grab.x=event.clientX;grab.t=event.timeStamp;wake();
  });
  const release=event=>{if(!grab) return;if(event.timeStamp-grab.t>90) spin=0;grab=null;root.classList.remove('is-turning');wake();};
  actor.addEventListener('pointerup',release);actor.addEventListener('pointercancel',release);
  actor.addEventListener('keydown',event=>{const way={ArrowLeft:-1,ArrowRight:1}[event.key];if(way){event.preventDefault();spin=way*2.6;wake();}});
  // He keeps an eye on the visitor's pointer.
  addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse') return;const box=(shown?root:desk||root).getBoundingClientRect(),x=(event.clientX-box.left-box.width/2)/innerWidth,y=(event.clientY-box.top-box.height*.35)/innerHeight;
    aimed=[Math.max(-.65,Math.min(.65,x*1.5)),Math.max(-.22,Math.min(.26,y*.6))];
  },{passive:true});
  actor.addEventListener('click',event=>{
    if(dragged){dragged=false;event.stopPropagation();return;}
    // A real link behind him always wins over a trick.
    const link=event.detail&&document.elementsFromPoint(event.clientX,event.clientY).map(node=>root.contains(node)?null:node.closest('main a[href],main button')).find(Boolean);
    // Only small links: on a large card there is plenty of room beside him.
    if(link&&link.getBoundingClientRect().height<110){event.stopPropagation();link.click();return;}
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
  addEventListener('resize',()=>{stopHiding();place();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;hush();}else wake();});
  // Artwork waits until the entrance film is over and the page has settled.
  const settle=()=>(window.requestIdleCallback||(f=>setTimeout(f,300)))(begin,{timeout:1500});
  if(document.querySelector('.intro')) document.addEventListener('portfolio:intro-end',settle,{once:true}); else settle();
  addEventListener('scroll',begin,{once:true,passive:true});

  // His desk on the home page: the same live scene, typing while it can be seen. Drag to turn the whole workplace.
  const desk=document.querySelector('[data-desk]');
  if(desk&&brick){
    const view=desk.querySelector('canvas'),dc=view.getContext('2d');let on=false,frame=0,time=0,then=0,turn=0,speed=0,hold=null,cost=0,wait=40;
    const paint=now=>{
      frame=0;if(!on||document.hidden||document.documentElement.classList.contains('story-on')) return;
      if(now-then<wait&&!hold){frame=requestAnimationFrame(paint);return;}
      const gap=now-then,dt=Math.min(.1,gap/1000);then=now;if(!reduced.matches) time+=dt;
      if(!hold){turn+=speed*dt;speed*=Math.exp(-dt*2.4);if(Math.abs(speed)<.02) speed=0;}
      // On a slow device he types at a calmer picture rate.
      cost=cost*.9+(gap<400?gap:wait)*.1;if(cost>wait*1.8&&wait<90){wait=90;cost=90;}
      brick.desk(dc,desk.clientWidth,desk.clientHeight,{time,yaw:turn});desk.classList.add('is-live');
      if(!reduced.matches||hold||speed) frame=requestAnimationFrame(paint);
    };
    const go=()=>{if(brick.ready&&on&&!frame) frame=requestAnimationFrame(paint);};
    new IntersectionObserver(entries=>{on=entries[0].isIntersecting;go();},{threshold:.05}).observe(desk);
    brick.onReady(go);addEventListener('scroll',go,{passive:true});addEventListener('resize',go);document.addEventListener('visibilitychange',go);
    view.addEventListener('pointerdown',e=>{hold={x:e.clientX,t:e.timeStamp};speed=0;view.setPointerCapture(e.pointerId);desk.classList.add('is-turning');go();});
    view.addEventListener('pointermove',e=>{if(!hold) return;const r=(e.clientX-hold.x)/Math.min(700,desk.clientWidth)*Math.PI*2,dt=Math.max(8,e.timeStamp-hold.t)/1000;turn+=r;speed=speed*.5+Math.max(-8,Math.min(8,r/dt))*.5;hold={x:e.clientX,t:e.timeStamp};go();});
    const drop=e=>{if(!hold) return;if(e.timeStamp-hold.t>90) speed=0;hold=null;desk.classList.remove('is-turning');go();};
    view.addEventListener('pointerup',drop);view.addEventListener('pointercancel',drop);
  }
})();
