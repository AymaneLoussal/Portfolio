/* User-gesture-only synthesized ambience and short cues. */
(() => {
 const button=document.getElementById('sound-toggle-btn'), label=document.getElementById('sound-status-text');
 if(!button)return;
 let ctx,master,enabled=false,entered=false,world='home',ambience=[],generation=0,videoPaused=false;
 const key='portfolio-sound-muted';
 const muted=()=>{try{return localStorage.getItem(key)==='true'}catch{return false}};
 const persist=value=>{try{localStorage.setItem(key,String(value))}catch{}};
 const sync=()=>{button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Disable sound':'Enable sound');label.textContent=enabled?'Sound on':'Sound off';};
 function init(){
  if(ctx)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('Audio unavailable');
  ctx=new Audio();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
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
  gain.gain.value=0;gain.gain.linearRampToValueAtTime(.022,ctx.currentTime+1);ambience.push({gain,nodes});
 }
 // Character effects: short synthesized noises, no audio files.
 function noise(now,duration,type,from,to,q,level,attack=.004){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=buffer;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,now);f.frequency.exponentialRampToValueAtTime(to,now+duration);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(level,now+attack);g.gain.exponentialRampToValueAtTime(.0001,now+duration);n.connect(f);f.connect(g);g.connect(master);n.start(now);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
 }
 function tone(now,duration,type,from,to,level){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+duration);g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(master);o.start(now);o.stop(now+duration);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 const effects={
  step:t=>{noise(t,.05,'bandpass',1900+Math.random()*500,900,1.2,.34);tone(t,.045,'triangle',230,120,.16);},
  bricks:t=>{for(let i=0;i<5;i++){const at=t+i*.022+Math.random()*.014;noise(at,.03,'bandpass',2600+Math.random()*2600,2200,3,.55);tone(at,.025,'square',900+Math.random()*900,500,.035);}},
  whoosh:t=>noise(t,.42,'bandpass',260,2100,.9,.85,.2),
  land:t=>{tone(t,.2,'sine',150,46,.85);noise(t,.11,'lowpass',900,200,.7,.6);noise(t+.03,.04,'bandpass',3000,2200,2,.3);},
  touch:t=>{tone(t,.11,'sine',190,75,.42);noise(t,.05,'bandpass',1000,600,.8,.26);}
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
 document.addEventListener('portfolio:world',e=>{world=e.detail.world;button.dataset.soundWorld=world;if(enabled){startAmbience();play(world==='football'?'ball':'world');}});
 document.addEventListener('click',e=>{const control=e.target.closest?.('a,button');if(control&&!control.closest('#sound-toggle-btn,#guide'))play(control.closest('#football')?'ball':'click');});
 function pause(){if(ctx){stopAmbience(.02);ctx.suspend().catch(()=>{});}}
 function resume(){if(entered&&enabled&&!document.hidden&&!videoPaused)setEnabled(true);}
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 function syncVideos(){videoPaused=[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0);if(videoPaused)pause();else resume();}
 for(const event of ['play','pause','ended','volumechange'])document.addEventListener(event,e=>{if(e.target.tagName==='VIDEO')syncVideos();},true);
 addEventListener('pagehide',pause);addEventListener('pageshow',resume);
 window.portfolioSound={play,enter,effect,on:()=>enabled&&!document.hidden};sync();
})();
