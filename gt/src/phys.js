// Vehicle dynamics: 4 contact patches, spring/damper suspension, load transfer, combined-slip tyres, turbo engine + gearbox
import {RD,query,groundAt} from './road.js';import {hAt} from './terrain.js';import {clamp,lerp,sst} from './core.js';
const G=9.81,HZ=240;
export const CARS={ // m kg, hp, torque, mu grip, drive f/r/a, wheel base etc come from the model
 mini:{name:'MINI クーパー 5ドア',spec:'1.5L 3気筒ターボ',m:1240,ps:136,nm:220,red:6500,cyl:3,turbo:1,mu:1.12,dr:'f',cda:.68,h:.52,gears:[4.154,2.450,1.557,1.162,.872,.698,.576],fd:3.45},
 fit:{name:'ホンダ フィット',m:1130,ps:132,nm:155,red:6800,cyl:4,mu:1.08,dr:'f',cda:.66,h:.53,paint:[.02,.10,.35]},
 prius:{name:'トヨタ プリウス',m:1420,ps:196,nm:190,red:6000,cyl:4,mu:1.08,dr:'f',cda:.60,h:.50,paint:[.42,.42,.40]},
 axela:{name:'マツダ アクセラ',m:1310,ps:155,nm:196,red:6500,cyl:4,mu:1.12,dr:'f',cda:.62,h:.50,paint:[.35,.010,.018]},
 roadster:{name:'マツダ ロードスター',m:960,ps:130,nm:137,red:7200,cyl:4,mu:1.13,dr:'r',cda:.62,h:.44,paint:[.02,.13,.06]},
 ae86:{name:'トヨタ ハチロク',m:940,ps:130,nm:149,red:7700,cyl:4,mu:1.09,dr:'r',cda:.66,h:.47},
 n500:{name:'フィアット 500',m:540,ps:60,nm:80,red:6500,cyl:2,mu:1.05,dr:'r',cda:.60,h:.50},
 gtr:{name:'日産 スカイラインGT-R',m:1530,ps:280,nm:353,red:8000,cyl:6,turbo:1,mu:1.20,dr:'a',cda:.70,h:.47,paint:[.03,.05,.20]},
 jimny:{name:'スズキ ジムニー',m:1040,ps:78,nm:110,red:7000,cyl:3,turbo:1,mu:1.0,dr:'a',cda:.88,h:.66},
 hustler:{name:'スズキ ハスラー',m:820,ps:70,nm:98,red:7000,cyl:3,turbo:1,mu:1.02,dr:'f',cda:.76,h:.58},
 beetle:{name:'VW ビートル',m:820,ps:70,nm:105,red:5500,cyl:4,mu:1.02,dr:'r',cda:.80,h:.52},
 m3dr:{name:'MINI 3ドア',m:1190,ps:136,nm:220,red:6500,cyl:3,turbo:1,mu:1.12,dr:'f',cda:.66,h:.51,gears:[4.154,2.450,1.557,1.162,.872,.698,.576],fd:3.45},
 mclb:{name:'MINI クラブマン',m:1430,ps:136,nm:220,red:6500,cyl:3,turbo:1,mu:1.12,dr:'f',cda:.68,h:.52},
 mace:{name:'MINI エースマン',ev:1,m:1785,ps:218,nm:330,red:6500,cyl:4,mu:1.12,dr:'f',cda:.68,h:.50},
 mcty:{name:'MINI カントリーマン',m:1610,ps:156,nm:240,red:6500,cyl:3,turbo:1,mu:1.10,dr:'f',cda:.76,h:.60},
 rover:{name:'ローバー MINI',m:700,ps:62,nm:94,red:6000,cyl:4,mu:1.05,dr:'f',cda:.70,h:.46},
 nbox:{name:'ホンダ N-BOX',m:960,ps:64,nm:104,red:7000,cyl:3,turbo:1,mu:1.02,dr:'f',cda:.80,h:.62},
 every:{name:'スズキ エブリイ',m:850,ps:49,nm:62,red:7000,cyl:3,mu:1.0,dr:'r',cda:.86,h:.64},
 vell:{name:'トヨタ ヴェルファイア',m:2200,ps:279,nm:430,red:6200,cyl:4,turbo:1,mu:1.05,dr:'f',cda:.95,h:.70},
 crown:{name:'トヨタ クラウン',m:1730,ps:245,nm:350,red:6200,cyl:4,turbo:1,mu:1.10,dr:'r',cda:.66,h:.52},
 beat:{name:'ホンダ ビート',m:760,ps:64,nm:60,red:8500,cyl:3,mu:1.08,dr:'r',cda:.60,h:.44},
 carry:{name:'スズキ キャリイ',m:700,ps:50,nm:63,red:7000,cyl:3,mu:1.0,dr:'r',cda:.84,h:.58},
 fiat500:{name:'フィアット 500',m:1000,ps:69,nm:102,red:6500,cyl:4,mu:1.05,dr:'f',cda:.70,h:.53},
 passo:{name:'トヨタ パッソ',m:910,ps:69,nm:92,red:6500,cyl:3,mu:1.03,dr:'f',cda:.68,h:.54},
 raleigh:{name:'ラレー ロードバイク',m:80,ps:1,nm:60,red:6000,cyl:1,mu:1.12,dr:'r',cda:.40,h:.55},
 alphard:{name:'トヨタ アルファード',m:2060,ps:182,nm:235,red:6200,cyl:4,mu:1.05,dr:'f',cda:.95,h:.70,paint:[.72,.72,.69]},
 harrier:{name:'トヨタ ハリアー',m:1620,ps:218,nm:221,red:6300,cyl:4,mu:1.06,dr:'f',cda:.80,h:.62,paint:[.008,.009,.012]},
};
export const driftLevel=t=>t>2.7?3:t>1.55?2:t>.75?1:0;
// highest speed that still makes the coming bends (used by the corner help and the AI)
export function cornerCap(c,k=1){const q=c.qc,v=Math.max(c.vl,0);const g=Math.sqrt(c.c.mu*c.g2/.94*(1-.22*(c.wet||0)))*k;let tv=99;for(let j=0;j<=Math.min(80,10+v*1.2);j+=2){const vv=RD.vmaxB[RD.w(q.i+j)]*g;tv=Math.min(tv,Math.sqrt(vv*vv+2*7.5*j*RD.ds));}return tv;}
// corner help: eases off before a bend that is too fast and leans on the wheel when the car is about to run out of road
export function cornerHelp(c,dt){const I=c.in,q=c.qc,v=c.vl;c.aid=c.aid||0;let a=0;const A2=c.arc===2;if(v>8&&!c.hold&&c.air<3){
  if(A2);else if(!c.dr){const pi=RD.isPipe&&RD.isPipe(q.i),cap=cornerCap(c,pi?1.12:.93);const e=v-cap;if(e>0){I.th=Math.min(I.th,clamp(1-e*.6,0,1));if(e>1.2)I.br=Math.max(I.br,clamp((e-1.2)*.22,0,.85));}}
  else if(c.dE<=0){const e=v-cornerCap(c,.98);if(e>0)I.br=Math.max(I.br,clamp(e*.14,0,.8));}
  const ry=Math.atan2(q.tz,q.tx),hd=Math.atan2(c.v[2],c.v[0]);let d=hd-ry;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<1.1){const T=c.dr?.55:.75;let k=0;for(let j=0;j<4;j++)k+=RD.k[RD.w(q.i+Math.round(v*T*j/4/RD.ds))]*.25;const w=c.dr||A2?c.om:c.r;const pl=q.lat+v*Math.sin(d)*T+.5*v*(w-v*k)*T*T;const pw=RD.isPipe&&RD.isPipe(q.i),e=Math.abs(pl)-(pw?5:(c.smart?2.4:3.3)+RD.Ea[RD.w(q.i)]);if(e>0&&!(pw&&I.st*pl>.25*Math.abs(pl)))a=-Math.sign(pl)*clamp(e*(A2?(c.smart?.5:.30):.42),0,A2?(pw?0:c.smart?1:.7):c.dr?.55:.9);}}
 c.aid+=(a-c.aid)*Math.min(1,dt*12);}
const q0={};
// lateral limits of the drivable area
// RD.narrow [[from,to,side,half width]]: where a building or a rock stands over the edge, the car stays off it
const narrow=()=>{for(const[a,b,sd,w]of RD.narrow||[])for(let i=a-16;i<=b+10;i++){const A=LIM[sd>0?0:1],k=RD.w(i);A[k]=Math.min(A[k],w+(i<a?(a-i)*.16:i>b?(i-b)*.2:0));}};
let LIM=null;export function limits(){if(LIM)return LIM;if(RD.limF){LIM=[1,-1].map(sd=>Float32Array.from({length:RD.M},(_,i)=>RD.limF(i,sd)));narrow();return LIM;}const M=RD.M;LIM=[1,-1].map((sd,k)=>{const a=new Float32Array(M),s=RD.side.find(o=>o.sd===sd);for(let i=0;i<M;i++){const f=RD.fl[i];a[i]=(f===1?5.42:f===2?5.15:s.dr[i]?5.78:s.cu[i]>2.0?6.2:RD.Ea[i]?6.5:8.8)+RD.Ea[i];if(RD.cfg.tight)a[i]=Math.min(a[i],RD.cfg.tight(i)+RD.Ea[i]*(RD.cfg.tight(i)>0)||99);if(RD.cfg.wide){const W=RD.cfg.wide(i);if(W)a[i]=W;}if(f===4)a[i]=5.2+RD.Ea[i];}const b=a.slice();for(let i=0;i<M;i++)for(let j=-5;j<=5;j++)b[i]=Math.min(b[i],a[RD.w(i+j)]+Math.max(0,Math.abs(j)-1)*.9);return b;});narrow();return LIM;}
export const limAt=(i,s)=>limits()[s>0?0:1][RD.w(i)];
const mf=s=>{ // normalised force: rises to 1 at s=1 then falls gently
 return Math.sin(1.52*Math.atan(1.74*s-.05*(1.74*s-Math.atan(1.74*s))))/.9985;};
const TU0={push:1,grip:1,rough:0};export class Car{
 constructor(id,o={}){const c=this.c={...CARS[id],...o};this.id=id;this.wb=o.wb||2.567;this.tr=o.tr||1.50;this.wr=o.wr||.302;this.a=this.wb*(c.dr==='f'?.42:c.dr==='r'?.49:.46);this.b=this.wb-this.a;
  this.p=[0,0,0];this.v=[0,0,0];this.yaw=0;this.r=0;this.pit=0;this.rol=0;this.pr=0;this.rr=0;this.w=[0,0,0,0];this.spin=[0,0,0,0];this.sus=[0,0,0,0];this.Nz=[0,0,0,0];this.slip=[0,0,0,0];this.sa=[0,0,0,0];this.gear=1;this.rpm=900;this.boost=0;this.shiftT=0;this.steer=0;this.in={st:0,th:0,br:0,hb:0,rev:0};this.assist={abs:1,tcs:1,esc:1,auto:1};this.q=[{},{},{},{},{}].map(()=>({i:-1}));this.lim=0;this.off=[0,0,0,0];this.air=0;this.hit=0;this.slope=0;
  this.J=c.m*1.55*(this.wb/2.5)**2;this.k=c.m*G/4/.085;this.d=2*.62*Math.sqrt(this.k*c.m/4);this.rest=.085;this.grip=1;this.pw=(o.pw||1);this.aid=0;this.arc=0;this.dr=0;this.dT=0;this.dB=0;this.dL=0;this.dE=0;this.om=0;this.be=0;this.touch=0;this.slow=0;this.fly=null;this.lockl=0;this.fol=1;this.hopT=0;this.swT=0;this.gh=[0,0,0,0];this.dt4=0;this.h0=this.wr;this.landT=0;this.airT=0;this.draft=0;this.tu=TU0;}
 place(i,lat){const P=RD.P(i,lat,0),i0=RD.w(i);this.p=[P[0],P[1],P[2]];this.yaw=Math.atan2(RD.tz[i0],RD.tx[i0]);this.v=[0,0,0];this.fly=null;this.vp=this.vy=0;this.landT=this.airT=0;this.dr=this.dE=this.dB=this.dT=0;this.vl=this.vs=this.sp=0;this.slip.fill(0);this.v=[0,0,0];this.r=this.pr=this.rr=0;this.pit=Math.atan(RD.gr[i0]);this.rol=0;this.w.fill(0);this.gear=1;this.rpm=900;this.steer=0;for(const q of this.q)q.i=i0;this.qc=query(P[0],P[2],i0,this.q[4]);this.lap=0;this.sPrev=this.qc.s;}
 torque(rpm){const c=this.c,x=rpm/c.red;let t;if(c.turbo){const b=this.boost;t=c.nm*(sst(.08,.2,x)*.55+b*.45)*(1-.35*sst(.66,1,x));}else t=c.nm*(.72+.28*sst(.15,.62,x)-.18*sst(.8,1.02,x))*sst(.02,.1,x);
  const pmax=c.ps*735.5*1.0;t=Math.min(t*(this.pw>1?1+(this.pw-1)*.9:1),pmax*this.pw/Math.max(rpm*.10472,60));return t*(1-sst(1.0,1.02,x));}
 ratio(g){const c=this.c,r=c.gears||[3.6,2.15,1.45,1.08,.86,.70];return g<0?-3.6*(c.fd||4.1):g===0?0:r[g-1]*(c.fd||(4.1*(c.red/6800)));}
 step(dt){if(RD.Fly){if(this.fly){const s0=this.sPrev;RD.Fly.step(this,dt);const ds=this.qc.s-s0;if(ds<-RD.L/2)this.lap++;this.dist=this.lap*RD.L+this.qc.s;return;}if(this.qc)RD.Fly.watch(this,dt);if(this.fly)return;}this.drift(dt);const n=Math.max(1,Math.round(dt*HZ)),h=dt/n;this.hit*=Math.exp(-dt*6);for(let i=0;i<n;i++)this.sub(h);
  const q=query(this.p[0],this.p[2],this.q[4].i,this.q[4]);this.qc=q;const ds=q.s-this.sPrev;if(ds<-RD.L/2)this.lap++;else if(ds>RD.L/2)this.lap--;this.sPrev=q.s;this.dist=this.lap*RD.L+q.s;
  this.touch=0;this.bumps(dt);for(let i=0;i<4;i++)this.spin[i]=(this.spin[i]+this.w[i]*dt)%6.283185307;}
 get g2(){return this.grip*(this.arc?1.26:1);}
 // drifting: hold the button in a bend, the tail steps out, the charge builds, let go for a kick
 drift(dt){const I=this.in,s=this.sp||0;if(this.kT>0)this.kT-=dt;if(this.dB>0)this.dB=Math.max(0,this.dB-dt);if(!this.arc)return;const ok=I.hb&&s>10.5&&this.air<3&&!this.hold&&this.gear>=0;
  if(this.arc===2){const pp=RD.isPipe&&RD.isPipe(this.qc.i);
   if(!this.dr){if(ok&&Math.abs(I.st)>.2&&this.vl>8){this.dr=Math.sign(I.st);this.dT=0;this.swT=0;this.dE=0;if(!pp&&!(this.landT>0)){this.v[1]+=1.7;this.hopT=.36;}this.hop=1;}}
   else{const u=I.st*this.dr,k=RD.k[RD.w(this.qc.i+Math.round(s*.25/RD.ds))]*this.dr;this.dT+=dt*(.95+.5*Math.max(0,u));this.swT=u<-.75&&k<.002?this.swT+dt:0;
    if(this.swT>.20){this.dr=-this.dr;this.swT=0;this.v[1]+=pp?0:1.3;this.hopT=.3;this.hop=1;} // S bend: swing over and keep the charge
    if(!(I.hb&&s>8&&!this.hold&&this.gear>=0)||this.hit>.75||this.spn>0){const l=this.hit>.75||this.spn>0?0:driftLevel(this.dT);if(l){this.dB=Math.max(this.dB,[0,.8,1.4,2.2][l]);this.kF=[0,15,18,20][l];this.kT=this.dB;this.kick=l;}this.dr=0;this.dE=0;}}return;}
  if(!this.dr){if(ok&&Math.abs(I.st)>.22&&this.vl>8){this.dr=Math.sign(I.st);this.dT=0;this.om=this.r;this.be=Math.atan2(-this.vs,this.vl);this.dE=0;}}
  else if(this.dE<=0){const u=I.st*this.dr;this.dT+=dt*(.75+.45*Math.max(0,u));if(!ok||this.hit>.5){const l=this.hit>.5?0:driftLevel(this.dT);if(l){this.dB=Math.max(this.dB,[0,.8,1.35,2.1][l]);this.kick=l;}this.dE=.32;}}
  else{this.dE-=dt;if(this.dE<=0){this.dE=0;this.dr=0;this.r=this.om;}}}
 sub(h){const c=this.c,I=this.in,cy=Math.cos(this.yaw),sy=Math.sin(this.yaw);const vl=this.v[0]*cy+this.v[2]*sy,vs=-this.v[0]*sy+this.v[2]*cy;this.vl=vl;this.vs=vs;const sp=Math.hypot(vl,vs);this.sp=sp;const m=c.m;
  // steering: the wheel follows the driver but never asks more than the front tyres can give (+ counter steer room)
  const beta=sp>3?Math.atan2(vs,Math.abs(vl)):0;const amax=.090;let lim=Math.min(.60,Math.atan(this.wb*c.mu*(this.arc?1.26:1)*G*1.0/Math.max(vl*vl,8))+amax*1.05);let tgt=clamp(I.st*(1-Math.min(.6,Math.max(0,-this.aid*Math.sign(I.st))))+this.aid,-1,1)*lim;if(sp>6)tgt+=clamp(beta*.85,-.5,.5)*this.assist.esc*(vl>0?1:0);tgt=clamp(tgt,-.62,.62);const rate=(this.arc?1.7:1)*(Math.abs(tgt)<Math.abs(this.steer)?4.6:3.0)*(1.15-.5*sst(10,50,sp));this.steer+=clamp(tgt-this.steer,-rate*h,rate*h);
  // engine & gears
  const drv=c.dr==='f'?[0,1]:c.dr==='r'?[2,3]:[0,1,2,3];let wd=0;for(const i of drv)wd+=this.w[i];wd/=drv.length;const R=this.ratio(this.gear);let er=Math.abs(wd*R)*9.549;const clutch=this.gear&&er<1500?1:0;const th=this.shiftT>0?0:I.th;const idle=880;let tr=clutch?lerp(er,1500+2400*th,.8):er;tr=Math.max(tr,idle);if(this.gear===0||this.hold)tr=idle+(c.red*.72-idle)*I.th;this.rpm+=(tr-this.rpm)*Math.min(1,h*(this.shiftT>0?14:clutch||this.hold?9:40));
  if(c.turbo)this.boost+=((th>.2?th*sst(1100,2100,this.rpm):0)-this.boost)*h*(th>.2?3.2:7);
  if(this.shiftT>0){this.shiftT-=h;}
  if(this.assist.auto&&!this.hold){this.gT=(this.gT||0)-h;const vr=vl;if(I.rev&&vl<1.5){this.gear=-1;}else if(this.gear<0){if(!I.rev&&(I.th>.05||vl>-.3))this.gear=1;}else if(this.gT<0&&this.shiftT<=0){const up=c.red*(.62+.35*I.th),ng=(c.gears||[1,1,1,1,1,1]).length;const vrpm=Math.abs(vr/this.wr*R)*9.549;if(vrpm>up*.985&&this.gear<ng&&vl>2){this.gear++;this.shiftT=.11;this.gT=.55;this.shifted=1;}else if(this.gear>1){const lo=Math.abs(vr/this.wr*this.ratio(this.gear-1))*9.549;if(lo<c.red*(.40+.38*Math.max(I.th,I.br*.95))){this.gear--;this.shiftT=.07;this.gT=.28;this.shifted=-1;}}}}
  let te=0;if(!this.hold){const g=this.ratio(this.gear)*lerp(this.tu.push,1,sst(14,40,Math.abs(vl)));const eb=(I.th<.03&&!clutch)?-(18+.0085*this.rpm):0;te=(this.torque(Math.max(this.rpm,1200))*th+eb)*g*.90;if(this.gear===-1)te=-this.torque(2500)*(I.rev?Math.max(I.th,I.rev):0)*Math.abs(g)*.8*(vl>-9?1:0);}
  // suspension
  const X=[this.a,this.a,-this.b,-this.b],Z=[-this.tr/2,this.tr/2,-this.tr/2,this.tr/2];let Fy=0,Mp=0,Mr=0,fx=0,fz=0,Mz=0,air=0;const ro=this.rol,pi=this.pit;let pow=0;
  for(let i=0;i<4;i++){const wx=this.p[0]+X[i]*cy-Z[i]*sy,wz=this.p[2]+X[i]*sy+Z[i]*cy;const q=query(wx,wz,this.q[i].i<0?this.q[4].i:this.q[i].i,this.q[i]);let g=groundAt(wx,wz,q);const al=Math.abs(q.lat);const off=al>5.5+RD.Ea[RD.w(q.i)]&&q.fl===0&&!(RD.cfg.wide&&RD.cfg.wide(q.i))?1:0;this.off[i]=off;
   if(off)g+=(Math.sin(wx*2.1)*Math.sin(wz*1.7)+Math.sin(wx*5.3+wz*3.1)*.4)*.016;else g+=(Math.sin(q.s*2.3+i)*.0006+Math.sin(q.s*.61+i*2)*.0012);this.gh=this.gh||[0,0,0,0];
   const by=this.p[1]+X[i]*pi+Z[i]*ro;const vb=this.v[1]+X[i]*this.pr+Z[i]*this.rr;const gv=(g-this.gh[i])/h;this.gh[i]=g;let cp=this.rest+g-by;const cap=.17;let N=0;if(cp>0){N=this.k*cp+this.d*clamp((Math.abs(gv)<14?gv:0)-vb,-2.2,2.2);if(cp>cap)N+=(cp-cap)*this.k*5;N=clamp(N,0,m*G*2.2);}else air++;
   this.sus[i]=clamp(cp-this.rest,-.10,.10);
   // anti roll
   this.Nz[i]=N;Fy+=N;Mp+=N*X[i];Mr+=N*Z[i];}
  const arb=this.k*.55;const dF=(this.sus[1]-this.sus[0])*arb,dR=(this.sus[3]-this.sus[2])*arb*(c.dr==='f'?1.35:.7);this.Nz[0]=Math.max(0,this.Nz[0]-dF);this.Nz[1]=Math.max(0,this.Nz[1]+dF);this.Nz[2]=Math.max(0,this.Nz[2]-dR);this.Nz[3]=Math.max(0,this.Nz[3]+dR);Mr+=(dF+dR)*this.tr;
  this.air=air;const N0=m*G/4;const qc=this.q[4];
  // after a landing the springs swallow the blow: the car settles on the road instead of being thrown up again and again
  if(air===4)this.airT+=h;else{if(this.airT>.14)this.landT=Math.max(this.landT,.8);this.airT=0;}
  if(this.landT>0){this.landT-=h;if(!(this.hopT>0)&&!(RD.isPipe&&RD.isPipe(qc.i))&&Math.abs(qc.lat)<5.5+RD.Ea[RD.w(qc.i)]){const up=this.v[1]-(this.v[0]*qc.tx+this.v[2]*qc.tz)*qc.gr;if(up>0)this.v[1]-=up*Math.min(1,h*(air===4?26:16));if(air===4)Fy-=m*G*1.2;const e=Math.min(1,h*7);this.pr-=this.pr*e;this.rr-=this.rr*e;}}const wet=this.wet||0;
  for(let i=0;i<4;i++){const N=this.Nz[i],f=i<2;const st=f?this.steer:0;const cs=Math.cos(st),ss=Math.sin(st);const lx=vl-this.r*Z[i],lz=vs+this.r*X[i];const wl=lx*cs+lz*ss,wt=-lx*ss+lz*cs;const off=this.off[i];const mu=c.mu*this.g2*(off?.62+.14*this.tu.rough:1-.24*wet*(1-.6*this.tu.rough))*(1-.10*(N/N0-1))*(i>1?1.03:1);
   let T=0;if(drv.includes(i))T=te/drv.length+(c.dr==='a'?0:(this.w[drv[0]+drv[1]-i]-this.w[i])*28);
   const vm=Math.max(Math.abs(wl),2.5);const kp=.105,ap=off?.20:.118;const aw=Math.abs(this.w[i])<.0?0:0;
   let br=I.br*(f?.66:.34)*m*G*1.25*this.wr/2*1.0;if(I.hb&&!f)br=Math.max(br,m*G*.55*this.wr/2*2);if(this.hold)br=4000;
   const kap=(this.w[i]*this.wr-wl)/vm,alp=Math.atan2(wt,vm);let sx=kap/kp,sy2=alp/ap;let s=Math.hypot(sx,sy2)+1e-6;let F=mu*N*mf(s);
   // ABS / TCS on the slip
   if(this.assist.abs&&!I.hb&&kap<-.095&&Math.abs(vl)>2.5)br*=clamp(1+(kap+.095)*11,.12,1);
   if(this.assist.tcs&&T*this.gear>0&&Math.abs(kap)>.085&&!I.hb)T*=clamp(1-(Math.abs(kap)-.085)*11,.05,1);
   let Fx=F*sx/s,Fl=-F*sy2/s;
   // implicit wheel spin
   const dFdw=mu*N*2.6/kp*this.wr/vm;const Jw=1.1+(drv.includes(i)?.16*R*R*.06:0);let w=this.w[i];w+=h*(T-Fx*this.wr-Math.sign(w)*N*.012*this.wr*(off?6:1))/(Jw+h*this.wr*dFdw);
   const bd=h*br/(Jw+h*this.wr*dFdw);w=Math.abs(w)<=bd?0:w-Math.sign(w)*bd;this.w[i]=w;
   const kap2=(w*this.wr-wl)/vm;sx=kap2/kp;s=Math.hypot(sx,sy2)+1e-6;F=mu*N*mf(s);Fx=F*sx/s;Fl=-F*sy2/s;
   if(sp<2.0){const kf=sp/2.0;Fl=lerp(-wt*m*3.5,Fl,kf);Fl=clamp(Fl,-mu*N,mu*N);if(I.br>.1||this.hold)Fx=clamp(-wl*m*4,-mu*N,mu*N);}
   this.slip[i]=s*Math.min(1,sp/4+Math.abs(this.w[i]*this.wr)/6);this.sa[i]=wt;
   const Bx=Fx*cs-Fl*ss,Bz=Fx*ss+Fl*cs;fx+=Bx;fz+=Bz;Mz+=X[i]*Bz-Z[i]*Bx;}
  // gravity on slopes (road normal), aero
  const onr=air<3?1:0;const gx=-G*qc.gr*m*onr*(Math.abs(qc.lat)<7?1:.5);let ax=(qc.tx*gx),az=(qc.tz*gx);const gb=G*((qc.bk||0)-(RD.slope?RD.slope(qc):0))*m*onr;ax+=-qc.tz*gb;az+=qc.tx*gb;
  const drag=.5*1.2*c.cda*sp*(1-.38*this.draft)+ (this.off.reduce((a,b)=>a+b,0)*m*.06);const dv=sp>.05?1:0;
  let Fxw=fx*cy-fz*sy+ax-this.v[0]*drag*dv,Fzw=fx*sy+fz*cy+az-this.v[2]*drag*dv;
  // stability aid: damps big slides, never fights a deliberate hand-brake turn
  if(this.assist.esc&&sp>7&&!I.hb){const gk=this.arc?1.26:1,want=clamp(vl*Math.tan(clamp(I.st*lim,-.6,.6))/(this.wb*(1+vl*vl/900)),-gk*c.mu*G/sp*1.15,gk*c.mu*G/sp*1.15);const ex=this.r-want;Mz-=this.J*clamp(ex,-1,1)*2.2*this.assist.esc;if(Math.abs(beta)>.16)Mz+=this.J*(beta-Math.sign(beta)*.16)*9*this.assist.esc;}
  if(this.dB>0&&!this.hold){const f=m*(this.dF||7.5)*(1-sst(58,74,sp));Fxw+=cy*f;Fzw+=sy*f;}
  if(this.slow>0){Fxw-=this.v[0]*m*this.slow;Fzw-=this.v[2]*m*this.slow;}
  const K2=this.arc===2&&!this.hold&&this.gear>0&&!I.rev&&vl>4&&(air<3||this.hopT>0);
  if(K2){ // arcade handling: the car goes where it is pointed. Turning hard with the grip costs speed, drifting does not
   const pp=RD.isPipe&&RD.isPipe(qc.i),bo=RD.isBoat&&RD.isBoat(qc.i)?1:0,fol=this.fol*(bo?.72:1),kr=RD.k[RD.w(qc.i+Math.round(sp*.14/RD.ds))],sl=Math.min(1,sp/9),fly=air>=3?.65:1;let ry=Math.atan2(qc.tz,qc.tx),p0=Math.atan2(this.v[2],this.v[0]),rel=p0-ry;rel=Math.atan2(Math.sin(rel),Math.cos(rel));
   this.be=Math.atan2(-vs,vl);let wt,bt,sc;const S=clamp(I.st*(1-Math.min(this.smart?1:.6,Math.max(0,-this.aid*Math.sign(I.st))))+this.aid,-1,1);
   if(this.dr){const d=this.dr,u=clamp(S*d,-1,1),kc=clamp(kr*d*sp,.25,2.0),c0=lerp(.98,kc,.62*fol*(pp?0:1));wt=d*sl*Math.max(.10,c0+(u>0?.72:.62)*u);bt=d*(.38+.07*Math.max(0,u)+.12*Math.min(0,u)+.015*Math.sin(this.dT*7));sc=.6+Math.max(0,Math.abs(wt)*sp-38)*.22;}
   else{const Y=1.55-Math.min(.60,sp/70);wt=S*Y*sl;if(Math.abs(rel)<1.2)wt+=fol*(1-Math.abs(S))*(kr*sp*(pp?.9:.5)-rel*(pp?.7:.8));bt=S*(bo?.24:.055)*Math.min(1,sp/25);sc=Math.max(0,Math.abs(wt)*sp-(bo?30:24))*(bo?.14:.24);}
   wt*=fly*(1-.10*wet*(1-.7*this.tu.rough))*lerp(1,this.tu.grip,.7)*(this.spn>0?.2:this.oil>0?.13:this.icy>0?.45:1);this.om+=(wt-this.om)*Math.min(1,h*(bo?this.dr?8:5.5:this.dr?20:16));const b0=this.be;this.be+=(bt-this.be)*Math.min(1,h*(bo?4:this.dr?7:9));
   const off=this.off[0]+this.off[1]+this.off[2]+this.off[3];const tu=this.tu,pwr=I.th*Math.min(6.4*tu.push,c.ps*this.pw*735*.8/Math.max(sp,9)/m*lerp(tu.push,1,sst(12,34,sp)));sc/=tu.grip**5;
   const a=pwr*lerp(1.85,1,sst(20,36,sp/(this.cc||1)))*(I.th>0?1:0)-(.00125*(1-.38*this.draft))*sp*sp-.15-(I.th<.05?1.2:0)-sc-I.br*13+(this.dB>0?Math.max(this.dF||7.5,this.kT>0?this.kF:0)*(1-sst(43,53,sp/(this.cc||1))):0)-G*qc.gr*.6*(Math.cos(p0)*qc.tx+Math.sin(p0)*qc.tz)-this.slow*sp-off*.07*(1-.6*tu.rough)*sp;
   const s2=Math.max(1,sp+a*h),ps=p0+this.om*h;this.v[0]=Math.cos(ps)*s2;this.v[2]=Math.sin(ps)*s2;this.r=this.om+(this.be-b0)/h;this.yaw=ps+this.be-this.r*h;Fxw=Fzw=Mz=0;fz=m*clamp(this.om*sp*(this.dr?.28:.5),this.dr?-4:-7,this.dr?4:7);fx=m*clamp(a*.55,-8,4.5);
   const dr=this.dr?1:0,sq=Math.max(0,Math.abs(this.om)*sp-15)*.05;for(let i=0;i<4;i++){this.slip[i]=dr?(i>1?1.75:.8):Math.min(1.3,.3+sq);this.w[i]=sp/this.wr*(dr&&i>1?1.18:1);}
   if(pp){const t=Math.atan(RD.slope(qc)),g=-G*.92*Math.sin(t)*h;this.v[0]+=-qc.tz*g;this.v[2]+=qc.tx*g;}}
  else if(this.dr){const d=this.dr,out=this.dE>0,u=clamp((I.st+this.aid)*d,-1,1),al=c.mu*this.grip*1.26*G*(1-.18*wet);const k=out?u*.95:u<0?.72+.42*u:.72+.56*u;const wt=d*Math.min(al*k/Math.max(sp,6),sp/8.5);this.om+=(wt-this.om)*Math.min(1,h*(out?11:7.5));
   const bt=out?0:d*(.40+.17*Math.max(0,u)+.06*Math.min(0,u)+.05*Math.sin(this.dT*7));const b0=this.be;this.be+=(bt-this.be)*Math.min(1,h*(out?10:6));const fwd=[cy*vl-sy*vs,sy*vl+cy*vs];
   const pwr=I.th*Math.min(5.5,c.ps*this.pw*735*.8/Math.max(sp,9)/m);const a=pwr-(.5*1.2*c.cda*sp*sp)/m-(out?.3:.9+2.6*Math.max(0,u)*sst(12,34,sp))-I.br*8+(this.dB>0?this.dF||7.5:0)-G*qc.gr*(vl>0?1:-1)*(Math.cos(this.yaw)*qc.tx+Math.sin(this.yaw)*qc.tz)-this.slow*sp;const s2=Math.max(1,sp+a*h);const ps=Math.atan2(this.v[2],this.v[0])+this.om*h;this.v[0]=Math.cos(ps)*s2;this.v[2]=Math.sin(ps)*s2;this.r=this.om+(this.be-b0)/h;this.yaw=ps+this.be-this.r*h;Fxw=Fzw=Mz=0;fz=m*this.om*sp*.8;fx=m*a*.7;
   for(let i=2;i<4;i++){this.slip[i]=out?1.1:1.75;this.w[i]=sp/this.wr*(out?1:1.18);}this.slip[0]=this.slip[1]=.8;}
  this.axl=(fx)/m;this.ayl=fz/m;
  this.v[0]+=Fxw/m*h;this.v[2]+=Fzw/m*h;this.r+=Mz/this.J*h;if(!this.dr&&!K2)this.r*=1-h*.35;this.yaw+=this.r*h;
  this.v[1]+=(Fy/m-G)*h;this.p[0]+=this.v[0]*h;this.p[1]+=this.v[1]*h;this.p[2]+=this.v[2]*h;
  const Ip=m*1.25,Ir=m*.42;Mp+=fx*c.h*1.0*1;Mr-=fz*c.h*-1*-1*-1;this.pr+=Mp/Ip*h;this.rr+=(Mr)/Ir*h;this.pr*=1-h*2.2;this.rr*=1-h*3.0;this.pit+=this.pr*h;this.rol+=this.rr*h;
  if(sp<.25&&I.th<.02&&!I.rev){this.v[0]*=.98;this.v[2]*=.98;this.r*=.9;}
  this.pit=clamp(this.pit,-.6,.6);this.rol=clamp(this.rol,-.6,.6);if(this.hopT>0)this.hopT-=h;
  if(K2&&RD.isPipe&&RD.isPipe(qc.i)){ // on the wall of a half pipe: speed runs along the surface, the body stands on it
   const T=RD.slope(qc),C=1/Math.sqrt(1+T*T),lv=-this.v[0]*qc.tz+this.v[2]*qc.tx,k=lv*(1-C)*h;this.p[0]+=qc.tz*k;this.p[2]-=qc.tx*k;const q=query(this.p[0],this.p[2],qc.i,qc),y=RD.gnd(this.p[0],this.p[2],q),T2=RD.slope(q)-(q.bk||0);this.v[1]=clamp((y-this.p[1])/h,-20,20);this.p[1]=y;const rl=Math.atan2(q.tz,q.tx)-this.yaw,b=Math.min(1,h*22);this.rol+=(T2*Math.cos(rl)-this.rol)*b;this.pit+=(q.gr*Math.cos(rl)-T2*C*Math.sin(rl)-this.pit)*b;this.pr=this.rr=0;this.gh.fill(y);this.air=0;}}
 bumps(dt=.016){ // rails and walls
  if(this.wCD>0)this.wCD-=dt;
  const q=this.qc,cy=Math.cos(this.yaw),sy=Math.sin(this.yaw);const L=this.wb/2+.68,W=.84*(this.arc===2&&RD.isPipe&&RD.isPipe(q.i)?1/Math.sqrt(1+RD.slope(q)**2):1);let done=0;
  for(const [a,b] of [[L,-W],[L,W],[-L,-W],[-L,W]]){const px=this.p[0]+a*cy-b*sy,pz=this.p[2]+a*sy+b*cy;const lat=-(px-(RD.x[q.i0]+RD.tx[q.i0]*q.f*RD.ds))*q.tz+(pz-(RD.z[q.i0]+RD.tz[q.i0]*q.f*RD.ds))*q.tx+((px-this.p[0])*q.tx+(pz-this.p[2])*q.tz)**2*RD.k[q.i]*-.5;const sg=Math.sign(lat);const i=q.i+Math.round(((px-this.p[0])*q.tx+(pz-this.p[2])*q.tz)/RD.ds);const lim=limAt(i,sg);const pen=Math.abs(lat)-lim;if(pen<=0)continue;
   this.touch=1;const nx=q.tz*sg,nz=-q.tx*sg; // inward
   if(!done||pen>done){const dp=pen-done;this.p[0]+=nx*dp;this.p[2]+=nz*dp;done=pen;}
   if(this.arc===2&&RD.isPipe&&RD.isPipe(q.i)){const o=-(this.v[0]*nx+this.v[2]*nz);if(o>1.2)this.lipO=Math.max(this.lipO||0,o,this.in.st*sg>.3?4:0);if(o>0){const k=o+.8;this.v[0]+=nx*k;this.v[2]+=nz*k;const out=this.in.st*sg>.3;let c=1;if(!out&&o>1.2&&!(this.wCD>0)){this.wCD=.35;c=1-Math.min(.35,.06+.7*o/Math.max(this.sp,8));this.hit=Math.max(this.hit,Math.min(.6,o/9));}const l=Math.hypot(this.v[0],this.v[2]),f=Math.min(1.04,this.sp/Math.max(l,1))*c;this.v[0]*=f;this.v[2]*=f;}continue;}
   const rx=a*cy-b*sy,rz=a*sy+b*cy;const vx=this.v[0]-this.r*rz,vz=this.v[2]+this.r*rx;const vn=vx*nx+vz*nz;if(vn>=0)continue;const m=this.c.m;const rn=rx*nz-rz*nx;const j=-vn*(this.arc?1.32:1.18)/(1/m+rn*rn/this.J);
   const tx=-nz,tz=nx,vt=vx*tx+vz*tz;const rt=rx*tz-rz*tx;const jt=clamp(-vt/(1/m+rt*rt/this.J),-j*(this.arc?.035:.16),j*(this.arc?.035:.16));this.v[0]+=(nx*j+tx*jt)/m;this.v[2]+=(nz*j+tz*jt)/m;this.r+=(rn*j*(this.arc?.2:.55)+rt*jt)/this.J;if(this.arc){let e=Math.atan2(q.tz,q.tx)-sg*.05-this.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<1.2){this.yaw+=e*Math.min(.5,dt*14);this.r*=.6;}if(this.arc===2&&!(this.wCD>0)&&vn<-.6){this.wCD=.3;const s0=Math.max(1,this.sp),k=1-Math.min(.45,.05+.5*Math.min(1,-vn/s0));this.v[0]*=k;this.v[2]*=k;if(this.dr&&-vn/s0>.3)this.dr=0;}}this.hit=Math.max(this.hit,Math.min(1,-vn/7));this.hitP=[px,this.p[1]+.45,pz,nx,nz,Math.abs(vt)];}
 }
}
export function collide(A,B){ // two cars, three discs each
 if(A.fly||B.fly||A.thru>0||B.thru>0)return 0;
 const dx=B.p[0]-A.p[0],dz=B.p[2]-A.p[2];if(dx*dx+dz*dz>30||Math.abs(A.p[1]-B.p[1])>2)return 0;let mx=0;const R=.88;
 // kart style: the player shoves the others aside and hardly loses any speed
 const kA=A.arc===2&&!A.ai?2.4:1,kB=B.arc===2&&!B.ai?2.4:1,V0=[A,B].map(c=>[c.v[0],c.v[2],c.r]);const ca=Math.cos(A.yaw),sa=Math.sin(A.yaw),cb=Math.cos(B.yaw),sb=Math.sin(B.yaw);
 for(const a of[-1.12,0,1.12])for(const b of[-1.12,0,1.12]){const rax=a*ca,raz=a*sa,rbx=b*cb,rbz=b*sb;let x=B.p[0]+rbx-A.p[0]-rax,z=B.p[2]+rbz-A.p[2]-raz;const d=Math.hypot(x,z);if(d>=2*R||d<1e-3)continue;x/=d;z/=d;const pen=2*R-d;const ma=Math.max(500,A.c.m)*kA,mb=Math.max(500,B.c.m)*kB,t=mb/(ma+mb);A.p[0]-=x*pen*t*.5;A.p[2]-=z*pen*t*.5;B.p[0]+=x*pen*(1-t)*.5;B.p[2]+=z*pen*(1-t)*.5;
  const vx=B.v[0]-B.r*rbz-(A.v[0]-A.r*raz),vz=B.v[2]+B.r*rbx-(A.v[2]+A.r*rax);const vn=vx*x+vz*z;if(vn>=0)continue;const ra=rax*z-raz*x,rb=rbx*z-rbz*x;const j=-vn*1.15/(1/ma+1/mb+ra*ra/A.J+rb*rb/B.J);A.v[0]-=x*j/ma;A.v[2]-=z*j/ma;B.v[0]+=x*j/mb;B.v[2]+=z*j/mb;A.r-=ra*j/A.J*.5;B.r+=rb*j/B.J*.5;mx=Math.max(mx,Math.min(1,-vn/6));}
 if(mx>0)[A,B].forEach((c,i)=>{if(c.arc!==2||c.ai)return;const[a,b,r]=V0[i],l=Math.hypot(a,b);if(l<4)return;const x=a/l,z=b/l,f=Math.max(c.v[0]*x+c.v[2]*z,l*.95),s=clamp(-c.v[0]*z+c.v[2]*x,-2.6,2.6);c.v[0]=x*f-z*s;c.v[2]=z*f+x*s;c.r=r;mx=Math.min(mx,.5);});
 return mx;}
// ---------------------------------------------------------------- driver AI
export class Driver{constructor(car,o){this.car=car;this.skill=o.skill??.94;this.off=0;this.seed=o.seed||1;this.agg=o.agg??.5;this.t=0;this.to=0;}
 drive(dt,cars,rub=0){const c=this.car,q=c.qc,v=Math.max(c.vl,0);this.t+=dt;const M=RD.M,ds=RD.ds;
  // look around: pick a free lane when somebody slower is ahead
  let want=0,block=1e9,bk=null;for(const o of cars){if(o===c)continue;let d=o.qc.s-q.s;if(d>RD.L/2)d-=RD.L;if(d<-RD.L/2)d+=RD.L;if(d>-5&&d<9+v*1.3){const la=o.qc.lat-q.lat;if(d>3.2&&d<block&&Math.abs(la)<2.3&&(v-o.vl)*2.2>d-14){block=d;bk=o;}if(Math.abs(d)<4.9&&Math.abs(la)<2.6)want+=-Math.sign(la||1)*1.1;}}
  if(bk){const l=bk.qc.lat;const s=l>0?-1:1;const t=clamp(l+s*2.35,-3.7-RD.Ea[RD.w(q.i)],3.7+RD.Ea[RD.w(q.i)]);want+=t-RD.rl[RD.w(q.i+6)];}
  this.to+=(want-this.to)*Math.min(1,dt*(want?2.6:.7));
  const la=5+v*.42;const ii=q.i+la/ds;const i0=Math.floor(ii);const wob=Math.sin(this.t*.37+this.seed*9)*.18;let lt=clamp(RD.rl[RD.w(i0)]*(1-Math.min(1,Math.abs(this.to)*.0))+this.to+wob,-3.75-RD.Ea[RD.w(i0)],3.75+RD.Ea[RD.w(i0)]);const P=RD.P(i0,lt,0);const dx=P[0]-c.p[0],dz=P[2]-c.p[2];const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);const lx=dx*cy+dz*sy,lz=-dx*sy+dz*cy;const d2=lx*lx+lz*lz;const kap=2*lz/d2;const st=Math.atan(kap*c.wb*(1+v*v/1100));
  const lim=Math.min(.60,Math.atan(c.wb*c.c.mu*G/Math.max(v*v,8))+.0945);c.in.st+=(clamp(st/lim,-1,1)-c.in.st)*Math.min(1,dt*9);
  // speed plan
  const mu=Math.sqrt(c.c.mu/1.12*(1-.22*(c.wet||0)));let tv=99;for(let k=0;k<=Math.min(70,8+v*1.1);k+=2){const i=RD.w(q.i+k);const vv=RD.vmaxB[i]*mu*this.skill*(1-Math.min(.10,Math.abs(this.to)*.03));tv=Math.min(tv,Math.sqrt(vv*vv+2*6.6*k*ds*.9));}
  tv*=1+rub;if(bk&&block<7)tv=Math.min(tv,bk.vl+(block-4.6)*1.4);if(this.stuck>1.2)tv=Math.max(tv,4);
  const e=tv-v;const th=clamp(e*.55+.18,0,1)*(1-.55*sst(.8,1.5,Math.max(c.slip[0],c.slip[2])));c.in.th+=(th-c.in.th)*Math.min(1,dt*8);c.in.br=e<-.8?clamp(-e*.16,0,1):0;if(c.in.br)c.in.th=0;c.in.rev=0;
  // stuck → reset request
  if(v<1.5&&!c.hold&&!(c.halt>0))this.stuck=(this.stuck||0)+dt;else this.stuck=0;if(this.stuck>3.5){this.stuck=0;this.to=0;return 1;}return 0;}
}
