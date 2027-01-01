// カッパドキア: from Goreme past the churches in the rock, through the rose canyon to the mushroom rocks, up the valley of pillars and the white valley,
// down round the great shaft of an underground city, up round the castle rock of Uchisar, and off its top among the balloons back to the village.
// The places keep their true bearings at three tenths of the distance (positions: OpenStreetMap contributors, ODbL); Derinkuyu, far to the south, is moved near.
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,prof,slope,PF} from './world.js';import {wings} from './wings.js';
export {build,load,SKYO,light,EV,leaf} from './cappa_view.js';
const D=Math.PI/180;
// the shaft of the underground city, and the castle rock
export const SH={x:-840,z:800,r:56,y0:126,y1:86,a0:45,a1:855},UC={x:-615,z:417,y0:129,y1:214,r0:108,r1:43,a0:132,a1:-360};
const shaft=t=>{const a=lerp(SH.a0,SH.a1,t)*D;return[SH.x+Math.cos(a)*SH.r,SH.z+Math.sin(a)*SH.r,lerp(SH.y0,SH.y1,t)];};
const castle=t=>{const a=lerp(UC.a0,UC.a1,t)*D,r=lerp(UC.r0,UC.r1,Math.pow(t,.8));return[UC.x+Math.cos(a)*r,UC.z+Math.sin(a)*r,lerp(UC.y0,UC.y1,t)];};
const CT=()=>[[-110,62,61],[-40,48,61],[40,42,61],[120,54,62],[196,92,65],[262,136,68],[336,172,72],[418,180,75],[492,146,77],[548,84,79],[604,34,80],[662,-8,79],[704,-72,76],[692,-148,74],[628,-188,74],[574,-240,76],[600,-312,83],[606,-388,90],[544,-430,95],[470,-414,95],
 // a leap over the canyon of Meskendir
 [412,-448,86],[424,-522,77],[498,-560,70],[580,-598,62],[616,-676,54],[586,-760,46],[604,-846,40],[684,-890,36],[764,-948,33],[792,-1036,31],[748,-1116,31],[664,-1146,31],[592,-1108,31],[516,-1120,32],[436,-1094,34],[398,-1012,37],[392,-922,41],[330,-858,45],[246,-838,47],[166,-776,46],[88,-716,45],[2,-694,44],
 // the valley of the pillars, then the white valley
 [-76,-646,46],[-112,-566,50],[-88,-486,54],[-136,-414,58],[-204,-352,63],[-190,-268,69],[-246,-198,75],[-332,-176,81],[-396,-112,87],[-384,-26,93],[-318,24,97],[-290,98,101],[-330,172,105],[-396,226,109],[-400,306,113],[-362,378,116],[-400,456,119],[-478,520,122],[-560,596,125],[-640,674,127],[-724,760,127],
 ...Array.from({length:29},(_,k)=>shaft(k/28)),
 // the hall, and out into the green valley
 [-920,799,85],[-970,749,84.5],[-1022,697,84],[-1072,636,83],[-1096,560,84],[-1062,480,88],[-984,428,96],[-900,410,105],[-822,440,114],[-760,486,122],
 ...Array.from({length:25},(_,k)=>castle(k/24)),
 // off the top, among the balloons
 [-572,372,218],[-566,312,226],[-530,220,234],[-460,110,238],[-370,-20,238],[-256,-170,234],[-150,-340,226],[-96,-520,214],[-30,-680,204],[110,-780,196],[290,-770,188],[430,-660,178],[490,-510,166],[450,-370,150],[376,-270,130],[322,-208,112],
 // the last ridge down to the village
 [264,-162,103],[200,-142,97],[134,-152,90],[66,-168,83],[6,-146,76],[-50,-96,70],[-124,-84,65],[-178,-44,62],[-182,20,61],[-156,56,61]];
export const I={};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly:wings(I,{up:'魔法のじゅうたん！　ドリフトを押すと上昇',land:'ギョレメの丘に着いた！',floor:40,pad:110,cap:38})});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;};
 const mu=near(418,180,0,500),me=near(662,-8,mu,mu+300),ro=near(606,-388,me,me+500),g1=near(440,-426,ro,ro+200),l1=near(412,-448,g1,g1+60),pa=near(764,-948,l1,l1+600),pb=near(664,-1146,pa,pa+300),cv=near(392,-922,pb,pb+400),lo=near(2,-694,cv,cv+500),w0=near(-204,-352,lo,lo+400),w1=near(-384,-26,w0,w0+400),pi=near(-330,172,w1,w1+260),dk=near(-640,674,pi,pi+600),
  u0=near(-784,823,dk,dk+200),t0=near(-572,372,u0+500,M),wo=near(-570,352,t0,t0+40),wa=near(308,-198,wo+500,M),fin=near(-90,-88,wa,M),end=near(-170,46,fin,M);
 // the underground stretch ends where the hall opens on the valley
 const dn=near(-879,840,u0+340,u0+560),u1=near(-1034,684,dn,dn+200),ih=near(-1096,560,u1,u1+140),uc=near(-688,497,ih,ih+500),s0=end+2;
 Object.assign(I,{s0,mu,me,ro,g1,l1,pa,pb,cv,lo,w0,w1,pi,dk,u0,dn,u1,ih,uc,t0:t0-30,wo,wa,fin,end});
 I.parts=[['goreme',0,me],['rose',me,g1],['pasabag',l1,cv],['love',cv,w0],['white',w0,w1],['pigeon',w1,u0],['under',u0,u1],['ihlara',u1,uc],['castle',uc,wo],['last',wa,end]];
 for(let i=g1-9;i<=g1;i++)RD.y[i]+=1.6*((i-g1+9)/9)**1.5;for(let i=g1-9;i<=g1;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:12,vmin:24,up:.05}];
 const W=new Float32Array(M);for(let i=w0;i<=w1;i++)W[i]=sst(w0,w0+18,i)*(1-sst(w1-18,w1,i));I.W=W;for(let i=w0;i<w1;i++)RD.bk[i]*=1-W[i];
 for(let i=wa;i<wa+16;i++)RD.bk[i]*=(i-wa)/16;for(let i=wa;i<wa+80;i++)RD.vmaxB[i]*=.80;for(let i=t0-30;i<=wo+4;i++)RD.bk[i]=0;for(let i=u0-6;i<u1;i++)RD.bk[i]*=.6;
 RD.isPipe=i=>W[RD.w(i)]>.9;RD.isFlat=i=>W[RD.w(i)]<.5;RD.isBoat=()=>false;
 RD.slope=q=>slope(q.lat)*W[q.i];RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+prof(q.lat)*W[q.i];
 I.wid=i=>{i=RD.w(i);if(W[i]>=.5)return PF.rim+.1;if(i>=u0-8&&i<u1+6)return 7.6+2.4*sst(dn+6,dn+24,i)*(1-sst(u1-20,u1-4,i));if(i>=uc&&i<=wo)return 7;if(i>=s0||i<70||i>fin-60)return 8;return i>g1-14&&i<l1+14?7.8:7;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[80,mu-30,me-20,ro-110,ro-20,l1+60,pa-60,pb-20,cv-60,lo+50,w0+90,pi-20,dk-60,u0+90,u0+260,u1-50,ih+120,uc+110,uc+300,wa+50].map(Math.round);RD.world='cappa';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 const n=13,a=wo+60,b=wa-120,LA=[0,-12,10,22,4,-18,-8,12,20,-6,-20,-4,0],HI=[5,12,0,-12,-6,12,18,4,-10,10,16,4,0];I.rings=LA.map((lat,k)=>({n:k,s:lerp(a,b,k/(n-1))*RD.ds,lat,h:HI[k],r:6.4}));
 return I;}
