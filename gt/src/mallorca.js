// マヨルカ島: x = east, z = south; where things stand to one another after OpenStreetMap, the whole island drawn together to about a twenty-fifth.
// Bellver, the round castle: round its yard, up and off the wall -> the bay and the cathedral of Palma -> the windmills of the plain -> the lake in the dragon's cave in the east
// -> back through the almond blossom -> the stone terraces and Valldemossa -> Soller and its tram -> up to the Reis pass -> the knot of sa Corbata, where the road goes under itself
// -> the bends of Sa Calobra -> the gorge of Pareis and the sea -> the cliffs of Formentor, over a chasm, to the lighthouse
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './mallorca_view.js';
export const BV={x:-520,z:60,R:30,y:44},CA={x:60,z:-16,y:15},CV={x:960,z:44,a:128,b:112},VA={x:-50,z:-520},SO={x:232,z:-726},RE={x:650,z:-812},NU={x:676,z:-936,R:36},GO=[[600,-1163],[690,-1152],[752,-1180],[772,-1240],[766,-1290]],FA={x:1316,z:-1606,R:42};
const ring=[];for(let k=0;k<=8;k++){const a=(90-k*45)*Math.PI/180;ring.push([BV.x+BV.R*Math.cos(a),BV.z+BV.R*Math.sin(a),44.6+k*1.36]);}
const knot=[];for(let k=0;k<=6;k++){const a=(180+k*45)*Math.PI/180;knot.push([NU.x+NU.R*Math.cos(a),NU.z+NU.R*Math.sin(a),96-k*2.3]);}
const fa=[];for(let k=0;k<=5;k++){const a=(104-k*39)*Math.PI/180;fa.push([FA.x+FA.R*Math.cos(a),FA.z+FA.R*Math.sin(a),47]);}
const CT=()=>[[-716,118,44.5],[-660,104,44.5],[-604,94,44.5],[-560,90,44.5],...ring,[-474,90,56.2],[-440,92,55],[-400,96,45.5],[-350,104,39.5],[-300,96,33],[-250,66,26.5],[-196,58,20],[-146,80,13.5],[-96,106,7.5],[-40,112,4.6],[20,112,4.4],[80,112,4.4],[140,110,4.4],[200,92,4.6],
 // windmills
 [250,52,5.5],[306,24,6],[366,36,6],[422,70,6],[484,78,6],[540,44,6],[590,0,6],[648,-22,6],[706,-6,5.4],[758,30,4.4],[812,72,3],
 // the cave
 [868,104,3],[930,120,3],[992,114,3],[1040,80,3],[1058,28,3],[1044,-24,3.4],[1014,-72,5],
 // almonds
 [966,-112,7],[906,-130,8],[846,-166,8],[790,-214,8],[724,-226,8],[664,-200,8],[602,-196,8],[550,-238,8],[510,-292,8.6],[450,-312,9],[390,-288,9],[328,-276,9],[272,-310,10],[224,-358,11.5],[164,-376,13.5],[108,-400,17],
 // terraces, Valldemossa
 [62,-442,22],[8,-456,28],[-50,-450,34],[-104,-474,39.5],[-126,-524,43],[-104,-576,43],[-52,-598,39.5],[2,-588,34],[52,-604,28],[92,-648,21.5],[134,-696,15.5],[186,-724,12.6],[240,-728,12],[296,-746,12],
 // up to the pass
 [350,-748,15.5],[400,-718,21.5],[446,-676,29],[508,-652,37],[574,-660,45],[636,-646,52.5],[694,-608,61],[756,-588,69],[816,-606,77],[842,-660,84.5],[806,-708,91.5],[746,-718,98.5],[690,-742,104],[654,-790,106],[640,-846,102.5],[640,-900,98.5],
 ...knot,[640,-900,80],[590,-898,74],[540,-880,67.5],[488,-884,61],[446,-914,54.5],[446,-960,49],[488,-984,43],[546,-982,36],[602,-990,29.5],[634,-1026,24],[612,-1066,19],[556,-1066,13.5],[500,-1060,9],[458,-1086,6],[464,-1132,4.2],[510,-1158,3.4],[560,-1166,3],[620,-1162,3],[690,-1152,3],[744,-1174,3],[770,-1228,2.8],[768,-1284,2.6],
 // across the water and up the cape
 [796,-1336,2.8],[850,-1360,3],[908,-1352,4.5],[958,-1326,10],[1012,-1324,17],[1052,-1358,24.5],[1052,-1412,32],[1034,-1464,39],[1062,-1510,45.5],[1116,-1524,51],[1164,-1534,56.5],[1204,-1548,48.5],[1244,-1558,47.4],[1276,-1563,47],...fa,
 [1268,-1652,46],[1226,-1668,36],[1160,-1690,0],[1040,-1600,-50],[760,-1400,-70],[300,-1000,-70],[-200,-560,-70],[-640,-240,-50],[-900,-40,-10],[-930,70,26],[-870,128,42],[-790,128,44.5]];
export const I={};
export function setup(){setRoad(curve(CT()),{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=Math.round(a);i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;},R=(p,a,n)=>near(p[0],p[1],a,a+n);
 const s0=M-50,bv=R([-574,90],0,120),bo=R([-550,60],bv+60,130),g1=R([-447,91],bo,90),l1=R([-400,96],g1,40)-4,bay=R([-96,106],l1,240),se=R([200,92],bay,220),ci=R([826,80],se,460),ck=R([1040,80],ci,180),co=R([1030,-50],ck,120),al=R([906,-130],co,160),te=R([108,-400],al,560),va=R([-126,-524],te,220),so=R([186,-724],va,260),sp=R([296,-746],so,120),pa=R([654,-790],sp,520),k0=R([640,-900],pa,110),k1=R([640,-900],k0+40,140),ca=R([446,-914],k1,190),go=R([560,-1166],ca,420),se2=R([768,-1284],go,190),pe=R([908,-1352],se2,140),g2=R([1160,-1533],pe,300),l2=R([1204,-1548],g2,50)-4,fl=R(fa[0],l2,100),fin=R([fa[4][0],fa[4][1]],fl,120),end=R([1268,-1652],fin,70);
 Object.assign(I,{s0,bv,bo,g1,l1,bay,se,ci,ck,co,al,te,va,so,sp,pa,k0,k1,ca,go,se2,pe,g2,l2,fl,fin,end});
 I.parts=[['castle',0,g1],['bay',l1,se],['mills',se,ci],['cave',ci,co],['almond',co,te],['terrace',te,so],['tram',so,sp],['climb',sp,k0],['knot',k0,k1],['bends',k1,go],['gorge',go,se2],['cape',se2,g2],['light',l2,end]];
 for(const[g,u]of[[g1,1],[g2,1.5]])for(let i=g-9;i<=g;i++)RD.y[i]+=u*((i-g+9)/9)**1.5;for(const g of[g1,g2])for(let i=g-9;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:11,vmin:23},{a:g2,b:l2,m:12,vmin:24}];
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 for(const[a,b]of[[bv-14,bv+12],[ci-10,co+10]])for(let i=a;i<=b;i++)RD.bk[i]=0;
 for(const[a,n,f]of[[l1,60,.9],[l2,50,.86]])for(let i=a-4;i<a+n;i++)RD.vmaxB[i]*=f;
 I.wid=i=>{i=RD.w(i);if(i>=bv-10&&i<g1-16)return 7.4;for(const[g,l]of[[g1,l1],[g2,l2]])if(i>=g-16&&i<l+26)return 8.6;if(i<bv-10)return 8.4;if(i>=ci-10&&i<=co+10)return 8;return 7.8;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[40,l1+60,bay+60,se+60,se+180,ci-40,ck,al,al+150,al+300,te+60,va+50,so+40,sp+80,sp+230,pa-20,k1+40,ca+70,go-60,go+70,se2+50,pe+80,g2-60].map(Math.round);RD.world='mallorca';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
// ---- the lie of the land, before the road is cut into it
const fl=Math.floor,hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-fl(s);},vn=(x,y)=>{const a=fl(x),b=fl(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return lerp(lerp(hs(a,b),hs(a+1,b),p),lerp(hs(a,b+1),hs(a+1,b+1),p),q);};
export const rg=(x,y)=>{let s=0,a=.55,f=1;for(let k=0;k<4;k++){s+=a*(1-Math.abs(2*vn(x*f+k*7.3,y*f+k*3.1)-1));a*=.5;f*=2.1;}return s;};
// how far inland of the north-west shore (negative = out at sea)
export const nw=(x,z)=>((z+934)+.585*(x-100))*.863+34*(vn(x*.011,z*.011)-.5)+14*(vn(x*.04,z*.04)-.5);
const PEN=[[880,-1290],[1010,-1330],[1050,-1400],[1046,-1470],[1110,-1522],[1164,-1534]],seg=(P,x,z)=>{let m=1e9;for(let i=0;i<P.length-1;i++){const[a,b]=P[i],[c,d]=P[i+1],u=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);m=Math.min(m,Math.hypot(x-lerp(a,c,u),z-lerp(b,d,u)));}return m;};
export const gorge=(x,z)=>seg(GO,x,z);export const cape=(x,z)=>Math.min(seg(PEN,x,z),Math.hypot(x-FA.x,z-FA.z)-38,Math.hypot(x-1244,z+1572)-12);
export const south=(x,z)=>136+16*Math.sin(x*.013)+30*sst(200,700,x)+60*sst(-180,-420,x)-z;
export const land=(x,z)=>{const n=nw(x,z),s=Math.min(south(x,z),1190+40*Math.sin(z*.012)-x);let h=4.5+4*sst(60,420,s)+2*Math.sin(x*.011)*Math.cos(z*.013)*sst(60,200,s);
 const r=rg(x*.0052,z*.0052),m=sst(-6,120,n)*sst(470,250,n-60*(r-.5));let v=Math.min(Math.hypot((x-235)/210,(z+745)/95),1);v=sst(.45,1,v);h+=m*v*(34+150*r*r*sst(-420,420,x+.2*z+120))*sst(1250,880,x);
 h+=16*Math.exp(-(((x+50)**2+(z+520)**2)/150**2));
 h=lerp(43,h,sst(50,88,Math.hypot(x-VA.x-2,(z-VA.z+4)*1.15)));h=lerp(12.2,h,sst(1,1.55,Math.hypot((x-236)/128,(z+704)/74)));
 h=lerp(h,1.2+0*r,sst(36,13,gorge(x,z))*sst(20,70,z+1360));
 h+=40*Math.exp(-((((x-BV.x)**2+((z-BV.z)*1.25)**2))/190**2));{const e=Math.hypot((x-CV.x)/CV.a,(z-CV.z)/CV.b);h=lerp(h,2.2,sst(1.25,1.0,e));h+=30*sst(1.75,1.14,e)*sst(1.05,1.15,e)*(.7+.5*r);h=lerp(h,-1.2,sst(.64,.54,Math.hypot((x-CV.x+8)/CV.a,(z-CV.z+4)/CV.b)));}
 h=lerp(-9,h,sst(-16,8,Math.min(n,s)));const c=cape(x,z);h=Math.max(h,lerp(-9,38+16*r,sst(44,15,c+16*(r-.5))));
 return h;};
export const capeH=(x,z)=>{const c=cape(x,z);if(c>60)return-9;const r=rg(x*.0052,z*.0052);return lerp(-9,38+16*r,sst(44,15,c+16*(r-.5)));};
