// マチュピチュ: the mountains, the river and the terraces. Heights from SRTM, drawn in like the plan and half as high; the three famous peaks are put back to their full steepness
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {RD} from './road.js';import {part} from './items.js';
import {I,HY,unwarp,warp} from './machu.js';import {HG,RIV,TER} from './machu_map.js';
import {OBJ,PI} from './italy_kit.js';import {underRoads} from './city.js';
const fl=Math.floor,h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-fl(s);};
const vn=(x,y)=>{const a=fl(x),b=fl(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return lerp(lerp(h2(a,b),h2(a+1,b),p),lerp(h2(a,b+1),h2(a+1,b+1),p),q);};
const rg=(x,y)=>1-Math.abs(2*vn(x,y)-1);
// cubic spline through the height grid
const bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
const hg=(x,z)=>{const a=clamp((x-HG.x0)/HG.s,1,HG.nx-2.01),b=clamp((z-HG.z0)/HG.s,1,HG.nz-2.01),i=fl(a),j=fl(b),A=bs(a-i),B=bs(b-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=HG.h[(j+q-1)*HG.nx+Math.min(HG.nx-1,i+p-1)]*A[p]*B[q];return h+1800;};
const peak=(x,z,a,b,top,foot,r0,pw=1)=>{const dx=x-a,dz=z-b,t=Math.atan2(dz,dx),r=Math.hypot(dx,dz)*(1+.10*Math.sin(t*3+a)+.06*Math.sin(t*7+b));return r>r0?-1e3:lerp(top,foot,Math.pow(r/r0,pw));};
let PU,MM;
// Huayna Picchu: the road winds up between r=138 and r=44
export const cone=r=>r<15?lerp(405,397,r/15):r<30?lerp(397,372,(r-15)/15):r<138?lerp(372,262,(r-30)/108):262-(r-138)*1.5;
export const raw=(x,z)=>{PU??=warp(1165,-689);MM??=warp(393,1242);const[u,v]=unwarp(x,z),r=Math.hypot(x,z);let h=(hg(u,v)-2430)*.5+243;
 h=Math.max(h,peak(x,z,PU[0],PU[1],342,60,150,1.5),peak(x,z,MM[0],MM[1],566,300,300,.9),peak(x,z,-196,-420,276,200,62,1.2));
 const q=Math.hypot(x-HY[0],z-HY[1]);if(q<300)h=Math.max(h,cone(q));
 const a=sst(330,560,r)*sst(20,90,h+20)*(1-.8*sst(170,120,q));if(a>0)h+=a*(26*(rg(x*.011+3,z*.011)-.55)+12*(rg(x*.029,z*.029+5)-.5)+4*(vn(x*.09,z*.09)-.5));
 return h+sst(1350,2100,r)*(120+220*rg(x*.0021,z*.0021+9));};
// ---- the river: samples with the height of the water, always falling
export const RW=[];const RC=new Map;const rk=(x,z)=>fl(x/32)*4099+fl(z/32);
const river=()=>{const P=[];for(let k=0;k<RIV.length;k+=2)P.push([RIV[k],RIV[k+1]]);let a=P.slice();for(let q=0;q<2;q++)a=a.map((p,i)=>i&&i<a.length-1?[(a[i-1][0]+2*p[0]+a[i+1][0])/4,(a[i-1][1]+2*p[1]+a[i+1][1])/4]:p);
 let c=0;for(let i=1;i<a.length;i++){const l=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);while(c<l){const t=c/l;RW.push([lerp(a[i-1][0],a[i][0],t),lerp(a[i-1][1],a[i][1],t),0]);c+=5;}c-=l;}
 for(const p of RW){const[u,v]=unwarp(p[0],p[1]);p[2]=(hg(u,v)-2430)*.5+238;}
 for(let i=0;i<RD.M;i+=3){if(i>I.zz+10&&i<I.s0)continue;for(const p of RW)if(Math.hypot(p[0]-RD.x[i],p[1]-RD.z[i])<110)p[2]=Math.min(p[2],RD.y[i]-7);}
 let m=1e9;for(const p of RW){m=Math.min(m,p[2]);p[2]=m;}const y=RW.map(p=>p[2]);for(let i=0;i<y.length;i++){let s=0,n=0;for(let k=-14;k<=14;k++){const v=y[clamp(i+k,0,y.length-1)];s+=v;n++;}RW[i][2]=s/n;}
 RW.forEach((p,i)=>{const k=rk(p[0],p[1]);if(!RC.has(k))RC.set(k,[]);RC.get(k).push(i);});};
export const RHW=12;
export const rivAt=(x,z)=>{const a=fl(x/32),b=fl(z/32);let m=1e9,w=-1;for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++)for(const k of RC.get(i*4099+j)||[]){const d=(RW[k][0]-x)**2+(RW[k][1]-z)**2;if(d<m){m=d;w=k;}}return w<0?[1e3,0]:[Math.sqrt(m),RW[w][2]];};
// ---- the road in the ground
const C=24;let N=null;
export const onAir=i=>i>I.g1&&i<I.l1||i>I.wo+2&&i<I.wa-1;export const SPAN=[1e9,-1];
export function init(){if(N)return;river();N=new Map;for(let i=I.s0-40;i<RD.M+I.end+12;i++){const j=RD.w(i);if(onAir(j))continue;if(j<I.zz+40&&rivAt(RD.x[j],RD.z[j])[0]<RHW+5){SPAN[0]=Math.min(SPAN[0],j);SPAN[1]=Math.max(SPAN[1],j);continue;}const k=fl(RD.x[j]/C)*4099+fl(RD.z[j]/C);if(!N.has(k))N.set(k,[]);N.get(k).push(j);}}
// stretches of road round a place, each with its nearest sample: [[distance, index], ...] nearest first
export const passes=(x,z,n=2)=>{const a=fl(x/C),b=fl(z/C),o=[];for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++){const l=N.get(i*4099+k);if(l)for(const j of l){const d=(RD.x[j]-x)**2+(RD.z[j]-z)**2;let f=null;for(const p of o)if(Math.abs(p[1]-j)<24){f=p;break;}if(f){if(d<f[0]){f[0]=d;f[1]=j;}}else o.push([d,j]);}}for(const p of o)p[0]=Math.sqrt(p[0]);return o.sort((p,q)=>p[0]-q[0]);};
export const nearR=(x,z)=>{const p=passes(x,z)[0];return p||[1e3,0];};
export const side=(x,z,i)=>-(x-RD.x[i])*RD.tz[i]+(z-RD.z[i])*RD.tx[i];
const inCity=i=>i>=I.en-20&&i<I.hu-30||i>I.gh-20&&i<=I.end+12;
export const pads=[];
let CL=null;const gulf=(x,z,h)=>{if(x<-330||x>190||z<280||z>860)return h;if(!CL){CL=[];for(let i=I.wa-30;i<I.gh-10;i+=4)CL.push(i);}let m=1e9,j=0;for(const i of CL){const k=Math.max(i,I.wa),d=(RD.x[k]-x)**2+(RD.z[k]-z)**2;if(d<m){m=d;j=k;}}const s=side(x,z,j);if(s>0)return h;const d=Math.sqrt(m),y=RD.y[j]-1-1.5*Math.max(0,d-9);return lerp(h,Math.min(h,lerp(y,h,sst(70,190,d))),sst(I.gh-10,I.gh-60,j));};
const crag=(x,z)=>{const c=1-cityAt(x,z);return c<=0?0:c*(9*(rg(x*.031+1,z*.031)-.55)+5*(rg(x*.083,z*.083+4)-.5)+2.2*(vn(x*.21,z*.21)-.5));};
let UR=null;export const H=(x,z)=>{let h=gulf(x,z,raw(x,z)+crag(x,z));const[rd,wy]=rivAt(x,z);if(rd<70){const t=sst(RHW+1,64,rd);h=lerp(wy+1.6,Math.max(h,wy+1.6),t);}
 const ps=passes(x,z);let dR=1e3;if(ps.length){let s=0,w=0,dm=1e9,j0=ps[0][1];for(const[m,j]of ps){const d=Math.max(0,m-I.wid(j)-1.6);dm=Math.min(dm,d);const q=1/(d+.6)**2;w+=q;s+=q*RD.y[j];}
  const y=s/w-.5,ci=inCity(j0),cl=j0>=I.wa-4&&j0<=I.gh-10,sd=side(x,z,j0);const vil=j0<236||j0>=I.s0;let bl=ci?46:vil?(sd>0?74:16):j0>I.hu-30&&j0<=I.wo?22:30;
  if(cl){const d=dm;if(sd>0){const f=sst(0,30,j0-I.wa)*sst(-16,2,(x-RD.x[j0])*RD.tx[j0]+(z-RD.z[j0])*RD.tz[j0]);h=Math.max(h,lerp(h,RD.y[j0]-.5+(d<46?d*.85:39-(d-46)*.55),f));}else bl=17;}
  const t=clamp(dm/bl,0,1);h=lerp(y,h,t*t*(3-2*t));dR=dm;}
 for(const p of pads){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+14)h=lerp(h,p[3],sst(p[2]+14,p[2],d)*sst(.3,3.5,dR));}
 // the gap of the Inca bridge: a cleft in the cliff
 {const i=(I.g1+I.l1)>>1,dx=x-RD.x[i],dz=z-RD.z[i];if(dx*dx+dz*dz<9e4){const u=dx*RD.tx[i]+dz*RD.tz[i],v=side(x,z,i),hw=(I.l1-I.g1)*RD.ds/2;h-=60*sst(hw+1.2,hw-1.5,Math.abs(u+1.2*Math.sin(v*.3)))*sst(10.5,7.5,v)*sst(-170,-60,v);}}
 if(rd<22)h=lerp(Math.min(h,wy-2.2),h,sst(RHW-1,RHW+3.5,rd));// the sweeps of the zigzag lie close above each other: the higher one must not pull the ground up through the lower one
 for(const[m,j]of ps)if(j>I.hu-30&&j<=I.t0&&m<I.wid(j)+14)h=Math.min(h,RD.y[j]-.6+3*Math.max(0,m-I.wid(j)-5));
 UR??=underRoads({wid:I.wid,skip:onAir});return UR(x,z,h);};
export const gy=H;
export function land(K,mat){const S=120;for(let X=-1680;X<2160;X+=S)for(let Z=-1680;Z<1680;Z+=S){const[cx,cz]=[X+60,Z+60];let cl=0;for(const a of[20,60,100])for(const b of[20,60,100])if(passes(X+a,Z+b).length)cl=1;const rv=rivAt(cx,cz)[0]<110||rivAt(X+10,Z+10)[0]<40||rivAt(X+110,Z+110)[0]<40;
  const nb=cl&&Math.hypot(cx-RD.x[I.g1],cz-RD.z[I.g1])<110,mob=Q.mobile,n=nb?(mob?36:72):cl?(mob?24:42):rv?(mob?16:28):mob?9:15,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj];const a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?cl?5:16:0);P[k*3+2]=Z+(cj-1)*s;}
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.9,0,0]);
  {const p=g.attributes.position,c=g.attributes.col;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);c.setX(i,cityAt(x,z));const r=rivAt(x,z);c.setY(i,r[0]<60?sst(26,13,r[0])*sst(r[1]+7,r[1]+2,p.getY(i)):0);}}
  g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl||Math.hypot(cx-HY[0],cz-HY[1])<240?1:0,cube:cl});e.userData.far=Q.mobile?2600:5200;K.far.push(e);}}
// mown grass: inside the old walls, and a little way beside the path
export const cityAt=(x,z)=>{const[u,v]=unwarp(x,z);const d=Math.hypot((u-62)/135,(v+5)/262);const e=Math.hypot((u-165)/95,(v-130)/105);return Math.max(sst(1.06,.86,d+.12*(vn(x*.05,z*.05)-.5)),sst(1.1,.85,e));};
export const landM=()=>OBJ({fs:`vec2 p=vW.xz;float d=distance(vW,uCam),px=pxl(vW);vec3 an=abs(n);vec2 w=an.x>an.z?vW.zy:vW.xy;float ny=n.y;
 float a0=texture(uNoise,p*.0023).g,a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,a4=texture(uNoise,p*1.7).b,nr=exp(-d*.022),nm=exp(-d*.0045);
 // cloud forest: crowns of trees, dark between
 float cr=texture(uNoise,p*.045+.02*vW.y).g*.55+a2*.45,cc=smoothstep(.34,.64,cr);vec3 jg=mix(vec3(.010,.026,.007),mix(vec3(.040,.085,.018),vec3(.085,.125,.028),a1),cc);jg=mix(jg,vec3(.16,.17,.05),smoothstep(.62,.78,a1*.6+a3*.4)*.35);jg*=.72+.5*a3;
 // granite, streaked by water, with plants on every ledge
 float s0=texture(uNoise,vec2(w.x*.05,w.y*.008)).r,s1=texture(uNoise,w*.045).g,s2=texture(uNoise,w*vec2(.24,.13)).b,s3=texture(uNoise,w*1.1).r;vec3 gr=mix(vec3(.20,.195,.18),vec3(.42,.40,.365),s1*.6+s2*.4)*(.60+.35*s3+.25*s2);gr=mix(gr,vec3(.10,.10,.095),smoothstep(.50,.70,s0)*.65);gr=mix(gr,vec3(.36,.27,.15),smoothstep(.60,.78,s1)*.35);
 {vec3 f=flag(w*vec2(.10,.055)+.55*(vec2(s1,s2)-.5));gr*=mix(.62,1.,smoothstep(.0,.05,f.x))*(.80+.36*h12(f.yz));vec3 e=flag(w*vec2(.42,.26)+.5*(vec2(s2,s1)-.5));gr*=mix(1.,mix(.66,1.,smoothstep(.0,.06,e.x))*(.86+.26*h12(e.yz)),nm);}float rk=smoothstep(.60,.40,ny+.20*(s2-.5)+.10*(a1-.5));al=mix(jg,gr,rk);al=mix(al,jg*1.1,rk*smoothstep(.47,.58,s2*.5+s1*.5)*.88);
 float hi=smoothstep(330.,470.,vW.y+60.*(a1-.5));al=mix(al,mix(vec3(.17,.15,.06),vec3(.10,.115,.04),a2)*(.7+.5*a3),hi*(1.-rk)*.8);
 // the green of the old city, grazed short by llamas
 {vec3 g=mix(vec3(.075,.118,.026),vec3(.140,.172,.052),a1*.5+a2*.5);g=mix(g,vec3(.26,.22,.10),smoothstep(.60,.80,a2*.5+a0*.5)*.5);g*=mix(1.,.50+.62*a3+.42*a4,nr);float c=vC.x*smoothstep(.55,.72,ny);al=mix(al,g,c);cc*=1.-c;rk*=1.-c;}
 // gravel and sand by the water
 {vec2 u=p*.9;vec3 f=flag(u);float e=smoothstep(0.,.14,f.x);vec3 gv=mix(vec3(.17,.165,.15),vec3(.46,.44,.40),h12(f.yz))*mix(1.,.45+.6*e,nr);al=mix(al,gv*(.75+.4*a2),vC.y);cc*=1.-vC.y;}
 float h=(1.6*cc*(1.-rk))*nm*.8+(.55*s2+.16*s3)*rk*mix(.5,1.,nr)+(.05*a4+.04*a3)*nr;n=bmp(n,vW,h);r=.95;`});
// ---- water of the Urubamba: brown-green, white over the stones
export function water(K){const P=[],NN=[],F=[],n=7;RW.forEach((p,i)=>{const a=RW[Math.max(0,i-2)],b=RW[Math.min(RW.length-1,i+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let k=0;k<n;k++){const u=(k/(n-1)*2-1);P.push(p[0]-tz*u*(RHW+3.5),p[2],p[1]+tx*u*(RHW+3.5));NN.push(0,1,0);F.push(tx*.5+.5,tz*.5+.5,Math.abs(u));}});
 const mt=OBJ({fs:`vec2 f=normalize(vC.xy*2.-1.),p=vW.xz;vec2 q=vec2(dot(p,f),dot(p,vec2(-f.y,f.x)));float T=uTime;float d=distance(vW,uCam),k=exp(-d*.02);float a=texture(uNoise,q*vec2(.022,.07)-vec2(T*.085,0.)).g,b=texture(uNoise,q*vec2(.06,.19)-vec2(T*.19,.3)).b,c=texture(uNoise,q*vec2(.21,.55)-vec2(T*.50,.1)).r,st=texture(uNoise,p*.031).r;float fo=smoothstep(.50,.68,a*.40+b*.35+c*.16+.16*st+.10*vC.z*vC.z);al=mix(mix(vec3(.045,.060,.040),vec3(.10,.105,.062),a),vec3(.80,.83,.80)*(.72+.4*c),fo);r=mix(.10,.75,fo);n=bmp(normalize(vec3(0.,1.,0.)),vW,(.22*a+.20*b+.07*c)*mix(.35,1.,k));`});
 for(let s=0;s<RW.length-1;s+=60){const e=Math.min(RW.length-1,s+60),m=(e-s+1)*n,ix=[];for(let i=1;i<=e-s;i++)for(let k=1;k<n;k++){const q=i*n+k;ix.push(q-n-1,q-1,q-n,q-n,q-1,q);}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P.slice(s*n*3,s*n*3+m*3)),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(NN.slice(s*n*3,s*n*3+m*3)),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.2,0,0]);const c=g.attributes.col;for(let i=0;i<m;i++)c.setXYZ(i,F[(s*n+i)*3],F[(s*n+i)*3+1],F[(s*n+i)*3+2]);g.computeBoundingSphere();const o=K.add(g,mt,{cast:0,cube:0,ro:9});o.userData.far=Q.mobile?1500:3600;K.far.push(o);}}
// ---- quads with their own normals, gathered into one mesh
export class Quads{constructor(){this.p=[];this.n=[];}
 q(a,b,c,d){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;for(const q of[a,b,c,a,c,d]){this.p.push(q[0],q[1],q[2]);this.n.push(x,y,z);}}
 geo(c,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.p.length/3*2),2));return part(g,c,m);}}
// a dry stone wall that holds a shelf of grass behind it. L: points along the wall; up: which side is uphill (+1 left of travel), w: depth of the shelf
export function shelf(W,G,L,up,w,top=.9,dn=2.6,ok=()=>true){const B=[];for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l*up,nz=-(b[0]-a[0])/l*up,[x,z]=L[i],y=L[i][2]??H(x,z);B.push({x,z,nx,nz,y:y+top,w:L[i][3]??w,ok:L[i][3]!==undefined?L[i][3]>0:ok(x,z)&&ok(x+nx*w,z+nz*w)});}
 for(let i=1;i<B.length;i++){const a=B[i-1],b=B[i];if(!a.ok||!b.ok)continue;const P=(o,d,h)=>[o.x+o.nx*d,o.y+h,o.z+o.nz*d],f=(a0,b0,c0,d0)=>up>0?[a0,b0,c0,d0]:[b0,a0,d0,c0];
  W.q(...f(P(a,0,-top-dn),P(b,0,-top-dn),P(b,.14,0),P(a,.14,0)));W.q(...f(P(a,.14,0),P(b,.14,0),P(b,.62,0),P(a,.62,0)));G.q(...f(P(a,.62,-.08),P(b,.62,-.08),P(b,b.w,.02),P(a,a.w,.02)));}}
const ST=2.6,TP=2.05;export const keep=[];let SL=null;
const slope=(x,z)=>Math.hypot(H(x+3,z)-H(x-3,z),H(x,z+3)-H(x,z-3))/6;
const stepOK=(x,z)=>{if(cityAt(x,z)<.30)return 0;const[m,j]=nearR(x,z);if(m<I.wid(j)+2.2)return 0;for(const k of keep)if(Math.abs(k[0]-x)<k[2]&&Math.abs(k[1]-z)<k[2]&&Math.hypot(k[0]-x,k[1]-z)<k[2])return 0;const s=slope(x,z);return s>.13&&s<1.5?s:0;};
// height of what you stand on, with the terraces
export const top=(x,z)=>{const h=H(x,z);if(!stepOK(x,z))return h;return Math.max(h,Math.floor(h/ST)*ST+TP);};
const wd=(p,Q,k,u,w)=>{const a=Q[Math.max(0,k-1)],b=Q[Math.min(Q.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l*u,nz=-(b[0]-a[0])/l*u,cl=(x,z)=>{const[m,j]=nearR(x,z);let d=m-I.wid(j);for(const k of keep)d=Math.min(d,Math.hypot(k[0]-x,k[1]-z)-k[2]+1.3);return d;};for(const t of[.35,.7,1])if(cl(p[0]+nx*w*t,p[1]+nz*w*t)<1.3)return clamp(cl(p[0],p[1])-1.3,.9,w);return w;};
function contours(W,G){const g=5,x0=-330,z0=-360,nx=158,nz=178,h=new Float32Array(nx*nz);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+i*g,z=z0+j*g;h[i*nz+j]=cityAt(x,z)>.15?H(x,z):-1;}
 const E=new Map,pt=(a,b,L)=>{const k=a<b?a*1e5+b:b*1e5+a,t=(L-h[a])/(h[b]-h[a]),A=[x0+Math.floor(a/nz)*g,z0+a%nz*g],B=[x0+Math.floor(b/nz)*g,z0+b%nz*g];return[k,lerp(A[0],B[0],t),lerp(A[1],B[1],t)];};
 for(let L=Math.ceil(120/ST)*ST;L<330;L+=ST){const nx2=new Map,has=new Set;for(let i=0;i<nx-1;i++)for(let j=0;j<nz-1;j++){const c=[i*nz+j,(i+1)*nz+j,(i+1)*nz+j+1,i*nz+j+1];let lo=1e9,hi=-1e9;for(const k of c){lo=Math.min(lo,h[k]);hi=Math.max(hi,h[k]);}if(lo<0||lo>=L||hi<L)continue;const up=[],dn=[];for(let k=0;k<4;k++){const a=c[k],b=c[(k+1)%4];if(h[a]<L&&h[b]>=L)up.push(pt(a,b,L));else if(h[a]>=L&&h[b]<L)dn.push(pt(a,b,L));}for(let k=0;k<up.length;k++){nx2.set(dn[k][0],[dn[k],up[k]]);has.add(up[k][0]);}}
  const run=s=>{const o=[];let e=nx2.get(s);while(e){nx2.delete(e[0][0]);if(!o.length)o.push([e[0][1],e[0][2]]);o.push([e[1][1],e[1][2]]);e=nx2.get(e[1][0]);}return o;};
  const all=[];for(const k of[...nx2.keys()])if(!has.has(k))all.push(run(k));for(const k of[...nx2.keys()])if(nx2.has(k))all.push(run(k));
  for(let P of all){if(P.length<3)continue;for(let q=0;q<2;q++)P=P.map((p,i)=>i&&i<P.length-1?[(P[i-1][0]+2*p[0]+P[i+1][0])/4,(P[i-1][1]+2*p[1]+P[i+1][1])/4]:p);const m=P.length>>1,a=P[m-1],b=P[Math.min(P.length-1,m+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/l,-(b[0]-a[0])/l],u=H(P[m][0]+n[0]*3,P[m][1]+n[1]*3)>H(P[m][0]-n[0]*3,P[m][1]-n[1]*3)?1:-1;
   const ok=P.map(p=>stepOK(p[0],p[1]));for(let i=0;i<P.length-1;i+=24){const Q=P.slice(i,i+25),o=ok.slice(i,i+25);if(Q.length<2)continue;const[A,B]=[W(Q[0]),G(Q[0])];shelf(A,B,Q.map((p,k)=>[p[0],p[1],L,o[k]?wd(p,Q,k,u,clamp(TP/o[k]+.5,1.4,11)):0]),u,3,TP,1.3);}}}}
export function terraces(add){const W=new Map,cell=(x,z)=>{const k=fl(x/150)+','+fl(z/150);if(!W.has(k))W.set(k,[new Quads,new Quads]);return W.get(k);};
 contours(p=>cell(...p)[0],p=>cell(...p)[1]);const ok=(x,z)=>{const[m,j]=nearR(x,z);return m>I.wid(j)+1.3&&slope(x,z)<.13&&!pads.some(p=>Math.hypot(p[0]-x,p[1]-z)<p[2]+5);};
 for(const t of TER){const L=[];let len=0;for(let k=0;k<t.length;k+=2){if(k){const a=[t[k-2],t[k-1]],b=[t[k],t[k+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/3.2));len+=l;for(let q=1;q<=n;q++)L.push([lerp(a[0],b[0],q/n),lerp(a[1],b[1],q/n)]);}else L.push([t[0],t[1]]);}if(len<6)continue;
  let s=0;for(let i=1;i<L.length-1;i+=2){const a=L[i-1],b=L[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,[x,z]=L[i];s+=H(x+nx*4,z+nz*4)-H(x-nx*4,z-nz*4);}s/=Math.max(1,(L.length-1)/2)*8;const[A,B]=cell(...L[L.length>>1]);
  if(len>260||Math.abs(s)<.045){shelf(A,A,L,1,.9,1.1,1.2,ok);shelf(A,A,L.map(p=>p).reverse(),1,.9,1.1,1.2,ok);}else shelf(A,B,L,Math.sign(s),Math.min(6.5,1.2+1.3/Math.abs(s)),.95,2.8,ok);}
 for(const[,[a,b]]of W){if(a.p.length)add(a,0);if(b.p.length)add(b,1);}}
