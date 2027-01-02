// 万里の長城: one race along the whole wall, from the dragon's head in the sea to the fort in the desert. Shanhai pass, over the mountain to the bridge of nine gates and back under it,
// the true line of the wall at Badaling, a slide down through the woods of Mutianyu, up the stairs of Jiankou to the tower of the eagle, along the back of a dragon in the clouds, and down to Jiayu pass.
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,prof,slope,PF,Fly} from './world.js';
import {BD,BK} from './wall_map.js';
export {build,load,SKYO,light,EV,leaf} from './wall_view.js';
const CT=()=>[[1800,820,16],[1797,740,16],[1780,664,17],[1744,596,19],[1722,520,22],[1732,436,29],[1766,352,41],[1752,262,56],[1684,214,70],[1604,218,84],[1538,182,98],[1524,104,111],[1558,32,122],[1538,-44,131],[1468,-80,133],[1398,-52,126],[1332,-78,112],[1290,-152,96],[1274,-236,81],[1244,-318,69],[1184,-366,64.5],[1110,-376,64],[1040,-372,64],
 // off the bridge, round and back through one of its gates
 [972,-376,61],[914,-414,55],[906,-482,48],[954,-532,42],[1022,-532,37.5],[1074,-490,35.5],[1090,-430,35],[1090,-376,35],[1086,-316,36],[1056,-246,41],[992,-204,50],[918,-186,60],[860,-174,70],[806,-180,84],[772,-212,92],
 ...BD,
 // the slide through the woods
 [0,566,165],[-44,626,157],[-112,652,148],[-180,628,138],[-226,570,127],[-288,548,116],[-350,582,105],[-384,646,94],[-440,696,83],[-516,704,73],[-590,680,65],[-660,660,62],
 // up the white ridge and its stairs
 [-728,634,66],[-774,574,80],[-770,500,97],[-724,440,114],[-688,372,132],[-706,296,150],[-762,240,167],[-774,168,184],[-732,104,202],[-694,38,221],[-690,-30,242],[-702,-98,262],[-722,-160,276],[-738,-206,279],
 // the dragon: tail, a coil under itself, back, neck and brow
 [-764,-262,270],[-806,-328,260],[-874,-370,252],[-956,-362,256],[-1018,-304,266],[-1034,-220,270],[-990,-146,262],[-908,-120,247],[-838,-156,232],[-816,-234,219],[-856,-306,209],[-936,-342,205],[-1020,-334,212],[-1096,-292,224],[-1158,-232,234],[-1234,-202,236],[-1308,-232,226],[-1380,-274,211],[-1456,-262,199],[-1508,-198,192],[-1514,-116,186],[-1504,-36,176],[-1524,42,163],[-1572,104,152],[-1624,160,147],
 // the wall of beaten earth
 [-1684,224,126],[-1738,284,113],[-1738,362,102],[-1690,424,92],[-1704,498,82],[-1772,538,73],[-1846,510,66],[-1890,444,62],[-1950,396,60],[-2024,412,58],[-2066,478,56.5],[-2122,532,55.5],[-2200,546,55],[-2290,546,55],[-2380,546,55],[-2480,546,55],[-2580,546,55],[-2670,546,55],
 // round out of sight, back to the sea
 [-2800,620,-20],[-2860,1100,-140],[-1800,1900,-140],[1000,1900,-140],[1760,1500,-100],[1812,1180,-20],[1811,1080,12],[1808,990,15.5],[1805,900,16]];
export const I={};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=Math.round(a);i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;},B=k=>BD[k];
 const sg=near(1733,560,0,300),jt=near(1500,-68,sg,sg+700),br=near(1184,-366,jt,jt+420),b2=near(1020,-372,br,br+200),un=near(1090,-376,b2+120,b2+420),bd=near(B(0)[0],B(0)[1],un,un+400),n8=near(B(BK.n8)[0],B(BK.n8)[1],bd,bd+400),bg=near(B(BK.gate)[0],B(BK.gate)[1],n8+40,n8+600),s4=near(B(BK.s4)[0],B(BK.s4)[1],bg,bg+500),
  g1=near(0,566,s4,s4+400)-14,l1=g1+14,w0=l1+8,w1=near(-590,680,w0,w0+700),jk=near(-728,634,w1,w1+160),st=near(-694,38,jk,jk+600),eg=near(-724,-166,st,st+200),g2=near(-738,-206,eg,eg+60),l2=near(-764,-262,g2,g2+70)-6,cu=near(-908,-120,l2,l2+400),nk=near(-1504,-36,cu+300,cu+900),g3=near(-1624,160,nk,nk+200),l3=near(-1684,224,g3,g3+80)-8,bn=near(-1890,444,l3,l3+400),f0=near(-2290,546,bn,bn+500),fin=near(-2500,546,f0,f0+200),end=near(-2640,546,fin,fin+140),s0=near(1810,1030,M-400,M);
 Object.assign(I,{s0,sg,jt,br,b2,un,bd,n8,bg,s4,g1,l1,w0,w1,jk,st,eg,g2,l2,cu,nk,g3,l3,bn,f0,fin,end});
 I.parts=[['sea',0,sg+60],['jiaoshan',sg+60,br],['nine',br,bd],['badaling',bd,g1],['slide',w0,w1],['jiankou',w1,g2],['dragon',l2,g3],['desert',l3,f0],['fort',f0,end]];
 // the lips of the leaps turn up a little
 for(const[g,u]of[[g1,1.2],[g2,1.6],[g3,2.0]])for(let i=g-9;i<=g;i++)RD.y[i]+=u*((i-g+9)/9)**1.5;for(const g of[g1,g2,g3])for(let i=g-9;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:10,vmin:24},{a:g2,b:l2,m:12,vmin:25,up:.05},{a:g3,b:l3,m:12,vmin:26,up:.06}];
 const W=new Float32Array(M);for(let i=w0;i<=w1;i++)W[i]=sst(w0,w0+18,i)*(1-sst(w1-18,w1,i));I.W=W;for(let i=w0;i<w1;i++)RD.bk[i]*=1-W[i];
 RD.isPipe=i=>W[RD.w(i)]>.9;RD.isFlat=i=>W[RD.w(i)]<.5;RD.isBoat=()=>false;
 RD.slope=q=>slope(q.lat)*W[q.i];RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+prof(q.lat)*W[q.i];
 I.wid=i=>{i=RD.w(i);if(W[i]>=.5)return PF.rim+.1;if(i>=s0||i<sg+40)return 7.8;if(i>l3-10&&i<l3+110)return 8.2;if(i>g2-14&&i<l2+20||i>g3-14&&i<l3+20||i>g1-14&&i<l1+10)return 7.6;if(i>f0-30&&i<end+30)return 8.4;return 6.8;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[80,sg+70,jt-60,br-40,b2+70,un+90,bd+40,n8+50,bg-40,s4-60,s4+70,w0+110,w1-80,jk+120,st-60,l2+60,cu+60,cu+300,nk-20,l3+60,bn-60,f0-50].map(Math.round);RD.world='wall';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
