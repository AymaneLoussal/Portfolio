/* Three live scenes on the film set: the projects on screens he rolls in, a penalty against him, and the visitors' brick wall. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T=window.THREE,brick=window.brick,$=(s,r=document)=>r.querySelector(s);
  // Without the live 3D these parts have nothing to show; every project is still listed right below.
  const drop=()=>{['#screens','#penalty','#wall'].forEach(id=>$(id)?.remove());dispatchEvent(new Event('resize'));};
  if(!T||!brick||brick.failed) return drop();document.addEventListener('portfolio:brick-failed',drop,{once:true});if(reduced) $('#screens')?.remove();
  const tr=(key,vars={})=>{const text=document.documentElement.lang==='fr'&&window.portfolioTranslations?.[key]||key;return text.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m);};
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},lin=h=>new T.Color(h).convertSRGBToLinear(),fx=k=>window.portfolioSound?.effect(k),small=matchMedia('(max-width:760px)').matches;
  const mat=(c,r=.26,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:r,envMapIntensity:.45,...o});
  const say=(node,text,ms=2600)=>{node.textContent=text;node.classList.add('is-on');clearTimeout(node.t);node.t=setTimeout(()=>node.classList.remove('is-on'),ms);};
  const cam=(x,y,z,tx,ty,tz,fov)=>(c,asp)=>{c.up.set(0,0,1);c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.aspect=asp;c.fov=fov;};
  function pinTo(node,p,box,view){const c=new T.PerspectiveCamera();view(c,box.clientWidth/box.clientHeight);c.updateProjectionMatrix();c.updateMatrixWorld();const v=p.clone().project(c);node.style.transform=`translate(-50%,-100%) translate(${clamp((v.x+1)/2*box.clientWidth,110,box.clientWidth-110)}px,${clamp((1-v.y)/2*box.clientHeight,130,1e4)}px)`;}
  // Runs only the scene in view.
  function loop(section,paint){const cv=$('canvas',section),ctx=cv.getContext('2d');let on=false,raf=0,then=0;const f=now=>{raf=0;if(!on||document.hidden)return;raf=requestAnimationFrame(f);if(now-then<28)return;const dt=Math.min(.06,(now-then)/1000);then=now;paint(ctx,cv.clientWidth,cv.clientHeight,dt);};const go=()=>{if(on&&!raf){then=performance.now();raf=requestAnimationFrame(f);}};new IntersectionObserver(e=>{on=e[0].isIntersecting;go();},{threshold:.05}).observe(section);document.addEventListener('visibilitychange',go);return cv;}

// One scene in trouble never takes the others, or the page, with it.
  // Each is built only when the visitor comes near it.
  function start(){const jobs=[['#screens',screens],['#penalty',penalty],['#wall',wall]].filter(([id])=>$(id)),build=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;build.unobserve(e.target);const run=jobs.find(([id])=>e.target.matches(id))[1];try{run();}catch(error){console.error(error);e.target.remove();}}),{rootMargin:'160% 0px'});jobs.forEach(([id])=>build.observe($(id)));window.scenesReady=true;}

  // ------------------------------------------------ 1. The visitors' wall
  function wall(){
    const sec=$('#wall'),bubble=$('.say',sec),live=$('.live span',sec),form=$('form',sec),group=new T.Group();
    const COL=['#f0b81a','#d8382b','#2a62d0','#2f9b45','#22aebc','#e8792b','#f1ece0'],W=2.7,H=1.18,D=1.3,N=small?4:6,X0=small?-.2:1.9,Y=1.2;
    const box=new T.BoxGeometry(W-.03,D,H-.03),stud=new T.CylinderGeometry(.3,.3,.2,18);stud.rotateX(Math.PI/2);
    const mats=Object.fromEntries(COL.map(c=>[c,mat(c)]));
    function label(name,c){const k=document.createElement('canvas');k.width=320;k.height=128;const g=k.getContext('2d');let s=66;do{g.font=`800 ${s}px "Hanken Grotesk",Arial`;s-=3;}while(g.measureText(name).width>280);g.textAlign='center';g.textBaseline='middle';g.fillStyle=c==='#f1ece0'||c==='#f0b81a'?'#1b1508':'#fff';g.fillText(name,160,68);const t=new T.CanvasTexture(k);t.encoding=T.sRGBEncoding;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.4});}
    const slot=i=>{const r=Math.floor(i/N),k=i%N;return new T.Vector3(X0+(k+(r%2?.5:0))*W+W/2,Y,r*H+H/2);};
    function make(name,c,i,quick){const g=new T.Group(),b=new T.Mesh(box,mats[c]);b.castShadow=b.receiveShadow=true;g.add(b);for(const x of [-.98,-.33,.33,.98]){const s=new T.Mesh(stud,mats[c]);s.position.set(x,0,H/2+.07);s.castShadow=true;g.add(s);}
      if(name){const f=new T.Mesh(new T.PlaneGeometry(W-.2,(W-.2)*.4),label(name,c));f.rotation.x=Math.PI/2;f.position.y=-D/2-.006;g.add(f);}const to=slot(i);g.userData={to,t:quick?1:0,from:new T.Vector3(small?1:-7,-2.6,6.5),turn:(Math.random()-.5)*5,name};g.position.copy(to);group.add(g);return g;}
    // Two plain rows carry the wall; every named brick above them is a real visitor. When it is full the newest names stay, and one brick counts all the others.
    const base=N*2,room=N*(small?4:5),spots=new Array(room).fill(null),note=$('.note',sec),send=$('form button',sec),mineKey='portfolio-brick';
    let people=[],total=0,shared=false,own=null,ownAt=-1e9,more=null,act='rest',t=0,mine=null,time=0,look=[0,0],busy=false,asked=0;
    try{own=JSON.parse(localStorage.getItem(mineKey));if(!own?.n) own=null;}catch{}
    for(let i=0;i<base;i++) make('',COL[(i*3+Math.floor(i/N)*2)%COL.length],i,true);
    const remove=g=>{group.remove(g);const m=g.children.at(-1).material;if(m?.map){m.map.dispose();m.dispose();}};
    function render(quick){
      const full=total>room,want=people.slice(0,full?room-1:room),ids=new Set(want.map(b=>b.id));let landed=null;
      spots.forEach((s,i)=>{if(s&&(!ids.has(s.b.id)||full&&i===room-1)){remove(s.g);spots[i]=null;}});
      for(const b of [...want].reverse()){let i=spots.findIndex(s=>s?.b.id===b.id);if(i>=0){if(spots[i].b.n===b.n&&spots[i].b.c===b.c) continue;remove(spots[i].g);}else i=spots.indexOf(null);
        const g=make(b.n,COL[b.c]||COL[0],base+i,quick);spots[i]={b,g};if(b.id===own?.id) landed=g;}
      const extra=full?total-want.length:0;
      if(more&&more.n!==extra){remove(more.g);more=null;}if(extra&&!more) more={n:extra,g:make('+'+extra.toLocaleString(document.documentElement.lang),'#f1ece0',base+room-1,true)};
      mine=landed||spots.find(s=>s&&s.b.id===own?.id)?.g||null;return landed;
    }
    let picked=0;const cols=$('.colours',sec),names=['Yellow','Red','Blue','Green','Turquoise','Orange'];
    const pick=(i,focus)=>{picked=i;[...cols.children].forEach((x,k)=>{x.setAttribute('aria-checked',String(k===i));x.tabIndex=k===i?0:-1;});if(focus)cols.children[i].focus();};
    COL.slice(0,6).forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',c);b.setAttribute('role','radio');b.setAttribute('aria-label',names[i]);b.onclick=()=>{pick(i);fx('snap');};b.onkeydown=e=>{const way={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(way){e.preventDefault();pick((i+way+6)%6,true);}};cols.append(b);});pick(0);
    const view=(c,asp)=>small?cam(3.9,-49,12,3.9,0,.4,37)(c,asp):cam(-.6+look[0]*1.6,-42,9.5+look[1],-.6,0,6.2,31)(c,asp);
    const status=()=>{live.textContent=shared?tr(total===0?'Be the first to leave a brick.':total===1?'1 person has left a brick':'{n} people have left a brick',{n:total.toLocaleString(document.documentElement.lang)}):tr(own?'Your brick is saved on this device.':'Your brick stays on this device.');
      note.hidden=!shared;const change=own&&(!shared||people.some(b=>b.id===own.id)||performance.now()-ownAt<3e4);send.textContent=tr(change?'Change my brick':'Add my brick');note.textContent=tr(change?'One brick each: a new name replaces yours. Everyone who visits can see it.':'Everyone who visits can see this name.');};
    const throwIt=g=>{mine=g;act='throw';t=0;fx('whoosh');};
    async function read(){
      asked=performance.now();
      try{const res=await fetch('api/bricks');if(!res.ok) throw 0;const data=await res.json(),first=!shared;shared=true;people=data.bricks;total=data.total;
        // The list can be a few seconds old: his own fresh brick always counts.
        if(own?.id&&performance.now()-ownAt<3e4){if(!people.some(b=>b.id===own.id)) total=Math.max(total,ownTotal);people=[own,...people.filter(b=>b.id!==own.id)];}
        render(first||reduced);}
      catch{if(!shared&&own){own.id=own.id||'me';people=[own];total=1;render(true);}}
      status();
    }
    let ownTotal=0;
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy) return;const name=form.who.value.replace(/\s+/g,' ').trim();
      const wrong=()=>{live.textContent=tr('Please type a first name, letters only.');form.who.setAttribute('aria-invalid','true');form.who.focus();};
      form.who.removeAttribute('aria-invalid');if(!/^\p{L}[\p{L}\p{M}'’ -]*$/u.test(name)) return wrong();
      let b={id:'me',n:name[0].toUpperCase()+name.slice(1),c:picked},count=1,again=!!own;
      if(shared){
        busy=true;let res;try{res=await fetch('api/bricks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,colour:picked})});}catch{}busy=false;
        if(res?.status===400) return wrong();
        if(res?.status===429){live.textContent=tr('Too many bricks from this connection today. Come back tomorrow!');return;}
        if(!res?.ok){live.textContent=tr('That didn’t work. Please try again.');return;}
        const data=await res.json();b=data.brick;count=data.total;again=data.replaced;
      }
      const before=mine;own=b;ownAt=performance.now();ownTotal=total=count;people=[b,...people.filter(x=>x.id!==b.id&&(shared||x.id!=='me'))];try{localStorage.setItem(mineKey,JSON.stringify(b));}catch{}
      const g=render(reduced);form.who.value='';form.who.blur();if(g&&g!==before){g.userData.again=again;throwIt(g);if(reduced)thank(g);}status();
    });
    const thank=g=>{act=reduced?'rest':'wave';t=0;say(bubble,tr(g.userData.again?'Done, {name}! I swapped your brick.':'Thanks, {name}!',{name:g.userData.name}),3200);};
    document.addEventListener('portfolio:language',()=>setTimeout(status));
    addEventListener('pointermove',e=>{if(e.pointerType==='mouse')look=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];},{passive:true});
    new IntersectionObserver(e=>{if(e[0].isIntersecting&&!asked)read();},{rootMargin:'100% 0px'}).observe(sec);
    loop(sec,(ctx,w,h,dt)=>{
      time+=dt;t+=dt;if(shared&&performance.now()-asked>30000) read();
      for(const s of spots){if(!s) continue;const g=s.g,u=g.userData;if(u.t<1){u.t=Math.min(1,u.t+dt/(g===mine?1.15:.9));const e=smooth(u.t);g.position.lerpVectors(u.from,u.to,e);g.position.z+=Math.sin(e*Math.PI)*(g===mine?4.5:1);g.position.y-=Math.sin(e*Math.PI)*2.6;g.rotation.set(0,(1-e)*u.turn*2,(1-e)*u.turn);if(u.t===1){fx('snap');if(g===mine)thank(g);}}
        else if(g===mine&&!reduced){const p=Math.max(0,Math.sin(time*3.2))*.22;g.position.y=u.to.y-.16-p;}}
      const wave=act==='wave'||act==='throw',ix=act==='throw'?Math.min(7,t*9):act==='wave'?Math.min(20,t*12):0;if(act==='wave'&&t>1.75)act='rest';
      const o={clip:wave?'dev_wave':'dev_turn',index:ix,place:small?[-2.2,-2.6]:[-2.3,-2],yaw:small?.2:.28,look:[look[0]*.5+.1,-look[1]*.12],light:556,extras:group,view};brick.set(ctx,w,h,o);
      if(bubble.classList.contains('is-on'))pinTo(bubble,new T.Vector3(o.place[0],o.place[1],12.6),sec,view);
    });
    window.wallTest=()=>({named:spots.filter(Boolean).map(s=>s.b.n),more:more?.n||0,total,shared,own,room});
  }

  // ------------------------------------------------ 2. Projects on screens he rolls into place
  function screens(){
    const sec=$('#screens'),pin=$('.set-stage',sec),plates=[...sec.querySelectorAll('.words')],group=new T.Group(),items=window.portfolioContent.projects.filter(x=>x.screenshots?.[0]&&plates.some(n=>n.dataset.screen===x.id));
    const dark=mat('#1b1d22',.22),grey=mat('#4a4f5a',.3),strip=new T.MeshBasicMaterial({color:lin('#fff0d8')});
    const units=items.map(x=>{const s=x.screenshots[0],w=13.6,h=w*s.height/s.width,g=new T.Group(),z=5.6+Math.max(0,(h-8)/2);const add=(geo,m,a,b,c)=>{const q=new T.Mesh(geo,m);q.position.set(a,b,c);q.castShadow=q.receiveShadow=true;g.add(q);return q;};
      add(new T.BoxGeometry(w+.8,.6,h+.8),dark,0,0,z);const tex=new T.TextureLoader().load(s.src);tex.encoding=T.sRGBEncoding;tex.anisotropy=8;const f=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));f.rotation.x=Math.PI/2;f.position.set(0,-.31,z);g.add(f);
      const top=new T.Mesh(new T.BoxGeometry(w+.8,.12,.1),strip);top.position.set(0,-.26,z+h/2+.46);g.add(top);
      const low=z-h/2-.4;for(const a of [-4.6,4.6]){add(new T.BoxGeometry(.5,.5,Math.max(.3,low-.7)),grey,a,0,.7+(low-.7)/2);add(new T.BoxGeometry(.9,3.4,.35),grey,a,0,.75);for(const b of [-1.4,1.4]){const wh=add(new T.CylinderGeometry(.34,.34,.3,18),dark,a,b,.34);wh.rotation.z=Math.PI/2;(g.userData.wheels=g.userData.wheels||[]).push(wh);}}
      const st=new T.CylinderGeometry(.26,.26,.18,16);st.rotateX(Math.PI/2);for(let i=0;i<9;i++)add(st,dark,(i-4)*1.5,0,z+h/2+.5);g.userData.z=z;g.userData.h=h;return g;});
    let cur=0,f=0,lastX=0,stepAt=0,shown=-1;
    loop(pin,(ctx,w,h,dt)=>{
      const r=sec.getBoundingClientRect(),goal=clamp(-r.top/(r.height-innerHeight))*items.length;cur+=(goal-cur)*(1-Math.exp(-dt*7));
      const i=Math.min(items.length-1,Math.floor(cur)),u=cur-i,g=units[i],asp=w/h;
      // In from the right, camera into the picture, back out, and off to the left.
      const inn=smooth(u/.3),zoom=smooth((u-.36)/.2)*(1-smooth((u-.7)/.12)),out=smooth((u-.84)/.16),last=i===items.length-1,x=mix(small?16:23,1,inn)-(last?0:out*(small?17:28));
      group.clear();group.add(g);g.position.set(x,-.6,0);const v=(x-lastX);if(shown===i){f+=Math.abs(v)*1.55;g.userData.wheels.forEach(q=>q.rotation.x-=v*2.4);if(Math.floor(f/6.5)!==stepAt){stepAt=Math.floor(f/6.5);if(Math.abs(v)>.01)fx('step');}}lastX=x;
      shown=i;
      const moving=Math.abs(v)>.012,push=out>0&&!last,hx=x+(small?5.2:10.4),hy=small?-3.6:-.6;
      const near=(g.userData.h/2)/Math.tan(15*Math.PI/180)*Math.max(1,(13.6/g.userData.h)/asp)*1.13,far=small?52:32;
      const view=(c,a)=>cam(mix(small?1:3.4,x,zoom),mix(-far,-.9-near,zoom),mix(7,g.userData.z,zoom),mix(small?1:2.6,x,zoom),0,mix(small?3.4:5.6,g.userData.z+.45,zoom),30)(c,a);
      brick.set(ctx,w,h,{clip:moving?'dev_walk':'dev_turn',index:moving?(f%13+13)%13:0,place:[hx,hy],yaw:moving?Math.PI:-.35,look:moving?null:[-.45,0],light:556,extras:group,view});
      const words=smooth((u-.2)/.1)*(1-smooth((u-.4)/.08))+smooth((u-.74)/.06)*(1-(last?0:smooth((u-.86)/.06)));plates.forEach((n,k)=>{const o=k===i?clamp(words):0;n.style.opacity=o;n.style.visibility=o<.05?'hidden':'visible';});
    });
  }

  // ------------------------------------------------ 3. Penalty against him
  function penalty(){
    const sec=$('#penalty'),cv=$('canvas',sec),bubble=$('.say',sec),score=$('.score',sec),again=$('.again',sec),group=new T.Group(),GW=25,GH=13.6,GY=4.6,SPOT=new T.Vector3(1,-9.5,.87);
    const post=new T.MeshStandardMaterial({color:lin('#f6f3ec'),roughness:.25}),bar=(a,b,c,d,e,f)=>{const m=new T.Mesh(new T.BoxGeometry(a,b,c),post);m.position.set(d,e,f);m.castShadow=true;group.add(m);};
    bar(.5,.5,GH,1-GW/2,GY,GH/2);bar(.5,.5,GH,1+GW/2,GY,GH/2);bar(GW+.5,.5,.5,1,GY,GH);
    const pts=[],nx=30,nz=16,net=(a,b)=>{const dx=(a-1)/(GW/2);return [a,GY+.4+2.1*(1-Math.pow(Math.abs(dx),4)*.35)*(1-b/GH*.35),b];};
    for(let i=0;i<=nx;i++)for(let j=0;j<nz;j++){const a=1-GW/2+GW*i/nx;pts.push(...net(a,GH*j/nz),...net(a,GH*(j+1)/nz));}for(let j=0;j<=nz;j++)for(let i=0;i<nx;i++){const b=GH*j/nz;pts.push(...net(1-GW/2+GW*i/nx,b),...net(1-GW/2+GW*(i+1)/nx,b));}
    const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(pts,3));group.add(new T.LineSegments(ng,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.34})));
    const ball=brick.ball();ball.scale.setScalar(1.25);group.add(ball);
    const arrow=new T.Mesh(new T.ConeGeometry(.55,1.4,20),new T.MeshBasicMaterial({color:0xffd23f}));group.add(arrow);const dots=Array.from({length:9},()=>{const m=new T.Mesh(new T.SphereGeometry(.17,12,8),new T.MeshBasicMaterial({color:0xffd23f}));group.add(m);return m;});
    let state='aim',t=0,time=0,kx=1,dir=1,shot=null,hold=null,aim=null,shots=[],vel=new T.Vector3(),mood='',roll=0,side=1;
    const show=()=>{score.setAttribute('aria-label',shots.filter(Boolean).length+' / 5');score.innerHTML=Array.from({length:5},(_,i)=>`<i class="${shots[i]===undefined?'':shots[i]?'in':'out'}"></i>`).join('');again.classList.toggle('is-on',shots.length>=5&&state==='over');};show();
    const view=(c,asp)=>small?cam(1,-80,15,1,3,-3.4,36)(c,asp):cam(-3.6+(kx-1)*.05,-38,9,-4.4,3,5.6,33)(c,asp);
    const target=(dx,dy)=>new T.Vector3(1+clamp(dx/(cv.clientWidth*(small?.34:.2)),-1.25,1.25)*GW/2,GY,clamp(-dy/(cv.clientHeight*.42),.05,1.15)*GH);
    // Only the ball itself takes the finger, so the page still scrolls everywhere else.
    const grip=$('.ball-grip',sec);let keys=null;
    const shoot=()=>{shot={to:aim.clone(),from:kx,guess:Math.random()<.42?aim.x+(Math.random()-.5)*5:1-(aim.x-1)*.8};state='fly';t=0;fx('touch');fx('whoosh');aim=null;keys=null;};
    grip.addEventListener('pointerdown',e=>{if(state!=='aim')return;keys=null;hold={x:e.clientX,y:e.clientY};grip.setPointerCapture(e.pointerId);});
    grip.addEventListener('pointermove',e=>{if(!hold||state!=='aim')return;const dx=e.clientX-hold.x,dy=e.clientY-hold.y;aim=dy<-14||Math.abs(dx)>14?target(dx,dy):null;});
    grip.addEventListener('pointerup',()=>{if(hold&&aim&&state==='aim')shoot();else if(hold)say(bubble,tr('Drag the ball towards the goal.'));hold=null;aim=null;});
    grip.addEventListener('pointercancel',()=>{hold=null;aim=null;});
    grip.addEventListener('keydown',e=>{if(state!=='aim')return;const way={ArrowLeft:[-1.5,0],ArrowRight:[1.5,0],ArrowUp:[0,1.2],ArrowDown:[0,-1.2]}[e.key];
      if(way){e.preventDefault();keys=keys||[1,5];keys=[clamp(keys[0]+way[0],-13,15),clamp(keys[1]+way[1],1,15)];aim=new T.Vector3(keys[0],GY,keys[1]);}
      else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(aim)shoot();else{keys=[1,5];aim=new T.Vector3(1,GY,5);}}});
    grip.addEventListener('blur',()=>{if(keys){keys=null;aim=null;}});
    again.addEventListener('click',()=>{shots=[];state='aim';mood='';show();});
    window.penaltyBall=grip;window.penaltyTest=(x,z,g)=>{shot={to:new T.Vector3(x,GY,z),from:kx,guess:g};state='fly';t=0;};window.penaltyState=()=>[state,shots.slice()];
    const place=(w,h)=>{const c=new T.PerspectiveCamera();view(c,w/h);c.updateProjectionMatrix();c.updateMatrixWorld();const v=SPOT.clone().project(c);grip.style.transform=`translate(-50%,-50%) translate(${(v.x+1)/2*w}px,${(1-v.y)/2*h}px)`;grip.style.visibility=state==='aim'?'visible':'hidden';};
    loop(sec,(ctx,w,h,dt)=>{
      place(w,h);time+=dt;t+=dt;let clip='kit_walk',index=0,yaw=0,z=0,look=null;
      const before=kx;
      if(state==='aim'){kx+=reduced?0:dir*dt*5.2;if(kx>6)dir=-1;if(kx<-4)dir=1;ball.position.copy(SPOT);ball.rotation.set(0,0,0);}
      if(state==='fly'){
        const k=clamp(t/.62);side=Math.sign(shot.guess-shot.from)||1;kx+=clamp(shot.guess-side*5-kx,-1,1)*dt*13*smooth(t/.1);roll=side*.98*smooth((t-.1)/.5);z=Math.sin(clamp(t/.95)*Math.PI)*(shot.to.z>6?2.4:.7);
        ball.position.lerpVectors(SPOT,shot.to,k);ball.position.z=Math.max(.87,mix(SPOT.z,shot.to.z,k)+Math.sin(k*Math.PI)*1.1);ball.rotation.x-=dt*17;
        if(k>=1){const on=Math.abs(shot.to.x-1)<GW/2-.4&&shot.to.z<GH-.4,ax=Math.sin(roll),az=Math.cos(roll),along=clamp((shot.to.x-kx)*ax+(shot.to.z-z)*az,0,11.5),save=on&&Math.hypot(shot.to.x-kx-ax*along,shot.to.z-z-az*along)<2.9;shot.goal=on&&!save;shots.push(shot.goal);state='after';t=0;
          if(save){vel.set(side*4,-15,8);say(bubble,tr('Not today!'));fx('land');mood='kit_trick';}else if(on){vel.set(0,2.2,-1);say(bubble,tr('Okay… nice one.'));fx('bricks');mood='tired';}else{vel.set((shot.to.x-1)*.8,6,3);say(bubble,tr('Too far!'));mood='kit_trick';}show();}
      }
      if(state==='after'){
        vel.z-=30*dt;ball.position.addScaledVector(vel,dt);if(shot.goal){ball.position.y=Math.min(ball.position.y,GY+1.7);}else if(ball.position.y>6.4){ball.position.y=6.4;vel.y*=-.45;}if(ball.position.z<.87){ball.position.z=.87;if(vel.z<-3)fx('touch');vel.z*=-.55;vel.x*=.8;vel.y*=.8;}ball.rotation.x+=vel.y*dt;ball.rotation.y+=vel.x*dt;
        if(t>(mood==='tired'?3.3:2.6)){state=shots.length>=5?'over':'aim';if(state==='over'){const n=shots.filter(Boolean).length;say(bubble,tr(n>=4?'{n} out of 5. You should play for my team!':n>=2?'{n} out of 5. Good game!':'{n} out of 5. I’m a good keeper, no?',{n}),5200);}show();}
      }
      if(state==='after'&&mood==='tired'){roll*=Math.exp(-dt*(t<.35?0:7));clip=t<.6?'dev_wave':'tired';index=t<.6?7:Math.min(131,(t-.6)*50);yaw=t<.6?0:-.4;}
      else if(state==='after'||state==='over'){roll*=Math.exp(-dt*(t<.45?0:7));clip='dev_wave';index=state==='after'&&t>.8?Math.min(20,(t-.8)*12):state==='after'?7*(1-smooth((t-.4)/.4)):0;}
      else{const v=(kx-before)/Math.max(dt,.001);index=((time*(state==='fly'?24:11))%13+13)%13;yaw=clamp(v/9,-1,1)*.35-Math.PI/2*0;clip='dev_wave';index=state==='fly'?7*smooth(t/.15):0;yaw=state==='fly'?0:dir*.22;if(state==='aim'){roll=dir*.05;z=Math.abs(Math.sin(time*5.2))*.45;}}
      arrow.visible=!!aim;dots.forEach((d,i)=>{d.visible=!!aim;if(aim){const k=(i+1)/10;d.position.lerpVectors(SPOT,aim,k);d.position.z+=Math.sin(k*Math.PI)*1.1;}});if(aim){arrow.position.copy(aim);arrow.position.y-=.6;arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),aim.clone().sub(SPOT).normalize());}
      brick.set(ctx,w,h,{clip,index,outfit:'kit',place:[kx,GY-1.6,z,roll],yaw,look,light:300,extras:group,view});
      if(bubble.classList.contains('is-on'))pinTo(bubble,new T.Vector3(kx,GY-1.6,12.6+z),sec,view);
    });
  }
  brick.onReady(start);
})();
