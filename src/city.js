/* Technologies as a brick city at night: one building each, taller the more projects use it. Choosing a project lights its buildings. */
(() => {
  'use strict';
  const stage=document.querySelector('[data-city]'),brick=window.brick,T=window.THREE;
  if(!stage||!brick||!T) return;
  const DATA=JSON.parse(stage.dataset.city),toolkit=document.querySelector('.toolkit'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),info=toolkit.querySelector('.city-info'),chips=toolkit.querySelector('.city-projects'),tabs=[...document.querySelectorAll('.tech-tabs [role=tab]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},lin=h=>new T.Color(h).convertSRGBToLinear(),fx=k=>window.portfolioSound?.effect(k);
  const tr=(key,vars={})=>(document.documentElement.lang==='fr'&&window.portfolioTranslations?.[key]||key).replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m);
  // Order of the signs in assets/tech/neon.webp, with the plastic colour of each building.
  const SIGN=['JavaScript','React','Next.js','HTML','CSS','Tailwind CSS','Three.js','Node.js','Express','NestJS','Laravel','PHP','MongoDB','PostgreSQL','MySQL','SQLite','Docker','Git','GitHub','Figma','Playwright'];
  const BODY=['#d9a90f','#1590b4','#4d5768','#cf4a1e','#2a58c4','#1292a4','#59606e','#3c8a3a','#5a6472','#c3223f','#d43527','#6470ae','#1f8f49','#2f6694','#0f7390','#1573ac','#1f78cf','#d84d2b','#4a505c','#8347d8','#2f9b45'];
  const GLOW=['#ffd23f','#35d3f5','#9cc4ff','#ff6a3a','#4a8bff','#2fd9ea','#9cc4ff','#66e05c','#9cc4ff','#ff3d63','#ff5545','#93a0ff','#38d873','#5aa2e6','#35b4d6','#3aa8f0','#46a5ff','#ff6a45','#9cc4ff','#b878ff','#55dd72'];
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,2,1,200),town=new T.Group();scene.add(town);scene.fog=new T.Fog(0x0b1024,60,120);
  const COL=2.95,FLOOR=.52,W=1.62,ROWS={7:[2,3,2],5:[2,1,2],4:[1,2,1],6:[2,2,2],3:[1,2]},ROW_Z=[3,-1,-5],STEP=1.3;
  const mat=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.32,envMapIntensity:.3,...o});
  const all=[],zones=[],stud=new T.CylinderGeometry(.17,.17,.12,14),studs=[];

  function skin(floors,lit){   // brick joints and doors, or only the lit windows
    const c=document.createElement('canvas');c.width=96;c.height=40*floors;const g=c.getContext('2d');g.fillStyle=lit?'#000':'#fff';g.fillRect(0,0,96,c.height);
    for(let f=0;f<floors;f++){const y=c.height-(f+1)*40;if(!lit){g.fillStyle='#0008';g.fillRect(0,y,96,2);g.fillRect(f%2?32:64,y,2,40);}
      for(let i=0;i<3;i++){const door=f===0&&i===1;if(lit){if(!door&&seed()>.2){g.fillStyle=['#ffd08a','#ffb95c','#ffe6b8'][seed()*3|0];g.fillRect(12+i*27,y+10,17,21);}else if(door){g.fillStyle='#ffdca0';g.fillRect(39,y+8,18,5);}}
        else{g.fillStyle=door?'#2a1c12':'#1a1f2b';g.fillRect(door?38:11+i*27,y+(door?8:9),door?20:19,door?32:23);}}}
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;
  }
  let s0=7;const seed=()=>(s0=(s0*16807)%2147483647)/2147483647;
  const word=(text,size=64,w=640)=>{const c=document.createElement('canvas');c.width=w;c.height=96;const g=c.getContext('2d');g.font=`700 ${size}px "Hanken Grotesk",Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe3b4';g.fillText(text,w/2,50);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;};
  const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.35,'#ffffff66');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
  const glow=(c,o=1)=>new T.MeshBasicMaterial({map:halo,color:lin(c),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});

  // ---- The town plan: four districts side by side, small houses in front and towers up the hill.
  let signs=null;
  function build(){
    const widths=DATA.zones.map(z=>Math.max(...(ROWS[z.tech.length]||[3,3,3]))),gap=1.1,total=widths.reduce((s,w)=>s+w*COL+gap,-gap);let left=-total/2;
    DATA.zones.forEach((z,i)=>{
      const w=widths[i]*COL,x=left+w/2;left+=w+gap;const zone={x,w,name:z.name,items:[]};zones.push(zone);
      const order=z.tech.map(n=>({name:n,used:DATA.used[n]||[],id:SIGN.indexOf(n)})).sort((a,b)=>a.used.length-b.used.length);let k=0;
      (ROWS[order.length]||[3,3,3]).forEach((count,row)=>{for(let j=0;j<count&&k<order.length;j++,k++){
        const t=order[k],floors=Math.min(9,2+Math.round(t.used.length*.8)),h=floors*FLOOR,g=new T.Group();
        g.position.set(x+(j-(count-1)/2)*COL,row*STEP,ROW_Z[row]);
        const side=mat(BODY[t.id],{map:skin(floors),emissive:0xffffff,emissiveMap:skin(floors,true)}),top=mat(BODY[t.id]),body=new T.Mesh(new T.BoxGeometry(W,h,W),[side,side,top,top,side,side]);
        body.position.y=h/2;body.castShadow=body.receiveShadow=true;g.add(body);
        const edge=new T.Mesh(new T.BoxGeometry(W+.12,.12,W+.12),top);edge.position.y=h;g.add(edge);
        for(const a of [-.42,.42])for(const b of [-.42,.42]){const s=new T.Mesh(stud,top);s.position.set(a,h+.11,b);g.add(s);}
        const pole=new T.Mesh(new T.CylinderGeometry(.035,.035,.42,8),mat('#6a6f7a'));pole.position.y=h+.25;g.add(pole);
        const map=signs.clone();map.needsUpdate=true;map.repeat.set(1/6,1/4);map.offset.set(t.id%6/6,1-(Math.floor(t.id/6)+1)/4);
        const sign=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false}));sign.scale.setScalar(2.5);sign.position.y=h+1.52;g.add(sign);
        const pool=new T.Mesh(new T.PlaneGeometry(4.4,3.2),glow(GLOW[t.id],.5));pool.rotation.x=-Math.PI/2;pool.position.set(0,.03,1.1);g.add(pool);
        const u={...t,zone:i,g,body,side,top,base:top.color.clone(),sign,pool,h,on:1,lift:0,grow:reduced?1:0,delay:.12*k+i*.22,blink:0};body.userData.u=u;sign.userData.u=u;town.add(g);all.push(u);zone.items.push(u);}});
      zone.plate=new T.Mesh(new T.PlaneGeometry(6,.9),new T.MeshBasicMaterial({transparent:true,toneMapped:false,fog:false}));zone.plate.rotation.x=-Math.PI/2;zone.plate.position.set(x,.03,4.95);town.add(zone.plate);
    });
    const wide=total+9,ground=(h,d,y,z,c)=>{const m=new T.Mesh(new T.BoxGeometry(150,h,d),mat(c));m.position.set(0,y,z);m.receiveShadow=true;town.add(m);return m;};
    ground(.6,30,-.3,1,'#1a2030');for(let r=1;r<3;r++) ground(STEP,12,r*STEP-STEP/2,ROW_Z[r]-6+1.45,r===1?'#1e2536':'#232b3f');
    ground(.06,2.3,.03,7,'#0f121a');
    const dash=new T.InstancedMesh(new T.BoxGeometry(.8,.02,.09),new T.MeshBasicMaterial({color:lin('#ffd9a0')}),Math.floor(wide/1.6)),m=new T.Matrix4();for(let i=0;i<dash.count;i++) dash.setMatrixAt(i,m.makeTranslation((i-(dash.count-1)/2)*1.6,.07,7));town.add(dash);
    // Studs along every kerb and step.
    for(let x=-wide/2+.4;x<wide/2;x+=.8){studs.push([x,0,5.6],[x,0,8.5],[x,0,9.3]);for(let r=1;r<3;r++) studs.push([x,r*STEP,ROW_Z[r]+1.15]);}
    const field=new T.InstancedMesh(stud,mat('#28314a'),studs.length);studs.forEach(([x,y,z],i)=>field.setMatrixAt(i,m.makeTranslation(x,y+.05,z)));town.add(field);
    // Strips of light on the steps, as on the walls of the set.
    for(let r=1;r<3;r++){const l=new T.Mesh(new T.BoxGeometry(150,.05,.05),new T.MeshBasicMaterial({color:0xffdca8,toneMapped:false}));l.position.set(0,r*STEP-.1,ROW_Z[r]+1.47);town.add(l);}
    for(const x of [zones[0].x-zones[0].w/2-.7,...zones.map(z=>z.x+z.w/2+.55)]){const p=new T.Mesh(new T.CylinderGeometry(.05,.07,1.9,8),mat('#3a4152')),b=new T.Mesh(new T.BoxGeometry(.3,.12,.3),new T.MeshBasicMaterial({color:0xffe2b0,toneMapped:false})),f=new T.Mesh(new T.PlaneGeometry(4,2.6),glow('#ff9d4a',.55));p.position.set(x,.95,5.7);b.position.set(x,1.92,5.7);f.rotation.x=-Math.PI/2;f.position.set(x,.075,6.3);town.add(p,b,f);}
    for(let i=0;i<5;i++) makeCar(i,wide);
    const pts=[];for(let i=0;i<420;i++) pts.push((seed()-.5)*170,seed()*62-6,-70);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pts,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xc9d6ff,size:.22,fog:false,toneMapped:false,transparent:true,opacity:.75})));
    moon=new T.Mesh(new T.CircleGeometry(2.1,48),new T.MeshBasicMaterial({color:0xfff3d8,toneMapped:false,fog:false}));const mh=new T.Mesh(new T.PlaneGeometry(17,17),glow('#8fa8ff',.5));mh.position.z=-.1;moon.add(mh);moon.position.set(21,17,-60);scene.add(moon);
    names();
  }
  let moon,built=false;const cars=[];
  function makeCar(i,wide){const g=new T.Group(),c=mat(['#d8382b','#f0b81a','#2a62d0','#f1ece0','#2f9b45'][i]),b=new T.Mesh(new T.BoxGeometry(1.05,.3,.56),c),r=new T.Mesh(new T.BoxGeometry(.5,.24,.5),mat('#141821'));b.position.y=.32;r.position.set(-.06,.58,0);b.castShadow=true;g.add(b,r);
    for(const x of [-.32,.32])for(const z of [-.27,.27]){const w=new T.Mesh(new T.CylinderGeometry(.14,.14,.1,14),mat('#0b0c10'));w.rotation.x=Math.PI/2;w.position.set(x,.17,z);g.add(w);}
    const way=i%2?-1:1,f=new T.Mesh(new T.PlaneGeometry(2.6,1.1),glow('#fff0c8',.8)),k=new T.Mesh(new T.BoxGeometry(.04,.1,.46),new T.MeshBasicMaterial({color:0xff3a2a,toneMapped:false})),l=new T.Mesh(new T.BoxGeometry(.04,.1,.46),new T.MeshBasicMaterial({color:0xfff4d0,toneMapped:false}));f.rotation.x=-Math.PI/2;f.position.set(1.6,.09,0);k.position.set(-.54,.36,0);l.position.set(.54,.36,0);g.add(f,k,l);
    g.rotation.y=way<0?Math.PI:0;g.position.set((seed()-.5)*wide,.06,way<0?6.45:7.55);town.add(g);cars.push({g,way,v:2.2+seed()*1.8,wide:wide/2+1});}
  function names(){for(const z of zones){z.plate.material.map?.dispose();z.plate.material.map=word(tr(z.name));z.plate.material.needsUpdate=true;}}

  // ---- Threads of light between the buildings of one project.
  const threads=new T.Group();town.add(threads);let pulses=[],drawn=1;
  function thread(list){
    threads.children.forEach(o=>o.geometry.dispose());threads.clear();pulses=[];drawn=reduced?1:0;const L=[...list].sort((a,b)=>a.g.position.x-b.g.position.x);
    for(let i=0;i<L.length-1;i++){const p=u=>new T.Vector3(u.g.position.x,u.g.position.y+u.h+.15,u.g.position.z+.5),a=p(L[i]),b=p(L[i+1]),c=a.clone().lerp(b,.5);c.y=Math.max(a.y,b.y)+1.1+a.distanceTo(b)*.2;
      const curve=new T.QuadraticBezierCurve3(a,c,b),tube=new T.Mesh(new T.TubeGeometry(curve,48,.045,8),new T.MeshBasicMaterial({color:lin('#ffc06a'),toneMapped:false,fog:false}));tube.userData.n=tube.geometry.index.count;threads.add(tube);
      for(let k=0;k<2;k++){const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xfff0c8,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false}));s.scale.setScalar(.75);threads.add(s);pulses.push([s,curve,k/2]);}}
  }

  // ---- He lives here: the same live character walks along the street.
  const he={c:document.createElement('canvas').getContext('2d'),x:-7,to:-7,face:1,clip:'',i:0,act:'',key:''};let hero;
  function character(){he.tex=new T.CanvasTexture(he.c.canvas);he.tex.encoding=T.sRGBEncoding;hero=new T.Sprite(new T.SpriteMaterial({map:he.tex,transparent:true,depthWrite:false,toneMapped:false,fog:false}));hero.center.set(.5,.055);hero.scale.setScalar(4.3);hero.position.set(he.x,.02,9);town.add(hero);}
  function live(dt){
    const d=he.to-he.x;let clip='dev_turn',index=0,yaw=0;
    if(he.act){he.i+=dt*13;const n=he.act==='dev_flip'?34:20;if(he.i>=n){he.act='';}else{clip=he.act;index=he.i;}}
    if(!he.act&&Math.abs(d)>.08&&!reduced){he.face=Math.sign(d);const run=Math.min(Math.abs(d),dt*(zoomed?3:4.2));he.x+=run*he.face;he.i=(he.i+dt*15)%13;const st=Math.floor(he.i/6.5);if(st!==he.st){he.st=st;fx('step');}clip='dev_walk';index=he.i;yaw=he.face>0?0:Math.PI;if(Math.abs(he.to-he.x)<=.08&&he.greet){he.greet=false;he.act='dev_wave';he.i=0;}}
    else if(reduced) he.x=he.to;
    hero.position.x=he.x;const key=clip+Math.round(index*1.5)+he.face+(clip==='dev_walk');if(key===he.key) return;he.key=key;
    const was=he.c.canvas.width;brick.guide(he.c,250,{clip,index,yaw,outfit:'dev',world:'home'});if(he.c.canvas.width!==was){he.tex.dispose();}he.tex.needsUpdate=true;
  }
  const walkTo=(x,greet)=>{he.to=x;he.greet=!!greet;};

  // ---- State: the whole city, one district, one project or one building.
  let project='',zoomed=false,zone=0,picked=null,hover=null,seen=false,on=false,raf=0,then=0,time=0,hold=null,yaw=0,lean=[0,0],aim=[0,0];
  const small=()=>stage.clientWidth<700,view={x:0,w:31,h:15.6,y:4.35};
  const list=()=>project?all.filter(u=>u.used.includes(project)):all;
  function tell(u=hover||picked){
    info.textContent=u?u.name+' · '+(u.used.length>9?tr('used in every project'):u.used.length?tr('used in {list}',{list:u.used.join(', ')}):tr('in my toolbox')):project?tr('{p} is built with {list}.',{p:project,list:list().filter(q=>q.used.length<=9).map(q=>q.name).join(', ')}):tr('Every building is a technology. The more projects use it, the taller it is.');
  }
  function mark(){chips.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.project===project&&(project!==''||!zoomed))));toolkit.classList.toggle('is-zoomed',zoomed);tell();wake();}
  function choose(name){
    project=name;picked=null;const L=list().filter(u=>u.used.length<=9);thread(name?L:[]);
    if(small()){const best=zones.map((z,i)=>[z.items.filter(u=>L.includes(u)).length,i]).sort((a,b)=>b[0]-a[0])[0][1];if(name) go(best,true);}else zoomed=false;
    if(name){all.forEach(u=>{u.blink=L.includes(u)?.7:0;});fx('whoosh');setTimeout(()=>fx('bricks'),160);walkTo(L.reduce((s,u)=>s+u.g.position.x,0)/L.length,true);}
    mark();
  }
  function go(i,keep){zone=(i+zones.length)%zones.length;zoomed=true;if(!keep){project='';picked=null;thread([]);}walkTo(zones[zone].x+(small()?0:-zones[zone].w*.32),true);if(tabs[zone].getAttribute('aria-selected')!=='true') tabs[zone].click();mark();}
  function pick(u){picked=u;u.blink=.7;fx('snap');walkTo(u.g.position.x,true);tell();wake();}

  function step(dt){
    time+=dt;lean=lean.map((v,i)=>v+(aim[i]-v)*(1-Math.exp(-dt*4)));if(!hold) yaw*=Math.exp(-dt*2.2);
    const lit=new Set(list()),z=zones[zone],slow=small(),asp=stage.clientWidth/stage.clientHeight,goal=zoomed?{x:z.x,w:z.w+(slow?.6:4.5),h:slow?16.4:14.6,y:slow?4.4:4.5}:{x:0,w:32.5,h:15.6,y:4.35},e=reduced?1:1-Math.exp(-dt*3.2);
    for(const k in view) view[k]+=(goal[k]-view[k])*e;
    const tan=Math.tan(12*Math.PI/180),d=Math.max(view.w/2/tan/asp,view.h/2/tan),a=yaw+lean[0]*.05,p=.36-lean[1]*.03;
    cam.aspect=asp;cam.position.set(view.x+Math.sin(a)*Math.cos(p)*d,view.y+Math.sin(p)*d,1.5+Math.cos(a)*Math.cos(p)*d);cam.lookAt(view.x,view.y,1.5);cam.updateProjectionMatrix();scene.fog.near=d+4;scene.fog.far=d+55;
    for(const u of all){
      if(u.grow<1&&seen){u.delay-=dt;if(u.delay<0){const was=u.grow;u.grow=Math.min(1,u.grow+dt*1.5);if(!was) fx('snap');if(u.grow===1) u.blink=.7;}}
      // Buildings go up with a small overshoot, then the sign comes on.
      const q=u.grow,rise=q>=1?1:1-Math.pow(1-q,3)*(1-q*.3)+Math.sin(q*Math.PI)*.06;u.body.parent.scale.set(1,Math.max(.001,rise),1);u.sign.scale.set(2.5*(1+u.lift*.14),2.5*(1+u.lift*.14)/Math.max(.05,rise),1);
      const want=lit.has(u)?zoomed&&!project&&u.zone!==zone?.3:1:0;u.on+=(want-u.on)*(reduced?1:1-Math.exp(-dt*6));u.lift+=((hover===u||picked===u?1:0)-u.lift)*(1-Math.exp(-dt*9));
      let f=1;if(u.blink>0&&!reduced){u.blink-=dt;f=Math.sin(u.blink*61)*Math.sin(u.blink*23)>-.15?1:.25;}
      const k=mix(.13,1,u.on);u.side.color.copy(u.base).multiplyScalar(k);u.top.color.copy(u.side.color);u.side.emissiveIntensity=mix(.02,1.15,u.on)*(1+u.lift*.35)*(q<1?0:f);
      u.sign.material.opacity=(q<1?0:mix(.13,1,u.on)*f);u.pool.material.opacity=(q<1?0:u.on*(.42+u.lift*.4)*f);
    }
    drawn=Math.min(1,drawn+dt*1.1);threads.children.forEach(o=>{if(o.isMesh) o.geometry.setDrawRange(0,Math.floor(o.userData.n*smooth(drawn)/3)*3);});for(const [s,c,o] of pulses){s.visible=drawn===1;s.position.copy(c.getPoint((time*.4+o)%1));}
    if(!reduced) for(const c of cars){c.g.position.x+=c.way*c.v*dt;if(Math.abs(c.g.position.x)>c.wide) c.g.position.x=-c.way*c.wide;}
    live(dt);
  }
  function frame(now){raf=0;if(!on||document.hidden) return;if(now-then<30) return wake();const dt=Math.min(.08,(now-then)/1000);then=now;step(dt);brick.render(ctx,stage.clientWidth,stage.clientHeight,scene,cam);if(!reduced||hold) wake();}
  function wake(){if(on&&!raf&&built) raf=requestAnimationFrame(frame);}

  const ray=new T.Raycaster(),point=new T.Vector2();
  function under(e){if(!all.length) return null;const q=canvas.getBoundingClientRect();point.set((e.clientX-q.left)/q.width*2-1,1-(e.clientY-q.top)/q.height*2);ray.setFromCamera(point,cam);const h=ray.intersectObjects([hero,...all.map(u=>u.body),...all.map(u=>u.sign)]).filter(x=>x.object!==hero||Math.abs(x.uv.x-.5)<.15&&x.uv.y<.75)[0];return h?h.object===hero?'he':h.object.userData.u:null;}
  canvas.addEventListener('pointerdown',e=>{hold={x:e.clientX,from:e.clientX,far:0,type:e.pointerType};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(hold){const dx=e.clientX-hold.x;hold.x=e.clientX;hold.far+=Math.abs(dx);if(hold.far>6) yaw=clamp(yaw-dx*.004,-.75,.75);wake();return;}
    if(e.pointerType==='mouse'){const h=under(e),u=h==='he'?null:h;canvas.style.cursor=h?'pointer':'grab';if(u!==hover){hover=u;tell();}}});
  const drop=e=>{if(!hold) return;const h=hold;hold=null;
    if(h.far<7&&e.type==='pointerup'){const u=under(e);if(u==='he'){he.act='dev_flip';he.i=0;fx('whoosh');}else if(u) pick(u);}
    else if(zoomed&&h.type!=='mouse'&&Math.abs(e.clientX-h.from)>50) go(zone+(e.clientX<h.from?1:-1),!!project);wake();};
  canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);canvas.addEventListener('pointerleave',()=>{hover=null;tell();});
  addEventListener('pointermove',e=>{if(on&&e.pointerType==='mouse') aim=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1];},{passive:true});
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{if(all.length&&(zone!==i||!zoomed)) go(i);}));
  chips.addEventListener('click',e=>{const b=e.target.closest('button');if(!b) return;if(b.dataset.project===''&&small()){project='';picked=null;thread([]);zoomed=false;mark();}else choose(b.dataset.project);});
  document.addEventListener('portfolio:language',()=>{if(all.length) names();tell();});
  let wasSmall=null;const fit=()=>{const s=small();if(s!==wasSmall&&all.length){wasSmall=s;zoomed=s;mark();}wake();};addEventListener('resize',fit);document.addEventListener('visibilitychange',wake);
  brick.onReady(()=>{
    scene.environment=brick.env();stage.hidden=false;toolkit.classList.add('is-3d');
    const sun=new T.DirectionalLight(0xa9bcff,2.1);sun.position.set(-14,24,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:16,bottom:-12,near:4,far:70});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=4;
    const warm=new T.DirectionalLight(0xffa860,.7);warm.position.set(16,6,10);scene.add(sun,warm,new T.HemisphereLight(0x7f92e8,0x3a2616,1.1));
    new IntersectionObserver((e,o)=>{if(!e.some(x=>x.isIntersecting)) return;o.disconnect();
      // The signs are fetched, and the city built, only when the visitor comes near.
      const image=new Image();image.onload=()=>document.fonts.ready.then(async()=>{signs=new T.Texture(image);signs.encoding=T.sRGBEncoding;signs.anisotropy=8;build();character();await brick.warm(scene,cam);built=true;fit();window.cityTest={all,choose,go,skip:()=>all.forEach(u=>{u.delay=0;u.grow=1;u.blink=0;}),state:()=>({project,zoomed,zone,x:he.x}),spot:n=>{const u=all.find(q=>q.name===n),v=u.g.position.clone();v.y+=u.h*.6;v.project(cam);const r=canvas.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];}};wake();});image.src='assets/tech/neon.webp';},{rootMargin:'800px 0px'}).observe(stage);
    new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;then=performance.now();wake();},{threshold:.05}).observe(stage);
    new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){seen=true;o.disconnect();}},{threshold:.35}).observe(stage);
    tell();brick.relayout();
  });
})();
