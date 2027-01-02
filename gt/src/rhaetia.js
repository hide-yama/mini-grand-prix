// レーティッシュ鉄道: racing on the line itself, beside the red train. Over the Landwasser viaduct into the cliff, round the Greifenstein spiral and the spirals under Preda,
// across the frozen lake on the pass, down the glacier in a bob run of ice, round the open spiral of Brusio to the square of Tirano.
// The three stretches with the spirals keep the true plan of the railway (OpenStreetMap contributors, ODbL); the top is drawn in between.
import {lerp,sst,clamp} from './core.js';import {RD,setRoad} from './road.js';import {curve,prof,slope,PF,Fly} from './world.js';
import {A,B,D} from './rhaetia_map.js';
export {build,load,SKYO,light,EV,leaf} from './rhaetia_view.js';
export const LK={x:1968,z:1200,a:150,b:255,y:232.6};
const CT=()=>[...A,[1254,648,137.2],...B,[1676,1302,229],[1744,1376,232],[1828,1424,233],[1910,1396,233],[1962,1318,233],[1984,1226,233],[1972,1130,233],[1950,1040,233],[1962,960,234.4],
 // the bob run on the glacier
 [2000,890,234],[2010,820,226],[1976,752,216],[1980,680,206],[2046,628,196],[2112,572,186],[2122,496,175],[2066,436,165],[1994,386,155],[1974,312,145],[2022,248,135],[2090,196,126],[2114,120,117],[2086,44,109],[2096,-36,104],
 [2146,-104,101.5],[2230,-138,100.5],[2318,-118,99.6],[2382,-54,98.8],[2408,10,98.2],...D,[2492,850,47],[2496,905,46],[2500,960,46],
 [2540,1090,20],[2460,1500,-90],[1500,1900,-90],[-300,1500,-90],[-800,700,-90],[-640,300,10],[-500,214,70],[-410,180,86],[-320,146,87],[-230,110,87.5],[-150,76,87.6],[-70,40,87.8]];
export const I={};
export function setup(){const d=curve(CT());setRoad(d,{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=a;i<b;i++){const q=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(q<m){m=q;k=i;}}return k;};
 const v0=near(330,-172,0,400),v1=near(566,-140,v0,v0+260),t1=near(540,8,v1,v1+150),fi=near(700,390,t1,t1+500),gr=near(1040,390,fi,fi+300),gx=near(1232,545,gr+300,gr+700),bs=near(1260,704,gx,gx+150),sp=near(1470,1080,bs,bs+400),pr=near(1638,1223,sp+500,sp+1200),
  k0=near(1880,1408,pr,pr+220),k1=near(1952,1020,k0,k0+300),b0=near(2000,890,k1,k1+160),b1=near(2096,-36,b0+300,b0+800),g1=near(2112,572,b0+100,b0+400),l1=near(2122,520,g1,g1+50),g2=near(2022,248,l1,l1+300),l2=near(2062,216,g2,g2+50),br=near(2441,292,b1,b1+500),lp=near(2399,490,br+60,br+240),l9=near(2395,500,lp+120,lp+400),fin=near(2492,850,l9,l9+360),end=near(2500,950,fin,fin+80),s0=near(-330,150,M-300,M);
 const sv0=near(56,-70,0,120),sv1=near(178,-119,sv0,sv0+160),brv=near(2464,390,br,br+110),bq=near(2392,372,lp+60,lp+300);
 Object.assign(I,{s0,sv0,sv1,bq,v0,v1,t1,fi,gr,gx,bs,sp,pr,k0,k1,b0,g1,l1,g2,l2,b1,br:brv,lp,l9,fin,end});
 I.parts=[['landwasser',0,t1],['filisur',t1,gr],['greifenstein',gr,bs],['preda',bs,pr],['lake',pr,b0],['bob',b0,b1],['brusio',b1,end]];
 RD.gaps=[{a:g1,b:l1,m:10,vmin:24},{a:g2,b:l2,m:10,vmin:24}];const gap=i=>i>g1&&i<l1-2||i>g2&&i<l2-2;
 const W=new Float32Array(M);for(let i=b0;i<=b1;i++)W[i]=sst(b0,b0+16,i)*(1-sst(b1-16,b1,i));I.W=W;
 for(let i=b0;i<b1;i++)RD.bk[i]*=1-W[i];
 RD.isPipe=i=>W[RD.w(i)]>.9&&!gap(RD.w(i));RD.isFlat=i=>W[RD.w(i)]<.5;RD.isBoat=()=>false;
 RD.slope=q=>slope(q.lat)*W[q.i];RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk+prof(q.lat)*W[q.i];
 I.wid=i=>{i=RD.w(i);if(W[i]>=.5)return PF.rim+.1;if(i>=k0&&i<=k1)return 7.2+5*sst(k0,k0+20,i)*(1-sst(k1-20,k1,i));return i>=s0||i<v1+60?7.4:i>fin-50&&i<end+20?8.6:7;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[90,t1+40,fi+60,gr+60,gx+10,bs+90,sp+120,sp+330,pr+20,k0+70,b0+70,l1+60,l2+70,b1+80,lp+60,l9+40].map(Math.round);RD.world='rhaetia';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
