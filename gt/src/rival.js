// The other drivers. They sit in the same kind of car as the player: same engine, same grip, same drift and the same kick out of it.
// What a level changes is the driver: how close to the limit a bend is taken, whether it is drifted, how clean the line is, how often something goes wrong.
import {RD} from './road.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const LEVEL=[{v:.70,drift:0,err:.050,gas:.90,dash:.10,wob:.55,item:2.2},{v:.81,drift:.40,err:.022,gas:1,dash:.30,wob:.30,item:1},{v:.97,drift:.95,err:.005,gas:1,dash:.65,wob:.12,item:.45}];
export class Racer{constructor(car,o){this.car=car;this.L=LEVEL[o.lv]||LEVEL[1];this.v=this.L.v*(o.k??1);this.seed=o.seed||1;this.t=0;this.to=0;this.err=0;this.es=1;this.no=0;this.stuck=0;}
 // pace: below 0 the driver holds back a little to wait for a beginner. It is never above 0
 drive(dt,cars,pace=0){const c=this.car,q=c.qc,I=c.in,L=this.L,v=Math.max(c.vl,0),sp=Math.max(c.sp,1);this.t+=dt;const ds=RD.ds,w=RD.w,pipe=RD.isPipe&&RD.isPipe(q.i),boat=RD.isBoat&&RD.isBoat(q.i);
  // somebody slower ahead: pick the free side
  let want=0,block=1e9,bk=null;for(const o of cars){if(o===c)continue;let d=o.qc.s-q.s;if(d>RD.L/2)d-=RD.L;if(d<-RD.L/2)d+=RD.L;if(d>-5&&d<9+v*1.3){const la=o.qc.lat-q.lat;if(d>3.2&&d<block&&Math.abs(la)<2.3&&(v-o.vl)*2.2>d-14){block=d;bk=o;}if(Math.abs(d)<4.9&&Math.abs(la)<2.6)want+=-Math.sign(la||1)*1.1;}}
  const ea=i=>3.7+RD.Ea[w(i)];if(bk){const l=bk.qc.lat;want+=clamp(l+(l>0?-1:1)*2.35,-ea(q.i),ea(q.i))-RD.rl[w(q.i+6)];}
  this.to+=(want-this.to)*Math.min(1,dt*(want?2.6:.7));
  // now and then a bend goes wrong: too late on the brake, too wide
  if(this.err>0)this.err-=dt;else if(Math.random()<L.err*dt*(Math.abs(RD.k[w(q.i+10)])>.008?2.5:.5)){this.err=.9+Math.random()*.7;this.es=-Math.sign(RD.k[w(q.i+10)]||1);}
  const bad=this.err>0?1:0,la=5+v*(c.dr?.34:.40),i0=Math.floor(q.i+la/ds);const lt=clamp(RD.rl[w(i0)]+this.to+Math.sin(this.t*.37+this.seed*9)*L.wob+bad*this.es*1.5,-ea(i0),ea(i0));
  const P=RD.P(i0,lt,0),dx=P[0]-c.p[0],dz=P[2]-c.p[2],hd=sp>3?Math.atan2(c.v[2],c.v[0]):c.yaw,ch=Math.cos(hd),sh=Math.sin(hd),lx=dx*ch+dz*sh,lz=-dx*sh+dz*ch,om=2*lz/Math.max(lx*lx+lz*lz,9)*sp;
  // how fast through what comes: the limit of the car, times how much of it this driver dares to use
  const can=L.drift&&!pipe&&!boat,top=c.cc||1,g=Math.sqrt(c.c.mu/1.19)*(1-.06*(c.wet||0))*this.v*(1+bad*.10),n=Math.min(80,8+v*1.5),yaw=(can?1.5:1.0)*this.v,A=can?36:25;let tv=99;
  for(let j=0;j<=n;j+=2){const k=Math.abs(RD.k[w(q.i+j)]);if(k<.004)continue;const u=Math.min(Math.sqrt(A/k)*g,yaw/k);tv=Math.min(tv,Math.sqrt(u*u+2*8.5*j*ds*.9));}
  if(bk&&block<7)tv=Math.min(tv,bk.vl+(block-4.6)*1.4);if(this.stuck>1.2)tv=Math.max(tv,4);
  const e=tv-v,gas=clamp(L.gas*(1+pace),.3,1)*(1-bad*.25);I.th+=(clamp(e*.55+.18,0,gas)-I.th)*Math.min(1,dt*8);I.br=e<-1.2?clamp(-e*.14,0,1):0;if(I.br)I.th=0;I.rev=0;
  // drift: hold it through the bend, let go at the end, take the kick
  const sl=Math.min(1,sp/9);let st;if(c.dr){const d=c.dr;let kn=0;for(let j=2;j<9;j++)kn+=RD.k[w(q.i+Math.round(j*v*.07/ds))]/7;const u=(om*d/sl-.98)/(om*d/sl>.98?.72:.62);st=clamp(u,-.7,1)*d;const wide=-q.lat*d>RD.Ea[q.i]+4.4||q.lat*d>RD.Ea[q.i]+4.6&&om*d<.3;I.hb=kn*d>.0055&&!wide&&!pipe&&!bad?1:0;if(!I.hb)this.no=.5;}
  else{const Y=1.55-Math.min(.60,sp/70);st=clamp(om/(Y*sl),-1,1);I.hb=0;this.no-=dt;if(can&&v>13&&this.no<=0&&c.air<3&&!bad){let kn=0,m=0;const N=Math.round(v*1.05/ds);for(let j=2;j<N;j++){kn+=RD.k[w(q.i+j)];m++;}kn/=m;if(Math.abs(kn)>.0085&&Math.abs(om)>.28&&om*kn>0){if(Math.random()<L.drift){I.hb=1;st=Math.sign(kn)*Math.max(.3,Math.abs(st));}else this.no=1.6;}}}
  I.st+=(st-I.st)*Math.min(1,dt*18);if(I.hb&&!c.dr)I.st=st;
  if(v<1.5&&!c.hold&&!(c.halt>0))this.stuck+=dt;else this.stuck=0;if(this.stuck>3.5||Math.cos(hd)*q.tx+Math.sin(hd)*q.tz<-.3&&v>3){this.stuck=0;this.to=0;return 1;}return 0;}
}
