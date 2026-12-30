/* User-gesture-only synthesized ambience and short cues. */
(() => {
 const button=document.getElementById('sound-toggle-btn'), label=document.getElementById('sound-status-text');
 if(!button)return;
 let ctx,master,room,fx,enabled=false,entered=false,world='home',ambience=[],generation=0,videoPaused=false;
 const key='portfolio-sound-muted';
 const muted=()=>{try{return localStorage.getItem(key)==='true'}catch{return false}};
 const persist=value=>{try{localStorage.setItem(key,String(value))}catch{}};
 const sync=()=>{button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Disable sound':'Enable sound');label.textContent=enabled?'Sound on':'Sound off';};
 function init(){
  if(ctx)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('Audio unavailable');
  ctx=new Audio();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  // A small hard room, like the brick set, so every sound has a place.
  room=ctx.createConvolver();const n=Math.ceil(ctx.sampleRate*.9),ir=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,4.2)*(i<ctx.sampleRate*.012?.2:1);}
  room.buffer=ir;const wet=ctx.createGain();wet.gain.value=.34;room.connect(wet);wet.connect(master);fx=ctx.createGain();fx.connect(master);fx.connect(room);
 }
 function stopAmbience(seconds=1){
  if(!ctx)return;const now=ctx.currentTime;
  for(const voice of ambience){voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,Math.max(.01,seconds/4));voice.nodes.forEach(n=>{try{n.stop(now+seconds+.05)}catch{}});}
  ambience=[];
 }
 function startAmbience(){
  if(!enabled||!ctx||document.hidden||videoPaused)return;
  stopAmbience();
  // TODO: replace modeling/football synthesized pads with licensed recordings if supplied.
  const frequencies=world==='modeling'?[130.81,196]:world==='football'?[82.41,123.47]:[110,111,164.8];
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500;filter.connect(gain);gain.connect(master);
  const nodes=frequencies.map((f,i)=>{const o=ctx.createOscillator();o.type=i===2?'sine':'triangle';o.frequency.value=f;o.connect(filter);o.start();return o;});
  // Air of the place: a quiet hall, or a far-off crowd that swells and fades at the pitch.
  const air=ctx.createBufferSource(),af=ctx.createBiquadFilter(),ag=ctx.createGain(),crowd=world==='football',buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),d=buffer.getChannelData(0);let q=0;
  for(let i=0;i<d.length;i++){q=.96*q+.04*(Math.random()*2-1);d[i]=q*Math.min(1,i/4000,(d.length-i)/4000)*3;}
  air.buffer=buffer;air.loop=true;af.type='bandpass';af.frequency.value=crowd?620:260;af.Q.value=.5;ag.gain.value=crowd?1.5:.7;air.connect(af);af.connect(ag);ag.connect(gain);air.start();nodes.push(air);
  if(crowd){const swell=ctx.createOscillator(),depth=ctx.createGain();swell.frequency.value=.11;depth.gain.value=.7;swell.connect(depth);depth.connect(ag.gain);swell.start();nodes.push(swell);}
  gain.gain.value=0;gain.gain.linearRampToValueAtTime(crowd?.06:.03,ctx.currentTime+1.2);ambience.push({gain,nodes});
 }
 // Character effects: short synthesized noises, no audio files.
 function noise(now,duration,type,from,to,q,level,attack=.004){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=buffer;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,now);f.frequency.exponentialRampToValueAtTime(to,now+duration);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(level,now+attack);g.gain.exponentialRampToValueAtTime(.0001,now+duration);n.connect(f);f.connect(g);g.connect(fx);n.start(now);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
 }
 function tone(now,duration,type,from,to,level){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+duration);g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(fx);o.start(now);o.stop(now+duration);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 const effects={
  // Hard plastic heel on a tile: click, body, tiny scrape.
  // One brick pressed home on a plate.
  snap:t=>{const p=.85+Math.random()*.4;noise(t,.018,'bandpass',3200*p,2400*p,3,.5,.001);tone(t,.05,'triangle',620*p,300*p,.16);tone(t+.004,.08,'sine',190*p,110,.22);},
  step:t=>{const v=.85+Math.random()*.3;noise(t,.022,'bandpass',3400+Math.random()*700,2400,2.2,.3*v,.001);tone(t,.06,'triangle',210*v,95,.3);tone(t,.03,'sine',620*v,380,.09);noise(t+.03,.05,'bandpass',1500,900,1,.07);},
  // Bricks snapping together, never twice the same.
  bricks:t=>{for(let i=0;i<8;i++){const at=t+i*.017+Math.random()*.02,p=.7+Math.random()*.7;noise(at,.016,'bandpass',3800*p,3000*p,4,.42,.001);tone(at,.028,'triangle',1250*p,820*p,.09);tone(at,.04,'sine',340*p,210*p,.08);}},
  whoosh:t=>{noise(t,.46,'bandpass',220,1700,.8,.6,.22);noise(t+.05,.34,'highpass',2600,5200,.4,.07,.16);},
  land:t=>{tone(t,.24,'sine',120,42,.95);noise(t,.09,'lowpass',1100,220,.7,.6,.002);noise(t+.012,.03,'bandpass',3300,2400,2,.3,.001);noise(t+.07,.12,'bandpass',900,500,.8,.1);},
  // Leather ball: low thump with a short slap.
  touch:t=>{const v=.9+Math.random()*.2;tone(t,.13,'sine',165*v,62,.62);noise(t,.028,'bandpass',1500*v,800,.9,.3,.001);noise(t+.01,.09,'lowpass',420,160,.7,.24);},
  // Panting: air drawn in, then pushed out.
  breath:t=>{noise(t,.3,'bandpass',900,1700,1.1,.2,.16);noise(t+.36,.42,'bandpass',1300,480,.9,.34,.07);},
  // Printer: motor pulls the sheet one line further; then the crackle of a fold.
  feed:t=>{noise(t,.1,'bandpass',1700,2300,3,.2,.012);tone(t,.09,'sawtooth',138,164,.05);noise(t+.1,.014,'bandpass',3100,2500,3,.16,.001);},
  paper:t=>{for(let i=0;i<6;i++){const at=t+i*.07+Math.random()*.03;noise(at,.05,'highpass',2400+Math.random()*1800,3800,.6,.16,.003);}},
  key:t=>{const p=.85+Math.random()*.35;noise(t,.014,'bandpass',3000*p,2300*p,2.4,.16,.001);tone(t,.022,'triangle',480*p,300*p,.04);},
  lid:t=>{noise(t,.16,'bandpass',700,1500,1.2,.12,.08);noise(t+.17,.02,'bandpass',2600,1900,2,.28,.001);tone(t+.17,.05,'sine',260,140,.14);}
 };
 function effect(kind){if(enabled&&ctx&&ctx.state==='running'&&!document.hidden&&!videoPaused)effects[kind]?.(ctx.currentTime);}
 // Browsers allow sound only after a click, tap or key press, so the first one switches it on.
 function unlock(event){
  if(event.type==='keydown'&&['Tab','Escape','Shift','Control','Alt','Meta'].includes(event.key))return;
  document.removeEventListener('click',unlock,true);document.removeEventListener('keydown',unlock,true);
  if(!entered&&!event.target.closest?.('#sound-toggle-btn')){entered=true;if(!muted())setEnabled(true);}
 }
 document.addEventListener('click',unlock,true);document.addEventListener('keydown',unlock,true);
 function play(kind='click'){
  if(!enabled||!ctx||ctx.state!=='running'||document.hidden||videoPaused)return;
  const now=ctx.currentTime,gain=ctx.createGain();gain.connect(master);
  if(kind==='ball'||kind==='click'){
   // Short filtered noise transient plus a pitched impact, rather than a beep.
   const ball=kind==='ball',duration=ball?.19:.045;
   const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(data.length*(ball?.16:.12)));
   const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),hit=ctx.createOscillator(),body=ctx.createGain();
   noise.buffer=buffer;filter.type='bandpass';filter.frequency.value=ball?850:2800;filter.Q.value=ball?.65:.8;
   noise.connect(filter);filter.connect(gain);
   gain.gain.value=ball?.65:.26;
   hit.type=ball?'sine':'triangle';hit.frequency.setValueAtTime(ball?145:1050,now);
   hit.frequency.exponentialRampToValueAtTime(ball?48:450,now+(ball?.13:.025));
   body.gain.setValueAtTime(ball?.58:.055,now);
   body.gain.exponentialRampToValueAtTime(.0001,now+duration);
   hit.connect(body);body.connect(master);
   noise.start(now);hit.start(now);hit.stop(now+duration);
   noise.onended=()=>{noise.disconnect();filter.disconnect();gain.disconnect();};
   hit.onended=()=>{hit.disconnect();body.disconnect();};
  }else if(kind==='world'){
   const duration=.55,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=buffer;f.type='bandpass';f.frequency.setValueAtTime(300,now);f.frequency.exponentialRampToValueAtTime(3500,now+duration);n.connect(f);f.connect(gain);
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.08,now+.1);gain.gain.linearRampToValueAtTime(0,now+duration);n.start();n.onended=()=>{n.disconnect();f.disconnect();gain.disconnect();};
  }else{
   const o=ctx.createOscillator();o.type=kind==='tick'?'square':'sine';o.frequency.value=kind==='tick'?1500+Math.random()*900:440;o.connect(gain);gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.045);o.start();o.stop(now+.06);o.onended=()=>{o.disconnect();gain.disconnect();};
  }
 }
 async function setEnabled(value){
  const token=++generation;enabled=value;sync();document.dispatchEvent(new CustomEvent('portfolio:sound',{detail:value}));
  if(!value){if(ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime);stopAmbience(.02);ctx.suspend().catch(()=>{});}return;}
  try{init();await ctx.resume();if(token!==generation||!enabled)return;master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime);master.gain.linearRampToValueAtTime(.2,ctx.currentTime+.5);startAmbience();}
  catch{if(token===generation){enabled=false;sync();}}
 }
 // Pressing Enter on the first screen always switches the sound on.
 function enter(){entered=true;return setEnabled(true);}
 button.addEventListener('click',()=>{entered=true;persist(enabled);setEnabled(!enabled);});
 document.addEventListener('portfolio:world',e=>{if(document.documentElement.classList.contains('story-on'))return;world=e.detail.world;button.dataset.soundWorld=world;if(enabled){startAmbience();play(world==='football'?'ball':'world');}});
 document.addEventListener('click',e=>{const control=e.target.closest?.('a,button');if(control&&!control.closest('#sound-toggle-btn,#guide'))play(control.closest('#football')?'ball':'click');});
 function pause(){if(ctx){stopAmbience(.02);ctx.suspend().catch(()=>{});}}
 function resume(){if(entered&&enabled&&!document.hidden&&!videoPaused)setEnabled(true);}
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 function syncVideos(){videoPaused=[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0);if(videoPaused)pause();else resume();}
 for(const event of ['play','pause','ended','volumechange'])document.addEventListener(event,e=>{if(e.target.tagName==='VIDEO')syncVideos();},true);
 addEventListener('pagehide',pause);addEventListener('pageshow',resume);
 function mood(next){if(next===world)return;world=next;button.dataset.soundWorld=next;if(enabled)startAmbience();}
 window.portfolioSound={play,enter,effect,mood,on:()=>enabled&&!document.hidden};sync();
})();
