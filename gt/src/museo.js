// 美術館と絵の中: along the corridor of a museum, up a spiral round a giant statue, through the frame into
// the sea of the Birth of Venus, back into the galleries, over the table of the Last Supper,
// up the stairs of the School of Athens and out of the last frame into the great hall
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';
import {curve,prof,slope,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './museo_view.js';
const PI=Math.PI;
// ---- places: the rotunda, the four picture frames [x, z, floor of the opening], the shell, the table, the school
export const RO={x:360,z:102,R:96},FR=[[616,20,30],[1486,-100,26],[1846,166,13],[2462,150,20],[2852,6,15],[3536,26,37]],
 SH={x:1176,z:42,r:96},TA={x0:1872,x1:2452,z0:112,z1:214,y:14},SC={x0:2870,x1:3520,z:-4};
const spir=()=>{const o=[],n=16;for(let k=0;k<=n;k++){const u=k/n,a=-PI/2+u*PI*2;o.push([RO.x+Math.cos(a)*72,RO.z+Math.sin(a)*72,lerp(4,27,u)]);}return o;};
const CT=()=>[[-90,30,3],[-20,30,3],[50,30,3],[120,30,3],[190,30,3],[250,30,3],[306,30,3.4],...spir(),[420,30,28.4],[490,26,29],[550,21,29.4],[586,20,30],[612,20,32],[668,18,22],
 [724,15,11],[790,-4,6],[854,-50,4.5],[918,-72,4.5],[974,-40,6],[996,30,8],[1034,104,7],[1104,136,5],
 // round the inside of the shell
 [1176,136,5],[1240,110,7],[1272,50,10],[1254,-18,13],[1226,-72,16],[1250,-128,18],[1316,-146,20],[1384,-118,22.5],[1440,-102,24.5],[1480,-100,27.5],[1536,-100,18],
 [1592,-100,9],[1650,-88,5],[1690,-38,4],[1672,26,4],[1640,78,4],[1656,136,4],[1712,166,5],[1772,167,8],[1812,166,11],[1842,166,15],[1890,166,16],
 // the table, in and out between the dishes
 [1940,150,14.6],[2000,138,14.5],[2062,172,14.5],[2122,190,14.5],[2178,152,14.5],[2236,138,14.5],[2294,172,14.5],[2350,188,14.5],[2398,162,14.8],[2430,151,17],[2458,150,21.5],[2510,150,13],
 [2568,146,6],[2624,118,4],[2660,64,4],[2704,20,5],[2764,7,9],[2816,6,12.5],[2848,6,17],[2898,6,10],
 [2954,0,5],[3012,-34,4],[3070,-36,4],[3118,0,5],[3162,24,8],[3214,28,19],[3266,20,29],[3318,-20,31],[3376,-44,32],[3434,-20,33],[3480,20,35],[3532,26,39.5],[3594,27,27],
 [3656,28,14],[3718,28,6],[3780,28,4],[3850,28,4],[3930,28,4],[4010,28,0],[4130,160,-50],[4000,900,-80],[2000,1200,-80],[200,1100,-80],[-330,800,-70],[-420,400,-50],[-400,110,-16],[-340,34,2.6],[-280,30,3],[-210,30,3],[-150,30,3]];
export const I={};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-130,r0=near(318,30,100,300),r1=near(420,30,r0+150,r0+360);
 const F=(x,z,a,b)=>near(x,z,a,b),g1=F(612,20,r1,r1+200),l1=F(668,18,g1,g1+60),sh=F(1272,50,l1+200,l1+700),g2=F(1480,-100,sh,sh+300),l2=F(1536,-100,g2,g2+60),g3=F(1842,166,l2,l2+400),l3=F(1890,166,g3,g3+60),
  g4=F(2458,150,l3+100,l3+600),l4=F(2510,150,g4,g4+60),g5=F(2848,6,l4,l4+400),l5=F(2898,6,g5,g5+60),st0=F(3150,18,l5,l5+300),st1=F(3266,20,st0,st0+120),g6=F(3532,26,st1,st1+300),l6=F(3594,27,g6,g6+60),fin=F(3800,28,l6,l6+300),end=F(3930,28,fin,fin+200);
 Object.assign(I,{s0,r0,r1,g1,l1,sh,g2,l2,g3,l3,g4,l4,g5,l5,st0,st1,g6,l6,fin,end});
 I.parts=[['corridor',0,r0],['rotunda',r0,g1],['venus',l1,g2],['gallery2',l2,g3],['table',l3,g4],['gallery3',l4,g5],['school',l5,g6],['hall',l6,end]];
 RD.gaps=[[g1,l1],[g2,l2],[g3,l3],[g4,l4],[g5,l5],[g6,l6]].map(([a,b])=>({a,b:b-5,m:11,vmin:25}));
 for(let i=r0+20;i<r1;i++){const t=sst(r0+20,r0+44,i)*(1-sst(r1-24,r1-4,i));RD.bk[i]=lerp(RD.bk[i],.10,t);}
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.slope=()=>0;
 // the treads of the school's stairs shake the car a little
 const tread=q=>{if(q.i<st0||q.i>=st1)return 0;const g=Math.abs(q.gr);if(g<.12)return 0;return .045*Math.sin(q.s/1.5*2*PI)*sst(.12,.2,g);};
 RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+tread(q);
 for(const[a,n,f]of[[l1,90,.80],[l2,80,.84],[l3,60,.92],[l4,50,.9]])for(let i=a-4;i<a+n;i++)RD.vmaxB[i]*=f;
 I.wid=i=>{i=RD.w(i);return i>=r0&&i<r1?7.2:i>=l1&&i<g2?7.6:i>=l3&&i<g4?9.5:i>=l6&&i<end+20?10:i<r0||i>=s0?8.4:7.8;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[60,r0+80,r1+30,l1+70,sh+60,l2+60,l3+70,l3+210,l4+60,l5+50,st1+40].map(Math.round);RD.world='museo';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
