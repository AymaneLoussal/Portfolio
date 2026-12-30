/* The CV printer: a brick-built printer feeds out the real CV page, which flies to the visitor. Downloading folds it into a paper plane. */
(() => {
  'use strict';
  const root=document.querySelector('[data-printer]'),brick=window.brick,T=window.THREE;
  if(!root||!brick||!T) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),button=root.querySelector('[data-print]'),label=button.querySelector('span'),download=root.querySelector('[data-cv-download]'),status=root.querySelector('.printer-status');
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},lin=h=>new T.Color(h).convertSRGBToLinear(),fx=k=>window.portfolioSound?.effect(k);
  const mat=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.28,envMapIntensity:.45,...o});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,1,80),machine=new T.Group();scene.add(machine);
  const PW=3.25,PL=PW*1684/1191,SLOT=1.62,FRONT=1.3,COLS=24,ROWS=44;

  // ---- The machine, brick by brick.
  function box(w,h,d,x,y,z,m){const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;machine.add(b);return b;}
  const dark=mat('#3b3f49'),deep=mat('#1c1e24'),yellow=mat('#f0b81a'),light=mat('#cfd2d8'),led=new T.MeshStandardMaterial({color:lin('#2fbf5f'),emissive:lin('#2fbf5f'),emissiveIntensity:1.4,roughness:.3});
  // Bricks with thin joints between them, offset row by row.
  for(let r=0;r<2;r++){const cuts=r?[-2.4,-1.2,.4,1.6,2.4]:[-2.4,-.8,.8,2.4];for(let i=0;i<cuts.length-1;i++) box(cuts[i+1]-cuts[i]-.03,.6,2.6,(cuts[i]+cuts[i+1])/2,2.24+r*.63,0,dark);}
  box(4.8,.2,2.66,0,1.83,0,yellow);box(4.8,.34,2.2,0,1.55,-.2,deep);
  for(const s of [-1,1]) box(.6,.36,2.6,s*2.1,1.54,0,dark);
  box(3.6,.07,.5,0,1.7,1.24,light);
  const dot=new T.CylinderGeometry(.21,.21,.17,24);for(let i=0;i<8;i++)for(const z of [-.75,-.15,.45]){const s=new T.Mesh(dot,dark);s.position.set((i-3.5)*.59,3.26,z);s.castShadow=true;machine.add(s);}
  // Blank sheets waiting in the tray behind.
  for(let i=0;i<4;i++){const s=box(3.1,1.7,.02,.02*i,3.75,-1-.04*i,mat('#f4f1ea',{roughness:.8}));s.rotation.x=-.2;}
  const lamp=new T.Mesh(new T.CylinderGeometry(.13,.13,.1,24),led);lamp.rotation.x=Math.PI/2;lamp.position.set(2,2.55,1.34);machine.add(lamp);
  const small=document.createElement('canvas');small.width=320;small.height=96;const sc=small.getContext('2d'),st=new T.CanvasTexture(small);st.encoding=T.sRGBEncoding;
  const panel=new T.Mesh(new T.PlaneGeometry(1.7,.51),new T.MeshBasicMaterial({map:st,toneMapped:false}));panel.position.set(-1.25,2.56,1.32);machine.add(panel);
  let shown='';function display(text,part){const key=text+Math.round(part*20);if(key===shown) return;shown=key;sc.fillStyle='#071014';sc.fillRect(0,0,320,96);sc.fillStyle='#7fe9f5';sc.font='700 38px "Hanken Grotesk",Arial,sans-serif';sc.fillText(text,20,48);sc.fillStyle='#17353b';sc.fillRect(20,66,280,12);sc.fillStyle='#ffd23f';sc.fillRect(20,66,280*part,12);st.needsUpdate=true;}

  // ---- The page. Every point of the sheet knows its flat place and its place on the folded plane.
  const geo=new T.PlaneGeometry(PW,PL,COLS,ROWS),pos=geo.attributes.position,flat=pos.array.slice(),dart=new Float32Array(flat.length);
  for(let i=0;i<pos.count;i++){const u=flat[i*3]/(PW/2),v=flat[i*3+1]/PL+.5,a=Math.abs(u),keel=.2;
    dart[i*3]=Math.sign(u)*Math.max(0,(a-keel)/(1-keel))*(1-v*.985)*1.35;dart[i*3+1]=(v-.5)*3.5;dart[i*3+2]=a<keel?-(1-a/keel)*.62*(1-v*.8):Math.max(0,(a-keel)/(1-keel))*.16*(1-v);}
  const map=new T.Texture();map.encoding=T.sRGBEncoding;map.anisotropy=8;map.generateMipmaps=true;
  const paper=new T.Group(),front=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.75,envMapIntensity:.25,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.62})),back=new T.Mesh(geo,new T.MeshStandardMaterial({color:lin('#f3efe6'),roughness:.8,side:T.BackSide,envMapIntensity:.25}));
  front.castShadow=true;front.frustumCulled=back.frustumCulled=false;paper.add(front,back);paper.visible=false;scene.add(paper);
  // The CV picture is fetched only when the visitor comes near the printer.
  let lang='',loaded=false,close=false;
  function page(next){if(!close) return;const code=next==='fr'?'fr':'en';if(code===lang) return;lang=code;const image=new Image();image.onload=()=>{if(code!==lang) return;map.image=image;map.needsUpdate=true;loaded=true;wake();};image.src='assets/cv/cv-'+code+'.webp';}

  let state='idle',t=0,time=0,on=false,raf=0,then=0,after=null,pace=1,lines=-1,printed=false,lean=[0,0],aim=[0,0];
  function shape(out,fold,wave){
    const p=pos.array;for(let i=0;i<pos.count;i++){const j=i*3,x=flat[j],y=flat[j+1];
      if(out<PL){const d=y+PL/2;if(d>out){p[j]=x;p[j+1]=SLOT;p[j+2]=.6;}else{const free=out-d;p[j]=x;p[j+1]=SLOT-free;p[j+2]=FRONT-.25+Math.min(1,free/.5)*.42+Math.sin(Math.min(1,free/PL)*2.4)*.32;}}
      else{p[j]=mix(x,dart[j],fold);p[j+1]=mix(y,dart[j+1],fold);p[j+2]=mix(Math.sin(y*1.3+time*7)*wave+Math.sin(x*1.1+time*5)*wave*.6,dart[j+2],fold);}}
    pos.needsUpdate=true;geo.computeVertexNormals();
  }
  // Paths as [time, x, y, z, turn x, turn y, turn z, size].
  const start=[0,0,SLOT-PL/2,FRONT+.35,0,0,0,1],near=[1,0,-.12,4.2,0,0,0,1];
  const FLY=[start,[.22,.7,-1.3,2.6,-.5,.35,-.2,.95],[.48,1.35,.9,1.2,.35,-.7,.3,.72],[.74,-1.1,.75,2.6,-.25,.6,-.22,.86],near];
  const LEAVE=[[0,0,-.12,4.2,-.5,0,0,.8],[.2,.2,-.9,3.6,-1.05,.2,-.5,.72],[.45,1.35,-.9,2.4,-1,.5,-1.1,.62],[.68,-.9,.6,1.8,-1,-.5,.9,.5],[.85,.4,1.9,.5,-.8,.3,-.6,.34],[1,2.6,3.3,-1.5,-.7,.4,-.8,.05]];
  function follow(path,at){let i=0;while(i<path.length-2&&at>path[i+1][0]) i++;const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)],u=clamp((at-b[0])/(c[0]-b[0]));
    const v=[1,2,3,4,5,6,7].map(k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u));
    paper.position.set(v[0],v[1],v[2]);paper.rotation.set(v[3],v[4],v[5]);paper.scale.setScalar(Math.max(.001,v[6]));}
  const tell=text=>{status.textContent=text;};
  function go(next){state=next;t=0;root.dataset.state=next;
    if(next==='print'){lines=-1;paper.visible=true;paper.position.set(0,0,0);paper.rotation.set(0,0,0);paper.scale.setScalar(1);tell('Printing…');}
    if(next==='fly') fx('whoosh');
    if(next==='hold'){printed=true;paper.visible=true;label.textContent='Print again';tell('Your copy is ready. Click the page to read it.');if(after){const f=after;after=null;f();}}
    if(next==='fold') fx('paper');
    if(next==='leave') fx('whoosh');
    if(next==='idle'){paper.visible=false;tell('Ready to print');}
    wake();}
  const LONG={print:2.3,fly:1.6,fold:.6,leave:1.7},NEXT={print:'fly',fly:'hold',fold:'leave',leave:'idle'};
  function step(dt){
    time+=dt;lean=lean.map((v,i)=>v+(aim[i]-v)*(1-Math.exp(-dt*5)));
    if(LONG[state]){t+=dt*pace/LONG[state];if(t>=1) go(NEXT[state]);}
    machine.position.set(0,0,0);let busy=0;
    if(state==='print'){
      // Fed line by line, like the real thing.
      const n=16,k=Math.min(n-1,Math.floor(t*n)),part=smooth((t*n-k)/.62);if(k!==lines){lines=k;fx('feed');}
      const out=(k+part)/n*PL;shape(Math.min(out,PL-.001),0,0);busy=t;machine.position.x=Math.sin(time*70)*.012;machine.position.y=Math.sin(time*53)*.008;}
    else if(state==='fly'){shape(PL,0,.07*Math.sin(Math.PI*clamp(t)));follow(FLY,smooth(t)*.35+t*.65);busy=1;}
    else if(state==='hold'){shape(PL,0,.006);follow(FLY,1);if(!reduced){paper.position.y+=Math.sin(time*1.4)*.05;paper.rotation.set(lean[1]*.12,lean[0]*.2,0);}busy=1;}
    else if(state==='fold'){const f=smooth(t);shape(PL,f,0);paper.position.set(0,-.12,4.2);paper.rotation.set(-.5*f,0,0);paper.scale.setScalar(1-.2*f);busy=1;}
    else if(state==='leave'){shape(PL,1,0);follow(LEAVE,t*t*.35+t*.65);}
    const blink=state==='print'?(Math.sin(time*24)>0?1.8:.2):1.4,c=lin(state==='print'?'#ff9a2e':'#2fbf5f');led.color.copy(c);led.emissive.copy(c);led.emissiveIntensity=blink;
    display(state==='print'?Math.round(busy*100)+' %':state==='idle'?'CV '+lang.toUpperCase():'OK',busy);
  }
  function frame(now){raf=0;if(!on||document.hidden) return;if(now-then<28) return wake();const dt=Math.min(.2,(now-then)/1000);then=now;
    const w=canvas.clientWidth,h=canvas.clientHeight,asp=w/h,tan=Math.tan(12*Math.PI/180),fit=Math.max(3.95/tan,2.85/tan/asp);cam.aspect=asp;cam.position.set(lean[0]*.5,1.6,fit);cam.lookAt(0,.55,0);cam.updateProjectionMatrix();
    step(dt);brick.render(ctx,w,h,scene,cam);if(!reduced||LONG[state]) wake();}
  function wake(){if(on&&!raf&&brick.ready) raf=requestAnimationFrame(frame);}
  function print(speed=1){if(state!=='idle'&&state!=='hold') return;if(!loaded) return;pace=speed;go(reduced?'hold':'print');}
  button.addEventListener('click',()=>print(1));
  // The file itself downloads at once through the plain link; the plane is only for show.
  download.addEventListener('click',()=>{
    if(reduced) return;const away=()=>{pace=1;go('fold');};
    if(state==='hold') away();else if(state==='print'||state==='fly'){after=away;pace=2.4;}else if(state==='idle'){after=away;print(2.4);}
  });
  canvas.addEventListener('click',()=>{if(state==='hold') document.querySelector('#cv .file-actions [data-cv-preview]').click();});
  document.addEventListener('portfolio:language',e=>{page(e.detail);if(state==='idle')shown='';wake();});
  addEventListener('pointermove',e=>{if(on&&e.pointerType==='mouse') aim=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1];},{passive:true});
  addEventListener('resize',wake);document.addEventListener('visibilitychange',wake);
  brick.onReady(()=>{
    scene.environment=brick.env();
    const add=(c,p,x,y,z,shadow)=>{const l=new T.SpotLight(c,1,0,.6,.8,2);l.color.multiplyScalar(p);l.position.set(x,y,z);if(shadow){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=8;l.shadow.camera.far=45;l.shadow.bias=-.0008;l.shadow.normalBias=.03;l.shadow.radius=5;}scene.add(l);};
    add(0xfff1dd,520,-6,10,17,true);add(0xffb066,700,10,8,-6);add(0x86dcff,220,-12,2,5);add(0xffffff,150,8,1,18);
    root.hidden=false;root.closest('.cv-desk').classList.add('has-printer');dispatchEvent(new Event('resize'));
    new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;then=performance.now();wake();},{threshold:.05}).observe(root);
    const early=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){close=true;page(document.documentElement.lang);early.disconnect();}},{rootMargin:'900px 0px'});early.observe(root);
    window.printerTest={state:()=>state,go:(s,at)=>{go(s);t=at;}};
  });
})();
