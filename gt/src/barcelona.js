// バルセロナ: the map is turned so that the streets of the Eixample run along x and z: x = along the shore to the north-east, z = down to the sea
// (relative places after OpenStreetMap, drawn together to about a third). Park Güell -> the hall of columns -> down the hill -> Sagrada Família, in by the door of the
// Nativity, out by that of the Passion -> over the roof of La Pedrera and off it -> Passeig de Gràcia -> La Rambla -> the harbour -> Montjuïc -> down the cascade -> Plaça d'Espanya
import {clamp,lerp,sst} from './core.js';import {RD,setRoad} from './road.js';import {curve,Fly} from './world.js';
export {build,SKYO,light,EV,leaf} from './barcelona_view.js';
// places: [x,z]; PG = the great terrace of the park, MO = the hill by the sea
export const PG={x0:-214,x1:-96,z0:-676,z1:-606,y:66},SF={x:0,z:0},PE={x:-356,z:0,w:112,d:110,h:32},BA={x:-446,z:232},CT0={x:-470,z:400},CO={x:-606,z:806},CA={x:-1085,z:812,y:70},PN={x:-1150,z:470,y:58},ES={x:-1150,z:20},EST={x:-1290,z:640,y:57},B=118,SEA=832;
const CT=()=>[[-470,-700,74],[-400,-700,73],[-330,-688,71],[-266,-664,68],[-206,-644,66],[-150,-641,66],[-94,-644,65.5],[-38,-656,64.5],[14,-688,62.5],[30,-744,60],[-6,-792,57.5],[-66,-806,55.5],[-124,-782,53.5],[-152,-730,52],[-156,-676,51.5],[-156,-636,51.5],[-156,-598,51.5],[-154,-556,49],[-150,-512,42],[-138,-462,36],
 // down the hill in bends
 [-98,-424,32],[-42,-418,28.5],[12,-398,24.5],[22,-346,20.5],[-22,-312,17],[-66,-282,13.5],[-64,-228,9.5],[-14,-194,6],[52,-178,3.5],[120,-172,2.5],[172,-140,2],[190,-84,2],[184,-28,2],[150,10,2],[104,14,2],[62,3,2.6],[20,0,3],[-20,0,3],[-62,0,3],[-110,-2,4],[-160,-12,9.5],[-212,-26,17.5],[-262,-34,26],[-308,-32,32],[-350,-16,33],[-384,14,33.5],[-402,52,35],[-409,100,24],[-413,160,8],[-413,214,2.4],[-413,262,2],[-412,306,2],
 // round Plaça de Catalunya, down the Rambla
 [-396,352,2],[-390,404,2],[-406,454,2],[-446,488,2],[-484,526,2],[-508,580,2],[-528,636,2],[-546,692,2],[-554,748,2],[-556,806,2.4],[-566,864,4],[-596,914,6],[-604,966,6],[-578,1018,6],[-586,1074,5],[-636,1104,3.6],[-700,1094,3],[-744,1050,3],[-766,992,4],[-800,938,7.5],[-858,906,13.5],
 // the cliff road
 [-926,906,22],[-992,926,31],[-1060,938,40],[-1130,926,49],[-1186,884,56.5],[-1204,822,62.5],[-1182,762,67],[-1128,732,69.5],[-1066,724,70],[-1008,706,68.5],[-972,660,65.5],[-986,606,61.5],[-1040,580,59],[-1098,572,58],[-1142,540,58],[-1150,492,58],[-1150,440,58.5],[-1150,404,60],[-1150,340,44],[-1150,290,30],[-1150,240,17],[-1150,190,7.5],[-1150,140,3],[-1150,90,2],[-1150,40,2],[-1150,-10,2],[-1150,-60,2],[-1150,-110,2],
 [-1150,-170,-10],[-1130,-300,-60],[-1040,-460,-60],[-900,-600,-20],[-780,-680,40],[-700,-702,70],[-620,-702,74],[-545,-700,74]];
export const I={};
export function setup(){setRoad(curve(CT()),{latA:12.5,Fly});const M=RD.M,near=(x,z,a=0,b=M)=>{let k=a,m=1e9;for(let i=Math.round(a);i<b;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<m){m=e;k=i;}}return k;};
 const s0=M-60,pa=near(-206,-644,0,300),pb=near(-94,-644,pa,pa+200),v1=near(-152,-730,pb,pb+400),hp=near(-156,-676,v1,v1+80),hq=near(-156,-598,hp,hp+80),dn=near(-138,-462,hq,hq+200),bt=near(120,-172,dn,dn+500),na=near(50,2,bt,bt+300),nb=near(-50,0,na,na+100),ra=near(-120,-4,nb,nb+120),pe=near(-302,-33,ra,ra+200),
  g1=near(-402,52,pe,pe+150),l1=near(-409,100,g1,g1+80)-6,pg=near(-413,214,l1,l1+140),ca=near(-400,345,pg,pg+120),rb=near(-462,500,ca,ca+200),co=near(-555,770,rb,rb+300),mr=near(-566,864,co,co+120),mq=near(-744,1050,mr,mr+300),mj=near(-858,906,mq,mq+200),cs=near(-1186,884,mj,mj+300),ol=near(-972,660,cs,cs+300),pn=near(-1150,500,ol,ol+300),
  g2=near(-1150,404,pn,pn+120),l2=g2+16,ft=near(-1150,190,l2,l2+160),fin=near(-1150,20,ft,ft+200),end=near(-1150,-80,fin,fin+110);
 Object.assign(I,{s0,pa,pb,v1,hp,hq,dn,bt,na,nb,ra,pe,g1,l1,pg,ca,rb,co,mr,mq,mj,cs,ol,pn,g2,l2,ft,fin,end});
 I.parts=[['park',0,dn],['bends',dn,bt],['sagrada',bt,ra],['roof',ra,g1],['gracia',l1,ca],['rambla',ca,co],['port',co,mj],['cliff',mj,cs],['montjuic',cs,g2],['cascade',l2,end]];
 for(const[g,u]of[[g1,1.1],[g2,1.5]])for(let i=g-9;i<=g;i++)RD.y[i]+=u*((i-g+9)/9)**1.5;for(const g of[g1,g2])for(let i=g-9;i<=g;i++)RD.gr[i]=(RD.y[i]-RD.y[i-1])/RD.ds;
 RD.gaps=[{a:g1,b:l1,m:11,vmin:24},{a:g2,b:l2,m:12,vmin:25}];
 RD.isPipe=()=>false;RD.isFlat=()=>true;RD.isBoat=()=>false;RD.slope=()=>0;RD.gnd=(x,z,q)=>q.yc-clamp(q.lat,-9,9)*q.bk;
 for(let i=na-16;i<=nb+16;i++)RD.bk[i]=0;for(let i=hp-10;i<hq+10;i++)RD.bk[i]=0;
 for(const[a,n,f]of[[l1,70,.9],[l2,60,.95]])for(let i=a-4;i<a+n;i++)RD.vmaxB[i]*=f;
 I.wid=i=>{i=RD.w(i);if(i>=na-14&&i<=nb+14)return 7;if(i>hp-8&&i<hq+8)return 7;if(i>g1-20&&i<l1+30||i>g2-20&&i<end+20)return 8.6;if(i>=pg&&i<co)return 8.4;if(i>=mr&&i<mq)return 7.2;return 7.6;};RD.limF=I.wid;
 RD.fin=fin*RD.ds;RD.boxRows=[60,pb+40,hq+40,dn+70,bt-60,bt+70,nb+40,pe-20,pg+20,ca+60,rb+60,co-30,mr+60,mq+20,mj+80,cs+60,ol-20,pn-50,l2+70].map(Math.round);RD.world='barcelona';RD.runoff=end;RD.side=[];RD.lamps={value:[]};
 return I;}
// ---- the lie of the land, before the road is cut into it
export const land=(x,z)=>{let h=1.6;h+=66*sst(-300,-700,z+.16*Math.abs(x+120))*(1-.25*sst(200,700,x))+(140+34*Math.sin(x*.0062+1)*Math.cos(z*.007)+16*Math.sin(x*.019+z*.011))*sst(-760,-1500,z);
 const d=Math.hypot((x+1120)/1.10,(z-700)*(z>700?1.0:1.02));h+=(62+6*Math.sin(x*.013)*Math.cos(z*.011))*sst(330,120,d);if(z>SEA-8)h=lerp(h,Math.max(-9,h-60),(x<-800&&z<980?sst(SEA-8,SEA+60,z)*sst(905,975,z):sst(SEA-3,SEA+14,z)));return h;};
