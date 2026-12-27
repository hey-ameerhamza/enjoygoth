// VRM (VRoid, CC0 / free samples) -> compact mobile format. usage: node convert.mjs src.vrm outId [bodyToo]
import fs from 'fs';import sharp from 'sharp';import {MeshoptSimplifier as MS} from 'meshoptimizer';
await MS.ready;
const [,,src,id,mode='both']=process.argv;
const b=fs.readFileSync(src),n=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+n)),B=b.subarray(20+n+8);
const V=J.extensions.VRM;
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const cache={};
function acc(i){if(cache[i])return cache[i];const a=J.accessors[i],C=CT[a.componentType],c=NC[a.type],out=new C(a.count*c);
 if(a.bufferView!==undefined){const v=J.bufferViews[a.bufferView],st=v.byteStride||c*C.BYTES_PER_ELEMENT,o=(v.byteOffset||0)+(a.byteOffset||0);
  const dv=new DataView(B.buffer,B.byteOffset),g={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let k=0;k<a.count;k++)for(let q=0;q<c;q++)out[k*c+q]=dv[g](o+k*st+q*C.BYTES_PER_ELEMENT,true)}
 if(a.sparse){const s=a.sparse,iv=J.bufferViews[s.indices.bufferView],vv=J.bufferViews[s.values.bufferView],IC=CT[s.indices.componentType];
  const io=(iv.byteOffset||0)+(s.indices.byteOffset||0),vo=(vv.byteOffset||0)+(s.values.byteOffset||0);
  const I=new IC(B.buffer.slice(B.byteOffset+io,B.byteOffset+io+s.count*IC.BYTES_PER_ELEMENT)),W=new C(B.buffer.slice(B.byteOffset+vo,B.byteOffset+vo+s.count*c*C.BYTES_PER_ELEMENT));
  for(let k=0;k<s.count;k++)for(let q=0;q<c;q++)out[I[k]*c+q]=W[k*c+q]}
 return cache[i]=out}
const parent=[];J.nodes.forEach((d,i)=>d.children?.forEach(c=>parent[c]=i));
const wp=i=>{let p=[0,0,0];for(;i!==undefined;i=parent[i]){const t=J.nodes[i].translation||[0,0,0];p=[p[0]+t[0],p[1]+t[1],p[2]+t[2]]}return [-p[0],p[1],-p[2]]};
const H={};V.humanoid.humanBones.forEach(h=>H[h.bone]=h.node);
const headN=H.head;const under=(i,a)=>{for(;i!==undefined;i=parent[i])if(i===a)return true;return false};
const nm=J.nodes.map(d=>d.name);const eyeRe=/FaceEye/;
const isHairB=i=>i!==headN&&under(i,headN)&&!eyeRe.test(nm[i]);
const H2={};for(const k in H)H2[H[k]]=k;
// bones
const bodyB=[],hairB=[];
J.nodes.forEach((d,i)=>{if(!under(i,H.hips))return;isHairB(i)?hairB.push(i):bodyB.push(i)});
const mkBones=(list,head)=>{const idx=new Map(list.map((x,k)=>[x,k+(head?1:0)]));const arr=list.map(i=>({n:H2[i]||nm[i],p:idx.has(parent[i])?idx.get(parent[i]):(head?0:-1),w:wp(i).map(v=>+v.toFixed(5))}));
 if(head){const o=wp(headN);arr.forEach(x=>x.w=x.w.map((v,q)=>+(v-o[q]).toFixed(5)));arr.unshift({n:'head',p:-1,w:[0,0,0]});idx.set(headN,0)}return{arr,idx}};
const BB=mkBones(bodyB,false),HB=mkBones(hairB,true);
const springs={body:[],hair:[]};
for(const g of V.secondaryAnimation.boneGroups){if(/bust/i.test(g.comment))continue;for(const r of g.bones){const h=isHairB(r);const m=(h?HB:BB).idx;if(!m.has(r))continue;
 springs[h?'hair':'body'].push({b:m.get(r),s:g.stiffiness,g:g.gravityPower,d:g.dragForce,r:g.hitRadius})}}
const cols=V.secondaryAnimation.colliderGroups.flatMap(g=>BB.idx.has(g.node)?g.colliders.map(c=>({b:BB.idx.get(g.node),o:[c.offset.x,c.offset.y,c.offset.z].map((v,i)=>+((i==0?-1:1)*v).toFixed(4)),r:+c.radius.toFixed(4)})):[]);
// VRM0 collider offsets have z flipped vs glTF -> after 180 turn: (-x,y,z)
const part=m=>/Mouth/.test(m)?7:/EyeWhite|Highlight/.test(m)?6:/Iris/.test(m)?3:/Brow|lash|line/i.test(m)?4:/Shoes/.test(m)?2:/HAIR/i.test(m)?5:/SKIN/.test(m)?0:1;
const presets=['a','i','u','e','o','blink','blink_l','blink_r','angry','fun','joy','sorrow','surprised'];
const morph=presets.map(p=>{const g=V.blendShapeMaster.blendShapeGroups.find(g=>g.presetName===p||g.name.toLowerCase()===p);return g?g.binds.map(x=>x.index):[]});
async function img(mi){const t=J.materials[mi].pbrMetallicRoughness.baseColorTexture;const im=J.images[J.textures[t.index].source],v=J.bufferViews[im.bufferView];return B.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
async function build(meshes,file,bones,atlasFn,q,lo,hi,extra=[]){
 const prims=[];for(const me of meshes)for(const p of me.primitives){const m=J.materials[p.material].name;if(/EyeExtra/.test(m)||(/HairBack/.test(m)))continue;prims.push({p,mi:p.material,m,part:part(m),skin:J.skins[J.nodes.find(d=>d.mesh===J.meshes.indexOf(me)).skin]})}
 for(const me of extra)for(const p of me.primitives){const m=J.materials[p.material].name;if(/HairBack/.test(m))prims.push({p,mi:p.material,m,part:5,skin:J.skins[J.nodes.find(d=>d.mesh===J.meshes.indexOf(me)).skin]})}
 const ord={0:0,1:3,2:3,5:1,7:.1,6:.2,4:.5,3:.3};const o=x=>/Highlight/.test(x.m)?.6:/Brow/.test(x.m)?.4:ord[x.part];prims.sort((a,c)=>o(a)-o(c));
 const mats=[...new Set(prims.map(x=>x.mi))];const {W,H:HH,rect}=atlasFn(mats.map(m=>J.materials[m].name));
 const comps=[],avg={},raws=[];
 for(let k=0;k<mats.length;k++){const r=rect[k];const nme=J.materials[mats[k]].name;let im=sharp(await img(mats[k])).resize(r[2],r[3],{fit:'fill'}).ensureAlpha();
  let raw=new Uint8ClampedArray(await im.raw().toBuffer());const mp=V.materialProperties.find(m=>m.name===J.materials[mats[k]].name),cf=(mp?.vectorProperties?._Color||[1,1,1,1]);if(cf[0]<.99||cf[1]<.99||cf[2]<.99){console.log('tint',id,J.materials[mats[k]].name,cf.map(v=>v.toFixed(2)).join());for(let i=0;i<raw.length;i+=4)for(let c=0;c<3;c++)raw[i+c]*=cf[c]}const op=J.materials[mats[k]].alphaMode==='OPAQUE';let s=0,c=0;
  for(let i=0;i<raw.length;i+=4){if(op)raw[i+3]=255;if(raw[i+3]>128){s+=(.3*raw[i]+.59*raw[i+1]+.11*raw[i+2])/255;c++}}
  if(/HairBack/.test(nme)&&avg[5]){const t=avg[5][0]/avg[5][1],m0=s/Math.max(1,c),g=t/Math.max(.02,m0);for(let i=0;i<raw.length;i+=4){raw[i+3]=255;for(let q=0;q<3;q++)raw[i+q]=Math.min(255,raw[i+q]*g)}console.log('hairback',id,m0.toFixed(2),'->',t.toFixed(2))}const pt=part(nme);avg[pt]=avg[pt]||[0,0];avg[pt][0]+=s;avg[pt][1]+=c;
  raws.push([raw,r]);comps.push({input:Buffer.from(raw.buffer),raw:{width:r[2],height:r[3],channels:4},left:r[0],top:r[1]})}
 await sharp({create:{width:W,height:HH,channels:4,background:{r:128,g:128,b:128,alpha:0}}}).composite(comps).webp({quality:q,alphaQuality:90,exact:true}).toFile(`assets/${file}.webp`);
 const vmap=new Map(),P=[],N=[],U=[],JI=[],WT=[],PT=[],I=[],MO=morph.map(()=>[]);let uvbad=0;
 for(const x of prims){const {p}=x,A=p.attributes,pos=acc(A.POSITION),nor=acc(A.NORMAL),uv=acc(A.TEXCOORD_0),jt=acc(A.JOINTS_0),w=acc(A.WEIGHTS_0),ix=acc(p.indices),r=rect[mats.indexOf(x.mi)];
  const mt=morph.map(l=>l.map(t=>p.targets&&p.targets[t]&&acc(p.targets[t].POSITION)));
  for(let ii=0;ii<ix.length;ii++){const i=ix[ii],t0=ii-ii%3,T3=[ix[t0],ix[t0+1],ix[t0+2]],fu=Math.floor(Math.min(...T3.map(k=>uv[k*2]))+.002),fv=Math.floor(Math.min(...T3.map(k=>uv[k*2+1]))+.002);let mk='';for(const l of mt)for(const t of l)if(t)mk+=t[i*3].toFixed(4)+t[i*3+1].toFixed(4);
   const jn=[0,1,2,3].map(q=>{const nd=x.skin.joints[jt[i*4+q]];return bones.idx.has(nd)?bones.idx.get(nd):0});
   const u=uv[i*2]-fu,v=uv[i*2+1]-fv;if(u<-.01||u>1.01||v<-.01||v>1.01)uvbad++;const e=.5;
   const uu=(r[0]+e+Math.min(1,Math.max(0,u))*(r[2]-2*e))/W,vv=(r[1]+e+Math.min(1,Math.max(0,v))*(r[3]-2*e))/HH;
   const key=[pos[i*3].toFixed(5),pos[i*3+1].toFixed(5),pos[i*3+2].toFixed(5),nor[i*3].toFixed(1),nor[i*3+1].toFixed(1),nor[i*3+2].toFixed(1),uu.toFixed(4),vv.toFixed(4),x.part,mk].join();
   let id=vmap.get(key);if(id===undefined){id=P.length/3;vmap.set(key,id);const off=bones===HB?wp(headN):[0,0,0];
    P.push(-pos[i*3]-off[0],pos[i*3+1]-off[1],-pos[i*3+2]-off[2]);N.push(-nor[i*3],nor[i*3+1],-nor[i*3+2]);U.push(uu,vv);
    let ws=[0,1,2,3].map(q=>w[i*4+q]);const sm=ws.reduce((a,c)=>a+c)||1;ws=ws.map(z=>Math.round(z/sm*255));ws[0]+=255-ws.reduce((a,c)=>a+c);JI.push(...jn);WT.push(...ws.map(z=>Math.max(0,z)));PT.push(x.part);
    mt.forEach((l,q)=>{let d=[0,0,0];for(const t of l)if(t)for(let c=0;c<3;c++)d[c]+=t[i*3+c];MO[q].push(-d[0],d[1],-d[2])})}
   I.push(id)}}
 const nv=P.length/3,fp=new Float32Array(P);let I0=new Uint32Array(I);const attr=new Float32Array(nv*5);for(let i=0;i<nv;i++){attr.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2],U[i*2+1]],i*5)}
 const simp=(t,e)=>MS.simplifyWithAttributes(I0,fp,3,attr,5,[.3,.3,.3,1.5,1.5],null,Math.floor(I0.length*t/3)*3,e,[])[0];
 const Ihi=hi<1?simp(hi,.02):I0,Ilo=simp(lo,.15);
 // compact verts used by hi
 const rm=new Int32Array(nv).fill(-1);const ordv=[];for(const l of [Ihi,Ilo])for(const i of l)if(rm[i]<0){rm[i]=ordv.length;ordv.push(i)}
 const m=ordv.length,ext=Math.max(...P.map(Math.abs));let mext=1e-6;for(const a of MO)for(const v of a)mext=Math.max(mext,Math.abs(v));
 const hasM=meshes.some(x=>x.primitives[0].targets);
 const bufs=[],lay={};let off=0;const add=(k,T,a)=>{const t=T.from(a);const u=Buffer.from(t.buffer);const pad=(4-u.length%4)%4;lay[k]=[off,t.length,T.name];bufs.push(u,Buffer.alloc(pad));off+=u.length+pad};
 const pick=(a,c,f)=>ordv.flatMap(i=>Array.from({length:c},(_,q)=>f(a[i*c+q])));
 add('pos',Int16Array,pick(P,3,v=>Math.round(v/ext*32767)));add('nor',Int8Array,pick(N,3,v=>Math.round(v*127)));add('uv',Uint16Array,pick(U,2,v=>Math.round(v*65535)));
 add('ji',Uint8Array,pick(JI,4,v=>v));add('jw',Uint8Array,pick(WT,4,v=>v));add('part',Uint8Array,pick(PT,1,v=>v));
 add('ihi',Uint16Array,[...Ihi].map(i=>rm[i]));add('ilo',Uint16Array,[...Ilo].map(i=>rm[i]));
 if(hasM)MO.forEach((a,k)=>add('m'+k,Int16Array,pick(a,3,v=>Math.round(v/mext*32767))));
 const acl={};for(let i=0;i<nv;i++){const X=U[i*2]*W,Y=U[i*2+1]*HH;for(const [raw,r] of raws)if(X>=r[0]&&X<r[0]+r[2]&&Y>=r[1]&&Y<r[1]+r[3]){const o=((Math.floor(Y-r[1]))*r[2]+Math.floor(X-r[0]))*4;if(raw[o+3]<128)continue;(acl[PT[i]]=acl[PT[i]]||[]).push((.3*raw[o]+.59*raw[o+1]+.11*raw[o+2])/255)}}
 const lum={};for(const k in acl){acl[k].sort((a,b)=>a-b);lum[k]=+Math.max(.04,acl[k][Math.floor(acl[k].length*.62)]).toFixed(3)}
 const h=wp(headN);const le=wp(H.leftEye);
 console.log(id,file,'verts',nv,'->',m,'tri',I.length/3,Ihi.length/3,Ilo.length/3,'uvbad',uvbad,'mats',mats.map(k=>J.materials[k].name.slice(7)).join(' '));
 return {lay,ext,mext:hasM?mext:0,lum,buf:Buffer.concat(bufs)}}
function writeFile(name,json,parts){let off=0;const bs=[];for(const k in parts){const p=parts[k];json[k]={lay:p.lay,ext:p.ext,mext:p.mext,lum:p.lum,off};bs.push(p.buf);off+=p.buf.length}
 // standard GLB container: JSON chunk extras + BIN chunk
 let js=Buffer.from(JSON.stringify({asset:{version:'2.0'},buffers:[{byteLength:off}],extras:json}));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(bs);const hd=Buffer.alloc(12);hd.write('glTF');hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+js.length+bin.length,8);
 const c1=Buffer.alloc(8);c1.writeUInt32LE(js.length,0);c1.writeUInt32LE(0x4E4F534A,4);const c2=Buffer.alloc(8);c2.writeUInt32LE(bin.length,0);c2.writeUInt32LE(0x004E4942,4);fs.writeFileSync('assets/'+name,Buffer.concat([hd,c1,js,c2,bin]))}
const M=k=>J.meshes.filter(m=>m.name.startsWith(k));
const rel=(a,o)=>a.map((v,i)=>+(v-o[i]).toFixed(5));const eye=rel(wp(H.leftEye),wp(headN));
if(mode!=='hair'){
 const face=await build(M('Face'),'face_'+id,BB,names=>{const right=[[1024,0],[1536,0],[1024,256],[1536,256],[1024,512],[1536,512],[1024,768],[1536,768]];let k=0;return{W:2048,H:1024,rect:names.map(x=>/Face_00_SKIN/.test(x)?[0,0,1024,1024]:[...right[k++],512,256])}},90,.35,1);
 const body=await build(M('Body'),'body_'+id,BB,names=>{const big=[[0,0],[1024,0],[0,1024]],sm=[[1024,1024],[1536,1024],[1024,1536],[1536,1536]];let a=0,c=0;return{W:2048,H:2048,rect:names.map(x=>/SKIN|Tops|Onepiece|Bottoms/.test(x)&&a<3?[...big[a++],1024,1024]:[...sm[c++],512,512])}},90,.25,.8);
 writeFile(`char_${id}.glb`,{id,bones:BB.arr,springs:springs.body,cols,eye},{face,body})}
const hair=await build(M('Hair'),'hair_'+id,HB,names=>{const g=names.length<=2?[512,1024]:names.length<=4?[512,512]:[341,512];const c=Math.floor(1024/g[0]);return{W:1024,H:1024,rect:names.map((x,i)=>[(i%c)*g[0],Math.floor(i/c)*g[1],...g])}},90,.14,.55,M('Body'));
writeFile(`hair_${id}.glb`,{id,bones:HB.arr,springs:springs.hair,eye},{hair});
