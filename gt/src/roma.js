// ローマめぐり: up the stands of a giant Colosseum, over the aqueduct, round the Circus Maximus, through the Forum,
// down the Spanish Steps, past Trevi, up the inside of the Pantheon and out through the eye of its dome,
// over the Tiber, past Castel Sant'Angelo with a great leap, and along the Passetto to St Peter's
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';
import {curve,PF,prof,slope,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './roma_view.js';
const PI=Math.PI;
// ---- places: the Colosseum, the Circus (two straights and a bend), the Steps, Trevi, the Pantheon, the river, the Castle, St Peter's square
export const CO={a:186,b:154},CM={x:965,z0:-130,z1:-300,r:76},SS={x0:1492,x1:1634,z:372,y0:46,y1:8},TV={x:1822,z:318},
 PN={x:2050,z:220,R:100,wall:46,dome:78,eye:45},TB={x0:2640,x1:2748},CA={x:2880,z:236,r:84,R:66},SP={x:3390,z:170,a:150,b:112};
// inner radius of the Pantheon at height y
export const shell=y=>y<PN.wall?PN.R:PN.R*Math.sqrt(Math.max(0,1-((y-PN.wall)/PN.dome)**2));
const colo=()=>{const o=[],n=24;for(let k=0;k<=n;k++){const u=k/n,a=PI+.12+u*(PI*2*1.35-.12);o.push([Math.cos(a)*lerp(92,164,u),Math.sin(a)*lerp(70,132,u),lerp(4.5,60,u)]);}return o;};
const pan=()=>{const o=[],n=30,a0=-PI/2,a1=a0+PI*2*1.70;for(let k=0;k<=n;k++){const u=k/n,a=lerp(a0,a1,u),r=lerp(76,46,sst(.25,1,u));o.push([PN.x+Math.cos(a)*r,PN.z+Math.sin(a)*r,lerp(8,102,u)]);}return o;};
// up a ramp before the Castle and over the moat to the top of the Passetto
const cast=()=>[[2846,151,12.5],[2880,150.5,18],[2912,149.5,25]];
const arc=(x,z,rx,rz,a0,a1,y,n)=>Array.from({length:n+1},(_,k)=>{const a=lerp(a0,a1,k/n);return[x+Math.cos(a)*rx,z+Math.sin(a)*rz,y];});
const CT=()=>{const P=pan();return[[-90,430,2.5],[-90,360,2.5],[-90,290,2.5],[-90,220,2.5],[-91,150,2.7],[-92,80,3.3],[-92,40,3.8],
 ...colo(),[126,-88,62],[150,-69,64.5],[172,-52,67],[215,-20,58],[262,12,52],[330,36,49],[400,18,45],[458,-36,40],[530,-62,35],[600,-30,30],[650,36,25],[716,62,19],[790,40,12],[848,-10,7],[880,-64,4.5],
 // the Circus: down one side of the spina, round the post, back up the other
 [CM.x-CM.r,CM.z0,4],[CM.x-CM.r,-215,4],...arc(CM.x,CM.z1,CM.r,CM.r,PI,2*PI,4,8),[CM.x+CM.r,-215,4],[CM.x+CM.r,-130,4],
 // the Forum
 [1052,-50,5],[1092,14,8],[1156,28,12],[1212,-16,16],[1274,-30,20],[1318,16,25],[1310,84,31],[1268,144,36],[1262,220,41],[1300,290,45],[1370,350,46.5],[1430,372,46.5],
 // the Steps: three flights with a landing between them
 [SS.x0,SS.z,46],[SS.x0+40,SS.z,35],[SS.x0+56,SS.z,33],[SS.x0+92,SS.z,22],[SS.x0+108,SS.z,20],[SS.x1,SS.z,8.6],[1690,368,7],[1750,340,6],[1790,288,6],[1816,236,6],[1862,206,6],[1906,216,6],[PN.x-102,PN.z-2,6],[PN.x-58,PN.z-24,6.5],
 ...P,[PN.x-41,PN.z-12,105],[PN.x-25,PN.z-26,108.5],[PN.x-4,PN.z-28,112.5],[PN.x+22,PN.z-28,118],[PN.x+52,PN.z-28,124],[PN.x+92,PN.z-28,121],[PN.x+132,PN.z-28,108],
 [2246,184,96],[2312,158,83],[2378,148,69],[2436,174,57],[2494,198,45],[2552,186,32],[2600,160,20],[2640,151,12],[2694,151,10.5],[2748,151,9.5],[2810,151,9.5],
 ...cast(),[2960,143,37],[3012,124,44],[3080,112,40],[3146,140,34],[3206,178,25],[3254,184,14],[3294,156,7],
 // the square: most of the way round the obelisk, then up to the church
 ...arc(SP.x,SP.z,86,74,-PI*.72,PI*.30,4,9),[3408,256,4],[3392,296,4],[3390,340,4],[3390,384,4],[3396,430,4],[3430,466,4],[3480,474,4],[3530,474,4],[3600,478,0],[3720,600,-50],[3600,1300,-90],[2000,1700,-90],[200,1500,-90],[-80,1100,-60],[-90,800,-10],[-90,720,2.5],[-90,640,2.5],[-90,570,2.5],[-90,500,2.5]];};
export const I={};
export const steps=q=>q.i>=I.ss0&&q.i<I.ss1?1:0;
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,cin=near(-91,150,0,300),c0=near(-92,20,cin,cin+120),g1=near(172,-52,c0+480,c0+700),l1=near(262,12,g1,g1+120),m0=near(CM.x-CM.r,-90,l1,l1+500),m1=near(CM.x+CM.r,-120,m0+150,m0+500),
  ss0=near(SS.x0,SS.z,m1+300,m1+900),ss1=near(SS.x1,SS.z,ss0,ss0+120),tv=near(1790,288,ss1,ss1+160),p0=near(PN.x-102,PN.z-4,tv,tv+260),p1=near(PN.x-4,PN.z-28,p0+320,p0+700),g2=near(PN.x+52,PN.z-28,p1,p1+60),l2=near(PN.x+132,PN.z-28,g2,g2+80),
  b0=near(TB.x0,151,l2,l2+400),b1=near(TB.x1,151,b0,b0+90),k0=near(2834,151,b1,b1+110),kg=near(2910,149.5,k0,k0+70),k1=near(3008,125,kg,kg+90),q0=near(3294,156,k1,k1+320),fin=near(3390,384,q0+150,q0+600),end=near(3530,474,fin,fin+200);
 Object.assign(I,{s0,cin,c0,g1,l1,m0,m1,ss0,ss1,tv,p0,p1,g2,l2,b0,b1,k0,kg,k1,q0,fin,end});
 I.parts=[['colosseum',0,g1],['aqueduct',l1,m0],['circus',m0,m1],['forum',m1,ss0],['steps',ss0,ss1],['streets',ss1,p0],['pantheon',p0,g2],['viaduct',l2,b0],['castle',b0,kg],['vatican',k1,end]];
 RD.gaps=[{a:g1,b:l1-8,m:12,vmin:27},{a:g2,b:l2-6,m:12,vmin:25},{a:kg,b:k1,m:11,vmin:26}];for(let i=kg-9;i<=kg;i++)RD.y[i]+=1.4*((i-kg+9)/9)**1.5;for(let i=kg-9;i<=kg;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;const gap=i=>i>g1&&i<l1-5;
 const W=new Float32Array(M);for(let i=c0;i<=g1+1;i++)W[i]=sst(c0,c0+16,i)*(1-sst(g1-14,g1-2,i));I.W=W;
 // ramps that climb round a wall lean into it
 for(const[a,b]of[[p0+50,p1]])for(let i=a;i<b;i++){const t=sst(a,a+20,i)*(1-sst(b-24,b-4,i));RD.bk[i]=lerp(RD.bk[i],.10,t);}
 for(let i=ss0-6;i<tv+14;i++)RD.vmaxB[i]=Math.min(RD.vmaxB[i],i<ss1?30:25);for(let i=l2;i<b0;i++)RD.vmaxB[i]*=.86;
 RD.isPipe=i=>W[RD.w(i)]>.9&&!gap(RD.w(i));RD.isFlat=i=>W[RD.w(i)]<.5;
 // the treads of the Steps shake the car a little
 const tread=q=>{if(!steps(q))return 0;const g=Math.abs(q.gr);if(g<.12)return 0;const u=q.s/1.5;return .045*Math.sin(u*2*PI)*sst(.12,.2,g);};
 RD.slope=q=>slope(q.lat)*W[q.i];RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+prof(q.lat)*W[q.i]+tread(q);
 I.wid=i=>{i=RD.w(i);return W[i]>=.5?PF.rim+.1:i>=m0&&i<m1?9.6:i>=ss0-6&&i<tv+20?8.6:i>=p0+20&&i<=g2?7.0:i>=kg-12&&i<k1+26?8.2:i>=k0-10&&i<q0?7.0:i>=q0&&i<end+20?9.0:7.4;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[c0+60,c0+300,l1+70,m0+70,m1-40,m1+150,ss1+30,p0+150,l2+70,b0+20,k0+10,q0+40].map(Math.round);RD.world='roma';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
