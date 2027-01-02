// カッパドキア: the ground. A high plain of ash, cut into canyons by the road's valleys; a castle rock, a green gorge, and a hill with a shaft in it
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {RD} from './road.js';import {PF} from './world.js';import {part} from './items.js';
import {I,SH,UC} from './cappa.js';import {OBJ} from './italy_kit.js';import {tOBJ} from './cappa_kit.js';
const fl=Math.floor,h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-fl(s);};
export const vn=(x,y)=>{const a=fl(x),b=fl(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return lerp(lerp(h2(a,b),h2(a+1,b),p),lerp(h2(a,b+1),h2(a+1,b+1),p),q);};
const rg=(x,y)=>1-Math.abs(2*vn(x,y)-1);
const bs=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
// cones of ash: height 0..1 of the nearest tent in cells of one
const cone=(x,y)=>{const a=fl(x),b=fl(y);let m=0;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const r=.34+.30*h2(i+7,j),d=Math.hypot(i+.2+.6*h2(i,j)-x,j+.2+.6*h2(i+3,j+9)-y);m=Math.max(m,(1-d/r)*(.55+.45*h2(i,j+5)));}return m;};
// ---- the stream in the gorge: [x, z, height of the water]
const RIV=[{w:6,p:[[-980,900,80.5],[-1022,820,80],[-1078,752,79.5],[-1122,676,79],[-1136,590,78.4],[-1120,496,77.6],[-1070,404,76.5],[-1010,330,75],[-960,236,73],[-980,110,70],[-1060,-20,66],[-1160,-160,60]]}];
export const RW=RIV.map(r=>{const o=[],c=new THREE.CatmullRomCurve3(r.p.map(p=>new THREE.Vector3(p[0],p[2],p[1])),false,'centripetal'),n=Math.round(c.getLength()/5);for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);o.push([p.x,p.z,p.y,r.w]);}return o;});
export const rivAt=(x,z)=>{if(x>-830)return[1e3,0,6];let m=1e9,w=null;for(const r of RW)for(const p of r){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m){m=d;w=p;}}return[Math.sqrt(m),w[2],w[3]];};
// ---- what the canyons are like: [x, z, reach, wall height, where it starts, how wide, pink, white, cones]
const ZN=[[610,-250,260,44,9,40,1,0,.35],[480,-560,190,40,10,42,1,.05,.3],[430,140,170,24,16,46,.15,.1,1],[690,-1060,230,20,46,70,.15,.35,.5],[330,-850,120,50,15,30,.45,.15,.4],[-90,-560,230,46,42,60,.15,.7,.5],[-300,-170,210,26,8,60,0,1,.25],[-340,270,220,34,15,36,.2,.55,.3],[0,40,210,13,26,70,.1,.1,1],[-620,420,190,8,14,60,.1,.3,.3],[-700,720,200,7,18,80,.1,.1,0],[-1050,600,220,48,20,34,.35,.1,.2],[240,-180,170,26,14,50,.35,.3,.7]];
export const zone=(x,z)=>{const o=[14,26,80,.2,.2,.3];let w=.06;for(let k=0;k<6;k++)o[k]*=w;for(const r of ZN){const q=Math.exp(-((x-r[0])**2+(z-r[1])**2)/(r[2]*r[2]));w+=q;for(let k=0;k<6;k++)o[k]+=r[k+3]*q;}for(let k=0;k<6;k++)o[k]/=w;return o;};
const C=24;let N=null;export const glide=[];const HB={x0:-1700,z0:-1750,s:32,nx:104,nz:104};let GB,GD;export const pads=[];
export const side=(x,z,i)=>-(x-RD.x[i])*RD.tz[i]+(z-RD.z[i])*RD.tx[i];
export const under=i=>i>I.u0&&i<I.u1,air=i=>i>I.wo&&i<I.wa,gapAt=i=>i>I.g1&&i<I.l1;
const rS=(x,z)=>Math.hypot(x-SH.x,z-SH.z);export const HOLE=45;
export const roof=i=>i<I.dn+10?11.4:lerp(11.4,16.5,sst(I.dn+10,I.dn+26,i));
const castleH=(x,z)=>{const r=Math.hypot(x-UC.x,z-UC.z);if(r>150)return-1e3;const a=Math.atan2(z-UC.z,x-UC.x),f=1+.08*Math.sin(a*3+1)+.05*Math.sin(a*7);const u=r*f;return u>100?126-(u-100)*.9:u>34?lerp(214,126,Math.pow((u-34)/66,.80)):214+26*Math.sqrt(Math.max(0,1-(u/36)**2));};
export function init(){if(N)return;const M=RD.M,L=[];for(let i=0;i<I.end+26;i++)if(!air(i))L.push(i);
 N=new Map;for(const j of L){if(gapAt(j))continue;const k=fl(RD.x[j]/C)*4099+fl(RD.z[j]/C);if(!N.has(k))N.set(k,[]);N.get(k).push(j);}
 glide.length=0;for(let i=I.wa-190;i<=I.wa-3;i+=3){const g=(I.wa-i)*RD.ds;glide.push([RD.x[i],RD.z[i],RD.y[i]-5.5-Math.min(36,Math.max(0,g-110)*.14)]);}
 const A=[],all=[];for(const i of L){if(i%8||under(i)||i>I.uc+40&&i<I.wa)continue;A.push([RD.x[i],RD.z[i],RD.y[i]-.5]);}for(const i of L)if(i%5===0&&!under(i))all.push([RD.x[i],RD.z[i]]);for(const r of RW)for(let q=0;q<r.length;q+=8){A.push([r[q][0],r[q][1],r[q][2]+5]);all.push([r[q][0],r[q][1]]);}
 for(const p of[[-620,420,126],[-860,800,128],[-800,900,128],[-700,300,118],[-500,300,116],[200,-400,96],[100,-420,92],[800,-300,100],[900,-700,70],[200,-1100,30],[-300,-900,38],[-1500,-1500,66],[0,-1700,62],[700,-1650,62],[1400,-1500,66],[1500,300,120],[1300,1400,140],[0,1400,140],[-1500,1400,140],[-1600,0,90],[0,600,110],[500,600,112],[-100,300,92]])for(let k=0;k<4;k++)A.push(p);
 GB=new Float32Array(HB.nx*HB.nz);GD=new Float32Array(HB.nx*HB.nz);
 for(let j=0;j<HB.nz;j++)for(let i=0;i<HB.nx;i++){const x=HB.x0+i*HB.s,z=HB.z0+j*HB.s;let s=0,w=0,d=1e9;for(const p of A){const e=(p[0]-x)**2+(p[1]-z)**2,q=1/(e+300)**1.7;s+=q*p[2];w+=q;}for(const p of all)d=Math.min(d,(p[0]-x)**2+(p[1]-z)**2);GB[j*HB.nx+i]=s/w;GD[j*HB.nx+i]=Math.sqrt(d);}}
const grid=(G,x,z)=>{const a=clamp((x-HB.x0)/HB.s,1,HB.nx-2.01),b=clamp((z-HB.z0)/HB.s,1,HB.nz-2.01),i=fl(a),j=fl(b),A=bs(a-i),B=bs(b-j);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=G[(j+q-1)*HB.nx+i+p-1]*A[p]*B[q];return h;};
export const far=(x,z)=>grid(GD,x,z);
// stretches of road round a place, nearest first. all: with the ones under the ground
export const passes=(x,z,n=2,all=0)=>{const a=fl(x/C),b=fl(z/C),o=[];for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++){const l=N.get(i*4099+k);if(l)for(const j of l){if(!all&&under(j))continue;const d=(RD.x[j]-x)**2+(RD.z[j]-z)**2;let f=null;for(const p of o)if(Math.abs(p[1]-j)<24){f=p;break;}if(f){if(d<f[0]){f[0]=d;f[1]=j;}}else o.push([d,j]);}}for(const p of o)p[0]=Math.sqrt(p[0]);return o.sort((p,q)=>p[0]-q[0]);};
export const near2=(x,z,r)=>rS(x,z)<HOLE+5+r||passes(x,z).some(([m,j])=>m<I.wid(j)+r);
const pipeAt=i=>I.W[i]>.5;
export const H=(x,z)=>{const Z=zone(x,z),F=far(x,z),ps=passes(x,z);let dm=1e3,S=0,W=0,j0=-1,cp=1e9;
 for(const[m,j]of ps){if(j>I.t0-8&&j<=I.wo){if(m<I.wid(j)+3.5)cp=Math.min(cp,RD.y[j]-1.6);continue;}const b=pipeAt(j);let d=Math.max(0,m-I.wid(j)-(b?1.4:1.2));if(Math.abs(j-I.u1)<14){const u=(x-RD.x[I.u1])*RD.tx[I.u1]+(z-RD.z[I.u1])*RD.tz[I.u1];if(u<0)d=Math.max(d,-u*7);}else if(Math.abs(j-I.u0)<14){const u=(x-RD.x[I.u0])*RD.tx[I.u0]+(z-RD.z[I.u0])*RD.tz[I.u0];if(u>0)d=Math.max(d,u*7);}
  if(d<dm){dm=d;j0=j;}const q=1/(d+.6)**2;W+=q;S+=q*(RD.y[j]+(b?-1.9+3.6*sst(PF.rim-.9,PF.rim+1.2,m):-.5));}
 const D=lerp(dm,Math.max(F-8,0),sst(24,46,Math.min(dm,90)));
 // walls with deep gullies, tents in front of them, a flat top with a few hills
 const wx=x+14*vn(x*.03,z*.03+5),wz=z+14*vn(x*.03+9,z*.03),g1=rg(wx*.021,wz*.021),g2=rg(wx*.052+3,wz*.052),cut=.50*g1+.34*g2+.16*rg(x*.12,z*.12),t=sst(Z[1],Z[1]+Z[2],D+16*(cut-.55)),e=4*t*(1-t);
 let h=grid(GB,x,z)+Z[0]*(t*.72+.28*t*t)-e*Z[0]*.50*(1-cut)*1.15+sst(120,520,F)*(22*vn(x*.004,z*.004+3)+18*rg(x*.0021,z*.0021));
 const cn=Math.max(cone(x/31,z/31)*15,cone(x/19+5,z/19)*9);h+=cn*Z[5]*sst(10,20,D)*(1-.55*t)*sst(300,140,F);
 h+=sst(3,16,D)*(1.3*(vn(x*.11,z*.11)-.5)+.6*(vn(x*.31,z*.31)-.5));
 // flat-topped hill over the rose canyon
 {const r=Math.hypot((x-1010)/1.5,z+470),a=Math.atan2(z+470,x-1010),u=r+18*Math.sin(a*5)+10*Math.sin(a*11);h+=62*sst(215,120,u)+16*sst(112,98,u);}
 h=Math.max(h,castleH(x,z)+3*(rg(x*.06,z*.06)-.5)+4*(rg(x*.021,z*.021)-.5));
 const[rd,wy,rw]=rivAt(x,z);if(rd<40){h=lerp(Math.min(h,wy+1.6),h,sst(rw+2,38,rd));}
 // the hill over the underground city
 {const r=rS(x,z);if(r<140)h=Math.max(h,lerp(h,141.5+(r>62?1.6*(vn(x*.05,z*.05)-.5):0),sst(132,92,r)));}
 const bl=j0<0?1:pipeAt(j0)?30:j0>I.uc&&j0<=I.wo?17:under(j0)?8:Z[2]>55?24:13,tt=clamp(dm/bl,0,1);if(dm<bl)h=lerp(S/W,h,tt*tt*(3-2*tt));
 h=Math.min(h,cp);
 // the last of the flight comes down in the open: the hills keep well below it
 for(const[ax,az,ay]of glide){const d=(x-ax)**2+(z-az)**2;if(d<4900)h=Math.min(h,ay+sst(26,70,Math.sqrt(d))*60);}
 // the roof over the passages: the rock is always thicker than that
 if(x<-740&&z>640)for(const[m,j]of passes(x,z,2,1))if(under(j)&&m<20&&rS(x,z)>HOLE-6){const u=(x-RD.x[I.u1])*RD.tx[I.u1]+(z-RD.z[I.u1])*RD.tz[I.u1],v=(x-RD.x[I.u0])*RD.tx[I.u0]+(z-RD.z[I.u0])*RD.tz[I.u0];if(j>I.dn&&u>-1||j<I.u0+14&&v<1)continue;h=Math.max(h,RD.y[j]+roof(j)+4-Math.max(0,m-13)*.5);}
 for(const p of pads){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+9)h=lerp(h,p[3],sst(p[2]+9,p[2],d)*sst(.2,2.5,dm));}
 // the canyon under the leap
 {const i=(I.g1+I.l1)>>1,dx=x-RD.x[i],dz=z-RD.z[i];if(dx*dx+dz*dz<6400){const u=dx*RD.tx[i]+dz*RD.tz[i],v=side(x,z,i),hw=(I.l1-I.g1)*RD.ds/2;h-=(h-(RD.y[i]-30))*sst(hw+1,hw-3,Math.abs(u+2*Math.sin(v*.13)))*sst(76,40,Math.abs(v));}}
 if(rd<rw+9)h=lerp(Math.min(h,wy-1.3),h,sst(rw-1.5,rw+2.5,rd));return h;};
// where the road goes into the hill and out of it: no ground drawn across the opening
const mouth=(x,z)=>[[I.u0,1],[I.u1,-1]].some(([i,e])=>{const dx=x-RD.x[i],dz=z-RD.z[i],u=(dx*RD.tx[i]+dz*RD.tz[i])*e,v=Math.abs(side(x,z,i));return u>-2.4&&u<9&&v<I.wid(i)+2.6;});
export function land(K,mat){const S=112,mob=Q.mobile;for(let X=-1568;X<1568;X+=S)for(let Z=-1568;Z<1456;Z+=S){const cx=X+S/2,cz=Z+S/2;let cl=0;for(const a of[18,56,94])for(const b of[18,56,94])if(passes(X+a,Z+b,2,1).length)cl=1;const F=far(cx,cz),ca=Math.hypot(cx-UC.x,cz-UC.z)<170,n=cl||ca||Math.hypot(cx-SH.x,cz-SH.z)<140||F<125&&!mob?(mob?28:48):F<190?(mob?18:34):F<420?(mob?9:16):mob?5:8,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];
  const ho=Math.hypot(cx-SH.x,cz-SH.z)<140,mo=[I.u0,I.u1].some(i=>Math.hypot(cx-RD.x[i],cz-RD.z[i])<110);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj],a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?ho||mo?2.5:cl?5:16:0);P[k*3+2]=Z+(cj-1)*s;}
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){if(ho&&rS(X+(i-.5)*s,Z+(j-.5)*s)<HOLE+2.6)continue;if(mo&&mouth(X+(i-.5)*s,Z+(j-.5)*s))continue;const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}if(!ix.length)continue;
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[0,0,0],[0,.95,0,0]);
  {const p=g.attributes.position,c=g.attributes.col,t=g.attributes.mt;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),q=zone(x,z),r=rivAt(x,z);c.setXYZ(i,q[3],q[4],Math.max(sst(85,20,r[0])*sst(r[1]+22,r[1]+7,y),.7*Math.exp(-((x-690)**2+(z+1040)**2)/36000)));t.setXYZW(i,0,.95,r[0]<40?sst(r[2]+7,r[2]+1,r[0]):0,sst(95,150,far(x,z))*(1-q[4]*.6));}}
  g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl||ca?1:0,cube:cl});e.userData.far=mob?2300:4600;K.far.push(e);}}
export const landM=()=>tOBJ({fs:`vec2 p=vW.xz;float px=pxl(vW),d=distance(vW,uCam),ny=n.y,nr=exp(-d*.022),nm=exp(-d*.0045);vec2 q=wallq(vW,n);
 float a0=texture(uNoise,p*.0037).g,a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,a4=texture(uNoise,p*1.7).b;
 float rk=smoothstep(.86,.70,ny+.16*(a2-.5)+.06*(a3-.5)),rw0=max(rk,vC.y*.55);vec3 ro=vec3(.6,.5,.38);if(rw0>.004)ro=tuff(vW,q,vC.x,vC.y,px);
 // dust, dry grass, low scrub; greener where there is water
 vec3 so=mix(mix(vec3(.43,.325,.205),vec3(.58,.46,.315),a1*.5+a2*.5),mix(vec3(.58,.36,.25),vec3(.68,.47,.34),a2),vC.x*.75);so=mix(so,vec3(.72,.65,.53),vC.y*.7);vec3 gr=mix(vec3(.245,.215,.085),vec3(.40,.325,.145),a3*.5+a1*.5);gr=mix(gr,mix(vec3(.085,.130,.028),vec3(.17,.20,.055),a2),clamp(vC.z*1.2,0.,1.));
 float gs=smoothstep(.44,.60,a1*.40+a2*.42+a3*.18+.32*vC.z-.10*vC.y-.05*vC.x);vec3 g=mix(so*(.80+.24*a3+.14*a4),gr*mix(1.,.55+.55*a3+.45*a4,nr),gs*.88);
 if(vM.w>.004){vec3 f=flag(p*.0125+.25*vec2(a1,a0));float t=h12(f.yz),fd=vM.w*smoothstep(.02,.05,f.x),an=6.28*h12(f.zy),rw=dot(p,vec2(cos(an),sin(an))),ln=.5+.5*sin(rw*2.2);vec3 c=t<.30?vec3(.60,.47,.24):t<.52?vec3(.40,.28,.17):t<.72?vec3(.50,.42,.22):t<.86?vec3(.22,.24,.085):g;g=mix(g,c*(.78+.3*a3+.2*a2)*mix(1.,.72+.42*ln,nm),fd*step(t,.86)*.85);}
 {float b=smoothstep(.60,.70,texture(uNoise,p*.19+.3).g*.7+a3*.3)*(1.-smoothstep(.62,.9,vC.y));g=mix(g,vec3(.135,.140,.050)*(.55+.9*a4),b*nm*.65);}
 if(nr>.02){vec3 f=flag(p*1.5);float o=step(.88,h12(f.yz))*smoothstep(.10,.24,f.x)*nr;g=mix(g,vec3(.56,.48,.36)*(.6+.6*h12(f.zy)),o);}
 al=mix(g,ro,rw0);
 {float cr=texture(uNoise,q*vec2(.085,.018)).g;al*=mix(1.,.72+.40*smoothstep(.36,.60,cr),rk*.8);}
 if(vM.z>.004){vec3 f=flag(p*.9);float e=smoothstep(0.,.14,f.x);al=mix(al,mix(vec3(.24,.21,.17),vec3(.56,.52,.45),h12(f.yz))*mix(1.,.45+.6*e,nr),vM.z);}
 float h=(.34*texture(uNoise,q*vec2(.15,.05)).g+.08*texture(uNoise,q*.5).b+.015*texture(uNoise,q*2.1).r)*rk*mix(.5,1.,nr)+(.05*a4+.05*a3)*nr*(1.-rk);n=bmp(n,vW,h);r=.96;`});
export function water(K){const mt=OBJ({fs:`vec2 f=normalize(vC.xy*2.-1.),p=vW.xz;vec2 q=vec2(dot(p,f),dot(p,vec2(-f.y,f.x)));float T=uTime,d=distance(vW,uCam),k=exp(-d*.02),a=texture(uNoise,q*vec2(.03,.09)-vec2(T*.05,0.)).g,b=texture(uNoise,q*vec2(.09,.25)-vec2(T*.12,.3)).b,c=texture(uNoise,q*vec2(.3,.7)-vec2(T*.33,.1)).r;float fo=smoothstep(.62,.78,a*.4+b*.4+c*.2+.08*vC.z*vC.z);al=mix(mix(vec3(.045,.085,.055),vec3(.12,.17,.10),a),vec3(.78,.82,.78),fo*.8);r=mix(.07,.7,fo);n=bmp(normalize(vec3(0.,1.,0.)),vW,(.12*a+.12*b+.05*c)*mix(.35,1.,k));`}),n=5;
 for(const R of RW){const P=[],F=[],ix=[];R.forEach((p,i)=>{const a=R[Math.max(0,i-2)],b=R[Math.min(R.length-1,i+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let k=0;k<n;k++){const u=k/(n-1)*2-1;P.push(p[0]-tz*u*(p[3]+2.5),p[2],p[1]+tx*u*(p[3]+2.5));F.push([tx*.5+.5,tz*.5+.5,Math.abs(u)]);}if(i)for(let k=1;k<n;k++){const q=i*n+k;ix.push(q-n-1,q-1,q-n,q-n,q-1,q);}});
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(ix);g.computeVertexNormals();const f=ix.map(i=>F[i]);g=part(g,[0,0,0],[0,.2,0,0]);const c=g.attributes.col;f.forEach((v,i)=>c.setXYZ(i,...v));g.computeBoundingSphere();const o=K.add(g,mt,{cast:0,cube:0,ro:9});o.userData.far=2600;K.far.push(o);}}
