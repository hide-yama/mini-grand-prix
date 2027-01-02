import * as THREE from 'three';
import {lod} from './lod.js';
import {U,G,Q,mat,gz,img,rng,clamp,lerp,sst} from './core.js';
import {hAt,GND,T,maskAt,cl} from './terrain.js';import {rt} from './sky.js';import {STR,RD} from './road.js';
const V3=THREE.Vector3;
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.a=[];this.ix=[];}
 tube(pts,r,seg,v0){const o=this.p.length/3;let L=0;for(let i=0;i<pts.length;i++){const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];const d=b.clone().sub(a).normalize();const s=new V3(1,0,0);if(Math.abs(d.x)>.9)s.set(0,0,1);const x=s.cross(d).normalize(),y=d.clone().cross(x);if(i)L+=pts[i].distanceTo(pts[i-1]);
   for(let j=0;j<=seg;j++){const t=j/seg*6.28318;const n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));const q=pts[i].clone().addScaledVector(n,r[i]);this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.u.push(j/seg*Math.max(1,Math.round(r[0]*5)),L*.45);this.a.push(-1,.75,v0||0);}}
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<seg;j++){const a=o+i*(seg+1)+j;this.ix.push(a,a+seg+1,a+1,a+1,a+seg+1,a+seg+2);}}
 card(c,dir,up,w,h,ly,N,ao,wind){const x=dir.clone().cross(up).normalize();const o=this.p.length/3;for(const[s,t]of[[-1,0],[1,0],[1,1],[-1,1]]){const q=c.clone().addScaledVector(x,s*w/2).addScaledVector(dir,t*h);this.p.push(q.x,q.y,q.z);const n=N?N(q):up;this.n.push(n.x,n.y,n.z);this.u.push(s*.5+.5,t);this.a.push(ly,ao(q),wind+t*.5);}this.ix.push(o,o+1,o+2,o,o+2,o+3);}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.u),2));g.setAttribute('la',new THREE.BufferAttribute(new Float32Array(this.a),3));g.setIndex(this.ix);return g;}}
const v3=(x,y,z)=>new V3(x,y,z);
function conifer(seed,H,R0,start,k=1){const g=new Geo(),r=rng(seed);const lean=v3((r()-.5)*.5,0,(r()-.5)*.5);const ax=h=>v3(lean.x*Math.sin(h*2.2),h*H,lean.z*Math.sin(h*2.5));
 const pts=[],rs=[];for(let i=0;i<=8;i++){const h=i/8;pts.push(ax(h*.97));rs.push((.30*(1-h)**.9+.02)*(i?1:1.35)*H/18);}g.tube(pts,rs,7);
 const n=Math.round(84*k);let az=r()*6;for(let i=0;i<n;i++){const t=(i+r()*.6)/n;const h=start+(1-start)*t*.985;az+=2.39996+(r()-.5)*.5;const len=(R0*Math.pow(1-t,.72)+.35)*(.72+.45*r())*Math.min(1,.55+t*3.2);const dn=lerp(-.38,.55,t)+(r()-.5)*.22;const d=v3(Math.cos(az),dn,Math.sin(az)).normalize();const o=ax(h);
  if(len>1.2&&k>.9&&i%2===0)g.tube([o,o.clone().addScaledVector(d,len*.55)],[.045,.012],3);
  const m=Math.max(1,Math.round(len/1.05*k));for(let j=0;j<m;j++){const f=(j+.25)/m;const c=o.clone().addScaledVector(d,len*f*.82);const s=(1.55-.45*f)*(k<1?1.45:1)*(.8+.4*r())*(len>1?1:.8);const sd=v3(-d.z,0,d.x).multiplyScalar((r()-.5)*1.1);const dd=d.clone().add(sd).add(v3(0,(r()-.62)*.5,0)).normalize();
   const N=q=>v3(q.x-o.x*.6,(q.y-o.y)*.6+1.3+.6*r(),q.z-o.z*.6).normalize();const ao=q=>clamp(.28+.75*Math.hypot(q.x-o.x,q.z-o.z)/(len+.4),0,1)*lerp(.72,1,t);
   g.card(c,dd,v3((r()-.5)*.8,1,(r()-.5)*.8).normalize(),s*1.0,s*1.12,0,N,ao,.25+t*.5);if(j%2===0||k<1)g.card(c,dd,v3(d.z,.25,-d.x).normalize(),s*.95,s*1.05,0,N,ao,.25+t*.5);}}
 for(let q=0;q<3;q++)g.card(ax(.93),v3((r()-.5)*.3,1,(r()-.5)*.3).normalize(),v3(Math.cos(q*2),.1,Math.sin(q*2)),1.0,1.5,0,()=>v3(0,1,0),()=>1,1);
 return g.geo();}
function broad(seed,H,W,ly,dens=1,trunk=.3,rk=1,cs=1){const g=new Geo(),r=rng(seed);const C=v3(0,H*.63,0);const E=v3(W,H*.42,W);const tips=[];
 const bend=v3((r()-.5)*.9,0,(r()-.5)*.9);const base=[v3(0,-.3,0),v3(bend.x*.3,H*trunk*.5,bend.z*.3),v3(bend.x*.7,H*trunk,bend.z*.7)];g.tube(base,[.34*H/11*rk,.23*H/11*rk,.19*H/11*rk],8);
 const nb=6;for(let i=0;i<nb;i++){const a=i*2.399+r()*.6;const el=.55+.75*r()+(i===nb-1?.6:0);const d=v3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el));const o=base[2].clone().add(v3(0,-r()*H*.06,0));const L=H*(.42+.16*r());const p=[o];let q=o.clone(),dd=d.clone();for(let k=0;k<4;k++){dd.add(v3((r()-.5)*.5,.13,(r()-.5)*.5)).normalize();q=q.clone().addScaledVector(dd,L/4);p.push(q);}
  g.tube(p,[.12,.09,.065,.04,.015].map(v=>v*H/11),5);
  for(let k=1;k<5;k++)for(let s=0;s<3;s++){const o2=p[k];const a2=r()*6.28;const d2=dd.clone().multiplyScalar(.45).add(v3(Math.cos(a2),r()*.7-.1,Math.sin(a2))).normalize();const l2=H*(.10+.13*r());const e=o2.clone().addScaledVector(d2,l2);if(dens>.8)g.tube([o2,e],[.035,.008],3);tips.push([o2,e,d2]);}}
 const N=q=>v3((q.x-C.x)/E.x,(q.y-C.y)/E.y+.25,(q.z-C.z)/E.z).normalize();const ao=q=>{const l=Math.hypot((q.x-C.x)/E.x,(q.y-C.y)/E.y,(q.z-C.z)/E.z);return clamp(.22+.80*l*l,0,1)*clamp(.75+.35*(q.y-C.y)/E.y,.45,1);};
 const put=(c,d)=>{const s=(1.35+.5*r())*H/11*(dens<1?1.45:1)*cs;const t=r()*3.1;const u=v3(Math.cos(t),.5,Math.sin(t)).normalize();g.card(c,d,u,s*.95,s*1.15,ly,N,ao,.4);g.card(c,d,u.clone().cross(d).normalize(),s*.95,s*1.15,ly,N,ao,.4);};
 for(const[o,e,d]of tips)for(let k=0;k<Math.ceil(3*dens);k++){const f=(k+.3)/3;put(o.clone().lerp(e,f),d.clone().add(v3((r()-.5)*1.3,(r()-.35)*1.0,(r()-.5)*1.3)).normalize());}
 return g.geo();}
function bush(seed,ly,h,w){const g=new Geo(),r=rng(seed);for(let i=0;i<26;i++){const a=r()*6.28,R=Math.sqrt(r())*w*.75,c=v3(Math.cos(a)*R,-.08,Math.sin(a)*R);const d=v3(Math.cos(a)*(.25+R),1.05,Math.sin(a)*(.25+R)).normalize();const s=h*(1.05-.45*R/w)*(.75+.5*r());const N=q=>v3(q.x/w,q.y/h+.35,q.z/w).normalize();g.card(c,d,v3(Math.cos(r()*6),.2,Math.sin(r()*6)).normalize(),s*.95,s,ly,N,q=>clamp(.22+.95*q.y/h,0,1),.3);}
 return g.geo();}
const AUT=`if(l>.5){float g=dot(c,vec3(.3,.5,.2));float q=fract(t*7.13+l*.31);vec3 a=q<.42?mix(vec3(2.6,.22,.07),vec3(2.9,.52,.09),t):q<.72?mix(vec3(2.7,.80,.10),vec3(2.5,1.25,.14),t):q<.90?vec3(2.3,1.65,.24):vec3(.95,1.25,.40);c=g*a*(l<2.5?.95:.78);}`;
const SNW=(l,u)=>`{float L_=${l};float h_=h12(floor(${u}*vec2(23.,31.)));float k=L_<-.5?smoothstep(.3,.9,s.n.y)*.5+.08:L_<.5?smoothstep(.30,.95,s.n.y+(h_-.5)*.5)*.92:.93;s.alb=mix(s.alb,vec3(.78,.84,.93)*(.80+.2*h_),k);s.trans*=1.-.7*k;}`;
const LITF=a=>{const f=v=>v.toFixed(1);return `if(uNight>.5){vec2 A=vec2(${f(RD.cfg.lit[0])},${f(RD.cfg.lit[1])}),B=vec2(${f(RD.cfg.lit[2])},${f(RD.cfg.lit[3])});vec2 q=vW.xz-A,e=B-A;float t=clamp(dot(q,e)/dot(e,e),0.,1.);float D=length(q-e*t);c+=${a}*vec3(1.,.72,.46)*.95*smoothstep(.5,.85,uNight)*smoothstep(26.,9.,D)*(.35+.65*abs(sin((q.x*e.x+q.y*e.y)/length(e)*.35)));}`;};
let LEAF_F='';
const TREE_V=`
in vec2 uv2_;in vec3 la;in vec4 iA;in vec4 iB; // xyz scale | rot type tint dist
out vec3 vW,vN;out vec2 vUv;flat out float vL;out float vAo;out float vTi;flat out float vFade;
vec3 windOff(vec3 p,vec3 base,float w,float h){float g=texture(uNoise,base.xz*.004+uTime*.018*uWind.z).r;float a=(.35+g*1.3)*uWind.x;vec3 o=vec3(sin(uTime*1.1+base.x*.3)+.4*sin(uTime*2.3+base.z),0.,cos(uTime*.9+base.z*.3))*a*.010*h;
 o+=vec3(sin(uTime*5.1+p.x*3.1+p.y*2.),sin(uTime*6.3+p.z*3.7)*.6,cos(uTime*4.7+p.z*2.9+p.y))*.028*w*a;return o;}
`;
const LEAF_F_=()=>`uniform sampler2DArray uLeaf;uniform sampler2D uBark,uBarkN;
in vec3 vW,vN;in vec2 vUv;flat in float vL;in float vAo;in float vTi;flat in float vFade;
float lalpha(vec2 uv,float l){vec4 c=texture(uLeaf,vec3(uv,l));vec2 t=uv*768.;float lod=max(0.,.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t)))));return c.a*(1.+lod*.22);}
vec3 ltint(vec3 c,float l,float t){
 if(l<.5)c*=mix(vec3(.30,.46,.36),vec3(.56,.62,.38),t);
 else if(l<1.5)c*=mix(vec3(.46,.62,.36),vec3(.95,.82,.40),t*t);
 else if(l<2.5)c*=mix(vec3(.55,.78,.50),vec3(1.05,1.0,.50),t);
 else c*=mix(vec3(1.0,.42,.22),vec3(1.05,.92,.55),t);
 ${RD.cfg.aut?AUT:''}return c;}
`;
const leafTex=async base=>{const im=await img(base+'tex/leaf.webp');const S=Q.tex>=1024?768:512;const cv=document.createElement('canvas');cv.width=S*2;cv.height=S*4;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,S*2,S*4);const D=new Uint8Array(S*S*4*4);
  for(let l=0;l<4;l++){const d=x.getImageData(0,l*S,S*2,S).data;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=((S-1-j)*S*2+i)*4,b=((S-1-j)*S*2+i+S)*4,o=(l*S*S+j*S+i)*4;D[o]=d[a];D[o+1]=d[a+1];D[o+2]=d[a+2];D[o+3]=d[b];}}
  const lt=new THREE.DataArrayTexture(D,S,S,4);lt.format=THREE.RGBAFormat;lt.colorSpace=THREE.SRGBColorSpace;lt.minFilter=THREE.LinearMipmapLinearFilter;lt.magFilter=THREE.LinearFilter;lt.generateMipmaps=true;lt.anisotropy=4;lt.needsUpdate=true;
  const t2=async(n,s)=>{const i=await img(base+'tex/'+n);const t=new THREE.DataTexture(new Uint8Array(pix(i,512)),512,512,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  const pix=(i,s)=>{const c=document.createElement('canvas');c.width=c.height=s;const q=c.getContext('2d');q.drawImage(i,0,0,s,s);return q.getImageData(0,0,s,s).data;};
  return {uLeaf:{value:lt},uBark:{value:await t2('bark0a.webp',1)},uBarkN:{value:await t2('bark0n.webp')}};};
const treeMat=(lu,uRn,o)=>(LEAF_F=LEAF_F_())&&mat({name:'tree',side:THREE.DoubleSide,uniforms:{...lu,uRn,uMV:{value:0}},defines:o.d,vs:TREE_V.replace('in vec2 uv2_;','')+`uniform float uRn;void main(){float c=cos(iB.x),s=sin(iB.x);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 b=iA.xyz;vec3 p=R*(position*iA.w);p+=windOff(p,b,la.x<0.?0.:la.z,p.y*.12);vW=p+b;vN=R*normal;vUv=uv;vL=la.x;vAo=la.y;vTi=iB.z;vFade=iB.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fpre:LEAF_F,
   fs:`void main(){float dz=ign(gl_FragCoord.xy+5.588*mod(uFrame,16.));if(vFade>0.?dz>vFade:dz<=1.+vFade)discard;
   vec3 v=normalize(uCam-vW);vec3 n=normalize(vN);Surf s;float sh;
   if(vL<-.5){vec3 a=texture(uBark,vUv).rgb;vec3 q=texture(uBarkN,vUv).rgb*2.-1.;vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4);n=normalize(n+t*q.x*1.1+vec3(0.,q.y,0.)*.8);s=Surf(a*mix(vec3(.55,.45,.38),vec3(.75),vTi)*mix(1.,.6,uWet),n,mix(.9,.6,uWet),vec3(.03),.65,0.,0.);}
   else{if(lalpha(vUv,vL)<.42)discard;vec3 a=ltint(texture(uLeaf,vec3(vUv,vL)).rgb,vL,vTi);if(!gl_FrontFacing)n=n;n=normalize(n+(h22(floor(vUv*7.)+vL).xyx-.5)*.55);s=Surf(a*mix(.55,1.,vAo)*(1.-.22*uWet),n,mix(.85,.66,uWet),vec3(.014),vAo*vAo,.42,0.);}
   ${RD.cfg.snow?SNW('vL','vUv'):''}vec3 c=shade(s,vW,v,sh);${RD.cfg.lit?LITF('s.alb'):''}oC=vec4(atmos(c,vW),1.);}`});
export {broad,bush,conifer,Geo,leafTex,LEAF_F_,TREE_V};
// real leafy trees for the little worlds: L=[x,y,z,scale,turn,kind 0-3,tint]
export async function leafKit(base){const lu=await leafTex(base);const m=treeMat(lu,{value:1e6},{});const sp=[broad(5,11,4.6,1),broad(12,9.5,3.9,2),bush(2,2,1.25,1.0),bush(9,1,.95,.9)];
 const grow=L=>{const g=new THREE.Group();sp.forEach((s,k)=>{const l=L.filter(o=>o[5]===k);if(!l.length)return;const q=new THREE.InstancedBufferGeometry();for(const n in s.attributes)q.setAttribute(n,s.attributes[n]);q.setIndex(s.index);const a=new Float32Array(l.length*4),b=new Float32Array(l.length*4);l.forEach((o,i)=>{a.set(o.slice(0,4),i*4);b.set([o[4],k,o[6],1.01],i*4);});q.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));q.setAttribute('iB',new THREE.InstancedBufferAttribute(b,4));q.instanceCount=l.length;const e=new THREE.Mesh(q,m);e.frustumCulled=false;e.userData.cast=false;e.renderOrder=15;g.add(e);});return g;};
 // for a course that plants in its own way (machu_mat.js)
 return Object.assign(grow,{sp,mk:()=>treeMat(lu,{value:1e6},{}),get depth(){return G.common+'layout(location=0) out vec4 oC;\n'+LEAF_F+'void main(){if(vL>-.5&&lalpha(vUv,vL)<.42)discard;oC=vec4(1.);}';}});}
export class Veg{
 async load(base,R){this.R=R;
  const ib=await gz(base+'inst.bin.gz');this.lu=(await leafTex('assets/'));const lu=this.lu;
  // species
  const sp=this.sp=[{g:conifer(3,19,3.0,.17),l:conifer(3,19,3.0,.17,.45),h:20.5,w:8.4},{g:conifer(8,15,3.3,.08),l:conifer(8,15,3.3,.08,.45),h:16.5,w:9},{g:broad(5,11,4.6,1),l:broad(5,11,4.6,1,.34),h:14,w:12.5},{g:broad(12,9.5,3.9,2),l:broad(12,9.5,3.9,2,.34),h:12.4,w:11},{g:broad(21,9,3.4,3,1,.34),l:broad(21,9,3.4,3,.34,.34),h:11.8,w:10},{g:bush(2,2,1.25,1.0),h:1.6,w:2.8},{g:bush(9,1,.95,.9),h:1.3,w:2.6}];
  // instances
  const n=ib.length/8,I=this.I={x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),s:new Float32Array(n),r:new Float32Array(n),t:new Uint8Array(n),c:new Float32Array(n)};this.n=n;const cells=new Map();this.rocks=new Map();
  const clr=RD.clear||[];for(let i=0;i<n;i++){const o=i*8;const X=(ib[o]|ib[o+1]<<8)/15.99-2048,Z=(ib[o+2]|ib[o+3]<<8)/15.99-2048;if(clr.some(c=>(X-c[0])**2+(Z-c[1])**2<c[2]*c[2]))continue;let ty=ib[o+4];const m=ty===0?((ib[o+6]&3)===0?1:0):ty<4?ty+1:ty===4?5:ty===5?6:7;I.x[i]=X;I.z[i]=Z;I.y[i]=hAt(X,Z)-.12;I.s[i]=ib[o+5]/80;I.r[i]=ib[o+6]/255*6.2832;I.t[i]=m;I.c[i]=ib[o+7]/255;const k=((X+2048)>>7)+((Z+2048)>>7)*32;const M=m===7?this.rocks:cells;let a=M.get(k);if(!a)M.set(k,a=[]);a.push(i);}
  this.cells=cells;
  // near mesh material
  const treeM=o=>treeMat(lu,this.uRn,o);
  this.uRn={value:Q.mobile?48:86};const tm=treeM({});
  const inst=(g,max)=>{const q=new THREE.InstancedBufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(g.index);const a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);q.setAttribute('iA',a);q.setAttribute('iB',b);q.instanceCount=0;const m=new THREE.Mesh(q,tm);m.frustumCulled=false;m.userData.cast=false;m.renderOrder=5;return m;};
  this.near=sp.map((s,i)=>[inst(s.g,i<5?260:900),s.l?inst(s.l,900):null]);this.grp=new THREE.Group();for(const a of this.near)for(const m of a)if(m)this.grp.add(m);
  this.bake(R,treeM);this.impostors();this.rock();this.gt=[];if(!RD.cfg.snow)this.grass();return this.grp;}
 bake(R,treeM){ // impostor atlas: 8 views per species, albedo+alpha and normal+ao
  const CW=Q.tex>=1024?192:128,CH=CW===192?256:160,sp=this.sp,NV=8;const T_=new THREE.WebGLRenderTarget(CW*NV,CH*sp.length,{count:2,type:THREE.UnsignedByteType,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:true});this.atlas=T_;
  const bm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...U,...this.lu},vertexShader:G.common+`in vec3 la;out vec3 vN;out vec2 vUv;flat out float vL;out float vAo;out vec3 vP;void main(){vUv=uv;vL=la.x;vAo=la.y;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:G.common+LEAF_F.replace('in vec3 vW,vN;','in vec3 vN,vP;').replace('in float vTi;flat in float vFade;','')+`uniform vec3 uRt,uFw;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec3 a;float ao=vAo;if(vL<-.5){a=texture(uBark,vUv).rgb*vec3(.65,.56,.50);ao=.5;}else{if(lalpha(vUv,vL)<.40)discard;a=texture(uLeaf,vec3(vUv,vL)).rgb;}vec3 n=normalize(vN);o0=vec4(sqrt(a),1.);o1=vec4(vec3(dot(n,uRt),n.y,dot(n,uFw))*.5+.5,vL<-.5?.02:ao);}`});
  bm.uniforms.uRt={value:new V3};bm.uniforms.uFw={value:new V3};const s=new THREE.Scene(),me=new THREE.Mesh(sp[0].g,bm);me.frustumCulled=false;s.add(me);const cam=new THREE.OrthographicCamera();
  T_.scissorTest=true;const cc=R.getClearColor(new THREE.Color),ca=R.getClearAlpha();R.setClearColor(0x3a4a20,0);
  sp.forEach((q,j)=>{me.geometry=q.g;for(let i=0;i<NV;i++){const a=i/NV*6.28318;const fw=new V3(Math.cos(a),0,Math.sin(a)),rt_=new V3(fw.z,0,-fw.x).multiplyScalar(-1);cam.left=-q.w/2;cam.right=q.w/2;cam.bottom=-.02*q.h;cam.top=q.h*.98;cam.near=.1;cam.far=80;cam.position.copy(fw).multiplyScalar(40);cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();bm.uniforms.uRt.value.setFromMatrixColumn(cam.matrixWorld,0);bm.uniforms.uFw.value.copy(fw);
    T_.viewport.set(i*CW,j*CH,CW,CH);T_.scissor.set(i*CW,j*CH,CW,CH);R.setRenderTarget(T_);R.clear(true,true,false);R.render(s,cam);}});R.setClearColor(cc,ca);R.setRenderTarget(null);}
 impostors(){const sp=this.sp;const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g0.setIndex([0,1,2,0,2,3]);
  const m=mat({name:'imp',side:THREE.DoubleSide,uniforms:{uI0:{value:this.atlas.textures[0]},uI1:{value:this.atlas.textures[1]},uDim:{value:sp.map(s=>new THREE.Vector2(s.w,s.h))},uRn:this.uRn},defines:{NS:sp.length},
   vs:`in vec4 iA,iB;out vec3 vW;out vec2 vUv;out vec2 vUv2;flat out float vMix,vTy,vTi,vD;flat out vec3 vR,vF;uniform vec2 uDim[NS];uniform float uRn;
   void main(){int t=int(iB.y+.5);vec3 b=iA.xyz;vec2 dm=uDim[t]*iA.w;
   #ifdef DEPTH
   vec3 f=vec3(viewMatrix[0][2],0.,viewMatrix[2][2]);float D=distance(b,uCam);
   #else
   vec3 f=uCam-b;float D=length(f);f.y=0.;
   #endif
   f=normalize(f+1e-5);vec3 r=vec3(f.z,0.,-f.x);float a=atan(f.z,f.x)-(-iB.x);a=mod(a/6.28318*8.,8.);float k=floor(a);vMix=a-k;
   vec2 c=position.xy;float rn=t>4?uRn*.45:uRn;bool kill=t>4&&D>rn*4.5;
   #ifndef DEPTH
   kill=kill||D<rn*.86;
   #endif
   vec3 p=b+r*c.x*dm.x+vec3(0.,(c.y-.02)*dm.y,0.);
   #ifdef DEPTH
   float tl=1.;
   #else
   // lean cards towards high cameras
   float hh=clamp((uCam.y-b.y-dm.y*.5)/max(D,1.),-.2,.75);p+=-f*(c.y-.35)*dm.y*hh*.6*-1.*0.;
   #endif
   vW=p;vR=r;vF=f;vTy=float(t);vTi=iB.z;vD=D;vUv=vec2((k+c.x+.5)/8.,(float(t)+c.y)/float(NS));vUv2=vec2((mod(k+1.,8.)+c.x+.5)/8.,vUv.y);
   gl_Position=kill?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fpre:LEAF_F.replace('in vec3 vW,vN;in vec2 vUv;flat in float vL;in float vAo;in float vTi;flat in float vFade;','in vec3 vW;in vec2 vUv,vUv2;flat in float vMix,vTy,vTi,vD;flat in vec3 vR,vF;')+`uniform sampler2D uI0,uI1;uniform float uRn;`,
   fs:`void main(){float dz=ign(gl_FragCoord.xy+5.588*mod(uFrame,16.));float rn=vTy>4.5?uRn*.45:uRn;float fd=smoothstep(rn*.86,rn,vD);if(dz<=1.-fd)discard;if(vTy>4.5&&dz<smoothstep(rn*3.6,rn*4.4,vD))discard;
   vec2 q=dz<vMix?vUv2:vUv;vec4 a=texture(uI0,q);vec2 t=vUv*vec2(textureSize(uI0,0));float lod=max(0.,.5*log2(dot(dFdx(t),dFdx(t))+dot(dFdy(t),dFdy(t))));if(a.a*(1.+min(lod,3.)*.10)<mix(.45,.26+.50*fract(dz*7.31+h12(gl_FragCoord.xy)),smoothstep(.6,2.2,lod)))discard;a.rgb/=max(a.a,.02);
   vec4 b=texture(uI1,q);b/=max(a.a,.02);vec3 n=normalize(b.xyz*2.-1.);n=normalize(vR*n.x+vec3(0.,1.,0.)*n.y+vF*n.z);vec3 al=a.rgb*a.rgb;float ly=vTy<1.5?0.:vTy<2.5?1.:vTy<3.5?2.:vTy<4.5?3.:vTy<5.5?2.:1.;bool bk=b.a<.06;if(!bk)al=ltint(al,ly,vTi);
   float ao=b.a;Surf s=Surf(al*mix(.55,1.,ao),n,.88,vec3(.012),bk?.6:ao*ao,bk?0.:${RD.cfg.aut?'.42':'.75'},0.);${RD.cfg.snow?SNW('(bk?-1.:ly)','vUv'):''}float sh;vec3 v=normalize(uCam-vW);vec3 c=shade(s,vW+vF*1.2,v,sh);${RD.cfg.lit?LITF('s.alb'):''}oC=vec4(atmos(c,vW),1.);}`,
   dpre:`in vec2 vUv;flat in float vTy;uniform sampler2D uI0;`,dfs:`void main(){vec4 a=texture(uI0,vUv);if(a.a<.45)discard;oC=vec4(1.);}`});
  const I=this.I;this.chunks=[];const big=new Map();for(const[k,a]of this.cells){const X=k%32>>1,Z=(k/32|0)>>1,q=X+Z*16;let b=big.get(q);if(!b)big.set(q,b=[]);for(const i of a)b.push(i);}
  for(const[,a]of big)for(const small of[0,1]){const l=a.filter(i=>(I.t[i]>4)==!!small);if(!l.length)continue;const A=new Float32Array(l.length*4),B=new Float32Array(l.length*4);const bb=new THREE.Box3;l.forEach((i,k)=>{A.set([I.x[i],I.y[i],I.z[i],I.s[i]],k*4);B.set([I.r[i],I.t[i],I.c[i],0],k*4);bb.expandByPoint(new V3(I.x[i],I.y[i]-1,I.z[i]));bb.expandByPoint(new V3(I.x[i],I.y[i]+20*I.s[i],I.z[i]));});
   const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',g0.attributes.position);g.setIndex(g0.index);g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=l.length;g.boundingSphere=bb.getBoundingSphere(new THREE.Sphere);const me=new THREE.Mesh(g,m);me.renderOrder=8;me.userData.cast=true;if(!small)me.layers.enable(1);else me.userData.casc=[1,1,0];me.userData.small=small;this.grp.add(me);this.chunks.push(me);}}
 rock(){const g=new THREE.IcosahedronGeometry(1,Q.mobile?2:3);const p=g.attributes.position;const r=rng(4);const ns=[...Array(9)].map(()=>new V3(r()-.5,r()-.5,r()-.5).normalize());const v=new V3;const seen={};for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let d=1;for(const q of ns){const t=v.dot(q);if(t>.52)d=Math.min(d,.52/t+.06);}d*=1+.06*Math.sin(v.x*9+v.y*7)*Math.sin(v.z*8);v.multiplyScalar(d);v.y*=.72;p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();
  const n=p.count;g.setAttribute('col',new THREE.BufferAttribute(new Float32Array(n*3).fill(.9),3));const mt=new Float32Array(n*4);for(let i=0;i<n;i++){mt[i*4+1]=.85;mt[i*4+2]=3;}g.setAttribute('mt',new THREE.BufferAttribute(mt,4));
  const m=STR({defines:{INST:1}});const I=this.I;for(const[,a]of this.rocks){const A=new Float32Array(a.length*4),B=new Float32Array(a.length*4);const bb=new THREE.Box3;a.forEach((i,k)=>{A.set([I.x[i],I.y[i]+.1,I.z[i],I.r[i]],k*4);B.set([(I.c[i]-.5)*.5,(I.r[i]/6.28-.5)*.5,.6+.5*I.c[i],I.s[i]],k*4);bb.expandByPoint(new V3(I.x[i],I.y[i],I.z[i]));});
   const q=new THREE.InstancedBufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setAttribute('iPos',new THREE.InstancedBufferAttribute(A,4));q.setAttribute('iRot',new THREE.InstancedBufferAttribute(B,4));q.instanceCount=a.length;q.boundingSphere=bb.getBoundingSphere(new THREE.Sphere);q.boundingSphere.radius+=3;const me=new THREE.Mesh(q,m);me.userData.cast=true;me.userData.casc=[1,1,0];me.userData.rock=1;this.grp.add(me);lod(me);this.chunks.push(me);}}
 grass(){ // camera-centred tiles, each blade clump is placed in the vertex shader
  const mk=(bl,seg,seed,w)=>{const p=[],e=[],ix=[];const r=rng(seed);for(let b=0;b<bl;b++){const a=r()*6.28,R=Math.sqrt(r())*.24,h=.6+.55*r(),bd=.25+.55*r(),wa=a+(r()-.5)*1.8;const o=p.length/3;for(let i=0;i<=seg;i++){const t=i/seg;for(const s of i===seg?[0]:[-1,1]){p.push(Math.cos(a)*R,t*h,Math.sin(a)*R);e.push(s*w*(1-t*t*.85),wa,bd*t*t,t);}}for(let i=0;i<seg-1;i++){const k=o+i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2);}const k=o+(seg-1)*2;ix.push(k,k+1,k+2);}
   const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('gb',new THREE.BufferAttribute(new Float32Array(e),4));g.setIndex(ix);return g;};
  const m=(sp,rad,near,wide)=>mat({name:'grass',side:THREE.DoubleSide,uniforms:{uTile:{value:new THREE.Vector2},uGr:{value:new THREE.Vector4(sp,rad,near,wide)}},vs:G.terrain+`in vec4 gb;in vec2 iG;uniform vec2 uTile;uniform vec4 uGr;out vec3 vW,vN;out vec3 vC;out float vT;
   void main(){vec2 id=uTile+iG;vec2 r=h22(id*1.37+.5),r2=h22(id*2.11+9.);vec2 p=(id+r)*uGr.x;float D=distance(p,uCam.xz);vec2 mu=(p+2048.)/4096.;vec4 k=textureLod(uM,mu,0.);float rd=k.b*63.75;float h=hAt(p);
    float n1=textureLod(uNoise,p*.0031,0.).r,n2=textureLod(uNoise,p*.021,0.).g,n3=textureLod(uNoise,p*.11,0.).b;vec2 nx=k.xy*2.-1.;float ny=sqrt(max(1.-dot(nx,nx),.01));vec2 sg=vec2(hAt(p+vec2(4.,0.)),hAt(p+vec2(0.,4.)))-vec2(h);ny*=1.-.5*smoothstep(1.5,2.4,length(sg));
    float alt=smoothstep(105.,150.,h)*(1.-smoothstep(.15,.5,k.a));float den=smoothstep(6.0,7.6,rd+(n3-.5)*1.4)*smoothstep(.68,.80,ny)*smoothstep(2.6,4.4,h)*${RD.cfg.town?'smoothstep(.15,.5,k.a)*':''}mix(1.,.30,smoothstep(.3,.8,k.a))*mix(.5,1.,smoothstep(.30,.55,n2+.2*alt));
    float fade=1.-smoothstep(uGr.y*.70,uGr.y,D+r2.x*uGr.y*.15);float fin=smoothstep(uGr.z*.85,uGr.z,D+r2.y*2.);float on=step(r2.x*.999,den)*step(.02,fade)*step(.02,fin);
    float hg=mix(.26,.62,n2*n2+.25*r2.y)*mix(1.,.62,smoothstep(12.,7.,rd))*(1.+alt*(.55+.9*step(.62,r2.y)))*mix(.55,1.,fade)*fin;
    float a=gb.y+r.x*6.283;float c=cos(r.y*6.283),s=sin(r.y*6.283);vec3 b=vec3(position.x*c-position.z*s,position.y*hg,position.x*s+position.z*c);b.xz*=1.+hg*.5;vec2 d=vec2(cos(a),sin(a));vec2 sd=vec2(-d.y,d.x);
    float gu=textureLod(uNoise,p*.006-uWind.xy*uTime*.022*uWind.z,0.).r;float wv=(gu-.32)*1.5+.22*sin(uTime*3.1+p.x*1.7+p.y*1.3);float bd=gb.z*hg*1.1;
    b.xz+=d*bd+normalize(vec2(1.,.35))*wv*uWind.x*gb.w*gb.w*hg*.55;b.y-=bd*bd*.45/max(hg,.1);b.xz+=sd*gb.x*uGr.w*(1.+alt*.3);
    vec3 wp=vec3(p.x,h-.02,p.y)+b;vec3 vv=normalize(uCam-wp);vN=normalize(vec3(nx.x,ny,nx.y)+vec3(d.x,0.,d.y)*.35+vec3(sd.x,0.,sd.y)*sign(gb.x)*.45);
    vec3 lush=mix(vec3(.050,.098,.018),vec3(.105,.155,.030),r2.x),dry=mix(vec3(.21,.175,.070),vec3(.30,.25,.11),r2.y);float dr=clamp(smoothstep(.34,.70,n1*.6+n2*.4)+alt*.75+(r.x-.5)*.35,0.,1.);vC=mix(lush,dry,dr);vC=mix(vC*vec3(.45,.5,.4),vC*1.25,gb.w);
    float pl=alt*step(.62,r2.y)*smoothstep(.72,.95,gb.w);vC=mix(vC,vec3(.62,.55,.44),pl);b*=1.;vT=gb.w;vW=wp;gl_Position=on<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fpre:`in vec3 vW,vN,vC;in float vT;`,fs:`void main(){vec3 n=normalize(vN);vec3 v=normalize(uCam-vW);Surf s=Surf(vC*mix(1.,.75,uWet),n,mix(.62,.35,uWet),vec3(.03),.25+.75*vT,.9,0.);float sh;vec3 c=shade(s,vW,v,sh);oC=vec4(atmos(c,vW),1.);}`});
  this.gt=[];const add=(sp,rad,near,g,nt,wide)=>{const mm=m(sp,rad,near,wide);const per=Math.ceil(rad*2/nt/sp);const ig=new Float32Array(per*per*2);for(let j=0;j<per;j++)for(let i=0;i<per;i++){ig[(j*per+i)*2]=i;ig[(j*per+i)*2+1]=j;}g.setAttribute('iG',new THREE.InstancedBufferAttribute(ig,2));g.instanceCount=per*per;const S=per*sp;
   for(let j=0;j<=nt;j++)for(let i=0;i<=nt;i++){const u={...mm.uniforms,uTile:{value:new THREE.Vector2}};const me=new THREE.Mesh(g.clone(),cl(mm,u));me.geometry.instanceCount=per*per;me.geometry.boundingSphere=new THREE.Sphere(new V3,S*.75+3);me.userData.cast=false;me.renderOrder=6;this.grp.add(me);this.gt.push({me,u,i:i-nt/2,j:j-nt/2,S,per,sp,rad});}};
  const k=Math.sqrt(Q.grass);add(.30/k,20,0,mk(5,4,3,.0085),6,1);add(.62/k,Q.mobile?48:78,17,mk(5,2,4,.0085),8,2.5);}
 update(cam,fr){const I=this.I,p=cam.position,rn=this.uRn.value,x0=(p.x+2048)/128,z0=(p.z+2048)/128;
  this.f=this.f||new THREE.Frustum;this.f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const pl=this.f.planes;
  const cnt=this.near.map(()=>[0,0]);const r2=rn*rn,R=Math.ceil(rn/128);
  for(let cz=Math.floor(z0)-R;cz<=z0+R;cz++)for(let cx=Math.floor(x0)-R;cx<=x0+R;cx++){const a=this.cells.get(cx+cz*32);if(!a||cx<0||cx>31)continue;for(const i of a){const dx=I.x[i]-p.x,dz=I.z[i]-p.z,dy=I.y[i]-p.y;const d2=dx*dx+dz*dz+dy*dy;const t=I.t[i];const lim=t>4?rn*.45:rn;if(d2>lim*lim)continue;const s=I.s[i],h=this.sp[t].h*s*.5,rad=h*1.25;let vis=true;for(let k=0;k<4;k++){const q=pl[k];if(q.normal.x*I.x[i]+q.normal.y*(I.y[i]+h)+q.normal.z*I.z[i]+q.constant<-rad){vis=false;break;}}if(!vis)continue;
    const d=Math.sqrt(d2);const L=t<5&&d>rn*.38?1:0;const m=this.near[t][L];const n=cnt[t][L];const A=m.geometry.attributes.iA.array;if(n*4>=A.length)continue;const B=m.geometry.attributes.iB.array;A[n*4]=I.x[i];A[n*4+1]=I.y[i];A[n*4+2]=I.z[i];A[n*4+3]=s;B[n*4]=I.r[i];B[n*4+1]=t;B[n*4+2]=I.c[i];B[n*4+3]=1-sst(lim*.86,lim,d)+1e-4;cnt[t][L]++;}}
  this.near.forEach((a,t)=>a.forEach((m,L)=>{if(!m)return;const g=m.geometry,n=cnt[t][L];g.instanceCount=n;m.visible=n>0;if(n){for(const k of['iA','iB']){const q=g.attributes[k];q.clearUpdateRanges();q.addUpdateRange(0,n*4);q.needsUpdate=true;}}}));
  for(const c of this.chunks){const s=c.geometry.boundingSphere;const d=s.center.distanceTo(p)-s.radius;c.visible=d<(c.userData.small?rn*2.2:c.userData.rock?260:Q.mobile?1500:3200);}
  for(const t of this.gt){const tx=Math.floor(p.x/t.S)+t.i,tz=Math.floor(p.z/t.S)+t.j;t.u.uTile.value.set(tx*t.per,tz*t.per);const X=(tx+.5)*t.S,Z=(tz+.5)*t.S;const b=t.me.geometry.boundingSphere;b.center.set(X,hAt(X,Z),Z);const d=Math.hypot(X-p.x,Z-p.z)-t.S*.71;t.me.visible=d<t.rad&&maskAt(X,Z,0)>=0;}}
}
