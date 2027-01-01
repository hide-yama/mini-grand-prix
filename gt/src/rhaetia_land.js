// レーティッシュ鉄道: the ground. The line itself says how high the valleys are, the mountains rise away from it, two rivers cut in, a frozen lake lies on the pass
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {RD} from './road.js';import {PF} from './world.js';import {part} from './items.js';
import {I,LK} from './rhaetia.js';import {OBJ} from './italy_kit.js';
const fl=Math.floor,h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-fl(s);};
export const vn=(x,y)=>{const a=fl(x),b=fl(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return lerp(lerp(h2(a,b),h2(a+1,b),p),lerp(h2(a,b+1),h2(a+1,b+1),p),q);};
const rg=(x,y)=>1-Math.abs(2*vn(x,y)-1);
const bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
// ---- rivers: [x, z, height of the water], width to either side
const RIV=[{w:11,p:[[1500,-820,74],[1240,-700,66],[960,-560,56],[760,-470,47],[610,-380,40],[500,-300,35],[452,-215,31],[408,-110,28],[352,10,25],[300,130,22],[262,280,19],[200,430,15],[70,560,11],[-110,650,8],[-340,720,5],[-620,760,2],[-980,800,0]]},
 {w:4,p:[[210,-420,104],[160,-300,84],[132,-190,58],[121,-108,44],[116,-20,36],[150,90,29],[215,200,24],[268,260,20]]},
 {w:8,p:[[2215,-50,86],[2200,40,82],[2196,150,74],[2208,270,65],[2222,400,55],[2236,520,47],[2256,640,40],[2290,780,35],[2330,920,31],[2356,1080,28],[2380,1300,25],[2400,1600,20],[2420,2000,14]]}];
export const RW=RIV.map(r=>{const o=[],c=new THREE.CatmullRomCurve3(r.p.map(p=>new THREE.Vector3(p[0],p[2],p[1])),false,'centripetal'),n=Math.round(c.getLength()/6);for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);o.push([p.x,p.z,p.y,r.w]);}return o;});
const RC=new Map,rk=(x,z)=>fl(x/40)*4099+fl(z/40);for(const r of RW)for(const p of r){const k=rk(p[0],p[1]);if(!RC.has(k))RC.set(k,[]);RC.get(k).push(p);}
export const rivAt=(x,z)=>{const a=fl(x/40),b=fl(z/40);let m=1e9,w=null;for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){const l=RC.get(i*4099+j);if(l)for(const p of l){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m){m=d;w=p;}}}return w?[Math.sqrt(m),w[2],w[3]]:[1e3,0,8];};
// ---- the road in the ground. BR: samples that stand on a viaduct
const C=24;let N=null;export let BR=null;
export const rail=i=>{i=RD.w(i);return i<I.k0-8||i>I.b1+20;};
export const inGap=i=>i>I.g1&&i<I.l1||i>I.g2&&i<I.l2;
const TILT=[];
export const pads=[];
// outside the road and the railway: how far. lat > 0 is the right hand side
export const side=(x,z,i)=>-(x-RD.x[i])*RD.tz[i]+(z-RD.z[i])*RD.tx[i];
export const out=(x,z,m,i)=>Math.max(0,m-I.wid(i)-(side(x,z,i)<0&&rail(i)?6.4:1.6));
const HB={x0:-1050,z0:-1100,s:30,nx:148,nz:118};let GB,GD;
export function init(){if(N)return;const M=RD.M,L=[];for(let i=I.s0-60;i<M+I.end+16;i++)L.push(RD.w(i));BR=new Uint8Array(M);
 for(const[a,b]of[[I.sv0,I.sv1],[I.v0,I.v1],[I.br,I.bq]])for(let i=a;i<=b;i++)BR[i]=1;
 for(const i of L)if(!inGap(i)&&(i>I.gr-20&&i<I.pr||i>I.b1))for(let q=0;q<L.length;q+=2){const j=L[q],dy=RD.y[i]-RD.y[j];if(dy<7)continue;const d=Math.hypot(RD.x[i]-RD.x[j],RD.z[i]-RD.z[j]);if(d<Math.min(52,15+1.15*dy)){BR[i]=1;break;}}
 // no stumps: close short holes between two bridges, drop single samples
 for(let i=1;i<M-20;i++)if(BR[i-1]&&!BR[i]){let k=i;while(k<i+14&&!BR[k])k++;if(k<i+14)for(let q=i;q<k;q++)BR[q]=1;}
 N=new Map;for(const j of L){if(inGap(j))continue;const k=fl(RD.x[j]/C)*4099+fl(RD.z[j]/C);if(!N.has(k))N.set(k,[]);N.get(k).push(j);}
 // the big shape, on a grid: height from the line, mountains by distance
 const A=[];for(let q=0;q<L.length;q+=9)if(!BR[L[q]])A.push([RD.x[L[q]],RD.z[L[q]],RD.y[L[q]]-.5,1]);for(const r of RW)for(let q=0;q<r.length;q+=9)A.push([r[q][0],r[q][1],r[q][2]+16,1]);
 for(const p of[[2360,420,58],[2330,400,57.5],[2380,385,59],[2310,470,57],[2290,360,58],[2420,330,70],[2290,560,54]])A.push([...p,2]);
 const all=[];for(let q=0;q<L.length;q+=6)all.push([RD.x[L[q]],RD.z[L[q]]]);
 GB=new Float32Array(HB.nx*HB.nz);GD=new Float32Array(HB.nx*HB.nz);
 for(let j=0;j<HB.nz;j++)for(let i=0;i<HB.nx;i++){const x=HB.x0+i*HB.s,z=HB.z0+j*HB.s;let s=0,w=0,d=1e9;for(const p of A){const e=(p[0]-x)**2+(p[1]-z)**2,q=p[3]/(e+260)**1.7;s+=q*p[2];w+=q;}for(const p of all)d=Math.min(d,(p[0]-x)**2+(p[1]-z)**2);d=Math.sqrt(d);d=Math.min(d,Math.max(0,(Math.hypot((x-LK.x)/LK.a,(z-LK.z)/LK.b)-1)*150)+30);let rd=1e9;for(const r of RW)for(let q=0;q<r.length;q+=5)rd=Math.min(rd,(r[q][0]-x)**2+(r[q][1]-z)**2);d=Math.min(d,Math.sqrt(rd)*.9+20);
  GD[j*HB.nx+i]=d;const r1=rg(x*.0031+2,z*.0031),r2=rg(x*.0083,z*.0083+7),r3=rg(x*.021+4,z*.021);GB[j*HB.nx+i]=s/w+sst(46,470,d)*(90+300*r1*r1+110*r2+26*r3)+sst(420,1100,d)*(90+160*r2);}}
const grid=(G,x,z)=>{const a=clamp((x-HB.x0)/HB.s,1,HB.nx-2.01),b=clamp((z-HB.z0)/HB.s,1,HB.nz-2.01),i=fl(a),j=fl(b),A=bs(a-i),B=bs(b-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=G[(j+q-1)*HB.nx+i+p-1]*A[p]*B[q];return h;};
export const far=(x,z)=>grid(GD,x,z);
// stretches of road round a place, nearest first: [[distance, index], ...]; all: with the viaducts
export const passes=(x,z,n=2,all=0)=>{const a=fl(x/C),b=fl(z/C),o=[];for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++){const l=N.get(i*4099+k);if(l)for(const j of l){if(!all&&BR[j])continue;const d=(RD.x[j]-x)**2+(RD.z[j]-z)**2;let f=null;for(const p of o)if(Math.abs(p[1]-j)<24){f=p;break;}if(f){if(d<f[0]){f[0]=d;f[1]=j;}}else o.push([d,j]);}}for(const p of o)p[0]=Math.sqrt(p[0]);return o.sort((p,q)=>p[0]-q[0]);};
// true when a place is under or on any road or track, r metres more
export const near2=(x,z,r)=>passes(x,z,2,1).some(([m,j])=>m<I.wid(j)+r+(side(x,z,j)<0&&rail(j)?5.2:0));
const bob=i=>I.W[i]>.5;
export const H=(x,z)=>{const D=far(x,z);let h=grid(GB,x,z)+sst(36,130,D)*(9*(rg(x*.027+1,z*.027)-.5)+6*(rg(x*.071,z*.071+4)-.5))+sst(14,60,D)*2.2*(vn(x*.19,z*.19)-.5);
 const[rd,wy,rw]=rivAt(x,z);if(rd<118){const g=rw<6?52:rw>10?112:58;if(rd<g){const t=Math.pow(sst(rw+1,g,rd),1.1),e=4*t*(1-t)*sst(8,40,h-wy);h=lerp(Math.min(wy+1.4,h),h,t)+e*(15*(rg(x*.034+5,z*.034)-.55)+7*(rg(x*.09,z*.09+2)-.5)+3*(vn(x*.24,z*.24)-.5));}}
 const el=Math.hypot((x-LK.x)/LK.a,(z-LK.z)/LK.b);if(el<1.5)h=lerp(el<1?LK.y-2.5:LK.y+.5,h,sst(1.0,1.5,el));
 const ps=passes(x,z);let dR=1e3;if(ps.length){let s=0,w=0,dm=1e9,j0=ps[0][1];for(const[m,j]of ps){const b=bob(j),d=b?Math.max(0,m-PF.rim-1.2):out(x,z,m,j);dm=Math.min(dm,d);const q=1/(d+.6)**2;w+=q;s+=q*(RD.y[j]+(b?-1.9+4.0*sst(PF.rim-.9,PF.rim+1.3,m):-.55));}
  const y=s/w,bl=bob(j0)?34:j0>I.gr&&j0<I.pr?20:j0>I.pr&&j0<I.k0?26:30,t=clamp(dm/bl,0,1);
  // the cliff that the viaduct runs into: wall of rock on the left hand
  if(j0>=I.v1-4&&j0<I.t1+30){const f=sst(I.v1-2,I.v1+14,j0)*sst(I.t1+30,I.t1-10,j0),sd=side(x,z,j0),cg=dm*.9*(rg(x*.045,z*.045)+.5*rg(x*.11,z*.11)-.6);if(sd<0)h=Math.max(h,lerp(h,y+Math.min(54,dm*1.55)+Math.min(16,Math.max(-10,cg)),f));else h=Math.max(h,lerp(h,y+Math.min(14,dm*1.0)-Math.max(0,dm-14)*.9+Math.min(6,Math.max(-5,cg*.5)),f));}
  // walls of snow beside the road up to the pass
  h=lerp(y,h,t*t*(3-2*t));dR=dm;}
 // under a viaduct the ground stays below the deck
 for(const[m,j]of passes(x,z,2,1))if(BR[j]||inGap(j)){const d=out(x,z,m,j);if(d<16)h=Math.min(h,RD.y[j]-1.5+d*1.3);}
 for(const p of pads){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+14)h=lerp(h,p[3],sst(p[2]+14,p[2],d)*sst(.3,3.5,dR));}
 // crevasses under the two jumps
 for(const[a,b]of[[I.g1,I.l1],[I.g2,I.l2]]){const i=(a+b)>>1,dx=x-RD.x[i],dz=z-RD.z[i];if(dx*dx+dz*dz<4900){const u=dx*RD.tx[i]+dz*RD.tz[i],v=side(x,z,i),hw=(b-a)*RD.ds/2;h-=34*sst(hw+1,hw-2.5,Math.abs(u+2.2*Math.sin(v*.16)))*sst(66,30,Math.abs(v));}}
 if(rd<rw+12)h=lerp(Math.min(h,wy-1.8),h,sst(rw-1,rw+3.5,rd));return h;};
// snow on the pass and along the ice
export const snowAt=(x,z,y)=>{const so=90*sst(2140,2330,x);let s=sst(184+so,212+so*1.15,y+16*(vn(x*.03,z*.03)-.5));if(x>1850&&x<2260&&z<960&&z>-120)for(const[m,j]of passes(x,z,3))if(j>I.b0-40&&j<I.b1)s=Math.max(s,sst(74,34,m+16*vn(x*.06,z*.06))*sst(I.b1-20,I.b1-110,j));return s;};
export const iceAt=(x,z)=>{let s=0;if(x>1850&&x<2260&&z<930&&z>-120)for(const[m,j]of passes(x,z,2))if(j>I.b0&&j<I.b1)s=Math.max(s,sst(58,26,m+14*vn(x*.05,z*.05))*sst(I.b0,I.b0+40,j)*sst(I.b1-30,I.b1-120,j));return s;};
export function land(K,mat){const S=120,mob=Q.mobile;for(let X=-960;X<3240;X+=S)for(let Z=-960;Z<2280;Z+=S){const cx=X+60,cz=Z+60;let cl=0;for(const a of[20,60,100])for(const b of[20,60,100])if(passes(X+a,Z+b,2,1).length)cl=1;const rv=Math.min(rivAt(cx,cz)[0],rivAt(X+10,Z+10)[0],rivAt(X+110,Z+110)[0])<90;
  const n=cl?(mob?26:44):rv?(mob?16:28):far(cx,cz)<400?(mob?9:16):mob?6:10,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj],a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?cl?5:18:0);P[k*3+2]=Z+(cj-1)*s;}
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.9,0,0]);
  {const p=g.attributes.position,c=g.attributes.col;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),r=rivAt(x,z);c.setXYZ(i,snowAt(x,z,y)+iceAt(x,z),r[0]<60?sst(r[2]+15,r[2]+3,r[0])*sst(r[1]+7,r[1]+2,y):0,sst(30,95,far(x,z)+50*(vn(x*.012,z*.012)-.4)));}}
  g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl?1:0,cube:cl});e.userData.far=mob?2600:5600;K.far.push(e);}}
export const landM=()=>OBJ({fs:`vec2 p=vW.xz;float px=pxl(vW),d=distance(vW,uCam);vec3 an=abs(n);vec2 w=an.x>an.z?vW.zy:vW.xy;float ny=n.y;
 float a0=texture(uNoise,p*.0023).g,a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,a4=texture(uNoise,p*1.7).b,b0=texture(uNoise,p*.0061+.3).b,nr=exp(-d*.022),nm=exp(-d*.0045),fo=vC.z,so=smoothstep(2150.,2300.,vW.x);
 // alpine meadow with flowers, browner high up
 vec3 g=mix(vec3(.060,.125,.024),vec3(.135,.190,.045),a1*.5+a2*.5);g=mix(g,vec3(.24,.21,.085),smoothstep(120.,196.,vW.y+40.*(a1-.5))*.72);g=mix(g,vec3(.10,.125,.035),so*.5);g*=mix(1.,.52+.60*a3+.40*a4,nr);
 {vec2 c=floor(p*2.6),f=fract(p*2.6)-.5;float h=h12(c),q=step(.90,h)*smoothstep(.20,.10,length(f+.2*(h22(c)-.5)))*nr*smoothstep(.45,.62,a2)*smoothstep(196.,150.,vW.y);g=mix(g,h<.94?vec3(.72,.56,.05):h<.975?vec3(.74,.74,.70):vec3(.42,.16,.50),q);}
 // woods far off: tops of spruces, gold where the larches stand
 vec2 tc=vec2(p.x+.23*vW.y,p.y+.31*vW.y)*.17+.55*(vec2(a3,a2)-.5);vec3 tf=flag(tc*1.15);float th=h12(tf.yz+7.),cc=mix(.55,smoothstep(.0,.34,tf.x)*(.55+.45*th),smoothstep(1400.,300.,d));vec3 jg=mix(vec3(.008,.020,.010),vec3(.030,.058,.024),cc);{float la=smoothstep(.0,.10,a1*.5+b0*.5-.18-.62*th)*smoothstep(118.,160.,vW.y)*(1.-so);jg=mix(jg,mix(vec3(.10,.055,.012),vec3(.40,.235,.032),cc),la*.92);}jg=mix(jg,vec3(.055,.085,.022)*(.5+cc),so*.7);jg*=.72+.5*a3;
 float fr=fo*smoothstep(.30,.36,a1*.45+b0*.55+.10*(th-.5))*smoothstep(215.,185.,vW.y+30.*(a2-.5));al=mix(g,jg,fr);
 // limestone, grey and banded
 float s0=texture(uNoise,vec2(w.x*.0137,w.y*.0031)+.05*a1).r,s1=texture(uNoise,w*.0123+.1).g*.6+texture(uNoise,w*.045).g*.4*nm+.2*(1.-nm),s2=mix(texture(uNoise,w*vec2(.0071,.0117)+.4).b,texture(uNoise,w*vec2(.13,.24)).b,nm),s3=mix(texture(uNoise,w*.031).r,texture(uNoise,w*1.1).r,nm);vec3 gr=mix(vec3(.24,.235,.225),vec3(.47,.455,.425),s1*.6+s2*.4)*(.60+.35*s3+.25*s2);gr=mix(gr,vec3(.11,.11,.105),smoothstep(.52,.72,s0)*.55);gr=mix(gr,vec3(.42,.32,.18),smoothstep(.60,.78,s1)*.30*(1.-.5*so));
 {float b=w.y*.16+1.4*s1+.5*s2,e=abs(fract(b)-.5);gr*=mix(1.,.70+.45*smoothstep(.02,.14,e),.25+.45*nm);vec3 f=flag(w*vec2(.42,.30)+.5*(vec2(s2,s1)-.5));gr*=mix(1.,mix(.66,1.,smoothstep(0.,.06,f.x))*(.86+.26*h12(f.yz)),nm);}
 float rk=smoothstep(.68,.50,ny+.20*(s2-.5)+.10*(a1-.5));rk=max(rk,smoothstep(206.,262.,vW.y+60.*(a1-.5)+34.*(a2-.5))*.92*smoothstep(.5,.2,clamp(vC.x,0.,1.)));al=mix(al,gr,rk);al=mix(al,jg*1.2+.3*g,rk*smoothstep(.50,.60,s2*.5+s1*.5)*.7);
 // gravel by the water
 {vec3 f=flag(p*.9);float e=smoothstep(0.,.14,f.x);vec3 gv=mix(vec3(.20,.20,.19),vec3(.52,.51,.48),h12(f.yz))*mix(1.,.45+.6*e,nr);al=mix(al,gv*(.75+.4*a2),vC.y);}
 // snow, and blue ice where the glacier lies
 float sw=clamp(vC.x,0.,1.),gl=clamp(vC.x-1.,0.,1.);sw*=mix(1.,smoothstep(.30,.56,ny+.25*(s2-.5)),.94);sw=smoothstep(.25,.62,sw+.30*(a2-.5)+.14*(a3-.5));vec3 sn=mix(vec3(.74,.80,.90),vec3(.92,.94,.97),a1*.5+a2*.5)*(.92+.10*a3);
 {vec3 f=flag(vec2(p.x*.020+.35*a1,p.y*.060+.4*a2));float cv=smoothstep(.10,.02,f.x)*gl;vec3 bl=mix(vec3(.20,.42,.56),vec3(.55,.74,.84),a2*.6+a3*.4);sn=mix(sn,bl,gl*smoothstep(.40,.64,a2*.55+s2*.45)*.85);sn=mix(sn,vec3(.045,.17,.27),cv*.9);al=mix(al,mix(vec3(.16,.38,.52),vec3(.62,.80,.90),s1*.5+s3*.5),gl*rk*.9);}
 al=mix(al,sn,sw);float gls=step(.985,h12(floor(p*9.)))*sw*nr;
 float h=(1.5*cc*fr*(1.-rk))*nm*.8*(1.-sw)+(.50*s2+.15*s3)*rk*mix(.5,1.,nr)*(1.-sw)+(.05*a4+.04*a3)*nr*(1.-.6*sw)+.5*a2*sw*nm;n=bmp(n,vW,h);r=mix(.95,.55,sw);r=mix(r,.12,gls);`});
export function water(K){const mt=OBJ({fs:`vec2 f=normalize(vC.xy*2.-1.),p=vW.xz;vec2 q=vec2(dot(p,f),dot(p,vec2(-f.y,f.x)));float T=uTime;float d=distance(vW,uCam),k=exp(-d*.02);float a=texture(uNoise,q*vec2(.022,.07)-vec2(T*.085,0.)).g,b=texture(uNoise,q*vec2(.06,.19)-vec2(T*.19,.3)).b,c=texture(uNoise,q*vec2(.21,.55)-vec2(T*.50,.1)).r,st=texture(uNoise,p*.031).r;float fo=smoothstep(.55,.72,a*.40+b*.35+c*.16+.16*st+.10*vC.z*vC.z);al=mix(mix(vec3(.040,.105,.105),vec3(.11,.22,.20),a),vec3(.82,.87,.88)*(.72+.4*c),fo);r=mix(.08,.75,fo);n=bmp(normalize(vec3(0.,1.,0.)),vW,(.22*a+.20*b+.07*c)*mix(.35,1.,k));`}),n=7;
 for(const R of RW){const P=[],NN=[],F=[];R.forEach((p,i)=>{const a=R[Math.max(0,i-2)],b=R[Math.min(R.length-1,i+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let k=0;k<n;k++){const u=k/(n-1)*2-1;P.push(p[0]-tz*u*(p[3]+3.5),p[2],p[1]+tx*u*(p[3]+3.5));NN.push(0,1,0);F.push(tx*.5+.5,tz*.5+.5,Math.abs(u));}});
 for(let s=0;s<R.length-1;s+=60){const e=Math.min(R.length-1,s+60),m=(e-s+1)*n,ix=[];for(let i=1;i<=e-s;i++)for(let k=1;k<n;k++){const q=i*n+k;ix.push(q-n-1,q-1,q-n,q-n,q-1,q);}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P.slice(s*n*3,s*n*3+m*3)),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(NN.slice(s*n*3,s*n*3+m*3)),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.2,0,0]);const c=g.attributes.col;for(let i=0;i<m;i++)c.setXYZ(i,F[(s*n+i)*3],F[(s*n+i)*3+1],F[(s*n+i)*3+2]);g.computeBoundingSphere();const o=K.add(g,mt,{cast:0,cube:0,ro:9});o.userData.far=Q.mobile?1500:3600;K.far.push(o);}}}
// the frozen lake: black ice with white cracks, blown snow
export const iceF=`vec2 p=vW.xz;float px=pxl(vW),nr=smoothstep(.12,.015,px),a=texture(uNoise,p*.011).r,b=texture(uNoise,p*.06).g,c=texture(uNoise,p*.5).b;vec3 f=flag(p*.045+.7*(vec2(a,b)-.5)),f2=flag(p*.17+.5*(vec2(b,a)-.5));float ck=smoothstep(.035+px*.1,.004,f.x),c2=smoothstep(.05+px*.3,.005,f2.x);vec3 ic=mix(vec3(.10,.26,.34),vec3(.30,.50,.58),a*.5+b*.5);float fw=smoothstep(.55,.12,px);ic=mix(ic,vec3(.80,.90,.94),(ck*.8+c2*.35)*(.12+.88*fw));float bb=smoothstep(.62,.72,texture(uNoise,p*1.3).r)*nr;ic=mix(ic,vec3(.62,.78,.84),bb*.5);float sn=smoothstep(.50,.66,a*.30+texture(uNoise,p*.0031+.2).r*.22+b*.33+.18*texture(uNoise,vec2(p.x*.02,p.y*.15)).b);al=mix(ic,vec3(.84,.88,.93)*(.92+.1*c),sn*.92);r=mix(.10,.6,sn);n=bmp(n,vW,(.05*sn*b+.004*c)*nr);`;
export function lake(K){const g=new THREE.CircleGeometry(1,Q.mobile?60:110);g.rotateX(-Math.PI/2);g.scale(LK.a*1.06,1,LK.b*1.06);const e=K.add(part(g,[1,1,1],[0,.2,0,0],[LK.x,LK.y+.14,LK.z]),OBJ({fs:iceF}),{cast:0});e.userData.far=2600;e.geometry.computeBoundingSphere();K.far.push(e);}
