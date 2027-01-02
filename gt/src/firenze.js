// フィレンツェ: the real city at its real size. Metres from the square of the cathedral: x east, z south (map data: OpenStreetMap contributors, ODbL)
// Piazzale Michelangelo -> down Poggi's ramps -> along the Arno -> Ponte Vecchio -> through the Uffizi -> Piazza della Signoria -> Via dei Calzaiuoli
// -> round the Baptistery -> up Brunelleschi's scaffolding round the dome -> wings over the roofs, round the tower of Palazzo Vecchio -> Santa Croce -> the Arno
import {lerp,sst,clamp} from './core.js';import {RD,setRoad} from './road.js';import {curve} from './world.js';import {wings} from './wings.js';
export {build,load,SKYO,light,EV,leaf} from './firenze_view.js';
const Q=1.7,T=55;export const DC=[77,-2]; // the middle of the dome
export const ring=(r,a)=>[DC[0]+Math.cos(a*Math.PI/180)*r,DC[1]+Math.sin(a*Math.PI/180)*r]; // 0 east, 90 south
const CT=()=>{const sp=[[-88,61,9],[-62,61,13],[-36,61,17],[-10,61,21.5],[16,61,26],[42,61,30.5],[68,61,35],[94,60,39.5],[120,57,44],[146,53,48],[172,49,52],[198,47,55.5],[224,45,59],[250,43.5,62.5],[276,42,66],[302,41,69.5],[330,40,73]];
 return[[668,1205,T],[694,1168,T],[732,1142,T],[776,1136,54],[814,1114,52],[826,1084,49.5],[808,1060,47],[768,1056,44.5],[722,1055,41.5],[676,1050,38.5],[634,1050,35.5],[594,1066,32],[566,1091,29],[536,1090,26.5],[528,1062,24],[556,1036,21],[604,1024,17.5],[654,1014,14],[706,1005,10.5],[756,1002,7.5],[792,990,5],[796,966,3.2],[770,948,2.2],[734,926,Q],[690,912,Q],
 // the south bank
 [640,904,Q],[560,893,Q],[470,882,Q],[383,870,Q],[284,857,Q],[193,840,Q],[100,796,Q],[20,754,Q],[-56,715,Q],[-110,688,Q],[-160,664,Q],[-208,652,Q],[-246,646,Q],[-266,628,Q],[-256,608,2.4],
 // Ponte Vecchio
 [-242,588,3.8],[-229,563,4.8],[-216,538,3.8],[-204,514,2.2],[-186,505,Q],[-166,518,Q],[-140,543,Q],[-112,562,Q],[-84,584,Q],[-61,586,Q],[-50,564,Q],[-42,536,Q],[-33,508,Q],[-22,474,Q],[-12,442,Q],[-8,414,Q],[-16,384,Q],[-38,360,Q],[-55,334,Q],[-59,300,Q],[-56,248,Q],[-54,170,Q],[-52,98,Q],[-52,64,Q],
 // round the Baptistery
 [-64,38,Q],[-90,30,Q],[-112,12,Q],[-114,-16,Q],[-96,-38,Q],[-62,-46,Q],[-20,-49,1.9],[24,-55,4.5],[52,-60.5,7],
 ...sp.map(([a,r,y])=>[...ring(r,a),y]),[116.5,-12,75.5],[118,8,78],
 // wings
 [118,60,84],[102,150,88],[52,244,88],[-18,322,86],[-62,398,84],[-72,470,79],[-44,542,71],[22,584,61],[100,578,52],[176,536,43],[240,488,38],[296,448,31],[340,431,20],[382,438,6],
 // Santa Croce and the north bank
 [430,458,Q],[468,480,Q],[478,508,Q],[462,546,Q],[440,600,Q],[420,656,Q],[394,692,Q],[346,706,Q],[290,699,Q],[244,691,Q],[200,679,Q],[145,662,Q],[78,643,Q],[12,624,Q],
 [-40,640,-12],[-60,760,-70],[0,1100,-90],[250,1500,-90],[520,1660,-60],[660,1620,20],[690,1540,T],[684,1460,T],[668,1380,T],[656,1310,T],[654,1250,T]];};
export const I={};
const Wing=wings(I,{floor:34,land:'サンタ・クローチェ広場に着地！'});
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly:Wing});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,hp=near(534,1076,100,600),lg=near(690,912,hp,hp+500),pv0=near(-262,618,lg,lg+800),pv1=near(-204,514,pv0,pv0+120),uf0=near(-52,566,pv1,pv1+200),uf1=near(-12,442,uf0,uf0+120),ca=near(-58,318,uf1,uf1+150),du=near(-52,70,ca,ca+220),t0=near(24,-55,du,du+220),wo=near(118,8,t0+150,t0+400),wa=near(408,448,wo+200,wo+700),sc=near(478,508,wa,wa+120),fin=near(176,672,sc,sc+300),end=near(20,627,fin,fin+150);
 Object.assign(I,{s0,hp,lg,pv0,pv1,uf0,uf1,ca,du,t0,wo,wa,sc,fin,end});I.parts=[['hill',0,lg],['arno',lg,pv0],['ponte',pv0,uf0],['uffizi',uf0,ca],['calza',ca,du],['dome',du,wo],['wings',wo,wa],['croce',wa,end]];
 const g1=near(748,1056,0,hp);I.g1=g1;I.l1=g1+15;for(let i=g1-7;i<=g1;i++)RD.y[i]+=1.3*((i-g1+7)/7)**1.5;for(let i=g1-7;i<=g1;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:I.l1,m:10,vmin:22,up:.06}];
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;
 for(let i=t0;i<=wo+4;i++)RD.bk[i]=0;
 RD.gnd=(x,z,q)=>q.yc-Math.max(-9,Math.min(9,q.lat))*q.bk;
 I.fly=i=>i>wo&&i<wa;
 I.wid=i=>{i=RD.w(i);if(i>=s0||i<lg)return i>g1-10&&i<I.l1+6?8:7.4;if(i<pv0-20)return 7.8;if(i<uf0-4)return 6.2;if(i<uf1+4)return 6.0;if(i<ca)return 6.8;if(i<du)return 6.2;if(i<t0)return 7;if(i<=wo)return 6.6;if(i<wa-25)return 7;if(i<sc+32)return 9.4;return 7.4;};RD.limF=I.wid;RD.narrow=[[1012,1021,-1,3.5],[2474,2484,-1,3.4]];/* corners that stand over the edge (tools/wallfast.cjs, FINE=1) */
 RD.fin=fin*RD.ds;RD.boxRows=[70,190,hp+30,lg+40,lg+190,lg+330,uf0-60,uf1+30,ca+90,du+40,t0+50,t0+150,wa+40].map(Math.round);RD.world='firenze';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 const n=10,a=wo+45,b=wa-75,LA=[0,10,-10,-16,-4,12,16,4,-10,0],HI=[4,12,2,-10,8,16,4,-8,4,0];I.rings=LA.map((lat,k)=>({n:k,s:lerp(a,b,k/(n-1))*RD.ds,lat,h:HI[k],r:6.2}));
 return I;}
// ---- the ground: flat in the town, hills south of the river
const foot=x=>x<0?800:x<200?lerp(800,930,x/200):x<450?lerp(930,990,(x-200)/250):x<750?lerp(990,968,(x-450)/300):lerp(968,1000,clamp((x-750)/500,0,1));
export const hill=(x,z)=>{const d=z-foot(x);if(d<=0)return 0;return 54*sst(0,200,d)*(1-.50*Math.exp(-(((x-430)/135)**2)))+38*sst(1230,1560,z)*Math.exp(-(((x-760)/420)**2))+46*sst(1300,2300,z);};
