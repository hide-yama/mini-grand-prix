// マルタ: the ground. Heights from the real place; fields with their dry stone walls, laid out along the slope as the farmers did
import * as THREE from 'three';import {Q,clamp,lerp,rng,sst} from './core.js';import {RD} from './road.js';import {part} from './items.js';
import {I} from './malta.js';import {BLD,FG,HG,LUS,MDI,STR} from './malta_map.js';
import {PI} from './italy_kit.js';import {inside} from './city.js';import {Quads} from './machu_land.js';
const fl=Math.floor;
export const dec=(a,f=1)=>{const o=[];let x=0,z=0;for(let i=f;i<a.length;i+=2){x+=a[i];z+=a[i+1];o.push([x/5,z/5]);}return o;};
export const MD=[];for(let i=0;i<MDI.length;i+=2)MD.push([MDI[i],MDI[i+1]]);
export const BL=BLD.map(b=>({k:b[0],h:b[1]/10,r:dec(b,2)})),LU=LUS.map(l=>{const r=dec(l),x=r.map(p=>p[0]),z=r.map(p=>p[1]);return{k:l[0],r,b:[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]};}),ST=STR.map(l=>({w:l[0]/10,p:dec(l)}));
const bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
const spl=(G,x,z)=>{const a=clamp((x-G.x0)/G.s,1,G.nx-2.01),b=clamp((z-G.z0)/G.s,1,G.nz-2.01),i=fl(a),j=fl(b),A=bs(a-i),B=bs(b-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=G.h[(j+q-1)*G.nx+Math.min(G.nx-1,i+p-1)]*A[p]*B[q];return h;};
export const farH=(x,z)=>spl(FG,x,z);
export const raw=(x,z)=>{const n=spl(HG,x,z)*HG.k+HG.b,e=Math.max(Math.abs(x+30),Math.abs(z));return e<1000?n:lerp(n,farH(x,z),sst(1000,1180,e));};
// how far inside the walls of Mdina (outside: less than 0)
export const mdi=(x,z)=>{if(x<50||x>470||z<-110||z>365)return -99;let m=1e9;for(let i=0;i<MD.length;i++){const a=MD[i],b=MD[(i+1)%MD.length],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=(a[0]+dx*u-x)**2+(a[1]+dz*u-z)**2;if(d<m)m=d;}m=Math.sqrt(m);return inside(x,z,MD)?m:-m;};
// the town stands a little higher than the radar saw it: its walls are steeper than thirty metres of map can show
export const plat=(x,z)=>Math.max(raw(x,z)+1.5,193.5);
// ---- the road in the ground
const C=24;let N=null;export const BR={};
export const onAir=i=>Math.abs(RD.w(i)-BR.i)<BR.n;
export function init(){if(N)return;let m=1e9;for(let i=I.br;i<I.b2;i++){const d=Math.hypot(RD.x[i]+142,RD.z[i]+82);if(d<m){m=d;BR.i=i;}}BR.n=8;N=new Map;for(let i=0;i<RD.M;i++){const k=fl(RD.x[i]/C)*4099+fl(RD.z[i]/C);if(!N.has(k))N.set(k,[]);N.get(k).push(i);}}
const apart=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,RD.M-d);};
export const passes=(x,z,n=2)=>{const a=fl(x/C),b=fl(z/C),o=[];for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++){const l=N.get(i*4099+k);if(l)for(const j of l){const d=(RD.x[j]-x)**2+(RD.z[j]-z)**2;let f=null;for(const p of o)if(apart(p[1],j)<20){f=p;break;}if(f){if(d<f[0]){f[0]=d;f[1]=j;}}else o.push([d,j]);}}for(const p of o)p[0]=Math.sqrt(p[0]);return o.sort((p,q)=>p[0]-q[0]);};
export const nearR=(x,z)=>passes(x,z)[0]||[1e3,0];
export const side=(x,z,i)=>-(x-RD.x[i])*RD.tz[i]+(z-RD.z[i])*RD.tx[i];
// the other carriageway lies to the right of ours
export const DU=()=>[I.du+12,I.ra-10];export const twin=i=>{const[a,b]=DU();return sst(a-2,a+10,i)*sst(b+2,b-10,i);};
export const TW=[2.6,11.4]; // where it begins and ends, from the edge of our road
// metres from the edge of the tarmac (less than 0: on it)
export const edge=(x,z)=>{let m=1e3;for(const[d,j]of passes(x,z)){let e=d-I.wid(j);if(side(x,z,j)>0)e-=twin(j)*(TW[1]+.6);if(e<m)m=e;}return m;};
export const H=(x,z)=>{let h=raw(x,z);const s=mdi(x,z);if(s>2.2)h=lerp(h,plat(x,z),sst(2.4,5.5,s));else if(s>-60){h-=3.5*sst(-34,-4,s);if(z>112&&x>100)h-=5*sst(-26,-15,s);}
 {const i=BR.i,dx=x-RD.x[i],dz=z-RD.z[i];if(dx*dx+dz*dz<12000){const u=dx*RD.tx[i]+dz*RD.tz[i],v=side(x,z,i);h=Math.min(h,lerp(147.2,h,Math.max(sst(8,17,Math.abs(u)),sst(55,105,Math.abs(v)))));}}
 const ps=passes(x,z);let w=0,y=0,dm=1e9;for(const[m,j]of ps){if(onAir(j))continue;const r=side(x,z,j)>0;let d=m-I.wid(j)-1.5;if(r)d-=twin(j)*(TW[1]+.3);d=Math.max(0,d);dm=Math.min(dm,d);const q=1/(d+.5)**2;w+=q;y+=q*RD.y[j];}
 if(w){y=y/w-.5;const bl=14+6*clamp(Math.abs(h-y)-3,0,3),t=clamp(dm/bl,0,1);h=lerp(y,h,t*t*(3-2*t));}
 return h;};
export const gy=H;
// ---- the fields: the land cut again and again, along the contour and across it. Every cut is a wall
export const FW=[];export const near={};
const BB=1210;
export function fields(){const S=Q.mobile?1024:2048,D=new Uint8Array(S*S*4),R=rng(404),px=v=>(v+BB)/(2*BB)*S;const G=new Map;// 0 grass, 1 bare soil, 2 green crop, 3 vines, 4 stubble, 5 wall, 6 street
 const poly=(r,f)=>{let a=1e9,b=-1e9;for(const p of r){a=Math.min(a,p[1]);b=Math.max(b,p[1]);}for(let j=Math.max(0,Math.ceil(px(a)-.5));j<=Math.min(S-1,px(b)-.5);j++){const z=(j+.5)/S*2*BB-BB,X=[];for(let i=0,k=r.length-1;i<r.length;k=i++)if((r[i][1]>z)!==(r[k][1]>z))X.push((r[k][0]-r[i][0])*(z-r[i][1])/(r[k][1]-r[i][1])+r[i][0]);X.sort((p,q)=>p-q);for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil(px(X[q])-.5));i<=Math.min(S-1,px(X[q+1])-.5);i++)f((j*S+i)*4);}};
 const cut=(r,c,d)=>{const A=[],B=[],X=[],v=r.map(p=>(p[0]-c[0])*-d[1]+(p[1]-c[1])*d[0]);for(let i=0;i<r.length;i++){const j=(i+1)%r.length;(v[i]>=0?A:B).push(r[i]);if((v[i]>=0)!==(v[j]>=0)){const t=v[i]/(v[i]-v[j]),p=[lerp(r[i][0],r[j][0],t),lerp(r[i][1],r[j][1],t)];A.push(p);B.push(p);X.push(p);}}return[A,B,X];};
 const go=(r,n)=>{let x=0,z=0;for(const p of r){x+=p[0]/r.length;z+=p[1]/r.length;}const gx=(raw(x+14,z)-raw(x-14,z))/28,gz_=(raw(x,z+14)-raw(x,z-14))/28,g=Math.hypot(gx,gz_);let a=g>.02?Math.atan2(gx,-gz_):.5;const ex=b=>{const c=Math.cos(b),s=Math.sin(b);let u=1e9,w=-1e9;for(const p of r){const v=p[0]*c+p[1]*s;u=Math.min(u,v);w=Math.max(w,v);}return w-u;};
  const al=ex(a),ac=ex(a+PI/2),wa=62,wc=g>.10?19:g>.05?27:40;const ka=al/wa,kc=ac/wc;if(n>22||ka<1.15&&kc<1.15){leaf(r,x,z,a,g);return;}
  const dir=(ka>kc?a+PI/2:a)+(R()-.5)*.16,o=(R()-.5)*.24,l=ka>kc?[Math.cos(a)*al*o,Math.sin(a)*al*o]:[-Math.sin(a)*ac*o,Math.cos(a)*ac*o],q=cut(r,[x+l[0],z+l[1]],[Math.cos(dir),Math.sin(dir)]);if(q[2].length<2||q[0].length<3||q[1].length<3){leaf(r,x,z,a,g);return;}if(al<420&&ac<420)FW.push(q[2]);go(q[0],n+1);go(q[1],n+1);};
 const leaf=(r,x,z,a,g)=>{const u=R(),k=g>.30?0:u<.34?0:u<.56?1:u<.68?2:u<.80?3:4,t=R()*255;a+=(R()-.5)*.1;a=((a%PI)+PI)%PI;poly(r,i=>{D[i]=t;D[i+1]=k*28+14;D[i+2]=a/PI*255;});};
 go([[-BB,-BB],[BB,-BB],[BB,BB],[-BB,BB]],0);
 for(const l of LU)if(l.k===2||l.k===1||l.k===3)poly(l.r,i=>{D[i+3]=l.k===1?255:l.k===2?128:Math.max(D[i+3],64);});
 poly(MD,i=>{D[i+3]=255;});for(const b of BL){const c=b.r.reduce((s,p)=>[s[0]+p[0]/b.r.length,s[1]+p[1]/b.r.length],[0,0]);poly(b.r.map(p=>{const dx=p[0]-c[0],dz=p[1]-c[1],l=Math.hypot(dx,dz)||1;return[p[0]+dx/l*5,p[1]+dz/l*5];}),i=>{D[i+3]=255;});}
 const line=(a,b,w,f)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w;poly([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]],f);};
 for(const[a,b]of FW)line(a,b,.62,i=>{D[i+1]=5*28+14;});
 for(const s of ST)for(let i=1;i<s.p.length;i++){const a=s.p[i-1],b=s.p[i];line(a,b,s.w+1.2,q=>{if(D[q+1]<6*28)D[q+1]=14;});line(a,b,s.w,q=>{D[q+1]=6*28+14;});}
 const t=new THREE.DataTexture(D,S,S,THREE.RGBAFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;
 near.at=(x,z)=>{const i=clamp(fl(px(x)),0,S-1),j=clamp(fl(px(z)),0,S-1),q=(j*S+i)*4;return[D[q+1]/28|0,D[q+3],D[q]/255,D[q+2]/255*PI];};return t;}
// the walls themselves, near the course. st: stone goes here
export function rubble(add,skip){const W=new Map,R=rng(77),L=Q.mobile?260:620,stp=5;for(const[a,b]of FW){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<5)continue;const n=Math.ceil(l/stp),tx=dx/l,tz=dz/l,P=[];for(let k=0;k<=n;k++){const t=k/n,x=a[0]+dx*t,z=a[1]+dz*t;let e=passes(x,z,1).length?edge(x,z):99;const f=near.at(x,z);const ok=e>2.2&&f[1]<250&&f[0]<6&&mdi(x,z)<-12&&!skip(x,z)&&!(f[1]>100&&R()<.3);P.push(ok?[x,z,H(x,z),.85+R()*.45]:null);}
  const c=[(a[0]+b[0])/2,(a[1]+b[1])/2];let m=1e9;for(let i=0;i<RD.M;i+=12)m=Math.min(m,(RD.x[i]-c[0])**2+(RD.z[i]-c[1])**2);if(m>L*L)continue;const k0=fl(c[0]/170)+','+fl(c[1]/170);if(!W.has(k0))W.set(k0,new Quads);const q=W.get(k0);
  for(let k=0;k<n;k++){const p=P[k],r=P[k+1];if(!p||!r||R()<.035)continue;const v=(o,d,y)=>[o[0]-tz*d,o[2]+y,o[1]+tx*d],wb=.46,wt=.27;q.q(v(p,-wb,-.7),v(p,-wt,p[3]),v(r,-wt,r[3]),v(r,-wb,-.7));q.q(v(p,-wt,p[3]),v(p,wt,p[3]),v(r,wt,r[3]),v(r,-wt,r[3]));q.q(v(p,wt,p[3]),v(p,wb,-.7),v(r,wb,-.7),v(r,wt,r[3]));}}
 for(const q of W.values())if(q.p.length)add(q);}
// ---- the land near by, in squares: finer by the road and under the walls
export function land(K,mat){const S=100;for(let X=-1200;X<1200;X+=S)for(let Z=-1200;Z<1200;Z+=S){const cx=X+50,cz=Z+50;let cl=0;for(const a of[17,50,83])for(const b of[17,50,83])if(passes(X+a,Z+b).length)cl=1;const mob=Q.mobile,md=mdi(cx,cz)>-90,n=cl?(mob?24:md?50:40):md?(mob?20:34):mob?8:14,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj],a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?4:0);P[k*3+2]=Z+(cj-1)*s;}
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.9,0,0]);
  if(cl){const p=g.attributes.position,c=g.attributes.col;for(let i=0;i<p.count;i++)c.setX(i,sst(5.5,.8,edge(p.getX(i),p.getZ(i))));}
  g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl||md?1:0,cube:cl});e.userData.far=Q.mobile?1900:4200;K.far.push(e);}}
// the rest of the island
export function island(K,mat){const P=[],ix=[],s=200,nx=Math.round(18600/s),nz=Math.round(17600/s),x0=-6800,z0=-9300;for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=x0+i*s,z=z0+j*s;const e=Math.max(Math.abs(x),Math.abs(z));P.push(x,Math.max(-12,farH(x,z))-(e<1150?70:0),z);}for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j;let w=1;for(const k of[a,a+1,a+nz+1,a+nz+2])if(P[k*3+1]>-1)w=0;if(!w)ix.push(a,a+1,a+nz+1,a+1,a+nz+2,a+nz+1);}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.length/3*2),2));const e=K.add(part(g,[0,0,0],[0,.9,0,0]),mat,{cast:0,cube:0,cull:0});e.userData.cast=false;}
