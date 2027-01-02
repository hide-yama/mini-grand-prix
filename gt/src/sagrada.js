// サグラダ・ファミリア: one building, in its own proportions, drawn about three times as wide and 1.7 times as high so that there is room to race in it.
// x = to the north-east (the Nativity, morning light, blue and green glass), z = to the south-east (the Glory, the great stair).
// The avenue -> along the Nativity front -> up the stair of the Glory -> the forest of columns -> round the apse -> the galleries under the windows -> once round the spiral stair in the tower of Jesus, then a shaft of light lifts the cars out over the roofs
// -> the sky walk that swings between the towers, the other way round -> off the end, carried by the doves of the tree of life -> over the town and back to the square
import {clamp,lerp} from './core.js';import {RD,setRoad} from './road.js';import {curve} from './world.js';import {wings} from './wings.js';
export {build,SKYO,light,EV,leaf} from './sagrada_view.js';
export const FL=10,NV=76,AV=57,CV=102,HR=28,SR=78,AP={x:0,z:-62}; // floor, vault of the nave, of the aisles, of the crossing; radius of the spiral, of the sky walk; middle of the apse
const hx=()=>{const o=[];for(let k=0;k<=14;k++){const a=-Math.PI/2-k*Math.PI/6;o.push([Math.cos(a)*HR,Math.sin(a)*HR,54+k*1.45]);}return o;};
// lifted from the stair (74) out of the lattice to the roof of the nave (108); west side, apse, east side, back over the nave
const sky=()=>[[-28,0,82],[-25,12,88],[-15,24,96],[-6,37,103],[-1,52,107],[0,66,108],[-3,80,109.3],[-14,96,111],[-36,106,113.5],[-58,99,115.8],[-71,81,118],[-74,58,120.5],[-71,30,123],[-75,4,126],[-76,-22,129],[-70,-50,132],[-54,-76,135],[-28,-94,137.5],[2,-100,140],[32,-94,142],[56,-76,143.5],[70,-50,144.5],[74,-22,145],[71,4,145],[74,30,144],[70,55,142],[52,73,140],[26,78,138],[-2,76,136],[-29,79,133],[-54,90,129.5],[-73,106,126.5],[-82,124,126],[-85,144,128.5]];
const CT=()=>[[330,-334,2],[286,-288,2],[238,-240,2],[196,-196,2],[164,-148,2],[149,-94,2],[146,-36,2],[146,24,2],[149,84,2],[148,142,2],[136,200,2],[104,246,2],[56,264,2],[18,244,3.6],[2,206,6.4],[0,172,9.4],[0,144,10],[-7,116,10],[7,84,10],[2,52,10],[12,16,10],[36,-8,10.4],[47,-36,11.6],[42,-66,14],[30,-91,16.4],[0,-104,19.5],[-30,-91,22.6],[-42,-66,25],[-48,-36,27.4],[-57,-6,30],[-58,26,32.4],[-56,60,35],[-55,90,37.4],[-46,113,39.4],[-22,122,41],[0,122.5,42],[22,122,43],[46,113,44.6],[55,90,46],[56,60,47.4],[56,34,48.8],[50,8,50.4],[36,-13,51.8],[19,-25,53],
 ...hx(),...sky(),
 // carried by the doves
 [-80,194,130],[-52,262,128],[18,332,122],[118,366,114],[226,350,104],[316,290,92],[372,200,80],[420,110,66],[482,60,50],[548,40,36],[560,-20,26],[506,-36,18],[450,-8,11],[400,24,5],[356,40,2],[310,46,2],[262,46,2],[222,45,2],[186,43,2],
 [160,36,-14],[120,0,-50],[40,-130,-60],[60,-330,-50],[180,-470,-24],[310,-480,0],[374,-430,2],[366,-378,2]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly:wings(I,{up:'鳩の群れが運んでくれる！　上と下で、のぼる・おりる',land:'サグラダ・ファミリア広場に着いた！',floor:66,pad:120,cap:36})});const M=RD.M;
 const near=(x,y,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=Math.round(a);i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2+(RD.y[i]-y)**2*4;if(e<m){m=e;k=i;}}return k;};
 const s0=near(286,2,-288,0,200),fr=near(146,2,-36),sq=near(148,2,142),up=near(18,3.6,244),gl=near(0,10,144),nv=near(7,10,84),cr=near(12,10,16),ap=near(42,14,-66),az=near(-42,25,-66),g0=near(-57,30,-6),gs=near(0,42,122.5),g1=near(56,48.8,34),h0=near(19,53,-25),h1=near(-24,74.3,-14,h0),l1=near(0,107.8,62,h1),sk=near(-34,113,109,l1),wo=near(-85,128.5,144,sk+100),wa=near(356,2,40,wo+200),fin=near(252,2,46,wo+200),end=near(190,2,43,wo+200);
 Object.assign(I,{s0,fr,sq,up,gl,nv,cr,ap,az,g0,gs,g1,h0,h1,l1,sk,wo,t0:wo-40,wa,fin,end});
 I.parts=[['square',0,up],['stair',up,gl],['nave',gl,ap],['apse',ap,g0],['gallery',g0,h0],['spiral',h0,h1],['sky',l1+4,wo],['fly',wo,wa],['goal',wa,end]];
 for(let i=wo-9;i<=wo;i++)RD.y[i]+=1.4*((i-wo+9)/9)**1.5;for(let i=wo-9;i<=wo;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 for(let i=h1-8;i<=h1;i++)RD.y[i]+=1.6*((i-h1+8)/8)**1.5;for(let i=h1-8;i<=h1;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:h1,b:l1,m:10,vmin:26}];for(let i=h1-46;i<h1;i++)RD.vmaxB[i]*=.9;for(let i=l1-4;i<l1+56;i++)RD.vmaxB[i]*=.88;RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 for(let i=gl-20;i<cr;i++)RD.bk[i]*=.3;for(let i=wa-30;i<end;i++)RD.bk[i]=0;
 I.wid=i=>{i=RD.w(i);return i<up-20?8.2:i<gl+8?8.6:i<ap-20?8:i<g0+8?7.4:i<h0?7.2:i<h1+2?6.9:i<l1+34?8:i<wo-24?7.4:8.6;};RD.limF=I.wid;
 
 RD.fin=fin*RD.ds;RD.boxRows=[s0+70,fr+40,sq-20,up-20,gl+20,cr-10,ap+50,g0+20,gs-40,gs+50,h0+50,l1+60,sk+90,sk+230,wo-70].map(Math.round);RD.world='sagrada';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
