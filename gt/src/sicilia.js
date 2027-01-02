// シチリア: the whole island, shrunk so that one metre here is 88 there. x east, z south from 14E 37.6N (coast and places: OpenStreetMap contributors, ODbL)
// The landmarks stand in their true places on the map but at their real size; heights are four times too big, so Etna towers over everything
// Palermo -> the cloister of Monreale -> the temple of Segesta -> the salt pans of Trapani -> through a temple of Selinunte -> the white steps of Scala dei Turchi
// -> the Valley of the Temples -> over the mosaics of Villa del Casale -> a jump across the gorge to Ragusa Ibla -> Noto -> Siracusa -> Catania -> up Etna, over the crater -> Taormina
import {lerp,sst,clamp} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';
export {build,load,SKYO,light,EV,leaf} from './sicilia_view.js';
export const ET=[985,-185];const D=Math.PI/180,e=(x,z,y)=>[ET[0]+x,ET[1]+z,y];
// the road up the volcano: once and a bit round, closer and higher all the way
const A0=94,A1=462,spi=a=>{const t=(a-A0)/(A1-A0);return e(Math.cos(a*D)*lerp(330,118,t),Math.sin(a*D)*lerp(330,118,t),lerp(20,179,t));};
export const cone=r=>r>330?20*Math.exp(-(r-330)/95):r>112?lerp(179,20,(r-112)/218):179+7*sst(112,60,r)-34*sst(40,14,r);
const CT=()=>[[-372,-488,9],[-448,-522,8],[-518,-556,8],[-580,-580,8],[-640,-592,9],[-700,-588,13],[-750,-563,20],[-800,-520,26],[-850,-472,31],[-905,-444,35],[-965,-440,37],[-1020,-458,38],[-1070,-474,39],[-1120,-474,40],[-1172,-466,40],[-1230,-450,37],[-1290,-428,29],[-1345,-430,19],[-1400,-452,10],[-1450,-468,4],[-1488,-448,2.4],[-1498,-404,2.4],[-1474,-372,2.4],[-1438,-350,2.4],[-1428,-310,2.4],[-1456,-280,2.4],[-1482,-246,2.6],[-1468,-190,4],[-1430,-138,8],[-1380,-94,11],[-1320,-60,13],[-1250,-28,14],
 [-1210,-14,14],[-1177,-8,14],[-1144,-2,14],[-1100,12,14],[-1050,44,15],[-1000,76,17],[-940,92,19],[-880,122,21],[-830,172,21],[-775,222,19],[-722,278,16],[-672,326,13],[-616,360,11],[-562,374,12],[-510,372,15],[-465,358,20],[-425,340,26],[-380,332,29],[-320,342,30],[-262,361,30],[-205,380,29],[-148,386,28],[-90,366,29],[-40,324,32],[20,294,35],[80,302,35],[130,334,34],[190,342,34],[240,318,36],[286,300,37],[335,298,37],[390,298,37],[440,318,37],[480,368,36],[504,430,36],[544,488,38],[600,532,42],[650,590,48],[690,650,54],[718,712,57],[736,762,57],[752,812,54],
 [764,856,51],[790,902,42],[832,932,33],[890,934,27],[950,908,23],[1010,894,22],[1073,892,22],[1132,888,21],[1186,858,18],[1222,800,14],[1236,740,11],[1232,680,9],[1207,625,8],[1172,570,8],[1152,510,8],[1146,450,8],[1108,396,8],[1074,346,7],[1060,290,6],[1062,232,7],[1060,186,10],[1040,158,14],[1002,148,18],
 ...Array.from({length:26},(_,k)=>spi(A0+6+(A1-A0-6)*k/25)),e(-64,98,180.5),e(-81,78,181.5),e(-81,52,182.5),e(-67,34,183),e(-42,20,183),e(0,0,183),e(62,-30,182),
 // zigzag down the far side, over the road up, to the theatre of Taormina
 e(92,-50,178),e(103,-84,172),e(80,-113,167),e(38,-123,162),e(0,-124,157),e(-38,-128,152),e(-64,-152,147),e(-42,-182,142.5),e(4,-189,138),e(48,-181,134),e(92,-165,130),e(130,-149,126.5),e(158,-142,123.5),e(188,-143,118),e(217,-152,111),e(234,-182,105),e(228,-220,99),e(200,-243,93),e(166,-254,87),e(144,-280,81),e(158,-307,76),e(194,-313,70),e(232,-301,64),e(264,-275,59),e(284,-238,55),e(292,-198,51.5),e(295,-156,50.5),e(294,-112,50.5),e(286,-66,50),e(268,-16,47),e(246,36,43),e(240,90,38),
 [1290,40,10],[1420,160,-60],[1750,-300,-110],[1700,-1000,-110],[900,-1150,-110],[0,-1000,-110],[30,-800,-60],[20,-600,-10],[-60,-470,8],[-140,-428,11],[-222,-434,11],[-300,-458,10]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;};
 // the line is drawn from the start: turn the numbers so that zero lies on it
 const s0=near(-222,-434,M-400,M),st=near(-540,-590,0,400);
 const mo=near(-775,-542,0,900),mo2=near(-838,-484,mo,mo+80),sg=near(-1150,-470,mo2,mo2+500),sa=near(-1450,-468,sg,sg+400),sb=near(-1468,-190,sa,sa+400),se=near(-1214,-15,sb,sb+400),se2=near(-1140,-1,se,se+80),tu=near(-600,364,se2,se2+600),tu2=near(-462,357,tu,tu+120),vt=near(-400,335,tu2,tu2+80),vt2=near(-190,383,vt,vt+200),vc=near(284,301,vt2,vt2+500),vc2=near(392,298,vc,vc+90),ib=near(754,820,vc2,vc2+600),ib2=near(832,932,ib,ib+120),no=near(1000,896,ib2,ib2+200),no2=near(1140,886,no,no+120),sy=near(1236,740,no2,no2+200),ca=near(1066,310,sy,sy+500),ca2=near(1060,186,ca,ca+150),et=near(1002,148,ca2,ca2+120),cr=near(ET[0],ET[1],et+600,et+1200),br=near(ET[0]+150,ET[1]-143,cr,cr+500),ta=near(ET[0]+284,ET[1]-238,br,br+500),fin=near(ET[0]+295,ET[1]-150,ta,ta+120),end=near(ET[0]+244,ET[1]+50,fin,fin+200);
 Object.assign(I,{s0,st,mo,mo2,sg,sa,sb,se,se2,tu,tu2,vt,vt2,vc,vc2,ib,ib2,no,no2,sy,ca,ca2,et,cr,br,ta,fin,end});
 I.parts=[['palermo',0,mo2],['segesta',mo2,sa],['saline',sa,sb],['selinunte',sb,tu],['turchi',tu,vt],['templi',vt,vc],['casale',vc,vc2],['ragusa',vc2,no],['noto',no,sy],['siracusa',sy,ca],['etna',et,cr],['giu',cr,ta],['taormina',ta,end]];
 // jumps: across the gorge below Ragusa, and over the burning crater
 const g1=near(731,746,vc2,ib),g2=near(ET[0]-20,ET[1]+10,et,cr+40);RD.gaps=[[g1,1.8,16],[g2,2.2,18]].map(([g,h,n],k)=>{for(let i=g-8;i<=g;i++)RD.y[i]+=h*((i-g+8)/8)**1.5;for(let i=g-8;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;I['g'+(k+1)]=g;I['l'+(k+1)]=g+n;return{a:g,b:g+n,m:10,vmin:22,up:.06};});
 for(const[a,n,f]of[[I.l1+24,90,.72],[I.l2+14,66,.62],[I.l2+150,45,.8]])for(let i=a;i<a+n;i++)RD.vmaxB[i]*=f;
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;
 for(const[a,b]of[[0,mo2+6],[sa-20,sb+10],[se-14,se2+14],[vc-14,vc2+14],[ib,sy],[ta+10,end]])for(let i=a;i<=b;i++)RD.bk[i]*=.12;
 RD.gnd=(x,z,q)=>q.yc-Math.max(-9,Math.min(9,q.lat))*q.bk;
 I.wid=i=>{i=RD.w(i);if(i>=s0||i<mo-12)return 7.4;if(i<mo2+8)return 6.4;if(i<sa)return 7.2;if(i<sb)return 6.4;if(i<se-16)return 7.2;if(i<se2+14)return 6.2;if(i<tu)return 7.2;if(i<vt)return 7.4;if(i<vc-10)return 7.2;if(i<vc2+10)return 6.2;if(i>g1-14&&i<ib)return 7.8;if(i<ib)return 7;if(i<no-8)return 6.4;if(i<no2+6)return 6.8;if(i<et)return 7.4;if(i>g2-14&&i<I.l2+10)return 8.2;return 7;};RD.limF=I.wid;RD.narrow=[[922,926,-1,4.7]];/* corners that stand over the edge (tools/wallfast.cjs, FINE=1) */
 RD.fin=fin*RD.ds;RD.boxRows=[70,mo2+40,sg+70,sa+110,sb+130,se2+110,tu+30,vt+50,vt2+110,vc2+60,g1-90,ib2+40,no2+50,sy+110,ca-60,et+90,et+330,et+560,br+50,ta-60].map(Math.round);RD.world='sicilia';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
