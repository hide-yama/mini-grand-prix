// 万里の長城: the ground. The wall keeps to the ridges: the land falls away on both sides of it. Sea in the east, wooded hills, white crags, and a stony desert in the west
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {RD} from './road.js';import {PF} from './world.js';import {part} from './items.js';
import {I} from './wall.js';import {OBJ} from './italy_kit.js';import {wOBJ} from './wall_kit.js';
const fl=Math.floor,h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-fl(s);};
export const vn=(x,y)=>{const a=fl(x),b=fl(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return lerp(lerp(h2(a,b),h2(a+1,b),p),lerp(h2(a,b+1),h2(a+1,b+1),p),q);};
const rg=(x,y)=>1-Math.abs(2*vn(x,y)-1),bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
// ---- the river under the nine gates: [x, z, height of the water], half width
const RIV=[{p:[[1190,-1080,46,16],[1156,-880,41,17],[1126,-700,37,20],[1110,-560,33.5,26],[1104,-376,31.5,36],[1112,-220,30.5,30],[1140,-60,28,22],[1176,120,23,20],[1250,300,16,20],[1300,520,9,22],[1340,760,4,26],[1360,960,.8,30],[1372,1180,-.6,40]]}];
export const RW=RIV.map(r=>{const o=[],c=new THREE.CatmullRomCurve3(r.p.map(p=>new THREE.Vector3(p[0],p[2],p[1])),false,'centripetal'),n=Math.round(c.getLength()/6);for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);let w=r.p[0][3];for(let k=0;k<r.p.length-1;k++)if(p.z>=r.p[k][1]&&p.z<=r.p[k+1][1])w=lerp(r.p[k][3],r.p[k+1][3],(p.z-r.p[k][1])/(r.p[k+1][1]-r.p[k][1]));o.push([p.x,p.z,p.y,w]);}return o;});
export const rivAt=(x,z)=>{if(x<1000||x>1480)return[1e3,0,20];let m=1e9,w=null;for(const p of RW[0]){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m){m=d;w=p;}}return[Math.sqrt(m),w[2],w[3]];};
// out at sea: metres from the shore
export const shore=(x,z)=>(z-912)*.90+(x-1800)*.30+14*Math.sin(x*.016)+7*Math.sin(x*.041+1);
// what the country is like: dry, autumn leaves, white rock
export const zone=(x,z)=>[sst(-1420,-1640,x),sst(-40,140,x)*sst(1010,880,x),sst(-470,-640,x)*sst(-1420,-1100,x)];
const C=24;let N=null;const HB={x0:-3040,z0:-1260,s:32,nx:170,nz:86};let GB,GD;export const pads=[];
export const side=(x,z,i)=>-(x-RD.x[i])*RD.tz[i]+(z-RD.z[i])*RD.tx[i];
export const air=i=>i>I.g1&&i<I.l1||i>I.g2&&i<I.l3,span=i=>i>I.br&&i<I.b2;
// how far the top of the wall is above the ground
export const drop=i=>{i=RD.w(i);if(i>=I.s0)return 12;const s=(a,b)=>sst(a,b,i);if(i<I.br+40)return lerp(12,6.8,s(I.sg+30,I.sg+150));if(i<I.un+200)return lerp(6.8,.5,s(I.b2+4,I.b2+44))+6.3*s(I.bd-50,I.bd+10);if(i<I.w1)return 6.8;if(i<I.g2+20)return lerp(.5,6.8,s(I.jk+6,I.jk+46));if(i<I.f0+30)return lerp(6.8,.5,s(I.f0-66,I.f0-20));return .5;};
const ridge=i=>i>I.sg+60&&i<=I.br||i>I.bd-40&&i<=I.g1||i>I.jk&&i<=I.g2||i>=I.l3&&i<I.bn;
const ANC=[[1900,420,9],[1980,700,6],[1620,720,7],[1500,880,5],[1620,480,11],[2150,300,24],[1420,620,11],[1900,40,48],[2060,-300,80],[1720,-300,74],[1480,-360,64],[1330,180,36],[1180,60,30],[1260,-560,62],[1100,-700,46],[980,-900,64],[940,20,42],[960,320,40],[900,620,46],[620,-60,56],[560,-360,76],[900,-420,54],[920,-700,70],[700,-780,86],[400,-470,76],[470,120,58],[380,480,66],[20,200,76],[20,-160,66],[-220,260,84],[120,760,112],[-180,860,150],[-100,430,112],[-300,420,92],[-470,560,72],[-560,820,92],[-560,240,74],[-900,440,72],[-900,230,84],[-540,-60,84],[-480,-320,96],[-940,-230,100],[-1150,0,86],[-1200,-450,98],[-900,-620,118],[-1350,0,86],[-1350,-470,104],[-1680,-160,84],[-1740,60,78],[-1540,320,64],[-1920,250,56],[-1600,640,60],[-1960,680,54],[-2110,340,54],[-2300,720,53.5],[-2300,380,53.5],[-2600,720,53.5],[-2600,380,53.5],[-2840,540,53],[-2140,940,56],[-1300,640,66],[-800,900,92],[-300,1180,120],[500,1180,80],[1000,1160,20],[0,-1160,130],[900,-1180,110],[-1000,-1160,130],[-2000,-1000,84],[-2800,-900,66],[-2800,1200,58],[2100,-1100,130],[-2100,-400,70]];
export function init(){if(N)return;const M=RD.M,L=[];for(let i=I.s0-M;i<I.end+14;i++)L.push(RD.w(i));
 N=new Map;for(const j of L){if(air(j)||span(j))continue;const k=fl(RD.x[j]/C)*4099+fl(RD.z[j]/C);if(!N.has(k))N.set(k,[]);N.get(k).push(j);}
 const all=[],A=[];for(const i of L){if(i%6)continue;const k=air(i)&&!(i<I.l1+2)?2:span(i)?3:ridge(i)?1:0;all.push([RD.x[i],RD.z[i],RD.y[i]-(k===1?drop(i)+1.5:k===0?drop(i):0),k]);}for(const a of ANC)for(let k=0;k<2;k++)A.push(a);for(const r of RW)for(let q=0;q<r.length;q+=7)A.push([r[q][0],r[q][1],r[q][2]+4]);
 for(const a of all)if(a[3]===0)A.push(a);
 GB=new Float32Array(HB.nx*HB.nz);GD=new Float32Array(HB.nx*HB.nz);
 for(let j=0;j<HB.nz;j++)for(let i=0;i<HB.nx;i++){const x=HB.x0+i*HB.s,z=HB.z0+j*HB.s;let s=0,w=0,d=1e9;for(const p of A){const e=(p[0]-x)**2+(p[1]-z)**2,q=1/(e+500)**1.7;s+=q*p[2];w+=q;}let h=s/w,up=-1e9,lo=1e9;
  const dz=zone(x,z),k1=lerp(.60,.95,dz[2])*lerp(1,.75,dz[0]);for(const p of all){const e=Math.sqrt((p[0]-x)**2+(p[1]-z)**2);if(p[3]!==2)d=Math.min(d,e);if(p[3]===1)up=Math.max(up,p[2]-k1*Math.max(0,e-9));else if(p[3]===0)lo=Math.min(lo,p[2]+.5*Math.max(0,e-16));else if(p[3]===2)lo=Math.min(lo,p[2]-30+.75*e);}
  h=Math.min(Math.max(h,up),lo);GB[j*HB.nx+i]=h;GD[j*HB.nx+i]=d;}}
const grid=(G,x,z)=>{const a=clamp((x-HB.x0)/HB.s,1,HB.nx-2.01),b=clamp((z-HB.z0)/HB.s,1,HB.nz-2.01),i=fl(a),j=fl(b),A=bs(a-i),B=bs(b-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=G[(j+q-1)*HB.nx+i+p-1]*A[p]*B[q];return h;};
export const far=(x,z)=>grid(GD,x,z);
export const passes=(x,z,n=2)=>{const a=fl(x/C),b=fl(z/C),o=[];for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++){const l=N.get(i*4099+k);if(l)for(const j of l){const d=(RD.x[j]-x)**2+(RD.z[j]-z)**2;let f=null;for(const p of o)if(Math.abs(p[1]-j)<24){f=p;break;}if(f){if(d<f[0]){f[0]=d;f[1]=j;}}else o.push([d,j]);}}for(const p of o)p[0]=Math.sqrt(p[0]);return o.sort((p,q)=>p[0]-q[0]);};
export const near2=(x,z,r)=>passes(x,z).some(([m,j])=>m<I.wid(j)+r);
const pipeAt=i=>I.W[i]>.5;
const plain=(x,z)=>Math.max(sst(1300,1460,x)*sst(260,420,z),sst(-1800,-1980,x)*.9);
export const H=(x,z)=>{const F=far(x,z),ps=passes(x,z),Z=zone(x,z),pl=plain(x,z);let dm=1e3,S=0,W=0,j0=-1;
 for(const[m,j]of ps){const b=pipeAt(j),d=Math.max(0,m-I.wid(j)-(b?1.4:1.1));if(d<dm){dm=d;j0=j;}const q=1/(d+.6)**2;W+=q;S+=q*(b?RD.y[j]-1.9+3.6*sst(PF.rim-.9,PF.rim+1.2,m):RD.y[j]-drop(j));}
 const D=lerp(dm,Math.max(F-8,0),sst(24,46,Math.min(dm,90))),wx=x+12*vn(x*.03,z*.03+5),wz=z+12*vn(x*.03+9,z*.03);
 let h=grid(GB,x,z);
 // gullies between the spurs, hills beyond, crags of white rock by the stairs
 h+=(1-pl)*sst(12,80,D)*(lerp(30,16,Z[0])*(rg(wx*.0125,wz*.0125)-.66)+13*(rg(wx*.034,wz*.034)-.55));
 h+=(1-pl)*lerp(1,.45,Z[0])*sst(110,460,F)*(105*rg(x*.0026+4,z*.0026)*vn(x*.0017,z*.0017+2)+26*rg(wx*.008,wz*.008));
 h+=Z[2]*sst(8,22,D)*sst(420,160,F)*(29*Math.pow(rg(wx*.030+3,wz*.030),2.8)+10*Math.pow(rg(wx*.075,wz*.075),2));
 h+=pl*(x<0?sst(26,120,F)*(5*rg(x*.011+.3*Math.sin(z*.02),z*.006)+2.4*rg(x*.03,z*.018)):1.5*vn(x*.02,z*.02))+sst(4,16,D)*(.9*(vn(x*.11,z*.11)-.5)+.5*(vn(x*.31,z*.31)-.5))*(1-.6*pl);
 const[rd,wy,rw]=rivAt(x,z);if(rd<rw+36)h=lerp(Math.min(h,wy+1.5),h,sst(rw+2,rw+36,rd));
 const bl=j0<0?1:pipeAt(j0)?26:j0<I.sg+60||j0>=I.s0?10:17,tt=clamp(dm/bl,0,1);if(dm<bl)h=lerp(S/W,h,tt*tt*(3-2*tt));
 for(const p of pads){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+10)h=lerp(h,p[3],sst(p[2]+10,p[2],d)*sst(.2,2.5,dm));}
 if(rd<rw+8)h=lerp(h,lerp(Math.min(h,wy-1.4),h,sst(rw-2,rw+3,rd)),sst(.5,4,dm));
 const sd=shore(x,z);if(x>700&&sd>-60)h=lerp(h,lerp(Math.min(h,3.2),-7,sst(-22,46,sd)),sst(-46,-12,sd));return h;};
export function land(K,mat){const S=140,mob=Q.mobile;for(let X=-2940;X<2240;X+=S)for(let Z=-1120;Z<1260;Z+=S){const cx=X+S/2,cz=Z+S/2;if(shore(cx,cz)>210&&cx>600)continue;let cl=0;for(const a of[24,70,116])for(const b of[24,70,116])if(passes(X+a,Z+b).length)cl=1;const F=far(cx,cz),n=cl?(mob?28:46):F<200?(mob?18:30):F<420?(mob?9:15):mob?6:9,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj],a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?cl?6:20:0);P[k*3+2]=Z+(cj-1)*s;}
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.95,0,0]);
  {const p=g.attributes.position,c=g.attributes.col,t=g.attributes.mt;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=zone(x,z),r=rivAt(x,z),sd=x>700?shore(x,z):-1e3;c.setXYZ(i,...q);t.setXYZW(i,0,.95,Math.max(r[0]<r[2]+14?sst(r[2]+12,r[2]+2,r[0]):0,sst(-34,-16,sd)*2),plain(x,z));}}
  g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl?1:0,cube:cl});e.userData.far=mob?2300:4800;K.far.push(e);}}
// r: dry, g: autumn, b: white rock; third: gravel by the river (1), sand by the sea (2); fourth: flat country
export const landM=()=>wOBJ({fs:`vec2 p=vW.xz;float px=pxl(vW),d=distance(vW,uCam),ny=n.y,nr=exp(-d*.022),nm=exp(-d*.0045);vec2 q=wallq(vW,n);
 float a0=texture(uNoise,p*.0037).g,a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,a4=texture(uNoise,p*1.7).b;
 float rk=smoothstep(mix(.74,.88,max(vC.b,vC.r)),mix(.56,.70,max(vC.b,vC.r)),ny+.16*(a2-.5)+.08*(a3-.5));
 // leaves: green, and every red and gold of October round Badaling
 vec3 g1=mix(vec3(.060,.095,.022),vec3(.125,.150,.040),a2*.6+a3*.4);float b1=texture(uNoise,p*.117+.3).g,b2=texture(uNoise,p*.23).b;vec3 au=mix(mix(vec3(.36,.065,.022),vec3(.44,.15,.03),b2),mix(vec3(.44,.21,.035),vec3(.46,.31,.07),b2),smoothstep(.40,.60,b1*.6+a1*.25+a3*.15));float am=smoothstep(.34,.60,a1*.24+a0*.20+b1*.22+a2*.22+b2*.12);vec3 g=mix(g1,au*.66,vC.g*am*.80);
 g=mix(g,vec3(.20,.19,.075)*(.7+.6*a3),smoothstep(.54,.66,a2*.5+a3*.5)*.7);g*=mix(1.,.50+.55*a3+.55*a4,nr*.9+.1);g*=mix(1.,.62+.75*texture(uNoise,p*.16).r,nm);
 // fields and town earth in the flat east
 if(vM.w>.01&&vC.r<.5){vec3 f=flag(p*.014+.2*vec2(a1,a0));float t=h12(f.yz),an=6.28*h12(f.zy),ln=.5+.5*sin(dot(p,vec2(cos(an),sin(an)))*2.4);vec3 c=t<.34?vec3(.30,.30,.10):t<.6?vec3(.46,.37,.20):t<.8?vec3(.16,.21,.06):vec3(.36,.27,.17);g=mix(g,c*(.7+.3*a3+.25*a2)*mix(1.,.7+.45*ln,nm)*smoothstep(-.02,.05,f.x+.02),vM.w*.85);}
 // the Gobi: dark pebbles on pale sand, ripples on the dunes
 {float du=smoothstep(.30,.74,a0*.40+a1*.25+a2*.20+a3*.15);vec3 sa=mix(vec3(.56,.435,.27),vec3(.70,.57,.38),a1*.6+a3*.4),go=mix(vec3(.30,.245,.18),vec3(.44,.365,.265),a2*.6+a3*.4);float rp=sin(p.x*2.3+p.y*.9+5.*a2+3.*a1);vec3 c=mix(go*(.76+.3*a4+.15*a3),sa*(.92+.06*rp*nr),du);c=mix(c,vec3(.33,.31,.13)*(.6+.8*a4),smoothstep(.60,.70,texture(uNoise,p*.19+.3).g*.6+a3*.4)*.45*nm);vec3 f=flag(p*1.5);c=mix(c,vec3(.20,.17,.14)*(.6+.8*h12(f.zy)),step(.80,h12(f.yz))*smoothstep(.10,.24,f.x)*nr*(1.-du));g=mix(g,c,vC.r);}
 vec3 ro=vec3(0.);if(rk>.004){float c=texture(uNoise,q*vec2(.11,.035)).b,e=texture(uNoise,q*vec2(.5,.16)).r,f=texture(uNoise,q*1.6).g,cr=texture(uNoise,q*vec2(.05,.14)+.2*c).g;vec3 gy=mix(vec3(.27,.245,.20),vec3(.46,.42,.345),c*.6+e*.4),wh=mix(vec3(.44,.42,.38),vec3(.76,.735,.68),c*.55+e*.45),ds=mix(vec3(.30,.215,.145),vec3(.52,.385,.26),c*.5+e*.5);ro=mix(mix(gy,wh,vC.b),ds,vC.r)*(.66+.28*e+.22*f);ro*=mix(1.,.55,smoothstep(.57,.70,cr));ro=mix(ro,g,smoothstep(.56,.68,texture(uNoise,q*.06).r)*.55*(1.-vC.r));}
 al=mix(g,ro,rk);
 if(vM.z>.004){float sa=clamp(vM.z-1.,0.,1.),ge=clamp(vM.z,0.,1.);vec3 f=flag(p*.9);al=mix(al,mix(mix(vec3(.24,.23,.21),vec3(.58,.56,.52),h12(f.yz))*mix(1.,.45+.6*smoothstep(0.,.14,f.x),nr),mix(vec3(.58,.47,.31),vec3(.72,.61,.43),a2)*(.84+.2*a4),sa),ge);if(vW.y<1.1)al*=mix(.55,1.,smoothstep(.1,1.1,vW.y));}
 float h=(.40*texture(uNoise,q*vec2(.15,.05)).g+.09*texture(uNoise,q*.5).b+.015*texture(uNoise,q*2.1).r)*rk*mix(.5,1.,nr)+(.05*a4+.06*a3)*nr*(1.-rk)+.9*a3*(1.-vC.r)*(1.-vM.w)*(1.-rk)*nm*.35;n=bmp(n,vW,h);r=.96;`});
export function water(K){const mt=OBJ({fs:`vec2 f=normalize(vC.xy*2.-1.),p=vW.xz;vec2 q=vec2(dot(p,f),dot(p,vec2(-f.y,f.x)));float T=uTime,d=distance(vW,uCam),k=exp(-d*.02),a=texture(uNoise,q*vec2(.03,.09)-vec2(T*.05,0.)).g,b=texture(uNoise,q*vec2(.09,.25)-vec2(T*.10,.3)).b,c=texture(uNoise,q*vec2(.3,.7)-vec2(T*.28,.1)).r;float fo=smoothstep(.66,.84,a*.4+b*.4+c*.2+.06*vC.z*vC.z);al=mix(mix(vec3(.030,.085,.070),vec3(.07,.15,.115),a),vec3(.78,.82,.78),fo*.7);r=mix(.06,.7,fo);n=bmp(normalize(vec3(0.,1.,0.)),vW,(.10*a+.10*b+.05*c)*mix(.35,1.,k));`}),n=7;
 for(const R of RW){const P=[],F=[],ix=[];R.forEach((p,i)=>{const a=R[Math.max(0,i-2)],b=R[Math.min(R.length-1,i+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let k=0;k<n;k++){const u=k/(n-1)*2-1;P.push(p[0]-tz*u*(p[3]+2.5),p[2],p[1]+tx*u*(p[3]+2.5));F.push([tx*.5+.5,tz*.5+.5,Math.abs(u)]);}if(i)for(let k=1;k<n;k++){const q=i*n+k;ix.push(q-n-1,q-1,q-n,q-n,q-1,q);}});
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(ix);g.computeVertexNormals();const f=ix.map(i=>F[i]);g=part(g,[0,0,0],[0,.2,0,0]);const c=g.attributes.col;f.forEach((v,i)=>c.setXYZ(i,...v));g.computeBoundingSphere();const o=K.add(g,mt,{cast:0,cube:0,ro:9});o.userData.far=2600;K.far.push(o);}
 // the gulf of Bohai: swell, and foam along the beach and the stones of the dragon's head
 const sea=OBJ({fs:`vec2 p=vW.xz;float T=uTime,d=distance(vW,uCam),k=exp(-d*.010),k2=exp(-d*.0016),a=texture(uNoise,p*.011+T*.006).g,b=texture(uNoise,p*.043-vec2(T*.017,T*.011)).b,c=texture(uNoise,p*.19+vec2(T*.05,-T*.03)).r,e=texture(uNoise,p*.71-vec2(T*.09,0.)).g;float sd=(p.y-912.)*.90+(p.x-1800.)*.30+14.*sin(p.x*.016)+7.*sin(p.x*.041+1.);float sh=smoothstep(70.,0.,sd),wv=sin(sd*.19+T*.9+2.5*b),fo=smoothstep(.55,.95,wv)*sh*smoothstep(.35,.6,c*.6+e*.4)+smoothstep(.72,.82,b*.5+c*.5)*.35*k2;{float hx=abs(p.x-1811.)-9.5,hz=p.y-1046.;float hd=length(max(vec2(hx,hz),0.));if(p.y>905.)fo+=smoothstep(7.,0.,hd+3.*(c-.5)+1.5*sin(T*1.3+p.y*.3))*smoothstep(.3,.6,e);}
  al=mix(mix(vec3(.012,.060,.085),vec3(.030,.105,.120),a),vec3(.10,.24,.21),sh*.8);al=mix(al,vec3(.82,.86,.85),clamp(fo,0.,1.)*.85);r=mix(.08,.75,clamp(fo,0.,1.));n=bmp(normalize(vec3(0.,1.,0.)),vW,(.55*b*k2+.20*c*k+.06*e*k));`});
 const s=part(new THREE.PlaneGeometry(26000,26000,1,1).rotateX(-Math.PI/2),[0,0,0],[0,.1,0,0],[0,0,0]);K.add(s,sea,{cast:0,cube:0,ro:9,cull:0});}
