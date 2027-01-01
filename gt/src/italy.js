// イタリアひとめぐり: up the stands of a giant Colosseum, over an aqueduct, round the Leaning Tower,
// a flight on Leonardo's wings above Florence, Castel del Monte, Alberobello and Etna, and a boat race through Venice
import {clamp,lerp,sst} from './core.js';import {RD,setRoad,query} from './road.js';
import {curve,at,yawAt,PF,prof,slope,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './italy_view.js';
const PI=Math.PI;
// ---- places
export const CO={a:186,b:154},PT={x:1230,z:420,r:31,R:46,y0:4,h:176,tl:.085,n:3},SEA=2590;
// the tower leans towards +x: everything that belongs to it goes through this
export const lean=(x,y,z)=>[PT.x+(x-PT.x)+(y-PT.y0)*PT.tl,y-(x-PT.x)*PT.tl,z];
const colo=()=>{const o=[],n=24;for(let k=0;k<=n;k++){const u=k/n,a=PI+.12+u*(PI*2*1.35-.12);o.push([Math.cos(a)*lerp(92,164,u),Math.sin(a)*lerp(70,132,u),lerp(4.5,60,u)]);}return o;};
const helix=()=>{const o=[],n=PT.n*14;for(let k=0;k<=n;k++){const u=k/n,a=PI/2-u*PT.n*PI*2,p=lean(PT.x+Math.cos(a)*PT.R,PT.y0+PT.h*u,PT.z+Math.sin(a)*PT.R);o.push([p[0],p[2],p[1]]);}return o;};
const CT=()=>{const top=helix().pop(),tx=top[0],tz=top[1],ty=top[2];return[[-90,430,2.5],[-90,360,2.5],[-90,290,2.5],[-90,220,2.5],[-91,150,2.7],[-92,80,3.3],[-92,40,3.8],
 ...colo(),[126,-88,62],[150,-69,64.5],[172,-52,67],[215,-20,58],[262,12,52],[330,38,50],[400,20,49],[458,-38,47],[530,-62,45],[596,-20,43],[640,48,41],[712,84,38],[780,48,34],[838,-10,30],[905,-16,25],[952,44,20],[948,120,15],[900,182,11],[880,258,8],[925,328,6],[985,372,5],[1030,430,4],[1092,468,4],[1160,467,4],
 ...helix(),[tx+40,tz,ty+4],[tx+72,tz,ty+10],[tx+130,tz-4,ty+16],[1480,440,196],[1600,370,196],[1730,350,186],[1850,410,178],[1960,500,178],[2080,520,188],[2190,450,178],[2290,360,148],[2400,310,104],[2510,300,58],[2620,304,20],[2700,308,2],[2760,308,0],[2830,306,0],
 [2910,280,0],[2980,220,0],[3060,196,0],[3130,236,0],[3160,310,0],[3130,390,0],[3070,452,0],[3062,530,0],[3120,590,0],[3200,590,0],[3262,536,0],[3282,456,0],[3290,376,0],[3340,312,0],[3420,300,0],[3482,350,0],[3494,430,0],[3470,510,0],[3484,590,0],[3550,636,0],[3630,620,0],[3690,560,0],[3770,530,0],[3860,530,0],[3960,530,0],[4060,530,-2],[4140,600,-60],[4000,1300,-90],[2200,1700,-90],[200,1500,-90],[-80,1100,-60],[-90,800,-10],[-90,720,2.5],[-90,640,2.5],[-90,570,2.5],[-90,500,2.5]];};
export const I={};
// ---- waves on the lagoon (metres), shared by physics and the boats
export const SEAT={t:0};export const wave=(x,z,t=SEAT.t)=>.10*Math.sin(x*.21+z*.07-t*1.7)+.07*Math.sin(-x*.10+z*.26-t*2.1)+.04*Math.sin(x*.33-z*.29+t*2.9);
// ---- flying on wings: hold the drift button to climb, let go to sink and gain speed
const Wing={...Fly,
 wing(c){const q=c.qc;c.fly={k:'wing',t:0,s:q.s,v:clamp(c.vl,30,52),lat:q.lat,lv:0,h:0,hv:7,n:0,tr:null,lt:0,pass:{},c:0};this.go(c);c.note='ダ・ビンチの翼！　ドリフトを押すと上昇';},
 step(c,dt){const F=c.fly;if(F.k!=='wing')return Fly.step(c,dt);const J=c.in;F.t+=dt;
  const g0=(F.s/RD.ds-I.wo)*RD.ds,g1=(I.wa-F.s/RD.ds)*RD.ds,LW=Math.min(46,7+Math.max(0,g0)*.30,8+Math.max(0,g1)*.16),HU=Math.min(34,3+Math.max(0,g0)*.28,Math.max(0,g1)*.13),HD=Math.min(36,Math.max(0,g0)*.25,Math.max(0,g1)*.13,Math.max(0,RD.y[RD.w(Math.round(F.s/RD.ds))]-6));
  let up=J.hb?1:0,st=J.st;
  if(c.drv){ // rivals steer for the next ring, each a little different
   const r=I.rings.find(r=>r.s>F.s+12),on=r&&r.s-F.s<320;const tl=on?r.lat+((c.ix||0)%5-2)*1.6:0,th=on?r.h:0;st=clamp((tl-F.lat)*.12-F.lv*.06,-1,1);F.ai=F.ai?F.h<th+2:F.h<th-2;up=F.ai?1:0;}
  const tv=(up?41:51)+(c.dB>0?15:0)-(J.br>.3?14:0);F.v+=(tv-F.v)*Math.min(1,dt*(c.dB>0?1.6:.55));F.v=Math.max(14,F.v-(c.slow||0)*F.v*.5*dt);if(c.spn>0)F.v=Math.max(16,F.v-20*dt);
  F.hv+=((up?13:-10)-F.hv)*Math.min(1,dt*2.6);F.lv+=(st*27-F.lv)*Math.min(1,dt*3.2);F.h+=F.hv*dt;F.lat+=F.lv*dt;
  if(F.h>HU){F.h=HU;F.hv=Math.min(F.hv,0);}if(F.h<-HD){F.h=-HD;F.hv=Math.max(F.hv,0);}if(Math.abs(F.lat)>LW){F.lat=clamp(F.lat,-LW,LW);F.lv*=.8;}
  const s0=F.s;F.s+=F.v*dt;const i=F.s/RD.ds;
  for(const r of I.rings)if(s0<r.s&&F.s>=r.s&&!F.pass[r.n]&&Math.hypot(F.lat-r.lat,F.h-r.h)<r.r+1.6){F.pass[r.n]=1;F.c++;c.dB=Math.max(c.dB,1.1);c.dF=9;c.ring={n:r.n,c:F.c};if(F.c===I.rings.length){c.dB=3;c.note='輪をぜんぶ通った！';}}
  const p=at(F.s,F.lat,F.h),w=RD.w(Math.round(i));const y=yawAt(F.s)+Math.atan2(F.lv,F.v)*.8;let d=y-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*7);
  const ba=clamp(g1/120,0,1);c.rol+=(-(F.lv/27*.62+RD.k[w]*18)*ba-c.rol)*Math.min(1,dt*5);c.pit+=(clamp(RD.gr[w]+F.hv/F.v,-.42,.42)*ba-c.pit)*Math.min(1,dt*5);
  const op=c.p;c.v=[(p[0]-op[0])/dt,(p[1]-op[1])/dt,(p[2]-op[2])/dt];c.p=p;c.sp=c.vl=F.v;c.vs=0;c.r=0;c.air=4;c.hit*=Math.exp(-dt*6);query(p[0],p[2],w,c.q[4]);c.qc=c.q[4];for(const q of c.q)q.i=c.q[4].i;
  for(let k=0;k<4;k++){c.sus[k]+=(.06-c.sus[k])*Math.min(1,dt*10);c.w[k]*=1-dt;c.spin[k]=(c.spin[k]+c.w[k]*dt)%6.2832;c.slip[k]=0;c.gh[k]=p[1]-3;}c.rpm+=(c.c.red*(.5+.28*up)-c.rpm)*Math.min(1,dt*3);c.sPrev=c.qc.s;c.vy=c.vp=0;
  if(i>=I.wa){const y2=yawAt(F.s);c.fly=null;c.yaw=y2;c.v=[Math.cos(y2)*F.v,-.8,Math.sin(y2)*F.v];c.gh=c.gh.map(()=>p[1]);c.air=0;c.om=0;c.land=1.1;c.lockl=.35;c.note='ボートに変身！';}},
 watch(c,dt){const q=c.qc;if(c.hold)return;if(q.i>=I.wo&&q.i<I.wa-20){this.wing(c);return;}const D=I.wo-q.i;if(D>0&&D<60&&c.vl<30){c.v[0]+=q.tx*10*dt;c.v[2]+=q.tz*10*dt;}Fly.watch.call(Fly,c,dt);
  if(RD.isBoat(q.i)&&c.vl<11&&c.fin==null&&c.in.th>.3){c.v[0]+=q.tx*5*dt;c.v[2]+=q.tz*5*dt;}}};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly:Wing});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,cin=near(-91,150,0,300),c0=near(-92,20,cin,cin+120),g1=near(172,-52,c0+480,c0+700),l1=near(262,12,g1,g1+120),aq1=near(905,-16,l1,l1+600),t0=near(PT.x,PT.z+PT.R,aq1,aq1+700);
 const top=helix().pop();let t1=t0;while(RD.y[t1]<top[2]-2)t1++;const wo=near(top[0]+72,top[1],t1,t1+100),wa=near(2740,308,wo,wo+1100),ria=near(3290,400,wa,wa+900),fin=near(3790,530,ria,ria+900),end=near(3960,530,fin,fin+200),g2=near(3482,370,ria,fin),l2=g2+15;
 Object.assign(I,{s0,cin,c0,g1,l1,aq1,t0,t1,wo,wa,ria,g2,l2,fin,end,top});
 for(let i=wa;i<end+20;i++){RD.y[i]=0;RD.gr[i]=0;RD.bk[i]=0;}
 RD.gaps=[{a:g1,b:l1-8,m:12,vmin:27},{a:g2,b:l2,m:10,vmin:24,up:.1}];const gap=i=>i>g1&&i<l1-5;
 const W=new Float32Array(M);for(let i=c0;i<=g1+1;i++)W[i]=sst(c0,c0+16,i)*(1-sst(g1-14,g1-2,i));I.W=W;
 // a ramp floats in the canal
 for(let i=g2-9;i<=g2;i++)RD.y[i]=1.5*((i-g2+9)/9)**1.4;for(let i=g2-8;i<=g2;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.isPipe=i=>W[RD.w(i)]>.9&&!gap(RD.w(i));RD.isFlat=i=>W[RD.w(i)]<.5;const boat=i=>i>=wa&&i<=end+20;RD.isBoat=i=>boat(RD.w(i));
 // the way round the tower leans into the bend
 const tb=i=>sst(t0-10,t0+14,i)*(1-sst(t1-16,t1+2,i));for(let i=t0-12;i<t1+4;i++){RD.bk[i]=lerp(RD.bk[i],-.15,tb(i));RD.vmaxB[i]*=1+.16*tb(i);}
 for(let i=wa;i<=end;i++)RD.vmaxB[i]*=i<wa+190?.90:1.02;
 RD.slope=q=>slope(q.lat)*W[q.i];RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+prof(q.lat)*W[q.i]+(boat(q.i)&&!(q.i>g2-9&&q.i<=g2)?wave(x,z):0);
 // open water at both ends, a canal in between
 I.open=i=>Math.max(1-sst(wa+70,wa+130,i),sst(fin-30,fin+4,i));
 I.wid=i=>i>=wa&&i<end+20?(i>g2-14&&i<l2+4?8.2:lerp(11.5,17,I.open(i))):i>=t0-4&&i<t1+12?6.7:W[i]<.5?7.4:PF.rim+.1;RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[c0+60,c0+300,l1+60,l1+290,t0+120,t0+330,wa+80,wa+300,ria+40,l2+70].map(Math.round);RD.world='italy';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 // golden rings in the sky: s, sideways, up
 const n=10,a=wo+75,b=wa-95,LA=[0,14,24,10,-12,-26,-12,8,18,4],HI=[6,16,4,-14,-22,-6,14,20,4,-2];I.rings=LA.map((lat,k)=>({n:k,s:lerp(a,b,k/(n-1))*RD.ds,lat,h:HI[k],r:6.2}));
 return I;}
