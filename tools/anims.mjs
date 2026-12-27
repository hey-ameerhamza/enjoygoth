// Quaternius Universal Animation Library (CC0) -> normalized humanoid T-pose deltas
import fs from 'fs';import * as T from 'three';
const D=process.argv[2];const J=JSON.parse(fs.readFileSync(D+'/AnimationLibrary_Godot_Standard.gltf')),B=fs.readFileSync(D+'/AnimationLibrary_Godot_Standard.bin');
const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],c={SCALAR:1,VEC3:3,VEC4:4}[a.type];const o=(v.byteOffset||0)+(a.byteOffset||0);return new Float32Array(B.buffer.slice(B.byteOffset+o,B.byteOffset+o+a.count*c*4))};
const par=[];J.nodes.forEach((d,i)=>d.children?.forEach(c=>par[c]=i));
const map={'DEF-hips':'hips','DEF-spine.001':'spine','DEF-spine.002':'chest','DEF-spine.003':'upperChest','DEF-neck':'neck','DEF-head':'head'};
for(const [s,S] of [['L','left'],['R','right']]){Object.assign(map,{['DEF-shoulder.'+s]:S+'Shoulder',['DEF-upper_arm.'+s]:S+'UpperArm',['DEF-forearm.'+s]:S+'LowerArm',['DEF-hand.'+s]:S+'Hand',['DEF-thigh.'+s]:S+'UpperLeg',['DEF-shin.'+s]:S+'LowerLeg',['DEF-foot.'+s]:S+'Foot',['DEF-toe.'+s]:S+'Toes'});
 for(const [f,F] of [['f_index','Index'],['f_middle','Middle'],['f_ring','Ring'],['f_pinky','Little'],['thumb','Thumb']])['01','02','03'].forEach((n,i)=>map[`DEF-${f}.${n}.${s}`]=S+F+['Proximal','Intermediate','Distal'][i])}
const nodes=J.nodes.map(d=>{const o=new T.Object3D();if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);return o});
par.forEach((p,i)=>nodes[p].add(nodes[i]));const top=nodes.filter(o=>!o.parent);
const by={};J.nodes.forEach((d,i)=>by[d.name]=nodes[i]);
function pose(a,t){for(const c of a.channels){const s=a.samplers[c.sampler],T0=acc2(s.input),V=acc2(s.output),o=nodes[c.target.node];let i=0;while(i<T0.length-2&&T0[i+1]<=t)i++;const j=Math.min(i+1,T0.length-1),f=s.interpolation==='STEP'||i===j?0:Math.min(1,Math.max(0,(t-T0[i])/(T0[j]-T0[i])));
 if(c.target.path==='rotation'){o.quaternion.fromArray(V,i*4).slerp(new T.Quaternion().fromArray(V,j*4),f)}else if(c.target.path==='translation')o.position.fromArray(V,i*3).lerp(new T.Vector3().fromArray(V,j*3),f)}top.forEach(o=>o.updateMatrixWorld(true))}
const ac={};const acc2=i=>ac[i]||(ac[i]=acc(i));
const A=n=>J.animations.find(a=>a.name===n);
const names=Object.keys(map);const wq=n=>by[n].getWorldQuaternion(new T.Quaternion());const wpos=n=>by[n].getWorldPosition(new T.Vector3());
pose(A('A_TPose'),0);
for(const s of ['L','R']){console.log('arm',s,wpos('DEF-forearm.'+s).sub(wpos('DEF-upper_arm.'+s)).normalize().toArray().map(v=>v.toFixed(2)),'fore',wpos('DEF-hand.'+s).sub(wpos('DEF-forearm.'+s)).normalize().toArray().map(v=>v.toFixed(2)),'leg',wpos('DEF-shin.'+s).sub(wpos('DEF-thigh.'+s)).normalize().toArray().map(v=>v.toFixed(2)),'toe',wpos('DEF-toe.'+s).sub(wpos('DEF-foot.'+s)).normalize().toArray().map(v=>v.toFixed(2)))}
const fingerAng=wpos('DEF-f_middle.02.L').sub(wpos('DEF-f_middle.01.L')).normalize().toArray();console.log('finger',fingerAng);
// aim-correct the reference so limbs are an exact T pose
const rest={};names.forEach(n=>rest[n]=wq(n));
const fix=(n,child,dir)=>{const d=wpos(child).sub(wpos(n)).normalize();return new T.Quaternion().setFromUnitVectors(d,new T.Vector3(...dir))};
const corr={};for(const [s,x] of [['L',1],['R',-1]]){for(const [a,c] of [['upper_arm','forearm'],['forearm','hand']])corr[`DEF-${a}.${s}`]=fix(`DEF-${a}.${s}`,`DEF-${c}.${s}`,[x,0,0]);corr['DEF-hand.'+s]=fix('DEF-hand.'+s,'DEF-f_middle.01.'+s,[x,0,0]);
 for(const f of ['f_index','f_middle','f_ring','f_pinky']){corr[`DEF-${f}.01.${s}`]=fix(`DEF-${f}.01.${s}`,`DEF-${f}.02.${s}`,[x,0,0]);corr[`DEF-${f}.02.${s}`]=corr[`DEF-${f}.03.${s}`]=fix(`DEF-${f}.02.${s}`,`DEF-${f}.03.${s}`,[x,0,0])}
 for(const [a,c] of [['thigh','shin'],['shin','foot']])corr[`DEF-${a}.${s}`]=fix(`DEF-${a}.${s}`,`DEF-${c}.${s}`,[0,-1,0])}
for(const n in corr)rest[n].premultiply(corr[n]);
const hip0=wpos('DEF-hips').y;console.log('hips',hip0);
const out={clips:{},bones:names.map(n=>map[n])};const data=[];let off=0;
const want={idle:'Idle_Loop',talk:'Idle_Talking_Loop',walk:'Walk_Loop',walkf:'Walk_Formal_Loop',jog:'Jog_Fwd_Loop',sprint:'Sprint_Loop',dance:'Dance_Loop',sit:'Sitting_Idle_Loop',sittalk:'Sitting_Talking_Loop',sitin:'Sitting_Enter',sitout:'Sitting_Exit',jump:'Jump_Start',fall:'Jump_Loop',land:'Jump_Land',interact:'Interact',pickup:'PickUp_Table',swim:'Swim_Fwd_Loop',swimidle:'Swim_Idle_Loop'};
const vp=names.map(n=>{let p=par[J.nodes.findIndex(d=>d.name===n)];while(p!==undefined&&!map[J.nodes[p].name])p=par[p];return p===undefined?-1:names.indexOf(J.nodes[p].name)});
for(const k in want){const a=A(want[k]);const dur=Math.max(...a.samplers.map(s=>J.accessors[s.input].max[0]));const fps=24,F=Math.max(2,Math.round(dur*fps)+1);const q=new Int16Array(F*names.length*4),h=new Int16Array(F*3);const prev=names.map(()=>null);
 for(let f=0;f<F;f++){pose(a,dur*f/(F-1));const W=names.map(n=>wq(n).multiply(rest[n].clone().invert()));
  W.forEach((w,i)=>{const l=vp[i]<0?w.clone():W[vp[i]].clone().invert().multiply(w);l.normalize();if(prev[i]&&prev[i].dot(l)<0)l.set(-l.x,-l.y,-l.z,-l.w);prev[i]=l;[l.x,l.y,l.z,l.w].forEach((v,c)=>q[(i*F+f)*4+c]=Math.round(v*32767))});
  const p=wpos('DEF-hips');[p.x/hip0,p.y/hip0,p.z/hip0].forEach((v,c)=>h[f*3+c]=Math.round(v*16000))}
 out.clips[k]={dur:+dur.toFixed(3),F,q:off,h:off+q.length};off+=q.length+h.length;data.push(Buffer.from(q.buffer),Buffer.from(h.buffer))}
let js=Buffer.from(JSON.stringify({asset:{version:'2.0'},extras:out}));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat([...data,Buffer.alloc((off*2)%4)]);const hd=Buffer.alloc(12);hd.write('glTF');hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+js.length+bin.length,8);const c1=Buffer.alloc(8),c2=Buffer.alloc(8);c1.writeUInt32LE(js.length,0);c1.writeUInt32LE(0x4E4F534A,4);c2.writeUInt32LE(bin.length,0);c2.writeUInt32LE(0x004E4942,4);
fs.writeFileSync('assets/anims.glb',Buffer.concat([hd,c1,js,c2,bin]));console.log('anims',bin.length);
