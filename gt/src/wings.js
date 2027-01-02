// Leonardo's wings: the flight that two courses share. I: wo (take-off sample), wa (landing sample), t0 (start of the run-up), box (items in the sky)
import {clamp} from './core.js';import {RD,query} from './road.js';import {at,yawAt,Fly} from './world.js';
// options: up, land (messages), floor, pad (metres before the landing without diving below the path), cap (landing speed), wide, high, deep (how far from the path one may fly), home (metres before the landing where strays are brought back)
// ---- flying on wings: up and down on the stick or the arrows. Left alone the car follows the course through the sky and drifts back to its middle; rings with items and money wind along it
export const wings=(I,o={})=>({...Fly,
 wing(c){const q=c.qc;c.fly={k:'wing',t:0,s:q.s,v:clamp(c.vl,30,52),lat:q.lat,lv:0,h:0,hv:7,n:0,tr:null,lt:0,pass:{},c:0};this.go(c);c.note=o.up||'ダ・ビンチの翼！　輪をくぐろう！';},
 // how wide the sky is here: as far as the course allows, and never past the middle of a bend
 wid(i){if(!I.wd||I.wdM!==RD.M){I.wdM=RD.M;const a=I.wd=[];for(let j=I.wo-4;j<=I.wa+4;j++){let k=0;for(let q=-30;q<=30;q+=3)k=Math.max(k,Math.abs(RD.k[RD.w(j+q)]));a.push(Math.min(o.wide||46,.55/Math.max(k,1e-4)));}for(let q=1;q<a.length;q++)a[q]=Math.min(a[q],a[q-1]+.9);for(let q=a.length-2;q>=0;q--)a[q]=Math.min(a[q],a[q+1]+.9);}return I.wd[clamp(Math.round(i)-I.wo+4,0,I.wd.length-1)];},
 // room to the sides, above and below at a place s on the way
 room(s){const g0=Math.max(0,s-I.wo*RD.ds),g1=Math.max(0,I.wa*RD.ds-s),i=s/RD.ds;return[Math.min(this.wid(i),7+g0*.5),Math.min(o.high||50,3+g0*.28,g1*.13),Math.min(o.deep||36,g0*.25,Math.max(0,g1-(o.pad||0))*.13,Math.max(0,RD.y[RD.w(Math.round(i))]-(o.floor||6)))];},
 // where the needle points, and how far it still is along the way
 ahead:s=>[at(Math.min(s+170,I.wa*RD.ds),0,0),Math.max(0,I.wa*RD.ds-s)],
 home:()=>I.wa*RD.ds-(o.home||130),
 // rings along the way, winding gently to the sides, up and down; at some places two side by side to choose from. Towards the landing they come back to the middle.
 // [s, sideways, up, 1: item or 0: money]. Everything follows from the way itself, so a changed course needs no new numbers
 sky(){const a=I.wo*RD.ds+95,b=this.home()-15,n=Math.max(4,Math.round((b-a)/72)),L=[];let x0=0,y0=0;for(let k=0;k<=n;k++){const s=a+(b-a)*k/n,[w,u,d]=this.room(s),end=clamp((n-k)/2,0,1),two=k%3===2&&k<n-1&&w>34,W=Math.max(0,Math.min(w-9-(two?11:0),26)),g=(b-a)/n/72;
   let x=Math.sin(k*1.9+.6)*W*end,y=Math.sin(k*1.25+.4);y=(y>0?y*Math.min(13,Math.max(0,u-9)):y*Math.min(12,Math.max(0,d-9)))*end;x=x0+clamp(x-x0,-15*g,15*g);y=y0+clamp(y-y0,-9*g,9*g);x0=x;y0=y;
   if(two){const q=k%2?1:-1;L.push([s,x-11*q,y,1],[s,x+11*q,y,0]);}else L.push([s,x,y,k%3===0?1:0]);}I.box=L;return L;},
 step(c,dt){const F=c.fly;if(F.k!=='wing')return Fly.step(c,dt);const J=c.in;F.t+=dt;const sH=this.home(),[LW,HU,HD]=this.room(F.s),g1=(I.wa-F.s/RD.ds)*RD.ds;let ud=clamp(J.ud||0,-1,1),st=J.st;
  if(c.drv){ // rivals look for an item that is not too far off their way, then for the landing
   if(!F.to||F.to[0]<F.s+15){const q=(I.box||[]).filter(b=>b[0]>F.s+45&&b[0]<F.s+190&&Math.abs(b[1]-F.lat)<34);F.to=q.length?q[((c.ix||0)*7+(F.n++))%q.length]:[F.s+120,F.lat*.6,0];}
   const end=sH-F.s<230+Math.abs(F.lat)*2.2,tl=end?((c.ix||0)%5-2)*1.6:F.to[1]+((c.ix||0)%5-2)*1.9,th=end?0:F.to[2];st=clamp((tl-F.lat)*.10-F.lv*.05,-1,1);ud=clamp((th-F.h)*.16-F.hv*.05,-1,1);}
  const up=Math.max(0,ud);const tv=46-5*ud+(c.dB>0?15:0)-(J.br>.3?14:0);F.v+=(tv-F.v)*Math.min(1,dt*(c.dB>0?1.6:.55));F.v=Math.max(14,F.v-(c.slow||0)*F.v*.5*dt);if(c.spn>0)F.v=Math.max(16,F.v-20*dt);
  // past the gate the way is narrow. Anybody off to the side hangs there and is carried straight across to the middle first: no metre is gained on the way
  let go=1;const off=Math.abs(F.lat)-7;
  if(F.s>=sH&&!F.ok){if(off<=0)F.ok=1;else{if(!F.hm){F.hm=.001;c.note='着地点の正面へ戻ります';}F.hm=Math.min(1,F.hm+dt*2.2);go=Math.max(1-F.hm,1-clamp(off/9,0,1));F.lv+=(-Math.sign(F.lat)*(12+Math.min(18,off*.5))-F.lv)*Math.min(1,dt*3);F.lat+=F.lv*dt;st=0;}}
  if(!F.hm||F.ok){const S=F.ok?Math.max(7,Math.abs(F.lat)):LW;F.lv+=(st*(F.ok?16:32)-(1-Math.min(1,Math.abs(st)*3))*clamp(F.lat*.10,-6,6)-F.lv)*Math.min(1,dt*3.2);F.lat+=F.lv*dt;if(Math.abs(F.lat)>S){F.lat=clamp(F.lat,-S,S);F.lv*=.8;}}
  F.hv+=(ud*15-F.hv)*Math.min(1,dt*3.2);F.h+=F.hv*dt;
  if(F.h>HU){F.h+=(HU-F.h)*Math.min(1,dt*5);F.hv=Math.min(F.hv,0);}if(F.h<-HD){F.h+=(-HD-F.h)*Math.min(1,dt*5);F.hv=Math.max(F.hv,0);}
  // flying across costs way along, and the inside of a bend is shorter, as in a real sky
  const a0=at(F.s,F.lat,0),a1=at(F.s+2,F.lat,0),den=clamp(Math.hypot(a1[0]-a0[0],a1[2]-a0[2])/2,.5,1.8);F.s+=Math.sqrt(Math.max(F.v*F.v*.3,F.v*F.v-F.lv*F.lv))/den*go*dt;const i=F.s/RD.ds;
  const p=at(F.s,F.lat,F.h),w=RD.w(Math.round(i));const y=yawAt(F.s)+Math.atan2(F.lv,F.v)*.8;let d=y-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*7);
  const ba=clamp(g1/120,0,1);c.rol+=(-(F.lv/27*.62+RD.k[w]*18)*ba-c.rol)*Math.min(1,dt*5);c.pit+=(clamp(RD.gr[w]+F.hv/F.v,-.42,.62)*ba-c.pit)*Math.min(1,dt*5);
  const op=c.p;c.v=[(p[0]-op[0])/dt,(p[1]-op[1])/dt,(p[2]-op[2])/dt];c.p=p;c.sp=c.vl=F.v*Math.max(.25,go);c.vs=0;c.r=0;c.air=4;c.hit*=Math.exp(-dt*6);query(p[0],p[2],w,c.q[4]);c.qc=c.q[4];for(const q of c.q)q.i=c.q[4].i;
  for(let k=0;k<4;k++){c.sus[k]+=(.06-c.sus[k])*Math.min(1,dt*10);c.w[k]*=1-dt;c.spin[k]=(c.spin[k]+c.w[k]*dt)%6.2832;c.slip[k]=0;c.gh[k]=p[1]-3;}c.rpm+=(c.c.red*(.5+.28*up)-c.rpm)*Math.min(1,dt*3);c.sPrev=c.qc.s;c.vy=c.vp=0;
  if(i>=I.wa){const y2=yawAt(F.s);c.fly=null;if(o.cap){F.v=Math.min(F.v,o.cap);c.dB=Math.min(c.dB,.3);}c.yaw=y2;c.v=[Math.cos(y2)*F.v,-.8,Math.sin(y2)*F.v];c.gh=c.gh.map(()=>p[1]);c.air=0;c.om=0;c.land=1.1;c.lockl=.35;c.note=o.land||'ボートに変身！';}},
 watch(c,dt){const q=c.qc;if(c.hold)return;if(q.i>=I.wo&&q.i<I.wa-20){this.wing(c);return;}const D=I.wo-q.i;if(D>0&&q.i>=I.t0&&c.vl<34&&c.in.th>.2){c.v[0]+=q.tx*9*dt;c.v[2]+=q.tz*9*dt;}Fly.watch.call(Fly,c,dt);
  if(RD.isBoat&&RD.isBoat(q.i)&&c.vl<11&&c.fin==null&&c.in.th>.3){c.v[0]+=q.tx*5*dt;c.v[2]+=q.tz*5*dt;}}});
