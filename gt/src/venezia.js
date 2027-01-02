// ベネツィア: the real city at its real size. Metres from the piazza: x east, z south (map data: OpenStreetMap contributors, ODbL)
// Riva degli Schiavoni -> Piazza San Marco -> clock tower -> Mercerie -> over the Rialto -> market -> into the Grand Canal by boat
// -> under the Rialto -> Ca' Foscari bend -> Accademia -> Salute -> San Giorgio Maggiore -> the Molo
import {lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';import {wave} from './italy.js';
export {build,load,SKYO,light,EV,leaf} from './venezia_view.js';
const Q=1.7,B=4.3; // the quay, and the top of the small bridges
const CT=()=>[[1010,232,Q],[950,203,Q],[895,178,Q],[862,163,2.6],[838,152,B],[814,140,2.6],[775,112,Q],[748,88,2.4],[724,68,B],[700,52,2.4],[650,32,Q],[590,24,Q],[545,21,2.4],[516,18,B],[490,17,2.4],[463,15,2.6],[437,14,B],[410,15,2.5],[370,20,Q],[320,27,Q],[294,32,2.5],[270,36,B],[246,42,2.5],[205,50,2.4],[172,60,B],[142,73,2.4],[116,83,Q],[92,76,Q],[74,58,Q],[62,30,Q],[52,8,Q],[37,-9,Q],[16,-14,Q],[-8,-2,Q],[-36,17,Q],[-66,35,Q],[-92,42,Q],[-110,30,Q],[-102,12,Q],[-74,1,Q],[-40,-19,Q],[-9,-38,Q],[10,-58,Q],[13,-80,Q],[3,-102,Q],
 // the Mercerie
 [-12,-122,Q],[-32,-142,Q],[-62,-166,Q],[-92,-192,2.6],[-116,-220,Q],[-136,-256,Q],[-150,-296,Q],[-156,-340,Q],[-164,-376,Q],[-182,-402,1.9],
 // the Rialto, and the market behind it
 [-203,-421,5.2],[-214,-430,7.4],[-224,-439,9],[-234,-448,7.4],[-245,-457,5.2],[-268,-476,1.9],[-300,-502,Q],[-334,-534,Q],[-372,-570,Q],[-420,-602,Q],[-472,-632,Q],[-524,-664,Q],[-568,-700,Q],[-592,-744,1.9],[-592,-782,3.4],[-580,-808,6.2],[-558,-826,3],[-528,-824,0],
 // the Grand Canal
 [-498,-792,0],[-458,-751,0],[-416,-719,0],[-379,-698,0],[-335,-671,0],[-300,-648,0],[-264,-616,0],[-236,-580,0],[-214,-536,0],[-205,-496,0],[-208,-464,0],[-224,-439,0],[-246,-412,0],[-286,-372,0],[-340,-332,0],[-406,-292,0],[-462,-266,0],[-530,-238,0],[-600,-211,0],[-676,-187,0],[-749,-152,0],[-820,-118,0],[-874,-76,0],[-902,-28,0],[-903,21,0],[-894,72,0],[-882,124,0],[-862,180,0],[-828,222,0],[-782,262,0],[-726,291,0],[-654,312,0],[-580,318,0],[-500,316,0],[-431,311,0],[-360,303,0],[-290,300,0],
 // out into the basin, round in front of San Giorgio, and home to the Molo
 [-214,310,0],[-140,344,0],[-64,398,0],[16,446,0],[100,470,0],[176,448,0],[222,388,0],[226,316,0],[186,250,0],[120,204,0],[44,186,0],[-36,196,0],[-116,222,-2],[-200,330,-60],[-200,900,-90],[600,1000,-90],[1300,800,-80],[1420,500,-40],[1330,386,-8],[1250,345,Q],[1190,318,Q],[1130,290,Q],[1070,261,Q]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,pz=near(74,58,300,700),ck=near(13,-80,pz+150,pz+400),ri0=near(-182,-402,ck,ck+300),ri=near(-224,-439,ri0,ri0+80),ri1=near(-268,-476,ri,ri+80),g1=near(-578,-811,ri1,ri1+500),wa=near(-526,-823,g1,g1+80),
  ru=near(-224,-439,wa+100,wa+600),fo=near(-902,-28,ru,ru+900),ac=near(-768,270,fo,fo+500),sa=near(-320,300,ac,ac+500),sg=near(200,420,sa,sa+600),fin=near(60,188,sg,sg+400),end=near(-60,203,fin,fin+200);
 Object.assign(I,{s0,pz,ck,ri0,ri,ri1,g1,wa,ru,fo,ac,sa,sg,fin,end});I.parts=[['riva',0,pz],['piazza',pz,ck],['mercerie',ck,ri0],['rialto',ri0,ri1],['market',ri1,g1],['canal',wa,sa],['basin',sa,end]];
 for(let i=wa;i<end+14;i++){RD.y[i]=0;RD.gr[i]=0;RD.bk[i]=0;}
 RD.gaps=[{a:g1,b:wa,m:10,vmin:22,up:.06}];
 // a ramp floats in the basin, and the wash of a big ship makes a second one
 const rp=[near(-64,398,sa,sg),near(210,290,sg,fin)];I.rp=rp;for(const g of rp){for(let i=g-9;i<=g;i++)RD.y[i]=1.7*((i-g+9)/9)**1.4;for(let i=g-8;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;RD.gaps.push({a:g,b:g+15,m:10,vmin:24,up:.1});}
 RD.isPipe=()=>false;RD.isFlat=()=>true;const boat=i=>i>=wa&&i<=end+14,ramp=i=>rp.some(g=>i>g-9&&i<=g);RD.isBoat=i=>boat(RD.w(i));RD.slope=()=>0;
 RD.gnd=(x,z,q)=>q.yc-Math.max(-9,Math.min(9,q.lat))*q.bk+(boat(q.i)&&!ramp(q.i)?wave(x,z):0);
 for(let i=wa;i<wa+70;i++)RD.vmaxB[i]*=.85;
 // as wide as the real water allows: the canal is 30 to 60 m across, the basin is open
 I.wid=i=>{i=RD.w(i);if(rp.some(g=>i>g-14&&i<g+18))return 9;if(i>=wa&&i<end+20)return lerp(lerp(12,15,sst(wa+20,wa+70,i)),24,sst(sa,sa+70,i))*(Math.abs(i-ru)<16?.86:1);if(i>=g1-6&&i<wa)return 8;if(i>=ck-4&&i<ri0)return 6.2;if(i>=ri0&&i<ri1)return 6.0;if(i>=ri1)return i>=s0?9:7.2;return i<pz?8.4:8;};RD.limF=I.wid;RD.narrow=[[1503,1511,1,10.4],[1518,1522,-1,10.4],[2394,2402,1,7.2]];/* corners that stand over the edge (tools/wallfast.cjs, FINE=1) */
 RD.fin=fin*RD.ds;RD.boxRows=[70,190,310,pz+60,ck+60,ri1+50,wa+90,ru+60,ru+260,fo+50,ac+60,sa+40,sg+30].map(Math.round);RD.world='venezia';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
