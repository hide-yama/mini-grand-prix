// 月夜の学び舎: a school of magic of our own, on one night of the full moon.
// A misty lake, a steep old town whose shop signs are alive, a cloister and a stone stair, a viaduct over the fog,
// a round library where the shelves slide and change the way on every floor, a clock tower full of wheels,
// then up into the sky on wings of folded pages and down into a house of glowing plants.
// What we followed are real buildings only: cloister walks of the north of England, Oxford stairs, Edinburgh closes, concrete railway viaducts.
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';
import {curve} from './world.js';import {wings} from './wings.js';
export {build,SKYO,light,EV,leaf} from './manabi_view.js';
export const CFG={time:'night'};
const PI=Math.PI;
// ---- places: the library (centre, road radius, wall radius, floors), the clock tower, the glasshouse
export const LB={x:1900,z:-330,r:62,R:95,y0:50,up:15.5,n:3},CK={x:2262,z:-226,r:42,R:60,y0:100,up:21,n:2},GH={x0:3420,x1:4120,z:-62},CL={x0:1044,x1:1214,z0:-128,z1:58,y:29},STR={x:1028,z0:-168,z1:-262,y0:29,y1:50};
export const lbR=a=>LB.r+5*Math.sin(a*2.5)*sst(0,1.6,a)*(1-sst(2*PI*LB.n-1.6,2*PI*LB.n,a)); // a: angle already driven, so each floor waves in another place
const CT=()=>{const o=[[-330,0,3],[-250,0,3],[-170,0,3],[-90,0,3],[-20,0,3],[50,5,3],[118,24,3.2],[186,34,3.4],[254,16,3.4],[318,-18,3.2],[384,-32,3.2],[452,-20,3.4],[520,2,3.8],[590,14,4.6],
 // the town: up between the tall houses, round the market, up again
 [650,30,6.2],[700,68,9],[724,122,12],[720,182,15],[744,238,18],[800,262,20.4],[856,240,22.4],[884,186,24],[890,126,25.6],[922,74,27.2],[978,48,28.4],
 // three sides of the cloister
 [1040,44,29],[1100,43,29],[1158,41,29],[1192,18,29],[1200,-30,29],[1192,-82,29],[1160,-108,29],[1104,-112,29],[1056,-116,29],[1031,-138,29],
 // the stone stair and its landing
 [1028,-170,29.6],[1028,-205,37],[1028,-240,45],[1029,-268,50],[1040,-306,51],[1074,-328,51.6],[1120,-330,52],
 // the viaduct
 [1180,-332,52],[1250,-344,52],[1330,-370,52],[1410,-398,51.8],[1490,-414,51.5],[1570,-412,51.2],[1646,-388,50.8],[1716,-346,50.4],[1776,-302,50],[1836,-275,50]];
 const T=2*PI*LB.n;for(let k=0;k<=12*LB.n;k++){const t=k/(12*LB.n)*T,a=PI/2-t,r=lbR(t);o.push([LB.x+Math.cos(a)*r,LB.z+Math.sin(a)*r,LB.y0+LB.up*t/(2*PI)]);}
 const yl=LB.y0+LB.up*LB.n;
 o.push([1946,-268,yl+.4],[1992,-268,yl+2.2],[2014,-268,yl+4.4],[2070,-268,yl],[2130,-268,CK.y0],[2196,-268,CK.y0]);
 for(let k=0;k<=12*CK.n;k++){const t=k/12*2*PI,a=-PI/2+t;o.push([CK.x+Math.cos(a)*CK.r,CK.z+Math.sin(a)*CK.r,CK.y0+CK.up*t/(2*PI)]);}
 const yc=CK.y0+CK.up*CK.n;
 o.push([2310,-268,yc+1],[2350,-268,yc+3],[2384,-268,yc+6],
 // the flight past the moon
 [2450,-266,yc+22],[2540,-250,yc+40],[2640,-206,yc+44],[2740,-150,yc+30],[2840,-118,yc+6],[2940,-120,110],[3040,-140,84],[3140,-140,58],[3240,-110,36],[3330,-76,20],[3410,-62,10],[3470,-62,6.5],
 // the glasshouse
 [3530,-60,5],[3590,-44,4.6],[3644,-22,4.4],[3700,-34,4.4],[3742,-72,4.4],[3792,-102,4.4],[3846,-88,4.4],[3892,-56,4.4],[3946,-52,4.4],[4010,-52,4.4],[4080,-52,4.4],[4160,-52,4.4],[4240,-50,2],
 // back underneath, never seen
 [4420,100,-60],[4300,900,-100],[2600,1500,-110],[400,1400,-110],[-700,900,-90],[-960,360,-50],[-860,60,-14],[-760,8,1],[-680,0,3],[-600,0,3],[-510,0,3],[-420,0,3]);return o;};
export const I={};
// ---- the sliding shelves. A shelf stands across most of the road and leaves a gap of its own; pat: which pattern tonight
export const SH={L:[],pat:0,W:7.7};
export function shelves(p){SH.pat=p;const r=RD.rl0;if(!r)return;RD.rl.set(r);SH.L.forEach((s,k)=>{s.sd=((k*7+p*5+(k>>1))%3===0?-1:1)*(k&1?1:-1);s.u=0;s.v=0;s.tr=0;const c=s.sd*4.1;for(let j=-26;j<=22;j++){const i=RD.w(s.i+j),w=j<0?sst(-26,-9,j):1-sst(7,22,j);RD.rl[i]=lerp(RD.rl[i],c,w);}});}
// where the inner edge of a shelf is now. sd: the open side; u 0 = still on the open side, 1 = in place
export const shEdge=s=>s.sd*lerp(5.2,-.3,s.u);
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly:wings(I,{up:'ページのつばさ！　ドリフトを押すと上昇',land:'光る温室に着いた！',pad:110,cap:40,floor:12})});
 const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;},nearY=(x,z,y,a,b)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2+4*(RD.y[i]-y)**2;if(e<m){m=e;k=i;}}return k;};
 const yl=LB.y0+LB.up*LB.n,yc=CK.y0+CK.up*CK.n,end0=near(4160,-52,2200);
 const s0=M-150,tw=near(606,18,150,450),mk=near(800,262,tw,tw+400),cl=near(1036,44,mk,mk+400),st0=near(1028,-168,cl,cl+400),st1=near(1029,-262,st0,st0+120),v0=near(1150,-331,st1,st1+200),v1=near(1808,-286,v0,v0+600),lb=near(1842,-273,v1,v1+60),
  l1=nearY(1900,-268,yl,lb,lb+900),g1=nearY(2013,-268,yl+4,l1,l1+150),b1=nearY(2050,-268,yl,g1,g1+60),ck=nearY(2200,-268,CK.y0,b1,b1+150),c1=nearY(2262,-268,yc,ck+100,ck+500),t0=c1+4,wo=nearY(2384,-268,yc+6,c1,c1+120),wa=near(3462,-62,wo,wo+900),fin=near(4040,-52,wa,wa+500),end=near(4150,-52,fin,fin+120);void end0;
 Object.assign(I,{s0,tw,mk,cl,st0,st1,v0,v1,lb,l1,g1,b1,ck,c1,t0,wo,wa,fin,end});
 I.parts=[['lake',0,tw],['town',tw,cl],['cloister',cl,st0],['stair',st0,v0],['viaduct',v0,v1],['library',lb,l1],['leap',l1,ck],['clock',ck,c1],['glass',wa,end]];
 RD.gaps=[{a:g1,b:b1-3,m:10,vmin:25}];
 for(let i=t0;i<=wo+4;i++)RD.bk[i]=0;for(let i=wa;i<wa+16;i++)RD.bk[i]*=(i-wa)/16;for(let i=wa;i<wa+110;i++)RD.vmaxB[i]*=.82;
 for(let i=cl;i<st0;i++)RD.bk[i]*=.3;for(let i=lb;i<l1;i++)RD.vmaxB[i]*=.88;
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.slope=()=>0;
 // the treads of the stair shake the car a little
 const tread=q=>q.i<st0-4||q.i>st1+4?0:.04*Math.sin(q.s/1.4*2*PI)*sst(.10,.18,Math.abs(q.gr));
 RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+tread(q);
 I.wid=i=>{i=RD.w(i);return i>=cl-4&&i<st0?7.1:i>=t0&&i<=wo?7:i>=lb&&i<=g1?7.5:7.4;};RD.limF=I.wid;
 // shelves: four on every floor of the library
 const n=LB.n*4;SH.L=Array.from({length:n},(_,k)=>({k,i:Math.round(lerp(lb+34,l1-16,(k+.35)/(n-.3))),sd:1,u:0,v:0,tr:0}));RD.rl0=Float32Array.from(RD.rl);shelves(0);
 RD.fin=fin*RD.ds;RD.boxRows=[80,230,tw+70,mk+30,cl+40,v0+40,v0+190,SH.L[1].i+18,SH.L[5].i+18,SH.L[9].i+18,ck+40,ck+170,wa+70,wa+190].map(Math.round);RD.world='manabi';/* where a shelf closes one side: the lateral place that stays open */RD.keep=i=>{for(const s of SH.L){const d=s.i-i;if(d>-8&&d<24)return s.sd*6.2;}return 0;};RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 const m=10,a=wo+70,b=wa-130,LA=[0,10,20,6,-12,-24,-14,6,18,4],HI=[8,18,10,-6,-12,4,18,8,-6,-2];I.rings=LA.map((lat,k)=>({n:k,s:lerp(a,b,k/(m-1))*RD.ds,lat,h:HI[k],r:6.2}));
 return I;}
