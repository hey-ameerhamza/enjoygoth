// World: terrain, water, town, nature, props, collision
import * as T from 'three';
import {G,scene,camera,renderer,SKYFN,sun,hemi} from './gfx.js';
export const W={cols:[],floors:[],spots:[],items:[],lamps:[],anim:[],poi:{}};
let seed=7;export const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const R=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)];
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};
export const riverX=z=>-62+9*Math.sin(z*.024);
export const SIZE=560,GN=256,CELL=SIZE/GN;
function H(x,z){
  let h=2.2;
  const shore=z+7*Math.sin(x*.021)+3*Math.sin(x*.06);
  h=mix(h,-1.4,ss(84,136,shore));h=mix(h,-9,ss(132,215,shore));
  const n=ss(-88,-210,z);h+=n*(15+16*vn(x*.018+5,z*.018))+n*6*vn(x*.05,z*.05);
  const e=ss(185,255,Math.abs(x))*(1-ss(40,110,z));h+=e*(13+14*vn(x*.02,z*.02+9));
  const d1=Math.hypot(x+150,(z+92));h=mix(h,13,ss(48,17,d1));
  const d2=Math.hypot((x-168)*.9,z-112);h=mix(h,10.5,ss(52,20,d2));
  const town=ss(118,92,Math.hypot((x-15)*.8,z-2));
  h+=(1-town)*(vn(x*.045,z*.045)-.5)*1.7*(1-ss(80,100,shore));
  const rd=Math.abs(x-riverX(z))+1.2*(vn(z*.1,3)-.5);if(z>-165){const k=ss(12.5,5,rd)*ss(-165,-140,z);h=mix(h,Math.min(h,-1.7),k)}
  const pd=Math.hypot((x+122)*.85,z-14)+2.5*(vn(x*.12,z*.12)-.5);h=mix(h,-1.6,ss(23,14,pd));
  return h}
const hs=new Float32Array((GN+1)*(GN+1));
for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)hs[j*(GN+1)+i]=H(-SIZE/2+i*CELL,-SIZE/2+j*CELL);
export function terrainY(x,z){const u=Math.min(GN-.001,Math.max(0,(x+SIZE/2)/CELL)),v=Math.min(GN-.001,Math.max(0,(z+SIZE/2)/CELL)),i=u|0,j=v|0,a=u-i,b=v-j,g=GN+1;return mix(mix(hs[j*g+i],hs[j*g+i+1],a),mix(hs[(j+1)*g+i],hs[(j+1)*g+i+1],a),b)}
export function groundY(x,z,y=1e3){let g=terrainY(x,z);for(const f of W.floors){const dx=x-f.x,dz=z-f.z,c=f.c,s=f.s,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<f.w&&Math.abs(lz)<f.d){const h=f.fn?f.fn(lx,lz):f.y;if(h>g&&h<=y+.65)g=h}}return g}
export const addFloor=(x,z,w,d,y,rot=0,fn)=>W.floors.push({x,z,w:w/2,d:d/2,y,c:Math.cos(rot),s:Math.sin(rot),fn});
export const addBox=(x,z,w,d,rot=0,h=6,y0=-5)=>W.cols.push({x,z,w:w/2,d:d/2,c:Math.cos(rot),s:Math.sin(rot),h,y0,r:Math.hypot(w,d)/2});
export const addCyl=(x,z,r,h=3)=>W.cols.push({x,z,cr:r,h,y0:-5,r});
let grid;function buildGrid(){grid=new Map();for(const c of W.cols){for(let i=Math.floor((c.x-c.r-1)/12);i<=Math.floor((c.x+c.r+1)/12);i++)for(let j=Math.floor((c.z-c.r-1)/12);j<=Math.floor((c.z+c.r+1)/12);j++){const k=i+','+j;(grid.get(k)||grid.set(k,[]).get(k)).push(c)}}}
export function collide(p,rad,y){for(let it=0;it<2;it++){const l=grid.get(Math.floor(p.x/12)+','+Math.floor(p.z/12));if(!l)return;for(const c of l){if(y>c.h||y+1.4<c.y0)continue;const dx=p.x-c.x,dz=p.z-c.z;
  if(c.cr){const d=Math.hypot(dx,dz),m=c.cr+rad;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}
  else{const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;const ax=c.w+rad-Math.abs(lx),az=c.d+rad-Math.abs(lz);if(ax>0&&az>0){let nx=lx,nz=lz;if(ax<az)nx=Math.sign(lx)*(c.w+rad);else nz=Math.sign(lz)*(c.d+rad);p.x=c.x+nx*c.c+nz*c.s;p.z=c.z-nx*c.s+nz*c.c}}}}}
export function rayBlocked(a,b){ // returns fraction 0..1 to first obstacle between points
  const n=14;for(let i=2;i<=n;i++){const t=i/n,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t);if(y<terrainY(x,z)+.18)return (i-1)/n;const l=grid.get(Math.floor(x/12)+','+Math.floor(z/12));if(l)for(const c of l){if(c.cr||y>c.h||y<c.y0)continue;const dx=x-c.x,dz=z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;if(Math.abs(lx)<c.w+.2&&Math.abs(lz)<c.d+.2)return (i-1)/n}}return 1}

// ---------- canvas textures ----------
const cv=(w,h,f,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new T.CanvasTexture(c);if(!o.data)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=o.clamp?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=Math.max(2,G.q.aniso);return t};
const speck=(x,w,h,n,cols,s0,s1,a=.25)=>{for(let i=0;i<n;i++){x.globalAlpha=a*rnd();x.fillStyle=pick(cols);const s=R(s0,s1);const px=rnd()*w,py=rnd()*h;for(const ox of [0,-w,w])for(const oy of [0,-h,h]){if(px+ox<-s||px+ox>w+s||py+oy<-s||py+oy>h+s)continue;x.beginPath();x.ellipse(px+ox,py+oy,s,s*R(.4,1),R(0,3),0,7);x.fill()}}x.globalAlpha=1};
// path mask painted from the layout: R stone, G dirt
const MS=1024,toM=v=>(v+SIZE/2)/SIZE*MS;let maskT,maskData;
const paths=[];export const nodes=[],edges=[];
function paintMask(){maskT=cv(MS,MS,(x)=>{x.fillStyle='#000';x.fillRect(0,0,MS,MS);x.lineCap=x.lineJoin='round';x.globalCompositeOperation='lighter';
  for(const p of paths){x.strokeStyle=x.fillStyle=p.k==='s'?'#f00':'#0f0';x.lineWidth=p.w/SIZE*MS;x.beginPath();if(p.r){x.arc(toM(p.x),toM(p.z),p.r/SIZE*MS,0,7);x.fill()}else{p.p.forEach((q,i)=>i?x.lineTo(toM(q[0]),toM(q[1])):x.moveTo(toM(q[0]),toM(q[1])));x.stroke()}}
  maskData=x.getImageData(0,0,MS,MS).data},{data:true,clamp:true});maskT.flipY=false;maskT.needsUpdate=true}
export const maskAt=(x,z)=>{const i=(Math.min(MS-1,Math.max(0,toM(z)|0))*MS+Math.min(MS-1,Math.max(0,toM(x)|0)))*4;return Math.max(maskData[i],maskData[i+1])/255};

// ---------- batching ----------
class Batch{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.m=new T.Matrix4();this.nm=new T.Matrix3();this.col=[1,1,1]}
  set(x,y,z,ry=0,s=1){this.m.makeRotationY(ry).scale(new T.Vector3(s,s,s)).setPosition(x,y,z);this.nm.setFromMatrix4(this.m);return this}
  tint(c){const k=new T.Color(c);this.col=[k.r,k.g,k.b];return this}
  v(x,y,z,nx,ny,nz,u,v){const a=new T.Vector3(x,y,z).applyMatrix4(this.m),b=new T.Vector3(nx,ny,nz).applyMatrix3(this.nm).normalize();this.p.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.u.push(u,v);this.c.push(...this.col);return this.p.length/3-1}
  quad(a,b,c,d,uv=[0,0,1,1]){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
    const i=this.v(...a,...n,uv[0],uv[1]);this.v(...b,...n,uv[2],uv[1]);this.v(...c,...n,uv[2],uv[3]);this.v(...d,...n,uv[0],uv[3]);this.i.push(i,i+1,i+2,i,i+2,i+3)}
  box(x,y,z,w,h,d,k=.4,skip=''){const X=w/2,Z=d/2,a=x-X,b=x+X,c=y,e=y+h,f=z-Z,g=z+Z;
    if(!skip.includes('f'))this.quad([a,c,g],[b,c,g],[b,e,g],[a,e,g],[0,0,w*k,h*k]);if(!skip.includes('b'))this.quad([b,c,f],[a,c,f],[a,e,f],[b,e,f],[0,0,w*k,h*k]);
    if(!skip.includes('r'))this.quad([b,c,g],[b,c,f],[b,e,f],[b,e,g],[0,0,d*k,h*k]);if(!skip.includes('l'))this.quad([a,c,f],[a,c,g],[a,e,g],[a,e,f],[0,0,d*k,h*k]);
    if(!skip.includes('t'))this.quad([a,e,g],[b,e,g],[b,e,f],[a,e,f],[0,0,w*k,d*k]);if(!skip.includes('u'))this.quad([a,c,f],[b,c,f],[b,c,g],[a,c,g],[0,0,w*k,d*k])}
  geo(g,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)),nm=new T.Matrix3().getNormalMatrix(m);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,o=this.p.length/3,a=new T.Vector3(),b=new T.Vector3();
    for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i).applyMatrix4(m);b.fromBufferAttribute(N,i).applyMatrix3(nm);this.v(a.x,a.y,a.z,b.x,b.y,b.z,U?U.getX(i):0,U?U.getY(i):0)}
    if(g.index)for(let i=0;i<g.index.count;i++)this.i.push(o+g.index.getX(i));else for(let i=0;i<P.count;i++)this.i.push(o+i)}
  build(mat,shadow=true,recv=true){if(!this.i.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=recv;m.matrixAutoUpdate=false;scene.add(m);return m}}
const zones={};const zone=(name,x,z)=>{const k=name+'|'+Math.floor((x+280)/95)+'|'+Math.floor((z+280)/95);return zones[k]||(zones[k]=Object.assign(new Batch(),{mat:name}))};
const mats={};const lam=(o)=>new T.MeshLambertMaterial({vertexColors:true,...o});
const cyl=new T.CylinderGeometry(1,1,1,10).translate(0,.5,0),cyl6=new T.CylinderGeometry(1,1,1,6).translate(0,.5,0),cone=new T.ConeGeometry(1,1,12).translate(0,.5,0),sph=new T.SphereGeometry(1,12,9),tor=new T.TorusGeometry(1,.06,5,20),sphL=new T.SphereGeometry(1,6,4);

function materials(){
  mats.wall=lam({map:cv(256,256,(x,w,h)=>{x.fillStyle='#f4f0ea';x.fillRect(0,0,w,h);speck(x,w,h,260,['#d8d0c4','#ffffff','#c9bfb2'],4,26,.16)})});
  mats.brick=lam({map:cv(256,256,(x,w,h)=>{x.fillStyle='#d9cfc4';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const o=j%2*32;const l=R(150,205);x.fillStyle=`rgb(${l+40},${l+18},${l})`;x.beginPath();x.roundRect(i*64+o+3,j*32+3,58,26,4);x.fill()}speck(x,w,h,160,['#8a7a6a','#fff'],2,14,.12)})});
  mats.roof=lam({map:cv(256,256,(x,w,h)=>{x.fillStyle='#8d8d95';x.fillRect(0,0,w,h);for(let j=8;j>=0;j--)for(let i=-1;i<9;i++){const o=j%2*16,l=R(190,250);const g=x.createLinearGradient(0,j*32-10,0,j*32+34);g.addColorStop(0,`rgb(${l},${l},${l})`);g.addColorStop(1,`rgb(${l-70},${l-70},${l-62})`);x.fillStyle=g;x.beginPath();x.roundRect(i*32+o+1,j*32-12,30,46,[0,0,15,15]);x.fill()}})});
  mats.wood=lam({map:cv(256,256,(x,w,h)=>{x.fillStyle='#e4d2bb';x.fillRect(0,0,w,h);for(let j=0;j<4;j++){const l=R(205,240);x.fillStyle=`rgb(${l},${l*.9},${l*.78})`;x.fillRect(0,j*64+2,w,60);x.strokeStyle='rgba(110,80,50,.28)';for(let k=0;k<7;k++){x.beginPath();const y=j*64+R(4,60);x.moveTo(0,y);x.bezierCurveTo(80,y+R(-5,5),170,y+R(-5,5),256,y);x.stroke()}}x.fillStyle='rgba(60,40,30,.55)';for(let j=0;j<4;j++)x.fillRect(0,j*64,w,2.5)})});
  mats.flat=lam({});mats.stone=lam({map:cobble()});
  const D=deco();mats.deco=lam({map:D[0],emissiveMap:D[1],emissive:0xffffff,emissiveIntensity:0});mats.glow=new T.MeshBasicMaterial({vertexColors:true});
}
let cobT;function cobble(){return cobT||(cobT=cv(512,512,(x,w,h)=>{x.fillStyle='#a89a8c';x.fillRect(0,0,w,h);const N=9,s=w/N;for(let j=-1;j<=N;j++)for(let i=-1;i<=N;i++){const a=(i+N)%N,b=(j+N)%N,r=(k)=>hash(a*3.1+k,b*7.7+k);const l=188+r(1)*50;const o=(b%2)*s*.5;const px=i*s+o+3+r(2)*3,py=j*s+3+r(3)*3,pw=s-7-r(4)*4,ph=s-7-r(5)*4;const g=x.createLinearGradient(px,py,px+pw,py+ph);g.addColorStop(0,`rgb(${l+18},${l+10},${l-2})`);g.addColorStop(1,`rgb(${l-14},${l-20},${l-26})`);x.fillStyle=g;x.beginPath();x.roundRect(px,py,pw,ph,12);x.fill();x.strokeStyle='rgba(255,250,240,.35)';x.lineWidth=2;x.stroke()}speck(x,w,h,300,['#7a6c60','#fff','#9aa06a'],2,9,.16)}))}
// window / sign atlas (4x4 cells of 256) with a matching night-light map
const SIGNS=['Café Lune','Rin’s Flowers','Komorebi Bakery','Neon Records','Starlight Books','Ramen Hoshi','Arcade 88','Gallery Umi'];
const SC=['#3c5a50','#c4587a','#c98338','#2d3c66','#6a4a34','#b03a30','#28707c','#e6ddcc'];
function deco(){const S=1024,E=document.createElement('canvas');E.width=E.height=S;const e=E.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,S,S);
  const t=cv(S,S,x=>{x.fillStyle='#fff';x.fillRect(0,0,S,S);const cell=(i,f)=>{x.save();x.translate(i%4*256,(i>>2)*256);e.save();e.translate(i%4*256,(i>>2)*256);x.beginPath();x.rect(0,0,256,256);x.clip();e.beginPath();e.rect(0,0,256,256);e.clip();f();x.restore();e.restore()};
   const glass=(a,b,w,h,warm)=>{const g=x.createLinearGradient(a,b,a+w*.4,b+h);g.addColorStop(0,'#cfeaf6');g.addColorStop(.5,'#7fb0cc');g.addColorStop(1,'#4c7894');x.fillStyle=g;x.fillRect(a,b,w,h);x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(a+w*.1,b+h);x.lineTo(a+w*.45,b);x.lineTo(a+w*.62,b);x.lineTo(a+w*.27,b+h);x.fill();if(warm){const k=e.createRadialGradient(a+w/2,b+h*.4,4,a+w/2,b+h/2,h*.8);k.addColorStop(0,'#ffe2a0');k.addColorStop(1,'#c47a30');e.fillStyle=k;e.fillRect(a,b,w,h)}};
   const win=(warm)=>{x.fillStyle='#fbf6ee';x.fillRect(0,0,256,256);glass(20,20,216,216,warm);x.fillStyle='rgba(255,250,240,.85)';for(const s of [20,186]){x.beginPath();x.moveTo(s,20);x.lineTo(s+50,20);x.quadraticCurveTo(s+(s<99?14:36),130,s+(s<99?16:34),236);x.lineTo(s+(s<99?0:50),236);x.lineTo(s+(s<99?0:50),20);x.fill()}
     x.fillStyle=e.fillStyle='#fbf6ee';x.fillRect(121,14,14,228);x.fillRect(14,96,228,12);e.fillStyle='#000';e.fillRect(121,14,14,228);e.fillRect(14,96,228,12)};
   cell(0,()=>win(true));cell(1,()=>win(false));
   cell(2,()=>{x.fillStyle='#8a5a3a';x.fillRect(0,0,256,256);x.fillStyle='#a06c46';x.fillRect(24,18,208,238);x.fillStyle='#7a4c30';for(const y of [150]){x.fillRect(44,y,76,86);x.fillRect(136,y,76,86)}glass(44,38,168,92,true);x.fillStyle='#a06c46';x.fillRect(124,38,8,92);x.fillStyle='#ffd970';x.beginPath();x.arc(212,150,9,0,7);x.fill()});
   cell(3,()=>{x.fillStyle='#f7f1e6';x.fillRect(0,0,256,256);glass(26,20,204,220,true);x.fillStyle='#f7f1e6';x.fillRect(122,20,12,220);x.fillStyle='#c89a4a';x.fillRect(104,120,10,50);x.fillRect(142,120,10,50)});
   const shop=(i,f)=>cell(i,()=>{x.fillStyle='#5a4030';x.fillRect(0,0,256,256);glass(10,12,236,232,true);f();for(const v of [86,166]){x.fillStyle='#5a4030';x.fillRect(v,8,6,240);e.fillStyle='#000';e.fillRect(v,8,6,240)}});
   shop(4,()=>{x.fillStyle='#6b4a34';x.fillRect(10,170,236,74);for(let i=0;i<5;i++){x.fillStyle='#fff';x.beginPath();x.roundRect(24+i*46,146,26,24,4);x.fill();x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(52+i*46,157,7,-1.5,1.5);x.stroke()}x.fillStyle='#ffe6a8';for(let i=0;i<4;i++){x.beginPath();x.arc(36+i*62,48,13,0,7);x.fill()}});
   shop(5,()=>{for(let i=0;i<90;i++){x.fillStyle=pick(['#ff7a9c','#ffd050','#fff','#ff9a5a','#c88af0','#ff5a6a']);x.beginPath();x.arc(R(16,240),R(120,236),R(6,13),0,7);x.fill();if(i%2){x.fillStyle='#4a8a4a';x.beginPath();x.arc(R(16,240),R(130,240),R(5,9),0,7);x.fill()}}});
   shop(6,()=>{x.fillStyle='#8a5a34';for(const y of [130,190])x.fillRect(10,y,236,8);for(let i=0;i<14;i++){x.fillStyle=pick(['#d8924a','#e8b060','#c47a38']);x.beginPath();x.ellipse(26+i%7*34,i<7?118:178,15,11,0,0,7);x.fill();x.strokeStyle='#f6d8a0';x.lineWidth=2;x.stroke()}});
   shop(7,()=>{for(let i=0;i<8;i++){const a=34+i%4*62,b=i<4?80:180;x.fillStyle=pick(['#e8485a','#38b0c0','#ffc83c','#8a62d8']);x.fillRect(a-24,b-28,50,54);x.fillStyle='#1c1c26';x.beginPath();x.arc(a,b,20,0,7);x.fill();x.fillStyle='#ffd050';x.beginPath();x.arc(a,b,6,0,7);x.fill()}});
   SIGNS.forEach((s,i)=>{const X=i%2*512,Y=512+(i>>1)*128;x.fillStyle=SC[i];x.fillRect(X,Y,512,128);x.strokeStyle=i===7?'#5a6a80':'#ffe9c0';x.lineWidth=5;x.strokeRect(X+10,Y+10,492,108);x.fillStyle=i===7?'#34465e':'#fff6e0';x.font='700 58px "Zen Maru Gothic","M PLUS Rounded 1c",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,X+256,Y+67,450);e.fillStyle='#6a5230';e.fillRect(X,Y,512,128);e.fillStyle='#ffe2a8';e.font=x.font;e.textAlign='center';e.textBaseline='middle';e.fillText(s,X+256,Y+67,450)})},{clamp:true});
  const et=new T.CanvasTexture(E);et.colorSpace=T.SRGBColorSpace;return[t,et]}
const cellUV=i=>[(i%4)/4+.003,1-((i>>2)+1)/4+.003,(i%4+1)/4-.003,1-(i>>2)/4-.003],signUV=i=>[(i%2)/2+.002,.5-((i>>1)+1)/8+.002,(i%2+1)/2-.002,.5-(i>>1)/8-.002];

// ---------- terrain ----------
function terrain(){
  const g=GN+1,C=32,det=cv(512,512,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);speck(x,w,h,900,['#a8a8a8','#5c5c5c','#949494'],3,22,.30);x.lineWidth=1.6;for(let i=0;i<2600;i++){const l=rnd()<.5;x.strokeStyle=l?'rgba(205,205,205,.30)':'rgba(60,60,60,.26)';const a=rnd()*w,b=rnd()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+R(-5,5),b-R(6,15));x.stroke()}},{data:true});
  const m=new T.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tCob:{value:cobble()},tDet:{value:det},tMask:{value:maskT},uTime:G.u.uTime});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vNw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;vNw=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vWp;varying vec3 vNw;uniform sampler2D tCob,tDet,tMask;uniform float uTime;
    float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float vnn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
    vec3 grassC(vec2 p){float a=vnn(p*.045),b=vnn(p*.17+9.);return mix(mix(vec3(.17,.36,.075),vec3(.30,.47,.10),a),vec3(.40,.52,.14),b*b*.75);}`)
    .replace('#include <map_fragment>',`
    vec2 p=vWp.xz;float d1=texture2D(tDet,p*.23).r,d2=texture2D(tDet,p*.041+.3).r;float dd=(d1-.5)*1.3+(d2-.5)*.9;
    vec3 gr=grassC(p)*(1.+dd*.85);
    vec4 mk=texture2D(tMask,(p+${(SIZE/2).toFixed(1)})/${SIZE.toFixed(1)});float edge=(d1-.5)*.7+(vnn(p*.9)-.5)*.35;
    vec3 sand=vec3(.86,.72,.49)*(1.+dd*.28);float wet=smoothstep(.75,.05,vWp.y+(vnn(p*.3)-.5)*.3);sand=mix(sand,vec3(.52,.42,.29),wet*.75);
    float sd=smoothstep(1.75,1.35,vWp.y+(vnn(p*.22)-.5)*.7+edge*.4);
    vec3 dirt=vec3(.55,.40,.25)*(1.+dd*.6);vec3 cob=texture2D(tCob,p*.21).rgb*mix(vec3(1.0,.94,.87),vec3(1.12,1.06,.98),vnn(p*.13));
    vec3 rock=vec3(.44,.42,.42)*(1.+dd*.9)*(.75+.5*vnn(vec2(p.x+p.y,vWp.y*2.4)));
    vec3 c=gr;c=mix(c,sand,sd);c=mix(c,rock,smoothstep(.80,.68,vNw.y+edge*.12));
    c=mix(c,dirt,smoothstep(.35,.62,mk.g+edge*.6));c=mix(c,cob,smoothstep(.40,.56,mk.r+edge*.28));
    diffuseColor.rgb=c;`)};
  const group=new T.Group();for(let cj=0;cj<GN/C;cj++)for(let ci=0;ci<GN/C;ci++){const P=[],N=[],I=[];for(let j=0;j<=C;j++)for(let i=0;i<=C;i++){const a=ci*C+i,b=cj*C+j,h=(x,y)=>hs[Math.min(GN,Math.max(0,y))*g+Math.min(GN,Math.max(0,x))];P.push(-SIZE/2+a*CELL,h(a,b),-SIZE/2+b*CELL);const n=new T.Vector3(h(a-1,b)-h(a+1,b),2*CELL,h(a,b-1)-h(a,b+1)).normalize();N.push(n.x,n.y,n.z)}
    for(let j=0;j<C;j++)for(let i=0;i<C;i++){const a=j*(C+1)+i;I.push(a,a+C+1,a+1,a+1,a+C+1,a+C+2)}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N,3));b.setIndex(I);const me=new T.Mesh(b,m);me.receiveShadow=true;me.matrixAutoUpdate=false;group.add(me)}
  scene.add(group);W.terrain=group;
  // distant mountains
  const b=new Batch();for(let r=0;r<3;r++)for(let i=0;i<70;i++){const a=Math.PI*(.98+i/70*1.04)+R(-.03,.03);const d=430+r*110,x=Math.cos(a)*d,z=Math.sin(a)*d+60,h=R(35,70)+r*34;b.tint(['#5f8f86','#6d93ab','#8aa3c4'][r]);b.geo(cone,x,-12,z,R(50,85),h,R(50,85),0,R(0,6))}
  for(let i=0;i<7;i++){b.tint('#5f907c');b.geo(sph,R(-420,420),-6,R(430,560),R(24,60),R(14,30),R(20,40))}
  const mm=b.build(new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),false,false);mm.frustumCulled=false;
}
// ---------- water ----------
let water,refRT,vcam,refM=new T.Matrix4(),heightT;
function waterInit(){
  const f=new Uint16Array(GN*GN);for(let j=0;j<GN;j++)for(let i=0;i<GN;i++)f[j*GN+i]=T.DataUtils.toHalfFloat(terrainY(-SIZE/2+(i+.5)*CELL,-SIZE/2+(j+.5)*CELL));
  heightT=new T.DataTexture(f,GN,GN,T.RedFormat,T.HalfFloatType);heightT.magFilter=heightT.minFilter=T.LinearFilter;heightT.needsUpdate=true;
  const U=G.u;const m=new T.ShaderMaterial({transparent:true,depthWrite:false,defines:{OCT:2},uniforms:{uZen:U.uZen,uHor:U.uHor,uSunC:U.uSunC,uSun:U.uSun,uMoon:U.uMoon,uNight:U.uNight,uTime:U.uTime,uLit:U.uLit,uFogC:U.uFogC,uFogD:U.uFogD,tH:{value:heightT},tR:{value:null},uRm:{value:refM}},
   vertexShader:`varying vec3 vW;varying vec4 vR;uniform mat4 uRm;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uRm*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:SKYFN+`varying vec3 vW;varying vec4 vR;uniform sampler2D tH,tR;uniform vec3 uLit,uFogC;uniform float uFogD;
   void main(){vec2 p=vW.xz;vec2 uv=(p+${(SIZE/2).toFixed(1)})/${SIZE.toFixed(1)};float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
    float h=mix(-9.,texture2D(tH,uv).r,inb);float dep=-h;if(dep<-.25)discard;
    float sea=smoothstep(70.,130.,p.y);float amp=mix(.35,1.,sea);float dist=length(vW-cameraPosition);
    vec2 q=p*.55+vec2(uTime*.35,uTime*.22);float e=.18;
    #define WV(o) (vn((q+o)*.9)+.6*vn((q+o)*2.1-uTime*.5)+.9*vn(p*.13+o*.13+vec2(-uTime*.12,uTime*.2)))
    float a=WV(vec2(0.)),b=WV(vec2(e,0.)),c=WV(vec2(0.,e));float fl=1./(1.+dist*.012);
    vec3 N=normalize(vec3(-(b-a)*amp*.62*fl,1.,-(c-a)*amp*.62*fl));N=normalize(N);
    vec3 V=normalize(cameraPosition-vW);float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.2);fr=min(fr,.9);
    vec3 Rr=reflect(-V,N);Rr.y=abs(Rr.y);vec3 rc=skyBase(normalize(Rr));
    #ifdef REFL
    vec2 ru=vR.xy/vR.w+N.xz*vec2(.055,.10);vec4 rt=texture2D(tR,clamp(ru,.002,.998));rc=mix(rc,rt.rgb,.92);
    #endif
    float k=1.-exp(-max(dep,0.)*.62);vec3 sh=vec3(.16,.62,.60),de=vec3(.015,.17,.33);
    vec3 wc=mix(sh,de,smoothstep(0.,1.,k*1.02))*(uLit*.85+.05)*mix(1.,.45,uNight);
    vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.),380.)*6.+pow(max(dot(N,H),0.),60.)*.22;
    vec3 col=mix(wc,rc,fr)+uSunC*sp;
    // toon caustic sparkle and shoreline foam
    float fo=vn(p*1.5+vec2(uTime*.3,0.))*.6+vn(p*3.7-uTime*.4)*.4;
    float wash=.5+.5*sin(uTime*.75+vn(p*.05)*6.);float line=smoothstep(.34,.0,abs(dep-(.10+wash*.38*sea))-.05*fo)*step(.42,fo+.28*wash);
    float edge=smoothstep(.20+.10*fo,.04,dep);float wv=sea*smoothstep(.62,.72,sin(dep*2.6-uTime*.8+vn(p*.07)*5.)*.5+.5)*smoothstep(3.2,.5,dep)*step(.55,fo);
    float foam=clamp(line+edge+wv*.7,0.,1.);col=mix(col,uLit*.96,foam*.85);
    float al=clamp(max(smoothstep(-.12,.10,dep)*mix(.50,.97,k)+fr*.4,foam)*smoothstep(-.2,-.02,dep),0.,1.);
    float f=1.-exp(-pow(uFogD*dist*.8,2.));col=mix(col,uFogC,f);
    gl_FragColor=vec4(col,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  water=new T.Mesh(new T.PlaneGeometry(1700,1700,1,1).rotateX(-Math.PI/2),m);water.position.set(0,0,200);water.renderOrder=3;scene.add(water);W.water=water;setRefl()}
export function setRefl(){if(!water)return;refRT?.dispose();refRT=null;const r=G.q.refl;if(r){refRT=new T.WebGLRenderTarget(r,r>>1,{type:T.HalfFloatType,samples:0});vcam=new T.PerspectiveCamera();water.material.defines.REFL='';water.material.uniforms.tR.value=refRT.texture}else delete water.material.defines.REFL;water.material.needsUpdate=true}
const cl=new T.Plane(),cv4=new T.Vector4(),qv=new T.Vector4();let rf=0;
export function reflect(){
  if(!refRT||(rf++&1&&G.q.id!=='ultra'))return;const cp=camera.position;if(terrainY(cp.x,cp.z)>7)return;
  vcam.copy(camera,false);vcam.position.set(cp.x,-cp.y,cp.z);const d=new T.Vector3();camera.getWorldDirection(d);vcam.up.set(0,1,0);vcam.lookAt(cp.x+d.x,-cp.y-d.y,cp.z+d.z);vcam.updateMatrixWorld();vcam.projectionMatrix.copy(camera.projectionMatrix);
  refM.set(.5,0,0,.5,0,-.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  // the virtual camera sees the scene flipped; sample with inverted v
  refM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);refM.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  // oblique near plane at the water surface
  cl.set(new T.Vector3(0,1,0),.05).applyMatrix4(vcam.matrixWorldInverse);cv4.set(cl.normal.x,cl.normal.y,cl.normal.z,cl.constant);const P=vcam.projectionMatrix,e=P.elements;qv.set((Math.sign(cv4.x)+e[8])/e[0],(Math.sign(cv4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cv4.multiplyScalar(2/cv4.dot(qv));e[2]=cv4.x;e[6]=cv4.y;e[10]=cv4.z+1;e[14]=cv4.w;
  const hid=[water,W.grass,W.petals,W.fx].filter(o=>o&&o.visible);hid.forEach(o=>o.visible=false);W.onReflect?.(true);
  const f=scene.fog.density;renderer.setRenderTarget(refRT);renderer.clear();renderer.render(scene,vcam);renderer.setRenderTarget(null);scene.fog.density=f;hid.forEach(o=>o.visible=true);W.onReflect?.(false)}

// ---------- foliage ----------
function leafTex(kind){return cv(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<(kind==='sak'?120:95);i++){const a=rnd()*7,r=Math.sqrt(rnd())*w*.40,px=w/2+Math.cos(a)*r,py=h/2+Math.sin(a)*r,l=R(.62,1);const s=kind==='sak'?R(12,19):R(15,25);x.save();x.translate(px,py);x.rotate(rnd()*7);const c=Math.round(255*l);x.fillStyle=`rgb(${c},${c},${c})`;
   if(kind==='sak')for(let p=0;p<5;p++){x.rotate(Math.PI*2/5);x.beginPath();x.ellipse(0,-s*.52,s*.33,s*.52,0,0,7);x.fill()}else{x.beginPath();x.moveTo(0,-s);x.quadraticCurveTo(s*.75,-s*.1,0,s);x.quadraticCurveTo(-s*.75,-s*.1,0,-s);x.fill()}x.restore()}})}
const wind=`float ph=dot(vec2(instanceMatrix[3].x,instanceMatrix[3].z),vec2(.13,.17));`;
function leafMat(map,cols,em=.12){const m=new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide,vertexColors:false});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:G.u.uTime,uSunD:G.u.uSun,uSC:G.u.uSunC,cA:{value:new T.Color(cols[0])},cB:{value:new T.Color(cols[1])},uNight:G.u.uNight});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;attribute float ao;varying float vAo;varying vec3 vWp;').replace('#include <begin_vertex>',`#include <begin_vertex>
    vAo=ao;${wind}transformed.x+=sin(uTime*1.3+ph+position.y*.7)*.045*position.y*.35;transformed.z+=cos(uTime*1.1+ph*1.3+position.x)*.03*position.y*.3;transformed+=normal*sin(uTime*3.1+position.x*4.+position.z*3.+ph)*.025;vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAo;varying vec3 vWp;uniform vec3 cA,cB,uSunD,uSC;uniform float uNight;').replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);diffuseColor.a=tx.a;diffuseColor.rgb*=mix(cA,cB,vAo)*(.62+.5*tx.r);`)
    .replace('#include <opaque_fragment>',`float bk=pow(max(dot(normalize(vWp-cameraPosition),uSunD),0.),3.);outgoingLight+=diffuseColor.rgb*(uSC*bk*.65*vAo+${em.toFixed(2)})*(1.-uNight*.8);\n#include <opaque_fragment>`)
    .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection=1.;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
   return m}
function crownGeo(blobs,per,sz){const P=[],N=[],U=[],I=[],A=[];const n=Math.round(per*G.q.leaf),k=sz/Math.sqrt(G.q.leaf);let mn=1e9,mx=-1e9;for(const b of blobs){mn=Math.min(mn,b[1]-b[3]);mx=Math.max(mx,b[1]+b[3])}
  for(const [bx,by,bz,r] of blobs)for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996+bx*3,q=Math.sqrt(1-y*y),d=new T.Vector3(q*Math.cos(a),y*.86,q*Math.sin(a)),rr=r*R(.72,1);const c=new T.Vector3(bx,by,bz).addScaledVector(d,rr);
    const t=new T.Vector3(R(-1,1),R(-1,1),R(-1,1)).cross(d).normalize(),u=t.clone().cross(d).normalize().addScaledVector(d,R(-.35,.35));const s=k*R(.8,1.25)*r*.62;const o=P.length/3;
    for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=c.clone().addScaledVector(t,e*s).addScaledVector(u,f*s);P.push(p.x,p.y,p.z);const nn=d.clone().multiplyScalar(.75).add(p.clone().sub(new T.Vector3(0,(mn+mx)/2,0)).normalize().multiplyScalar(.5)).normalize();N.push(nn.x,nn.y,nn.z);U.push(e*.5+.5,f*.5+.5);A.push(ss(mn,mx,p.y)*.75+.25*Math.max(0,d.y))}I.push(o,o+1,o+2,o,o+2,o+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('ao',new T.Float32BufferAttribute(A,1));g.setIndex(I);return g}
function trunkGeo(h,r,branches){const b=new Batch();b.tint('#ffffff');const seg=(a,c,r0,r1)=>{const d=new T.Vector3().subVectors(c,a),L=d.length();const g=new T.CylinderGeometry(r1,r0,L,7,2).translate(0,L/2,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.applyQuaternion(q);b.geo(g,a.x,a.y,a.z)};
  const top=new T.Vector3(R(-.2,.2),h,R(-.2,.2));seg(new T.Vector3(0,-.4,0),new T.Vector3(.05,h*.5,.03),r*1.35,r*.85);seg(new T.Vector3(.05,h*.5,.03),top,r*.85,r*.55);for(const q of branches)seg(new T.Vector3(.05,h*.62,0),new T.Vector3(...q),r*.55,r*.18);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);return g}
const inst=(g,m,list,shadow=true,dm)=>{ // split into spatial cells for culling
  const cells={};for(const l of list){const k=Math.floor((l[0]+280)/80)+'_'+Math.floor((l[2]+280)/80);(cells[k]=cells[k]||[]).push(l)}const o=new T.Object3D(),c=new T.Color(),out=[];
  for(const k in cells){const L=cells[k],me=new T.InstancedMesh(g,m,L.length);L.forEach((l,i)=>{o.position.set(l[0],l[1],l[2]);o.rotation.set(l[6]||0,l[4]||0,0);o.scale.setScalar(l[3]);o.updateMatrix();me.setMatrixAt(i,o.matrix);if(l[5])me.setColorAt(i,c.set(l[5]))});me.castShadow=shadow;me.receiveShadow=!dm||G.q.id!=='low';if(dm)me.customDepthMaterial=dm;me.computeBoundingSphere();me.frustumCulled=true;scene.add(me);out.push(me)}return out};
export const trees=[];
function nature(){
  const okSpot=(x,z,r)=>maskAt(x,z)<.1&&maskAt(x+r,z)<.2&&maskAt(x-r,z)<.2&&maskAt(x,z+r)<.2&&maskAt(x,z-r)<.2&&terrainY(x,z)>1.7&&!W.cols.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+r+.8);
  const sak=[],leaf=[],pine=[],bush=[],col=['#ffffff','#fff2f6','#ffe6ee','#fffaf0'];const far=(L,x,z,d)=>L.every(l=>(l[0]-x)**2+(l[2]-z)**2>d*d);
  const put=(L,x,z,s,d,r=1.2)=>{if(!okSpot(x,z,r)||!far(sak,x,z,d)||!far(leaf,x,z,d)||!far(pine,x,z,d*.8))return;const y=terrainY(x,z);L.push([x,y-.05,z,s,R(0,6.28),pick(col)]);addCyl(x,z,.32*s,y+3)};
  for(const p of [...W.avenue])put(sak,p[0],p[1],R(.95,1.2),4);
  for(let i=0;i<260&&sak.length<74;i++)put(sak,R(-178,-78),R(-55,72),R(.85,1.3),8.5);
  for(let i=0;i<420&&leaf.length<95;i++){const x=R(-240,240),z=R(-170,86);if(Math.hypot(x-10,z-10)<95&&rnd()<.8)continue;put(leaf,x,z,R(.85,1.5),8)}
  for(let i=0;i<700&&pine.length<130;i++)put(pine,R(-250,250),R(-240,-88),R(.9,1.7),6.5);
  for(let i=0;i<40;i++)put(pine,R(120,215),R(60,130),R(.8,1.2),7);
  for(let i=0;i<500&&bush.length<170;i++){const x=R(-200,200),z=R(-120,84);if(okSpot(x,z,.8))bush.push([x,terrainY(x,z)-.05,z,R(.55,1.15),R(0,6),pick(col)])}
  for(const b of W.bushes)bush.push([b[0],terrainY(b[0],b[1])-.05,b[1],b[2]||.7,R(0,6),b[3]||'#fff']);
  const bark=new T.MeshLambertMaterial({color:0x6b5040}),bark2=new T.MeshLambertMaterial({color:0x7a5c44});
  const lt=leafTex('leaf'),st=leafTex('sak');const dm=t=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:t,alphaTest:.42,side:T.DoubleSide});const dl=dm(lt),ds=dm(st);
  const sb=[[0,4.3,0,1.5],[1.7,3.7,.4,1.25],[-1.6,3.8,-.4,1.3],[.3,3.8,1.6,1.2],[-.2,3.6,-1.7,1.25],[.7,5,-.6,1.0]];
  inst(trunkGeo(3.6,.23,[[1.7,3.7,.4],[-1.6,3.8,-.4],[.3,3.8,1.6],[-.2,3.6,-1.7]]),bark,sak);W.sakM=inst(crownGeo(sb,30,.62),leafMat(st,['#f2a0b8','#ffeaf0'],.30),sak,true,ds);
  const lb=[[0,5,0,1.9],[1.3,4.1,.7,1.45],[-1.3,4.2,.5,1.5],[.1,4,-1.4,1.45],[.2,6.3,.1,1.25]];
  inst(trunkGeo(4,.25,[[1.3,4.1,.7],[-1.3,4.2,.5],[.1,4,-1.4]]),bark2,leaf);inst(crownGeo(lb,32,.60),leafMat(lt,['#2f6a2c','#a4cf4a']),leaf,true,dl);
  const pb=[];for(let i=0;i<6;i++)pb.push([0,1.9+i*1.05,0,1.75-i*.26]);inst(trunkGeo(6,.2,[]),bark,pine);inst(crownGeo(pb,20,.66),leafMat(lt,['#1d4a38','#5f9a58']),pine,true,dl);
  inst(crownGeo([[0,.45,0,.8],[.6,.35,.2,.55],[-.5,.35,-.2,.6]],20,.62),leafMat(lt,['#35702f','#9ecb52']),bush,G.q.id!=='low',dl);
  trees.push(...sak);
  // rocks
  const rock=new T.IcosahedronGeometry(1,1);const rp=rock.attributes.position;for(let i=0;i<rp.count;i++){const v=new T.Vector3().fromBufferAttribute(rp,i);const k=.75+.45*vn(v.x*2+4,v.y*2+v.z*2+4);rp.setXYZ(i,v.x*k,v.y*k*.75,v.z*k)}rock.computeVertexNormals();const rk=[];
  for(let i=0;i<300&&rk.length<80;i++){const x=R(-200,210),z=R(-150,128),y=terrainY(x,z);if(y<-.8||maskAt(x,z)>.05||(z<84&&rnd()<.6))continue;const s=R(.3,1.3);if(W.cols.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+s))continue;rk.push([x,y+.05,z,s,R(0,6),pick(['#a8a4a0','#8f8d8c','#b8aea0'])]);if(s>.7)addCyl(x,z,s*.8,y+s*.6)}
  inst(rock,new T.MeshLambertMaterial({color:0xffffff}),rk);
}
// ---------- grass: one draw call, wrapped around the player on the GPU ----------
export function grassInit(){
  if(W.grass){scene.remove(W.grass);W.grass.geometry.dispose()}
  const n=G.q.grass,R0=G.q.id==='low'?24:G.q.id==='medium'?30:38;const P=[],I=[];const BL=G.q.id==='low'?3:4;for(let b=0;b<BL;b++){const a=b*2.4,ox=Math.cos(a*3)*.15,oz=Math.sin(a*3)*.15,dx=Math.cos(a),dz=Math.sin(a),h=[1,.72,.86,.6][b];const o=P.length/4;for(const [s,y] of [[-1,0],[1,0],[-.62,.55],[.62,.55],[0,1]])P.push(ox+dx*s*.042+dz*y*y*.12,y*h,oz+dz*s*.042-dx*y*y*.12,y);I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(P),4),3,0));g.setAttribute('tip',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(P),4),1,3));g.setIndex(I);
  const o=new Float32Array(n*4);for(let i=0;i<n;i++){o[i*4]=Math.random()*R0*2;o[i*4+1]=Math.random()*R0*2;o[i*4+2]=Math.random();o[i*4+3]=Math.random()}g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=n;
  const u=G.u;const m=new T.ShaderMaterial({side:T.DoubleSide,lights:false,uniforms:{tH:{value:heightT},tMask:{value:maskT},uTime:u.uTime,uLit:u.uLit,uShd:u.uShd,uSunC:u.uSunC,uSun:u.uSun,uFogC:u.uFogC,uFogD:u.uFogD,uPl:u.uPl,uNight:u.uNight},vertexShader:`
   attribute vec4 off;attribute float tip;uniform sampler2D tH,tMask;uniform float uTime;uniform vec3 uPl,uSun;varying vec3 vC;varying float vT,vD;varying vec3 vW;
   float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float vnn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
   vec3 grassC(vec2 p){float a=vnn(p*.045),b=vnn(p*.17+9.);return mix(mix(vec3(.17,.36,.075),vec3(.30,.47,.10),a),vec3(.40,.52,.14),b*b*.75);}
   void main(){float R=${R0.toFixed(1)};vec2 c=cameraPosition.xz;vec2 p=mod(off.xy-c,R*2.)-R+c;vec2 uv=(p+${(SIZE/2).toFixed(1)})/${SIZE.toFixed(1)};float h=texture2D(tH,uv).r;vec4 mk=texture2D(tMask,uv);
    float dist=length(p-c);float s=smoothstep(R,R*.62,dist)*(1.-smoothstep(.10,.32,max(mk.r,mk.g)))*smoothstep(1.55,2.05,h+off.z*.3);
    float pt=vnn(p*.23);s*=.35+.85*pt;float fl=step(.955,off.w)*step(.45,pt);
    float a=off.w*6.28;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=position;q.xz=r*q.xz*(1.+fl*.8);q.y*=mix(.20,.40,off.z)*(1.+fl*.35);q*=max(s,0.)*1.25;if(s<.05)q=vec3(0.,-50.,0.);
    float w=sin(uTime*1.7+p.x*.35+p.y*.22)+.5*sin(uTime*3.3+p.x*.9);q.xz+=vec2(.075,.05)*w*tip*tip;
    vec2 dp=p-uPl.xz;float dl=length(dp);q.xz+=dp/max(dl,.05)*smoothstep(.75,.1,dl)*.28*tip;q.y*=mix(.45,1.,smoothstep(.1,.7,dl));
    vec3 wp=vec3(p.x+q.x,h+q.y-.02,p.y+q.z);vW=wp;vT=tip;vC=grassC(p)*mix(.82,1.38,tip)*(.9+.2*off.z);
    vec3 fc=off.z<.33?vec3(1.,.78,.86):off.z<.66?vec3(1.,.95,.72):vec3(.78,.86,1.);vC=mix(vC,fc,fl*step(.8,tip));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:`uniform vec3 uLit,uShd,uSunC,uSun,uFogC;uniform float uFogD,uNight;varying vec3 vC,vW;varying float vT;
   void main(){vec3 V=normalize(vW-cameraPosition);float bk=pow(max(dot(V,uSun),0.),4.)*(1.-uNight);vec3 c=vC*mix(uShd,uLit,.45+.5*vT)*1.02+vC*uSunC*bk*vT*1.1;float f=1.-exp(-pow(uFogD*length(vW-cameraPosition),2.));gl_FragColor=vec4(mix(c,uFogC,f),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const me=new T.Mesh(g,m);me.frustumCulled=false;scene.add(me);W.grass=me}
// ---------- particles: petals by day, fireflies at night ----------
function particles(){
  const n=G.q.id==='low'?160:420,g=new T.InstancedBufferGeometry();g.copy(new T.PlaneGeometry(1,1));const o=new Float32Array(n*4);for(let i=0;i<n*4;i++)o[i]=Math.random();g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=n;
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{uTime:G.u.uTime,uLit:G.u.uLit,uNight:G.u.uNight,uC:{value:new T.Vector3()},uK:{value:1}},vertexShader:`attribute vec4 off;uniform float uTime,uK,uNight;uniform vec3 uC;varying vec2 v;varying float a,ff;
   void main(){v=uv*2.-1.;ff=step(.72,off.w)*step(.5,uNight);vec3 B=vec3(17.,7.5,17.);vec3 p=off.xyz*B*2.;float t=uTime;
    if(ff>.5){p+=vec3(sin(t*.5+off.x*50.),sin(t*.7+off.y*50.)*.5,cos(t*.4+off.z*50.))*1.2;}else p+=vec3(t*.75+sin(t*1.3+off.x*40.)*.5,-t*(.5+off.w*.35),t*.35+cos(t*1.1+off.z*40.)*.5);
    p=mod(p-uC,B*2.)-B+uC;if(ff>.5)p.y=mix(p.y,uC.y,.75);a=smoothstep(17.,11.,length(p.xz-uC.xz));
    if(ff>.5){a*=.5+.5*sin(t*2.+off.w*90.);vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=position.xy*.11;gl_Position=projectionMatrix*mv;}
    else{float r=t*2.+off.x*30.,q=t*1.7+off.y*30.;vec3 l=vec3(position.x,position.y,0.)*.062;l=vec3(l.x*cos(r)-l.y*sin(r),l.x*sin(r)+l.y*cos(r),0.);l=vec3(l.x,l.y*cos(q),l.y*sin(q));a*=uK*step(off.w,.3+uK);gl_Position=projectionMatrix*viewMatrix*vec4(p+l,1.);}}`,
   fragmentShader:`varying vec2 v;varying float a,ff;uniform vec3 uLit;void main(){if(ff>.5){float d=length(v);gl_FragColor=vec4(vec3(1.3,1.25,.5),(smoothstep(1.,0.,d)*.45+smoothstep(.3,.1,d))*a);}else{vec2 q=v;float d=length(q*vec2(1.35,1.))+.25*smoothstep(.0,.35,.35-abs(q.x)*2.)*step(.55,q.y);if(d>.95)discard;gl_FragColor=vec4(mix(vec3(1.,.80,.87),vec3(.98,.55,.70),smoothstep(.2,-.9,q.y))*uLit,a);}
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=6;scene.add(me);W.petals=me}
// ---------- glow sprites / light pools ----------
function glows(){const n=W.lamps.length;const mk=(flat)=>{const g=new T.InstancedBufferGeometry();g.copy(new T.PlaneGeometry(1,1));const o=new Float32Array(n*4),c=new Float32Array(n*3);W.lamps.forEach((l,i)=>{o.set([l.x,flat?l.g+.07:l.y,l.z,l.r],i*4);const k=new T.Color(l.c);c.set([k.r,k.g,k.b],i*3)});g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.setAttribute('cl',new T.InstancedBufferAttribute(c,3));g.instanceCount=n;
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNight:G.u.uNight},polygonOffset:flat,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:`attribute vec4 off;attribute vec3 cl;varying vec2 v;varying vec3 c;void main(){v=uv*2.-1.;c=cl;${flat?'vec4 mv=viewMatrix*vec4(off.xyz+vec3(position.x,0.,position.y)*off.w*2.6,1.);':'vec4 mv=viewMatrix*vec4(off.xyz,1.);mv.xy+=position.xy*off.w*.75;mv.z+=.25;'}gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec2 v;varying vec3 c;uniform float uNight;void main(){float d=length(v);float a=pow(max(1.-d,0.),${flat?'1.7':'2.6'})*uNight*${flat?'.42':'.62'};gl_FragColor=vec4(c*a,1.);}`});const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=4;return me};
  W.fx=new T.Group();W.fx.add(mk(false),mk(true));scene.add(W.fx)}
export const lamp=(x,y,z,r=4,c='#ffb866',g)=>W.lamps.push({x,y,z,r,c,g:g??groundY(x,z,y)});
const LC=new T.Color();
export function lampAt(p,out,dir){out.set(0,0,0);dir.set(0,.3,1);if(G.night<.05)return;let b=0;for(const l of W.lamps){const dx=l.x-p.x,dz=l.z-p.z,d=dx*dx+dz*dz;if(d<l.r*l.r*2.2){const k=(1-Math.sqrt(d)/(l.r*1.48));if(k>b){b=k;LC.set(l.c);out.set(LC.r,LC.g,LC.b).multiplyScalar(k*.62*G.night);dir.set(dx,l.y-p.y-1,dz).normalize()}}}}

// ---------- town ----------
const PAL=['#fff3e2','#ffe4d2','#e6f0ee','#fbe9c8','#e9e4f2','#f6dcd4','#dfeaf2'],ROOF=['#c4604a','#4f7f92','#8a5a48','#5d7a5a','#a84f58','#56688c'];
function house(x,z,rot,w,d,fl,o={}){
  const y=2.2,wall=pick(PAL),rc=o.roof||pick(ROOF),fh=3.0,H0=.35,Ht=H0+fl*fh;const B=n=>zone(n,x,z).set(x,y,z,rot);let b=B(rnd()<.25?'brick':'wall').tint(wall);b.box(0,H0-.3,0,w,Ht-H0+.3,d,.35,'tu');
  B('stone').tint('#e6ddd2').box(0,-1,0,w+.3,1.35,d+.3,.3,'u');const wd=B('wood').tint('#8a5f42');for(const sx of [-1,1])for(const sz of [-1,1])wd.box(sx*w/2,H0,sz*d/2,.26,Ht-H0,.26,.5,'tu');for(let f=1;f<=fl;f++)wd.box(0,H0+f*fh-.12,0,w+.16,.2,d+.16,.5);
  // roof
  const r=B('roof').tint(rc),ov=.75,rh=o.flat?0:w*.34;const X=w/2+ov,Z=d/2+ov,yb=Ht-.12;
  if(o.flat){B('wood').tint('#e9ddcb').box(0,Ht,0,w+.4,.5,d+.4,.4);}
  else{ const L=Math.hypot(X,rh+.25),k=.28;r.quad([X,yb-.15,Z],[X,yb-.15,-Z],[0,yb+rh+.1,-Z],[0,yb+rh+.1,Z],[0,0,2*Z*k,L*k]);r.quad([-X,yb-.15,-Z],[-X,yb-.15,Z],[0,yb+rh+.1,Z],[0,yb+rh+.1,-Z],[0,0,2*Z*k,L*k]);
   const u=B('wood').tint('#f3e8d8');u.quad([0,yb+rh-.08,Z],[0,yb+rh-.08,-Z],[X,yb-.33,-Z],[X,yb-.33,Z]);u.quad([0,yb+rh-.08,-Z],[0,yb+rh-.08,Z],[-X,yb-.33,Z],[-X,yb-.33,-Z]);
   for(const s of [1,-1]){const zz=s*Z;for(const q of [1,-1]){const a=[0,yb+rh+.14,zz],c=[q*X,yb-.12,zz],c2=[q*X,yb-.40,zz],a2=[0,yb+rh-.18,zz];s*q>0?u.quad(a2,c2,c,a):u.quad(c2,a2,a,c)}}
   const g=B('wall').tint(wall);for(const s of [1,-1]){const zz=s*d/2;const i=g.v(-w/2*s,Ht,zz,0,0,s,0,0);g.v(w/2*s,Ht,zz,0,0,s,w*.35,0);g.v(0,Ht+rh*.93,zz,0,0,s,w*.17,rh*.35);g.i.push(i,i+1,i+2)}
   B('deco').tint('#fff').quad([-.55,Ht+.45,d/2+.04],[.55,Ht+.45,d/2+.04],[.55,Ht+1.55,d/2+.04],[-.55,Ht+1.55,d/2+.04],cellUV(rnd()<.5?0:1));
   if(rnd()<.7){B('brick').tint('#d8a890').box(w*.25,Ht+rh*.3,-d*.2,.7,rh*.75+.6,.7,.4);}}
  // facade
  const D=B('deco').tint('#fff');const win=(X,Y,ww,hh,face,c)=>{const e=.045;const P=face===0?[[X-ww/2,Y,d/2+e],[X+ww/2,Y,d/2+e],[X+ww/2,Y+hh,d/2+e],[X-ww/2,Y+hh,d/2+e]]:face===2?[[-X+ww/2,Y,-d/2-e],[-X-ww/2,Y,-d/2-e],[-X-ww/2,Y+hh,-d/2-e],[-X+ww/2,Y+hh,-d/2-e]]:face===1?[[w/2+e,Y,-X+ww/2],[w/2+e,Y,-X-ww/2],[w/2+e,Y+hh,-X-ww/2],[w/2+e,Y+hh,-X+ww/2]]:[[-w/2-e,Y,X-ww/2],[-w/2-e,Y,X+ww/2],[-w/2-e,Y+hh,X+ww/2],[-w/2-e,Y+hh,X-ww/2]];D.quad(...P,cellUV(c));
    if(face===0&&c<2){const f=B('wood').tint('#fff8ec');f.box(X,Y-.1,d/2+.12,ww+.3,.12,.3);f.box(X,Y+hh,d/2+.08,ww+.24,.12,.2);const sh=B('wood').tint(rc);for(const q of [-1,1])sh.box(X+q*(ww/2+.25),Y,d/2+.05,.42,hh,.08,.9);
      if(rnd()<.6){B('wood').tint('#9a6a48').box(X,Y-.32,d/2+.28,ww,.24,.34);const fl=B('flat');for(let i=0;i<7;i++){fl.tint(pick(['#ff7f9f','#ffd45a','#fff','#ff9a66','#6aa84f','#5a9a48']));fl.geo(sphL,X-ww/2+.12+i*(ww-.24)/6,Y+R(-.03,.08),d/2+.28+R(-.06,.08),R(.1,.16),R(.1,.15),R(.1,.15))}}}};
  const n=Math.max(2,Math.round(w/3.2));for(let f=0;f<fl;f++)for(let i=0;i<n;i++){const X=(i-(n-1)/2)*(w/n);if(f===0)continue;win(X,H0+f*fh+.75,1.35,1.55,0,rnd()<.6?0:1)}
  for(let f=0;f<fl;f++)for(const s of [1,3])for(const q of [-1,1])win(q*d*.24,H0+f*fh+.8,1.2,1.4,s,rnd()<.5?0:1);for(let f=0;f<fl;f++)for(const q of [-1,1])win(q*w*.25,H0+f*fh+.8,1.2,1.4,2,rnd()<.5?0:1);
  if(o.shop!==undefined){const sw=w*.30;win(-w*.29,H0+.25,sw,2.1,0,o.disp);win(w*.29,H0+.25,sw,2.1,0,o.disp);win(0,H0-.05,1.5,2.4,0,3);D.quad([-2.6,H0+2.62,d/2+.34],[2.6,H0+2.62,d/2+.34],[2.6,H0+3.9,d/2+.34],[-2.6,H0+3.9,d/2+.34],signUV(o.shop));wd.box(0,H0+2.56,d/2+.17,5.4,1.4,.3);
    const aw=B('flat');for(const s of [-1,1]){const a0=s*w*.29-sw/2-.1,N=8,q=(sw+.2)/N;for(let i=0;i<N;i++){aw.tint(i%2?'#fffaf0':SC[o.shop]==='#e6ddcc'?'#5a7a98':SC[o.shop]);aw.quad([a0+i*q,H0+2.15,d/2+1.25],[a0+(i+1)*q,H0+2.15,d/2+1.25],[a0+(i+1)*q,H0+2.75,d/2+.05],[a0+i*q,H0+2.75,d/2+.05]);aw.quad([a0+i*q,H0+1.92,d/2+1.25],[a0+(i+1)*q,H0+1.92,d/2+1.25],[a0+(i+1)*q,H0+2.15,d/2+1.25],[a0+i*q,H0+2.15,d/2+1.25]);aw.quad([a0+i*q,H0+2.72,d/2+.05],[a0+(i+1)*q,H0+2.72,d/2+.05],[a0+(i+1)*q,H0+2.1,d/2+1.25],[a0+i*q,H0+2.1,d/2+1.25])}}
    const f=new T.Vector3(0,0,d/2+1.4).applyAxisAngle(new T.Vector3(0,1,0),rot);lamp(x+f.x,y+2.6,z+f.z,5.5,'#ffc070',y)}
  else{win(0,H0-.05,1.2,2.2,0,2);if(n>2||w>7)for(const q of [-1,1])win(q*w*.3,H0+.75,1.4,1.5,0,0);const st=B('stone').tint('#f0e8dc');st.box(0,-.2,d/2+.55,2,.35,1.1,.3);const f=new T.Vector3(.95,0,d/2+.35).applyAxisAngle(new T.Vector3(0,1,0),rot);lamp(x+f.x,y+2.3,z+f.z,3.4,'#ffc27a',y);B('glow').tint('#ffdf9c').box(.95,2.15,d/2+.22,.2,.3,.2)}
  addBox(x,z,w+.3,d+.3,rot,y+Ht+2)}
function streetLamp(x,z){const y=groundY(x,z);const b=zone('flat',x,z).set(x,y,z).tint('#3a4a52');b.geo(cyl6,0,0,0,.16,.35,.16);b.geo(cyl6,0,.3,0,.055,3.1,.055);b.geo(tor,0,3.3,0,.2,.2,.2,Math.PI/2);b.geo(cone,0,3.85,0,.3,.26,.3);zone('glow',x,z).set(x,y,z).tint('#ffe6b0').geo(sph,0,3.6,0,.19,.24,.19);lamp(x,y+3.6,z,6.5,'#ffbe70',y);addCyl(x,z,.14,y+4)}
function bench(x,z,r,name){const y=groundY(x,z);const b=zone('wood',x,z).set(x,y,z,r).tint('#b98055');for(let i=0;i<4;i++)b.box(0,.42,-.2+i*.135,1.8,.05,.115,.5);for(let i=0;i<3;i++)b.box(0,.62+i*.13,-.29,1.8,.1,.05,.5);const f=zone('flat',x,z).set(x,y,z,r).tint('#4a4a55');for(const s of [-.78,.78]){f.box(s,0,.12,.07,.44,.07);f.box(s,0,-.28,.07,.98,.07)}addBox(x,z,1.8,.5,r,y+.9);
  for(const s of [-.42,.42]){const p=new T.Vector3(s,0,.04).applyAxisAngle(new T.Vector3(0,1,0),r);W.spots.push({k:'sit',x:x+p.x,z:z+p.z,y,ry:r,n:'Bench',mate:null})}const L=W.spots.length;W.spots[L-1].mate=W.spots[L-2];W.spots[L-2].mate=W.spots[L-1]}
function cafeSet(x,z,c){const y=2.2;const f=zone('flat',x,z).set(x,y,z);f.tint('#fffaf0').geo(cyl,0,.72,0,.5,.05,.5);f.tint('#555').geo(cyl6,0,0,0,.04,2.3,.04);const N=8;for(let i=0;i<N;i++){f.tint(i%2?'#fffaf0':c);const a=i/N*6.2832,b=(i+1)/N*6.2832,R1=1.45;f.quad([Math.cos(b)*R1,2.1,Math.sin(b)*R1],[Math.cos(a)*R1,2.1,Math.sin(a)*R1],[0,2.62,0],[0,2.62,0]);f.quad([Math.cos(a)*R1,2.1,Math.sin(a)*R1],[Math.cos(b)*R1,2.1,Math.sin(b)*R1],[0,2.6,0],[0,2.6,0])}
  f.tint('#fff').geo(cyl,.2,.77,.1,.05,.09,.05);f.tint('#ff8fa8').geo(sph,0,.88,0,.08);addCyl(x,z,.5,y+.8);for(const s of [0,1]){const r=s*Math.PI,q=s?-1:1;const w=zone('wood',x,z+q*.95).set(x,y,z-q*.0+(s?.85:-.85),r).tint('#c98f62');w.box(0,.42,0,.46,.05,.46,.8);w.box(0,.47,-.21,.46,.5,.05,.8);for(const a of [-1,1])for(const b of [-1,1])w.box(a*.19,0,b*.19,.05,.42,.05);W.spots.push({k:'sit',x,z:z+(s?.85:-.85),y,ry:r,n:'Café seat'})}const L=W.spots.length;W.spots[L-1].mate=W.spots[L-2];W.spots[L-2].mate=W.spots[L-1]}
function torii(x,z,r,s=1){const y=groundY(x,z);const b=zone('flat',x,z).set(x,y,z,r,s).tint('#d8452f');for(const q of [-1,1]){b.geo(cyl,q*2,-.3,0,.22,4.6,.22);const p=new T.Vector3(q*2*s,0,0).applyAxisAngle(new T.Vector3(0,1,0),r);addCyl(x+p.x,z+p.z,.3*s,y+5)}b.box(0,3.2,0,4.9,.3,.24);b.box(0,4.15,0,5.6,.3,.42);b.tint('#2c2c34');b.box(0,4.45,0,6.1,.22,.6);b.tint('#ffd36a').box(0,3.5,0,.5,.65,.1)}
function bridge(x,z,L,w,rot,arch){const y0=groundY(x-Math.cos(rot)*L/2,z+Math.sin(rot)*L/2),b=zone('wood',x,z).set(x,0,z,rot),f=zone('flat',x,z).set(x,0,z,rot),N=16,hy=t=>y0+.1+arch*Math.sin(t*Math.PI);
  for(let i=0;i<N;i++){const a=i/N,c=(i+1)/N,xa=(a-.5)*L,xc=(c-.5)*L,ya=hy(a),yc=hy(c);b.tint('#c98a60');b.quad([xa,ya,w/2],[xc,yc,w/2],[xc,yc,-w/2],[xa,ya,-w/2],[0,0,w*.3,(xc-xa)*.45]);b.tint('#a86e4a');for(const s of [1,-1]){const zz=s*w/2;s>0?b.quad([xa,ya-.4,zz],[xc,yc-.4,zz],[xc,yc,zz],[xa,ya,zz]):b.quad([xc,yc-.4,zz],[xa,ya-.4,zz],[xa,ya,zz],[xc,yc,zz])}
   f.tint('#d8452f');for(const s of [-1,1]){const zz=s*(w/2-.08);f.box(xa,ya,zz,.12,1.05,.12);for(const h of [.55,1]){const d=new T.Vector2(xc-xa,yc-ya);f.geo(cyl6,xa,ya+h,zz,.045,d.length(),.045,0,0,-Math.PI/2+Math.atan2(d.y,d.x))}if(i%5===0){f.tint('#ffd36a').geo(sphL,xa,ya+1.13,zz,.1);f.tint('#d8452f')}}}
  addFloor(x,z,L+.6,w,0,rot,lx=>hy(Math.min(1,Math.max(0,lx/L+.5))));for(const s of [-1,1]){const p=new T.Vector3(0,0,s*(w/2)).applyAxisAngle(new T.Vector3(0,1,0),rot);addBox(x+p.x,z+p.z,L,.2,rot,y0+arch+1.2,.5)}}
function town(){
  const sh=[[0,4],[1,5],[2,6],[3,7],[4,7],[5,4],[6,7],[7,5]],an=[30,150,330,210,60,120,300,240];const C=[10,10];
  an.forEach((a,i)=>{const t=a*Math.PI/180,x=C[0]+Math.cos(t)*35,z=C[1]+Math.sin(t)*35;house(x,z,-t-Math.PI/2,11.5,8.5,i%3===1?2:3,{shop:sh[i][0],disp:sh[i][1]});const k=['cafe','florist','bakery','records','books','ramen','arcade','gallery'][i];const fx=C[0]+Math.cos(t)*27.5,fz=C[1]+Math.sin(t)*27.5;W.poi[k]=[fx,fz];W.spots.push({k:'shop',id:k,x:C[0]+Math.cos(t)*29.6,z:C[1]+Math.sin(t)*29.6,y:2.2,n:SIGNS[i]})});
  for(const x of [59,72.5,86])for(const s of [-1,1])house(x,10+s*15,s>0?Math.PI:0,R(9,11),R(8,9),pick([2,2,3]));
  for(const z of [54,67.5])for(const s of [-1,1])house(10+s*15,z,s>0?-Math.PI/2:Math.PI/2,R(9.5,11.5),R(8,9),2);
  for(const z of [-36,-49.5,-63])for(const s of [-1,1])house(10+s*15,z,s>0?-Math.PI/2:Math.PI/2,R(9.5,11.5),R(8,9),pick([2,3]));
  for(const s of [-1,1])house(-36,10+s*15,s>0?Math.PI:0,11,8.5,2);
  // fountain
  const st=zone('stone',10,10).set(10,2.2,10).tint('#f2ebe2');const ring=new T.CylinderGeometry(3.6,3.8,.6,28,1,true).translate(0,.3,0),rin2=new T.TorusGeometry(3.6,.22,8,32).rotateX(Math.PI/2);st.geo(ring);st.geo(rin2,0,.6,0);st.geo(cyl,0,0,0,.55,1.5,.55);st.geo(new T.CylinderGeometry(1.7,.5,.4,20).translate(0,1.6,0));st.geo(cyl,0,1.6,0,.25,1.1,.25);st.geo(new T.CylinderGeometry(.9,.25,.3,16).translate(0,2.75,0));addCyl(10,10,3.9,4);
  const fw=new T.Mesh(new T.CircleGeometry(3.5,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x6fd0dc,transparent:true,opacity:.8}));fw.position.set(10,2.68,10);scene.add(fw);W.fwater=fw;
  const pg=new T.InstancedBufferGeometry();pg.copy(new T.PlaneGeometry(1,1));const pn=160,po=new Float32Array(pn*3);for(let i=0;i<pn*3;i++)po[i]=Math.random();pg.setAttribute('off',new T.InstancedBufferAttribute(po,3));pg.instanceCount=pn;
  const fm=new T.Mesh(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:G.u.uTime,uLit:G.u.uLit},vertexShader:`attribute vec3 off;uniform float uTime;varying vec2 v;varying float a;void main(){v=uv*2.-1.;float t=fract(uTime*.62+off.x);float an=off.y*6.283;float r=(1.2+off.z*1.5)*t;vec3 p=vec3(10.+cos(an)*r,5.1+2.1*t-4.9*t*t,10.+sin(an)*r);a=smoothstep(0.,.08,t)*(1.-t*.6);vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*vec2(.07,.17);gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 v;varying float a;uniform vec3 uLit;void main(){float d=length(v);if(d>1.)discard;gl_FragColor=vec4(vec3(.85,.96,1.)*uLit,(1.-d)*a*.9);
  #include <colorspace_fragment>
  }`}));fm.frustumCulled=false;fm.renderOrder=4;scene.add(fm);
  // plaza furniture
  for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;streetLamp(10+Math.cos(a)*18.5,10+Math.sin(a)*18.5)}
  for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4+.22,x=10+Math.cos(a)*8.4,z=10+Math.sin(a)*8.4;bench(x,z,-a+Math.PI/2)}
  const cp=W.poi.cafe;for(const [dx,dz] of [[-1.5,-4.6],[2.4,-2],[4.4,-5.2]])cafeSet(cp[0]+dx-2.2,cp[1]+dz+4.8,'#4a8a78');const rp=W.poi.ramen;cafeSet(rp[0]+5.3,rp[1]-.6,'#d0553f');
  for(let i=0;i<4;i++){const z=38+i*12;streetLamp(5.2,z);streetLamp(14.8,z)}for(let i=0;i<4;i++){const z=-24-i*13;streetLamp(5.2,z);streetLamp(14.8,z)}for(let i=0;i<4;i++){const x=46+i*13;streetLamp(x,5);streetLamp(x,15)}streetLamp(-28,5);streetLamp(-28,15);streetLamp(-46,5);streetLamp(-46,15);
  // lantern strings over the plaza
  const gl=zone('glow',10,10),fl=zone('flat',10,10);for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2,b=(i+1.5)/8*Math.PI*2,p=new T.Vector3(10+Math.cos(a)*18.5,5.9,10+Math.sin(a)*18.5),q=new T.Vector3(10+Math.cos(b)*18.5,5.9,10+Math.sin(b)*18.5);let pr=null;for(let k=0;k<=12;k++){const t=k/12,v=p.clone().lerp(q,t);v.y-=Math.sin(t*Math.PI)*.9;fl.set(0,0,0).tint('#4a3a34');if(pr){const d=v.clone().sub(pr),L=d.length();const g=new T.CylinderGeometry(.012,.012,L,3).translate(0,L/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));fl.geo(g,pr.x,pr.y,pr.z)}pr=v.clone();if(k%2){gl.set(0,0,0).tint(['#ffd98a','#ff9d80','#ffb8c8'][k%3]).geo(sphL,v.x,v.y-.2,v.z,.13,.17,.13);if(k%4===1)lamp(v.x,v.y-.2,v.z,2,'#ffb070',2.2)}}}
  // dance stage
  const sx=30,sz=10;W.poi.stage=[24.5,10];
  // ferris wheel + small fair
  const fx=128,fz=8;W.poi.wheel=[118,14];fair(fx,fz);
  // bridge to the park
  bridge(riverX(10),10,27,5.5,0,1.1);bridge(riverX(-45),-45,26,3.4,0,1.3);
  // park
  torii(-107,-28,.55);torii(-124,-52,.6,1.05);torii(-139,-73,.6,1.1);shrine();
  for(const [x,z,r] of [[-97,18,Math.PI/2*3],[-100,28,-2],[-121,38.5,Math.PI],[-143,8,Math.PI/2],[-110,-8.5,0]])bench(x,z,r);
  for(const p of [[-80,5.8],[-80,14.2],[-94,3],[-96,38],[-128,44],[-148,22],[-112,-16],[-120,-42],[-134,-62],[-146,-76]])streetLamp(...p);
  // gazebo by the pond
  {const x=-146,z=-4,y=terrainY(x,z);const s=zone('stone',x,z).set(x,y,z).tint('#eee4d8');s.geo(new T.CylinderGeometry(3.4,3.6,.9,8).translate(0,-.05,0));const w=zone('wood',x,z).set(x,y,z).tint('#fff6ea');for(let i=0;i<8;i++){const a=i/8*6.283+.39;w.box(Math.cos(a)*2.9,.4,Math.sin(a)*2.9,.18,2.7,.18)}zone('roof',x,z).set(x,y,z).tint('#7aa0b0').geo(new T.ConeGeometry(4,1.8,8,1).translate(0,3.9,0));addFloor(x,z,6,6,y+.4);W.poi.gazebo=[x,z];lamp(x,y+2.9,z,5,'#ffc888',y+.4);zone('glow',x,z).set(x,y,z).tint('#ffe2a8').geo(sph,0,2.8,0,.18)}
  // pier
  {const x=10,z0=88,L=66,b=zone('wood',x,120).set(x,0,0);b.tint('#c49a72');for(let i=0;i<L/1;i++)b.box(0,1.45,z0+i+.5,4.4,.14,.92,.35);b.tint('#8a6448');for(let i=0;i<=L;i+=6)for(const s of [-1,1]){b.geo(cyl6,s*2.1,-7,z0+i,.17,9.4,.17);addCyl(x+s*2.1,z0+i,.2,3)}b.box(0,1.45,z0+L+3,11,.14,8,.35);addFloor(x,z0+L/2,4.4,L,1.6);addFloor(x,z0+L+3,11,8,1.6);addFloor(x,86.6,4.4,6,0,0,(a,c)=>mix(2.15,1.6,(c+3)/6));for(const s of [-1,1])for(let i=0;i<5;i++){const z=z0+6+i*13;if(i%1===0){const f=zone('flat',x,z).set(x+s*2.1,1.5,z).tint('#3a4a52');f.geo(cyl6,0,0,0,.05,2.5,.05);zone('glow',x,z).set(x+s*2.1,1.5,z).tint('#ffe6b0').geo(sph,0,2.6,0,.16);lamp(x+s*2.1,4.1,z,4.6,'#ffbe70',1.62)}}
   W.poi.pier=[x,z0+L+2];W.spots.push({k:'fish',x:x+3.6,z:z0+L+5.6,y:1.6,ry:0,n:'Fishing spot'});bench(x-3.2,z0+L+3,Math.PI/2);bench(x+3.4,z0+L+1,-Math.PI/2)}
  // beach
  for(let i=0;i<9;i++){const x=-34+i*9+(i>4?14:0),z=100+R(-2,3),y=terrainY(x,z);const f=zone('flat',x,z).set(x,y,z,0);f.tint('#fff').geo(cyl6,0,-.2,0,.035,2.5,.035);const c=pick(['#ff7d7d','#48b8c0','#ffc84a','#f58ab0']);for(let k=0;k<10;k++){const a=k/10*6.2832,b=(k+1)/10*6.2832;f.tint(k%2?'#fffaf0':c);f.quad([Math.cos(b)*1.7,1.95,Math.sin(b)*1.7],[Math.cos(a)*1.7,1.95,Math.sin(a)*1.7],[0,2.45,0],[0,2.45,0]);f.quad([Math.cos(a)*1.7,1.95,Math.sin(a)*1.7],[Math.cos(b)*1.7,1.95,Math.sin(b)*1.7],[0,2.43,0],[0,2.43,0])}const w=zone('wood',x,z).set(x+.9,y,z+.2,0).tint('#fff4e4');w.box(0,.3,.3,.7,.07,1.4,.6);w.geo(new T.BoxGeometry(.7,.07,.9),0,.55,-.65,1,1,1,.65);for(const s of [-1,1])w.box(s*.3,0,.8,.06,.32,.06)}
  // boats
  for(const [x,z,r,c] of [[2,132,.3,'#e8604a'],[20,140,-.4,'#3f8fb8'],[-50,126,1.2,'#ffc050']]){const g=new T.Group();const b=new Batch();b.tint(c);const h=new T.SphereGeometry(1,12,6,0,6.2832,Math.PI/2,Math.PI/2);b.geo(h,0,.55,0,1.1,.9,2.6);b.tint('#fff5e6').geo(new T.TorusGeometry(1,.06,6,20).rotateX(Math.PI/2),0,.55,0,1.1,1.6,2.6);b.tint('#c99a70').box(0,.3,0,1.8,.08,.5);b.box(0,.3,1.2,1.4,.08,.4);const m=b.build(mats.flat);m.matrixAutoUpdate=true;m.material=mats.flat2;g.add(m);g.position.set(x,0,z);g.rotation.y=r;scene.add(g);W.anim.push(t=>{g.position.y=Math.sin(t*.9+x)*.08-.1;g.rotation.z=Math.sin(t*.7+z)*.05})}
  lighthouse();vending(38,-3.5,2.2);vending(-22.5,23,-2.4);
  // planters & flower beds for the plaza
  for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2+.18,x=10+Math.cos(a)*21.3,z=10+Math.sin(a)*21.3;const s=zone('stone',x,z).set(x,2.2,z,-a).tint('#f4ece0');s.box(0,0,0,.95,.55,2.4,.4);const f=zone('flat',x,z).set(x,2.2,z,-a);f.tint('#5c9a45').box(0,.5,0,.8,.12,2.25);for(let k=0;k<16;k++){f.tint(pick(['#ff86a6','#ffd55c','#fff','#ff9d68','#b89af0','#6aa84f']));f.geo(sphL,R(-.33,.33),.66+R(0,.12),R(-1.05,1.05),R(.09,.16))}addBox(x,z,1,2.4,-a,2.9)}
}
function vending(x,z,r){const b=zone('flat',x,z).set(x,2.2,z,r);b.tint('#e8485a').box(0,0,0,1.05,1.95,.75);b.tint('#fff').box(0,.95,.36,.85,.85,.06);for(let i=0;i<12;i++){b.tint(pick(['#38a0d0','#ffc83c','#60b860','#ff7a50','#fff'])).geo(cyl6,-.32+i%4*.21,1.02+Math.floor(i/4)*.26,.41,.05,.17,.05)}b.tint('#333').box(0,.25,.36,.6,.25,.05);zone('glow',x,z).set(x,2.2,z,r).tint('#eaf6ff').box(0,1.82,.38,.9,.08,.05);lamp(x,3.4,z,3,'#a8d8ff',2.2);addBox(x,z,1.05,.75,r,4.2);const p=new T.Vector3(0,0,.95).applyAxisAngle(new T.Vector3(0,1,0),r);W.spots.push({k:'vend',x:x+p.x,z:z+p.z,y:2.2,n:'Vending machine'})}
function shrine(){const x=-156,z=-100,y=13,r=.62;W.poi.shrine=[-149,-90];const s=zone('stone',x,z).set(x,y,z,r).tint('#d8d2ca');s.box(0,-.6,0,11,1.0,9,.25);s.box(0,-.6,5,4,.7,1.6,.25);const w=zone('wood',x,z).set(x,y,z,r);w.tint('#c8543c');for(const a of [-1,1])for(const b of [-1,-.33,.33,1])w.box(a*4.2,.4,b*3.1,.32,3.3,.32);w.tint('#fff2e0').box(0,.4,-.8,7.4,3.1,4.4,.4);w.tint('#8a5a3e').box(0,.4,1.45,2.6,2.6,.12,.6);w.tint('#c8543c').box(0,3.5,0,9.4,.35,7.4);
  const rf=zone('roof',x,z).set(x,y,z,r).tint('#48705f');const X=6.4,Z=5.2;const seg=[[X,3.75],[4.2,4.5],[2,5.8],[0,7.4]];for(let i=0;i<3;i++){const [a,b]=seg[i],[c,d]=seg[i+1];rf.quad([-1*Z,b,a].map((v,k)=>k===0?-X*1.05:v),[X*1.05,b,a],[X*1.05,d,c],[-X*1.05,d,c],[0,i*.6,3.4,i*.6+.6]);rf.quad([X*1.05,b,-a],[-X*1.05,b,-a],[-X*1.05,d,-c],[X*1.05,d,-c],[0,i*.6,3.4,i*.6+.6])}
  const f=zone('flat',x,z).set(x,y,z,r);f.tint('#2e3a38').box(0,7.35,0,13.8,.35,.5);f.tint('#ffd36a');for(const q of [-1,1])f.geo(sph,q*6.9,7.5,0,.28);f.tint('#b5392a').box(0,.4,3.2,1.6,.8,.7);f.tint('#f6e6c8').geo(new T.TorusGeometry(.12,.05,6,10),0,3.2,3.5);f.geo(cyl6,0,1.6,3.5,.05,1.7,.05);addBox(x,z,8.8,7,r,y+7);addFloor(x,z,11,9,y+.4,r);
  for(const q of [-1,1]){const p=new T.Vector3(q*3.4,0,6.6).applyAxisAngle(new T.Vector3(0,1,0),r);stoneLantern(x+p.x,z+p.z)}const p=new T.Vector3(0,0,5.2).applyAxisAngle(new T.Vector3(0,1,0),r);W.spots.push({k:'pray',x:x+p.x,z:z+p.z,y,ry:r+Math.PI,n:'Offer a prayer'});bench(-141,-84,.62-Math.PI/2)}
function stoneLantern(x,z){const y=groundY(x,z);const s=zone('stone',x,z).set(x,y,z).tint('#c9c3ba');s.geo(cyl6,0,0,0,.35,.3,.35);s.geo(cyl6,0,.3,0,.16,1,.16);s.geo(cyl6,0,1.3,0,.36,.14,.36);s.geo(cyl6,0,1.85,0,.3,.05,.3);s.geo(new T.ConeGeometry(.55,.4,6).translate(0,2.05,0));zone('glow',x,z).set(x,y,z).tint('#ffd28a').geo(cyl6,0,1.44,0,.22,.42,.22);lamp(x,y+1.6,z,4,'#ffb060',y);addCyl(x,z,.35,y+2.2)}
function lighthouse(){const x=172,z=116,y=groundY(172,116);W.poi.lighthouse=[164,108];const f=zone('flat',x,z).set(x,y,z);for(let i=0;i<6;i++){f.tint(i%2?'#e8574a':'#fff8ee');const r0=2.7-i*.2,r1=2.5-i*.2;f.geo(new T.CylinderGeometry(r1,r0,2.6,20,1,true).translate(0,1.1+i*2.6,0))}f.tint('#3a4656').geo(new T.CylinderGeometry(2.4,2.1,.4,20).translate(0,15.7,0));f.geo(tor,0,16.6,0,2.2,2.2,2.2,Math.PI/2);for(let i=0;i<10;i++){const a=i*.6283;f.box(Math.cos(a)*2.2,15.8,Math.sin(a)*2.2,.06,.85,.06)}f.tint('#e8574a').geo(new T.ConeGeometry(1.8,1.5,16).translate(0,18.9,0));zone('glow',x,z).set(x,y,z).tint('#fff0c0').geo(cyl,0,15.9,0,1.1,2.2,1.1);addCyl(x,z,2.9,y+18);lamp(x,y+17,z,16,'#ffe0a0',y);
  const b=new T.Mesh(new T.CylinderGeometry(.6,8,90,16,1,true).rotateZ(Math.PI/2).translate(-45,0,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uNight:G.u.uNight},vertexShader:'varying float a;void main(){a=1.-abs(position.x)/90.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;uniform float uNight;void main(){gl_FragColor=vec4(vec3(1.,.9,.65)*a*a*.13*uNight,1.);}'}));b.position.set(x,y+17,z);b.renderOrder=5;scene.add(b);W.anim.push(t=>{b.rotation.y=t*.35;b.visible=G.night>.05});bench(161,118.5,-Math.PI/2+1.57);bench(160,104,Math.PI/2+1.57)}
function fair(x,z){const y=2.2,Rr=13,cy=16.2;const f=zone('flat',x,z).set(x,y,z);f.tint('#f4f0ea');for(const s of [-1,1])for(const q of [-1,1]){const a=new T.Vector3(q*6.5,0,s*3.4),b=new T.Vector3(0,cy,s*2.2),d=b.clone().sub(a),L=d.length();const g=new T.CylinderGeometry(.2,.32,L,8).translate(0,L/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));f.geo(g,a.x,a.y,a.z);addCyl(x+a.x,z+a.z,.4,5)}
  const wb=new Batch();wb.tint('#fff6ee');for(const s of [-1.75,1.75]){wb.geo(new T.TorusGeometry(Rr,.14,6,48),0,0,s);wb.geo(new T.TorusGeometry(Rr*.62,.08,6,40),0,0,s);for(let i=0;i<12;i++)wb.geo(cyl6,0,0,s,.07,Rr,.07,0,0,i*Math.PI/6)}wb.tint('#ff8fa8').geo(new T.CylinderGeometry(1.1,1.1,4.6,16).rotateX(Math.PI/2));const wh=new T.Group();const wm=wb.build(mats.flat2);wm.matrixAutoUpdate=true;wh.add(wm);
  const lb=new Batch();for(const s of [-1.92,1.92])for(let i=0;i<48;i++){lb.tint(['#ffd070','#ff8fb0','#80d8ff','#fff2c0'][i%4]);const a=i/48*6.2832;lb.geo(sphL,Math.cos(a)*Rr,Math.sin(a)*Rr,s,.13);if(i%2)lb.geo(sphL,Math.cos(a)*Rr*.62,Math.sin(a)*Rr*.62,s,.11)}const lm=lb.build(mats.glow,false,false);lm.matrixAutoUpdate=true;wh.add(lm);wh.position.set(x,y+cy,z);scene.add(wh);
  const cab=[],cc=['#ff7f93','#ffc857','#5cc4c9','#8fa8f0','#f79ac0','#8ed08a'];for(let i=0;i<12;i++){const b=new Batch();b.tint(cc[i%6]);b.geo(new T.CylinderGeometry(1.15,1.0,1.0,12,1,false).translate(0,-2.0,0));b.geo(new T.SphereGeometry(1.2,12,6,0,6.2832,0,1.57),0,-.35,0,1,.6,1);b.tint('#fff');for(let k=0;k<6;k++){const a=k*1.047;b.geo(cyl6,Math.cos(a)*1.05,-1.55,Math.sin(a)*1.05,.05,1.25,.05)}b.geo(cyl6,0,.2,0,.07,.4,.07);b.tint('#c99a70').box(0,-1.45,-.65,1.5,.1,.45);b.box(0,-1.45,.65,1.5,.1,.45);const m=b.build(mats.flat2);m.matrixAutoUpdate=true;scene.add(m);cab.push(m)}
  W.wheel={x,y:y+cy,z,R:Rr,cab,ang:0};W.anim.push((t,dt)=>{const w=W.wheel;w.ang+=dt*(w.ride?.115:.07);wh.rotation.z=w.ang;cab.forEach((c,i)=>{const a=w.ang+i*Math.PI/6;c.position.set(x+Math.cos(a)*Rr,w.y+Math.sin(a)*Rr,z)})});W.spots.push({k:'wheel',x:x,z:z+6,y,n:'Ferris wheel'});for(let i=0;i<8;i++){const a=i*.785;lamp(x+Math.cos(a)*Rr,y+cy+Math.sin(a)*Rr,z,5,['#ff90b0','#ffd070','#80d0ff'][i%3],-50)}
  const st=(X,Z,c,r)=>{const b=zone('wood',X,Z).set(X,2.2,Z,r).tint('#e0b48a');b.box(0,0,0,3.2,1.05,1.8,.5);const q=zone('flat',X,Z).set(X,2.2,Z,r);for(const a of [-1,1])for(const d of [-1,1])q.tint('#fff').box(a*1.5,1,d*.85,.09,1.6,.09);for(let i=0;i<8;i++){q.tint(i%2?'#fffaf2':c);const a=-1.8+i*.45;q.quad([a,2.5,1.25],[a+.45,2.5,1.25],[a+.45,3.1,0],[a,3.1,0]);q.quad([a+.45,2.5,-1.25],[a,2.5,-1.25],[a,3.1,0],[a+.45,3.1,0]);q.quad([a,2.25,1.25],[a+.45,2.25,1.25],[a+.45,2.5,1.25],[a,2.5,1.25]);q.quad([a,3.08,0],[a+.45,3.08,0],[a+.45,2.48,1.25],[a,2.48,1.25])}for(let i=0;i<9;i++)q.tint(pick(['#ff7f93','#ffc857','#fff','#8ed08a','#ff9d68'])).geo(sphL,-1.3+i*.32,1.16,R(.2,.6),.13);zone('glow',X,Z).set(X,2.2,Z,r).tint('#ffd98a').geo(sph,0,2.35,.6,.13);lamp(X,4.5,Z,5,'#ffbb70',2.2);addBox(X,Z,3.2,1.8,r,4)};st(108,22,'#ff7f93',Math.PI);st(114,24,'#5cc4c9',Math.PI);st(108,-3,'#ffc857',0);st(114,-5,'#8ed08a',0);W.spots.push({k:'stall',x:108,z:19.6,y:2.2,n:'Festival stall'});for(const p of [[103,18],[103,2],[119,18],[119,-2],[138,16]])streetLamp(...p);bench(121,20,Math.PI)}

// ---------- layout & build ----------
function layout(){
  const P=(k,w,...p)=>paths.push({k,w,p});paths.push({k:'s',x:10,z:10,r:28});P('s',8,[10,30],[10,88]);P('s',8,[10,-10],[10,-74]);P('s',8,[30,10],[104,10]);P('s',7,[-10,10],[-49,10]);paths.push({k:'s',x:118,z:9,r:22});
  P('d',4.5,[-76,10],[-92,11],[-96,20],[-99,32],[-112,41],[-128,40],[-143,28],[-147,12],[-141,-6],[-124,-13],[-107,-10],[-95,0],[-92,11]);P('d',4,[-107,-10],[-107,-28],[-124,-52],[-139,-73],[-149,-90]);paths.push({k:'d',x:-150,z:-93,r:9});
  P('d',3.5,[118,30],[126,52],[142,78],[158,98],[164,108]);paths.push({k:'d',x:164,z:110,r:7});P('d',3.5,[10,-74],[4,-92],[-8,-112],[-30,-128],[-52,-120],[-75,-98],[-100,-80],[-124,-58]);P('d',3,[-49.5,-45],[-20,-60],[8,-72]);P('d',3,[-75,-45],[-92,-38],[-107,-28]);P('d',4,[10,88],[-30,92],[-48,88]);P('d',4,[10,88],[60,90],[110,72],[126,56]);
  W.avenue=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;W.avenue.push([-121+Math.cos(a)*31,14+Math.sin(a)*32.5])}for(const z of [2.2,17.8]){W.avenue.push([-84,z],[-90,z])}for(let i=0;i<6;i++){const t=i/5;W.avenue.push([mix(-101,-133,t),mix(-26,-74,t)],[mix(-113,-145,t),mix(-30,-68,t)])}W.avenue.push([-46.5,3],[-46.5,17],[2.5,-78],[17.5,-78],[4,84.5],[16,84.5]);
  W.bushes=[];for(let i=0;i<26;i++)W.bushes.push([48.5+i*1.55,i%2?3.4:16.6,.45]);
  // navigation graph
  const N=(n,x,z)=>{nodes.push({n,x,z,e:[]});return nodes.length-1};const L=(a,b)=>{const i=nodes.findIndex(q=>q.n===a),j=nodes.findIndex(q=>q.n===b),d=Math.hypot(nodes[i].x-nodes[j].x,nodes[i].z-nodes[j].z);nodes[i].e.push([j,d]);nodes[j].e.push([i,d])};
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;N('p'+i,10+Math.cos(a)*14.5,10+Math.sin(a)*14.5)}for(let i=0;i<8;i++)L('p'+i,'p'+(i+1)%8);for(let i=0;i<8;i++){const t=[30,150,330,210,60,120,300,240][i]*Math.PI/180;const k=['cafe','florist','bakery','records','books','ramen','arcade','gallery'][i];N(k,10+Math.cos(t)*26.5,10+Math.sin(t)*26.5)}
  L('cafe','p1');L('books','p1');L('ramen','p3');L('florist','p3');L('records','p5');L('gallery','p5');L('arcade','p7');L('bakery','p7');
  N('e1',42,10);N('e2',65,10);N('e3',95,10);N('wheel',118,14);N('fairs',108,10);L('p0','e1');L('e1','e2');L('e2','e3');L('e3','fairs');L('fairs','wheel');N('s1',10,45);N('s2',10,70);N('beach',10,86);N('pierA',10,100);N('pier',10,152);L('p2','s1');L('s1','s2');L('s2','beach');L('beach','pierA');L('pierA','pier');
  N('n1',10,-28);N('n2',10,-55);N('trail',9,-76);L('p6','n1');L('n1','n2');L('n2','trail');N('w1',-18,10);N('w2',-46,10);N('brE',-78,10);N('pk1',-93,12);L('p4','w1');L('w1','w2');L('w2','brE');L('brE','pk1');N('pk2',-99,32);N('pk3',-124,40.5);N('pk4',-145,24);N('gazebo',-141,-6);N('pk6',-122,-12.5);N('pk7',-107,-10);L('pk1','pk2');L('pk2','pk3');L('pk3','pk4');L('pk4','gazebo');L('gazebo','pk6');L('pk6','pk7');L('pk7','pk1');N('t1',-107,-28);N('t2',-124,-52);N('t3',-139,-73);N('shrine',-148,-89);L('pk7','t1');L('t1','t2');L('t2','t3');L('t3','shrine');
  N('l1',126,52);N('l2',142,78);N('lighthouse',162,106);L('wheel','l1');L('l1','l2');L('l2','lighthouse');N('sandW',-28,95);N('sandE',55,94);L('beach','sandW');L('beach','sandE')}
export function route(a,b){const near=p=>{let k=0,d=1e9;nodes.forEach((n,i)=>{const q=(n.x-p.x)**2+(n.z-p.z)**2;if(q<d){d=q;k=i}});return k};const s=near(a),t=typeof b==='string'?nodes.findIndex(n=>n.n===b):near(b),D=nodes.map(()=>1e9),P=[],Q=new Set(nodes.keys());D[s]=0;while(Q.size){let u=-1;for(const q of Q)if(u<0||D[q]<D[u])u=q;Q.delete(u);if(u===t)break;for(const [v,w] of nodes[u].e)if(D[u]+w<D[v]){D[v]=D[u]+w;P[v]=u}}const r=[];for(let u=t;u!==undefined;u=P[u])r.unshift({x:nodes[u].x,z:nodes[u].z});return r}
function collectibles(){
  const mk=(k,L)=>L.forEach(([x,z])=>W.items.push({k,x,z,y:0,on:true,t:0}));const fl=[],shl=[];for(let i=0;i<200&&fl.length<22;i++){const x=R(-175,-78),z=R(-50,70);if(maskAt(x,z)<.1&&terrainY(x,z)>1.9&&!W.cols.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+.6))fl.push([x,z])}for(let i=0;i<200&&shl.length<18;i++){const x=R(-90,120),z=R(94,122),y=terrainY(x,z);if(y>.15&&y<1.5&&Math.abs(x-10)>4)shl.push([x,z])}mk('flower',fl);mk('shell',shl);
  mk('star',[[10,157],[-150,-97],[164,114],[-122,48],[62,-28],[-36,-8],[126,-8],[-8,-112],[-90,64],[55,100],[-75,-98],[20,-80]]);
  const geos={flower:()=>{const b=new Batch();b.tint('#4f9a48').geo(cyl6,0,0,0,.018,.34,.018);for(let i=0;i<6;i++){b.tint('#ff9ac0');const a=i*1.047;b.geo(sphL,Math.cos(a)*.085,.38,Math.sin(a)*.085,.07,.03,.07)}b.tint('#ffe070').geo(sph,0,.4,0,.05);return b},shell:()=>{const b=new Batch();for(let i=0;i<7;i++){b.tint(i%2?'#ffd9c8':'#fff4ea');const a=-1+i*.333;b.geo(sphL,Math.sin(a)*.1,.07+Math.cos(a)*.07,0,.045,.13,.05,0,0,-a)}return b},star:()=>{const b=new Batch();b.tint('#ffe27a');for(let i=0;i<5;i++){const a=i*1.2566;b.geo(new T.ConeGeometry(.11,.26,4).translate(0,.16,0),0,.9,0,1,1,.6,0,0,a)}b.tint('#fffbe0').geo(sph,0,.9,0,.12);return b}};
  for(const k in geos){const b=geos[k](),L=W.items.filter(i=>i.k===k);const tmp=b.build(k==='star'?mats.glow:mats.flat2,false);scene.remove(tmp);const im=new T.InstancedMesh(tmp.geometry,tmp.material,L.length);im.frustumCulled=false;scene.add(im);L.forEach((it,i)=>{it.y=groundY(it.x,it.z);it.im=im;it.i=i;setItem(it,0)})}}
const io=new T.Object3D();export function setItem(it,t){io.position.set(it.x,it.y+(it.k==='star'?Math.sin(t*2)*.1:0),it.z);io.rotation.set(it.k==='shell'?-.5:0,it.k==='star'?t*1.5:it.x,0);io.scale.setScalar(it.on?(it.k==='flower'?1.25:it.k==='shell'?1.3:1.2):0);io.updateMatrix();it.im.setMatrixAt(it.i,io.matrix);it.im.instanceMatrix.needsUpdate=true}
export async function buildWorld(step=async()=>{}){
  layout();paintMask();materials();mats.flat2=new T.MeshLambertMaterial({vertexColors:true});await step('Shaping the bay');
  buildGrid();terrain();await step('Raising the town');town();await step('Lighting lanterns');
  for(const k in zones){const z=zones[k];const m=z.build(mats[z.mat],z.mat!=='glow'&&z.mat!=='deco',z.mat!=='glow');if(m)m.name=k}
  waterInit();await step('Planting cherry trees');nature();grassInit();particles();glows();collectibles();buildGrid();W.mats=mats;await step('Waking the neighbours')}
export function updateWorld(t,dt,player){
  for(const a of W.anim)a(t,dt);mats.deco.emissiveIntensity=G.night*1.05;const nk=G.night;mats.glow.color.setScalar(.85+nk*.9);
  const u=W.petals.material.uniforms;u.uC.value.set(camera.position.x,camera.position.y+1,camera.position.z);const pk=Math.max(0,1-Math.max(0,Math.hypot(player.x+120,player.z-5)-60)/60);u.uK.value=.10+.9*pk;
  for(const it of W.items)if(it.k==='star'&&it.on&&Math.abs(it.x-player.x)<60)setItem(it,t);W.fwater.position.y=2.68+Math.sin(t*2)*.01;W.fwater.material.color.setRGB(.30,.68,.74).multiplyScalar(1-nk*.55)}
