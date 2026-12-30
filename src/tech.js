/* Technologies as real bricks: they drop in, snap onto the plate, and can be spun by hand. */
(() => {
  'use strict';
  const stage=document.querySelector('[data-tech]'),brick=window.brick;
  if(!stage||!brick||!window.THREE)return;
  const T=THREE,canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),panels=[...document.querySelectorAll('.tech-panel')],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BODY={JavaScript:'#f0c419',React:'#1897b8','Next.js':'#33363d',HTML:'#d8481f',CSS:'#2456c7','Tailwind CSS':'#0f9fb5',Laravel:'#d92c22',PHP:'#6470a8','Node.js':'#3c8a3a',Express:'#4b4f58',NestJS:'#c8203f',MongoDB:'#1f8f49',PostgreSQL:'#2c5f8c',MySQL:'#0b6a86',SQLite:'#1277b0',Figma:'#8a45e0','Three.js':'#3a3d45',Git:'#dd4a28',GitHub:'#353840',Docker:'#1a78d6',Playwright:'#2a9a3f'};
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(22,2,1,80),row=new T.Group(),plates=new T.Group();scene.add(row,plates);
  const W=2.3,H=2.5,D=1.15,GAP=2.95,ROW=4.1;
  const linear=hex=>new T.Color(hex).convertSRGBToLinear();

  // One moulded brick: soft edges and two studs, no lettering on them.
  const shape=new T.Shape(),r=.1,x=W/2-.06,y=H/2-.06;
  shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
  const body=new T.ExtrudeGeometry(shape,{depth:D-.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:4,curveSegments:6});body.translate(0,0,-(D-.12)/2);
  const studProfile=[[0,.24],[.3,.24],[.335,.225],[.35,.19],[.35,0]].map(([a,b])=>new T.Vector2(a,b)).reverse(),stud=new T.LatheGeometry(studProfile,28);
  const face=new T.PlaneGeometry(W-.22,H-.22);
  const cache={};
  function print(name,src){
    if(cache[name])return cache[name];
    const c=document.createElement('canvas');c.width=512;c.height=560;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;cache[name]=t;
    const draw=image=>{g.clearRect(0,0,512,560);g.fillStyle='#f7f3ea';g.beginPath();const q=34;g.moveTo(q,0);g.arcTo(512,0,512,560,q);g.arcTo(512,560,0,560,q);g.arcTo(0,560,0,0,q);g.arcTo(0,0,512,0,q);g.fill();
      if(image)g.drawImage(image,126,70,260,260);g.fillStyle='#17181c';g.textAlign='center';let s=72;do{g.font=`700 ${s}px "Hanken Grotesk",Arial,sans-serif`;s-=3;}while(g.measureText(name).width>452);g.fillText(name,256,458);t.needsUpdate=true;wake();};
    draw();const image=new Image();image.onload=()=>document.fonts.ready.then(()=>draw(image));image.src=src;return t;
  }
  let bricks=[],leaving=[],current=-1,on=false,raf=0,then=0,time=0,hover=null,hold=null,cols=6,rows=1,lean=[0,0],aim=[0,0],lastY=scrollY,push=0;
  const plateMat=new T.MeshStandardMaterial({color:linear('#1b1d22'),roughness:.3,envMapIntensity:.5});
  function make(name,src){
    const m=new T.MeshStandardMaterial({color:linear(BODY[name]||'#3a3d45'),roughness:.24,envMapIntensity:.45}),g=new T.Group(),b=new T.Mesh(body,m);b.castShadow=b.receiveShadow=true;g.add(b);
    for(const sx of [-.58,.58]){const s=new T.Mesh(stud,m);s.position.set(sx,H/2,0);s.castShadow=true;g.add(s);}
    const f=new T.Mesh(face,new T.MeshStandardMaterial({map:print(name,src),roughness:.34,alphaTest:.5,envMapIntensity:.4}));f.position.z=D/2+.004;g.add(f);
    const k=f.clone();k.rotation.y=Math.PI;k.position.z=-D/2-.004;g.add(k);
    g.userData={name,yaw:0,pitch:0,vy:0,vp:0,lift:0,fall:0,speed:0,landed:false,delay:0};b.userData.owner=f.userData.owner=k.userData.owner=g;return g;
  }
  function place(){
    const n=bricks.length;cols=Math.min(n,stage.clientWidth<620?3:6);rows=Math.ceil(n/cols);
    bricks.forEach((b,i)=>{const line=Math.floor(i/cols),count=Math.min(cols,n-line*cols);b.userData.x=(i%cols-(count-1)/2)*GAP;b.userData.y=((rows-1)/2-line)*ROW;});
    plates.clear();const wide=Math.max(cols,stage.clientWidth<620?3:6)*GAP+.7;
    for(let l=0;l<rows;l++){const y0=((rows-1)/2-l)*ROW-H/2,p=new T.Mesh(new T.BoxGeometry(wide,.34,2.6),plateMat);p.position.set(0,y0-.17,.1);p.receiveShadow=true;plates.add(p);
      const count=Math.floor(wide/.98),dots=new T.InstancedMesh(stud,plateMat,count),m=new T.Matrix4();for(let i=0;i<count;i++)dots.setMatrixAt(i,m.makeScale(.8,.6,.8).setPosition((i-(count-1)/2)*.98,y0,.98));dots.receiveShadow=true;plates.add(dots);}
    // Few bricks stay a sensible size; many still fit.
    const asp=stage.clientWidth/stage.clientHeight,tan=Math.tan(11*Math.PI/180),fit=Math.max((wide+.6)/2/tan/asp,(rows*ROW+.5)/2/tan);cam.aspect=asp;cam.position.set(0,1.5+fit*.07,fit+1.4);cam.lookAt(0,.12,0);cam.updateProjectionMatrix();
  }
  function show(i){
    if(i===current||i<0)return;current=i;hover=null;hold=null;
    leaving.forEach(b=>row.remove(b));leaving=bricks;leaving.forEach((b,k)=>{b.userData.out=k*.03;b.userData.speed=7+Math.random()*2;b.userData.vp=3+Math.random()*4;b.userData.vy=(Math.random()-.5)*8;});
    bricks=[...panels[i].querySelectorAll('li')].map((li,k)=>{const b=make([...li.childNodes].find(n=>n.nodeType===3&&n.data.trim()).data.trim(),li.querySelector('img').src),u=b.userData;u.delay=.16+k*.09;u.fall=reduced?0:7.5;u.landed=reduced;u.yaw=reduced?0:(Math.random()-.5)*5;u.pitch=reduced?0:(Math.random()-.5)*2.4;b.visible=reduced;row.add(b);return b;});
    place();if(reduced)leaving.splice(0).forEach(b=>row.remove(b));wake();
  }
  const spring=(value,speed,goal,k,c,dt)=>{speed+=((goal-value)*k-speed*c)*dt;return [value+speed*dt,speed];};
  function step(dt){
    time+=dt;push*=Math.exp(-dt*3);lean=lean.map((v,i)=>v+(aim[i]-v)*(1-Math.exp(-dt*5)));
    row.rotation.set(0,0,0);
    bricks.forEach((b,i)=>{const u=b.userData;if(u.delay>0){u.delay-=dt;b.visible=false;return;}b.visible=true;
      if(!u.landed||u.fall>0||u.speed){u.speed-=34*dt;u.fall+=u.speed*dt;if(u.fall<=0){u.fall=0;if(!u.landed){u.landed=true;window.portfolioSound?.effect('snap');}u.speed=u.speed<-3?-u.speed*.24:0;}}
      const still=reduced?0:Math.sin(time*.9+i*.8)*.13,goalYaw=Math.round(u.yaw/(2*Math.PI))*2*Math.PI+still+lean[0]*.42+push,goalPitch=lean[1]*.22;
      if(hold?.b!==b){[u.yaw,u.vy]=spring(u.yaw,u.vy,goalYaw,hold||!u.landed?26:34,u.landed?5.2:7,dt);[u.pitch,u.vp]=spring(u.pitch,u.vp,goalPitch,60,8,dt);}
      u.lift+=((hover===b||hold?.b===b?.34:0)-u.lift)*(1-Math.exp(-dt*10));
      b.position.set(u.x,u.y+u.fall+u.lift,u.lift*1.4);b.rotation.set(u.pitch,u.yaw,0);b.scale.setScalar(1);});
    for(const b of [...leaving]){const u=b.userData;u.out-=dt;if(u.out>0)continue;u.speed-=30*dt;b.position.y+=u.speed*dt;b.position.z+=2.4*dt;b.rotation.x+=u.vp*dt;b.rotation.y+=u.vy*dt;b.scale.setScalar(Math.max(.01,b.scale.x-dt*1.5));if(b.scale.x<.05||b.position.y<-9){row.remove(b);leaving.splice(leaving.indexOf(b),1);}}
  }
  function frame(now){
    raf=0;if(!on||document.hidden)return;if(now-then<30){wake();return;}
    const dt=Math.min(.05,(now-then)/1000);then=now;for(let i=0;i<2;i++)step(dt/2);brick.render(ctx,stage.clientWidth,stage.clientHeight,scene,cam);
    if(!reduced||hold)wake();
  }
  function wake(){if(on&&!raf&&brick.ready)raf=requestAnimationFrame(frame);}
  const ray=new T.Raycaster(),point=new T.Vector2();
  function under(e){const q=canvas.getBoundingClientRect();point.set((e.clientX-q.left)/q.width*2-1,1-(e.clientY-q.top)/q.height*2);ray.setFromCamera(point,cam);row.updateMatrixWorld(true);return ray.intersectObjects(bricks,true).map(h=>h.object.userData.owner).find(Boolean)||null;}
  canvas.addEventListener('pointermove',e=>{
    if(hold){const dx=e.clientX-hold.x,dy=e.clientY-hold.y,dt=Math.max(8,e.timeStamp-hold.t)/1000,u=hold.b.userData;hold.far+=Math.abs(dx)+Math.abs(dy);u.yaw+=dx*.012;u.pitch=Math.max(-1,Math.min(1,u.pitch+(e.pointerType==='mouse'?dy*.008:0)));u.vy=u.vy*.5+dx*.012/dt*.5;hold.x=e.clientX;hold.y=e.clientY;hold.t=e.timeStamp;return;}
    if(e.pointerType==='mouse'){hover=under(e);canvas.style.cursor=hover?'grab':'';}});
  canvas.addEventListener('pointerleave',()=>{hover=null;});
  canvas.addEventListener('pointerdown',e=>{const b=under(e);if(!b||!b.userData.landed)return;hold={b,x:e.clientX,y:e.clientY,t:e.timeStamp,far:0};b.userData.vy=0;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';wake();});
  const drop=e=>{if(!hold)return;const u=hold.b.userData;if(hold.far<7&&e.type==='pointerup'){u.vy=17;u.speed=8.5;u.fall=.01;u.landed=false;window.portfolioSound?.effect('whoosh');}else if(e.timeStamp-hold.t>90)u.vy=0;u.vy=Math.max(-26,Math.min(26,u.vy));hold=null;canvas.style.cursor='';wake();};
  canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);
  addEventListener('pointermove',e=>{if(on&&e.pointerType==='mouse')aim=[e.clientX/innerWidth*2-1,(e.clientY/innerHeight*2-1)];},{passive:true});
  // Scrolling past gives the whole row a push.
  addEventListener('scroll',()=>{const d=scrollY-lastY;lastY=scrollY;if(on&&!reduced&&Math.abs(d)<400)push=Math.max(-1.1,Math.min(1.1,push+d*.0035));},{passive:true});
  addEventListener('resize',()=>{if(bricks.length){place();wake();}});document.addEventListener('visibilitychange',wake);
  brick.onReady(()=>{
    scene.environment=brick.env();
    const key=new T.SpotLight(0xfff1dd,1,0,.5,.8,2);key.position.set(-7,13,17);key.color.multiplyScalar(560);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=8;key.shadow.camera.far=45;key.shadow.bias=-.0008;key.shadow.normalBias=.03;key.shadow.radius=5;
    const rim=new T.SpotLight(0xffb066,1,0,.9,1,2);rim.position.set(11,7,-7);rim.color.multiplyScalar(900);const cool=new T.SpotLight(0x86dcff,1,0,.9,1,2);cool.position.set(-13,3,3);cool.color.multiplyScalar(240);const fill=new T.SpotLight(0xffffff,1,0,1,1,2);fill.position.set(8,3,18);fill.color.multiplyScalar(130);scene.add(key,rim,cool,fill);
    stage.hidden=false;document.querySelector('.toolkit').classList.add('is-3d');
    const active=()=>panels.findIndex(p=>!p.hidden);
    new MutationObserver(()=>{if(bricks.length)show(active());}).observe(panels[0].parentElement,{subtree:true,attributes:true,attributeFilter:['hidden']});
    new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on){if(!bricks.length)show(active());then=performance.now();wake();}},{threshold:.25}).observe(stage);
  });
})();
