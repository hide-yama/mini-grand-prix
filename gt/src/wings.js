// Leonardo's wings: the flight that two courses share. I: wo (take-off sample), wa (landing sample), t0 (start of the run-up), rings
import {clamp} from './core.js';import {RD,query} from './road.js';import {at,yawAt,Fly} from './world.js';
// options: up, land (messages), floor, pad (metres before the landing without diving below the path), cap (landing speed)
// ---- flying on wings: hold the drift button to climb, let go to sink and gain speed
export const wings=(I,o={})=>({...Fly,
 wing(c){const q=c.qc;c.fly={k:'wing',t:0,s:q.s,v:clamp(c.vl,30,52),lat:q.lat,lv:0,h:0,hv:7,n:0,tr:null,lt:0,pass:{},c:0};this.go(c);c.note=o.up||'ダ・ビンチの翼！　ドリフトを押すと上昇';},
 step(c,dt){const F=c.fly;if(F.k!=='wing')return Fly.step(c,dt);const J=c.in;F.t+=dt;
  const g0=(F.s/RD.ds-I.wo)*RD.ds,g1=(I.wa-F.s/RD.ds)*RD.ds,LW=Math.min(46,7+Math.max(0,g0)*.30,8+Math.max(0,g1)*.16),HU=Math.min(34,3+Math.max(0,g0)*.28,Math.max(0,g1)*.13),HD=Math.min(36,Math.max(0,g0)*.25,Math.max(0,g1-(o.pad||0))*.13,Math.max(0,RD.y[RD.w(Math.round(F.s/RD.ds))]-(o.floor||6)));
  let up=J.hb?1:0,st=J.st;
  if(c.drv){ // rivals steer for the next ring, each a little different
   const r=I.rings.find(r=>r.s>F.s+12),on=r&&r.s-F.s<320;const tl=on?r.lat+((c.ix||0)%5-2)*1.6:0,th=on?r.h:0;st=clamp((tl-F.lat)*.12-F.lv*.06,-1,1);F.ai=F.ai?F.h<th+2:F.h<th-2;up=F.ai?1:0;}
  const tv=(up?41:51)+(c.dB>0?15:0)-(J.br>.3?14:0);F.v+=(tv-F.v)*Math.min(1,dt*(c.dB>0?1.6:.55));F.v=Math.max(14,F.v-(c.slow||0)*F.v*.5*dt);if(c.spn>0)F.v=Math.max(16,F.v-20*dt);
  F.hv+=((up?13:-10)-F.hv)*Math.min(1,dt*2.6);F.lv+=(st*27-F.lv)*Math.min(1,dt*3.2);F.h+=F.hv*dt;F.lat+=F.lv*dt;
  if(F.h>HU){F.h=HU;F.hv=Math.min(F.hv,0);}if(F.h<-HD){F.h=-HD;F.hv=Math.max(F.hv,0);}if(Math.abs(F.lat)>LW){F.lat=clamp(F.lat,-LW,LW);F.lv*=.8;}
  const s0=F.s;F.s+=F.v*dt;const i=F.s/RD.ds;
  for(const r of I.rings)if(s0<r.s&&F.s>=r.s&&!F.pass[r.n]&&Math.hypot(F.lat-r.lat,F.h-r.h)<r.r+1.6){F.pass[r.n]=1;F.c++;c.dB=Math.max(c.dB,1.1);c.dF=9;c.ring={n:r.n,c:F.c};if(F.c===I.rings.length){c.dB=3;c.note='輪をぜんぶ通った！';}}
  const p=at(F.s,F.lat,F.h),w=RD.w(Math.round(i));const y=yawAt(F.s)+Math.atan2(F.lv,F.v)*.8;let d=y-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*7);
  const ba=clamp(g1/120,0,1);c.rol+=(-(F.lv/27*.62+RD.k[w]*18)*ba-c.rol)*Math.min(1,dt*5);c.pit+=(clamp(RD.gr[w]+F.hv/F.v,-.42,.62)*ba-c.pit)*Math.min(1,dt*5);
  const op=c.p;c.v=[(p[0]-op[0])/dt,(p[1]-op[1])/dt,(p[2]-op[2])/dt];c.p=p;c.sp=c.vl=F.v;c.vs=0;c.r=0;c.air=4;c.hit*=Math.exp(-dt*6);query(p[0],p[2],w,c.q[4]);c.qc=c.q[4];for(const q of c.q)q.i=c.q[4].i;
  for(let k=0;k<4;k++){c.sus[k]+=(.06-c.sus[k])*Math.min(1,dt*10);c.w[k]*=1-dt;c.spin[k]=(c.spin[k]+c.w[k]*dt)%6.2832;c.slip[k]=0;c.gh[k]=p[1]-3;}c.rpm+=(c.c.red*(.5+.28*up)-c.rpm)*Math.min(1,dt*3);c.sPrev=c.qc.s;c.vy=c.vp=0;
  if(i>=I.wa){const y2=yawAt(F.s);c.fly=null;if(o.cap){F.v=Math.min(F.v,o.cap);c.dB=Math.min(c.dB,.3);}c.yaw=y2;c.v=[Math.cos(y2)*F.v,-.8,Math.sin(y2)*F.v];c.gh=c.gh.map(()=>p[1]);c.air=0;c.om=0;c.land=1.1;c.lockl=.35;c.note=o.land||'ボートに変身！';}},
 watch(c,dt){const q=c.qc;if(c.hold)return;if(q.i>=I.wo&&q.i<I.wa-20){this.wing(c);return;}const D=I.wo-q.i;if(D>0&&q.i>=I.t0&&c.vl<34&&c.in.th>.2){c.v[0]+=q.tx*9*dt;c.v[2]+=q.tz*9*dt;}Fly.watch.call(Fly,c,dt);
  if(RD.isBoat&&RD.isBoat(q.i)&&c.vl<11&&c.fin==null&&c.in.th>.3){c.v[0]+=q.tx*5*dt;c.v[2]+=q.tz*5*dt;}}});
