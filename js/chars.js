// Characters: loading, anime shading, animation, facial expression, spring physics, IK
import * as T from 'three';
import {G} from './gfx.js';

const TA={Int8Array,Uint8Array,Int16Array,Uint16Array,Float32Array};
const _v=new T.Vector3(),_v2=new T.Vector3(),_v3=new T.Vector3(),_v4=new T.Vector3(),_q=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),_e=new T.Euler(),_sc=new T.Vector3();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const loadStats={done:0,total:0,cb:null};
async function glb(url){
  loadStats.total++;const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  const s=atob((await r.json()).glb),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const b=u.buffer;loadStats.done++;loadStats.cb?.();
  const d=new DataView(b),n=d.getUint32(12,true);
  return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))).extras,b,o:28+n};
}
const texCache={};
function tex(url){return texCache[url]||(texCache[url]=(async()=>{
  loadStats.total++;const bl=await (await fetch(url)).blob();
  let im;const half=G.q.id==='low';
  if(half){const t=await createImageBitmap(bl);im=await createImageBitmap(t,{resizeWidth:t.width>>1,resizeHeight:t.height>>1,resizeQuality:'high'})}
  else im=await createImageBitmap(bl,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const t=new T.Texture(im);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=G.q.aniso;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  loadStats.done++;loadStats.cb?.();return t})())}
function geo(f,k,opt={}){
  const m=f.j[k],get=n=>{const [o,l,t]=m.lay[n];return new TA[t](f.b,f.o+m.off+o,l)};
  const P=get('pos'),nv=P.length/3,p=new Float32Array(P.length);for(let i=0;i<P.length;i++)p[i]=P[i]/32767*m.ext;
  const N=get('nor'),part=get('part'),nn=new Int8Array(N);
  if(opt.eye){ // spherical normals on the face give clean anime shading
    const c=opt.head;for(let i=0;i<nv;i++)if(part[i]===0){const bz=p[i*3+2]-c[2],by=p[i*3+1]-c[1];if(by>.05){const k=.12*Math.min(1,Math.max(0,(.0-bz)/.04));p[i*3]=c[0]+(p[i*3]-c[0])*(1-k);p[i*3+1]=c[1]+.08+(by-.08)*(1-k);p[i*3+2]=c[2]+bz*(1-k)}
      _v.set(p[i*3]-c[0],(p[i*3+1]-c[1]-.05)*.55,p[i*3+2]-c[2]+.02).normalize();_v2.set(nn[i*3]/127,nn[i*3+1]/127,nn[i*3+2]/127).lerp(_v,.72).normalize();
      nn[i*3]=_v2.x*127;nn[i*3+1]=_v2.y*127;nn[i*3+2]=_v2.z*127}}
  else if(k==='body')for(let i=0;i<nv;i++)if(part[i]===0||part[i]===5){const c=opt.head,by=p[i*3+1]-c[1];if(by>.03){const q=.16*Math.min(1,(by-.03)/.03);p[i*3]=c[0]+(p[i*3]-c[0])*(1-q);p[i*3+1]=c[1]+.09+(by-.09)*(1-q);p[i*3+2]=c[2]+.01+(p[i*3+2]-c[2]-.01)*(1-q)}}
  const at={position:new T.BufferAttribute(p,3),normal:new T.BufferAttribute(nn,3,true),uv:new T.BufferAttribute(get('uv'),2,true),
    skinIndex:new T.BufferAttribute(get('ji'),4),skinWeight:new T.BufferAttribute(get('jw'),4,true),part:new T.BufferAttribute(part,1)};
  const mk=i=>{const g=new T.BufferGeometry();for(const a in at)g.setAttribute(a,at[a]);g.setIndex(new T.BufferAttribute(get(i),1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.8,0),1.3);return g};
  const hi=mk('ihi'),lo=mk('ilo');
  if(m.mext){hi.morphTargetsRelative=true;hi.morphAttributes.position=[];
    for(let i=0;i<13;i++){const a=get('m'+i),o=new Float32Array(a.length);for(let q=0;q<a.length;q++)o[q]=a[q]/32767*m.mext;hi.morphAttributes.position.push(new T.BufferAttribute(o,3))}}
  return {hi,lo,lum:m.lum};
}
const cc={},hc={};
const loadBody=id=>cc[id]||(cc[id]=(async()=>{const [f,ft,bt]=await Promise.all([glb(`assets/char_${id}.json`),tex(`assets/face_${id}.webp`),tex(`assets/body_${id}.webp`)]);
  const head=f.j.bones.find(b=>b.n==='head').w;return {id,j:f.j,face:geo(f,'face',{eye:f.j.eye,head}),body:geo(f,'body',{head}),ft,bt,head}})());
const loadHair=id=>hc[id]||(hc[id]=(async()=>{const [f,t]=await Promise.all([glb(`assets/hair_${id}.json`),tex(`assets/hair_${id}.webp`)]);return {id,j:f.j,hair:geo(f,'hair'),t}})());

// ---------- animation library ----------
export const clips={};
export async function loadAnims(){
  const f=await glb('assets/anims.json'),A=f.j,D=new Int16Array(f.b,f.o);
  for(const k in A.clips){const c=A.clips[k],F=c.F,t=new Float32Array(F);for(let i=0;i<F;i++)t[i]=c.dur*i/(F-1);const tr=[];
    A.bones.forEach((b,i)=>{const v=new Float32Array(F*4);for(let q=0;q<F*4;q++)v[q]=D[c.q+i*F*4+q]/32767;tr.push(new T.QuaternionKeyframeTrack(b+'.quaternion',t,v))});
    const h=new Float32Array(F*3);for(let q=0;q<F*3;q++)h[q]=D[c.h+q]/16000;
    if(k!=='sitin'&&k!=='sitout'){/* in place */}
    tr.push(new T.VectorKeyframeTrack('hipsDrv.position',t,h));clips[k]=new T.AnimationClip(k,c.dur,tr)}
}

// ---------- shader ----------
const VS=`
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute float part;
varying vec2 vUv;varying vec3 vN,vW,vL;flat varying int vP;
#ifdef OUTLINE
uniform float uOut;
#endif
void main(){
  vUv=uv;vP=int(part+.5);vL=position;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vN=inverseTransformDirection(transformedNormal,viewMatrix);
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vW=(modelMatrix*vec4(transformed,1.)).xyz;
  #ifdef OUTLINE
  vec3 n=normalize(transformedNormal);float w=uOut*clamp(-mvPosition.z,.6,7.);
  if(vP==3||vP==4||vP==6||vP==7)w=0.;
  mvPosition.xyz+=n*w;mvPosition.z-=.0025;gl_Position=projectionMatrix*mvPosition;
  #endif
}`;
const FS=`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec2 vUv;varying vec3 vN,vW,vL;flat varying int vP;
uniform sampler2D map;uniform vec3 uHair,uIris,uSkin,uCloth,uSun,uLit,uShd,uRim,uLamp,uLampDir,uFogC,uHead,uEye;
uniform vec4 uLum;uniform float uHairMix,uIrisMix,uHue,uSat,uFogD,uBlush,uTime,uFade,uFaceF;
vec3 toG(vec3 c){return pow(max(c,0.),vec3(.4545));}vec3 toL(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 hue(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),o=cos(a);return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o);}
void main(){
  vec4 t=texture2D(map,vUv);
  #ifdef FACE
  if(t.a<.04)discard;
  #else
  if(t.a<.45)discard;
  #endif
  if(uFade<1.){float d=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(d>uFade)discard;}
  vec3 a=t.rgb;
  if(vP==5){vec3 g=toG(a);float l=dot(g,vec3(.3,.59,.11))/uLum.x;a=mix(a,toL(min(uHair*pow(l,.85),vec3(1.2))),uHairMix);}
  else if(vP==3){vec3 g=toG(a);float l=dot(g,vec3(.3,.59,.11))/uLum.y;a=mix(a,toL(min(uIris*pow(l,1.25)*.92,vec3(1.1))),uIrisMix);}
  else if(vP==0){a*=uSkin;
  #ifdef FACE
  float sc=smoothstep(.0,-.02,vL.z-uHead.z)*smoothstep(.05,.07,vL.y-uHead.y);a=mix(a,toL(uHair*.82),sc*uHairMix);
  #else
  a=mix(a,toL(uHair*.82),smoothstep(.02,.04,vL.y-uHead.y)*uHairMix);
  #endif
  }
  else if(vP==1||vP==2){vec3 g=toG(a);if(uHue!=0.)g=clamp(hue(g,uHue),0.,1.);g=mix(vec3(dot(g,vec3(.3,.59,.11))),g,uSat);a=toL(g)*(vP==1?uCloth:vec3(1.));}
  #ifdef OUTLINE
    if(vP==3||vP==4||vP==6||vP==7)discard;
    vec3 oc=a*a*.42*(vP==0?vec3(.85,.42,.38):vec3(.55,.5,.62));
    oc*=uLit*.9+uLamp*.3;
    float of=1.-exp(-pow(uFogD*length(vW-cameraPosition),2.));
    gl_FragColor=vec4(mix(oc,uFogC,of),1.);
  #else
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  vec3 V=normalize(cameraPosition-vW);
  float sh=getShadowMask();
  #ifdef FACE
  sh=mix(1.,sh,.55);
  #endif
  float nl=dot(N,uSun)*.5+.5;nl=mix(nl*.62,nl,sh);
  float rp=smoothstep(.44,.54,nl);
  vec3 st=vP==0?vec3(.93,.70,.68):vP==5?vec3(.68,.62,.80):vec3(.70,.67,.84);
  if(vP==6||vP==3)st=vec3(.88,.86,.95);
  if(vP==4||vP==7)st=vec3(.85);
  vec3 c=a*mix(st*uShd,uLit,rp);
  if(vP==0)c+=a*vec3(.20,.04,.02)*uLit*(1.-abs(rp*2.-1.)); // skin scatter at the terminator
  float ld=smoothstep(.35,.75,dot(N,uLampDir)*.5+.5);c+=a*uLamp*(.35+ld*.9);
  float nv=max(dot(N,V),0.);
  float fr=pow(1.-nv,3.5);
  if(vP==5){
    vec3 H=normalize(V+vec3(0.,.55,0.)+uSun*.25);float s=dot(N,H);
    float ring=smoothstep(.90,.965,s+.018*sin(vL.x*190.)+.012*sin(vL.z*230.))*(1.-smoothstep(.975,1.,s)*.4);
    c+=(a*.75+.10)*ring*uLit*(.25+.45*rp);
  }
  if(vP==1||vP==2||vP==5||vP==0){float rs=smoothstep(.25,.7,fr)*(.35+.65*max(dot(N,uSun)*.5+.5,0.));c+=uRim*rs*(a*.7+.18)*(vP==0?.55:1.);}
  if(vP==3){c=a*mix(uShd,uLit,.8)*1.12+a*uLamp*.8+a*a*.25*uLit;}
  if(vP==6)c+=t.rgb*.10*uLit;
  #ifdef FACE
  if(vP==0){vec2 q=vec2(abs(vL.x-uHead.x)-uEye.x*1.28,vL.y-uHead.y-uEye.y+.034);float bl=exp(-dot(q*vec2(1.,1.5),q*vec2(1.,1.5))*2600.);
    float hat=.5+.5*smoothstep(-.2,.6,sin((q.x*1.0+q.y*.6)*1500.));
    c=mix(c,c*vec3(1.04,.55,.55),bl*uBlush*(.62+.18*hat)*step(0.,vL.z-uHead.z));}
  #endif
  float f=1.-exp(-pow(uFogD*length(vW-cameraPosition),2.));
  gl_FragColor=vec4(mix(c,uFogC,f),
  #ifdef FACE
  t.a
  #else
  1.
  #endif
  );
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function mkMat(map,own,kind,outline){
  const u=T.UniformsUtils.clone(T.UniformsLib.lights);
  Object.assign(u,{map:{value:map},uSun:G.u.uSun,uLit:G.u.uLit,uShd:G.u.uShd,uRim:G.u.uRim,uFogC:G.u.uFogC,uFogD:G.u.uFogD,uTime:G.u.uTime,uOut:{value:.00115}},own);
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS,lights:true,side:outline?T.BackSide:kind==='face'?T.FrontSide:T.DoubleSide,defines:{}});
  if(kind==='face'){m.defines.FACE='';if(!outline){m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneFactor;m.side=T.DoubleSide}}
  if(outline)m.defines.OUTLINE='';
  return m;
}
const depthMat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});

// ---------- spring bones ----------
class Springs{
  constructor(list,bones,cols,colBones,scale=1){
    this.j=[];this.cols=cols;this.cb=colBones;
    for(const s of list){let b=bones[s.b];let first=true;
      while(b){const ch=b.children.find(c=>c.isBone);const l=ch?ch.position.clone():(b.position.lengthSq()>1e-6?b.position.clone().normalize().multiplyScalar(.07):null);
        if(!l||l.lengthSq()<1e-8){b=ch;continue}
        this.j.push({b,ax:l.clone().normalize(),len:l.length()*scale,cur:new T.Vector3(),prev:new T.Vector3(),s:s.s,g:s.g,d:s.d,r:s.r*scale*.8,init:false});b=ch;first=false}}
    this.last=new T.Vector3();this.ready=false;
  }
  update(root,dt){
    const wind=G.wind;root.getWorldPosition?.(_v4);const mv=_v3.copy(_v4).sub(this.last);if(mv.lengthSq()>4)this.ready=false;this.last.copy(_v4);
    const cp=[];if(G.q.id!=='low')for(const c of this.cols){const b=this.cb[c.b];if(!b)continue;cp.push(new T.Vector3(c.o[0],c.o[1],c.o[2]).applyMatrix4(b.matrixWorld),c.r*b.getWorldScale(_v2).x)}
    const n=dt>.025?2:1,h=Math.min(dt,.05)/n;
    for(const j of this.j){const p=j.b.parent;p.updateWorldMatrix(false,false);j.b.quaternion.identity();j.b.updateMatrix();j.b.matrixWorld.multiplyMatrices(p.matrixWorld,j.b.matrix);
      const o=_v.setFromMatrixPosition(j.b.matrixWorld);p.matrixWorld.decompose(_v2,_q,_sc);
      const rest=_v2.copy(j.ax).applyQuaternion(_q);
      if(!this.ready){j.cur.copy(o).addScaledVector(rest,j.len);j.prev.copy(j.cur)}
      else{ j.cur.addScaledVector(mv,.72);j.prev.addScaledVector(mv,.72);
       for(let k=0;k<n;k++){
        const nx=j.cur.x+(j.cur.x-j.prev.x)*(1-Math.max(j.d,.12)),ny=j.cur.y+(j.cur.y-j.prev.y)*(1-Math.max(j.d,.12)),nz=j.cur.z+(j.cur.z-j.prev.z)*(1-Math.max(j.d,.12));
        j.prev.copy(j.cur);const st=(j.s*2.4+.5)*h;const w=wind*h*.10*(.5+.5*Math.sin(G.t*2.1+o.x*1.7+o.y*6));
        j.cur.set(nx+rest.x*st+w,ny+rest.y*st-j.g*h-.03*h,nz+rest.z*st+w*.6);
        for(let c=0;c<cp.length;c+=2){const R=cp[c+1]+j.r;_v4.copy(j.cur).sub(cp[c]);const L=_v4.length();if(L<R&&L>1e-5)j.cur.copy(cp[c]).addScaledVector(_v4,R/L)}
        j.cur.sub(o).normalize().multiplyScalar(j.len).add(o)}}
      _v4.copy(j.cur).sub(o).normalize();_q2.copy(_q).invert();_v4.applyQuaternion(_q2);j.b.quaternion.setFromUnitVectors(j.ax,_v4);
      j.b.updateMatrix();j.b.matrixWorld.multiplyMatrices(p.matrixWorld,j.b.matrix)}
    this.ready=true;
  }
}

const M={a:0,i:1,u:2,e:3,o:4,blink:5,blinkL:6,blinkR:7,angry:8,fun:9,joy:10,sorrow:11,surprised:12};
export const EXPR={neutral:{fun:.12},happy:{fun:.75},joy:{joy:1},sad:{sorrow:.85},angry:{angry:.8},surprised:{surprised:.9},shy:{fun:.35,sorrow:.3},love:{fun:.9},kiss:{u:.42,fun:.15},laugh:{joy:1,a:.35},wink:{blinkL:1,fun:.8},calm:{fun:.3}};
export const SKINS=[[1,1,1],[1,.93,.86],[.93,.80,.69],[.80,.63,.50],[.62,.45,.34]];

export class Character{
  constructor(){this.root=new T.Group();this.scaleG=new T.Group();this.root.add(this.scaleG);this.weights=new Float32Array(13);this.expr='neutral';this.nextBlink=2;this.blinkT=-1;this.talkT=0;this.lookW=0;this.look=null;this.lx=0;this.ly=0;this.blush=0;this.blushT=0;
    this.ov={};this.ovName=null;this.ovW=0;this.ovT=0;this.ik=null;this.fade=1;this.tw=[];this.lod=0;this.speedA=1;this.hipY=0;this.lean=0;this.frame=Math.random()*4|0;this.eyesClosed=0;this.lampT=0;
    this.own={uHair:{value:new T.Color(1,1,1)},uIris:{value:new T.Color(1,1,1)},uSkin:{value:new T.Vector3(1,1,1)},uCloth:{value:new T.Color(1,1,1)},uLum:{value:new T.Vector4(.5,.5,.5,.5)},uHairMix:{value:0},uIrisMix:{value:0},uHue:{value:0},uSat:{value:1},uBlush:{value:0},uLamp:{value:new T.Vector3()},uLampDir:{value:new T.Vector3(0,1,0)},uFade:{value:1},uHead:{value:new T.Vector3()},uEye:{value:new T.Vector3()}}}
  async build(look){
    this.lookCfg=look;const B=await loadBody(look.body);const Hr=await loadHair(look.hair||look.body);
    if(this.lookCfg!==look)return this;
    if(this.bodyId!==look.body)this._body(B);
    if(this.hairId!==(Hr.id+look.body))this._hair(Hr);
    this.applyLook(look);return this;
  }
  _body(B){
    this.scaleG.clear();this.saved=null;this.hairRoot=null;this.hairId=null;this.B=B;this.bodyId=B.id;this.hairSp=null;
    const bs=B.j.bones,bones=bs.map(b=>{const o=new T.Bone();o.name=b.n;return o});
    bs.forEach((b,i)=>{const p=b.p<0?[0,0,0]:bs[b.p].w;bones[i].position.set(b.w[0]-p[0],b.w[1]-p[1],b.w[2]-p[2]);if(b.p>=0)bones[b.p].add(bones[i])});
    this.rig=new T.Group();this.rig.add(bones[0]);this.drv=new T.Object3D();this.drv.name='hipsDrv';this.rig.add(this.drv);this.scaleG.add(this.rig);
    this.bn={};bones.forEach(b=>this.bn[b.name]=b);this.bones=bones;this.hip0=bs[0].w[1];this.headY=B.head[1];this.hipZ=bs[0].w[2];
    this.sk=new T.Skeleton(bones,bs.map(b=>new T.Matrix4().makeTranslation(-b.w[0],-b.w[1],-b.w[2])));
    this.meshes=[];this.outl=[];
    this.faceU={...this.own,uLum:{value:new T.Vector4(.5,B.face.lum[3]||.5,0,0)}};this.bodyU={...this.own,uLum:{value:new T.Vector4(B.body.lum[5]||.5,.5,0,0)}};
    this.own.uHead.value.fromArray(B.head);this.own.uEye.value.fromArray(B.j.eye).setX(Math.abs(B.j.eye[0]));
    this.face=this._mesh(B.face,B.ft,this.faceU,'face',this.sk);this._mesh(B.body,B.bt,this.bodyU,'body',this.sk);
    this.bodySp=new Springs(B.j.springs.body||B.j.springs,bones,B.j.cols,bones,1);
    this.mixer=new T.AnimationMixer(this.rig);this.act={};this.cur=null;
    this.arms={};for(const s of ['left','right'])this.arms[s]={a:this.bn[s+'LowerArm'].position.length(),b:this.bn[s+'Hand'].position.length()*1.08};
  }
  _mesh(g,map,u,kind,sk,isHair){
    const mk=(mat)=>{const m=new T.SkinnedMesh(g.hi,mat);m.bind(sk,new T.Matrix4());m.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),1.25);m.userData={g,isHair};return m};
    const m=mk(mkMat(map,u,kind));m.castShadow=kind!=='face';m.receiveShadow=true;m.renderOrder=kind==='face'?1:0;this.scaleG.add(m);this.meshes.push(m);
    const o=mk(mkMat(map,u,kind,true));o.castShadow=false;o.renderOrder=2;this.scaleG.add(o);this.outl.push(o);
    if(kind==='face')o.morphTargetInfluences=m.morphTargetInfluences;
    return m}
  _hair(H){
    for(const a of ['meshes','outl'])this[a]=this[a].filter(m=>{if(m.userData.isHair){this.scaleG.remove(m);m.material.dispose();return false}return true});
    if(this.hairRoot)this.hairRoot.removeFromParent();
    const s=clamp(this.B.j.eye[1]/H.j.eye[1],.85,1.18);const bs=H.j.bones,bones=bs.map(b=>{const o=new T.Bone();o.name='h_'+b.n;return o});
    bs.forEach((b,i)=>{if(b.p<0)return;const p=bs[b.p].w;bones[i].position.set(b.w[0]-p[0],b.w[1]-p[1],b.w[2]-p[2]);bones[b.p].add(bones[i])});
    bones[0].scale.setScalar(s);const dz=this.B.j.eye[2]-H.j.eye[2]*s;bones[0].position.z=clamp(dz,-.02,.02);
    this.hairRoot=bones[0];this.bn.head.add(bones[0]);
    const sk=new T.Skeleton(bones,bs.map(b=>new T.Matrix4().makeTranslation(-b.w[0],-b.w[1],-b.w[2])));
    this.hairU={...this.own,uLum:{value:new T.Vector4(H.hair.lum[5]||.5,.5,0,0)}};
    this._mesh(H.hair,H.t,this.hairU,'hair',sk,true);this.hairId=H.id+this.B.id;
    this.hairSp=new Springs(H.j.springs.hair||H.j.springs,bones,this.B.j.cols,this.bones,s);
  }
  applyLook(l){const o=this.own;const C=h=>{const c=new T.Color(h);c.convertLinearToSRGB();return c};
    o.uHairMix.value=l.hairCol?1:0;if(l.hairCol)o.uHair.value.copy(C(l.hairCol));o.uIrisMix.value=l.eyeCol?1:0;if(l.eyeCol)o.uIris.value.copy(C(l.eyeCol));
    o.uHue.value=(l.hue||0)*Math.PI/180;o.uSat.value=l.sat??1;o.uCloth.value.set(l.tint||'#ffffff');o.uSkin.value.fromArray(SKINS[l.skin||0]);
    this.h=l.height||1;this.scaleG.scale.setScalar(this.h);this.setLod(this.lod,true)}
  get headTop(){return (this.headY+.27)*this.h}
  setLod(l,f){if(l===this.lod&&!f)return;this.lod=l;for(const m of this.meshes||[]){m.geometry=l?m.userData.g.lo:m.userData.g.hi}
    const ol=l===0&&G.q.outline;for(const m of this.outl||[])m.visible=ol}
  shadows(on){for(const m of this.meshes||[])if(m.userData.g!==this.B.face)m.castShadow=on}
  play(n,{fade=.25,speed=1,once=false,force=false,at=0}={}){
    if(!this.mixer||!clips[n])return;if(this.cur===n&&!force){this.act[n].timeScale=speed;return this.act[n]}
    const a=this.act[n]||(this.act[n]=this.mixer.clipAction(clips[n]));const p=this.act[this.cur];
    a.reset();a.time=at;a.timeScale=speed;a.setLoop(once?T.LoopOnce:T.LoopRepeat,Infinity);a.clampWhenFinished=once;a.enabled=true;a.setEffectiveWeight(1);
    if(p&&p!==a){if((n==='walk'||n==='jog'||n==='sprint')&&(this.cur==='walk'||this.cur==='jog'||this.cur==='sprint'))a.time=p.time/p.getClip().duration*a.getClip().duration;a.play();a.crossFadeFrom(p,fade,false)}else a.play();
    this.cur=n;return a}
  emote(n,dur=2.4){this.ovNext=n;this.ovDur=dur;this.ovT=0;if(n)this.ovName=n}
  setExpr(e,t=0){this.expr=e;this.exprT=t}
  say(sec){this.talkT=sec}
  bw(n,o=_v){return this.bn[n].getWorldPosition(o)}
  // two-bone arm IK toward a world point
  reach(side,target,w=1,poleY=-1,poleOut=.5,poleBack=.35){
    if(w<=.001)return;const S=side==='left'?1:-1,A=this.arms[side],k=this.h,u=this.bn[side+'UpperArm'],l=this.bn[side+'LowerArm'];
    u.parent.updateWorldMatrix(true,false);const pq=u.parent.getWorldQuaternion(new T.Quaternion());u.updateMatrix();u.matrixWorld.multiplyMatrices(u.parent.matrixWorld,u.matrix);
    const o=new T.Vector3().setFromMatrixPosition(u.matrixWorld),d=target.clone().sub(o);let L=d.length();const a=A.a*k,b=A.b*k;L=clamp(L,.08,(a+b)*.995);d.normalize();
    const rq=this.root.getWorldQuaternion(new T.Quaternion()),pole=new T.Vector3(S*poleOut,poleY,-poleBack).applyQuaternion(rq);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const c=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),s=Math.sqrt(1-c*c);const e=o.clone().addScaledVector(d,a*c).addScaledVector(pole,a*s);
    const ax=new T.Vector3(S,0,0);const uq=new T.Quaternion().setFromUnitVectors(ax.clone().applyQuaternion(pq),e.clone().sub(o).normalize()).multiply(pq);
    const ul=pq.clone().invert().multiply(uq);const t=o.clone().addScaledVector(d,L);
    const lq=new T.Quaternion().setFromUnitVectors(ax.clone().applyQuaternion(uq),t.sub(e).normalize()).multiply(uq);const ll=uq.clone().invert().multiply(lq);
    u.quaternion.slerp(ul,w);l.quaternion.slerp(ll,w);u.updateMatrixWorld(true)}
  loc(x,y,z){return new T.Vector3(x*this.h,y*this.h,z*this.h).applyMatrix4(this.root.matrixWorld)}
  add(b,x,y,z,w=1){const o=this.bn[b];if(o)o.quaternion.multiply(_q.setFromEuler(_e.set(x*w,y*w,z*w)))}
  fingers(side,c){const S=side==='left'?-1:1;for(const f of ['Index','Middle','Ring','Little'])for(const p of ['Proximal','Intermediate','Distal']){const b=this.bn[side+f+p];if(b)b.quaternion.setFromEuler(_e.set(0,0,S*c))}}
  overlay(n,w,t){const y=this.headY,R=(s,a,...r)=>this.reach(s,a,w,...r),s=Math.sin;
    switch(n){
      case'wave':R('right',this.loc(-.30+s(t*9)*.075,y+.13,.16),-.6,.8);this.add('rightHand',0,-1.2,.1,w);this.fingers('right',.08);this.add('head',0,0,-.07,w);break;
      case'think':R('right',this.loc(-.035,y-.03,.135),-1,.35,-.2);R('left',this.loc(-.06,y-.30,.17),-1,.5);this.fingers('right',1);this.add('head',.06,.12,.1,w);break;
      case'shy':R('right',this.loc(-.012,y-.33+s(t*3)*.006,.20),-1,.7);R('left',this.loc(.012,y-.33-s(t*3)*.006,.21),-1,.7);this.fingers('left',.7);this.fingers('right',.7);this.add('head',.16,-.12,.10,w);this.add('spine',.03,s(t*1.6)*.07,0,w);break;
      case'laugh':R('right',this.loc(-.05,y-.02,.14),-1,.5);this.fingers('right',.5);this.add('chest',.08+s(t*13)*.022,0,0,w);this.add('head',-.10+s(t*13)*.03,0,.06,w);break;
      case'heart':{const b=s(t*4)*.008;R('right',this.loc(-.075,y-.19,.23+b),-.8,1);R('left',this.loc(.075,y-.19,.23+b),-.8,1);this.add('rightHand',-.4,.5,-.7,w);this.add('leftHand',-.4,-.5,.7,w);this.fingers('left',.62);this.fingers('right',.62);this.add('head',0,0,.13,w);break}
      case'bow':{const k=s(Math.min(1,t/1.8)*Math.PI);this.add('spine',.35*k,0,0,w);this.add('chest',.22*k,0,0,w);this.add('head',.15*k,0,0,w);break}
      case'clap':{const k=Math.abs(s(t*9))*.075+.03;R('right',this.loc(-k,y-.22,.24),-1,.8);R('left',this.loc(k,y-.22,.24),-1,.8);this.add('rightHand',0,-.9,0,w);this.add('leftHand',0,.9,0,w);break}
      case'cheer':{const k=s(t*8)*.05;R('right',this.loc(-.20,y+.36+k,.05),0,1);R('left',this.loc(.20,y+.36+k,.05),0,1);this.fingers('left',.9);this.fingers('right',.9);this.add('head',-.12,0,0,w);break}
      case'gift':R('right',this.loc(-.06,y-.32,.36),-1,.7);R('left',this.loc(.06,y-.32,.36),-1,.7);this.add('spine',.06,0,0,w);break;
      case'selfie':R('right',this.loc(-.25,y+.12,.42),-1,.6);R('left',this.loc(.16,y-.02,.16),-1,.9);this.add('head',0,-.15,.12,w);break;
      case'nod':this.add('head',.14*Math.max(0,s(t*7)),0,0,w);break;
      case'no':this.add('head',.05,.22*s(t*6),0,w);break;
    }}
  update(dt,camPos){
    if(!this.mixer)return;const full=this.lod===0;this.frame++;
    if(!full&&(this.frame&1)&&this.lod>0){this.acc=(this.acc||0)+dt;return}dt+=this.acc||0;this.acc=0;
    // restore pre-overlay pose so untouched mixer tracks don't accumulate overlays
    if(this.saved)for(const [b,q] of this.saved)b.quaternion.copy(q);else this.saved=this.bones.filter(b=>clips.idle?.tracks.some(t=>t.name===b.name+'.quaternion')).filter(b=>!/Proximal|Intermediate|Distal/.test(b.name)).map(b=>[b,b.quaternion.clone()]);
    this.mixer.update(dt);for(const s of this.saved)s[1].copy(s[0].quaternion);
    const hp=this.bn.hips,d=this.drv.position;hp.position.set(this.lockHip?0:d.x*this.hip0,d.y*this.hip0+this.hipY,this.hipZ+(this.lockHip?0:d.z*this.hip0));
    const t=G.t;
    const c=this.cur;if(c==='idle'||c==='talk'){ // relaxed standing pose
      for(const n of ['leftUpperLeg','rightUpperLeg','leftLowerLeg','rightLowerLeg','leftFoot','rightFoot'])this.bn[n].quaternion.slerp(_q3.identity(),.72);
      this.bn.hips.quaternion.slerp(_q3.identity(),.6);this.bn.spine.quaternion.slerp(_q3.identity(),.5);this.bn.chest.quaternion.slerp(_q3.identity(),.5);hp.position.y=(d.y*.28+.72)*this.hip0+this.hipY;
      const sw=Math.sin(t*.7+this.hip0*30)*.02;this.add('hips',0,0,sw);this.add('spine',0,0,-sw*1.4);
      if(c==='idle'){for(const n of ['leftLowerArm','rightLowerArm'])this.bn[n].quaternion.slerp(_q3.identity(),.45);this.add('leftUpperArm',0,.10,-.06);this.add('rightUpperArm',0,-.10,.06)}}
    if(full&&c!=='swim'&&c!=='sprint'){this.fingers('left',.24);this.fingers('right',.24)}
    if(this.fem){ // softer, narrower carriage
      const mvg=this.cur==='walk'||this.cur==='jog'||this.cur==='idle'||this.cur==='talk';if(mvg){const a=this.cur==='idle'||this.cur==='talk'?.10:.07;this.add('leftUpperArm',0,0,-a);this.add('rightUpperArm',0,0,a);this.add('leftUpperLeg',0,0,-.045);this.add('rightUpperLeg',0,0,.045)}}
    this.add('upperChest',Math.sin(t*1.7+this.frame*0)*.012,0,0);
    if(this.lean)this.add('spine',this.lean*.5,0,0),this.add('chest',this.lean*.5,0,0);
    // overlay emotes
    if(this.ovName){this.ovT+=dt;const on=this.ovNext===this.ovName&&this.ovT<this.ovDur;this.ovW=clamp(this.ovW+(on?dt*4.5:-dt*4),0,1);if(!on&&this.ovW<=0)this.ovName=null}
    this.root.updateMatrixWorld(true);
    if(this.ovName&&full)this.overlay(this.ovName,this.ovW*this.ovW*(3-2*this.ovW),this.ovT);
    // head & eye tracking
    let yaw=0,pit=0;const lw=this.look?1:0;this.lookW+=(lw-this.lookW)*Math.min(1,dt*5);
    if(this.look&&full){const h=this.bw('head',_v2);_v3.copy(this.look).sub(h);_v3.applyQuaternion(this.root.getWorldQuaternion(_q3).invert());yaw=Math.atan2(_v3.x,_v3.z);pit=-Math.atan2(_v3.y-.07,Math.hypot(_v3.x,_v3.z));if(Math.abs(yaw)>1.9)yaw=0;yaw=clamp(yaw,-1.05,1.05);pit=clamp(pit,-.5,.5)}
    this.lx+=(yaw-this.lx)*Math.min(1,dt*6);this.ly+=(pit-this.ly)*Math.min(1,dt*6);
    if(full&&this.lookW>.01){this.add('neck',this.ly*.35,this.lx*.35,0,this.lookW);this.add('head',this.ly*.45,this.lx*.45,0,this.lookW)}
    if(full&&this.onPose)this.onPose(dt);
    if(full){const sx=(Math.sin(t*.9+this.frame*.0001)>.93?.05:0);for(const e of ['leftEye','rightEye'])if(this.bn[e]){this.bn[e].quaternion.setFromEuler(_e.set(clamp(this.ly*.12,-.08,.08),clamp(this.lx*.2+sx,-.14,.14),0))}}
    this.root.updateMatrixWorld(true);
    if(full){
      if(this.hairSp)this.hairSp.update(this.root,dt);if(this.bodySp&&G.q.id!=='low')this.bodySp.update(this.root,dt);
      this._face(dt)}
    this.own.uFade.value=this.fade;
  }
  _face(dt){
    if(this.exprT>0&&(this.exprT-=dt)<=0)this.expr=this.baseExpr||'neutral';
    const tgt=EXPR[this.expr]||{},w=this.weights,inf=this.face.morphTargetInfluences;if(!inf)return;
    this.talkT=Math.max(0,this.talkT-dt);
    for(const k in M){let v=tgt[k]||0;const i=M[k];
      if(this.talkT>0&&i<5){const p=G.t*11+i*1.9;v=Math.max(0,Math.sin(p)*Math.sin(G.t*4.3+i))*(i===0?.55:.35)}
      w[i]+=(v-w[i])*Math.min(1,dt*(i<5?18:9))}
    if((this.nextBlink-=dt)<0){this.nextBlink=1.6+Math.random()*3.6;this.blinkT=0}
    let bl=0;if(this.blinkT>=0){this.blinkT+=dt;bl=this.blinkT<.07?this.blinkT/.07:1-(this.blinkT-.07)/.11;if(bl<0){bl=0;this.blinkT=-1}}
    this.ec=(this.ec||0)+((this.eyesClosed?1:0)-(this.ec||0))*Math.min(1,dt*7);bl=Math.max(bl,this.ec);
    for(let i=0;i<13;i++)inf[i]=w[i];
    inf[M.blink]=clamp(Math.max(w[5],bl)*(1-w[M.joy])*(1-Math.max(w[6],w[7])),0,1);if(this.ec>.5)inf[M.fun]*=.35;
    this.blush+=(this.blushT-this.blush)*Math.min(1,dt*2.5);this.own.uBlush.value=this.blush+.16;
  }
  dispose(){this.root.removeFromParent()}
}
export async function makeChar(look){const c=new Character();await c.build(look);c.fem=!['ren','kai'].includes(look.body);return c}
