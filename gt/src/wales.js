// 雲の港へ: a Welsh mining valley, a stone viaduct and a castle by the sea, then up on a kite to a slate harbour in the clouds.
// The places on the ground follow real ones (Blaenavon, Cefn Coed, Caernarfon). The islands are our own.
import {clamp,lerp} from './core.js';import {RD,setRoad} from './road.js';
import {curve} from './world.js';import {wings} from './wings.js';
export {build,SKYO,light,EV,leaf} from './wales_view.js';
export const CST={x:1450,z:18},SEAX=1625,CLOUD=244;
const CT=()=>[[0,0,20],[60,0,20],[125,8,21],[180,46,25],[196,106,31],[160,160,38],[95,182,43],[20,192,48],[-44,226,54],[-62,290,59],[-22,344,63],[50,362,66],[130,350,67],[210,316,66],[290,280,63],[370,262,60],[450,262,57],[525,252,55],
 // across the valley on the viaduct
 [590,216,54],[628,156,54],[640,86,54],[630,14,54],[606,-56,54],[600,-124,55],[632,-186,56],[696,-214,54],[768,-206,48],[830,-172,40],[884,-130,32],[948,-116,24],[1016,-136,17],[1084,-146,12],[1146,-118,10],[1186,-62,9],[1216,-6,9],[1262,18,9],
 // in by the gate, round the ward and up on to the wall
 [1316,18,9],[1376,20,9],[1440,40,11],[1502,48,14],[1548,14,19],[1530,-38,25],[1474,-58,30],[1410,-54,35],[1362,-26,40],[1352,28,44],[1384,78,47],[1444,92,48],[1504,84,48],[1564,62,49],[1620,44,54],[1660,36,61],
 // the flight, out over the sea and up through the clouds
 [1750,28,84],[1860,10,112],[1980,40,140],[2100,120,172],[2220,170,206],[2350,140,240],[2470,64,266],[2590,16,284],[2710,18,290],[2830,48,287],[2930,76,281],[3000,86,277],[3060,88,276],
 // first island: the harbour and its streets
 [3130,88,276],[3200,106,277],[3254,156,280],[3258,222,285],[3206,266,290],[3136,272,294],[3074,296,299],[3060,354,303],[3098,402,306],[3160,414,308],[3230,408,309],[3300,404,310],
 // over the gap to the island of sails
 [3372,402,309],[3440,398,306],[3506,374,303],[3544,318,302],[3584,268,303],[3646,258,305],[3700,290,306],[3712,350,304],[3680,404,300],[3668,464,295],[3706,516,290],[3770,530,286],
 // a long rope bridge to the lighthouse
 [3840,522,283],[3910,522,282],[3976,546,284],[4020,596,287],[4080,622,288],[4142,600,286],[4170,544,282],[4160,480,279],[4170,416,278],[4220,376,278],[4290,368,278],[4360,368,278],[4430,368,277],
 [4540,460,200],[4560,1100,-60],[3400,1800,-140],[1200,1800,-140],[-600,1300,-120],[-900,600,-80],[-820,120,-20],[-700,10,12],[-600,-4,18],[-500,0,20],[-400,0,20],[-300,0,20],[-200,0,20],[-100,0,20]];
export const I={};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly:wings(I,{up:'たこの翼がひらいた！　ドリフトを押すと上昇',land:'雲の港に着いた！',pad:110,cap:40})});
 const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,pit=near(290,280,350,800),v0=near(566,234,pit,pit+300),v1=near(600,-120,v0,v0+300),cg=near(1316,18,v1,v1+700),up=near(1502,48,cg,cg+200),top=near(1384,78,up,up+400),t0=near(1500,84,top,top+120),wo=near(1658,36,t0,t0+160),wa=near(3060,88,wo,wo+1100),
  g2=near(3326,403,wa+200,wa+700),l2=near(3366,402,g2,g2+60),sail=near(3544,318,l2,l2+300),r0=near(3775,530,sail,sail+400),r1=near(3910,522,r0,r0+150),li=near(4080,622,r1,r1+300),fin=near(4290,368,li,li+400),end=near(4425,368,fin,fin+120);
 Object.assign(I,{s0,pit,v0,v1,cg,up,top,t0,wo,wa,g2,l2,sail,r0,r1,li,fin,end});
 I.parts=[['valley',0,v0],['viaduct',v0,v1],['hill',v1,cg],['castle',cg,wo],['harbour',wa,g2],['sails',l2,r0],['rope',r0,r1],['light',r1,end]];
 RD.gaps=[{a:g2,b:l2,m:9,vmin:25}];
 for(let i=wa;i<wa+16;i++)RD.bk[i]*=(i-wa)/16;for(let i=wa;i<wa+150;i++)RD.vmaxB[i]*=.80;for(let i=t0;i<=wo+4;i++)RD.bk[i]=0;
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.slope=()=>0;
 // the rope bridge swings a little under the cars
 I.sag=i=>i>r0&&i<r1?Math.sin((i-r0)/(r1-r0)*Math.PI):0;
 RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+.05*I.sag(q.i)*Math.sin(q.s*.9);
 I.wid=i=>{i=RD.w(i);return i>=cg-6&&i<=wo?7:i>=r0-2&&i<=r1+2?6.8:7.4;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[90,230,pit-50,v0+60,v1+90,cg+30,top+6,wa+50,wa+190,l2+50,sail+70,r1+40].map(Math.round);RD.world='wales';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 const n=10,a=wo+70,b=wa-150,LA=[0,12,22,8,-14,-26,-10,10,18,2],HI=[6,14,2,-12,-4,16,20,4,-10,-2];I.rings=LA.map((lat,k)=>({n:k,s:lerp(a,b,k/(n-1))*RD.ds,lat,h:HI[k],r:6.2}));
 return I;}
