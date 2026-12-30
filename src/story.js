/* The brick character in live 3D: scroll story, desk scene and page guide share one renderer. */
(() => {
  'use strict';
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let root=document.getElementById('story');
  const waiting=[];
  // Shared with the guide and the desk scene; they show a still picture, or nothing, until this is ready.
  const brick=window.brick={ready:false,failed:false,onReady(f){this.ready?f():waiting.push(f);},
    // Several parts unfold at once; the page is measured again only once for all of them.
    relayout(){clearTimeout(this.again);this.again=setTimeout(()=>dispatchEvent(new Event('resize')),80);}};
  const canvas=root?.querySelector('canvas')||document.createElement('canvas'),part=q=>root?.querySelector(q);
  const stage=part('.story-stage'),end=part('.story-end'),name=part('.story-name'),hint=part('.story-hint'),labels=root?[...root.querySelectorAll('[data-from]')]:[];
  const KEY='portfolio-story-v1';let seenBefore=false;try{seenBefore=sessionStorage.getItem(KEY)==='seen';}catch{}
  const unlockPage=()=>{document.documentElement.classList.remove('story-locked');window.portfolioMotion?.start?.();};
  const leave=()=>{if(root){root.remove();root=null;}document.documentElement.classList.remove('story-on');unlockPage();dispatchEvent(new Event('resize'));document.dispatchEvent(new Event('portfolio:hero-reveal'));};
  const fail=()=>{brick.failed=true;leave();document.dispatchEvent(new Event('portfolio:brick-failed'));};
  if(reducedMotion||location.hash)leave();
  if(!window.THREE||!window.DecompressionStream){fail();return;}
  const T=THREE,V=T.Vector3,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const small=matchMedia('(max-width:767px)').matches;

  // How much scrolling each part of the film gets: still moments pass quickly, tricks and changes get room.
  const pace=[[0,1.9],[125,1.9],[136,2.6],[172,2.6],[184,1],[232,1.2],[395,1.5],[408,2.6],[446,2.6],[460,1],[512,.9],[530,1.2],[556,1.3],[575,2.2],[640,3.2],[880,3.2],[900,1.1],[948,1]];
  const along=[0];
  for(let i=0;i<948;i++){let k=0;while(pace[k+1][0]<=i&&k<pace.length-2)k++;const [a,x]=pace[k],[b,y]=pace[k+1];along.push(along[i]+1/mix(x,y,clamp((i-a)/(b-a))));}
  const total=along[948];
  const FIRST=22;   // he is already in view on arrival
  function frameAt(p){const w=mix(along[FIRST],total,clamp(p));let lo=0,hi=948;while(hi-lo>1){const m=(lo+hi)>>1;if(along[m]<=w)lo=m;else hi=m;}return lo+(w-along[lo])/(along[hi]-along[lo]);}

  // Same film look as the Blender renders (AgX, medium high contrast).
  T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`
  vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;
   v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 a=v*v,b=a*a;
   return 15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;}
  vec3 CustomToneMapping(vec3 color){vec3 v=agx(color*toneMappingExposure);float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.42));l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*1.1;
   v=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;return pow(clamp(v,0.,1.),vec3(2.2));}`);

  let R;
  try{R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch{fail();return;}
  R.setClearColor(0,0);R.debug.checkShaderErrors=false;
  // Shaders are prepared in the background; the first picture waits for them instead of freezing the page.
  const breath=()=>new Promise(done=>setTimeout(done));
  brick.warm=async(sc,cam)=>{const gl=R.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile');R.compile(sc,cam);if(!ext)return;const mine=R.info.programs.map(p=>p.program),until=performance.now()+6000;
    while(performance.now()<until&&mine.some(p=>gl.isProgram(p)&&!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR)))await new Promise(done=>setTimeout(done,40));};
  R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=1;R.physicallyCorrectLights=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color(0x07080b);
  const camera=new T.PerspectiveCamera(30,1,.3,220);
  const uLink={value:[]},uFrame={value:0},uWear={value:0},uBones={value:[]};

  // Soft studio cards for the shine on the plastic.
  const studio=()=>{const s=new T.Scene();s.background=new T.Color(.016,.018,.022);
    const card=(x,y,z,w,h,r,g,b)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
    card(-7,-15,9,7,7,9,8.4,7.6);card(9,-18,0,8,8,2.2,2.4,2.7);card(-8,5,12,3,3,20,16,13);card(8,5,12,3,3,16,17,20);card(0,0,14,6,6,5,4.8,4.6);card(-14,-13,3,4,5,1.8,1.7,1.6);
    for(const x of [-24,-8,8,24])card(x,9,3,.5,18,9,6.5,4);
    const p=new T.PMREMGenerator(R);const e=p.fromScene(s,.012).texture;scene.environment=e;p.dispose();};

  // Every brick keeps its own colour, bones and moment of change.
  function material(kind,scale,opts={}){
    const patch=shader=>{
      shader.uniforms.uFrame=uFrame;shader.uniforms.uWear=uWear;shader.uniforms.uBones=uBones;
      const skin=kind==='body'||kind==='face',inst=kind==='inst';
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        uniform float uFrame,uWear;attribute vec4 aCol;attribute vec2 aSwap;varying vec4 vCol;
        ${inst?'attribute vec3 iPos,iSize;':'attribute vec3 aCen,aDir;'}
        ${skin?'uniform mat4 uBones[21];attribute vec4 aSkin;':''}
        ${kind==='face'?'attribute vec3 aM0,aM1,aM2;uniform vec3 uFace;':''}`)
      .replace('#include <begin_vertex>',`
        vec2 sw=aSwap;
        ${skin?`if(uWear>.5){vec3 cw=aCen/${scale}.;float w=13.+17.*clamp(cw.z/8.6,0.,1.)+(fract(sin(dot(cw,vec3(12.9,78.2,37.7)))*43758.5)-.5)*3.2;bool a=sw.x<-2900.,b=sw.y>2900.;if(a&&!b)sw=vec2(-3000.,w);else if(b&&!a)sw=vec2(w,3000.);else if(!a&&!b)sw=vec2(3000.,3000.);}`:''}
        float inA=clamp((uFrame-sw.x)/5.,0.,1.),outA=clamp((uFrame-sw.y-3.)/9.,0.,1.);
        float grow=inA*(1.+sin(inA*3.14159265)*.28)*(1.-pow(outA,1.4)),fly=(1.-inA)*.55+(outA>0.?pow(outA,.8)*2.6:0.);
        ${inst?'vec3 transformed=iPos+position*iSize*grow;':`vec3 rest=position/${scale}.;${kind==='face'?'rest+=(aM0*uFace.x+aM1*uFace.y+aM2*uFace.z)/400.;':''}vec3 cen=aCen/${scale}.;
        vec3 transformed=sw.x<-2900.&&sw.y>2900.?rest:cen+(rest-cen)*grow+aDir/60.*fly;if(grow<.004)transformed=cen;`}
        ${skin?'transformed=(aSkin.z*(uBones[int(aSkin.x)]*vec4(transformed,1.)).xyz+aSkin.w*(uBones[int(aSkin.y)]*vec4(transformed,1.)).xyz)/(aSkin.z+aSkin.w);':''}
        vCol=aCol;`)
      .replace('#include <beginnormal_vertex>',`vec3 objectNormal=normal;${skin?'objectNormal=mat3(uBones[int(aSkin.x)])*objectNormal;':''}`);
      if(kind==='face')shader.uniforms.uFace=uFace;
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vCol;')
        .replace('#include <color_fragment>','vec3 lin=pow(vCol.rgb,vec3(2.2));bool glow=vCol.a<.003;diffuseColor.rgb=glow?vec3(0.):lin;')
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=glow?1.:max(vCol.a,.16);')
        .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
          iblIrradiance*=.12;radiance*=${opts.shine};`)
        .replace('#include <emissivemap_fragment>',opts.set?'#include <emissivemap_fragment>':'if(glow)totalEmissiveRadiance+=lin*3.2;');
      if(opts.set){
        shader.uniforms.uLink=uLink;
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
        // Same light linking as the film: the portrait lights do not reach the wall. The strips glow on wall and floor.
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
          varying vec3 vW;uniform float uLink[NUM_SPOT_LIGHTS];float strip(float x){return abs(mod(x+11.,12.)-6.);}`)
          .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getSpotDirectLightIrradiance( spotLight, geometry, directLight );','getSpotDirectLightIrradiance( spotLight, geometry, directLight );\ndirectLight.color*=vW.y>7.?uLink[ i ]:1.;'))
          .replace('#include <emissivemap_fragment>',`if(glow)totalEmissiveRadiance+=lin*3.2;else if(vW.y>7.){float d=strip(vW.x);totalEmissiveRadiance+=lin*vec3(1.,.66,.36)*(2.2*exp(-d*3.)+.3*exp(-d*.7));}
          else if(vCol.a<.2&&vW.z>-.1){vec3 r=reflect(normalize(vW-cameraPosition),vec3(0.,0.,1.));if(r.y>.01){float k=(7.6-vW.y)/r.y,x=vW.x+r.x*k,z=vW.z+r.z*k,d=strip(x),F=.05+.75*pow(1.-r.z,5.);totalEmissiveRadiance+=F*vec3(1.,.7,.4)*(smoothstep(.34,.06,d)*2.2*smoothstep(0.,.8,z)+.12*exp(-d*.6));}}`);
      }
    };
    const m=new T.MeshStandardMaterial({metalness:0,envMapIntensity:1});m.onBeforeCompile=patch;m.customProgramCacheKey=()=>kind+scale+opts.shine+opts.set;
    const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=sh=>{const set=opts.set;opts.set=false;patch(sh);opts.set=set;};d.customProgramCacheKey=()=>'d'+kind+scale;
    return [m,d];
  }
  const uFace={value:new V()};
  let H,A,P,ready=false;
  const actor=new T.Group(),turn=new T.Group();turn.add(actor);scene.add(turn);
  const desk=new T.Group();const parts={};
  function mesh(kind,g,scale,parent,shadow=true,shine=.4,set=false){const [m,d]=material(kind,scale,{shine:shine.toFixed(2),set});const o=new T.Mesh(g,m);o.customDepthMaterial=d;o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;}

  const LI={};
  function lights(){
    const use=small?['KEY_Soft','RIM_Left','RIM_Right','FILL_Front','WALL_Halo','WALL_Wash_1','WALL_Wash_2']:['KEY_Soft','RIM_Left','RIM_Right','FILL_Front','WALL_Halo','LEGS_Edge','WALL_Wash_0','WALL_Wash_1','WALL_Wash_2','WALL_Wash_3','SCREEN_Light'];
    uLink.value=use.map(n=>n.startsWith('WALL')?1:.06);
    for(const n of use){const l=new T.SpotLight(0xffffff,1,0,1.35,1,2);l.castShadow=n==='KEY_Soft';if(l.castShadow){l.shadow.mapSize.set(small?1024:2048,small?1024:2048);l.angle=.62;l.penumbra=.6;l.shadow.camera.near=6;l.shadow.camera.far=60;l.shadow.bias=-.0006;l.shadow.normalBias=.03;l.shadow.radius=5;}
      scene.add(l,l.target);LI[n]=l;}
  }
  const code=document.createElement('canvas');code.width=640;code.height=410;let codeTex,typed=-1;
  function type(f){
    const n=Math.floor(clamp((f-805)/110)*320);if(n===typed)return;typed=n;const c=code.getContext('2d');c.fillStyle='#05070c';c.fillRect(0,0,640,410);
    [['#ff6b5e',18],['#f4bf4f',36],['#5dc466',54]].forEach(([q,x])=>{c.fillStyle=q;c.beginPath();c.arc(x,16,5,0,7);c.fill();});
    c.font='17px monospace';const L=["// portfolio.js","const me = {","  name: 'Aymane',","  worlds: ['code',","    'model', 'football'],","};","","function build(idea) {","  return idea","    .map(design)","    .filter(works)","    .ship();","}","build('next thing');"],P=['#6d7a90','#8fb4ff','#e6c9a4','#e6c9a4','#e6c9a4','#8fb4ff','','#c99bff','#8fb4ff','#7fe0d0','#7fe0d0','#7fe0d0','#c99bff','#f4efe6'];
    let left=n;L.forEach((t,i)=>{if(left<=0)return;c.fillStyle=P[i]||'#fff';const s=t.slice(0,left);c.fillText(s,24,54+i*25);left-=t.length;if(left<=0){c.fillStyle='#7fe9f5';c.fillRect(24+c.measureText(s).width+2,40+i*25,9,18);}});codeTex.needsUpdate=true;
  }

  async function unpack(url){const res=await fetch(url);if(!res.ok)throw new Error(url);return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
  // Work waits for a quiet moment.
  const calm=()=>new Promise(done=>window.requestIdleCallback?requestIdleCallback(done,{timeout:1200}):setTimeout(done,60));
  // The still picture behind the canvas is his first pose. The live scene takes over at the visitor's first move.
  let stirred=false;const stir=()=>{if(stirred)return;stirred=true;wake();};
  for(const type of ['pointermove','pointerdown','touchstart','wheel','keydown','scroll'])addEventListener(type,stir,{once:true,passive:true,capture:true});
  async function load(){
    const [buf,extra]=await Promise.all([unpack('assets/story/story.bin'),unpack('assets/story/poses.bin')]);
    {const n=new Uint32Array(extra,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(extra,4,n)));P={};for(const k in h)P[k]={n:h[k][1],w:h[k][2],d:new Float32Array(extra,4+n+h[k][0],h[k][1]*h[k][2])};}
    const hl=new Uint32Array(buf,0,1)[0];H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));const base=4+hl;
    const TY={int16:Int16Array,int8:Int8Array,uint8:Uint8Array,uint32:Uint32Array,float32:Float32Array},arr=([o,n,t])=>new TY[t](buf,base+o,n);
    A={};for(const k in H.anim)A[k]={w:H.anim[k].w,d:arr(H.anim[k].d)};
    const geo=k=>{const h=H.geo[k],g=new T.BufferGeometry(),at=(n,a,s,norm)=>g.setAttribute(n,new T.BufferAttribute(arr(a),s,norm));
      at('position',h.pos,4);at('normal',h.nor,4,true);at('aCol',h.col,4,true);
      const sw=arr(h.swap),f=new Float32Array(sw.length);for(let i=0;i<f.length;i++)f[i]=sw[i]/10;g.setAttribute('aSwap',new T.BufferAttribute(f,2));
      at('aCen',h.cen,4);at('aDir',h.dir,4);at('aSkin',h.skin,4);g.setIndex(new T.BufferAttribute(arr(h.index),1));
      if(h.morph){const ib=new T.InterleavedBuffer(arr(h.morph),9);[0,1,2].forEach(i=>g.setAttribute('aM'+i,new T.InterleavedBufferAttribute(ib,3,i*3)));}
      return g;};
    uBones.value=H.bones.map(()=>new T.Matrix4());while(uBones.value.length<21)uBones.value.push(new T.Matrix4());
    if(root&&!stirred)await calm();size();await breath();studio();
    await breath();const gb=geo('c_body'),gf=geo('c_face'),go=geo('o_ball');await breath();mesh('body',gb,400,actor);mesh('face',gf,400,actor,false);parts.ball=mesh('part',go,400,actor);buildGuide(gb,gf,go);
    await breath();mesh('part',geo('s_set'),250,scene,false,.1,true);await breath();mesh('part',geo('s_desk'),250,desk);parts.chair=mesh('part',geo('o_chair'),400,desk);parts.lid=mesh('part',geo('o_lid'),400,desk);turn.add(desk);
    const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(H.screen.flat(),3));sg.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));sg.setIndex([0,1,2,0,2,3]);codeTex=new T.CanvasTexture(code);codeTex.anisotropy=8;codeTex.encoding=T.sRGBEncoding;
    parts.screen=new T.Mesh(sg,new T.MeshBasicMaterial({map:codeTex,side:T.DoubleSide,toneMapped:false}));parts.lid.add(parts.screen);
    // Studs and small plates: one brick each, drawn many times.
    const I=arr(H.inst);for(const round of [0,1]){const rows=[];for(let i=0;i<H.instN;i++)if(I[i*13+10]===round)rows.push(i);
      const b=round?new T.CylinderGeometry(.5,.5,1,small?10:16):new T.BoxGeometry(1,1,1);if(round)b.rotateX(Math.PI/2);
      const g=new T.InstancedBufferGeometry();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);g.instanceCount=rows.length;
      const a=(n,s,f)=>{const d=new Float32Array(rows.length*s);rows.forEach((r,i)=>d.set(f(I.subarray(r*13,r*13+13)),i*s));g.setAttribute(n,new T.InstancedBufferAttribute(d,s));};
      a('iPos',3,r=>[r[0],r[1],r[2]]);a('iSize',3,r=>round?[r[3],r[4],r[5]]:[r[3]*.975,r[4]*.975,r[5]]);a('aCol',4,r=>[...[r[6],r[7],r[8]].map(c=>Math.pow(clamp(c),1/2.2)),r[9]]);a('aSwap',2,r=>[r[11],r[12]]);mesh('inst',g,1,scene,false,.12);await breath();}
    lights();if(root){await brick.warm(scene,camera);await breath();}ready=true;wake();
    brick.ready=true;for(const f of waiting.splice(0)){f();await breath();}
  }

  const q0=new T.Quaternion(),q1=new T.Quaternion(),v0=new V(),v1=new V(),v2=new V(),m0=new T.Matrix4(),one=new V(1,1,1);
  function pose(k,f,at=0){const {w,d}=A[k],i=Math.floor(f),j=Math.min(i+1,948),t=f-i,a=i*w+at,b=j*w+at;v0.fromArray(d,a).lerp(v1.fromArray(d,b),t);q0.fromArray(d,a+3).slerp(q1.fromArray(d,b+3),t);}
  const val=(k,f,at)=>{const {w,d}=A[k],i=Math.floor(f),j=Math.min(i+1,948);return mix(d[i*w+at],d[j*w+at],f-i);};
  const turnYaw=()=>yaw;
  let live=false,W=0,HH=0,frame=FIRST,yaw=0,spin=0,drag=null,raf=0,last=0,slow=0,ratio=Math.min(devicePixelRatio||1,small?1.6:1.75),seen=true,turned=0;
  // Bones and face come from the film, or from one of the extra movements.
  const hips=new V(),pv=new V(),head=new T.Matrix4(),hm=new T.Matrix4(),he=new T.Euler(0,0,0,'ZXY');
  function dress(f,src,at,look){
    const s=src||A.bones,i=Math.floor(at),j=Math.min(i+1,s.d.length/s.w-1),t=at-i;
    H.bones.forEach((n,k)=>{const a=i*s.w+k*7,b=j*s.w+k*7;v0.fromArray(s.d,a).lerp(v1.fromArray(s.d,b),t);q0.fromArray(s.d,a+3).slerp(q1.fromArray(s.d,b+3),t);
      if(!k)hips.copy(v0);if(n==='head')pv.copy(v0);const p=H.pivots[k];uBones.value[k].compose(v0,q0,one).multiply(m0.makeTranslation(-p[0],-p[1],-p[2]));});
    if(look){he.set(look[1],0,look[0]);head.makeTranslation(pv.x,pv.y,pv.z).multiply(hm.makeRotationFromEuler(he)).multiply(m0.makeTranslation(-pv.x,-pv.y,-pv.z));H.bones.forEach((n,k)=>{if(n==='head'||n==='hair')uBones.value[k].premultiply(head);});}
    if(src)uFace.value.set(mix(s.d[i*s.w+147],s.d[j*s.w+147],t),mix(s.d[i*s.w+148],s.d[j*s.w+148],t),mix(s.d[i*s.w+149],s.d[j*s.w+149],t));
    else uFace.value.set(val('face',f,0),val('face',f,1),val('face',f,2));
  }
  function lightUp(f){
    H.lights.forEach((n,i)=>{const l=LI[n];if(!l)return;const a=i*9;l.position.set(val('light',f,a),val('light',f,a+1),val('light',f,a+2));const k=1/Math.PI*(small&&n.startsWith('WALL_Wash')?1.5:1);l.color.setRGB(val('light',f,a+3)*k,val('light',f,a+4)*k,val('light',f,a+5)*k);l.target.position.set(val('light',f,a+6),val('light',f,a+7),val('light',f,a+8)).multiplyScalar(20).add(l.position);});
  }
  function draw(f,o={}){
    uFrame.value=f;uWear.value=0;dress(f,o.src,o.src?o.at:f,o.look);
    for(const [k,o] of [['ball',parts.ball],['chair',parts.chair],['lid',parts.lid]]){pose(k,f);o.position.copy(v0);o.quaternion.copy(q0);o.visible=v0.z>-50;}
    if(f>780)type(f);
    // Turning happens around him; at the desk the whole workplace turns with him.
    const hx=hips.x,hy=hips.y,atDesk=f>715,yaw=o.src?o.yaw:turnYaw();
    turn.position.set(hx,hy,0);turn.rotation.z=yaw;actor.position.set(-hx,-hy,0);
    if(atDesk){if(desk.parent!==turn)turn.add(desk);desk.position.set(-hx,-hy,0);}else{if(desk.parent!==scene)scene.add(desk);desk.position.set(0,0,0);}desk.visible=f>552;
    lightUp(f);
    if(o.view){o.view(camera);R.render(scene,camera);return;}
    pose('cam',f);camera.position.copy(v0);camera.quaternion.copy(q0);
    const asp=W/HH,tv=18/val('cam',f,7)/(16/9),push=smooth((f-902)/30);let t2=tv;
    if(asp>16/9)t2=tv*(16/9)/asp;else if(asp<1)t2=tv*mix(Math.max(.72,Math.min(1,.8/asp*.8)),.8,push)/asp*Math.min(asp/.56,1)*1;
    camera.aspect=asp;camera.fov=2*Math.atan(t2)*180/Math.PI;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    // On narrow screens the view follows him sideways.
    if(asp<1.2){v2.set(hx,hy,5).project(camera);camera.projectionMatrix.elements[8]+=v2.x*(1-push)*smooth((1.2-asp)/.3)*.9;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();}
    R.setScissorTest(false);R.setViewport(0,0,W,HH);R.render(scene,camera);hold();
    end.style.opacity=clamp((f-938)/8);
    name.style.opacity=1-smooth((f-70)/40);name.style.visibility=f>112?'hidden':'visible';
    for(const l of labels){const a=+l.dataset.from,b=+l.dataset.to;l.style.opacity=smooth((f-a)/8)*(1-smooth((f-b+8)/8));}
    hint.style.opacity=turned>2.5||f>820?0:1;
  }
  // One click: sound on, scrolling free, and his first steps.
  let entered=seenBefore;
  function enter(walk){
    if(entered)return;entered=true;try{sessionStorage.setItem(KEY,'seen');}catch{}
    root.classList.add('has-entered');unlockPage();
    if(walk){window.portfolioSound?.enter();const span=root.offsetHeight-innerHeight,p=(along[74]-along[FIRST])/(total-along[FIRST]);setTimeout(()=>window.portfolioMotion?.scrollTo(root.offsetTop+span*p,false,2.4),120);}
  }
  // Every sound sits on the film frame where it happens, in both scroll directions.
  const CUES=[...[45,57,70,83,97,112,131].map(f=>[f,'step']),[186,'whoosh'],[193,'bricks'],[200,'bricks'],[206,'bricks'],...[212,226,241,256,271,286,300,318,336,352,379,390,462].map(f=>[f,'touch']),
    [491,'whoosh'],[503,'bricks'],[508,'bricks'],[512,'land'],...[574,587,600,613,626,638].map(f=>[f,'step']),[560,'bricks'],[568,'bricks'],[700,'step'],[735,'land'],[796,'lid'],...Array.from({length:24},(_,i)=>[814+i*3.6,'key']),[914,'whoosh']].sort((a,b)=>a[0]-b[0]);
  let quiet=0,mood='';
  function sounds(a,b){
    const S=window.portfolioSound;if(!S?.on())return;
    const m=b<190?'modeling':b<505?'football':'home';if(m!==mood){mood=m;S.mood?.(m);}
    if(a===b||Math.abs(b-a)>40)return;const lo=Math.min(a,b),hi=Math.max(a,b),now=performance.now();
    for(const [f,k] of CUES)if(f>lo&&f<=hi&&now-quiet>38){quiet=now;S.effect(k);}
  }

  // Too fast in the opening as well: he calls out, right above his head.
  const bubble=part('.story-bubble');let calling=0;
  document.addEventListener('portfolio:hurry',e=>{if(!bubble||!root||!document.documentElement.classList.contains('story-on')||frame>860)return;bubble.textContent=e.detail;calling=performance.now()+2600;bubble.classList.add('is-on');wake();setTimeout(()=>{if(performance.now()>calling-60)bubble.classList.remove('is-on');},2620);});
  const tipOf=new V();
  function hold(){if(!bubble||performance.now()>calling)return;const k=H.bones.indexOf('head');tipOf.set(...H.pivots[k]).applyMatrix4(uBones.value[k]);tipOf.z+=3.1;tipOf.applyMatrix4(actor.matrixWorld).project(camera);const x=clamp((tipOf.x+1)/2*W,120,W-120),y=clamp((1-tipOf.y)/2*HH,96,HH-160);bubble.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;}

  // ---- Guide: the same character on his own, transparent, in the light of the world he is in.
  const G={scene:new T.Scene(),turn:new T.Group(),actor:new T.Group(),cam:new T.PerspectiveCamera(2*Math.atan(8.5/60)*180/Math.PI,1,20,110),lights:{}};
  const TINT={home:[[1,.94,.86],[.62,.6,1],[.55,.85,1]],modeling:[[1,.92,.82],[1,.8,.58],[1,.86,.7]],football:[[.96,.97,1],[.75,.9,1],[.8,1,.9]]};TINT.development=TINT.contact=TINT.home;
  function buildGuide(gb,gf,go){
    G.turn.add(G.actor);G.scene.add(G.turn);mesh('body',gb,400,G.actor);mesh('face',gf,400,G.actor,false);G.ball=mesh('part',go,400,G.actor);
    const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.36}));floor.receiveShadow=true;G.scene.add(floor);G.floor=floor;G.scene.environment=scene.environment;
    for(const [n,w,x,y,z] of [['key',3300,-5.5,-12,20],['left',2900,-8,4.8,19],['right',2900,8,4.3,19],['fill',1050,8,-18.2,5],['legs',900,10,-8.2,3]]){const l=new T.SpotLight(0xffffff,1,0,n==='key'?.62:1.2,.7,2);l.position.set(x,y,z);l.target.position.set(0,0,5);l.userData.w=w/Math.PI;if(n==='key'){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=8;l.shadow.camera.far=45;l.shadow.bias=-.0006;l.shadow.normalBias=.03;l.shadow.radius=6;}G.scene.add(l,l.target);G.lights[n]=l;}
  }
  // clip: film frame of picture 0, frames per picture, outfit frame (null = as in the film), ball
  // Drops of sweat: small clear bricks that fly off while he catches his breath.
  const drops=[];
  function sweat(power,time){
    if(!drops.length){const g=new T.CylinderGeometry(.25,.25,.24,16),m=new T.MeshStandardMaterial({color:0x4fb8e8,roughness:.08,transparent:true,opacity:.88});for(let i=0;i<7;i++){const d=new T.Mesh(g,m);d.rotation.x=Math.PI/2;d.castShadow=true;G.turn.add(d);drops.push(d);}}
    drops.forEach((d,i)=>{const u=(time*1.25+i/7)%1,side=i%2?1:-1,out=1.25+u*(1.3+i%3*.5);d.visible=power>.02;d.position.set(G.head.x+side*out,G.head.y-.35-u*.5,G.head.z+1+u*2.4-u*u*6.4);d.rotation.set(1.5+u*5,u*4*side,0);d.scale.setScalar(power*Math.sin(Math.PI*Math.min(1,u*1.05)));});
  }
  // Moves without a jump from whatever he was doing into the tired pose, and out of it again.
  const count=()=>H.bones.length,shot={p:[],q:[],ball:new V()},prior={p:[],q:[],ball:new V(),clip:''};
  const mp=new V(),mq=new T.Quaternion(),ms=new V(),pivot=new V();
  function readPose(o,cx,cy){for(let k=0;k<count();k++){pivot.fromArray(H.pivots[k]);uBones.value[k].decompose(mp,mq,ms);(o.p[k]=o.p[k]||new V()).copy(pivot).applyMatrix4(uBones.value[k]);o.p[k].x-=cx;o.p[k].y-=cy;(o.q[k]=o.q[k]||new T.Quaternion()).copy(mq);}}
  function mixPose(o,w,cx,cy){for(let k=0;k<count();k++){pivot.fromArray(H.pivots[k]);uBones.value[k].decompose(mp,mq,ms);mp.copy(pivot).applyMatrix4(uBones.value[k]);v0.copy(o.p[k]);v0.x+=cx;v0.y+=cy;mp.lerp(v0,w);mq.slerp(o.q[k],w);uBones.value[k].compose(mp,mq,one).multiply(m0.makeTranslation(-pivot.x,-pivot.y,-pivot.z));}}
  const REST={dev:554,suit:138,kit:225},WEAR={dev:600,suit:100,kit:300};
  const CLIP={dev_turn:[554,2,600],dev_walk:[45,2,600],suit_walk:[45,2,100],suit_turn:[84,3,100],suit_dev:[178,2,'mix'],suit_kit:[178,2,null,1],kit_juggle:[225,2,null,1],kit_trick:[349,2,null,1],kit_dev:[458,2,null,1],kit_walk:[45,2,300],suit_spin:[178,2,100],dev_flip:[470,2,600],dev_wave:['wave',2,600],peek_dev_turn:[554,2,600],peek_suit_turn:[554,2,100],peek_kit_turn:[554,2,300],tired:['tired',1,600]};
  const hipAt=(f,k)=>{let s=0,n=0;for(let d=-8;d<=8;d+=2){const w=9-Math.abs(d);s+=w*val('bones',clamp(f+d,0,947),k);n+=w;}return s/n;};
  let bw=0,bh=0,ratio2=Math.min(devicePixelRatio||1,1.75);
  function room(w,h){   // the hidden canvas is only ever enlarged
    if(root&&W){if(R.getPixelRatio()!==ratio){R.setPixelRatio(ratio);R.setSize(W,HH,false);}return ratio;}
    if(w>bw||h>bh||R.getPixelRatio()!==ratio2){bw=Math.max(w,bw);bh=Math.max(h,bh);R.setPixelRatio(ratio2);R.setSize(bw,bh,false);}return ratio2;
  }
  function blit(ctx,w,h,render){
    const k=room(w,h),pw=Math.floor(w*k),ph=Math.floor(h*k),full=root&&W?[W,HH]:[bw,bh],fit=Math.min(1,full[0]/w,full[1]/h),vw=w*fit,vh=h*fit;
    if(ctx.canvas.width!==pw||ctx.canvas.height!==ph){ctx.canvas.width=pw;ctx.canvas.height=ph;}
    R.setViewport(0,0,vw,vh);R.setScissor(0,0,vw,vh);R.setScissorTest(true);R.clear();render(w/h);R.setScissorTest(false);
    ctx.clearRect(0,0,pw,ph);ctx.drawImage(canvas,0,canvas.height-Math.floor(vh*k),Math.floor(vw*k),Math.floor(vh*k),0,0,pw,ph);
  }
  brick.guide=(ctx,size,{clip,index,yaw=0,look,blink=0,world='home',outfit='dev',clock=0,only})=>{
    const tired=clip==='tired',[g0,st,wear0,ball0]=CLIP[clip],wear=tired?WEAR[outfit]:wear0,ball=tired?outfit==='kit':ball0,wave=typeof g0==='string',f=wave?550:g0+index*st;
    // Drawn at least twice as fine as the screen, for clean brick edges.
    const room2=root&&W?Math.min(W,HH):1e4,k=root&&W?ratio:ratio2,fine=Math.max(1,Math.min(2/k,room2/size)),px=Math.floor(size*fine);
    blit(ctx,px,px,()=>{
      uWear.value=wear==='mix'?1:0;uFrame.value=wear==='mix'?5+index*2:wear??f;
      dress(f,wave?P[g0]:null,wave?Math.min(index*st,P[g0].n-1):f,look);if(blink)uFace.value.y=Math.max(uFace.value.y,blink);
      const walk=clip.endsWith('_walk'),cx=walk?mix(val('bones',45,0),val('bones',71,0),index/13):clip.endsWith('_turn')?hipAt(f,0):1,cy=walk||clip.endsWith('_turn')?hipAt(f,1):hips.y;
      if(tired){
        if(prior.clip!=='tired'){for(let k=0;k<count();k++){(shot.p[k]=shot.p[k]||new V()).copy(prior.p[k]||v0.set(0,0,0));(shot.q[k]=shot.q[k]||new T.Quaternion()).copy(prior.q[k]||q0.identity());}shot.ball.copy(prior.ball);shot.has=!!prior.clip;}
        const into=1-smooth(index/9),out=smooth((index-119)/12);
        if(into>0&&shot.has)mixPose(shot,into,cx,cy);
        if(out>0){const keep=uBones.value.map(m=>m.clone()),f0=REST[outfit],fx=uFace.value.clone();dress(f0,null,f0);const rx=outfit==='kit'?1:hipAt(f0,0),ry=outfit==='kit'?hips.y:hipAt(f0,1);readPose(G.rest=G.rest||{p:[],q:[]},rx,ry);uBones.value.forEach((m,k)=>m.copy(keep[k]));uFace.value.lerp(fx,1-out);mixPose(G.rest,out,cx,cy);}
      }
      readPose(prior,cx,cy);prior.clip=clip;
      {const k=H.bones.indexOf('head');G.head=G.head||new V();G.head.copy(prior.p[k]);sweat(tired?smooth((index-5)/8)*(1-smooth((index-92)/16)):0,clock);}
      // Behind a button his reaching arm is drawn apart from the rest of him.
      if(only)H.bones.forEach((n,k)=>{const arm=/^(upper_arm|forearm|hand|fingers|thumb)\.L$/.test(n);if(arm!==(only==='arm'))uBones.value[k].makeScale(0,0,0);});
      G.turn.position.set(0,0,0);G.turn.rotation.z=yaw;G.actor.position.set(-cx,-cy,0);
      G.ball.visible=!!ball;if(ball){
        pose('ball',tired?REST.kit:f);G.ball.quaternion.copy(q0);
        // Out of breath he lets the ball drop and roll to a stop, then flicks it up again.
        if(tired){const t=index/24,fall=Math.min(1,t/.42),up=smooth((index-121)/10),h=shot.ball.z||4;v1.set(3.5+Math.min(.5,t*.5),-1.7,.86);const z=t<.42?mix(h,.86,fall*fall):.86+Math.abs(Math.sin((t-.42)*7))*1.3*Math.exp(-(t-.42)*4.2);v2.set(mix(shot.ball.x+cx,v1.x+cx-1,smooth(fall)),mix(shot.ball.y+cy,v1.y+cy,smooth(fall)),z);v2.lerp(v0,up);G.ball.position.copy(v2);}
        else G.ball.position.copy(v0);
        prior.ball.set(G.ball.position.x-cx,G.ball.position.y-cy,G.ball.position.z);}
      const t=TINT[world]||TINT.home;for(const n in G.lights){const l=G.lights[n],c=t[n==='left'?1:n==='right'?2:0],w=l.userData.w;l.color.setRGB(c[0]*w,c[1]*w,c[2]*w);}
      const a=16*Math.PI/180;G.cam.up.set(0,0,1);G.cam.position.set(60*Math.sin(a),-60*Math.cos(a),9.55);G.cam.lookAt(0,0,7.35);R.render(G.scene,G.cam);});
  };
  // Him on the full film set, anywhere on the floor, together with extra objects.
  brick.ball=()=>{const g=new T.Group();mesh('part',G.ball.geometry,400,g);return g;};
  brick.set=(ctx,w,h,{clip='dev_turn',index=0,outfit='dev',place=[1,0],yaw=0,look,light=600,extras,hide,view})=>{
    const [g0,st,,]=CLIP[clip],own=typeof g0==='string',f=own?550:g0+index*st;
    blit(ctx,w,h,asp=>{
      uWear.value=0;dress(f,own?P[g0]:null,own?Math.min(index*st,P[g0].n-1):f,look);uFrame.value=WEAR[outfit];
      const walk=clip.endsWith('_walk'),cx=walk?mix(val('bones',45,0),val('bones',71,0),index/13):clip.endsWith('_turn')?hipAt(f,0):1,cy=walk||clip.endsWith('_turn')?hipAt(f,1):hips.y;
      turn.position.set(place[0],place[1],place[2]||0);turn.rotation.set(0,place[3]||0,yaw);actor.position.set(-cx,-cy,0);actor.visible=!hide;desk.visible=false;
      parts.ball.visible=/^kit_(?!walk)|suit_kit/.test(clip);if(parts.ball.visible){pose('ball',f);parts.ball.position.copy(v0);parts.ball.quaternion.copy(q0);}
      lightUp(light);view(camera,asp);camera.updateProjectionMatrix();if(extras)scene.add(extras);R.render(scene,camera);if(extras)scene.remove(extras);actor.visible=true;turn.rotation.set(0,0,0);});
  };
  // Any other small 3D scene on the page borrows the same renderer and studio light.
  brick.render=(ctx,w,h,sc,cam)=>blit(ctx,w,h,()=>R.render(sc,cam));brick.env=()=>scene.environment;
  brick.desk=(ctx,w,h,{time=0,yaw=0,look})=>{
    const n=P.desk.n-1,at=(time*24)%n;let f=811+at;
    blit(ctx,w,h,asp=>draw(f,{src:P.desk,at,yaw,look,view:c=>{const a=-13*Math.PI/180;c.up.set(0,0,1);c.position.set(12.75+21*Math.sin(a),.9-21*Math.cos(a),9.95);c.lookAt(12.75,.9,6.35);c.aspect=asp;c.fov=2*Math.atan(.258*Math.max(1,.8/asp))*180/Math.PI;c.updateProjectionMatrix();}}));
  };
  const progress=()=>{if(!root)return 0;const r=root.getBoundingClientRect();return clamp(-r.top/(r.height-innerHeight));};
  function tick(now){
    raf=0;const gap=now-last,dt=Math.min(.05,gap/1000||.016);last=now;
    // Slow device: a little less sharp, but still smooth.
    if(gap<250){slow=gap>26?slow+1:Math.max(0,slow-1);if(slow>24&&ratio>.8){ratio*=.8;slow=0;size();}}const goal=frameAt(progress()),d=goal-frame,before=frame;
    frame=Math.abs(d)<.02?goal:frame+d*(1-Math.exp(-dt*8));
    if(!drag){yaw+=spin*dt;spin*=Math.exp(-dt*2.6);if(Math.abs(spin)<.01)spin=0;
      // As soon as the story moves on, he faces his own way again.
      const near=Math.round(yaw/(2*Math.PI))*2*Math.PI,pull=clamp(Math.abs(d)/12)*4+(frame>820?6:0);yaw=near+(yaw-near)*Math.exp(-dt*pull);}
    sounds(before,frame);draw(frame);if(!live){live=true;root?.classList.add('is-ready');}
    if(seen&&(frame!==goal||drag||spin||(Math.abs(yaw%(2*Math.PI))>.001&&frame>890)))wake();
  }
  function wake(){if(root&&ready&&stirred&&!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
  function size(){if(!root)return;W=stage.clientWidth;HH=stage.clientHeight;R.setPixelRatio(ratio);R.setSize(W,HH,false);wake();}
  const on=()=>{if(!root)return;const r=root.getBoundingClientRect(),s=r.bottom>innerHeight*.35;document.documentElement.classList.toggle('story-on',s);if(!s)document.dispatchEvent(new Event('portfolio:hero-reveal'));seen=r.bottom>0;if(seen)wake();};
  addEventListener('scroll',on,{passive:true});addEventListener('resize',()=>{if(ready){bw=0;size();}});document.addEventListener('visibilitychange',wake);
  if(root){
  // Sideways drag turns him; up and down still scrolls the page.
  stage.addEventListener('pointerdown',e=>{if(e.target.closest('button,a')||!ready||frame>830)return;drag={x:e.clientX,t:e.timeStamp};spin=0;stage.setPointerCapture(e.pointerId);stage.classList.add('is-turning');wake();});
  stage.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,r=dx/Math.min(W,900)*Math.PI*2;yaw+=r;turned+=Math.abs(r);const dt=Math.max(8,e.timeStamp-drag.t)/1000;spin=mix(spin,clamp(r/dt,-9,9),.5);drag={x:e.clientX,t:e.timeStamp};wake();});
  const drop=e=>{if(!drag)return;if(e.timeStamp-drag.t>90)spin=0;drag=null;stage.classList.remove('is-turning');wake();};
  stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
  stage.addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s&&frame<830){e.preventDefault();spin=s*2.4;turned+=.6;wake();}});
  root.querySelector('.story-skip').addEventListener('click',()=>{enter(false);const y=root.offsetTop+root.offsetHeight;if(window.portfolioMotion)window.portfolioMotion.scrollTo(y,true);else scrollTo({top:y,behavior:'instant'});});
  }
  window.storyTest={go:(f,y=0)=>{frame=f;yaw=y;ready&&draw(f);},ready:()=>ready,frame:()=>frame,yaw:()=>yaw,info:()=>R.info.render};
  if(root){
    if(seenBefore)root.classList.add('has-entered');
    else{document.documentElement.classList.add('story-locked');const hold=()=>{if(!entered)window.portfolioMotion?.stop?.();};document.addEventListener('DOMContentLoaded',hold);
      part('.story-enter').addEventListener('click',()=>enter(true));
      document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!entered&&root&&!e.target.closest?.('button,a')){e.preventDefault();enter(true);}});}
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root&&entered&&document.documentElement.classList.contains('story-on')&&!document.querySelector('dialog[open]'))part('.story-skip').click();});
  }
  on();load().catch(error=>{console.error(error);fail();});
})();
