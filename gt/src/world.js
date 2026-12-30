// Shared parts for the courses that are not a mountain road: open course data, half pipes, jumps and tricks
import * as THREE from 'three';import {U,mat,clamp,lerp,sst,LAY} from './core.js';import {RD,query} from './road.js';import {T} from './terrain.js';
export const COURSES=[{id:'coast',name:'海と峠のロングコース',cup:'もみじカップ',d:'7.2km　海岸・赤い橋・トンネル・峠'},{id:'somen',name:'流しそうめん',cup:'びっくりカップ',d:'2.6km　竹の樋をすべり下り、大皿へジャンプ',one:1}];
export function flatTerrain(R,y=-400){const n=2048;T.h=new Float32Array(n*n).fill(y);T.m=new Uint8Array(n*n*4);const mk=(a,f,t)=>{const x=new THREE.DataTexture(a,1,1,f,t);x.needsUpdate=true;return x;};const h=mk(new Float32Array([y]),THREE.RedFormat,THREE.FloatType);h.internalFormat='R32F';U.uH.value=h;U.uM.value=U.uM2.value=mk(new Uint8Array([128,128,0,255]),THREE.RGBAFormat,THREE.UnsignedByteType);U.uTSh.value=mk(new Float32Array([-1000,0,0,1]),THREE.RGBAFormat,THREE.FloatType);}
export function curve(ctrl,ds=2,sm=4){const c=new THREE.CatmullRomCurve3(ctrl.map(p=>new THREE.Vector3(p[0],p[2],p[1])),true,'centripetal');c.arcLengthDivisions=8000;const M=Math.round(c.getLength()/ds/4)*4;const P=c.getSpacedPoints(M).slice(0,M);const w=i=>(i%M+M)%M;let a=P.map(p=>[p.x,p.z,p.y]);for(let q=0;q<2;q++)a=a.map((_,i)=>{const o=[0,0,0];for(let j=-sm;j<=sm;j++){const b=a[w(i+j)];o[0]+=b[0];o[1]+=b[1];o[2]+=b[2];}return o.map(v=>v/(2*sm+1));});let L=0;for(let i=0;i<M;i++){const b=a[w(i+1)];L+=Math.hypot(b[0]-a[i][0],b[1]-a[i][1]);}return{L,M,p:a.flat(),flags:new Array(M).fill(3),bridge:[0,0],tunnel:[0,0]};}
// position on the course in metres
export function at(s,lat,up){const j=s/RD.ds,i=Math.floor(j),f=j-i,a=RD.P(i,lat,up),b=RD.P(i+1,lat,up);return[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];}
export const yawAt=s=>{const i=RD.w(Math.round(s/RD.ds));return Math.atan2(RD.tz[i],RD.tx[i]);};
// ---- pipe cross-section
export const PF={f:3.6,R:6.2,th:.96,wl:.22};PF.rim=PF.f+PF.R*Math.sin(PF.th);PF.top=PF.R*(1-Math.cos(PF.th));
export const prof=u=>{u=Math.abs(u);if(u<=PF.f)return 0;const x=Math.min(u-PF.f,PF.R*.985);return PF.R-Math.sqrt(PF.R*PF.R-x*x);};
export const slope=u=>{const a=Math.abs(u);if(a<=PF.f)return 0;const x=Math.min(a-PF.f,PF.rim-PF.f);return Math.sign(u)*x/Math.sqrt(PF.R*PF.R-x*x);};
// ---- flying: over the lip of the pipe or across a gap. Runs instead of the tyre model.
const NAMES={sp:['1回転','2回転','3回転'],fl:['宙返り','2回宙返り','3回宙返り']};
export const Fly={lip(c,sg,out){const v=Math.max(14,c.sp);const T=clamp(1.02+out*.075,1.1,1.75);c.fly={k:'lip',t:0,T,sg,v,s:c.qc.s,l0:Math.abs(c.qc.lat),l1:PF.rim-3.0,o:.8+out*.16,H:G9*T*T/8*.85,n:0,tr:null,lt:0};this.go(c);},
 gap(c,g){const v=clamp(c.vl,g.vmin||26,60);const len=(g.b-g.a)*RD.ds+g.m;const T=len/v;const y0=c.p[1],b=g.b+g.m/RD.ds;c.fly={k:'gap',t:0,T,v,s:c.qc.s,len,lat:clamp(c.qc.lat,-3,3),y0,y1:RD.P(Math.round(b),0,0)[1]+(g.up||0),H:Math.max(1.2,G9*T*T/8),n:0,tr:null,lt:0,pt:c.pit};this.go(c);},
 go(c){c.dr=c.dE=0;c.fj=c.ix?(Math.random()<.5?.25+Math.random()*.2:9):0;},
 step(c,dt){const F=c.fly,I=c.in;F.t+=dt;const u=clamp(F.t/F.T,0,1);F.v=Math.max(12,F.v+((c.dB>0?5:.4)-c.slow*F.v*.5)*dt);if(F.k==='gap')F.v=F.len/F.T;F.s+=F.v*dt;const e=4*u*(1-u);let lat,p;
  if(F.k==='lip'){lat=F.sg*(lerp(F.l0,F.l1,u)+F.o*e);const h=lerp(prof(F.l0),prof(F.l1),u)+F.H*e;p=at(F.s,lat,h);c.rol=F.sg*(slope(F.l0)*(1-u)+slope(F.l1)*u+.25*e);c.pit=lerp(c.pit,RD.gr[RD.w(Math.round(F.s/RD.ds))]+.10*(1-2*u),Math.min(1,dt*8));}
  else{F.lat=clamp(F.lat+I.st*4.5*dt,-3.4,3.4);lat=F.lat;p=at(F.s,lat,0);p[1]=lerp(F.y0,F.y1,u)+F.H*e;c.rol*=1-dt*4;const vy=(F.y1-F.y0+4*F.H*(1-2*u))/F.T;c.pit=lerp(c.pit,clamp(vy/F.v,-.5,.5),Math.min(1,dt*3));}
  const y=yawAt(F.s)+(F.k==='lip'?-F.sg*.10*(1-u)+(-F.sg)*.05:0);let d=y-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*9);
  const op=c.p;c.v=[(p[0]-op[0])/dt,(p[1]-op[1])/dt,(p[2]-op[2])/dt];if(Math.hypot(...c.v)>90)c.v=[Math.cos(y)*F.v,0,Math.sin(y)*F.v];c.p=p;c.sp=c.vl=F.v;c.vs=0;c.r=0;c.air=4;c.hit*=Math.exp(-dt*6);query(p[0],p[2],c.q[4].i,c.q[4]);c.qc=c.q[4];for(const q of c.q)q.i=c.q[4].i;
  for(let i=0;i<4;i++){c.sus[i]+=(.06-c.sus[i])*Math.min(1,dt*10);c.w[i]=F.v/c.wr;c.spin[i]=(c.spin[i]+c.w[i]*dt)%6.2832;c.slip[i]=0;c.gh[i]=p[1]-3;}c.rpm+=(c.c.red*(.45+.5*I.th)-c.rpm)*Math.min(1,dt*5);
  // tricks
  const pr=I.hb&&!F.hb;F.hb=I.hb;let want=pr;if(c.ix&&F.t>c.fj){want=1;c.fj=9;}if(want&&!F.tr&&F.T-F.t>.40){F.tr={k:Math.abs(I.st)>.25?'sp':'fl',d:I.st>=0?1:-1,t:0};F.n++;F.kd=F.tr.k;}
  c.vy=0;c.vp=0;if(F.tr){const Q=F.tr;Q.t+=dt/.52;const q=Math.min(1,Q.t),a=6.2832*(q*q*(3-2*q));if(Q.k==='sp')c.vy=a*Q.d;else c.vp=a*(F.k==='gap'?-1:1);if(Q.t>=1)F.tr=null;}
  c.sPrev=c.qc.s;
  if(u>=1){const bad=F.tr&&F.tr.t<.72;const n=F.n;c.fly=null;c.vy=c.vp=0;const y2=yawAt(F.s);const li=F.k==='lip'?-F.sg*2.6:0;const cy=Math.cos(y2),sy=Math.sin(y2);c.v=[cy*F.v-sy*li,F.k==='gap'?-1:-.5,sy*F.v+cy*li];c.yaw=y2-(F.k==='lip'?F.sg*.05:0);c.gh=c.gh.map(()=>p[1]);c.p[1]+=.02;c.air=0;c.land=F.k==='gap'?1:.5;c.lockl=.35;if(bad){c.slT=.5;c.land=1.2;c.note='着地が乱れた';}else if(n){c.dB=Math.max(c.dB,.55+.45*n);c.dF=9;c.kick=Math.min(3,n);c.note=NAMES[F.kd][Math.min(2,n-1)];}}},
 // called every frame while driving
 watch(c,dt){if(c.lockl>0)c.lockl-=dt;const q=c.qc;if(c.hold)return;for(const g of RD.gaps||[]){const d=RD.w(q.i-g.a);if(d<=(g.b-g.a)*.5+2){this.gap(c,g);return;}const D=RD.w(g.a-q.i);if(D<45&&c.vl<(g.vmin||26)+2){const a=9*dt;c.v[0]+=q.tx*a;c.v[2]+=q.tz*a;}}
  if(RD.isPipe(q.i)){const lv=-c.v[0]*q.tz+c.v[2]*q.tx,sg=Math.sign(q.lat);const near=(RD.gaps||[]).some(g=>RD.w(g.a-q.i)<34);if(near){const a=-q.lat*1.6-lv*2.2;c.v[0]+=-q.tz*a*dt;c.v[2]+=q.tx*a*dt;}else if(!c.ix&&c.sp>13&&Math.abs(q.lat)>1&&c.in.st*sg>.3){const a=sg*Math.max(0,8.8-lv*sg)*5*Math.min(1,c.in.st*sg*1.3);c.v[0]+=-q.tz*a*dt;c.v[2]+=q.tx*a*dt;if(Math.abs(q.lat)>PF.rim-1.25&&lv*sg>1.9&&!(c.lockl>0))this.lip(c,sg,Math.min(9,lv*sg));}else if(Math.abs(q.lat)>PF.rim-1.25&&lv*sg>1.9&&!(c.lockl>0)&&c.sp>13)this.lip(c,sg,Math.min(9,lv*sg));if(c.vl<13&&c.fin==null){c.v[0]+=q.tx*5*dt;c.v[2]+=q.tz*5*dt;}}}};
const G9=9.81;
// lookup of the course frame for things that move along it on the graphics card
export function frameTex(){const M=RD.M,a=new Float32Array(M*2*4);for(let i=0;i<M;i++){a.set([RD.x[i],RD.y[i],RD.z[i],RD.bk[i]],i*4);a.set([RD.tx[i],RD.gr[i],RD.tz[i],0],(M+i)*4);}const t=new THREE.DataTexture(a,M,2,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t;}
export const FRM=()=>`uniform highp sampler2D uFrm;vec3 onC(float s,float lat,float up,out vec3 T,out vec3 S){float j=s/${RD.ds.toFixed(6)};float i=floor(j),f=j-i;int a=int(mod(i,${RD.M}.)),b=int(mod(i+1.,${RD.M}.));vec4 p=mix(texelFetch(uFrm,ivec2(a,0),0),texelFetch(uFrm,ivec2(b,0),0),f);vec3 t=mix(texelFetch(uFrm,ivec2(a,1),0),texelFetch(uFrm,ivec2(b,1),0),f).xyz;T=normalize(t);S=normalize(vec3(-t.z,0.,t.x));return p.xyz+S*lat+vec3(0.,up-lat*p.w,0.);}`;
// mesh builder: indexed, chunked along the course
export class Strip{constructor(){this.p=[];this.n=[];this.a=[];this.ix=[];}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));g.setAttribute('ra',new THREE.BufferAttribute(new Float32Array(this.a),4));g.setIndex(this.ix);g.computeBoundingSphere();return g;}}
// pipe mesh: ra = s, across, kind(0 inside,1 cut edge,2 outside), height
export function pipe(i0,i1,m,scene,o={}){const pts=[];const N=15,tk=o.tk??.85;for(let j=-N;j<=N;j++){const th=Math.abs(j)/N,sg=Math.sign(j);let u,h;if(th<.36){u=PF.f*th/.36;h=0;}else{const a=(th-.36)/.64*PF.th;u=PF.f+PF.R*Math.sin(a);h=PF.R*(1-Math.cos(a));}pts.push([sg*u,Math.max(h,o.dry?0:PF.wl*.98),0,h]);}
 const RO=PF.R+tk;const a1=PF.th;const out=[];for(let j=N;j>=-N;j--){const th=Math.abs(j)/N,sg=Math.sign(j);let u,h;if(th<.36){u=PF.f*th/.36;h=-tk;}else{const a=(th-.36)/.64*a1;u=PF.f+RO*Math.sin(a);h=PF.R-RO*Math.cos(a);}out.push([sg*u,h,2,h]);}
 const A=pts[pts.length-1],B=out[0],C=pts[0],D=out[out.length-1];const rows=[pts,[[...A.slice(0,2),1,A[3]],[...B.slice(0,2),1,A[3]]],out,[[...D.slice(0,2),1,A[3]],[...C.slice(0,2),1,A[3]]]];
 const CH=30;for(let s=i0;s<i1;s+=CH){const S=new Strip,e=Math.min(i1,s+CH);const W=[];for(let i=s;i<=e;i++){const w=RD.w(i);for(const r of rows)for(let j=0;j<r.length;j++){const q=r[j],a=r[Math.max(0,j-1)],b=r[Math.min(r.length-1,j+1)];let nl=-(b[1]-a[1]),nu=b[0]-a[0];const l=Math.hypot(nl,nu)||1;nl/=l;nu/=l;S.p.push(...RD.P(i,q[0],q[1]));S.n.push(-RD.tz[w]*nl,nu,RD.tx[w]*nl);S.a.push(i*RD.ds,q[0]+(q[2]===2?100:0),q[2],q[3]);if(i===s)W.push(j<r.length-1);}}
  const K=W.length;for(let i=0;i<e-s;i++)for(let j=0;j<K;j++)if(W[j]){const a=i*K+j;S.ix.push(a,a+1,a+K,a+1,a+K+1,a+K);}const me=new THREE.Mesh(S.geo(),m);me.layers.enable(LAY.CUBE);me.renderOrder=10;scene.add(me);}}
export const rot=(v,c)=>v;
