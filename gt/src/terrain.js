import * as THREE from 'three';
import {U,G,Q,mat,gz,img,pixels,LAY} from './core.js';
import {Pass,rt} from './sky.js';import {RD} from './road.js';
export const cl=(m,u)=>{const o=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,defines:m.defines,vertexShader:m.vertexShader,fragmentShader:m.fragmentShader});for(const k of['side','transparent','depthWrite','colorWrite','blending'])o[k]=m[k];return o;};
export const T={h:null,m:null};
export const hTex=(i,j)=>T.h[(j<0?0:j>2047?2047:j)*2048+(i<0?0:i>2047?2047:i)];
export function hAt(x,z){const a=(x+2048)*.5-.5,b=(z+2048)*.5-.5,i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j;
 return (hTex(i,j)*(1-f)+hTex(i+1,j)*f)*(1-g)+(hTex(i,j+1)*(1-f)+hTex(i+1,j+1)*f)*g;}
export const maskAt=(x,z,c)=>{const i=Math.max(0,Math.min(2047,(x+2048)>>1)),j=Math.max(0,Math.min(2047,(z+2048)>>1));return T.m[c*4194304+j*2048+i];};
export async function loadTerrain(base){
 const [hb,mb]=await Promise.all([gz(base+'height.bin.gz'),gz(base+'mask.bin.gz')]);const N=2048,n=N*N;
 const h=new Float32Array(n);for(let j=0;j<N;j++){let a=0;for(let i=0;i<N;i++){const k=j*N+i;a=(a+hb[k]+hb[n+k]*256)&65535;h[k]=a/65535*800-64;}}
 T.h=h;T.m=mb;
 const t=new THREE.DataTexture(h,N,N,THREE.RedFormat,THREE.FloatType);t.internalFormat='R32F';t.needsUpdate=true;U.uH.value=t;
 const a=new Uint8Array(n*4),b=new Uint8Array(n*4);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;const gx=(hTex(i+1,j)-hTex(i-1,j))/4,gz_=(hTex(i,j+1)-hTex(i,j-1))/4,l=Math.sqrt(gx*gx+gz_*gz_+1);
  a[k*4]=127.5-gx/l*127.5;a[k*4+1]=127.5-gz_/l*127.5;a[k*4+2]=mb[k];a[k*4+3]=mb[n+k];b[k*4]=mb[2*n+k];b[k*4+1]=mb[3*n+k];b[k*4+3]=255;}
 for(const [d,u] of [[a,'uM'],[b,'uM2']]){const x=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);x.minFilter=THREE.LinearMipmapLinearFilter;x.magFilter=THREE.LinearFilter;x.generateMipmaps=true;x.anisotropy=4;x.needsUpdate=true;U[u].value=x;}
}
export async function loadArrays(base,R){
 const S=Q.tex,L=7;const mk=()=>new Uint8Array(S*S*4*L);const A=mk(),B=mk();
 await Promise.all([...Array(L).keys()].flatMap(i=>[['a',A],['n',B]].map(async([k,D])=>{const im=await img(base+`tex/g${i}${k}.webp`);D.set(pixels(im,S),i*S*S*4);im.close();})));
 const tx=(D,srgb)=>{const t=new THREE.DataArrayTexture(D,S,S,L);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Q.mobile?8:12;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 U.uGA={value:tx(A,true)};U.uGN={value:tx(B,false)};
 const nm=await img(base+'tex/noise.png');const t=new THREE.DataTexture(new Uint8Array(pixels(nm,512)),512,512,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.uNoise.value=t;
}
export const GND=`
uniform sampler2DArray uGA,uGN;
struct Gs{vec3 a;vec2 n;float h;};
Gs gs(vec2 uv,float l,vec2 dx,vec2 dy){Gs s;s.a=textureGrad(uGA,vec3(uv,l),dx,dy).rgb;vec3 q=textureGrad(uGN,vec3(uv,l),dx,dy).rgb;s.n=q.xy*2.-1.;s.h=q.z;return s;}
`;
const AUTC=`mix(vec3(.034,.050,.020),mix(vec3(.20,.045,.018),mix(vec3(.26,.10,.02),vec3(.24,.17,.035),smoothstep(.45,.7,n3)),smoothstep(.35,.65,texture(uNoise,p*.045).r)),smoothstep(.36,.56,cn*.6+n2*.4))`;
// the town: the same grid, but side streets only meet the course head on
const TOWNL=`float land=smoothstep(3.2,3.6,h)*(1.-smoothstep(.16,.34,slope))*(1.-smoothstep(1290.,1310.,length(p)))*smoothstep(80.,84.,distance(p,vec2(790.,-230.)))*smoothstep(47.,50.,distance(p,vec2(600.,-215.)))*(1.-step(abs(p.y+230.),46.)*step(p.x,40.)*step(-1000.,p.x));vec2 c1=(fract((p-vec2(0.,52.))/72.+.5)-.5)*72.;float rl=step(abs(p.y-405.),9.)+step(abs(p.y+372.),5.)*step(p.x,-80.)*step(-660.,p.x);`;
const TOWNS=`if(rd<34.){vec2 e=vec2(8.,0.);float r1=texture(uM,muv+e.xy/4096.).b-texture(uM,muv-e.xy/4096.).b,r2=texture(uM,muv+e.yx/4096.).b-texture(uM,muv-e.yx/4096.).b;vec2 gd=normalize(vec2(r1,r2)+1e-5);float o=smoothstep(26.,30.,rd);sx*=max(o,smoothstep(.70,.78,abs(gd.y)));sz*=max(o,smoothstep(.70,.78,abs(gd.x)));}sx*=1.-rl;sz*=1.-rl;`;
// streets and blocks, lamps and moving traffic
const CITYG=()=>`vec3 em=vec3(0.);{${RD.cfg.town?TOWNL:'float land=smoothstep(3.2,3.6,h)*(1.-smoothstep(.12,.3,slope))*(1.-step(690.,p.y)*step(-190.,p.x)*step(p.x,350.))*step(-1296.,p.y);vec2 c1=(fract(p/72.+.5)-.5)*72.;'}vec2 a=abs(c1);float sx=1.-smoothstep(7.9,8.1,a.x),sz=1.-smoothstep(7.9,8.1,a.y);${RD.cfg.town?TOWNS:''}float st=max(sx,sz),x=sx*sz;vec2 wl=max(a.xy,vec2(0.));float lv=exp(-d*.004);
 vec3 as=vec3(.055,.056,.060)*(.8+.5*n2),wk=vec3(.24,.235,.225)*(.85+.3*n3),bl=vec3(.17,.17,.165)*(.7+.6*n1);bl=mix(bl,al*vec3(.45,.55,.40),step(.86,h12(floor(p/72.)+3.)));
 float cur=min(a.x,a.y);vec3 gc=mix(mix(bl,wk,1.-smoothstep(10.9,11.1,cur)),as,st);
 vec2 along=sx>sz?vec2(p.y,c1.x):vec2(p.x,c1.y);float la=abs(along.y);float dsh=step(fract(along.x/10.),.5);float ln=(1.-x)*st*(smoothstep(.10,.06,abs(la-3.6))*dsh+smoothstep(.12,.07,la));float zb=(1.-x)*st*step(fract(p.x*.55*step(sz,sx)+p.y*.55*step(sx,sz)),.5)*step(9.,max(a.x,a.y))*step(max(a.x,a.y),12.5)*step(la,7.);gc=mix(gc,vec3(.55),max(ln*(1.-smoothstep(60.,240.,d)),zb*.8*lv)*.75);
 al=mix(al,gc,land);N=normalize(mix(N,n,land));rough=mix(rough,.75,land);
 // lamp pools
 float lp=0.;{vec2 q=vec2((fract(along.x/24.)-.5)*24.,la-7.);lp=exp(-dot(q,q)*.013)*step(cur,14.);}em+=al*vec3(1.,.72,.42)*(lp*1.1+.10)*land;
 // cars: white lamps towards us, red away
 float dr=along.y>0.?1.:-1.;float lane=floor(la/3.7);float id=floor(sx>sz?p.x/72.+.5:p.y/72.+.5)*7.+lane*3.+dr*11.+(sx>sz?0.:50.);float u=along.x*dr-uTime*(11.+3.*h12(vec2(id,2.)));float cl=floor(u/26.);float cf=(fract(u/26.)-.5)*26.+(h12(vec2(cl,id))-.5)*14.;float has=step(.42,h12(vec2(cl*1.3,id+5.)))${RD.cfg.town?'*step(34.,rd)':''}*step(lane,1.5);float ly=la-(lane+.5)*3.7;float sz2=max(1.,d*.004);
 vec2 f1=vec2(cf-2.1,abs(ly)-.65)/sz2,f2=vec2(cf+2.1,abs(ly)-.65)/sz2;float body=step(abs(cf),2.2)*step(abs(ly),.88)*has*st;al=mix(al,vec3(.10)+.35*h12(vec2(cl,9.+id)),body*land);
 vec3 car=vec3(1.,.93,.80)*(exp(-dot(f1,f1)*9.)*2.6+.35*exp(-pow((cf-9.)*.16,2.)-ly*ly*.4)*step(2.,cf))+vec3(1.,.05,.02)*exp(-dot(f2,f2)*9.)*2.2;em+=car*has*st*land*(1.-x*.0);
 }`;
// deep snow: rock only shows where it is too steep to lie
const SNOWT=`float snw=1.-smoothstep(.34,.60,slope+(n2-.5)*.22+(n3-.5)*.10);{float w1=texture(uNoise,p*vec2(.05,.016)+n1*.3).r,w2=texture(uNoise,p*.27).g;vec3 sc=vec3(.80,.85,.92)*(.92+.10*w1);al=mix(mix(vec3(dot(al,vec3(.33))),al,.35)*vec3(.72,.76,.84),sc,snw);vec3 nn=normalize(vec3(nx.x,sqrt(max(1.-dot(nx,nx),.01)),nx.y)+vec3(w1-.5,0.,w2-.5)*vec3(.34,0.,.24)*exp(-d*.006));N=normalize(mix(N,nn,snw));rough=mix(rough,.78,snw);}`;
// leaf litter under the maples
const AUTF=`{float a=texture(uNoise,p*.37).g,b2=texture(uNoise,p*1.3).b;vec3 l=mix(vec3(.30,.045,.018),mix(vec3(.38,.13,.02),vec3(.36,.25,.05),smoothstep(.5,.75,b2)),smoothstep(.35,.62,a));fc=mix(fc,l*(.45+.9*c.h),.72);}`;
// frozen lake
const ICEW=`{float a1=texture(uNoise,p*.0045).r,a2=texture(uNoise,p*.021).g,a3=texture(uNoise,p*.11).b;float ck=smoothstep(.014,.0,abs(texture(uNoise,p*.0065).g-.5+(a3-.5)*.03))+.6*smoothstep(.016,.0,abs(texture(uNoise,p*.019+.3).b-.5));ck*=exp(-d*.004);float sn=smoothstep(.40,.62,a1*.55+a2*.45+.12*(a3-.5));vec3 ni=normalize(vec3((a3-.5)*.05,1.,(a2-.5)*.05));vec3 ri=reflect(-v,ni);ri.y=abs(ri.y)+.01;float Fi=.03+.97*pow(1.-max(dot(ni,v),0.),5.);vec3 ic=(mix(vec3(.045,.16,.23),vec3(.16,.36,.45),a2)+ck*vec3(.4,.5,.55));vec3 li=amb+sunl/PI;vec3 rf=envS(normalize(ri),.08);vec4 qi=ssr(vW,normalize(ri),140.,ign(gl_FragCoord.xy+uFrame*5.3));rf=mix(rf,qi.rgb,qi.a);c=ic*li*(1.-Fi)+rf*Fi;c=mix(c,vec3(.79,.85,.92)*(.92+.1*a3)*li,sn);}`;
export function buildTerrain(scene,portals){
 const n=128;const geo=(inner)=>{const g=new THREE.BufferGeometry(),p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(i-n/2,0,j-n/2);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(inner&&i>=n/4+1&&i<n*3/4-1&&j>=n/4+1&&j<n*3/4-1)continue;const a=j*(n+1)+i;if((i+j)&1)ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);else ix.push(a,a+n+1,a+n+2,a,a+n+2,a+1);}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e9);return g;};
 const g0=geo(false),g1=geo(true);
 const vs=G.terrain+`
 uniform vec3 uClip;out vec3 vW;
 void main(){vec2 p=position.xz*uClip.z+uClip.xy;
  vec2 c=abs(p-uCam.xz)/(uClip.z*${n/2}.);float m=smoothstep(.76,.94,max(c.x,c.y));
  vec2 f=fract(p/(uClip.z*2.))*2.;vec2 q=p-f*uClip.z*.5*step(.25,f)*0.;
  vec2 o=mod(p/uClip.z+.5,2.)-.5;o=step(.5,o); // odd vertices slide to the coarser grid
  p-=o*uClip.z*m;
  float h=hAt(p+1e-3);
  vec2 e=max(abs(p)-2040.,0.);float ed=length(e);h=mix(h,h*exp(-ed*.0007)-ed*.004,step(.5,ed));
  #ifdef DEPTH
  h-=.05;
  #endif
  vW=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
 const m=mat({name:'terrain',vs,uniforms:{uGA:U.uGA,uGN:U.uGN,uClip:{value:new THREE.Vector3},uPort:{value:portals}},
 fpre:G.terrain+GND+`in vec3 vW;uniform vec4 uPort[2];`,fs:`
 void main(){
  vec2 muv=(vW.xz+2048.)/4096.;vec4 m=texture(uM,muv),m2=texture(uM2,muv);float d=distance(vW,uCam);
  float rd=m.b*255./4.;
  for(int i=0;i<2;i++){if(rd<6.6&&distance(vW,uPort[i].xyz)<uPort[i].w&&vW.y<uPort[i].y+7.2)discard;}
  vec2 nx=m.xy*2.-1.;vec3 n=normalize(vec3(nx.x,sqrt(max(1.-dot(nx,nx),.01)),nx.y));
  float h=vW.y;vec2 p=vW.xz;
  float n1=texture(uNoise,p*.0031).r,n2=texture(uNoise,p*.021).g,n3=texture(uNoise,p*.11).b;
  float slope=1.-n.y+(n3-.5)*.10+(n2-.5)*.10;
  if(d<220.){vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));gn*=sign(gn.y+1e-5);float gs_=1.-gn.y;slope=max(slope,gs_*smoothstep(220.,140.,d));if(gs_>.42){n=normalize(mix(n,gn,.8));}}
  float wR=smoothstep(.17,.32,slope),stp=0.;
  if(d<420.&&n.y<.96){vec2 g=vec2(hAt(p+vec2(5.,0.))-hAt(p-vec2(5.,0.)),hAt(p+vec2(0.,5.))-hAt(p-vec2(0.,5.)))*.1;float sl=length(g);stp=smoothstep(.38,.62,sl+(n2-.5)*.15)*smoothstep(420.,300.,d);wR=mix(min(wR,.35+stp),1.,stp);n=normalize(mix(n,normalize(vec3(-g.x,1.,-g.y)),stp*.85));}
  float wS=smoothstep(4.2,2.0,h+(n2-.5)*2.5)*(1.-wR*.6);
  float wF=smoothstep(.25,.65,m.a+(n3-.5)*.4);
  float wG=smoothstep(8.4,6.6,rd+(n3-.5)*1.5)*step(1.,h);
  vec2 dx=dFdx(p),dy=dFdy(p);
  Gs b=gs(p*.27,0.,dx*.27,dy*.27);vec3 al=b.a;vec2 dn=b.n;float hh=b.h;
  if(d<160.){Gs c=gs(p.yx*.071+.3,0.,dx.yx*.071,dy.yx*.071);al=mix(al,c.a,.45);}
  vec3 lush=${RD.cfg.aut?'vec3(.80,.80,.38)':'vec3(.62,.88,.42)'},dry=vec3(1.25,1.05,.58);al*=mix(lush,dry,smoothstep(.32,.68,n1*.6+n2*.4))*.95;
  if(wF>.01){Gs c=gs(p*.33,1.,dx*.33,dy*.33);float w=smoothstep(-.12,.12,wF-.5+(c.h-hh)*.35+(wF-.5));vec3 fc=c.a*vec3(.55,.50,.42);${RD.cfg.aut?AUTF:''}fc=mix(fc,al*.55,.35*n2+.15);al=mix(al,fc,w);dn=mix(dn,c.n,w);hh=mix(hh,c.h,w);}
  if(wS>.01){Gs c=gs(p*.42,4.,dx*.42,dy*.42);vec3 sc=mix(c.a*vec3(.70,.74,.80),vec3(.42,.40,.37)*(.6+.8*c.h),.45);sc*=mix(1.,.45,smoothstep(1.2,.1,h));al=mix(al,sc,wS);dn=mix(dn,c.n*.5,wS);}
  if(wG>.01){Gs c=gs(p*.9,2.,dx*.9,dy*.9);vec3 gc=(vec3(.33,.31,.28)*(.45+.9*c.h));al=mix(al,gc,wG*.85);dn=mix(dn,c.n*1.2,wG);}
  float rough=.93;vec3 N=normalize(n+vec3(dn.x,0.,-dn.y)*.55*exp(-d*.006));
  if(wR>.01){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec3 rc=vec3(0.);vec3 rn=vec3(0.);float rh=0.;float S=.17;
   float ly=mix(3.,2.,smoothstep(.45,.6,n1));
   vec2 q=vW.zy;Gs c=gs(q*S,ly,dFdx(q)*S,dFdy(q)*S);rc+=c.a*w.x;rn+=vec3(0.,c.n.y,c.n.x)*w.x;rh+=c.h*w.x;
   q=vW.xy;c=gs(q*S,ly,dFdx(q)*S,dFdy(q)*S);rc+=c.a*w.z;rn+=vec3(c.n.x,c.n.y,0.)*w.z;rh+=c.h*w.z;
   if(w.y>.2){c=gs(p*S,ly,dx*S,dy*S);rc+=c.a*w.y;rn+=vec3(c.n.x,0.,-c.n.y)*w.y;rh+=c.h*w.y;}
   rc*=mix(vec3(.60,.63,.60),vec3(.74,.73,.68),n2);rc=mix(rc,al*.8,smoothstep(.50,.72,texture(uNoise,vec2(p.x+p.y,vW.y)*.018).g)*.7*(1.-stp*.93));rc*=.75+.5*texture(uNoise,vec2(vW.y*.05+n2*.3,n1)).b;
   float ws=smoothstep(-.15,.15,wR-.5+(rh-hh)*.4+(wR-.5)*.8);al=mix(al,rc,ws);N=normalize(mix(N,normalize(n+rn*1.1*exp(-d*.003)),ws));rough=mix(rough,.8,ws);}
  ${RD.cfg.snow?SNOWT:''}${RD.cfg.terrF||''}${RD.cfg.city?CITYG():''}
  // far forests: canopy colour where single trees are no longer drawn
  float can=smoothstep(.15,.5,m.a)*smoothstep(260.,900.,d)*(1.-wR*.7);float cn=texture(uNoise,p*.016).b;
  al=mix(al,${RD.cfg.aut?AUTC:RD.cfg.snow?'mix(vec3(.10,.14,.15),vec3(.62,.68,.76),smoothstep(.35,.62,cn*.7+n2*.3))':'mix(vec3(.030,.052,.022),vec3(.075,.10,.036),cn)'}*(.7+.6*n1),can);N=normalize(mix(N,normalize(n+vec3(cn-.5,0.,texture(uNoise,p*.016+.4).b-.5)*1.1),can));
  al*=mix(1.,.62,uWet*(1.-can*.5));rough=mix(rough,.45,uWet*.6);
  float ao=mix(.55,1.,m2.g)*mix(1.,.62,smoothstep(.3,.9,m.a)*(1.-can)*exp(-d*.004));
  Surf s=Surf(al,N,rough,vec3(.03),ao,0.,0.);float sh;vec3 v=normalize(uCam-vW);vec3 c=shade(s,vW,v,sh);
  ${RD.cfg.snow?'if(d<60.&&snw>.5){vec2 g=floor(p*38.);float r1=h12(g),r2=h12(g+31.);c+=uSunCol*sh*step(.988,r1)*pow(max(0.,1.-abs(dot(v,normalize(vec3(r1-.5,r2,h12(g+7.)-.5)))-.8)*9.),2.)*2.*smoothstep(60.,8.,d);}':''}${RD.cfg.city?'c+=em*uNight;':''}oC=vec4(atmos(c,vW),1.);}`,dfs:'void main(){oC=vec4(1.);}',dside:THREE.DoubleSide});
 const grp=new THREE.Group();const levels=[];
 for(let k=0;k<6;k++){const mm=cl(m,{...m.uniforms,uClip:{value:new THREE.Vector3}});const dm=cl(m.userData.depth,mm.uniforms);const me=new THREE.Mesh(k?g1:g0,mm);me.frustumCulled=false;me.userData.depth=dm;me.userData.cast=k<3;mm.userData={};me.layers.enable(LAY.CUBE);me.renderOrder=20+k;grp.add(me);levels.push(me);}
 scene.add(grp);
 return{update(cam){for(let k=0;k<6;k++){const c=2<<k,s=c*2;levels[k].material.uniforms.uClip.value.set(Math.round(cam.x/s)*s+1,Math.round(cam.z/s)*s+1,c);}},levels};
}
// long shadows of the mountains, traced once per sun position
export class TerrShadow{constructor(R){this.R=R;this.t=rt(1024,1024,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});U.uTSh.value=this.t.texture;
  this.p=new Pass(G.terrain+`void main(){vec2 p=vUv*4096.-2048.;vec2 d=uSunDir.xz;float l=length(d);d/=l;float tn=uSunDir.y/l;float m=-1000.;float t=6.;for(int i=0;i<150;i++){float h=hAt(p+d*t);m=max(m,h-t*tn);t*=1.028;t+=2.;}oC=vec4(m);}`,U);}
 update(){this.p.draw(this.R,this.t);}}
export function buildWater(scene,lv=0,clip=''){
 const g=new THREE.BufferGeometry(),p=[],ix=[];const NR=90,NA=96;for(let r=0;r<=NR;r++)for(let a=0;a<=NA;a++){const R=r?4*Math.pow(1.092,r):0;p.push(Math.cos(a/NA*6.28318)*R,0,Math.sin(a/NA*6.28318)*R);}
 for(let r=0;r<NR;r++)for(let a=0;a<NA;a++){const i=r*(NA+1)+a;ix.push(i,i+1,i+NA+1,i+1,i+NA+2,i+NA+1);}
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);
 const m=mat({name:'water',side:THREE.DoubleSide,vs:G.terrain+`out vec3 vW;void main(){vec2 p=position.xz+floor(uCam.xz/8.)*8.;float dep=${lv.toFixed(2)}-hAt(p);float a=smoothstep(0.,14.,dep)*${RD.cfg.snow?'0.':lv?'.05':'.55'};float y=(sin(dot(p,vec2(.05,.11))+uTime*.9)+.6*sin(dot(p,vec2(-.13,.17))+uTime*1.35)+.35*sin(dot(p,vec2(.31,.09))-uTime*1.9))*a*exp(-length(position.xz)*.002);vW=vec3(p.x,y-.1+${lv.toFixed(2)},p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fpre:G.terrain+`in vec3 vW;`,fs:`
 vec2 wn(vec2 p,float t){vec2 a=texture(uNoise,p+t*vec2(.013,.021)).gb,b=texture(uNoise,p*1.9-t*vec2(.019,-.011)+.37).gb;return a+b-vec2(1.);}
 void main(){vec2 p=vW.xz;float d=distance(vW,uCam);vec3 v=(uCam-vW)/d;
  float bed=(abs(p.x)<2046.&&abs(p.y)<2046.)?hAt(p):-60.;float dep=max(vW.y-bed,0.);
  float fd=exp(-d*.0022);vec2 g=(wn(p*.012,uTime*.35)*1.0+wn(p*.045,uTime*.7)*.85+wn(p*.21,uTime*1.1)*.55*exp(-d*.012))*mix(.12,.42,fd)*(${lv?'.34':'1.'}+uRain*.4);
  // swell lines that bend to the beach
  float ph=dep*1.9-uTime*.85+texture(uNoise,p*.004).g*7.;float sw=smoothstep(4.5,.4,dep)*${lv?'.25':'1.'};g+=vec2(0.,cos(ph)*.32*sw);
  vec3 n=normalize(vec3(g.x,1.,g.y));vec3 r=reflect(-v,n);r.y=abs(r.y)+.01;
  float nv=max(dot(n,v),0.);float F=.02+.98*pow(1.-nv,5.);F=mix(F,.35,smoothstep(600.,3500.,d)*.5);
  float rough=mix(.10,.24,smoothstep(30.,1800.,d));
  vec3 sky=envS(r,rough);
  vec4 q=ssr(vW,normalize(vec3(r.x,max(r.y,.02),r.z)),160.,ign(gl_FragCoord.xy+uFrame*5.3));${lv?'q.a*=exp(-d*.018);':''}sky=mix(sky,q.rgb,q.a);
  ${lv?'float hz=.115+.10*texture(uNoise,vec2(atan(r.z,r.x)*.35,.3)).r+.05*texture(uNoise,vec2(atan(r.z,r.x)*1.9,.7)).g;float hk=smoothstep(hz+.03,hz-.02,r.y)*(1.-q.a);sky=mix(sky,vec3(.030,.060,.052)*(envD(vec3(0.,1.,0.))*.9+uSunCol*.14)+sky*vec3(.10,.16,.19),hk*.92);':''}float sh=sunShadow(vW,vec3(0.,1.,0.));
  vec3 h=normalize(v+uSunDir);float a=rough*rough;float sp=D_ggx(max(dot(n,h),0.),a)*V_sm(max(dot(n,uSunDir),0.),nv,a)*max(dot(n,uSunDir),0.)*Fs(vec3(.02),max(dot(v,h),0.)).x;
  vec3 absb=exp(-dep*vec3(.42,.095,.062)*1.25/max(nv,.35));
  vec3 amb=envD(vec3(0.,1.,0.));vec3 sunl=uSunCol*max(uSunDir.y,.0)*sh;
  vec3 deep=vec3(.0035,.028,.042)*(amb+sunl*.55)*1.15;vec3 bedc=vec3(.42,.38,.30)*(amb*.7+sunl/PI)*absb;
  vec3 c=mix(deep,bedc,exp(-dep*.16));
  float tn=max(dot(v,-uSunDir)*.5+.5,0.);c+=vec3(.0,.055,.05)*sunl*.12*pow(1.-nv,2.)*tn;
  c=c*(1.-F)+sky*F+uSunCol*sh*min(sp,140.);
  // foam
  float fn=texture(uNoise,p*.09+uTime*.012).b*.6+texture(uNoise,p*.31-uTime*.02).a*.4;float line=smoothstep(.55,1.,sin(ph))*sw*${lv?'0.':'1.'};
  float fo=smoothstep(.72-.42*line,.86-.22*line,fn+line*.12)*max(line,smoothstep(.55,.0,dep)*.9);float far=smoothstep(.735,.80,texture(uNoise,p*vec2(.02,.05)+uTime*.01).b*.55+fn*.45)*.35*exp(-d*.001)*${lv?'.0':'1.'};
  c=mix(c,vec3(.82)*(amb*.8+sunl/PI),saturate(fo+far)*.85);
  ${RD.cfg.snow&&!RD.cfg.river?ICEW:''}${RD.cfg.river||''}oC=vec4(atmos(c,vW),1.);${clip}}`});
 const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=30;me.layers.enable(LAY.CUBE);scene.add(me);return me;
}
