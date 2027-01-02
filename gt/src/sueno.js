// 夢の劇場美術館: along the red wall of an old theatre, through its courtyard and round under the glass dome,
// down the long gallery into a picture, over a desert that is only dreamt, out again into the hall of mirrors,
// over the roof between the eggs and with one leap into the garden of the long-legged animals
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';
import {curve,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './sueno_view.js';
const PI=Math.PI;
// ---- places: the dome over the stage, the courtyard, the round tower, the two picture frames [x, z, floor], the roof, the pool
export const DO={x:100,z:-200,R:95,y:52},CO={x:285,z:-130,a:87,b:62,h:49},TO={x:326,z:-34,r:42},FR=[[-174,-132,30],[-174,-500,26]],
 DS={x0:-1210,x1:-176,z0:-640,z1:-30},HL={x0:-172,x1:112,z0:-575,z1:-430,y:6},LP={x:-640,z:-400,r:62},PO={x:1062,z:62,w:34,l:150},GA={x0:520,x1:1210,z0:-430,z1:300};
const spir=()=>{const o=[],n=16;for(let k=0;k<=n;k++){const u=k/n,a=PI/2+u*PI*2;o.push([DO.x+Math.cos(a)*68,DO.z+Math.sin(a)*68,lerp(6.5,29,u)]);}return o;};
const loop=()=>{const o=[],n=12;for(let k=0;k<=n;k++){const u=k/n,a=-PI/2+u*PI*2;o.push([LP.x+Math.cos(a)*LP.r,LP.z+Math.sin(a)*LP.r,lerp(28,10.5,u)]);}return o;};
const CT=()=>[[-320,50,3],[-250,50,3],[-180,50,3],[-110,50,3],[-40,50,3],[30,50,3],[100,50,3],[170,50,3],[240,50,3],[306,49,3],[362,38,3],[406,8,3],[430,-38,3],[428,-88,3],[398,-122,3],[356,-128,3],[318,-112,3],[282,-102,3],[246,-112,3.2],[210,-129,4.5],[160,-132,6],
 ...spir(),[46,-132,30],[-8,-132,30],[-64,-132,30],[-118,-132,30],[-148,-132,30],[-174,-132,32],[-230,-134,22],[-286,-140,11.5],
 // the desert of the dream
 [-348,-164,6],[-404,-206,5],[-462,-228,5],[-520,-206,6],[-570,-156,8],[-628,-116,9],[-694,-114,7],[-746,-152,5],[-780,-210,6],[-830,-252,10],[-892,-258,15],[-952,-258,20],[-1006,-294,25],[-1018,-352,29],[-984,-404,31],[-926,-426,31],[-858,-436,30],[-780,-452,29],[-706,-462,28.5],
 ...loop(),[-572,-466,8],[-504,-486,6],[-440,-520,5],[-376,-540,6.5],[-316,-528,10.5],[-268,-506,16],[-230,-500,21],[-198,-500,25.5],[-174,-500,28],[-118,-500,19],[-62,-500,11],[-10,-512,8],[44,-520,8],[98,-502,11],
 // up to the roof, between the eggs, and off
 [152,-478,20],[206,-454,31],[260,-428,41],[306,-390,48],[332,-338,50.5],[334,-280,50.5],[352,-226,50.5],[398,-194,50.5],[440,-190,51.5],[470,-190,54],[528,-190,43],[590,-190,27],[650,-187,14],[706,-172,6],
 // the garden
 [758,-136,4],[800,-84,4],[852,-50,4],[908,-66,4],[936,-118,4],[934,-180,5],[952,-238,6],[1002,-270,6],[1058,-256,5],[1098,-212,4],[1112,-154,4],[1112,-90,4],[1112,-26,4],[1112,40,4],[1112,110,4],[1112,180,4],[1112,250,4],
 [1100,340,-8],[1040,470,-50],[800,700,-80],[200,760,-80],[-500,640,-80],[-800,400,-70],[-830,160,-50],[-700,60,-16],[-580,50,2.6],[-510,50,3],[-450,50,3],[-385,50,3]];
export const I={};
export function setup(){const d=curve(CT());
 // the start line lies at x -320, a little before the wall begins
 setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-110,c0=near(372,-127,200,480),c1=near(206,-130,c0,c0+150),r0=near(104,-132,c1,c1+90),r1=near(96,-132,r0+150,r0+300),
  g1=near(-174,-132,r1,r1+200),l1=near(-230,-134,g1,g1+60),lp0=near(-706,-462,l1+300,l1+900),lp1=near(-572,-466,lp0+120,lp0+400),g2=near(-174,-500,lp1,lp1+400),l2=near(-118,-500,g2,g2+60),
  h1=near(112,-497,l2,l2+200),rf=near(330,-340,h1,h1+260),g3=near(470,-190,rf,rf+200),l3=near(540,-190,g3,g3+70),gd=near(706,-172,l3,l3+160),fin=near(1112,110,gd,M),end=near(1112,230,fin,M);
 Object.assign(I,{s0,c0,c1,r0,r1,g1,l1,lp0,lp1,g2,l2,h1,rf,g3,l3,gd,fin,end});
 I.parts=[['plaza',0,c0],['court',c0,r0],['dome',r0,r1],['gallery',r1,g1],['desert',l1,g2],['hall',l2,h1],['roof',h1,g3],['garden',l3,end]];
 RD.gaps=[[g1,l1],[g2,l2],[g3,l3]].map(([a,b])=>({a,b:b-5,m:11,vmin:25}));
 const bank=(a,b,v)=>{for(let i=a;i<b;i++){const t=sst(a,a+24,i)*(1-sst(b-24,b-4,i));RD.bk[i]=lerp(RD.bk[i],v,t);}};bank(r0+16,r1,.10);bank(lp0+8,lp1,.10);
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 for(const[a,n,f]of[[l1,90,.84],[l2,90,.80],[l3,90,.86]])for(let i=a-4;i<a+n;i++)RD.vmaxB[i]*=f;
 I.wid=i=>{i=RD.w(i);return i>=r0&&i<r1?7.2:i>=l1&&i<g2?8.2:i>=l3&&i<end+20?8.8:i<c0||i>=s0?9:7.8;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[70,c0+30,r0+70,r1+30,l1+80,l1+260,lp0-60,lp1+50,l2+60,rf+10,gd+30,gd+190].map(Math.round);RD.world='sueno';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
