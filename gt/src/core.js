import * as THREE from 'three';
export const Q={tier:2,shadow:2048,tex:1024,scale:1,grass:1,trees:1,ao:true,shafts:true,ssr:true,cube:192,taa:true,mb:true};
const mobile=/[?&]phone/.test(location.search)||/iPhone|iPad|Android/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
Q.mobile=mobile;
export function setTier(t){Q.tier=t;
  if(t<=0)Object.assign(Q,{shadow:1024,tex:512,grass:.3,trees:.45,ao:false,shafts:false,ssr:false,cube:96,scale:.62});
  else if(t==1)Object.assign(Q,{shadow:1536,tex:512,grass:.55,trees:.7,ao:true,shafts:true,ssr:true,cube:128,scale:.75});
  else if(t==2)Object.assign(Q,{shadow:2048,tex:1024,grass:1,trees:1,ao:true,shafts:true,ssr:true,cube:192,scale:1});
  else Object.assign(Q,{shadow:3072,tex:1024,grass:1.5,trees:1.4,ao:true,shafts:true,ssr:true,cube:256,scale:1.25});}
export const NC=3;
const V3=THREE.Vector3,V4=THREE.Vector4,M4=THREE.Matrix4;
// ---- uniforms shared by every material -------------------------------------
export const U={
  uTime:{value:0},uSunDir:{value:new V3(.4,.5,.3).normalize()},uSunCol:{value:new V3(10,9,8)},uCam:{value:new V3()},
  uRes:{value:new THREE.Vector2(1,1)},uLb:{value:0},uFrame:{value:0},
  uEnv:{value:null},uEnvMax:{value:7},uSkyLut:{value:null},uAmb:{value:1},uGrove:{value:new THREE.Vector4(0,0,0,0)},uHall:{value:[0,1,2,3].map(()=>new THREE.Vector4())},uHallC:{value:[0,1,2,3].map(()=>new THREE.Vector4())},uHallN:{value:0},uWin:{value:new THREE.Vector4(0,0,0,0)},uWinZ:{value:new THREE.Vector4(0,1,1,0)},uAmbT:{value:new V3(1,1,1)},uCity:{value:new V3(0,0,0)},
  uSM0:{value:null},uSM1:{value:null},uSM2:{value:null},uSMat:{value:[new M4,new M4,new M4]},uSMi:{value:new V4(1/2048,.02,.06,.25)},uCasc:{value:new V3(22,85,340)},
  uTSh:{value:null},uNoise:{value:null},
  uWet:{value:0},uRain:{value:0},uFogD:{value:new V4(.000045,.0,40,0)},uHaze:{value:new V3(.6,.7,.8)},
  uHL:{value:[new V4,new V4,new V4,new V4]},uHLd:{value:[new V4,new V4,new V4,new V4]},uHLn:{value:0},
  uPrevCol:{value:null},uPrevDep:{value:null},uPrevVP:{value:new M4},uPVinv:{value:new M4},uSSR:{value:0},uVP:{value:new M4},uNear:{value:.2},uFar:{value:16000},
  uWind:{value:new V3(1,.35,1)},uTunA:{value:new V4()},uNight:{value:0},
  uH:{value:null},uM:{value:null},uM2:{value:null},
};
// phones draw small and rebuild a larger picture over time: pick texture detail for the larger one
// three arguments do not fit the macro below, so a fixed bias has a function of its own
const TEXB='vec4 texB(sampler2D s,vec2 u,float b){return texture(s,u,b);}\n';
const LBIAS='uniform float uLb;\n#define texture(a,b) texture(a,b,uLb)\n';
export const G={common:`
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;precision highp samplerCube;precision highp sampler2DArray;
#define PI 3.14159265
#define saturate(x) clamp(x,0.,1.)
float sst_(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec2 sst_(float a,float b,vec2 x){vec2 t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec3 sst_(float a,float b,vec3 x){vec3 t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec4 sst_(float a,float b,vec4 x){vec4 t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec2 sst_(vec2 a,vec2 b,vec2 x){vec2 t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
// Metal evaluates smoothstep(hi,lo,x) incorrectly in places, so use our own
float pow_(float a,float b){return pow(abs(a),b);}
vec2 pow_(vec2 a,vec2 b){return pow(abs(a),b);}
vec3 pow_(vec3 a,vec3 b){return pow(abs(a),b);}
vec4 pow_(vec4 a,vec4 b){return pow(abs(a),b);}
#define pow pow_
#define smoothstep sst_
uniform vec4 uGrove,uWin,uWinZ;uniform vec3 uCity;uniform float uTime,uFrame,uWet,uRain,uNight;uniform vec3 uCam,uSunDir,uSunCol,uWind;uniform sampler2D uNoise;uniform mat4 uVP;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`,
terrain:`
uniform highp sampler2D uH;uniform sampler2D uM,uM2;
float hTex(ivec2 i){return texelFetch(uH,clamp(i,ivec2(0),ivec2(2047)),0).r;}
float hAt(vec2 p){vec2 q=(p+2048.)*.5-.5;ivec2 i=ivec2(floor(q));vec2 f=fract(q);
 return mix(mix(hTex(i),hTex(i+ivec2(1,0)),f.x),mix(hTex(i+ivec2(0,1)),hTex(i+ivec2(1,1)),f.x),f.y);}
`,
atmos:`
uniform sampler2D uSkyLut;uniform vec4 uFogD;uniform vec3 uHaze;
vec2 skyUV(vec3 d){float az=atan(d.z,d.x)/(2.*PI)+.5;float el=asin(clamp(d.y,-1.,1.));float v=.5+.5*sign(el)*sqrt(abs(el)/(PI*.5));return vec2(az,v);}
vec3 skyLut(vec3 d){return textureLod(uSkyLut,skyUV(d),0.).rgb;}
vec4 fogOf(vec3 wp){vec3 v=wp-uCam;float d=length(v);vec3 r=v/d;
 float b=uFogD.x*d;float hf=uFogD.y;float a=uCam.y/uFogD.z,k=r.y/uFogD.z;
 float od=hf*exp(-max(a,-1.))*(abs(k*d)>1e-3?(1.-exp(-k*d))/(k):d);
 float T=exp(-b-max(od,0.));
 vec3 q=normalize(vec3(r.x,max(r.y,.0)*.6+.035,r.z));
 vec3 c=skyLut(q);float sd=max(dot(r,uSunDir),0.);
 float mist=max(od,0.)/(b+max(od,0.)+1e-5);
 c=mix(c,c*.6+uHaze*.55,mist);if(uGrove.w>0.)c=uHaze*(1.+1.6*pow(sd,6.));
 return vec4(c,1.-T);}
vec3 atmos(vec3 c,vec3 wp){vec4 f=fogOf(wp);vec3 t=pow(vec3(1.-f.a),vec3(.72,.92,1.45));return c*t+f.rgb*(1.-t)*vec3(.92,.98,1.06);}
`,
light:`
uniform samplerCube uEnv;uniform float uEnvMax,uAmb;uniform vec3 uAmbT;
uniform sampler2DShadow uSM0,uSM1,uSM2;uniform mat4 uSMat[3];uniform vec4 uSMi;uniform vec3 uCasc;uniform sampler2D uTSh;
uniform vec4 uHL[4],uHLd[4];uniform int uHLn;
float pcf(sampler2DShadow m,vec3 s,float r,vec2 rot,float bias){s.z-=bias;float a=0.;
 for(int i=0;i<PCFN;i++){float t=(float(i)+.5)/float(PCFN);float an=float(i)*2.39996;vec2 o=vec2(cos(an),sin(an))*sqrt(t);o=vec2(o.x*rot.x-o.y*rot.y,o.x*rot.y+o.y*rot.x);a+=texture(m,vec3(s.xy+o*r*uSMi.x,s.z));}
 return a/float(PCFN);}
float terrSh(vec3 wp){vec2 uv=(wp.xz+2048.)/4096.;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 1.;float h=textureLod(uTSh,uv,0.).r;return smoothstep(-6.,2.,wp.y+3.-h);}
float cloudSh(vec3 wp){vec2 p=wp.xz-uSunDir.xz/max(uSunDir.y,.15)*(wp.y);float n=textureLod(uNoise,p*.00021+uTime*.0009,0.).r*.65+textureLod(uNoise,p*.00083+uTime*.0013,0.).g*.35;return mix(1.,.30,smoothstep(.53,.68,n)*uTShc);}
// sun through a window: rectangle uWin (x0,x1,y0,y1) in the wall z=uWinZ.x, uWinZ.y panes across, .z panes up
float winSun(vec3 p){if(uWinZ.w<.5||p.z<uWinZ.x-1.)return 1.;float t=(uWinZ.x-p.z)/min(uSunDir.z,-.05);vec2 q=p.xy+uSunDir.xy*t;float w=1.2+t*.011;vec2 a=smoothstep(uWin.xz-w,uWin.xz+w,q)*smoothstep(uWin.yw+w,uWin.yw-w,q);vec2 g=(q-uWin.xz)/(uWin.yw-uWin.xz)*uWinZ.yz;vec2 c=(uWin.yw-uWin.xz)/uWinZ.yz;vec2 e=abs(fract(g+.5)-.5)*c;vec2 b=smoothstep(vec2(6.)-w,vec2(6.)+w,e);b=max(b,vec2(1.-smoothstep(16.,5.,w)));return a.x*a.y*b.x*b.y;}
float sunShadow(vec3 wp,vec3 n){float win=winSun(wp);if(win<=0.)return 0.;
 float d=distance(wp,uCam);float ndl=max(dot(n,uSunDir),0.);vec3 off=n*(1.-ndl*.6);
 float an=(ign(gl_FragCoord.xy+5.588*mod(uFrame,8.)))*6.283;vec2 rot=vec2(cos(an),sin(an));float s=1.;
 float f=ign(gl_FragCoord.yx+3.1*mod(uFrame,8.))*.12+.88;
 if(d<uCasc.x*f){vec3 q=(uSMat[0]*vec4(wp+off*uSMi.y,1.)).xyz;s=pcf(uSM0,q,SOFT*2.2,rot,.00025);}
 else if(d<uCasc.y*f){vec3 q=(uSMat[1]*vec4(wp+off*uSMi.z,1.)).xyz;s=pcf(uSM1,q,SOFT*1.5,rot,.0004);}
 else if(d<uCasc.z){vec3 q=(uSMat[2]*vec4(wp+off*uSMi.w,1.)).xyz;s=mix(pcf(uSM2,q,1.3,rot,.0006),1.,smoothstep(uCasc.z*.8,uCasc.z,d));}
 return win*s*terrSh(wp)*cloudSh(wp);}
float D_ggx(float nh,float a){float a2=a*a;float d=(nh*nh*(a2-1.)+1.);return a2/(PI*d*d);}
float V_sm(float nl,float nv,float a){float k=a*.5+.0001;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 Fs(vec3 f0,float vh){float f=pow(1.-vh,5.);return f0+(1.-f0)*f;}
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 alb,vec3 f0,float rough){float nl=max(dot(n,l),0.);vec3 h=normalize(v+l);float nv=max(dot(n,v),.001);float a=max(rough*rough,.002);
 vec3 F=Fs(f0,max(dot(v,h),0.));return (alb*(1.-F)/PI+min(D_ggx(max(dot(n,h),0.),a),900.)*V_sm(nl,nv,a)*F)*nl;}
vec2 envAB(float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
// rooms: inside these boxes the light of the sky gives way to the light of the lamps
uniform vec4 uHall[4],uHallC[4];uniform int uHallN;vec4 gH=vec4(0.);
vec4 hallAt(vec3 p){for(int i=0;i<4;i++){if(i>=uHallN)break;vec4 h=uHall[i];if(p.x>h.x&&p.x<h.y&&p.z>h.z&&p.z<h.w&&p.y<uHallC[i].w)return vec4(uHallC[i].rgb,1.);}return vec4(0.);}
vec3 envD(vec3 n){if(gH.w>.5)return gH.rgb*mix(.55,1.3,n.y*.5+.5);if(uGrove.w>1.5)return uGrove.rgb*mix(.62,1.25,n.y*.5+.5);return (textureLod(uEnv,n,uEnvMax-1.6).rgb*.6+textureLod(uEnv,normalize(n+vec3(0.,.35,0.)),uEnvMax-.8).rgb*.4)*uAmb*uAmbT+uCity*(.75-.25*n.y);}
vec3 envS(vec3 r,float rough){if(uGrove.w>1.5||gH.w>.5){vec3 G=gH.w>.5?gH.rgb:uGrove.rgb;vec3 c=G*mix(.42,1.05,smoothstep(-.6,.7,r.y));if(r.y>.12){vec2 p=r.xz/r.y*1.15;vec2 q=abs(fract(p+.5)-.5);float b=.04+rough*.5;float l=smoothstep(.30+b,.30-b,q.x)*smoothstep(.13+b,.13-b,q.y)*smoothstep(3.2,1.2,length(p));c+=G*vec3(1.05,1.,.92)*l*mix(6.5,1.2,min(rough*1.7,1.));}return c;}vec3 c=textureLod(uEnv,r,uEnvMax*sqrt(rough)*.92).rgb*uAmb*mix(vec3(1.),uAmbT,.6);if(uGrove.w>0.){float st=texture(uNoise,vec2(atan(r.z,r.x+1e-5)*.55,.3)).b;c=mix(c,uGrove.rgb*mix(1.,.8+.4*st,1.-rough),smoothstep(.95,.25,r.y)*uGrove.w);}return c;}
vec3 headL(vec3 wp,vec3 n,vec3 v,vec3 alb,vec3 f0,float rough){vec3 o=vec3(0.);
 #ifndef NOHL
 for(int i=0;i<4;i++){if(i>=uHLn)break;vec3 L=uHL[i].xyz-wp;float d=length(L);L/=d;vec3 dir=uHLd[i].xyz;float c=dot(-L,dir);
  if(c<.55)continue;vec3 rt=normalize(cross(dir,vec3(0.,1.,0.)));vec3 up=cross(rt,dir);float x=dot(-L,rt)/c,y=dot(-L,up)/c;
  float beam=exp(-x*x*5.)*smoothstep(.03+max(x,0.)*.10,-.015,y)*(1.+5.*exp(-(x*x*14.+pow(y+.035,2.)*420.)))*exp(min(y+.05,0.)*3.2);
  o+=brdf(n,v,L,alb,f0,max(rough,.12))*beam*uHL[i].w*1.1/(5.+d*d*.045)*vec3(1.,.96,.9);}
 #endif
 return o;}
struct Surf{vec3 alb;vec3 n;float rough;vec3 f0;float ao;float trans;float ind;};
vec3 shade(Surf s,vec3 wp,vec3 v,out float sh){if(uHallN>0)gH=hallAt(wp);
 sh=(1.-s.ind)*sunShadow(wp,s.n);vec3 c=brdf(s.n,v,uSunDir,s.alb,s.f0,s.rough)*uSunCol*sh;
 if(s.trans>0.){float bl=max(dot(-s.n,uSunDir),0.)*.65+.35*pow(max(dot(-v,uSunDir),0.),5.);c+=s.alb*vec3(1.05,1.12,.45)*s.trans*bl*uSunCol*sh/PI;}
 float am=s.ao*(1.-s.ind*.985);vec3 amb=envD(s.n);
 float up=.5-.5*s.n.y;vec3 bounce=(uSunCol*max(uSunDir.y,0.)*.10*mix(.35,1.,sh)+amb*.25)*vec3(.50,.52,.36)*up;
 float nv=max(dot(s.n,v),.001);vec2 ab=envAB(s.rough,nv);vec3 R=reflect(-v,s.n);
 float so=saturate(pow(nv+s.ao,exp2(-16.*s.rough-1.))-1.+s.ao)*(1.-s.ind*.985);
 c+=(amb+bounce)*s.alb*am+envS(R,s.rough)*(s.f0*ab.x+ab.y)*so;
 c+=headL(wp,s.n,v,s.alb,s.f0,s.rough);
 return c;}
`,
ssr:`
uniform sampler2D uPrevCol,uPrevDep;uniform mat4 uPrevVP,uPVinv;uniform float uSSR,uNear,uFar;
float linZ(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
vec4 ssr(vec3 wp,vec3 r,float maxd,float jit){
 #ifndef SSRN
 return vec4(0.);
 #else
 if(uSSR<.5)return vec4(0.);float t=.25+jit*.3,st=.35;vec3 hit=vec3(-1.);float pt=t;
 for(int i=0;i<SSRN;i++){vec3 p=wp+r*t;vec4 c=uPrevVP*vec4(p,1.);if(c.w<.1)break;vec2 uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;
  float sd=linZ(textureLod(uPrevDep,uv,0.).r);float dz=c.w-sd;
  if(dz>0.&&dz<st*2.2+.4){float a=pt,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;vec4 q=uPrevVP*vec4(wp+r*m,1.);vec2 w=q.xy/q.w*.5+.5;if(q.w>linZ(textureLod(uPrevDep,w,0.).r))b=m;else a=m;}
   vec4 q=uPrevVP*vec4(wp+r*b,1.);hit=vec3(q.xy/q.w*.5+.5,b);break;}
  pt=t;st*=1.17;t+=st*(.7+.6*jit);if(t>maxd)break;}
 if(hit.x<0.)return vec4(0.);
 vec2 e=smoothstep(vec2(0.),vec2(.10),hit.xy)*smoothstep(vec2(1.),vec2(.90),hit.xy);
 return vec4(min(textureLod(uPrevCol,hit.xy,0.).rgb,vec3(60.)),e.x*e.y);
 #endif
}
`};
const all=()=>({PCFN:Q.tier>=2?9:Q.tier==1?6:4,SOFT:'1.0',uTShc:'uCloudShAmt',...(Q.ssr?{SSRN:Q.tier>=2?28:18}:{})});
U.uCloudShAmt={value:.6};
G.light=G.light.replace('uniform sampler2D uTSh;','uniform sampler2D uTSh;uniform float uCloudShAmt;');
export function mat(o){ // o:{vs,fs,uniforms,defines,side,...}
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...(o.uniforms||{})},defines:{...all(),...(o.defines||{})},
    vertexShader:G.common+(o.vpre||'')+o.vs,
    fragmentShader:G.common+TEXB+(Q.mobile?LBIAS:'')+G.atmos+G.light+G.ssr+'layout(location=0) out vec4 oC;\n'+(o.fpre||'')+o.fs});
  for(const k of['side','transparent','depthWrite','depthTest','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','alphaToCoverage','blending','name'])if(o[k]!==undefined)m[k]=o[k];
  if(o.transparent){m.blending=THREE.CustomBlending;m.blendSrc=o.add?THREE.SrcAlphaFactor:(o.premul?THREE.OneFactor:THREE.SrcAlphaFactor);m.blendDst=o.add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor;}
  if(o.dfs!==undefined){m.userData.depth=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:m.uniforms,defines:{...m.defines,DEPTH:1},side:o.dside??THREE.DoubleSide,
    vertexShader:m.vertexShader,fragmentShader:G.common+'layout(location=0) out vec4 oC;\n'+(o.dpre||'')+(o.dfs||'void main(){oC=vec4(1.);}'),colorWrite:false});}
  return m;}
export async function gz(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const b=await r.arrayBuffer();const u=new Uint8Array(b);
  if(u[0]!==0x1f||u[1]!==0x8b)return u; // served already decoded
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
export async function img(url){const r=await fetch(url);if(!r.ok)throw new Error(url);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});}
export function pixels(im,s){const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,s,s);return x.getImageData(0,0,s,s).data;}
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const LAY={CUBE:1};

export const LS=(()=>{try{localStorage.gt_ok='1';return localStorage;}catch(e){let o={};try{o=JSON.parse(self.name||'{}');}catch(e){}return new Proxy(o,{set(t,k,v){t[k]=String(v);try{self.name=JSON.stringify(t);}catch(e){}return true;}});}})();
