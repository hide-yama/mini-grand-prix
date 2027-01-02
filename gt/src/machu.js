// マチュピチュ: from the railway village up the hairpins to the Inca city, through its squares, up the zigzag path on Huayna Picchu,
// then off the summit under the wings of a condor, over the city and back along the cliff path, over the gap of the Inca bridge, to the city gate.
// The city keeps its true plan at one and a half times its size; the valley around it is drawn in (plan: OpenStreetMap contributors, ODbL; heights: SRTM).
import {clamp,lerp} from './core.js';import {RD,setRoad} from './road.js';import {curve} from './world.js';import {wings} from './wings.js';
export {build,load,SKYO,light,EV,leaf} from './machu_view.js';
// metres on the real ground (x east, z south of the main square) -> metres here
export const warp=(x,z)=>{const r=Math.hypot(x,z),k=r<320?1.5:(480+(r-320)*.42)/r;return[x*k,z*k];};
export const unwarp=(x,z)=>{const r=Math.hypot(x,z),k=r<480?1/1.5:(320+(r-480)/.42)/r;return[x*k,z*k];};
export const HY=[-46,-662],HTOP=388;
const D=Math.PI/180;
// the zigzag up the mountain: three sweeps across its face and two hairpins (angle 0 east, 90 south; radius; height)
const zig=()=>{const o=[],P=(a,r,y)=>o.push([HY[0]+Math.cos(a*D)*r,HY[1]+Math.sin(a*D)*r,y]),arc=(a0,a1,r0,r1,y0,y1,n)=>{for(let k=0;k<=n;k++){const t=k/n;P(lerp(a0,a1,t),lerp(r0,r1,t),lerp(y0,y1,t));}};
 arc(74,-14,138,130,262,292,7);P(-21,124.5,295);P(-24,111,298);P(-21,97.5,301);arc(-14,140,92,90,304,343,9);P(151.5,84,346);P(156.5,70,349);P(151,56,352);arc(138,24,50,46,355,374,6);return o;};
const CT=()=>[[1240,-560,32],[1180,-592,31],[1114,-606,30],[1055,-584,29],[1006,-544,28],[962,-506,27],[926,-460,26],[906,-406,25],[902,-345,24],[896,-280,23],[881,-212,22],[852,-156,22],[812,-122,22],[770,-108,22.5],[730,-101,24],
 // five long ramps and their hairpins
 [696,-92,27],[674,-64,32],[668,0,41],[662,80,52],[656,140,59],[640,172,63],[618,172,66],[604,142,69],[606,70,77],[612,-10,86],[606,-90,95],[594,-140,101],[576,-160,104],[556,-150,107],[546,-112,111],[550,-40,119],[556,40,128],[548,120,137],[532,166,143],[512,176,146],[494,160,149],[488,116,154],[492,40,162],[490,-40,171],[476,-96,178],[456,-116,181],[436,-104,184],[428,-60,189],[432,20,198],[434,100,207],[430,180,216],[420,250,224],[396,302,230],[358,318,234],
 // in between the terraces, up past the Temple of the Sun
 [318,280,236],[280,240,236],[234,206,236],[190,184,236],[162,152,238],[150,112,241],[136,74,244],[114,40,248],[84,30,252],[54,42,255],[28,30,257],[16,0,259],[2,-34,262],[-16,-70,266],[-34,-100,269],[-36,-136,269],[-24,-176,265],[0,-208,260],[26,-206,256],[36,-172,252],[46,-130,248],[62,-80,244],[82,-34,241],[108,-6,239],[142,-6,238],[163,-34,238],[160,-78,239],[146,-124,240],[118,-164,240],[88,-196,240],[50,-226,240],[12,-262,241],[-26,-296,243],[-54,-336,246],[-68,-384,249],[-72,-440,252],[-70,-490,256],
 ...zig(),
 // off the summit: round over the river, back across the city, out to the west and round to the cliff
 [0,-690,380],[6,-730,394],[40,-806,408],[140,-880,416],[290,-888,412],[420,-800,400],[490,-660,386],[480,-500,370],[400,-350,354],[290,-220,342],[150,-110,332],[0,0,326],[-150,100,324],[-290,210,326],[-380,350,330],[-392,500,334],[-330,630,336],[-230,690,334],[-140,700,329],
 // the path on the cliff
 [-70,694,324],[0,672,319],[56,630,313],[96,576,307],[112,516,301],[108,456,295],[112,400,289],[132,348,283],[146,300,277],[130,262,273],[100,238,269],[82,212,265],[66,176,261],[56,138,258],[52,96,256],
 [60,60,200],[300,200,-60],[900,500,-90],[1700,300,-90],[1760,-300,-60],[1600,-360,10],[1500,-418,32],[1420,-466,33],[1345,-506,33],[1290,-534,33]];
export const I={};
export function setup(){const d=curve(CT(),2,3);setRoad(d,{latA:12.5,Fly:wings(I,{up:'コンドルがつかんだ！　上と下で、のぼる・おりる',land:'崖の道に着いた！',floor:40,pad:120,cap:36})});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;};
 const s0=near(1455,-446,M-500,M),br=near(770,-108,0,700),zz=near(674,-64,br,br+100),en=near(358,318,zz,zz+1100),sun=near(136,74,en,en+300),sac=near(28,30,sun,sun+120),inti=near(-35,-118,sac,sac+150),pl=near(36,-172,inti,inti+150),con=near(142,-6,pl,pl+200),roc=near(-40,-314,con,con+400),hu=near(-70,-490,roc,roc+200),t0=near(HY[0]+20,HY[1]+45,hu+330,hu+620),wo=near(5,-722,t0,t0+200),wa=near(-70,694,wo,wo+1600),
  g1=near(104,552,wa,wa+300),l1=near(112,532,g1,g1+60),gh=near(146,300,l1,l1+300),pu=near(75,198,gh,gh+150),fin=near(62,160,pu,pu+60),end=near(52,98,fin,fin+80);
 Object.assign(I,{s0,br,zz,en,sun,sac,inti,pl,con,roc,hu,t0,wo,wa,g1,l1,gh,pu,fin,end});
 I.parts=[['pueblo',0,zz],['hairpins',zz,en],['city',en,pl],['plaza',pl,hu],['huayna',hu,wo],['cliff',wa,l1],['gate',l1,end]];
 // the gap of the Inca bridge
 for(let i=g1-9;i<=g1;i++)RD.y[i]+=1.5*((i-g1+9)/9)**1.5;for(let i=g1-9;i<=g1;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:10,vmin:22,up:.06}];
 for(let i=wa;i<wa+16;i++)RD.bk[i]*=(i-wa)/16;for(let i=wa;i<wa+110;i++)RD.vmaxB[i]*=.80;for(let i=l1;i<l1+60;i++)RD.vmaxB[i]*=.8;for(let i=t0;i<=wo+4;i++)RD.bk[i]=0;for(let i=en;i<hu;i++)RD.bk[i]*=.4;
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;
 RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 I.wid=i=>{i=RD.w(i);if(i>=s0||i<br-10)return 7.2;if(i<zz)return 6.6;if(i<en)return 7.2;if(i<hu)return 6.4;if(i<=wo)return 6.8;return i>g1-14&&i<l1+12?7.4:6.6;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[80,br-60,zz+110,zz+330,zz+560,en-60,sun-30,inti-20,pl+30,con+50,roc+30,hu+70,hu+230,t0-50,wa+60,l1+40].map(Math.round);RD.world='machu';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
