// Procedural soundtrack, ambience and effects (Web Audio, no files)
import {G} from './gfx.js';
let ac,master,mus,sfx,amb,rev,noise,seaG,windG,next=0,step=0;export const vol={music:.6,sfx:.8};export const beat={bpm:88,t0:0,mode:'day'};
const mtof=m=>440*2**((m-69)/12);
export function initAudio(){if(ac){ac.resume();return}try{ac=new (window.AudioContext||webkitAudioContext)()}catch{return}
  master=ac.createDynamicsCompressor();master.connect(ac.destination);mus=ac.createGain();sfx=ac.createGain();amb=ac.createGain();rev=ac.createConvolver();
  const L=ac.sampleRate*1.8,b=ac.createBuffer(2,L,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*(1-i/L)**3}rev.buffer=b;const rg=ac.createGain();rg.gain.value=.28;rev.connect(rg);rg.connect(master);for(const g of [mus,sfx,amb])g.connect(master);mus.connect(rev);
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=noise.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*9}
  const loop=(f)=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=f;const g=ac.createGain();g.gain.value=0;s.connect(q);q.connect(g);g.connect(amb);s.start();return g};seaG=loop(700);windG=loop(320);setVol();next=ac.currentTime+.1;beat.t0=next;setInterval(sched,60);
  document.addEventListener('visibilitychange',()=>document.hidden?ac.suspend():ac.resume())}
export function setVol(){if(!ac)return;mus.gain.value=vol.music*.5;sfx.gain.value=vol.sfx*.8;amb.gain.value=vol.sfx*.7}
function tone(f,t,d,v,type='sine',out=sfx,a=.006,det=0){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o.detune.value=det;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.03);return o}
function hit(t,f,d,v,out=sfx,type='bandpass'){const s=ac.createBufferSource();s.buffer=noise;const q=ac.createBiquadFilter();q.type=type;q.frequency.value=f;const g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(q);q.connect(g);g.connect(out);s.start(t,Math.random()*2,d+.05)}
const PROG={day:[[60,64,67,71],[57,60,64,67],[65,69,72,76],[55,59,62,65]],night:[[57,60,64,71],[53,57,60,64],[60,64,67,74],[55,59,64,66]],love:[[65,69,72,76],[64,67,71,74],[62,65,69,72],[60,64,67,74]],dance:[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,67]]};
const PEN=[0,2,4,7,9];
export function setMode(m,bpm){if(beat.mode===m)return;beat.mode=m;beat.bpm=bpm||(m==='dance'?118:m==='love'?72:m==='night'?78:88);if(ac){next=ac.currentTime+.12;step=0;beat.t0=next}}
export const songTime=()=>ac?ac.currentTime-beat.t0:0;
function sched(){if(!ac||ac.state!=='running')return;const s16=60/beat.bpm/4;if(next<ac.currentTime-.5)next=ac.currentTime+.05;while(next<ac.currentTime+.22){const bar=Math.floor(step/16),s=step%16,m=beat.mode,ch=PROG[m][bar%4],sw=s%2&&m!=='dance'?s16*.16:0,t=next+sw;
  if(s===0){for(const n of ch){tone(mtof(n),t,s16*15,.042,'triangle',mus,.25);tone(mtof(n)+.6,t,s16*15,.022,'sawtooth',lp(),.4)}}
  if(s===0||s===(m==='dance'?6:10))tone(mtof(ch[0]-24),t,s16*(m==='dance'?2:6),.20,'triangle',mus,.01);
  if(m==='dance'){if(s%4===0){const o=tone(120,t,.22,.5,'sine',mus,.002);o.frequency.exponentialRampToValueAtTime(42,t+.14)}if(s%8===4)hit(t,1900,.14,.5,mus);if(s%2===0)hit(t,8000,.04,.22,mus,'highpass');if(s%4===2)for(const n of ch.slice(1))tone(mtof(n+12),t,.14,.05,'square',lp())}
  else if(m!=='love'&&bar%8>=2){if(s===0||s===7)tone(66,t,.14,.24,'sine',mus,.002);if(s===4||s===12)hit(t,1700,.09,.16,mus);if(s%2===0)hit(t,7000,.03,.05,mus,'highpass')}
  const dens=m==='dance'?.5:m==='love'?.36:.30;if(s%2===0&&Math.random()<dens){const n=60+12+PEN[Math.floor(Math.random()*5)]+(Math.random()<.3?12:0)-(m==='night'||m==='love'?0:0);tone(mtof(n),t,1.1,.075,'sine',mus,.004);tone(mtof(n)*2,t,.5,.02,'sine',mus,.004)}
  if(m!=='dance'&&s%4===2)tone(mtof(ch[(s/2|0)%4]+12),t,.7,.035,'triangle',mus);step++;next+=s16}}
let _lp;function lp(){if(!_lp){_lp=ac.createBiquadFilter();_lp.type='lowpass';_lp.frequency.value=900;_lp.connect(mus)}return _lp}
export const S={
  tap(){if(ac)tone(880,ac.currentTime,.07,.10,'sine')},ok(){if(!ac)return;const t=ac.currentTime;tone(660,t,.12,.12);tone(990,t+.06,.18,.12)},back(){if(ac)tone(440,ac.currentTime,.1,.1)},
  heart(){if(!ac)return;const t=ac.currentTime;[76,79,83,88].forEach((n,i)=>tone(mtof(n),t+i*.08,.6,.10))},pick(){if(!ac)return;const t=ac.currentTime;[84,88,91].forEach((n,i)=>tone(mtof(n),t+i*.055,.35,.10))},
  quest(){if(!ac)return;const t=ac.currentTime;[72,76,79,84,88].forEach((n,i)=>tone(mtof(n),t+i*.09,.8,.11,'triangle'))},coin(){if(!ac)return;const t=ac.currentTime;tone(1320,t,.08,.1,'square');tone(1760,t+.07,.2,.08,'square')},
  shut(){if(!ac)return;const t=ac.currentTime;hit(t,3200,.05,.9);hit(t+.07,2400,.05,.7)},splash(){if(ac)hit(ac.currentTime,900,.5,1.2)},jump(){if(ac){const o=tone(300,ac.currentTime,.16,.07);o.frequency.linearRampToValueAtTime(560,ac.currentTime+.14)}},
  step(k){if(ac)hit(ac.currentTime,k==='wood'?420:k==='sand'?1300:k==='grass'?1900:850,k==='sand'?.11:.07,k==='wood'?.55:.3)},
  blip(p){if(ac)tone(330*p*(1+Math.random()*.22),ac.currentTime,.055,.05,'triangle')},good(){if(ac)tone(1175,ac.currentTime,.12,.13,'triangle')},miss(){if(ac)tone(150,ac.currentTime,.12,.12,'sawtooth')},reel(){if(ac)hit(ac.currentTime,2600,.025,.4)}};
let bt=2;export function ambience(dt,sea,grass){if(!ac)return;const t=ac.currentTime;seaG.gain.setTargetAtTime(sea*(.30+.18*Math.sin(G.t*.75)),t,.4);windG.gain.setTargetAtTime(.10,t,1);
  if((bt-=dt)<0){bt=1.5+Math.random()*5;if(G.night<.4&&grass){const f=2300+Math.random()*1700,n=2+Math.random()*4|0;for(let i=0;i<n;i++){const o=tone(f,t+i*.13,.1,.018);o.frequency.linearRampToValueAtTime(f*(1.1+Math.random()*.25),t+i*.13+.08)}}else if(G.night>.6){for(let i=0;i<5;i++)tone(4300,t+i*.06,.04,.010)}}}
