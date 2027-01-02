// バレンシア: x = east, z = south; where things stand to one another after OpenStreetMap, drawn together (the old town to about two thirds, the rest closer still).
// The station -> the town hall square in the week of the Fallas -> through the hall of the silk exchange -> round and up the Micalet, off it over the roofs -> the Serranos gate
// -> down into the garden in the old bed of the Turia, under its bridges -> over the sleeping giant -> the white city of the future -> the glass tunnel of the aquarium
// -> round the harbour and over its mouth -> the beach -> the rice fields of the Albufera -> into the great paella
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './valencia_view.js';
export const AY={x:-90,z:372},NO={x:-112,z:726},BU={x:-6,z:640},MK={x:-312,z:112},LO={x:-178,z:62,w:80,d:46},MI={x:10,z:-20,R:38},SE={x:-45,z:-281},QU={x:-470,z:-60},PM={x:498,z:226},GU={a:[664,384],b:[738,532]},HE={x:842,z:716},MU={x:1006,z:742},OC={x:1100,z:930,w:96,d:74,a:.72},
 HB={x0:1326,x1:1428,z0:640,z1:934},PA={x:806,z:1440,R:72},AL={x:1010,z:1640,r:190},CITY=10,BED=2;
// the middle of the old river bed
export const RV=[[-900,-200],[-620,-250],[-330,-332],[-60,-352],[150,-338],[290,-270],[400,-180],[452,-60],[500,70],[560,200],[640,330],[720,470],[800,600],[930,690],[1060,800],[1180,900]],RW=52;
export const rivD=(x,z)=>{let m=1e9;for(let i=0;i<RV.length-1;i++){const[a,b]=RV[i],[c,d]=RV[i+1],u=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);m=Math.min(m,Math.hypot(x-lerp(a,c,u),z-lerp(b,d,u)));}return m;};
export const coast=z=>z<930?1492:1492-Math.max(0,z-980)*.62;
// round the foot of the bell tower, up a short ramp, and the sound of the great bell throws the cars past the belfry on to the roofs
const sp=[[0,40,10.5],[30,34,10.6],[49,10,12],[51,-16,15.4]];
const pn=[];for(let k=0;k<=6;k++){const a=(-62-k*36)*Math.PI/180;pn.push([PA.x+46*Math.cos(a),PA.z+46*Math.sin(a),5.2]);}
const CT=()=>/* the grid needs 112 m of level road behind the line, up to the doors of the station */[[-104,540,10.5],[-98,486,10.5],[-120,436,10.5],[-134,384,10.5],[-124,330,10.5],[-98,284,10.5],[-90,236,10.5],[-116,196,10.5],[-166,180,10.5],[-220,172,10.5],[-256,138,10.5],[-256,92,10.5],[-226,64,10.5],[-178,62,10.5],[-130,62,10.5],[-84,44,10.5],[-40,26,10.5],
 ...sp,[50,-58,20],[48,-100,24.5],[42,-146,20],[14,-188,16],[-22,-222,13],[-42,-256,11.5],[-46,-300,11.5],[-46,-356,11.8],[-42,-408,11.5],[-14,-446,10.8],[34,-456,9.4],[82,-438,7.6],[116,-400,5.6],[146,-358,3.6],[196,-330,2.8],
 // the garden
 [250,-310,2.8],[292,-274,2.8],[308,-226,2.8],[350,-192,2.8],[404,-186,2.8],[440,-150,2.8],[442,-98,2.8],[462,-50,2.8],[500,-14,2.8],[522,34,2.8],[508,88,2.8],[522,140,2.8],[566,168,2.8],[598,210,2.8],[594,262,2.8],[618,310,2.8],[648,354,4],[676,408,10.5],[704,464,16.5],[728,512,18.5],[752,560,9],[784,602,4],
 // the white city and the tank
 [832,632,3],[886,640,3],[932,664,5],[966,706,11.5],[1006,742,16],[1046,780,12.5],[1064,830,5.5],[1072,886,3],[1100,930,3],[1138,964,3],[1188,978,3],[1236,956,3],[1266,908,3],
 // the harbour
 [1286,850,3],[1292,790,3],[1288,730,3],[1278,672,3],[1292,616,3],[1338,590,3.4],[1396,592,3.4],[1442,622,3.4],[1462,676,3.4],[1458,736,3.4],[1464,796,3.6],[1462,852,5.4],[1460,886,6.8],[1454,936,4],[1440,994,3.2],
 // beach, rice fields
 [1404,1048,3],[1380,1106,3],[1326,1150,3],[1300,1206,3],[1256,1252,3],[1196,1268,3],[1146,1302,3],[1104,1346,3],[1046,1358,3],[996,1332,3],[942,1330,3.6],[890,1358,7.6],[856,1386,9.6],...pn,
 [872,1482,9.4],[926,1462,6],[984,1440,-10],[1010,1380,-50],[940,1290,-64],[760,1180,-64],[540,1060,-64],[360,960,-60],[120,880,-60],[-60,820,-24],[-112,744,6],[-113,700,10.5],[-112,650,10.5],[-110,596,10.5]];
export const I={};
export function setup(){setRoad(curve(CT()),{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=Math.round(a);i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-76,ay=near(-120,436,0,260),la=near(-222,64,ay,ay+400),lb=near(-134,62,la,la+90),sa=near(0,40,lb,lb+140),g1=near(51,-14,sa,sa+80),l1=near(48,-100,g1,g1+70),se=near(-45,-281,l1,l1+200),br=near(-44,-400,se,se+110),bd=near(196,-330,br,br+260),pm=near(566,168,bd,bd+480),
  ga=near(648,354,pm,pm+200),g2=near(728,512,ga,ga+140),l2=near(752,560,g2,g2+50)-4,fu=near(886,640,l2,l2+140),mu=near(1006,742,fu,fu+160),oa=near(1074,900,mu,mu+170),ob=near(1134,962,oa,oa+90),hb=near(1286,850,ob,ob+200),hn=near(1396,592,hb,hb+300),g3=near(1460,886,hn,hn+300),l3=near(1454,936,g3,g3+50)-4,be=near(1380,1106,l3,l3+200),al=near(1196,1268,be,be+220),pa=near(884,1364,al,al+300),pb=near(PA.x+46*Math.cos(-206*Math.PI/180),PA.z+46*Math.sin(-206*Math.PI/180),pa+40,pa+260),fin=near(PA.x+46*Math.cos(-270*Math.PI/180),PA.z+46*Math.sin(-270*Math.PI/180),pb,pb+60),end=near(918,1465,fin,fin+80);
 Object.assign(I,{s0,ay,la,lb,sa,g1,l1,se,br,bd,pm,ga,g2,l2,fu,mu,oa,ob,hb,hn,g3,l3,be,al,pa,pb,fin,end});
 I.parts=[['town',0,la],['lonja',la,lb],['spiral',sa,g1],['roofs',l1,se],['down',se,bd],['garden',bd,ga],['giant',ga,g2],['white',l2,oa],['tank',oa,ob],['port',hb,g3],['beach',l3,al],['rice',al,pa],['paella',pa,end]];
 for(const[g,u]of[[g1,1],[g2,1.6],[g3,1.3]])for(let i=g-9;i<=g;i++)RD.y[i]+=u*((i-g+9)/9)**1.5;for(const g of[g1,g2,g3])for(let i=g-9;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:11,vmin:25},{a:g2,b:l2,m:12,vmin:24},{a:g3,b:l3,m:12,vmin:25}];
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 for(const[a,b]of[[la-10,lb+10],[se-14,se+14],[oa-8,ob+8]])for(let i=a;i<=b;i++)RD.bk[i]=0;
 for(const[a,n,f]of[[l1,60,.9],[l2,50,.9],[l3,50,.92]])for(let i=a-4;i<a+n;i++)RD.vmaxB[i]*=f;
 I.wid=i=>{i=RD.w(i);if(i>=la-12&&i<=lb+12)return 7;if(i>=sa&&i<g1-16)return 7.4;if(i>=se-16&&i<=se+14)return 6.8;if(i>=oa-10&&i<=ob+10)return 7.2;for(const[g,l]of[[g1,l1],[g2,l2],[g3,l3]])if(i>=g-16&&i<l+26)return 8.6;if(i<ay+90)return 8.4;return 7.8;};RD.limF=I.wid;RD.narrow=[[bd+122,bd+128,1,6.1],[bd+225,bd+232,1,6.1]];/* corners that stand over the edge (tools/wallfast.cjs, FINE=1) */
 RD.fin=fin*RD.ds;RD.boxRows=[60,ay+50,la-50,lb+40,sa+14,l1+60,br+30,bd+50,bd+200,pm-40,pm+60,l2+50,mu-40,ob+50,hb+70,hn+30,g3-60,be,al+30,pa-30,pa+70].map(Math.round);RD.world='valencia';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
// ---- the lie of the land, before the road is cut into it
export const land=(x,z)=>{const d=rivD(x,z),c=lerp(CITY,2.4,sst(700,1040,x+.35*Math.max(0,z-400)));let h=c;if(z<1000)h=lerp(Math.min(c,BED),c,sst(RW,RW+7,d));
 h=lerp(2.1,h,sst(0,46,Math.max(Math.abs(x-960)-180,Math.abs(z-712)-96)));h=Math.max(h,0)+220*sst(-900,-2300,x-.35*Math.abs(z))*(.6+.4*Math.sin(z*.004+x*.003));
 h=lerp(h,-7,sst(-3,26,x-coast(z)));const q=Math.max(HB.x0-x,x-HB.x1,HB.z0-z,z-HB.z1);h=lerp(-7,h,sst(-7,0,q));const m=Math.max(HB.x1-10-x,890-z,z-934);if(x>HB.x1-12)h=lerp(-7,h,sst(-7,0,m));
 const l=Math.hypot((x-AL.x)/1.7,z-AL.z)-AL.r;h=lerp(-3,h,sst(-20,6,l));return h;};
