// ナポリ: the real city at its real size. Metres from the middle of Piazza del Plebiscito: x east, z south (map data: OpenStreetMap contributors, ODbL)
// Castel Sant'Elmo -> down through the vineyard of San Martino -> Corso Vittorio Emanuele -> the Spanish Quarter under the washing -> Via Toledo
// -> Spaccanapoli -> Via Duomo -> the harbour -> Castel Nuovo -> through the Galleria -> Piazza del Plebiscito -> the sea front -> round Castel dell'Ovo and up on its roof
import {lerp,sst,clamp} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';
export {build,load,SKYO,light,EV,leaf} from './napoli_view.js';
const Q=1.7,T=84;
const CT=()=>[[-985,-1096,T],[-935,-1066,T],[-880,-1032,T],[-832,-1014,T],[-788,-988,T],[-744,-950,83],[-706,-917,82],[-668,-903,81],[-626,-908,79],
 // the vineyard
 [-580,-921,75.5],[-530,-930,71.5],[-480,-934,67.5],[-447,-922,65],[-441,-896,63],[-464,-880,61],[-505,-877,58.5],[-530,-863,56],[-532,-838,54],[-508,-825,52],[-466,-824,49],[-436,-813,46.5],[-430,-789,44.5],[-452,-772,42.5],[-492,-766,40],[-512,-748,38],[-504,-725,36.3],[-470,-716,34.8],[-432,-706,33.4],[-410,-680,32.4],[-407,-650,31.6],[-390,-626,30.4],[-356,-620,28],
 // the Spanish Quarter
 [-300,-616,24.5],[-240,-609,19.5],[-180,-602,14],[-120,-596,9],[-64,-590,5],[-26,-594,3.2],[-4,-618,2.4],[2,-656,Q],[7,-710,Q],[13,-800,Q],[20,-890,Q],[28,-980,Q],[36,-1070,Q],[44,-1140,Q],[62,-1176,Q],[104,-1193,Q],[174,-1222,Q],[212,-1235,Q],[262,-1248,Q],[300,-1266,Q],[340,-1290,Q],
 // Spaccanapoli, the long cut through the old town
 [400,-1322,Q],[450,-1345,Q],[548,-1388,Q],[629,-1423,Q],[720,-1463,Q],[826,-1509,Q],[905,-1543,Q],[950,-1552,Q],[982,-1532,Q],[1007,-1484,Q],[1030,-1430,Q],[1054,-1380,Q],[1078,-1326,Q],[1096,-1280,Q],[1116,-1222,Q],[1132,-1168,Q],[1130,-1118,Q],[1100,-1080,Q],[1050,-1050,Q],
 // the harbour road
 [990,-1008,Q],[915,-938,Q],[831,-856,Q],[768,-770,Q],[717,-683,Q],[652,-574,Q],[592,-474,Q],[552,-420,Q],[506,-406,Q],[440,-420,Q],[370,-432,Q],[312,-430,Q],[274,-404,Q],[252,-366,Q],[230,-325,Q],[200,-294,Q],[160,-282,Q],
 // the Galleria
 [116,-280,Q],[58,-283.6,Q],[6,-286.8,Q],[-24,-285,Q],[-38,-262,Q],[-38,-226,Q],[-30,-186,Q],[-26,-146,Q],[-22,-108,Q],[-26,-72,Q],[-52,-38,Q],[-64,2,Q],[-50,42,Q],[-14,62,Q],[28,56,Q],[66,62,Q],[98,92,Q],[136,142,Q],[176,196,Q],[212,246,Q],[236,290,Q],
 // the sea front
 [236,328,Q],[220,376,Q],[200,426,Q],[180,474,Q],[152,546,Q],[126,606,Q],[100,648,Q],[58,664,Q],[4,664,Q],[-44,664,Q],[-72,682,Q],[-84,716,Q],[-91,756,Q],[-92,788,2.2],[-72,822,3.6],
 // on trestles round the castle
 [-36,866,5.6],[-4,916,8],[24,966,10.5],[38,1012,12.8],[22,1050,15],[-20,1058,17],[-58,1030,19],[-92,984,21.2],[-128,930,23.6],[-152,884,25.6],[-154,838,27.4],[-130,812,28.6],[-100,822,29],[-78,858,29],[-52,904,29],[-26,948,29],
 [0,1000,10],[40,1120,-60],[-300,1300,-90],[-1100,900,-90],[-1500,0,-90],[-1560,-700,-60],[-1420,-1100,20],[-1330,-1200,T],[-1240,-1224,T],[-1160,-1196,T],[-1080,-1152,T],[-1030,-1122,T]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-150,sm=near(-668,-903,0,500),vy=near(-600,-916,sm,sm+80),cv=near(-410,-680,vy,vy+700),qs=near(-340,-619,cv,cv+150),tl=near(-4,-618,qs,qs+300),ge=near(80,-1184,tl,tl+500),sp=near(290,-1273,ge,ge+200),dm=near(960,-1550,sp,sp+500),mr=near(1050,-1050,dm,dm+400),cn=near(552,-420,mr,mr+600),ga=near(118,-281,cn,cn+400),gb=near(-26,-280,ga,ga+120),pl=near(-16,-100,gb,gb+200),pe=near(66,62,pl,pl+250),sl=near(236,300,pe,pe+250),cw=near(-72,682,sl,sl+450),ov=near(-76,816,cw,cw+120),fin=near(-120,942,ov+120,ov+400),rf=near(-112,812,fin,fin+150),end=near(-34,934,rf,rf+120);
 Object.assign(I,{s0,sm,vy,cv,qs,tl,ge,sp,dm,mr,cn,ga,gb,pl,pe,sl,cw,ov,fin,rf,end});I.parts=[['vomero',0,vy],['vineyard',vy,cv],['quartieri',cv,tl],['toledo',tl,ge],['spacca',ge,dm],['duomo',dm,mr],['porto',mr,cn],['galleria',cn,gb],['plebiscito',gb,sl],['lungomare',sl,cw],['ovo',cw,end]];
 // two jumps: off a terrace of the vineyard, and over a ferry ramp at the harbour
 const g1=near(-592,-918,sm,cv),g2=near(800,-814,mr,cn);RD.gaps=[[g1,1.5,15],[g2,2.0,17]].map(([g,h,n],k)=>{for(let i=g-8;i<=g;i++)RD.y[i]+=h*((i-g+8)/8)**1.5;for(let i=g-8;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;I['g'+(k+1)]=g;I['l'+(k+1)]=g+n;return{a:g,b:g+n,m:10,vmin:22,up:.06};});
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;
 // squares and streets by the sea are flat: no bank between the quarter and the causeway
 for(let i=tl-30;i<=cw+12;i++)RD.bk[i]*=Math.max(1-sst(tl-30,tl-6,i),sst(cw-10,cw+12,i));
 for(let i=I.l1-2;i<I.l1+90;i++)RD.vmaxB[i]*=.84;
 RD.gnd=(x,z,q)=>q.yc-Math.max(-9,Math.min(9,q.lat))*q.bk;
 I.wid=i=>{i=RD.w(i);if(i>=s0||i<vy)return 7.4;if(i<cv)return i>g1-10&&i<I.l1+6?8:7.0;if(i<qs)return 7;if(i<tl-16)return 5.9;if(i<ge)return 7.4;if(i<sp)return 7.2;if(i<dm-14)return 5.8;if(i<mr)return 7.4;if(i<cn)return 9;if(i<ga-10)return 7.8;if(i<gb+6)return 6.6;if(i<pl)return 7.4;if(i<pe)return 9;if(i<cw)return 8;if(i<ov)return 6.8;return 7;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[80,sm+10,vy+150,qs+70,tl+110,sp+60,sp+230,dm+90,mr+130,cn+60,pl+40,sl+90,cw+30,ov+90].map(Math.round);RD.world='napoli';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
// ---- the ground: the hill of San Martino falls in terraces to the Corso, then the quarter runs down to Via Toledo
const VT=[[-1000,70],[-930,68],[-905,64],[-870,58],[-824,49],[-780,41],[-745,36.5],[-700,33]];
export const hill=(x,z)=>{const u=clamp((-395-x)/235,0,1),top=30.5*sst(-20,-400,x)+51*(u*u*(3-2*u));let v=VT[VT.length-1][1];for(let k=0;k<VT.length-1;k++)if(z<VT[k+1][0]){v=lerp(VT[k][1],VT[k+1][1],clamp((z-VT[k][0])/(VT[k+1][0]-VT[k][0]),0,1));break;}
 const w=sst(-575,-545,x)*(1-sst(-428,-410,x))*sst(-990,-950,z)*(1-sst(-712,-690,z));return lerp(top,v,w)*sst(-230,-480,z)*(1-sst(-1180,-1560,z));};
