/* Simulation of three ideas on the real film set. Visitors are invented; nothing is stored or sent. */
(() => {
  'use strict';
  const T=window.THREE,brick=window.brick,$=(s,r=document)=>r.querySelector(s);if(!T||!brick)return;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},lin=h=>new T.Color(h).convertSRGBToLinear(),fx=k=>window.portfolioSound?.effect(k),small=matchMedia('(max-width:760px)').matches;
  const mat=(c,r=.26,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:r,envMapIntensity:.45,...o});
  const say=(node,text,ms=2600)=>{node.textContent=text;node.classList.add('is-on');clearTimeout(node.t);node.t=setTimeout(()=>node.classList.remove('is-on'),ms);};
  const cam=(x,y,z,tx,ty,tz,fov)=>(c,asp)=>{c.up.set(0,0,1);c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.aspect=asp;c.fov=fov;};
  function pinTo(node,p,box,view){const c=new T.PerspectiveCamera();view(c,box.clientWidth/box.clientHeight);c.updateProjectionMatrix();c.updateMatrixWorld();const v=p.clone().project(c);node.style.transform=`translate(-50%,-100%) translate(${clamp((v.x+1)/2*box.clientWidth,110,box.clientWidth-110)}px,${clamp((1-v.y)/2*box.clientHeight,130,1e4)}px)`;}
  // Runs only the scene in view.
  function loop(section,paint){const cv=$('canvas',section),ctx=cv.getContext('2d');let on=false,raf=0,then=0;const f=now=>{raf=0;if(!on||document.hidden)return;raf=requestAnimationFrame(f);if(now-then<28)return;const dt=Math.min(.06,(now-then)/1000);then=now;paint(ctx,cv.clientWidth,cv.clientHeight,dt);};const go=()=>{if(on&&!raf){then=performance.now();raf=requestAnimationFrame(f);}};new IntersectionObserver(e=>{on=e[0].isIntersecting;go();},{threshold:.05}).observe(section);document.addEventListener('visibilitychange',go);return cv;}

  function start(){wall();screens();penalty();window.ideasReady=true;}

  // ------------------------------------------------ 1. The visitors' wall
  function wall(){
    const sec=$('#wall'),bubble=$('.say',sec),live=$('.live span',sec),form=$('form',sec),group=new T.Group();
    const COL=['#f0b81a','#d8382b','#2a62d0','#2f9b45','#22aebc','#e8792b','#f1ece0'],W=2.7,H=1.18,D=1.3,N=small?4:6,X0=small?-.2:1.9,Y=1.2;
    const box=new T.BoxGeometry(W-.03,D,H-.03),stud=new T.CylinderGeometry(.3,.3,.2,18);stud.rotateX(Math.PI/2);
    const mats=Object.fromEntries(COL.map(c=>[c,mat(c)])),list=[];
    function label(name,c){const k=document.createElement('canvas');k.width=320;k.height=128;const g=k.getContext('2d');let s=66;do{g.font=`800 ${s}px "Hanken Grotesk",Arial`;s-=3;}while(g.measureText(name).width>280);g.textAlign='center';g.textBaseline='middle';g.fillStyle=c==='#f1ece0'||c==='#f0b81a'?'#1b1508':'#fff';g.fillText(name,160,68);const t=new T.CanvasTexture(k);t.encoding=T.sRGBEncoding;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.4});}
    const slot=i=>{const r=Math.floor(i/N),k=i%N;return new T.Vector3(X0+(k+(r%2?.5:0))*W+W/2,Y,r*H+H/2);};
    function add(name,c,quick){const g=new T.Group(),b=new T.Mesh(box,mats[c]),i=list.length;b.castShadow=b.receiveShadow=true;g.add(b);for(const x of [-.98,-.33,.33,.98]){const s=new T.Mesh(stud,mats[c]);s.position.set(x,0,H/2+.07);s.castShadow=true;g.add(s);}
      const f=new T.Mesh(new T.PlaneGeometry(W-.2,(W-.2)*.4),label(name,c));f.rotation.x=Math.PI/2;f.position.y=-D/2-.006;g.add(f);const to=slot(i);g.userData={to,t:quick?1:0,from:new T.Vector3(small?1:-7,-2.6,6.5),turn:(Math.random()-.5)*5,name};g.position.copy(to);group.add(g);list.push(g);return g;}
    const people=['Yassine','Salma','Hugo','Inès','Omar','Lina','Adam','Sara','Mehdi','Emma','Ilyas','Noor','Leo','Hiba','Karim','Maya','Rayan','Zineb','Tom','Aya','Nabil','Chloé','Anas','Rim','Sami','Julia','Walid','Dina','Paul','Houda'];
    const start=small?17:27;for(let i=0;i<start;i++)add(people[i%people.length],COL[(i*3+Math.floor(i/N)*2)%COL.length],true);
    let picked=COL[0];const cols=$('.colours',sec);COL.slice(0,6).forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',c);b.setAttribute('role','radio');b.setAttribute('aria-label','Colour '+(i+1));b.setAttribute('aria-checked',String(!i));b.onclick=()=>{picked=c;[...cols.children].forEach(x=>x.setAttribute('aria-checked',String(x===b)));fx('snap');};cols.append(b);});
    let act='rest',t=0,next=3.5,who=start,mine=null,time=0,look=[0,0];const view=(c,asp)=>small?cam(3.9,-49,12,3.9,0,.4,37)(c,asp):cam(-.6+look[0]*1.6,-42,9.5+look[1],-.6,0,6.2,31)(c,asp);
    const count=()=>{live.textContent=`${list.length} bricks so far`;};count();
    const max=N*(small?6:8);
    form.addEventListener('submit',e=>{e.preventDefault();const name=form.who.value.trim().slice(0,10);if(!name){form.who.focus();return;}if(list.length>=max){while(list.length>start)group.remove(list.pop());}mine=add(name[0].toUpperCase()+name.slice(1),picked);act='throw';t=0;fx('whoosh');form.who.value='';});
    addEventListener('pointermove',e=>{look=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];},{passive:true});
    loop(sec,(ctx,w,h,dt)=>{
      time+=dt;t+=dt;next-=dt;
      if(next<0&&list.length<max-6){next=2.6+Math.random()*2.4;const n=people[who++%people.length];add(n,COL[Math.floor(Math.random()*COL.length)]).userData.from.set(12+Math.random()*8,-4,16);live.textContent=`${n} just added a brick`;clearTimeout(live.t);live.t=setTimeout(count,1700);}
      for(const g of list){const u=g.userData;if(u.t<1){u.t=Math.min(1,u.t+dt/(g===mine?1.15:.9));const e=smooth(u.t);g.position.lerpVectors(u.from,u.to,e);g.position.z+=Math.sin(e*Math.PI)*(g===mine?4.5:1);g.position.y-=Math.sin(e*Math.PI)*2.6;g.rotation.set(0,(1-e)*u.turn*2,(1-e)*u.turn);if(u.t===1){fx('snap');if(g===mine){act='wave';t=0;say(bubble,`Thanks, ${u.name}!`,3200);}}}
        else if(g===mine){const p=Math.max(0,Math.sin(time*3.2))*.22;g.position.y=u.to.y-.16-p;}}
      const wave=act==='wave'||act==='throw',ix=act==='throw'?Math.min(7,t*9):act==='wave'?Math.min(20,t*12):0;if(act==='wave'&&t>1.75)act='rest';
      const o={clip:wave?'dev_wave':'dev_turn',index:ix,place:small?[-2.2,-2.6]:[-2.3,-2],yaw:small?.2:.28,look:[look[0]*.5+.1,-look[1]*.12],light:556,extras:group,view};brick.set(ctx,w,h,o);
      if(bubble.classList.contains('is-on'))pinTo(bubble,new T.Vector3(o.place[0],o.place[1],12.6),sec,view);
    });
  }

  // ------------------------------------------------ 2. Projects on screens he rolls into place
  function screens(){
    const sec=$('#screens'),pin=$('.pin',sec),h2=$('h2',sec),p=$('.words p',sec),veil=$('.veil',sec),hint=$('.hint',sec),group=new T.Group(),items=window.portfolioContent.projects.filter(x=>x.screenshots?.[0]&&['toolshare','ftmball','factoryflow'].includes(x.id));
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
      const inn=smooth(u/.3),zoom=smooth((u-.36)/.2)*(1-smooth((u-.7)/.12)),out=smooth((u-.84)/.16),last=i===items.length-1,x=mix(34,1,inn)-(last?0:out*34);
      group.clear();group.add(g);g.position.set(x,-.6,0);const v=(x-lastX);if(shown===i){f+=Math.abs(v)*1.55;g.userData.wheels.forEach(q=>q.rotation.x-=v*2.4);if(Math.floor(f/6.5)!==stepAt){stepAt=Math.floor(f/6.5);if(Math.abs(v)>.01)fx('step');}}lastX=x;
      if(shown!==i){shown=i;h2.textContent=items[i].name;p.textContent=items[i].description;}
      const moving=Math.abs(v)>.012,push=out>0&&!last,hx=x+(small?5.2:10.4),hy=small?-3.6:-.6;
      const near=(g.userData.h/2)/Math.tan(15*Math.PI/180)*Math.max(1,(13.6/g.userData.h)/asp)*1.13,far=small?52:32;
      const view=(c,a)=>cam(mix(small?1:3.4,x,zoom),mix(-far,-.9-near,zoom),mix(7,g.userData.z,zoom),mix(small?1:2.6,x,zoom),0,mix(small?3.4:5.6,g.userData.z+.45,zoom),30)(c,a);
      brick.set(ctx,w,h,{clip:moving?'dev_walk':'dev_turn',index:moving?(f%13+13)%13:0,place:[hx,hy],yaw:moving?Math.PI:-.35,look:moving?null:[-.45,0],light:556,extras:group,view});
      const words=smooth((u-.2)/.1)*(1-smooth((u-.4)/.08))+smooth((u-.74)/.06)*(1-(last?0:smooth((u-.86)/.06)));$('.words',sec).style.opacity=clamp(words);veil.style.opacity=0;hint.style.opacity=cur<.05?1:0;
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
    const show=()=>{score.innerHTML=Array.from({length:5},(_,i)=>`<i class="${shots[i]===undefined?'':shots[i]?'in':'out'}"></i>`).join('');again.classList.toggle('is-on',shots.length>=5&&state==='over');};show();
    const view=(c,asp)=>small?cam(1,-80,15,1,3,-3.4,36)(c,asp):cam(-3.6+(kx-1)*.05,-38,9,-4.4,3,5.6,33)(c,asp);
    const target=(dx,dy)=>new T.Vector3(1+clamp(dx/(cv.clientWidth*(small?.34:.2)),-1.25,1.25)*GW/2,GY,clamp(-dy/(cv.clientHeight*.42),.05,1.15)*GH);
    cv.addEventListener('pointerdown',e=>{if(state!=='aim')return;hold={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);});
    cv.addEventListener('pointermove',e=>{if(hold&&state==='aim')aim=target(e.clientX-hold.x,e.clientY-hold.y);});
    const release=()=>{if(hold&&aim&&state==='aim'){shot={to:aim.clone(),from:kx,guess:Math.random()<.55?aim.x+(Math.random()-.5)*5:1-(aim.x-1)*.8};state='fly';t=0;fx('touch');fx('whoosh');}hold=null;aim=null;};cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',()=>{hold=null;aim=null;});
    again.addEventListener('click',()=>{shots=[];state='aim';mood='';show();});
    window.penaltyTest=(x,z,g)=>{shot={to:new T.Vector3(x,GY,z),from:kx,guess:g};state='fly';t=0;};window.penaltyState=()=>[state,shots.slice()];
    loop(sec,(ctx,w,h,dt)=>{
      time+=dt;t+=dt;let clip='kit_walk',index=0,yaw=0,z=0,look=null;
      const before=kx;
      if(state==='aim'){kx+=dir*dt*5.2;if(kx>6)dir=-1;if(kx<-4)dir=1;ball.position.copy(SPOT);ball.rotation.set(0,0,0);}
      if(state==='fly'){
        const k=clamp(t/.62);side=Math.sign(shot.guess-shot.from)||1;kx+=clamp(shot.guess-side*5-kx,-1,1)*dt*13*smooth(t/.1);roll=side*.98*smooth((t-.1)/.5);z=Math.sin(clamp(t/.95)*Math.PI)*(shot.to.z>6?2.4:.7);
        ball.position.lerpVectors(SPOT,shot.to,k);ball.position.z=Math.max(.87,mix(SPOT.z,shot.to.z,k)+Math.sin(k*Math.PI)*1.1);ball.rotation.x-=dt*17;
        if(k>=1){const on=Math.abs(shot.to.x-1)<GW/2-.4&&shot.to.z<GH-.4,ax=Math.sin(roll),az=Math.cos(roll),along=clamp((shot.to.x-kx)*ax+(shot.to.z-z)*az,0,11.5),save=on&&Math.hypot(shot.to.x-kx-ax*along,shot.to.z-z-az*along)<2.9;shot.goal=on&&!save;shots.push(shot.goal);state='after';t=0;
          if(save){vel.set(side*4,-15,8);say(bubble,'Not today!');fx('land');mood='kit_trick';}else if(on){vel.set(0,2.2,-1);say(bubble,'Okay… nice one.');fx('bricks');mood='tired';}else{vel.set((shot.to.x-1)*.8,6,3);say(bubble,'Too far!');mood='kit_trick';}show();}
      }
      if(state==='after'){
        vel.z-=30*dt;ball.position.addScaledVector(vel,dt);if(shot.goal){ball.position.y=Math.min(ball.position.y,GY+1.7);}else if(ball.position.y>6.4){ball.position.y=6.4;vel.y*=-.45;}if(ball.position.z<.87){ball.position.z=.87;if(vel.z<-3)fx('touch');vel.z*=-.55;vel.x*=.8;vel.y*=.8;}ball.rotation.x+=vel.y*dt;ball.rotation.y+=vel.x*dt;
        if(t>(mood==='tired'?3.3:2.6)){state=shots.length>=5?'over':'aim';if(state==='over'){const n=shots.filter(Boolean).length;say(bubble,n>=4?`${n} out of 5. You should play for my team!`:n>=2?`${n} out of 5. Good game!`:`${n} out of 5. I’m a good keeper, no?`,5200);}show();}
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
