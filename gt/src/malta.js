// マルタ: the street race round Mdina, run as a lap on the roads it really uses, metre for metre (plan: OpenStreetMap contributors, ODbL; heights: SRTM).
// Start under the western wall, down the narrow lane to the old railway station, over the bridge, along the dual carriageway below the barracks of Mtarfa,
// round the roundabout and the hairpin into the valley, and up the steep road back to the walls.
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve} from './world.js';
export {build,load,SKYO,light,EV,leaf} from './malta_view.js';
const CT=()=>[
 // under the wall, then the lane (Triq l-Gharreqin and its branch)
 [141,46,183.9],[135,64,183.9],[125,81,183.6],[110,91.5,182.9],[91,92.5,181.8],[64,93.5,180],[42,97,178],[20,91,175.2],[4,80,172],[-5,62,168.6],[-10,41,164.8],[-23,23,161.3],[-41,13,159],[-54,2,157.6],[-64,-18,156],[-84,-35,155],
 // the bridge, up to the carriageway and the sharp right
 [-131,-72,154],[-154,-91,155],[-190,-123,160],[-216,-146,165],[-234,-162,168.5],[-246,-178,170.6],[-243,-193,171.5],[-228,-203,171.8],[-204,-217,171.8],
 [-90,-289,170.6],[13,-357,170.4],[47,-374,169.8],[129,-403,168.2],[220,-435,164.5],[307,-471,157.5],[375,-504,152],[405,-523,150],[418,-540,149.2],[432,-553,148.6],[448,-552,148],[459,-539,147.4],[466,-520,146.8],[475,-497,146.2],[486,-466,145],[500,-440,143.6],[522,-423,142],[548,-413,140.8],[574,-409,139.8],
 // the hairpin, and the valley
 [595,-407,139],[608,-400,138.6],[610,-387,138.3],[598,-379,138],[578,-374,137.8],[548,-361,137.4],[470,-326,136.6],[388,-291,137.2],[327,-237,142.2],[300,-226,145.2],[273,-219,148.4],[246,-205,152.4],[222,-183,156.6],[203,-158,160.8],[192,-132,164.8],[181,-106,168.8],
 // the climb to the wall
 [167,-80,172.6],[160,-52,176],[156,-24,179],[151,2,181.4],[146,26,183]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;};
 const la=near(104,92),st=near(-52,5),br=near(-90,-40),b2=near(-172,-108),du=near(-232,-201),ba=near(13,-357),ra=near(412,-533),rb=near(466,-520),ha=near(594,-407),hb=near(588,-377),va=near(388,-291),cl=near(200,-154),wl=near(156,-24),end=M;
 Object.assign(I,{la,st,br,b2,du,ba,ra,rb,ha,hb,va,cl,wl,end});
 I.parts=[['lane',0,st],['bridge',st,du],['dual',du,ra],['round',ra,rb],['kavallier',rb,hb],['valley',hb,cl],['climb',cl,M]];
 for(let i=0;i<M;i++)RD.bk[i]*=.55;
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 // half width: [sample, metres] with soft changes between
 const W=[[0,7.2],[la-14,7.0],[la+14,6.0],[st,6.0],[br,6.2],[b2,6.2],[b2+14,7.0],[du,7.6],[ra,7.6],[rb,7.4],[hb,7.4],[hb+20,6.4],[cl,6.4],[cl+20,6.6],[wl,7.0],[M,7.2]];
 const w=new Float32Array(M);for(let i=0,k=0;i<M;i++){while(k<W.length-2&&i>=W[k+1][0])k++;w[i]=lerp(W[k][1],W[k+1][1],sst(W[k][0],W[k+1][0],i));}
 I.wid=i=>w[RD.w(i)];RD.limF=I.wid;
 RD.boxRows=[40,br-4,du+50,ba+60,rb+24,va-60,cl-20].map(Math.round);RD.fin=undefined;RD.runoff=undefined;RD.gaps=undefined;RD.world='malta';RD.side=[];RD.lamps={value:[]};
 return I;}
