// Renderer, quality tiers, day cycle, sky, post-processing, adaptive resolution
import * as T from 'three';
export const QUAL={
  low:   {id:'low',   name:'Low',   px:560, aniso:1,shadow:1024,shR:26,shEvery:3,outline:false,grass:6000, post:false,msaa:0,refl:0,  npc:55, view:260,leaf:.55,dof:false,rays:false},
  medium:{id:'medium',name:'Medium',px:680, aniso:2,shadow:1024,shR:30,shEvery:2,outline:true, grass:11000, post:true, msaa:2,refl:0,  npc:75, view:340,leaf:.8, dof:true, rays:false},
  high:  {id:'high',  name:'High',  px:860, aniso:4,shadow:2048,shR:38,shEvery:1,outline:true, grass:26000,post:true, msaa:4,refl:512,npc:100,view:460,leaf:1,  dof:true, rays:true},
  ultra: {id:'ultra', name:'Ultra', px:1300,aniso:8,shadow:3072,shR:46,shEvery:1,outline:true, grass:42000,post:true, msaa:4,refl:1024,npc:140,view:600,leaf:1, dof:true, rays:true}};
const V3=(x,y,z)=>({value:new T.Vector3(x,y,z)});
export const G={q:QUAL.medium,t:0,wind:1,hour:16.4,scaleDyn:1,adaptive:true,focus:0,focusT:0,night:0,exposure:1,
  u:{uTime:{value:0},uSun:V3(.4,.6,.5),uLit:V3(1,1,1),uShd:V3(.8,.8,.9),uRim:V3(1,1,1),uFogC:V3(.7,.8,.9),uFogD:{value:.0035},uNight:{value:0},uZen:V3(.2,.4,.8),uHor:V3(.7,.8,.9),uSunC:V3(1,.9,.7),uPl:V3(0,0,0),uMoon:V3(0,1,0)}};

T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
`vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; vec3 x=max(color,0.); vec3 hi=.62+.38*(1.-exp(-(x-.62)/.42)); return mix(x,hi,step(.62,x)); }`);
const TM=`vec3 tm(vec3 c){vec3 x=max(c,0.);vec3 hi=.62+.38*(1.-exp(-(x-.62)/.42));return mix(x,hi,step(.62,x));}`;

export const scene=new T.Scene();export const camera=new T.PerspectiveCamera(48,2,.12,1400);
export let renderer;export const sun=new T.DirectionalLight(0xffffff,2),hemi=new T.HemisphereLight(0xbfd8ff,0x8a7a60,1);
scene.add(sun,sun.target,hemi);scene.fog=new T.FogExp2(0xbcd0e8,.0035);

export function detect(){
  let g='';try{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');g=e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'';c.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
  G.gpu=g;const m=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;G.mobile=m;
  if(!m)return /swiftshader|llvmpipe|software/i.test(g)?'low':'high';
  if(/G57|G68|G610|Adreno \(TM\) 6[1-4]/i.test(g))return'medium';
  if(/Adreno \(TM\) (7|8|65|66|67|68|69)|G7[1-9]|G6[15]\d|Immortalis|Apple/i.test(g))return'high';
  if(/G5[12]|G31|G7[12]\b|T8|PowerVR|Adreno \(TM\) [345]/i.test(g))return'low';
  return'medium'}

// ---------- sky ----------
const SKYFN=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
uniform vec3 uZen,uHor,uSunC,uSun,uMoon;uniform float uNight,uTime;
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.55));
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,6.)*.16+pow(s,42.)*.28)*(1.-uNight*.9);return c;}`;
const skyMat=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,fog:false,defines:{OCT:4},uniforms:{uZen:G.u.uZen,uHor:G.u.uHor,uSunC:G.u.uSunC,uSun:G.u.uSun,uMoon:G.u.uMoon,uNight:G.u.uNight,uTime:G.u.uTime,uLit:G.u.uLit},
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:SKYFN+`varying vec3 vD;uniform vec3 uLit;
  void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
   float s=dot(d,uSun);c+=uSunC*smoothstep(.9988,.9993,s)*5.*(1.-uNight);
   if(uNight>.02&&d.y>0.){vec2 g=d.xz/(d.y+.35)*46.;vec2 i=floor(g),f=fract(g)-.5;float r=h21(i);float tw=.6+.4*sin(uTime*(1.+r*3.)+r*40.);
     vec2 o=vec2(h21(i+3.1),h21(i+7.7))-.5;float st=smoothstep(.10*r+.02,0.,length(f-o*.7))*step(.80,r)*tw;c+=vec3(.9,.95,1.1)*st*uNight*1.5*smoothstep(0.,.25,d.y);
     float mw=fbm(d.xz/(d.y+.3)*2.2+vec2(d.x*2.,0.))*smoothstep(.55,0.,abs(d.x*.7+d.z*.5-.1));c+=vec3(.22,.26,.55)*mw*mw*uNight*.9;
     float m=dot(d,uMoon);c+=vec3(1.,.97,.86)*smoothstep(.9990,.9993,m)*uNight*1.6;c+=vec3(.35,.45,.75)*pow(max(m,0.),60.)*.45*uNight;}
   if(d.y>.015){ // anime cumulus: thresholded fbm with lit tops
     vec2 p=d.xz/(d.y+.16)*1.15+vec2(uTime*.0045,0.);float n=fbm(p*1.35);float cov=smoothstep(.50,.60,n);
     float n2=fbm(p*1.35+uSun.xz*.13+vec2(0.,.02));float lit=clamp((n-n2)*4.2+.62,0.,1.);
     vec3 cl=mix(mix(uZen,uHor,.62)*.92+uSunC*.06,uLit*.95+uSunC*.22,smoothstep(.35,.75,lit));cl=mix(cl,c*1.25+.02,uNight*.72);
     c=mix(c,cl,cov*smoothstep(.015,.16,d.y)*.92);
     float ci=smoothstep(.45,.9,fbm(d.xz/(d.y+.3)*vec2(1.,5.)+3.));c=mix(c,uHor+uSunC*.18,ci*.22*smoothstep(.1,.5,d.y)*(1.-uNight));}
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
export const sky=new T.Mesh(new T.IcosahedronGeometry(10,3),skyMat);sky.frustumCulled=false;sky.renderOrder=5;scene.add(sky);
export {SKYFN};

// key colours through the day: hour, zenith, horizon, sun, lit(char), shade(char), sunI, hemiI
const K=[
 [0,  '#0a1236','#27386e','#8fa6e0',[.50,.58,.86],[.30,.34,.58],.55,.75],
 [4.6,'#10194a','#3a4a86','#9fb0e8',[.52,.58,.84],[.32,.35,.58],.55,.75],
 [6,  '#3f66b8','#ffb9a0','#ffb27a',[1.0,.82,.72],[.66,.58,.72],1.7,1.1],
 [8,  '#2f7fe0','#bfe2f7','#ffe9c0',[1.04,1.0,.94],[.80,.80,.93],2.7,1.5],
 [13, '#1f74e6','#aedcf8','#fff4d8',[1.06,1.04,1.0],[.83,.85,.97],3.0,1.6],
 [16, '#2b72d6','#ffe0b8','#ffdf9c',[1.07,.99,.88],[.80,.76,.88],2.8,1.45],
 [18, '#34509f','#ff9d6e','#ff8a4c',[1.08,.83,.68],[.68,.56,.72],2.2,1.15],
 [19.2,'#1c2a6e','#c96f8e','#ff7a66',[.80,.66,.80],[.46,.42,.66],1.0,.95],
 [20.6,'#0b1440','#2c3f7c','#8fa6e0',[.55,.60,.88],[.33,.36,.60],.6,.8],
 [24, '#0a1236','#27386e','#8fa6e0',[.50,.58,.86],[.30,.34,.58],.55,.75]].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),new T.Color(k[3]),new T.Vector3(...k[4]),new T.Vector3(...k[5]),k[6],k[7]]);
const cA=new T.Color(),cV=v=>new T.Vector3(v.r,v.g,v.b);
export function setTime(h){
  G.hour=h=(h%24+24)%24;let i=0;while(K[i+1][0]<h)i++;const a=K[i],b=K[i+1],f=(h-a[0])/(b[0]-a[0]),u=G.u;
  u.uZen.value.copy(cV(cA.lerpColors(a[1],b[1],f)));u.uHor.value.copy(cV(cA.lerpColors(a[2],b[2],f)));scene.fog.color.copy(cA).multiplyScalar(.96);
  u.uSunC.value.copy(cV(cA.lerpColors(a[3],b[3],f)));sun.color.copy(cA);u.uLit.value.lerpVectors(a[4],b[4],f);u.uShd.value.lerpVectors(a[5],b[5],f);
  sun.intensity=T.MathUtils.lerp(a[6],b[6],f);hemi.intensity=T.MathUtils.lerp(a[7],b[7],f);
  const nt=G.night=h<5?1:h<6.4?1-(h-5)/1.4:h<18.4?0:h<20?(h-18.4)/1.6:1;u.uNight.value=nt;
  const an=(h-6)/12*Math.PI;const el=Math.sin(an);
  const day=h>5.6&&h<18.9;const sd=new T.Vector3(Math.cos(an)*.95,Math.max(el,.06)*.92+.05,.42).normalize();
  const md=new T.Vector3(-.45,.62,.55).normalize();u.uMoon.value.copy(md);
  G.sunDir=day?sd:md;u.uSun.value.copy(day?sd:md);
  hemi.color.copy(cA.lerpColors(a[1],b[1],f)).lerp(new T.Color(1,1,1),.55);hemi.groundColor.copy(cA.lerpColors(a[2],b[2],f)).multiplyScalar(.55).lerp(new T.Color(.55,.45,.35),.4);
  u.uFogC.value.set(scene.fog.color.r,scene.fog.color.g,scene.fog.color.b);
  u.uRim.value.copy(u.uSunC.value).multiplyScalar(nt>.5?.6:.75);
}

// ---------- post ----------
let rt,chain=[],quadS,quadC,quadM,down,up,fin,rays,rayRT,W=2,H=2;
const FV=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const mk=(fs,un)=>new T.ShaderMaterial({vertexShader:FV,fragmentShader:'varying vec2 v;'+fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false});
export function initGfx(canvas,qid){
  G.q=QUAL[qid];renderer=new T.WebGLRenderer({canvas,antialias:!G.q.post,powerPreference:'high-performance',stencil:false,alpha:false});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=T.CustomToneMapping;renderer.info.autoReset=false;
  sun.castShadow=true;sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;
  quadS=new T.Scene();quadC=new T.Camera();quadM=new T.Mesh(new T.PlaneGeometry(2,2));quadM.frustumCulled=false;quadS.add(quadM);
  down=mk(`uniform sampler2D s;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(s,v).rgb*4.;c+=min(texture2D(s,v+px*vec2(1,1)).rgb,vec3(12.));c+=min(texture2D(s,v+px*vec2(-1,1)).rgb,vec3(12.));c+=min(texture2D(s,v+px*vec2(1,-1)).rgb,vec3(12.));c+=min(texture2D(s,v+px*vec2(-1,-1)).rgb,vec3(12.));gl_FragColor=vec4(min(c/8.,vec3(8.)),1.);}`,{s:{value:null},px:{value:new T.Vector2()},th:{value:0}});
  up=mk(`uniform sampler2D s;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(s,v+px*vec2(1,0)).rgb+texture2D(s,v-px*vec2(1,0)).rgb+texture2D(s,v+px*vec2(0,1)).rgb+texture2D(s,v-px*vec2(0,1)).rgb;c=c*2.+texture2D(s,v+px).rgb+texture2D(s,v-px).rgb+texture2D(s,v+px*vec2(1,-1)).rgb+texture2D(s,v+px*vec2(-1,1)).rgb;gl_FragColor=vec4(c/12.*k,1.);}`,{s:{value:null},px:{value:new T.Vector2()},k:{value:1}});
  up.blending=T.CustomBlending;up.blendSrc=T.OneFactor;up.blendDst=T.OneFactor;up.transparent=true;
  rays=mk(`uniform sampler2D s;uniform vec2 sp;uniform float k;void main(){vec2 d=(sp-v)/14.*.72;vec2 p=v;float w=1.;vec3 c=vec3(0.);for(int i=0;i<14;i++){vec3 q=texture2D(s,p).rgb;c+=max(q-.92,0.)*w;w*=.92;p+=d;}gl_FragColor=vec4(c/14.*k,1.);}`,{s:{value:null},sp:{value:new T.Vector2()},k:{value:0}});
  fin=mk(TM+`uniform sampler2D s,b,b0,r,dt;uniform float focus,near,far,fk,ex,time,rk,fadeK;uniform vec2 px;uniform vec3 fadeC;
   void main(){vec3 c=texture2D(s,v).rgb;
   if(fk>.01){float z=texture2D(dt,v).r*2.-1.;float d=2.*near*far/(far+near-z*(far-near));float co=clamp(abs(d-focus)/(focus*.55+.25)-.35,0.,1.)*fk;if(d<focus)co*=.6;
     vec3 bl=texture2D(b0,v).rgb;c=mix(c,bl,smoothstep(.05,.6,co));}
   vec3 bm=texture2D(b,v).rgb*.36;c=mix(c,bm,.06)+max(bm-.80,0.)*.34;c+=texture2D(r,v).rgb*rk;
   c=tm(c*ex);
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.18);
   vec2 q=v-.5;c*=1.-dot(q,q)*.42;
   c=mix(c,fadeC,fadeK);
   c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
   c+=(fract(sin(dot(v*vec2(1213.,917.)+time,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
   gl_FragColor=vec4(c,1.);}`,{s:{value:null},b:{value:null},b0:{value:null},r:{value:null},dt:{value:null},focus:{value:3},near:{value:.1},far:{value:1000},fk:{value:0},ex:{value:1},time:{value:0},rk:{value:0},px:{value:new T.Vector2()},fadeK:{value:0},fadeC:{value:new T.Vector3()}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();G.onLost?.()});applyQuality(qid)}
export function applyQuality(qid){
  G.q=QUAL[qid];const s=sun.shadow;if(s.map){s.map.dispose();s.map=null}s.mapSize.set(G.q.shadow,G.q.shadow);const r=G.q.shR;Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:170});s.camera.updateProjectionMatrix();
  G.scaleDyn=1;skyMat.defines.OCT=qid==='low'?3:4;skyMat.needsUpdate=true;resize(true);G.onQuality?.()}
let cssW=2,cssH=2;
export function resize(force){
  const el=G.view;if(!el||!renderer)return;const w=el.clientWidth,h=el.clientHeight;const dpr=Math.min(devicePixelRatio||1,3);
  const base=Math.min(1,G.q.px/(h*dpr));const k=dpr*base*G.scaleDyn;const nw=Math.max(2,Math.round(w*k)),nh=Math.max(2,Math.round(h*k));
  if(!force&&nw===W&&nh===H&&cssW===w)return;W=nw;H=nh;cssW=w;cssH=h;renderer.setPixelRatio(1);renderer.setSize(W,H,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  rt?.depthTexture?.dispose();rt?.dispose();chain.forEach(c=>c.dispose());chain=[];rayRT?.dispose();rt=rayRT=null;
  if(G.q.post){const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false};
    rt=new T.WebGLRenderTarget(W,H,{...o,depthBuffer:true,samples:G.q.msaa});if(G.q.dof){rt.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType)}
    let a=W,b=H;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push(new T.WebGLRenderTarget(a,b,o))}
    if(G.q.rays)rayRT=new T.WebGLRenderTarget(W>>2,H>>2,o)}
}
function pass(m,target){quadM.material=m;renderer.setRenderTarget(target);renderer.render(quadS,quadC)}
const sv=new T.Vector3();
let blackT;export const fade={k:0,c:new T.Vector3(.02,.02,.05)};
export function renderFrame(){
  if(!G.q.post){renderer.setRenderTarget(null);renderer.toneMappingExposure=G.exposure;renderer.render(scene,camera);return}
  if(!blackT){blackT=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);blackT.needsUpdate=true}
  renderer.setRenderTarget(rt);renderer.render(scene,camera);
  let src=rt.texture,w=W,h=H;const ac=renderer.autoClear;renderer.autoClear=false;
  for(const c of chain){down.uniforms.s.value=src;down.uniforms.px.value.set(1/w,1/h);pass(down,c);src=c.texture;w=c.width;h=c.height}
  // keep level 1 clean for depth of field, accumulate the glow in the lower levels
  for(let i=chain.length-1;i>1;i--){up.uniforms.s.value=chain[i].texture;up.uniforms.px.value.set(1/chain[i].width,1/chain[i].height);up.uniforms.k.value=.75;pass(up,chain[i-1])}
  const f=fin.uniforms;f.rk.value=0;
  if(rayRT&&G.night<.5){sv.copy(G.sunDir).multiplyScalar(100).add(camera.position).project(camera);const vis=sv.z<1&&Math.abs(sv.x)<1.6&&Math.abs(sv.y)<1.6;if(vis){rays.uniforms.s.value=chain[1].texture;rays.uniforms.sp.value.set(sv.x*.5+.5,sv.y*.5+.5);const e=1-Math.max(0,Math.max(Math.abs(sv.x),Math.abs(sv.y))-.9)/.7;rays.uniforms.k.value=Math.max(0,e);pass(rays,rayRT);f.rk.value=.55*Math.max(0,e)}}
  f.s.value=rt.texture;f.b.value=chain[1].texture;f.b0.value=chain[0].texture;f.r.value=rayRT?rayRT.texture:blackT;f.dt.value=rt.depthTexture||blackT;
  G.focusK=(G.focusK||0)+((G.focus>0&&G.q.dof?1:0)-(G.focusK||0))*.08;f.fk.value=rt.depthTexture?G.focusK:0;if(G.focus>0)f.focus.value+=(G.focus-f.focus.value)*.2;
  f.near.value=camera.near;f.far.value=camera.far;f.ex.value=G.exposure;f.time.value=G.t%10;f.fadeK.value=0;
  // normalise accumulated bloom energy
  pass(fin,null);renderer.autoClear=ac}
// ---------- adaptive resolution ----------
let ema=20,hold=0;
export function adapt(ms){ema+=(Math.min(ms,120)-ema)*.05;G.fps=1000/ema;if(!G.adaptive||(hold-=ms)>0)return;
  const tgt=G.fpsCap===30?33.4:17.5;if(ema>tgt*1.28&&G.scaleDyn>.6){G.scaleDyn=Math.max(.6,G.scaleDyn-.1);hold=1600;resize()}
  else if(ema<tgt*1.04&&G.scaleDyn<1){G.scaleDyn=Math.min(1,G.scaleDyn+.05);hold=5000;resize()}
  else if(ema>tgt*1.6&&G.scaleDyn<=.6)G.slow=(G.slow||0)+1}
