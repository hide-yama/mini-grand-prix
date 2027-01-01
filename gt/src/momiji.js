// もみじ峠: a real mountain in autumn. Road station by the lake, hairpins, summit tea house, maple tunnel, jump over a stream, red bridge, a thousand gates
import * as THREE from 'three';import {U,Q,mat,rng,clamp,LAY} from './core.js';import {RD} from './road.js';import {hAt} from './terrain.js';import {Kit,atlas,near} from './kit.js';import {Fly} from './world.js';
const F='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Hiragino Sans","Noto Sans JP",serif',FG='"Hiragino Sans","Noto Sans JP",sans-serif';
let I={};
export const CFG={aut:1,nostand:1,arch:34,menu:0,sg:[['山頂の茶屋','もみじ峠','湖ぞい'],['赤い橋','千本鳥居','道の駅']],lit:[130,-326,-180,-328]};
export function setup(){const n=(x,z)=>near(x,z);I={tea:n(214,-326),st:n(-330,428),av0:n(130,-326),av1:n(-180,-336),t0:n(-806,278),t1:n(-826,460),g:RD.gapi[0]};CFG.menu=I.av0+75;RD.boxW=RD.SX;const ps=(x,z,sd,c)=>[n(x,z),sd,c];CFG.signs=[[n(190,425),[0,256,384,256]],[n(-620,-334),[384,256,384,256]]];CFG.spect=[ps(-440,447,-1,12),ps(-390,447,-1,10),[I.tea-28,1,14],[I.tea-4,1,12],ps(-774,-160,-1,10),ps(-775,-88,1,9),ps(-2,100,1,9),ps(6,-40,1,9),ps(440,30,-1,10),ps(-120,402,-1,8)];RD.cfg=CFG;
 CFG.tight=i=>(i>I.av0-6&&i<I.av1+6||i>I.t0-6&&i<I.t1+6||Math.abs(i-I.tea)<30||i>RD.M-12)?5.7:0;
 const[a,b]=I.g;RD.gaps=[{a:a-1,b,m:16,vmin:19,up:.12}];RD.Fly=Fly;}
const RED=[.46,.030,.007],BLK=[.03,.03,.032],WD=[.20,.115,.06],WL=[.66,.60,.48],TL=[.10,.115,.13],P0=[0,.62,0,0],P1=[0,.8,0,0],TX=[0,.85,2,0];
// a gate: half width w, height h
function torii(k,w,h,r,plate){const lean=.02*h;for(const s of[-1,1]){k.cyl([0,-1.5,s*(w+lean)],[0,h,s*(w-lean)],r,r*.88,RED,P0,18,0);k.cyl([0,-1.5,s*(w+lean)],[0,.75*r*2.2,s*(w+lean*.8)],r*1.18,r*1.16,BLK,P0,18);k.box(0,h-.02,s*(w-lean),r*1.35,r*.16,r*1.35,BLK,P0);}
 k.box(0,h*.80,0,r*.38,r*.62,w+r*3.2,RED,P0);const N=14,L=w+r*5.2,up=u=>r*2.2*Math.pow(Math.abs(u),2.6);for(let i=0;i<N;i++){const u0=-1+2*i/N,u1=-1+2*(i+1)/N,z0=u0*L,z1=u1*L,a=h+r*.2,b=r*1.5,e=r*.95;for(const[y0,y1,x,c]of[[a,a+b,r*.72,RED],[a+b,a+b+r*1.0,r*1.0,RED],[a+b+r*1.0,a+b+r*1.45,r*1.18,BLK]]){const q=(z,u,y,X)=>[X,y+up(u),z];k.quad(q(z0,u0,y0,x),q(z1,u1,y0,x),q(z1,u1,y1,x),q(z0,u0,y1,x),c,P0,[1,0,0]);k.quad(q(z0,u0,y0,-x),q(z1,u1,y0,-x),q(z1,u1,y1,-x),q(z0,u0,y1,-x),c,P0,[-1,0,0]);k.quad(q(z0,u0,y1,-x),q(z1,u1,y1,-x),q(z1,u1,y1,x),q(z0,u0,y1,x),c,P0,[0,1,0]);k.quad(q(z0,u0,y0,-x),q(z1,u1,y0,-x),q(z1,u1,y0,x),q(z0,u0,y0,x),c,P0,[0,-1,0]);if(i===0||i===N-1){const z=i?z1:z0,u=i?u1:u0;k.quad(q(z,u,y0,-x),q(z,u,y0,x),q(z,u,y1,x),q(z,u,y1,-x),c,P0,[0,0,Math.sign(z)]);}}}
 if(plate){k.box(0,h*.90,0,r*.5,h*.075,h*.052,BLK,P0);for(const s of[-1,1])k.card(s*(r*.5+.02),h*.90,0,h*.044,h*.066,plate,0,s*Math.PI/2);}}
// paper lantern on a post
const lamp=(k,x,y,z)=>{k.cyl([x,y-.24,z],[x,y,z],.10,.17,[1,.62,.28],[0,.8,0,2.2],10,0);k.cyl([x,y,z],[x,y+.24,z],.17,.10,[1,.62,.28],[0,.8,0,2.2],10,0);k.box(x,y+.27,z,.09,.03,.09,BLK,P0);k.box(x,y-.27,z,.09,.03,.09,BLK,P0);};
export function build(scene,api){const k=new Kit,r=rng(31);const T=atlas(1024,x=>{const R=(a,b,w,h,f)=>{x.fillStyle=f;x.fillRect(a,b,w,h);};const S=(t,a,b,s,f,w=700,fn=F)=>{x.fillStyle=f;x.font=`${w} ${s}px ${fn}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,a,b);};const V=(t,a,b,s,f,d,w=700)=>[...t].forEach((c,i)=>S(c,a,b+i*d,s,f,w));
  R(0,0,768,128,'#3a2413');x.strokeStyle='#c9a15a';x.lineWidth=6;x.strokeRect(10,10,748,108);S('道の駅　MINIもみじの里',384,68,60,'#f6ead0',800);
  R(768,0,128,192,'#17120e');x.strokeStyle='#d8b25c';x.lineWidth=6;x.strokeRect(776,8,112,176);V('紅葉峠',832,42,46,'#e9c469',52);
  R(0,128,512,96,'#1d3557');for(let i=1;i<5;i++)R(i*102,128+20,3,76,'#0d1a2c');S('峠　の　茶　屋',256,172,54,'#f4eddb',800);
  const N=(X,c,t,f)=>{R(X,256,96,320,c);V(t,X+48,300,54,f,62);};N(0,'#b3201a','だんご','#fff');N(96,'#f3e9d2','甘酒','#b3201a');N(192,'#e07a1c','新そば','#fff');N(288,'#2c5a3a','栗ごはん','#fff');N(384,'#b3201a','もみじ','#fff');
  const D=(X,c)=>{R(X,256,160,320,c);R(X+12,272,136,150,'#dfe9f2');for(let j=0;j<3;j++)for(let i=0;i<6;i++){R(X+18+i*22,280+j*46,15,34,['#c3151c','#1e6b3a','#e8b51e','#2456a6','#f1f1ee','#7a3b18'][(i+j*2)%6]);}R(X+12,440,136,60,'#20242a');R(X+100,520,40,40,'#0c0d0f');S('つめた〜い',X+66,470,20,'#8fd0ff',700,FG);};D(496,'#c3151c');D(656,'#eef0f2');D(816,'#1f4e8c');
  // shoji and shop windows
  R(0,592,256,192,'#f0ddb0');for(let i=0;i<=8;i++)R(i*31,592,5,192,'#4b2f1a');for(let i=0;i<=5;i++)R(0,592+i*37,256,4,'#4b2f1a');
  R(256,592,512,192,'#ffdca0');for(let i=0;i<46;i++){R(262+r()*490,610+r()*120,10+r()*26,14+r()*34,['#8a4a20','#c33','#e8c36a','#4d6b3a','#fff2d8','#7d5a3a'][r()*6|0]);}R(256,700,512,14,'#6b4322');R(256,640,512,6,'#6b4322');for(let i=0;i<=6;i++)R(256+i*85-3,592,7,192,'#3b2516');R(256,592,512,8,'#3b2516');
  R(768,592,256,96,'#0b3f8f');S('P　もみじ峠 展望',896,640,28,'#fff',700,FG);R(768,688,256,96,'#f3e9d2');S('標高 一二〇米',896,736,36,'#3a2413',800);
  R(0,800,256,128,'#2a5f3b');S('もみじ峠',128,846,44,'#fff',800,FG);S('ヘアピン 4つ',128,896,26,'#ffe08a',700,FG);});
 // ---- the summit: great gate and tea house
 {const i=I.tea,y=RD.P(i,0,0)[1];k.at(i-26,0);torii(k,7.6+RD.E,10.8,.46,[768,0,128,192]);
  k.at(i,17,null,0);const g=hAt(k.M.elements[12],k.M.elements[14]);k.M.elements[13]=g;
  // X runs along the road, -Z faces it
  k.box(0,.18,0,9.4,.32,5.0,[.42,.40,.37],[0,.9,1,0]);k.box(0,.62,.4,8.2,.12,3.9,WD,TX);
  for(let x=-8;x<=8;x+=2.0)for(const z of[-3.3,3.9])k.box(x,2.1,z,.11,1.6,.11,WD,TX);k.box(0,2.1,3.8,8,1.5,.08,WL,P1);for(const s of[-1,1])k.box(s*8,2.1,.3,.08,1.5,3.5,WL,P1);
  for(let x=-7;x<=7;x+=2)if(Math.abs(x)>1.5)k.card(x,1.95,-3.0,.98,1.25,[0,592,256,192],2,Math.PI);k.box(0,2.1,-2.3,8,1.5,.05,[.28,.17,.09],P1);k.box(0,3.62,-3.35,8.3,.10,.10,WD,TX);k.card(0,3.05,-3.5,3.8,.52,[0,128,512,96],1,Math.PI);
  k.gable(3.75,3.4,10.0,6.3,.42,[.155,.115,.075],[0,.95,2,0],.10,WD);for(const s of[-1,1])k.gend(3.6,2.7,4.4,s*8.0,WL,P1,s);k.cyl([-10.2,7.15,0],[10.2,7.15,0],.34,.34,[.12,.085,.055],P1,10);for(let x=-9;x<=9;x+=2.25)for(const s of[-1,1])k.cyl([x,7.35,-s*.8],[x,7.75,s*.55],.07,.07,WD,TX,6);
  for(const s of[-1,1]){lamp(k,s*4.4,3.15,-3.75);lamp(k,s*7.2,3.15,-3.75);}
  // benches with red felt and the big paper umbrellas
  for(const[x,z]of[[-6.6,-7.2],[-1.8,-7.6],[3.2,-7.3],[7.8,-7.0]]){k.box(x,.42,z,1.0,.05,.5,[.52,.02,.03],[0,.95,0,0]);k.box(x,.30,z+.49,1.0,.10,.012,[.52,.02,.03],[0,.95,0,0]);k.box(x,.30,z-.49,1.0,.10,.012,[.52,.02,.03],[0,.95,0,0]);for(const a of[-.85,.85])k.box(x+a,.2,z,.05,.2,.4,WD,TX);}
  for(const[x,z]of[[-4.2,-7.4],[5.6,-7.2]]){k.cyl([x,0,z],[x,3.2,z],.045,.04,WD,TX,8);k.cyl([x,2.55,z],[x,3.25,z],2.1,.05,[.58,.03,.025],P1,24,0);k.cyl([x,2.42,z],[x,2.55,z],2.08,2.1,[.62,.55,.42],P1,24,0);k.cyl([x,3.25,z],[x,3.4,z],.06,.03,BLK,P0,8);}
  for(let q=0;q<5;q++){const x=-11+q*5.5;k.cyl([x,0,-8.9],[x,3.1,-8.9],.03,.03,[.7,.7,.7],P0,6);k.card(x+.36,1.95,-8.9,.32,1.05,[q*96,256,96,320],1);}
  k.push(12.5,0,-6);k.box(0,1.25,0,.09,1.25,.09,WD,TX);k.box(2,1.25,0,.09,1.25,.09,WD,TX);k.box(1,2.0,0,1.25,.5,.05,WD,TX);k.card(1,2.0,-.07,1.2,.46,[768,688,256,96],2,Math.PI);k.pop();}
 // ---- road station by the start
 {const i=I.st;k.at(i,-31);k.M.elements[13]=hAt(k.M.elements[12],k.M.elements[14]);const L=21,W=6.5; // +Z faces the road
  k.quad([-62,.06,-10],[-62,.06,21.5],[62,.06,21.5],[62,.06,-10],[.075,.075,.08],[0,.92,1,0],[0,1,0]);for(let x=-54;x<=54;x+=3)if(Math.abs(x)>22)k.box(x,.075,-4,.06,.012,2.4,[.75,.75,.73],P1);for(let x=-58;x<=58;x+=2.8)if(Math.abs(x)>7)k.box(x,.075,17.5,.06,.012,2.4,[.75,.75,.73],P1);
  k.box(0,.12,0,L+1.5,.16,W+3.2,[.46,.44,.41],[0,.9,1,0]);k.box(0,2.1,-.4,L,2.0,W-.4,[.30,.185,.10],TX);for(let x=-L;x<=L;x+=3){k.box(x,2.0,W+1.6,.14,1.9,.14,WD,TX);if(Math.abs(x)<L-1)k.card(x+1.5,1.75,W-.75,1.42,1.45,[256+(Math.abs(x)*13%4|0)*85,592,170,192],2);}
  k.box(0,3.95,W+1.6,L+.4,.14,.14,WD,TX);k.gable(4.0,3.3,L+1.8,W+3.0,.30,TL,[0,.5,2,0],.06,WD);k.cyl([-L-1.9,7.35,0],[L+1.9,7.35,0],.26,.26,TL,P0,10);for(const s of[-1,1])k.gend(3.9,2.9,W+.2,s*(L+.02),WL,P1,s);
  k.push(0,0,0,Math.PI/2);k.gable(4.6,3.6,W+4.6,5.2,.30,TL,[0,.5,2,0],.06,WD);k.gend(4.5,3.0,4.4,-(W+3.6),WL,P1,-1);k.pop();for(const s of[-1,1])k.box(s*4.4,2.5,W+3.8,.2,2.4,.2,WD,TX);k.box(0,4.7,W+3.75,4.8,.18,.12,WD,TX);k.card(0,5.45,W+3.86,3.6,.62,[0,0,768,128],2);
  for(let q=0;q<4;q++){const x=L+3.4+q*1.25;k.box(x,1.05,W-1,.56,.95,.38,[.6,.6,.62],P0);k.card(x,1.05,W-.6,.54,.93,[496+(q%3)*160,256,160,320],3);}
  for(let q=0;q<12;q++){const x=-44+q*8;k.cyl([x,0,21.2],[x,3.3,21.2],.03,.03,[.7,.7,.7],P0,6);k.card(x+.37,2.1,21.2,.33,1.12,[(q%5)*96,256,96,320],1);}
  for(let x=-18;x<=18;x+=6){lamp(k,x,3.3,W+2.0);}
  k.box(-34,3.2,20,.16,3.2,.16,[.5,.5,.5],P0);k.box(-34,5.6,20,3.0,1.35,.10,[.05,.22,.12],P0);k.push(-34,5.6,20,Math.PI/2);k.pop();k.card(-34,5.6,20.12,2.9,1.28,[0,800,256,128],2);k.card(-34,5.6,19.88,2.9,1.28,[0,800,256,128],2,Math.PI);}
 // ---- the gate standing in the lake, seen from the start straight, and a jetty with boats
 {const i=near(-60,450);k.at(i,44,-.6);k.M.elements[13]=-.9;k.push(0,0,0,Math.PI/2+.25);torii(k,6.2,10.5,.55,[768,0,128,192]);k.pop();}
 {const i=near(60,450);const y=.75;k.at(i,10,y);for(let z=0;z<26;z+=.32)k.box(0,0,z,1.1,.035,.145,[.30,.22,.14],TX);for(let z=0;z<27;z+=3.2)for(const s of[-1,1])k.cyl([s*1.0,-3.5,z],[s*1.0,.5,z],.09,.09,WD,TX,8);
  for(let q=0;q<4;q++){const s=q&1?-1:1,z=11+q*3.8;k.push(s*2.3,-.62,z,(r()-.5)*.3);const n=10;for(let j=0;j<n;j++){const u0=-1+2*j/n,u1=-1+2*(j+1)/n,b=u=>.62*Math.sqrt(Math.max(0,1-u*u*.92)),h=u=>.42+.22*u*u;for(const e of[-1,1]){k.quad([u0*2,-.1,e*b(u0)*.6],[u1*2,-.1,e*b(u1)*.6],[u1*2,h(u1),e*b(u1)],[u0*2,h(u0),e*b(u0)],[[.55,.08,.05],[.10,.25,.35],[.6,.55,.42],[.12,.3,.16]][q],P0);}k.quad([u0*2,-.02,-b(u0)*.6],[u1*2,-.02,-b(u1)*.6],[u1*2,-.02,b(u1)*.6],[u0*2,-.02,b(u0)*.6],WD,TX,[0,1,0]);}for(const x of[-.7,.7])k.box(x,.28,0,.14,.03,.5,WD,TX);k.pop();}}
 // ---- lantern posts under the maples and between the hairpins
 for(let i=I.av0-4;i<I.av1;i+=8)for(const s of[-1,1]){k.at(i,s*6.5);k.cyl([0,-.6,0],[0,2.15,0],.05,.05,WD,TX,8);k.box(0,2.12,-s*.2,.03,.03,.28,WD,TX);lamp(k,0,1.75,-s*.42);}
 // ---- the take-off and landing decks of the jump
 {const[a,b]=I.g;for(const[i,s]of[[a,-1],[b,1]]){k.at(i,0);for(let z=-5.6-RD.E;z<=5.6+RD.E;z+=.7)k.box(s*.05,-.30,z,.12,.24,.33,WD,TX);for(const z of[-5-RD.E,-1.7,1.7,5+RD.E]){k.cyl([s*.7,-9,z],[s*.7,-.5,z],.2,.18,WD,TX,8);}k.box(s*.7,-.7,0,.18,.18,5.8+RD.E,WD,TX);k.box(s*.7,-3.4,0,.12,.12,5.6+RD.E,WD,TX);
   for(const z of[-6.2-RD.E,6.2+RD.E]){k.cyl([0,-1,z],[0,4.4,z],.05,.05,[.7,.7,.7],P0,8);k.card(-.4,3.3,z,.36,1.1,[384,256,96,320],1);}}}
 for(let x=-60;x<=60;x+=12)for(const l of[-9,-18,-28,-38]){const p=RD.PV(I.st+Math.round(x/2),l,0);RD.clear.push([p[0],p[2],10]);}for(let x=-14;x<=18;x+=6)for(const l of[9,15,22]){const p=RD.PV(I.tea+Math.round(x/2),l,0);RD.clear.push([p[0],p[2],6.5]);}
 k.build(scene,T,1024);
 // ---- a thousand gates
 {const g=new Kit;torii(g,6.25+RD.E,7.2,.28);const L=[];for(let i=I.t0;i<=I.t1;i+=2){const p=RD.P(i,0,0);L.push([p[0],p[1]-.1,p[2],-Math.atan2(RD.tz[RD.w(i)],RD.tx[RD.w(i)])]);}g.manyS(scene,L);}
 // ---- leaves: a gentle fall everywhere, and a burst behind the cars
 const leafF=`in vec3 vW,vN;in vec2 vU;flat in vec3 vC;`,shape=`vec2 q=vU*2.-1.;float an=atan(q.y,q.x),r=length(q);float s=(.52+.48*pow(abs(cos(an*2.5)),.75))*(.75+.25*cos(an*.5));if(r>s)discard;`;
 const LC=`vec3 lcol(float a){return a<.4?mix(vec3(.62,.045,.018),vec3(.75,.12,.02),a*2.5):a<.75?vec3(.78,.30,.03):vec3(.72,.50,.06);}`;
 const rotV=`vec3 rt(vec3 p,float a,float b){float c=cos(a),s=sin(a);p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);c=cos(b);s=sin(b);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}`;
 const lfs=`void main(){${shape}vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;Surf S=Surf(vC,n,.6,vec3(.03),1.,.8,0.);float sh;vec3 c=shade(S,vW,v,sh);oC=vec4(atmos(c,vW),1.);}`;
 const qd=(n,extra)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1]),3));g.setIndex([0,1,2,0,2,3]);for(const a in extra)g.setAttribute(a,extra[a]);g.instanceCount=n;return g;};
 const add=(g,m)=>{const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.userData.cast=false;e.renderOrder=16;scene.add(e);return e;};
 {const n=Q.mobile?700:1500,a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();
  add(qd(n,{iR:new THREE.InstancedBufferAttribute(a,4)}),mat({name:'leaves',side:THREE.DoubleSide,vs:`in vec4 iR;out vec3 vW,vN;out vec2 vU;flat out vec3 vC;${LC}${rotV}void main(){vec3 B=vec3(52.,20.,52.);float t=uTime;vec3 p=iR.xyz*B;p.y-=t*(.75+.6*iR.w);p.x+=t*uWind.x*.9+sin(t*(1.1+iR.w)+iR.x*40.)*.6;p.z+=cos(t*(.9+iR.y)+iR.w*50.)*.6;vec3 o=uCam-B*.5;p=o+mod(p-o,B);float w=6.283*iR.w;vec3 q=rt(position*(.045+.03*iR.x),t*(1.+iR.y*2.)+w,t*(2.+3.*iR.z)+w);vN=rt(vec3(0.,1.,0.),t*(1.+iR.y*2.)+w,t*(2.+3.*iR.z)+w);vC=lcol(iR.w);vU=position.xz*.5+.5;vW=p+q;float d=distance(p,uCam);gl_Position=d<1.3?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,fpre:leafF,fs:lfs}));}
 const N=Q.mobile?160:420,A=new Float32Array(N*4).fill(-99),B=new Float32Array(N*4);const aA=new THREE.InstancedBufferAttribute(A,4),aB=new THREE.InstancedBufferAttribute(B,4);aA.setUsage(THREE.DynamicDrawUsage);aB.setUsage(THREE.DynamicDrawUsage);let h=0;
 add(qd(N,{iA:aA,iB:aB}),mat({name:'whirl',side:THREE.DoubleSide,vs:`in vec4 iA,iB;out vec3 vW,vN;out vec2 vU;flat out vec3 vC;${LC}${rotV}void main(){float t=uTime-iA.w;float k=(1.-exp(-2.6*t))/2.6;vec3 p=iA.xyz+iB.xyz*k;p.y=max(p.y-.55*max(0.,t-.35)*(1.+iB.w),iA.y+.02);p.x+=sin(t*4.+iB.w*20.)*.15*t;float w=6.283*iB.w,a=t*(5.+6.*iB.w)*exp(-t*.6)+w;vec3 q=rt(position*(.05+.03*iB.w),a,a*1.3);vN=rt(vec3(0.,1.,0.),a,a*1.3);vC=lcol(fract(iB.w*7.1));vU=position.xz*.5+.5;vW=p+q;gl_Position=t>2.6||t<0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,fpre:leafF,fs:lfs}));
 let ac=0;const draw=dt=>{if(!dt)return;const t=U.uTime.value;let ch=0;for(const c of api.act()){if(!c.qc||c.fly||c.sp<9)continue;const near_=c===api.pl;const e=Math.abs(c.qc.lat);const rate=(near_?34:9)*clamp(c.sp/28,0,1.4)*(e>3.4+RD.E?2.2:1)*(c.qc.i>I.av0-20&&c.qc.i<I.av1+10?2:1);let m=rate*dt;while(m>0){if(Math.random()<m){const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),z=(Math.random()<.5?-1:1)*(.55+Math.random()*.5),x=-2.0-Math.random()*.6;const j=h=(h+1)%N;A.set([c.p[0]+cy*x-sy*z,c.p[1]+.08+Math.random()*.25,c.p[2]+sy*x+cy*z,t-Math.random()*dt],j*4);const o=Math.sign(z)*(1.2+Math.random()*2.4);B.set([c.v[0]*(.35+Math.random()*.35)-sy*o,1.2+Math.random()*3.4,c.v[2]*(.35+Math.random()*.35)+cy*o,Math.random()],j*4);ch=1;}m-=1;}}if(ch)aA.needsUpdate=aB.needsUpdate=true;};
 return{draw,I};}
