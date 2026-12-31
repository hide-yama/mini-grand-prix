// Everything you hear from the cars is synthesised sample by sample in one AudioWorklet.
import {LS,clamp} from './core.js';
const WK=`
const N=4;
class E extends AudioWorkletProcessor{constructor(){super();this.s=[];for(let i=0;i<N;i++)this.s.push({ph:0,rpm:900,th:0,g:0,pan:0,cyl:3,bo:0,lp:0,l2:0,d1:new Float32Array(4096),d2:new Float32Array(4096),n:0,am:new Float32Array(8).fill(1),last:-1,pop:0,hp:0,t:{rpm:900,th:0,g:0,pan:0,cyl:3,bo:0,cut:0}});
 this.e={sq:0,v:0,off:0,rain:0,wet:0,hit:0,bov:0,scr:0,ins:0};this.c={sq:0,v:0,off:0,rain:0,wet:0,hit:0,bov:0,scr:0,ins:0};this.f=new Float32Array(48);this.ph=[0,0,0,0];this.tp=0;this.port.onmessage=m=>{const d=m.data;for(let i=0;i<N;i++)if(d.s[i])Object.assign(this.s[i].t,d.s[i]);Object.assign(this.e,d.e);if(d.e.hit)this.c.hit=Math.max(this.c.hit,d.e.hit);if(d.e.bov)this.c.bov=d.e.bov;};this.sd=1;}
 rnd(){this.sd=(this.sd*16807)%2147483647;return this.sd/1073741823.5-1;}
 bp(k,x,f,q){const s=this.f,w=2*Math.sin(Math.PI*Math.min(f,sampleRate*.2)/sampleRate);const hp=x-s[k]-q*s[k+1];s[k+1]+=w*hp;s[k]+=w*s[k+1];return s[k+1];}
 process(_,out){const L=out[0][0],R=out[0][1]||L,n=L.length,sr=sampleRate,c=this.c,e=this.e;const k=.0025;
  for(let i=0;i<n;i++){let l=0,r=0;
   for(let q=0;q<N;q++){const s=this.s[q],t=s.t;s.rpm+=(t.rpm-s.rpm)*.0018;s.th+=(t.th-s.th)*.003;s.g+=(t.g-s.g)*.001;s.pan+=(t.pan-s.pan)*.001;s.bo+=(t.bo-s.bo)*.001;if(s.g<.0006)continue;const cy=t.cyl;s.ph+=s.rpm/120/sr;if(s.ph>=1)s.ph-=1;let x=0;const fr=s.ph*cy,id=fr|0;
     if(id!==s.last){s.last=id;s.am[id]=.86+.28*Math.abs(this.rnd())*(1.1-.5*s.th);if(s.th<.05&&s.rpm>3400&&this.rnd()>.72)s.pop=1.6;}
     const load=.30+.70*s.th;for(let a=0;a<2;a++){const idx=(id-a+cy)%cy;const p=fr-id+a;const dur=p/(cy)*120/s.rpm;const kk=230+s.rpm*.055;x+=s.am[idx]*Math.exp(-dur*kk)*(Math.sin(dur*6.283*(92+cy*9))*1.0+Math.sin(dur*6.283*(215+s.rpm*.012))*.62*load+Math.sin(dur*6.283*(470+s.rpm*.03))*.30*load);}
     x*=load;const ns=this.rnd();s.pop*=.9985;x+=ns*s.pop*.55*(s.pop>.02?1:0);
     // exhaust & intake pipes as delay lines
     const w=s.n=(s.n+1)&4095;const y1=s.d1[(w-(sr*.0061|0)+4096)&4095],y2=s.d2[(w-(sr*.0027|0)+4096)&4095];s.d1[w]=x+y1*-.46;s.d2[w]=x*.6+ns*.05*s.th*(s.rpm/6000)+y2*.52;let y=x*.55+y1*.55+y2*.34*(.4+.6*s.th);
     y+=Math.sin(s.ph*6.283*cy)*.30*load+Math.sin(s.ph*6.283*cy*.5+1.)*.16+Math.sin(s.ph*6.283*cy*2.)*.10*s.rpm/6000;
     const co=.10+.30*s.th+.26*s.rpm/7000;s.lp+=(y-s.lp)*co*(48000/sr);s.l2+=(s.lp-s.l2)*Math.min(.95,co*1.5);y=s.l2;s.hp+=(y-s.hp)*.0045;y-=s.hp;
     // valve train / intake hiss and turbo
     y+=ns*(.006+.028*s.th)*(s.rpm/6500)*(.6+.4*Math.sin(s.ph*6.283*cy));if(q===0&&s.bo>.02){this.tp+=(1500+s.bo*5200+s.rpm*.35)/sr;if(this.tp>1)this.tp-=1;y+=Math.sin(this.tp*6.283)*.012*s.bo*s.bo+this.bp(40,ns,2600+s.bo*2600,.35)*.018*s.bo;}
     y=Math.tanh(y*1.45)*s.g*(.55+.35*s.rpm/6500+.18*s.th);l+=y*Math.min(1,1-s.pan);r+=y*Math.min(1,1+s.pan);}
   for(const m of['sq','v','off','rain','wet','scr','ins'])c[m]+=(e[m]-c[m])*k*.5;c.hit*=.99975;c.bov*=.99985;
   const a=this.rnd(),b=this.rnd();const v=c.v,vv=Math.min(1,v/55);
   // tyres: roar, squeal, gravel, water
   const roar=this.bp(0,a,95+v*3.2,.9)*.34*vv+this.bp(2,b,420+v*5,.7)*.085*vv*(1+c.wet);
   const wob=1+.04*Math.sin((this.ph[0]+=6.283*5.3/sr))+.03*this.f[30];this.f[30]+=(a-this.f[30])*.002;const sq=c.sq*c.sq*(1-.75*c.wet);let s1=0;if(sq>.002){s1=this.bp(4,a,760*wob+120*c.sq,.045)*.052+this.bp(6,b,1015*wob+90*c.sq,.05)*.034+this.bp(8,a,1530*wob,.08)*.014;s1*=sq*1.7;}
   const gr=c.off*Math.min(1,v/12)*(this.bp(10,a*(this.rnd()>.55?1.6:.2),900,.8)*.30+this.bp(12,b,180,.8)*.45);
   const spl=c.wet*vv*(this.bp(14,b,3300,.9)*.16);
   const wn=this.bp(16,a,500+v*13,.8)*.17*vv*vv*(1-.55*c.ins)+this.bp(18,b,2400,.9)*.03*vv*vv;
   const rn=c.rain*(this.bp(20,b,5200,.9)*.05+(this.rnd()>.9992?this.rnd()*.12:0));
   const ht=c.hit>.003?(this.bp(22,a,120,.25)*1.5+this.bp(24,b,900,.4)*.5)*c.hit*c.hit:0;const bv=c.bov>.01?this.bp(26,b,2900+1500*c.bov,.4)*.12*c.bov:0;const sc=c.scr*this.bp(28,a,2100,.25)*.22;
   const m=roar+s1+gr+spl+wn+rn+ht+bv+sc;l+=m+rn*.3*a;r+=m-rn*.3*a;L[i]=Math.tanh(l*.95);R[i]=Math.tanh(r*.95);}
  return true;}}
registerProcessor('eng',E);`;
export class Sound{constructor(){this.on=LS.gt_snd!=='0';this.mv=+(LS.gt_mus??.5);this.bufs={};}
 async start(){if(this.x){this.x.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const x=this.x=new A({latencyHint:'interactive'});x.resume();this.master=x.createGain();this.master.gain.value=this.on?1:0;const lim=x.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=6;this.master.connect(lim);lim.connect(x.destination);
  this.car=x.createGain();this.car.gain.value=0;this.car.connect(this.master);this.mus=x.createGain();this.mus.gain.value=0;this.mus.connect(this.master);
  const len=x.sampleRate*1.7|0,ir=x.createBuffer(2,len,x.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)*(i<400?i/400:1);}this.rev=x.createConvolver();this.rev.buffer=ir;this.rg=x.createGain();this.rg.gain.value=0;this.car.connect(this.rg);this.rg.connect(this.rev);this.rev.connect(this.master);
  try{const u=URL.createObjectURL(new Blob([WK],{type:'text/javascript'}));await x.audioWorklet.addModule(u);this.n=new AudioWorkletNode(x,'eng',{numberOfInputs:0,outputChannelCount:[2]});this.n.connect(this.car);}
  catch(e){console.warn('worklet unavailable, using fallback',e.message);try{let P;new Function('AudioWorkletProcessor','registerProcessor','sampleRate',WK)(class{constructor(){this.port={};}},(n,c)=>{P=c;},x.sampleRate);const p=new P(),s=x.createScriptProcessor(1024,0,2);s.onaudioprocess=e=>p.process(null,[[e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1)]]);s.connect(this.car);this.sp=s;this.n={port:{postMessage:d=>p.port.onmessage({data:d})}};}catch(e2){console.warn(e2.message);}}}
 set(v){this.on=v;LS.gt_snd=v?'1':'0';if(this.master)this.master.gain.setTargetAtTime(v?1:0,this.x.currentTime,.05);}
 send(m){this.n&&this.n.port.postMessage(m);}
 level(car,rev){if(!this.x)return;const t=this.x.currentTime;this.car.gain.setTargetAtTime(car,t,.12);this.rg.gain.setTargetAtTime(rev,t,.15);}
 async music(name,g=1){if(!this.x||this.cur===name){if(this.cur===name&&this.x)this.mus.gain.setTargetAtTime(this.mv*g,this.x.currentTime,.4);return;}this.cur=name;const x=this.x;this.mus.gain.setTargetAtTime(0,x.currentTime,.25);const old=this.src;setTimeout(()=>{try{old&&old.stop();}catch(e){}},900);if(!name)return;
  try{if(!this.bufs[name]){const r=await fetch('music/'+name+'.mp3');if(!r.ok)return;this.bufs={[name]:await x.decodeAudioData(await r.arrayBuffer())};}if(this.cur!==name)return;const s=x.createBufferSource();s.buffer=this.bufs[name];s.loop=!/^(win|lose|opening)/.test(name);s.connect(this.mus);s.start(x.currentTime+.3);this.src=s;this.mg=g;this.mus.gain.setTargetAtTime(this.mv*g,x.currentTime+.3,.4);}catch(e){}}
 vol(v){this.mv=v;LS.gt_mus=v;if(this.x)this.mus.gain.setTargetAtTime(v*(this.mg||1),this.x.currentTime,.1);}
 whoosh(k=1){if(!this.x)return;const x=this.x,t=x.currentTime,d=.7+k*.5;if(!this.nb){const b=this.nb=x.createBuffer(1,x.sampleRate*2,x.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}const s=x.createBufferSource();s.buffer=this.nb;const f=x.createBiquadFilter();f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(2600+1200*k,t+.22);f.frequency.exponentialRampToValueAtTime(500,t+d);const g=x.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.30*k+.05,t+.10);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(this.master);s.start(t);s.stop(t+d);}
 // menu and announcement sounds
 ui(k){if(!this.x||k==='none')return;const x=this.x,t=x.currentTime,n=(f,at,d,g,ty='triangle',f2)=>{const o=x.createOscillator(),a=x.createGain();o.type=ty;o.frequency.setValueAtTime(f,t+at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+at+d);a.gain.setValueAtTime(.0001,t+at);a.gain.linearRampToValueAtTime(g,t+at+.006);a.gain.exponentialRampToValueAtTime(.0008,t+at+d);o.connect(a);a.connect(this.master);o.start(t+at);o.stop(t+at+d+.02);};
  if(k==='move')n(1180,0,.05,.07,'square',900);else if(k==='back'){n(620,0,.09,.12);n(415,.06,.13,.12);}else if(k==='ok'){n(784,0,.08,.13);n(1175,.06,.16,.14);}else if(k==='go'){for(const[i,f]of[523,659,784,1047].entries())n(f,i*.055,.22,.13);this.whoosh(.5);}else if(k==='flag'){this.whoosh(.9);n(98,0,.5,.3,'sine',46);}else if(k==='fan'){for(const[at,c,d]of[[0,[523,659,784],.16],[.17,[523,659,784],.12],[.32,[587,740,880],.16],[.50,[659,831,988,1319],.95]])for(const f of c)n(f,at,d,.075,'sawtooth');}}
 beep(f,d=.12,g=.16){if(!this.x)return;const o=this.x.createOscillator(),a=this.x.createGain();o.type='triangle';o.frequency.value=f;a.gain.setValueAtTime(g,this.x.currentTime);a.gain.exponentialRampToValueAtTime(.001,this.x.currentTime+d);o.connect(a);a.connect(this.master);o.start();o.stop(this.x.currentTime+d);}
}
