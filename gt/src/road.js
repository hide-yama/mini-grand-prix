import * as THREE from 'three';
import {U,G,Q,mat,LAY,rng,clamp,lerp,sst} from './core.js';
import {hAt,GND,T as TT} from './terrain.js';
export const RD={cfg:{}};const HW=4.8;
export async function loadRoad(base){setRoad(await(await fetch(base+'road.json')).json());}
export function setRoad(j,o={}){Object.assign(RD,{isPipe:()=>false,latA:9.2},o);const M=j.M,p=j.p;Object.assign(RD,{M,L:j.L,ds:j.L/M,E:j.E||0,SX:1+(j.E||0)/HW,HW:HW+(j.E||0),Ea:Float32Array.from({length:M},(_,i)=>j.e?j.e[i]:j.E||0),jk:j.map||null,fl:j.flags,bridge:j.bridge,tunnel:j.tunnel,gapi:j.gaps||[]});
 const F=()=>new Float32Array(M);const x=F(),z=F(),y=F(),tx=F(),tz=F(),k=F(),bk=F(),gr=F();
 for(let i=0;i<M;i++){x[i]=p[i*3];z[i]=p[i*3+1];y[i]=p[i*3+2];}
 const w=i=>(i%M+M)%M;RD.w=w;setMap(j.M0||M,j.ds0||j.L/M);
 for(let i=0;i<M;i++){const a=w(i-1),b=w(i+1),dx=x[b]-x[a],dz=z[b]-z[a],l=Math.hypot(dx,dz);tx[i]=dx/l;tz[i]=dz/l;gr[i]=(y[b]-y[a])/l;}
 for(let i=0;i<M;i++){const a=w(i-1),b=w(i+1);k[i]=(tx[a]*tz[b]-tz[a]*tx[b])/(2*RD.ds);}
 const sm=(a,n,it=2)=>{for(let q=0;q<it;q++){const o=Float32Array.from(a);let s=0;for(let i=-n;i<=n;i++)s+=o[w(i)];for(let i=0;i<M;i++){a[i]=s/(2*n+1);s+=o[w(i+n+1)]-o[w(i-n)];}}return a;};RD.sm=sm;
 sm(k,3);for(let i=0;i<M;i++)bk[i]=clamp(k[i]*4.2,-.065,.065);sm(bk,10);
 // positive k = turning right (towards +lat). lat>0 is the right-hand side.
 Object.assign(RD,{x,z,y,tx,tz,k,bk,gr});
 // racing line by relaxation
 const rl=F();for(let q=0;q<1500;q++){for(let i=0;i<M;i+=1){const s=6;const a=w(i-s),b=w(i+s);const ax=x[a]-tz[a]*rl[a],az=z[a]+tx[a]*rl[a],bx=x[b]-tz[b]*rl[b],bz=z[b]+tx[b]*rl[b];const mx=(ax+bx)/2-x[i],mz=(az+bz)/2-z[i];const t=-mx*tz[i]+mz*tx[i];const lim=HW+RD.Ea[i]-1.35;rl[i]+=(clamp(t,-lim,lim)-rl[i])*.6;}}
 sm(rl,4);RD.rl=rl;const rk=F();for(let i=0;i<M;i++){const a=w(i-4),b=w(i+4);const P=q=>[x[q]-tz[q]*rl[q],z[q]+tx[q]*rl[q]];const A=P(a),B=P(i),C=P(b);const h1=Math.atan2(B[1]-A[1],B[0]-A[0]);let d=Math.atan2(C[1]-B[1],C[0]-B[0])-h1;d=Math.atan2(Math.sin(d),Math.cos(d));rk[i]=d/(4*RD.ds);}RD.rk=sm(rk,3);
 {const v=new Float32Array(M);for(let i=0;i<M;i++)v[i]=Math.min(62,Math.sqrt(RD.latA/Math.max(Math.abs(RD.rk[i]),1e-4)));for(let q=0;q<2;q++)for(let i=M-1;i>=0;i--){const n=w(i+1);v[i]=Math.min(v[i],Math.sqrt(v[n]*v[n]+2*7.5*RD.ds));}RD.vmaxB=v;}
 }
// query: nearest centre-line sample with sub-sample precision
export function query(px,pz,hint,o){const {M,x,z,tx,tz,y,bk,gr,w,ds}=RD;let b=-1,bd=1e18;
 if(hint==null||hint<0){for(let i=0;i<M;i+=4){const d=(x[i]-px)**2+(z[i]-pz)**2;if(d<bd){bd=d;b=i;}}hint=b;}
 b=hint;bd=1e18;for(let q=-9;q<=9;q++){const i=w(hint+q),d=(x[i]-px)**2+(z[i]-pz)**2;if(d<bd){bd=d;b=i;}}
 let al=(px-x[b])*tx[b]+(pz-z[b])*tz[b];let i=b;if(al<0){i=w(b-1);al=(px-x[i])*tx[i]+(pz-z[i])*tz[i];}
 const f=clamp(al/ds,0,1),n=w(i+1);let ax=lerp(tx[i],tx[n],f),az=lerp(tz[i],tz[n],f);const l=Math.hypot(ax,az);ax/=l;az/=l;
 const cx=lerp(x[i],x[n],f),cz=lerp(z[i],z[n],f);o.i=b;o.f=f;o.i0=i;o.s=(i+f)*ds;o.lat=-(px-cx)*az+(pz-cz)*ax;o.tx=ax;o.tz=az;o.bk=lerp(bk[i],bk[n],f);
 const f2=f*f,f3=f2*f,p=w(i-1),q=w(i+2);o.yc=.5*((2*y[i])+(-y[p]+y[n])*f+(2*y[p]-5*y[i]+4*y[n]-y[q])*f2+(-y[p]+3*y[i]-3*y[n]+y[q])*f3);
 o.gr=lerp(gr[i],gr[n],f);o.fl=RD.fl[b];return o;}
export function groundAt(px,pz,q){const HW=4.8+RD.Ea[RD.w(q.i)]; // height & normal under a wheel
 if(RD.gnd)return RD.gnd(px,pz,q);
 const a=Math.abs(q.lat);const yr=q.yc-clamp(q.lat,-HW-1,HW+1)*q.bk*-1*-1;
 let h=yr;if(a>HW+.5&&q.fl!==1){const t=sst(HW+.5,HW+3.8,a);const g=hAt(px,pz);h=lerp(yr-.08,g,t);}
 return h;}
class B{constructor(at){this.at=at;this.d={};for(const k in at)this.d[k]=[];this.ix=[];this.n=0;}
 v(o){for(const k in this.at)this.d[k].push(...(Array.isArray(o[k])?o[k]:[o[k]??0]));return this.n++;}
 geo(){const g=new THREE.BufferGeometry();for(const k in this.at)g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(this.d[k]),this.at[k]));g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.ix),1));g.computeBoundingSphere();return g;}}
// RD.P: real metres. P / RD.PV: written for the standard 9.6 m road; on a wide one the lanes stretch and everything beside the road moves out by RD.E
const PR=(i,lat,up,fw=0)=>{const {x,z,y,tx,tz,bk,w}=RD;if(i%1){const a=Math.floor(i),f=i-a,A=PR(a,lat,up,fw),B=PR(a+1,lat,up,fw);return[lerp(A[0],B[0],f),lerp(A[1],B[1],f),lerp(A[2],B[2],f)];}i=w(i);const c=HW+RD.Ea[i]+1;return[x[i]-tz[i]*lat+tx[i]*fw,y[i]-clamp(lat,-c,c)*bk[i]+up,z[i]+tx[i]*lat+tz[i]*fw];};
export const wl=(l,i)=>{const E=RD.Ea[RD.w(Math.round(i))];return !E?l:Math.abs(l)<=HW?l*(1+E/HW):l+Math.sign(l)*E;};
const P=(i,lat,up,fw=0)=>PR(i,wl(lat,i),up,fw);
RD.P=PR;RD.PV=P;RD.sx=i=>1+RD.Ea[RD.w(i)]/HW;
// Scenery modules were written for the first shape of their course. RO shows them the road with its old numbering:
// J(old sample) -> place on the new road, K(new sample) -> old sample. Without a map both are the same thing
const wl_=(a,b,M0,M1)=>i=>{const t=Math.floor(i/M0),u=i-t*M0;let q=1;while(q<a.length-1&&a[q]<u)q++;return t*M1+b[q-1]+(b[q]-b[q-1])*(u-a[q-1])/Math.max(a[q]-a[q-1],1e-9);};
let oc={};
export function setMap(M0,ds0){oc={};const j=RD.jk;RD.M0=M0;RD.ds0=ds0;if(!j){RD.J=RD.K=null;return;}RD.J=wl_(j[0],j[1],M0,RD.M);RD.K=wl_(j[1],j[0],RD.M,M0);RD.cfg=wrapCfg(RD.cfg);}
const AR=['x','z','y','tx','tz','k','bk','gr','rl'];
const old=p=>{const R=RD,J=R.J,M0=R.M0;
 if(AR.includes(p)){const A=R[p],o=new Float32Array(M0);for(let i=0;i<M0;i++){const j=J(i),a=Math.floor(j),f=j-a;o[i]=lerp(A[R.w(a)],A[R.w(a+1)],f);}return o;}
 if(p==='fl')return Uint8Array.from({length:M0},(_,i)=>R.fl[R.w(Math.round(J(i)))]);
 if(p==='side')return R.side&&R.side.map(s=>({sd:s.sd,dr:Array.from({length:M0},(_,i)=>s.dr[R.w(Math.round(J(i)))]),cu:Array.from({length:M0},(_,i)=>s.cu[R.w(Math.round(J(i)))])}));
 if(p==='gapi')return R.gapi.map(g=>g.map(i=>Math.round(R.K(i))));
 if(p==='tunnel'||p==='bridge')return R[p]&&R[p].map(i=>Math.round(R.K(i)));
 if(p==='tools')return{...R.tools,sweep:(...a)=>{R.SJ=J;R.tools.sweep(...a);R.SJ=null;}};};
const wrapCfg=C=>{if(!RD.J||C._w)return C;const o=Object.create(C),g=(f,get)=>Object.defineProperty(o,f,{get});o._w=1;
 for(const f of['tight','norail','evi','wide','air'])g(f,()=>C[f]&&(i=>C[f](Math.round(RD.K(i)))));g('lampK',()=>C.lampK&&(s=>C.lampK(RD.K(s/RD.ds)*RD.ds0)));
 for(const f of['signs','spect'])g(f,()=>C[f]&&C[f].map(a=>[Math.round(RD.J(a[0])),...a.slice(1)]));g('menu',()=>Math.round(RD.J(C.menu||0)));return o;};
export const RO=new Proxy(RD,{get(R,p){if(!R.J)return p==='P'?R.PV:R[p];
  if(p==='M')return R.M0;if(p==='L')return R.M0*R.ds0;if(p==='ds')return R.ds0;if(p==='w')return i=>(i%R.M0+R.M0)%R.M0;
  if(p==='P')return(i,l,u,f)=>R.PV(R.J(i),l,u,f);if(p==='Ea')return Float32Array.from({length:R.M0},(_,i)=>R.Ea[R.w(Math.round(R.J(i)))]);
  if(AR.includes(p)||['fl','side','gapi','tunnel','bridge','tools'].includes(p))return oc[p]||(oc[p]=old(p));return R[p];},
 set(R,p,v){if(R.J){if(p==='cfg')v=wrapCfg(v);if(p==='gaps')v=v.map(g=>({...g,a:Math.round(R.J(g.a+1))-1,b:Math.round(R.J(g.b))}));}R[p]=v;return true;}});
// a car's place in the old numbering, and back: metres along the old road -> metres along the new one
export const qo=q=>RD.K?RD.K(q.i+(q.f||0)):q.i,sn=s=>RD.J?RD.J(s/RD.ds0)*RD.ds:s;
const SNOWS=`if(vM.w==0.&&vM.x<.5){float q=smoothstep(.55,.82,normalize(vN).y*sign(dot(normalize(vN),v)*0.+1.)+(g1-.5)*.35);al=mix(al,vec3(.80,.85,.92),q);r=mix(r,.8,q);dn*=1.-q;float hz=smoothstep(.62,.80,g2*.5+g1*.5);al=mix(al,vec3(.76,.82,.90),hz*.35);}`;
export const STR=(o={})=>mat({name:'struct',side:THREE.DoubleSide,vs:`in vec3 col;in vec4 mt;out vec3 vW,vN,vC;out vec4 vM;out vec3 vL;
  #ifdef INST
  in vec4 iPos;in vec4 iRot;
  #endif
  void main(){vec3 p=position,n=normal;vL=position;vC=col;
  #ifdef INST
  p*=iRot.w;float c=cos(iPos.w),s=sin(iPos.w);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);p=R*p;n=R*n;p.y+=dot(p.xz,iRot.xy);p+=iPos.xyz;if(iRot.z>=0.)vC*=iRot.z;
  #endif
  vW=p;vN=n;vM=mt;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,uniforms:{uGA:U.uGA,uGN:U.uGN},
 fpre:GND+`in vec3 vW,vN,vC,vL;in vec4 vM;`, // mt: metal, rough, texture-kind(0 none 1 concrete 2 rust/galv 3 rock), emissive/indoor(neg)
 fs:`void main(){vec3 n=normalize(vN);vec3 v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;vec3 al=vC;float r=vM.y;float k=vM.z;vec3 dn=vec3(0.);
  float g1=texture(uNoise,vW.xz*.13+vW.y*.21).g,g2=texture(uNoise,vec2(vW.x+vW.z,vW.y)*.45).b;
  if(k>.5&&k<1.5||k>2.5&&k<3.5){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;float L=k>2.5?3.:6.;float S=k>2.5?.22:.35;vec2 q=w.x>w.z?vW.zy:vW.xy;if(w.y>.6)q=vW.xz;Gs c=gs(q*S,L,dFdx(q)*S,dFdy(q)*S);al*=k>2.5?c.a*1.5:mix(vec3(1.),c.a*2.,.45);vec3 t=w.x>w.z?vec3(0.,c.n.y,c.n.x):vec3(c.n.x,c.n.y,0.);dn=t*(k>2.5?.6:.22);
   float st=smoothstep(.45,.85,texture(uNoise,vec2((vW.x+vW.z)*.35,vW.y*.02)).b)*(1.-w.y);al*=1.-.38*st;al=mix(al,al*vec3(.62,.72,.45),smoothstep(.5,.8,g1)*(k>2.5?.55:.22));}
  ${RD.cfg.town||RD.cfg.brick?TOWNK:''}else if(k>1.5){al*=.86+.28*g1;r+=(g2-.5)*.25;float ru=smoothstep(.66,.80,g1*.5+g2*.5);al=mix(al,vec3(.16,.075,.035),ru*.75);r=mix(r,.9,ru);}
  float ind=vM.w<0.?-vM.w:0.;al*=mix(1.,.7,uWet*(1.-vM.x)*(1.-ind));r=mix(r,r*.55,uWet*(1.-ind));
  ${RD.cfg.ice?ICET:''}${RD.cfg.snow?SNOWS:''}Surf s=Surf(al*(1.-vM.x),normalize(n+dn),clamp(r,.08,1.),mix(vec3(.04),al,vM.x),1.,0.,ind);float sh;vec3 c=shade(s,vW,v,sh);
  #ifdef TUNL
  c+=tunLamp(vW,n,v,al,r)*ind;
  #endif
  if(vM.w>0.)c+=vC*vM.w${RD.cfg.city||RD.cfg.glow?'*(vM.w<.5?uNight*(.7+.3*sin(vW.y*.12)):mix(.35,1.,uNight))':''};oC=vec4(atmos(c,vW),1.);}`.replace('void main(){',o.pre?o.pre+'void main(){':'void main(){'),defines:o.defines,dfs:'void main(){oC=vec4(1.);}',...o.o});
export const TUN_=()=>`uniform vec4 uTL[24];
vec3 tunLamp(vec3 p,vec3 n,vec3 v,vec3 al,float r){vec3 o=vec3(0.);for(int i=0;i<24;i++){vec3 L=uTL[i].xyz-p;float d2=dot(L,L);if(d2>900.)continue;float d=sqrt(d2);L/=d;float nl=max(dot(n,L),0.);float cl=max(L.y,0.);vec3 h=normalize(L+v);float a=max(r*r,.03);o+=(al/PI*nl+min(D_ggx(max(dot(n,h),0.),a),40.)*.04*nl)*cl*${RD.cfg.ice?'vec3(.42,.78,1.)*120.':'vec3(1.,.86,.66)*105.'}/(d2+6.);}return o+al*${RD.cfg.ice?'vec3(.25,.62,1.)*.75':'vec3(1.,.88,.72)*.24'};}`;
// fallen maple leaves: a thin carpet that gathers in the gutters and lies loose on the lane
const LEAVES=`{float lk=.10+.9*smoothstep(2.2,5.2,al_)+.35*exp(-pow((al_-.2)*2.2,2.));lk*=.45+.9*smoothstep(.38,.62,texture(uNoise,q*.012).g);lk*=1.-.7*rlw;
   if(d<70.)for(int z=0;z<3;z++){vec2 g=q*(z==0?5.2:z==1?7.1:9.3)+float(z)*3.7;vec2 id=floor(g);vec2 r=h22(id+float(z)*17.);if(r.x>lk*.62)continue;vec2 o=fract(g)-.5-(h22(id+5.)-.5)*.45;float t=r.y*6.283;o=mat2(cos(t),-sin(t),sin(t),cos(t))*o;float an=atan(o.y,o.x),rr=length(o);float sh_=.30*(.52+.48*pow(abs(cos(an*2.5)),.75))*(.75+.25*cos(an*.5));float m=smoothstep(sh_,sh_-.05-ad*4.,rr)*exp(-d*.018);
    vec3 lc=mix(vec3(.42,.035,.012),mix(vec3(.55,.17,.02),vec3(.50,.33,.04),step(.5,fract(r.x*91.))),step(.45,fract(r.y*37.)));lc*=.55+.5*fract(r.x*53.);al=mix(al,lc,m);rough=mix(rough,.62,m);}
   al=mix(al,vec3(.21,.055,.02),lk*.30*smoothstep(25.,75.,d));}`;
// packed snow with darker wheel tracks, and bare ice where the road runs over the lake
// ice cave: scalloped blue ice, pale bubbles and cracks deep inside
const ICET=`
  #ifdef TUNL
  {vec3 w=abs(n);vec2 q=w.y>.7?vW.xz:w.x>w.z?vW.zy:vW.xy;vec4 a=texture(uNoise,q*vec2(.030,.055)),b=texture(uNoise,q*vec2(.10,.17)),b2=texture(uNoise,(q+.35)*vec2(.10,.17));float cr=smoothstep(.018,.0,abs(a.g-.5+(b.b-.5)*.05))+.7*smoothstep(.015,.0,abs(b.r-.52));float fl=smoothstep(.35,.7,a.r*.6+b.g*.4);al=mix(vec3(.035,.20,.42),vec3(.22,.58,.80),fl);al=mix(al,vec3(.75,.90,.97),clamp(cr*.55,0.,1.)+.30*smoothstep(.62,.75,b.a));vec2 g=vec2(b.g-b2.g,b.b-b2.b);dn=(w.y>.7?vec3(g.x,0.,g.y):w.x>w.z?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.))*1.1;r=.10+.12*b.b;}
  #endif
`;
// street lamps every 36 m, left and right in turn
// kinds of surface in a town: 4 roof tiles, 5 block wall, 6 brick, 7 paving
const TOWNK=`else if(k>3.5){vec2 hd=normalize(n.xz+1e-4),tg=vec2(-hd.y,hd.x);
 if(k<4.5){float u=dot(vW.xz,tg)/.28,w=dot(vW.xz,hd)/.27;float det=1.-smoothstep(.25,.75,max(fwidth(u),fwidth(w)));float c1=cos(u*6.2832);al*=mix(.92,.80+.28*c1,det);al*=1.-.45*det*smoothstep(.80,.98,fract(w));al*=.80+.4*h12(floor(vec2(u+.5,w))+3.)*det+.2*(1.-det)*1.;dn=vec3(tg.x,0.,tg.y)*sin(u*6.2832)*.6*det;al*=.8+.4*g1;r+=(g2-.5)*.2;}
 else if(k>7.5){float y=vW.y/.42,px=fwidth(y),det=1.-smoothstep(.2,.7,px),f=fract(y);float gr=smoothstep(.0,.06+px,f)*smoothstep(1.,.98-px,f);al*=mix(1.,.62+.38*gr,det);float x=dot(vW.xz,tg);al*=.86+.22*texture(uNoise,vec2(x*.05,vW.y*.04)).r+.10*(g2-.5);al*=1.-.22*smoothstep(.5,.85,texture(uNoise,vec2(x*.5,vW.y*.03)).b);}
 else{vec2 q=k>6.5?vW.xz:vec2(dot(vW.xz,tg),vW.y);vec2 z=k<5.5?vec2(.40,.20):k<6.5?vec2(.22,.075):vec2(.30,.30);vec2 g=q/z;float rw=floor(g.y);g.x+=k<6.5?.5*mod(rw,2.):0.;vec2 f=fract(g),px=fwidth(g);float det=1.-smoothstep(.3,.9,max(px.x,px.y));vec2 e=min(f,1.-f)*z;float jt=smoothstep(.004+px.x*z.x*.6,.010+px.x*z.x*.8,e.x)*smoothstep(.004+px.y*z.y*.6,.010+px.y*z.y*.8,e.y);float h=h12(floor(g)+7.);al*=mix(.95,(.55+.45*jt)*(.84+.32*h),det);if(k<5.5){float dirt=smoothstep(.45,.8,texture(uNoise,vec2(q.x*.22,q.y*.05)).b);al*=1.-.30*dirt;}if(k>6.5){al*=.85+.3*g1;}r+=(h-.5)*.12;}}
 `;
const LAMPF=`if(uNight>.01&&vE.x<.5&&d<420.){vec3 e=vec3(0.);float k0=floor(s/36.);for(int j=-1;j<2;j++){float k=k0+float(j);float sd=mod(k,2.)>.5?1.:-1.;vec3 L=vec3((k+.5)*36.-s,8.8,sd*3.95-l);float d2=dot(L,L);vec3 Ln=L/sqrt(d2);float cl=pow(Ln.y,2.6);e+=al/PI*Ln.y*cl*118./d2;vec3 vl=vec3(dot(v,T),v.y,dot(v,Bt));vec3 h=normalize(Ln+vl);float a=max(rough*rough,.012);e+=min(D_ggx(max(h.y,0.),a),60.)*.05*Ln.y*cl*62./d2*(.04+.96*pow(1.-max(dot(vl,h),0.),5.))*6.;}c+=e*vec3(1.,.76,.47)*uNight*3.6;}`;
const SNOWR=()=>`float icy=smoothstep(${RD.cfg.iceR[0].toFixed(1)}-25.,${RD.cfg.iceR[0].toFixed(1)}+10.,s)*smoothstep(${RD.cfg.iceR[1].toFixed(1)}+25.,${RD.cfg.iceR[1].toFixed(1)}-10.,s)*(1.-vE.x);{float n4=texture(uNoise,q*.031).b,n5=texture(uNoise,p*vec2(.008,.35)).g;float cv=.40+.75*smoothstep(3.3,4.9,al_)+(m2-.5)*.9+(n4-.5)*.8+.35*exp(-l*l*2.5)-.62*wp-.45*rlw-.30*(n5-.3);float sn=smoothstep(.34,.60,cv)*(1.-vE.x);float th=smoothstep(.05,.4,cv)*(1.-vE.x);
   vec3 sc=vec3(.76,.81,.88)*(.80+.2*m3+.08*(m4-.5));al=mix(al*mix(1.,.55,th*(1.-sn)),sc,sn);rough=mix(mix(rough,.34,th),.82,sn);dn=mix(dn,vec2(m4-.5,m3-.5)*.5*det,sn);
   if(icy>.01){float w1=abs(texture(uNoise,q*.013).g-.5+(m3-.5)*.05),w2=abs(texture(uNoise,q*.041+.3).b-.5),w3=texture(uNoise,q*.006).r;float ck=smoothstep(.012,.0,w1)+.6*smoothstep(.014,.0,w2);float k=icy*(1.-smoothstep(.45,.75,cv+.10));vec3 ic=mix(vec3(.05,.16,.22),vec3(.22,.42,.50),w3)+ck*vec3(.35,.45,.5);al=mix(al,ic,k);rough=mix(rough,.09+.1*m2,k);dn*=1.-.93*k;icy=k;}}`;
export function buildRoad(scene){
 const {M,x,z,y,tx,tz,k,bk,fl,w,rl,L}=RD;const grp=new THREE.Group();scene.add(grp);const R=rng(11);
 // side classification
 const side=[1,-1].map(sd=>{const dr=new Float32Array(M),cu=new Float32Array(M);for(let i=0;i<M;i++){const h1=hAt(...[0,2].map(q=>P(i,sd*(HW+11),0)[q])),h2=hAt(...[0,2].map(q=>P(i,sd*(HW+16),0)[q]));const d=Math.min(h1,h2)-y[i];dr[i]=d<-1.5||Math.abs(k[i])>.007&&Math.sign(k[i])!==sd?1:0;cu[i]=Math.max(h1,h2)-y[i];if(fl[i]===2){dr[i]=0;cu[i]=0;}if(fl[i]===1||fl[i]===4){dr[i]=0;cu[i]=0;}}
  RD.sm(dr,12,2);RD.sm(cu,8,2);for(let i=0;i<M;i++)dr[i]=dr[i]>.42&&RD.fl[i]!==4&&!(RD.cfg.norail&&RD.cfg.norail(i))?1:0;return{sd,dr,cu};});RD.side=side;
 // ---- surface ------------------------------------------------------------
 const prof=[-13.5,-10.2,-8,-6.6,-5.5,-5.42,-4.95,-4.9,-4.8,-2.4,0,2.4,4.8,4.9,4.95,5.42,5.5,6.6,8,10.2,13.5];
 const b=new B({position:3,normal:3,rd:4,ex:3,wo:2});const CH=60;const geos=[];
 const skid=new Float32Array(M);{const v=new Float32Array(M);for(let i=0;i<M;i++)v[i]=Math.min(62,Math.sqrt(9.2/Math.max(Math.abs(RD.rk[i]),1e-4)));for(let q=0;q<2;q++)for(let i=M-1;i>=0;i--){const n=w(i+1);v[i]=Math.min(v[i],Math.sqrt(v[n]*v[n]+2*7.5*RD.ds));}RD.vmaxB=v;for(let i=0;i<M;i++)skid[i]=clamp((v[i]-v[w(i+3)])*.9,0,1);RD.sm(skid,6,2);}
 for(let i=0;i<=M;i++){const wi=w(i),s=i*RD.ds;const f0=fl[wi],ins=f0===4||f0===0&&(fl[w(i-1)]===4||fl[w(i+1)]===4)?1:f0;for(let j=0;j<prof.length;j++){let lt=prof[j];const a=Math.abs(lt);let up=0;let p;
   if(a>4.85&&a<5.45)up=a<4.92?0:-.05+(a>5.4?.11:0);else if(a>=5.45&&a<7)up=a<5.6?.06:-.02;
   if(ins===1&&a>5.6){lt=Math.sign(lt)*5.6;up=.05;}if(ins===2&&a>5.6){lt=Math.sign(lt)*5.6;up=.25;}
   p=P(i,lt,up);
   if(!ins&&a>7){const g=hAt(p[0],p[2]);p[1]=a<9?Math.min(p[1]-.12,Math.max(g-.02,p[1]-.5)):g-(a>12?.5:.16);if(a<9&&g>p[1])p[1]=Math.min(g-.05,p[1]);}
   b.v({position:p,normal:[tz[wi]*bk[wi]*0,1,0],rd:[s,lt,k[wi],rl[wi]/RD.sx(wi)],ex:[ins===2?1:0,skid[wi],ins===1?1:0],wo:[RD.sx(wi),(RD.K?i===M?RD.M0:RD.K(wi):i)*(RD.ds0||RD.ds)]});}}
 const W=prof.length;
 for(let i=0;i<M;i++)for(let j=0;j<W-1;j++){const a=i*W+j;if(fl[i]===4){b.ix.push(a,a,a,a,a,a);continue;}b.ix.push(a,a+1,a+W,a+1,a+W+1,a+W);}
 const full=b.geo();full.computeVertexNormals();
 {const n=full.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));for(let j=0;j<W;j++)n.setXYZ(M*W+j,n.getX(j),n.getY(j),n.getZ(j));}
 const lamps={value:[...Array(24)].map(()=>new THREE.Vector4(0,-1e4,0,0))};RD.lamps=lamps;
 const rm=mat({name:'road',side:THREE.DoubleSide,defines:{ROADM:1},uniforms:{uGA:U.uGA,uGN:U.uGN,uTL:lamps,uSkidT:{value:null}},vs:`in vec4 rd;in vec3 ex;in vec2 wo;out vec2 vO;out vec3 vW,vN;out vec4 vR;out vec3 vE;void main(){vO=wo;vW=position;vN=normal;vR=rd;vE=ex;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fpre:GND+TUN_()+`in vec2 vO;in vec3 vW,vN;in vec4 vR;in vec3 vE;
 float rip(vec2 p,float t){vec2 i=floor(p),f=fract(p);float o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y);vec2 r=h22(i+g);float a=fract(t+r.x*7.3+r.y);float d=length(f-g-r)-a*.9;o+=sin(d*28.)*smoothstep(.22,0.,abs(d))*(1.-a)*(1.-a);}return o;}`+(RD.cfg.decoF||''),
 fs:`void main(){
  vec3 n=normalize(vN);float s=vR.x,l=vR.y,al_=abs(l);float stp_=al_>6.4&&vE.z<.5?abs(normalize(cross(dFdx(vW),dFdy(vW))).y):1.;float d=distance(vW,uCam);vec3 v=(uCam-vW)/d;float aa=fwidth(l)*.8+.004;float ad=max(length(dFdx(vW.xz)),length(dFdy(vW.xz)));
  vec2 p=vec2(s,l*vO.x);float s1_=s;vec2 q=vW.xz;
  float m1=texture(uNoise,p*vec2(.004,.05)).r,m2=texture(uNoise,p*vec2(.045,.11)+.2).g,m3=texture(uNoise,q*.23).b,m4=texture(uNoise,q*.9).a;
  Gs a=gs(p*.62,5.,dFdx(p)*.62,dFdy(p)*.62);Gs a2=gs(p.yx*.197+.5,5.,dFdx(p.yx)*.197,dFdy(p.yx)*.197);
  float blk=floor(s/57.+.3*sin(floor(s/57.)));float age=h12(vec2(blk,3.));
  vec3 al=mix(a.a,a2.a,.25)*mix(.62,1.06,age*.6+.4*m1);al=mix(al,vec3(dot(al,vec3(.333))),.3);al*=1.5+.4*m2;
  // wheel paths: polished & darker, oil line in the lane centre, rubber on the racing line
  float lane=abs(al_-2.25);float wp=exp(-pow((lane-.78)*2.6,2.));float ol=exp(-lane*lane*7.);al*=1.-.13*wp-.10*ol*m2;
  float rlw=exp(-pow((l-vR.w)*.95,2.));float tr=max(exp(-pow((abs(l-vR.w)-.72)*6.5,2.)),.35*rlw);al*=1.-.30*rlw*(.6+.4*abs(vR.z)*40.)*.8;
  float sk=smoothstep(.35,.75,texture(uNoise,vec2(s*.012,l*.9)).g)*vE.y*tr;al*=1.-.55*sk;
  // repairs & cracks
  float pr=h12(vec2(floor(s/9.),floor((l+5.)/2.5)));float pat=step(.945,pr);vec2 pf=vec2(fract(s/9.)*9.,fract((l+5.)/2.5)*2.5);float ed=min(min(pf.x,9.-pf.x),min(pf.y,2.5-pf.y));
  al=mix(al,al*vec3(.74,.74,.76),pat*step(al_,4.6)*smoothstep(.0,.03,ed));float seal=pat*smoothstep(.09,.05,ed)*step(al_,4.6);
  float cr=abs(texture(uNoise,p*vec2(.021,.055)+.13).g-.5+(m3-.5)*.06);float cw=.0035+ad*.0008;float crk=smoothstep(cw,cw*.3,cr)*smoothstep(.45,.75,age*.7+m1*.4)*step(al_,4.7);
  float cs=mod(s,31.)-.02;float jn=0.;
  al=mix(al,vec3(.018),max(crk*.75,seal*.45));
  float rough=mix(.86,.72,wp*.6+rlw*.3)-.12*(a.h-.5);rough=mix(rough,.62,max(crk,seal)*.8);
  // paint
  float el=smoothstep(.075+aa,.075-aa*.2,abs(al_-4.42));float bend=${RD.cfg.city?'0.':'smoothstep(.0035,.0055,abs(vR.z))'};
  float dash=smoothstep(.0,.05,mod(s,10.))*smoothstep(5.05,5.,mod(s,10.));float solid=smoothstep(.45,.55,texture(uNoise,vec2(floor(s/40.)*.037,.5)).r*0.+bend);
  float cl=smoothstep(.075+aa,.075-aa*.2,abs(l))*mix(dash,1.,solid);cl*=1.-vE.x*0.;
  float sl=smoothstep(.25,.22,abs(s-20.))*step(al_,4.4);float ck=step(.5,fract(floor((s-19.4)/.4)*.5+floor(l/.4)*.5));float grid=0.;
  for(int i=0;i<8;i++){float gs_=float(i)*8.+30.;float gl=(i%2==0)?-2.1:2.1;float gx=${L.toFixed(2)}-gs_+20.+2.6;grid=max(grid,(smoothstep(.09,.06,abs(s-gx))*step(abs(l-gl),1.3)+step(abs(s-gx+.5),.5)*smoothstep(.09,.06,abs(abs(l-gl)-1.25))));}
  float wear=smoothstep(.30,.62,a.h*.55+m3*.5+.22*m4+.12-.25*wp-.35*rlw*.5);
  float pw=max(el,cl)*wear;vec3 pc=mix(vec3(.62,.62,.60),${RD.cfg.city?'vec3(.62)':'vec3(.68,.40,.05)'},smoothstep(.5,.1,abs(l))*solid);
  float fin=step(abs(s-19.6),.8)*step(al_,4.4);vec3 fc=mix(vec3(.65),vec3(.02),ck);pw=max(pw,max(fin*.92,grid*wear));if(fin>.5)pc=fc;
  al=mix(al,pc*(.78+.22*a.h),pw);rough=mix(rough,.55,pw);${RD.cfg.aut?LEAVES:''}
  vec3 T=normalize(vec3(dFdx(s)*dFdx(vW)+dFdy(s)*dFdy(vW)));vec3 Bt=cross(n,T);float det=exp(-d*.045);
  vec2 dn=(a.n*.85+a2.n*.3)*det*(1.-pw*.55);
  // shoulder: gutter then gravel
  float gut=smoothstep(4.80,4.83,al_);float grv=smoothstep(5.47,5.53,al_)*(1.-vE.x)*(1.-vE.z);
  if(gut>.0){Gs c=gs(p*.45,6.,dFdx(p)*.45,dFdy(p)*.45);float jt=smoothstep(.012+ad,.0,abs(mod(s,2.)-1.));vec3 g=c.a*.72*(1.-.6*jt)*mix(1.,.45,smoothstep(4.86,5.2,al_)*smoothstep(5.42,5.2,al_)*(.5+m2*.6));g=mix(g,g*vec3(.55,.62,.38),smoothstep(.5,.75,m3)*.6);al=mix(al,g,gut);dn=mix(dn,c.n*.5*det,gut);rough=mix(rough,.85,gut);}
  if(grv>.0){Gs c=gs(q*.9,2.,dFdx(q)*.9,dFdy(q)*.9);Gs e=gs(q*.27,0.,dFdx(q)*.27,dFdy(q)*.27);float w=smoothstep(5.5,6.6,al_+(m3-.5)*1.6);vec3 g=mix(vec3(.30,.285,.26)*(.4+c.h*1.),e.a*vec3(.62,.80,.42),w);al=mix(al,g,grv);dn=mix(dn,mix(c.n,e.n,w)*det,grv);rough=mix(rough,.95,grv);}
  s=vO.y;${RD.cfg.snow?SNOWR():''}${RD.cfg.deco||''}
  s=s1_;
  // water film & puddles
  float wet=uWet*(1.-vE.x);float ph=0.;if(wet>.0){float low=texture(uNoise,p*vec2(.013,.10)+.4).g*.6+m2*.4;ph=smoothstep(.60-.12*wet,.74-.12*wet,low+.09*wp+.12*smoothstep(4.0,4.8,al_)-.10*step(5.5,al_))*wet;
   float film=wet*(.55+.45*smoothstep(.75,.35,a.h));al*=mix(1.,.42,wet*(1.-pw*.6));rough=mix(rough,.20,film*.85);rough=mix(rough,.035,ph);dn*=1.-ph*.97;dn*=1.-.45*wet;
   if(uRain>.0&&d<40.){float r1=rip(q*3.2,uTime*1.4)+rip(q*2.1+4.,uTime*1.1);dn+=vec2(r1,-r1*.6)*.16*(ph+.25*wet)*uRain*exp(-d*.06);}}
  vec3 N=normalize(n+T*dn.x+Bt*dn.y);if(any(isnan(N)))N=n;
  float cav=mix(1.,.55+.45*smoothstep(.1,.6,a.h),det*(1.-ph)*(1.-gut));
  float ind=vE.x*smoothstep(0.,1.,1.);vec3 f0=vec3(mix(.035,.022,ph));
  Surf S=Surf(al,N,clamp(rough,.03,1.),f0,cav,0.,ind);float sh;vec3 c=shade(S,vW,v,sh);
  if(ind>.0)c+=tunLamp(vW,N,v,al,rough)*ind;
  ${RD.cfg.city?'s=vO.y;'+LAMPF+'s=s1_;':''}${RD.cfg.deco?'c+=dem;':''}
  // reflections of what is on screen
  float gl=max(wet*.9,${RD.cfg.snow?'icy*.95':'0.'});if(gl>.02&&d<140.){vec3 r=reflect(-v,normalize(mix(N,n,.55)));r.xz+=(h22(gl_FragCoord.xy+uFrame)-.5)*rough*.35;r=normalize(r);r.y=max(r.y,.01);vec4 k=ssr(vW+n*.03,r,90.,ign(gl_FragCoord.xy+uFrame*5.3));
    float nv=max(dot(n,v),.001);float F=(.02+.98*pow(1.-nv,5.))*mix(.75,1.,ph)*smoothstep(.45,.08,rough);vec3 en=envS(reflect(-v,n),rough);c+=(k.rgb-en)*k.a*F;}
  // retro-reflective paint in the headlights is part of headL already; far fade
  oC=vec4(atmos(c,vW),1.);if(stp_<.78)discard;}`,dfs:''});
 const pos=full.attributes;for(let c=0;c<M/CH;c++){const g=new THREE.BufferGeometry();for(const q in pos)g.setAttribute(q,pos[q]);const st=c*CH*(W-1)*6;g.setIndex(new THREE.BufferAttribute(full.index.array.slice(st,st+CH*(W-1)*6),1));
  const mid=w(c*CH+CH/2);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x[mid],y[mid],z[mid]),CH*RD.ds*.5+16);const me=new THREE.Mesh(g,rm);me.layers.enable(LAY.CUBE);me.renderOrder=10;me.userData.cast=false;grp.add(me);}
 // ---- structures ------------------------------------------------------------
 const sb=new B({position:3,normal:3,col:3,mt:4});
 const quad=(a,b_,c,d,n,col,mt)=>{const i=[a,b_,c,d].map(p=>sb.v({position:p,normal:n,col,mt}));sb.ix.push(i[0],i[1],i[2],i[0],i[2],i[3]);};
 const nrm=(a,b_,c)=>{const u=[b_[0]-a[0],b_[1]-a[1],b_[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;return n.map(q=>q/l);};
 const sweep=(i0,i1,pts,col,mt,closed=false,smooth=true,step=1)=>{ // pts: [lat,up]
  const n=pts.length,seg=[];for(let i=i0;i<=i1;i+=step){const r=[],ij=RD.SJ?RD.SJ(i):i;for(let j=0;j<n;j++){const a=pts[(j-1+n)%n],c=pts[(j+1)%n];const pr=closed||j?a:pts[j],nx=closed||j<n-1?c:pts[j];const dl=nx[0]-pr[0],du=nx[1]-pr[1],l=Math.hypot(dl,du)||1;const nl=-du/l,nu=dl/l;const wi=w(Math.round(ij));r.push(sb.v({position:P(ij,pts[j][0],pts[j][1]),normal:[-tz[wi]*nl,nu,tx[wi]*nl],col,mt}));}seg.push(r);}
  for(let i=0;i<seg.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){const a=seg[i][j],b_=seg[i][(j+1)%n],c=seg[i+1][(j+1)%n],d=seg[i+1][j];sb.ix.push(a,b_,c,a,c,d);}};
 const box=(c,ax,ay,az,hx,hy,hz,col,mt)=>{const q=(a,b_,d)=>[0,1,2].map(i=>c[i]+ax[i]*hx*a+ay[i]*hy*b_+az[i]*hz*d);const f=[[ax,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[ax.map(v=>-v),[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]],[ay,[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],[ay.map(v=>-v),[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],[az,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[az.map(v=>-v),[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];for(const [n,v] of f)quad(...v.map(t=>q(...t)),n,col,mt);};
 RD.tools={box,quad,sweep,sb,nrm};
 const GAL=[.62,.63,.63],WHT=[.78,.79,.78];const up=[0,1,0];const ax=i=>{i=w(i);return[[tx[i],RD.gr[i],tz[i]],up,[-tz[i],0,tx[i]]];};
 const runs=(f)=>{const o=[];let a=-1;for(let i=0;i<=M;i++){const v=i<M&&f(i);if(v&&a<0)a=i;if(!v&&a>=0){o.push([a,i]);a=-1;}}return o;};
 for(const{sd,dr,cu}of side){
  for(const[a,b_]of runs(i=>dr[i])){if(b_-a<8)continue; // W-beam guard rail, white like on Japanese mountain roads
   const o=5.95*sd;const wb=[[0,.86],[-.055,.83],[-.075,.79],[-.055,.745],[0,.72],[.0,.70],[-.055,.675],[-.075,.63],[-.055,.59],[0,.56]].map(([l,u])=>[o+l*sd,u]);
   sweep(a,b_,wb,WHT,[.0,.42,2,0]);
   for(let i=a;i<=b_;i+=1){const c=P(i,o+.10*sd,.36);box(c,...ax(i),.055,.52,.055,WHT,[0,.5,2,0]);if((i-a)%12===0){const r=P(i,o+.02*sd,1.02);box(r,...ax(i),.012,.16,.05,[.8,.8,.78],[0,.5,0,0]);box(P(i,o+.0*sd,1.09),...ax(i),.018,.055,.055,sd>0?[.9,.32,.03]:[.95,.95,.9],[0,.2,0,U_ref]);}}
   for(const e of[a,b_]){box(P(e,o,.71),...ax(e),.18,.15,.05,WHT,[0,.45,2,0]);}}
  for(const[a,b_]of runs(i=>cu[i]>2.4&&!dr[i])){if(b_-a<12)continue; // retaining wall in the cuts
   const seg=[];for(let i=a;i<=b_;i++){const e=Math.min(i-a,b_-i);const h=Math.min(cu[w(i)]*.55,3.4)*sst(0,7,e)+.25;const o=6.35*sd;const wi=w(i);const N=[tz[wi]*sd,.12,-tx[wi]*sd];
     const A=P(i,o,-.25),C=P(i,o+.12*h*sd,h),D=P(i,o+(.12*h+.32)*sd,h),E=P(i,o+(.12*h+.32)*sd,h-1.4);const cl=[.50,.50,.48];
     seg.push([sb.v({position:A,normal:N,col:cl.map(v=>v*.7),mt:[0,.9,1,0]}),sb.v({position:C,normal:N,col:cl,mt:[0,.9,1,0]}),sb.v({position:C,normal:up,col:cl,mt:[0,.9,1,0]}),sb.v({position:D,normal:up,col:cl,mt:[0,.9,1,0]}),sb.v({position:D,normal:N.map(v=>-v),col:cl,mt:[0,.9,1,0]}),sb.v({position:E,normal:N.map(v=>-v),col:cl,mt:[0,.9,1,0]})]);}
   for(let i=0;i<seg.length-1;i++)for(let j=0;j<6;j+=2)sb.ix.push(seg[i][j],seg[i][j+1],seg[i+1][j+1],seg[i][j],seg[i+1][j+1],seg[i+1][j]);RD.walls=RD.walls||[];RD.walls.push([a,b_,sd]);}
 }
 // bridge: vermilion deck arch
 if(RD.bridge){const[a,b_]=RD.bridge;const red=[.52,.045,.022];const cn=[.62,.61,.58];
  for(const sd of[1,-1]){sweep(a-2,b_+2,[[5.45*sd,-.1],[5.45*sd,.32],[5.95*sd,.32],[5.95*sd,-1.0],[5.0*sd,-1.05]],cn,[0,.85,1,0]);
   for(const u of[.62,.88,1.12])sweep(a-2,b_+2,[[5.66*sd,u-.035],[5.70*sd,u],[5.66*sd,u+.035],[5.62*sd,u]],[.72,.72,.70],[.0,.4,2,0],true);
   for(let i=a-2;i<=b_+2;i++)box(P(i,5.68*sd,.72),...ax(i),.045,.44,.05,[.72,.72,.70],[0,.45,2,0]);
   sweep(a-1,b_+1,[[4.1*sd,-1.0],[4.1*sd,-2.5],[4.35*sd,-2.5],[4.35*sd,-1.0]],red,[0,.42,2,0]);}
  sweep(a-2,b_+2,[[-5.9,-1.0],[5.9,-1.0]],[.4,.4,.4],[0,.9,1,0]);
  const n=b_-a;const drop=i=>{const t=(i-a)/n*2-1;return -4.2-(RD.cfg.arch||46)*t*t;};
  for(const sd of[1,-1]){const o=sd*4.0;for(let i=a+4;i<b_-4;i++){const u0=drop(i),u1=drop(i+1);const A=P(i,o,u0),C=P(i+1,o,u1);const dv=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],l=Math.hypot(...dv);const X=dv.map(v=>v/l);const Z=ax(i)[2];const Y=[X[1]*Z[2]-X[2]*Z[1],X[2]*Z[0]-X[0]*Z[2],X[0]*Z[1]-X[1]*Z[0]].map(v=>-v);
     box([0,1,2].map(q=>(A[q]+C[q])/2),X,Y,Z,l/2+.05,.95,.42,red,[0,.42,2,0]);
     if((i-a)%6===0&&-u0>6){const h=(-u0-2.5)/2;box(P(i,o,-2.5-h),...ax(i),.28,h,.28,red,[0,.42,2,0]);if(sd>0){box(P(i,0,-4),...ax(i),.16,.16,4*RD.sx(i),red,[0,.42,2,0]);box(P(i,0,u0),...ax(i),.22,.3,4*RD.sx(i),red,[0,.42,2,0]);}}}}
  for(const i of[a-2,b_+2]){box(P(i,0,-7),...ax(i),1.6,6.2,5.6+RD.Ea[w(i)],cn,[0,.9,1,0]);}
 }
 // power poles + lamps + signs come from props.js
 RD.finish=()=>{const m=STR();const g=sb.geo();const me=new THREE.Mesh(g,m);me.userData.cast=true;me.layers.enable(LAY.CUBE);
   // split by chunk so that frustum culling works
   const ps=g.attributes.position.array,ix=g.index.array,bk_={};for(let i=0;i<ix.length;i+=3){const a=ix[i]*3;const q=((ps[a]+2048)>>7)+','+((ps[a+2]+2048)>>7);(bk_[q]=bk_[q]||[]).push(ix[i],ix[i+1],ix[i+2]);}
   for(const q in bk_){const h=new THREE.BufferGeometry();for(const n in g.attributes)h.setAttribute(n,g.attributes[n]);h.setIndex(new THREE.BufferAttribute(new Uint32Array(bk_[q]),1));const bb=new THREE.Box3;const v=new THREE.Vector3;for(const i of bk_[q])bb.expandByPoint(v.fromArray(ps,i*3));h.boundingSphere=bb.getBoundingSphere(new THREE.Sphere);const e=new THREE.Mesh(h,m);e.userData.cast=true;e.userData.far=600;e.layers.enable(LAY.CUBE);grp.add(e);}};
 // tunnel lining
 if(RD.tunnel){const[a,b_]=RD.tunnel;const tb=new B({position:3,normal:3,col:3,mt:4});const ring=[];ring.push([-5.6,.25],[-5.6,2.2]);for(let q=0;q<=14;q++){const t=Math.PI*(1-q/14);ring.push([Math.cos(t)*5.6,2.2+Math.sin(t)*4.3]);}ring.push([5.6,.25]);
  const seg=[];for(let i=a;i<=b_;i++){const wi=w(i);const r=[];ring.forEach(([l,u],j)=>{const pr=ring[Math.max(j-1,0)],nx=ring[Math.min(j+1,ring.length-1)];let nl=nx[1]-pr[1],nu=-(nx[0]-pr[0]);const q=Math.hypot(nl,nu);nl/=q;nu/=q;const e=Math.min(i-a,b_-i);const ind=sst(-1,7,e);const tile=u<2.6;const c=RD.cfg.ice?(tile?[.42,.70,.85]:[.30,.60,.80]).map(v=>v*(.75+.5*R())):tile?[.80,.79,.75]:[.56,.55,.53];r.push(tb.v({position:P(i,l,u),normal:[-tz[wi]*nl,nu,tx[wi]*nl],col:c,mt:RD.cfg.ice?[0,.13,0,-Math.max(ind,.12)]:[0,tile?.35:.8,1,-Math.max(ind,.12)]}));});seg.push(r);}
  for(let i=0;i<seg.length-1;i++)for(let j=0;j<ring.length-1;j++)tb.ix.push(seg[i][j],seg[i+1][j],seg[i+1][j+1],seg[i][j],seg[i+1][j+1],seg[i][j+1]);
  const tm=STR({pre:TUN_(),defines:{TUNL:1},o:{uniforms:undefined}});tm.uniforms.uTL=lamps;const me=new THREE.Mesh(tb.geo(),tm);me.layers.enable(LAY.CUBE);me.userData.cast=true;me.material.userData.depth.uniforms=tm.uniforms;grp.add(me);RD.tunLamps=[];
  for(let i=a+2;i<b_-1;i+=5)for(const sd of[-1,1]){const c=P(i,3.9*sd,5.15);RD.tunLamps.push(c);box(c,...ax(i),.55,.06,.14,[1,.72,.40],[0,.5,0,26]);box([c[0],c[1]+.1,c[2]],...ax(i),.62,.05,.2,[.4,.4,.4],[.5,.5,0,-.9]);}
  // portals
  for(const[e,dir]of[[a,-1],[b_,1]]){const c=[.46,.455,.43];const wi=w(e);const nn=[tx[wi]*dir,0,tz[wi]*dir];const outer=[];const inn=ring;for(let j=0;j<inn.length-1;j++){const f=([l,u])=>{const tl=l*1.0;return P(e,tl,u,dir*.6);};const top=p=>P(e,Math.sign(p[0]||1)*Math.max(Math.abs(p[0]),0)*1.0,8.2,dir*.6);const A=inn[j],C=inn[j+1];if(j===0||j===inn.length-2){const s=j===0?-1:1;quad(P(e,s*5.6,-.6,dir*.6),P(e,s*11.5,-.6,dir*.6),P(e,s*11.5,8.2,dir*.6),P(e,s*5.6,8.2,dir*.6),nn,c,[0,.9,1,0]);}else quad(f(A),f(C),top(C),top(A),nn,c,[0,.9,1,0]);
    const A0=P(e,A[0],A[1]),C0=P(e,C[0],C[1]);quad(A0,C0,f(C),f(A),[0,-1,0],c,[0,.9,1,-.1]);}
   box(P(e,0,8.45,dir*.3),...ax(e),.65,.28,11.8,[.52,.51,.48],[0,.9,1,0]);box(P(e,0,7.55,dir*.66),...ax(e),.05,.42,2.3,[.10,.11,.12],[0,.4,0,0]);for(const s of[-1,1])box(P(e,s*8.6,3.8,-dir*2),...ax(e),2.4,5,.4,c,[0,.9,1,0]);}
 }
 return grp;
}
const U_ref=.35;
export const portals=()=>!RD.tunnel?[new THREE.Vector4(0,-9999,0,0),new THREE.Vector4(0,-9999,0,0)]:RD.tunnel.map(i=>{const p=RD.P(i,0,0);return new THREE.Vector4(p[0],p[1],p[2],34);});
export function updateLamps(cx,cz){const l=RD.tunLamps;if(!l)return;const s=l.map(p=>[(p[0]-cx)**2+(p[2]-cz)**2,p]).sort((a,b)=>a[0]-b[0]);for(let i=0;i<24;i++){const p=s[i]&&s[i][1];if(p)RD.lamps.value[i].set(p[0],p[1],p[2],1);}}
// how a car stands, for drawing. rol > 0 means its right side is up, and a turn about +x lowers the right side
// the same car with every wheel out of the ground, for drawing: the body follows a wall or a crest a little late, so lift and
// tilt it until no wheel is below the road. Nothing changes while the wheels are on or above it
const SQ={i:-1},SO={p:[0,0,0],yaw:0,rol:0,pit:0,vy:0,vp:0},SD=[0,0,0,0];
export function sit(c){if(!c.tr||c.fly||c.vp||c.vh||!c.qc||RD.isBoat&&RD.isBoat(c.qc.i))return c;const o=SO;o.p[0]=c.p[0];o.p[1]=c.p[1];o.p[2]=c.p[2];o.yaw=c.yaw;o.vy=c.vy||0;o.rol=c.rol;o.pit=c.pit;const A=c.a,B=c.b,t=c.tr/2,w=c.yaw+o.vy,cy=Math.cos(w),sy=Math.sin(w);let ch=false;
 for(let n=0;n<3;n++){const r=Math.atan(o.rol),cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(o.pit),sp=Math.sin(o.pit);let m=0;
  for(let i=0;i<4;i++){const X=i<2?A:-B,Z=i&1?t:-t,S=Math.max(-.07,Math.min(.075,c.sus[i]));
   // the wheel's foot in the world: across the car by the roll, along it by the pitch, then the heading
   const v=S*cr+Z*sr,l=Z*cr-S*sr,f=X*cp-v*sp,x=o.p[0]+f*cy-l*sy,z=o.p[2]+f*sy+l*cy;SQ.i=c.qc.i;const q=query(x,z,c.qc.i,SQ);SD[i]=Math.max(0,groundAt(x,z,q)-o.p[1]-X*sp-v*cp);m=Math.max(m,SD[i]);}
  if(m<.004||m>1.2)break;ch=true;if(n===2){o.p[1]+=m;break;}
  const dr=(SD[1]+SD[3]-SD[0]-SD[2])/2/c.tr,dp=(SD[0]+SD[1]-SD[2]-SD[3])/2/(A+B);o.rol+=dr;o.pit+=dp*cp*cp;o.p[1]+=(SD[0]+SD[1]+SD[2]+SD[3])/4-dp*(A-B)/2;}
 return ch?o:c;}
export const stand=(e,c)=>e.set(-Math.atan(c.rol),-c.yaw-(c.vy||0),c.pit+(c.vp||0),'YZX');
