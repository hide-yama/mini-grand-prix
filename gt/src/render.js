import * as THREE from 'three';
import {lodSet} from './lod.js';
import {U,G,Q,NC,LAY} from './core.js';
import {Pass,rt} from './sky.js';import {nearFirst,rank,Cone,far} from './less.js';
const V3=THREE.Vector3,M4=THREE.Matrix4;
export class Renderer{
 constructor(canvas){
  const R=this.R=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});
  if(Q.mobile)canvas.addEventListener('webglcontextrestored',()=>location.reload());R.autoClear=false;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=false;R.info.autoReset=false;this.less=7;/* 1: near things first, 2: no shadows that fall out of sight, 4: no dust in the mirror (see less.js) */R.setOpaqueSort(nearFirst(this));this.cone=new Cone;
  this.w=this.h=0;this.frame=0;this.cut=true;this.expo=.12;this.o={mb:1,dof:0,focus:6,sat:1.06,con:1.0,vig:.28,grain:.012,ev:0,warm:0,bloom:.055,flare:1};
  this.sm=[0,1,2].map(i=>{const s=Q.shadow*(i===2?1:1);const t=new THREE.WebGLRenderTarget(s,s,{depthBuffer:true,format:THREE.RedFormat,type:THREE.UnsignedByteType});t.depthTexture=new THREE.DepthTexture(s,s,THREE.UnsignedIntType);t.depthTexture.compareFunction=THREE.LessEqualCompare;t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.LinearFilter;U['uSM'+i].value=t.depthTexture;return t;});
  for(const t of this.sm){R.setRenderTarget(t);R.clear(true,true,false);}R.setRenderTarget(null);U.uSMi.value.x=1/Q.shadow;this.sc=[0,1,2].map(()=>new THREE.OrthographicCamera(-1,1,1,-1,1,1000));
  this.pvp=new M4;this.vp=new M4;this.jp=new M4;this.casters=[];this.idM=[...Array(14)].map(()=>new M4);this.idPrev=[...Array(14)].map(()=>new M4);this.idD=[...Array(14)].map(()=>new M4);
  const u=this.u={tC:{value:null},tD:{value:null},tH:{value:null},tA:{value:null},tV:{value:null},tB:{value:null},tE:{value:null},tF:{value:null},px:{value:new THREE.Vector2},uJ:{value:new THREE.Vector2},uIVP:{value:new M4},uPVP:{value:new M4},uCutF:{value:0},uIdD:{value:this.idD},
    uMb:{value:1},uK:{value:new THREE.Vector4},uK2:{value:new THREE.Vector4},uK3:{value:new THREE.Vector4},uSunS:{value:new THREE.Vector4},uDof:{value:new THREE.Vector4},uDt:{value:.016},uFade:{value:0},uRadial:{value:0},uLens:{value:0},uFlip:{value:0},...U};
  const REC=`uniform sampler2D tD;uniform mat4 uIVP;uniform float uNear,uFar;float lz(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
   vec3 wpos(vec2 uv,float d){vec4 p=uIVP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}`;
  this.pAO=new Pass(REC+`uniform vec2 px;void main(){vec2 c0=(floor(vUv/px+.01)+.5)*px;float d=textureLod(tD,c0,0.).r;if(d>.99999){oC=vec4(1.);return;}vec3 p=wpos(c0,d);float z=lz(d);
   vec3 r1=wpos(c0+vec2(px.x,0.),textureLod(tD,c0+vec2(px.x,0.),0.).r)-p,r2=p-wpos(c0-vec2(px.x,0.),textureLod(tD,c0-vec2(px.x,0.),0.).r);vec3 u1=wpos(c0+vec2(0.,px.y),textureLod(tD,c0+vec2(0.,px.y),0.).r)-p,u2=p-wpos(c0-vec2(0.,px.y),textureLod(tD,c0-vec2(0.,px.y),0.).r);
   vec3 n=normalize(cross(dot(r1,r1)<dot(r2,r2)?r1:r2,dot(u1,u1)<dot(u2,u2)?u1:u2));vec3 V=normalize(uCam-p);
   float rad=clamp(1.1/z*.9,3.*px.y,.22);vec2 b0=mod(floor(gl_FragCoord.xy),4.),b1=mod(b0,2.),b2=floor(b0*.5);float bj=(4.*mod(2.*b1.x+3.*b1.y,4.)+mod(2.*b2.x+3.*b2.y,4.)+.5)/16.;float an=bj*6.2832;float o=0.;float asp=px.x/px.y;
   for(int i=0;i<10;i++){float t=(float(i)+fract(bj*5.+.03))/10.;float a=an+float(i)*2.39996;vec2 q=c0+vec2(cos(a)*asp,sin(a))*rad*(t*t*.9+.03);float dd=textureLod(tD,q,0.).r;vec3 w=wpos(q,dd)-p;float l2=dot(w,w);float c=dot(w,n)-.012*z*.12-.01;o+=max(c,0.)/(l2+.02)*smoothstep(1.7,.3,sqrt(l2));}
   oC=vec4(clamp(1.-o*.15,0.,1.),z,0.,1.);}`,u);
  this.pVol=new Pass(G.atmos+`uniform vec4 uK;uniform sampler2DShadow uSM1,uSM2;uniform mat4 uSMat[3];uniform vec3 uCasc;`+REC+`void main(){float d=textureLod(tD,vUv,0.).r;vec3 p=wpos(vUv,d);vec3 v=p-uCam;float L=length(v);v/=L;L=min(L,uCasc.z*.85);float j=ign(gl_FragCoord.xy+5.588*mod(uFrame,16.));float a=0.,w=0.;
   for(int i=0;i<14;i++){float t=(float(i)+j)/14.;t=t*t*L;vec3 q=uCam+v*t;float s;float dw=2.*(float(i)+j)/14.*L/14.;if(t<uCasc.y*.9){vec3 c=(uSMat[1]*vec4(q,1.)).xyz;s=texture(uSM1,c);}else{vec3 c=(uSMat[2]*vec4(q,1.)).xyz;s=texture(uSM2,c);}float ds=exp(-max(q.y-uCam.y+6.,0.)*.03);a+=s*ds*dw*exp(-t*.004);w+=dw;}
   float c=dot(v,uSunDir);float g=.70;float ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796+.05;oC=vec4(uSunCol*ph*a*uK.x,1.);}`,u);
  this.pTAA=new Pass(REC+`uniform sampler2D tC,tH,tA,tV;uniform vec2 px;uniform mat4 uPVP;uniform vec2 uJ;uniform float uCutF;uniform mat4 uIdD[14];layout(location=1) out vec4 oV;
   vec3 ty(vec3 c){c=c/(1.+max(c.r,max(c.g,c.b)));return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}
   vec3 fy(vec3 y){float t=y.x-y.z;vec3 c=max(vec3(t+y.y,y.x+y.z,t-y.y),0.);return c/max(1.-max(c.r,max(c.g,c.b)),1e-4);}
   vec3 hist(vec2 uv){vec2 s=vec2(textureSize(tH,0)),px=1./s;vec2 p=uv*s,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2,w=w1+w2,o=w2/w;vec2 a=(c-1.)*px,b=(c+o)*px,d=(c+2.)*px;
    vec4 r=vec4(textureLod(tH,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(tH,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(tH,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(tH,vec2(d.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(tH,vec2(b.x,d.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
   void main(){
    #ifdef UP
    vec2 tv=vUv-uJ,b0=(floor(tv/px)+.5)*px;
    #else
    vec2 tv=vUv,b0=vUv;
    #endif
    vec2 bu=b0;float bd=1.;
    #ifdef UP
    for(int i=0;i<5;i++){vec2 q=b0+(i==0?vec2(0.):i<3?vec2(float(i)*2.-3.,-1.):vec2(float(i)*2.-7.,1.))*px;
    #else
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=b0+vec2(x,y)*px;
    #endif
    float d=textureLod(tD,q,0.).r;if(d<bd){bd=d;bu=q;}}
    float idf=textureLod(tC,bu,0.).a;int id=int(floor((1.-idf)*16.+.5));vec3 p=wpos(bu,bd);vec4 q=vec4(p,1.);if(id>0&&id<14)q=uIdD[id]*q;vec4 c=uPVP*q;vec2 pu=c.xy/c.w*.5+.5;vec2 vel=bu+uJ-pu;vec2 h=vUv-vel;
    float cd=textureLod(tD,b0,0.).r;float z=lz(cd);float ao=1.;
    #ifdef AO
    {float s=0.,ws=0.;vec2 hp=1./vec2(textureSize(tA,0)),bc=floor(b0/hp+.5)*hp;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.)*hp;vec2 a=textureLod(tA,bc+o,0.).rg;float w=1./(.02+abs(a.g-z)/z);s+=a.r*w;ws+=w;}ao=mix(s/ws,1.,smoothstep(60.,220.,z));}
    #endif
    vec3 vol=vec3(0.);
    #if defined(VOL)&&defined(UP)
    vol=textureLod(tV,tv+px*vec2(1.5,-1.),0.).rgb*.5+textureLod(tV,tv-px*vec2(1.5,-1.),0.).rgb*.5;
    #elif defined(VOL)
    vol=textureLod(tV,vUv,0.).rgb*.4+(textureLod(tV,vUv+px*vec2(3.,1.),0.).rgb+textureLod(tV,vUv+px*vec2(-1.,3.),0.).rgb+textureLod(tV,vUv-px*vec2(3.,1.),0.).rgb+textureLod(tV,vUv-px*vec2(-1.,3.),0.).rgb)*.15;
    #endif
    vec3 m1=vec3(0.),m2=vec3(0.),mn=vec3(9.),mx=vec3(-9.),cc=vec3(0.);float cw=0.,cm=0.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 s=ty(min(textureLod(tC,b0+vec2(x,y)*px,0.).rgb,vec3(3000.))*ao+vol);m1+=s;m2+=s*s;mn=min(mn,s);mx=max(mx,s);
     #ifdef UP
     vec2 e=(b0-tv)/px+vec2(x,y);float w=exp(-3.*dot(e,e));cc+=s*w;cw+=w;cm=max(cm,w);}
    cc/=cw;
     #else
     if(x==0&&y==0)cc=s;}
     #endif
    m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));float vl=length(vel/px);
    #ifdef UP
    float GAM=mix(2.2,1.3,clamp(vl*.12,0.,1.));
    #else
    float GAM=1.3;
    #endif
    vec3 lo=max(mn,m1-m2*GAM),hi=min(mx,m1+m2*GAM);
    float a=mix(.07,.16,clamp(vl*.04,0.,1.));
    #ifdef UP
    a*=.25+1.3*cm;
    #endif
    if(h.x<0.||h.y<0.||h.x>1.||h.y>1.)a=1.;a=max(a,uCutF);
    vec3 H=ty(hist(h));vec3 ctr=(lo+hi)*.5,e=(hi-lo)*.5+1e-5;vec3 r=H-ctr;vec3 k=abs(r/e);float mk=max(k.x,max(k.y,k.z));if(mk>1.)H=ctr+r/mk;
    vec3 o=fy(mix(H,cc,a));if(any(isnan(o))||any(isinf(o)))o=vec3(0.);oC=vec4(o,1.);oV=vec4(vel,z,id>0?1.:0.);}`,u,{...(Q.ao?{AO:1}:{}),...(Q.shafts?{VOL:1}:{}),...(Q.mobile?{UP:1}:{})});
  this.pMB=new Pass(`uniform sampler2D tC,tV;uniform vec2 px;uniform float uMb;uniform vec4 uDof;void main(){vec4 v=textureLod(tV,vUv,0.);vec2 mv=v.xy;float ml=length(mv/px);
   for(int i=0;i<DIL;i++){vec2 o=(h22(gl_FragCoord.xy+float(i)*17.)-.5)*px*36.;vec4 q=textureLod(tV,vUv+o,0.);float l=length(q.xy/px);if(l>ml*1.2&&q.z<v.z+.5){ml=l;mv=q.xy;}}
   vec3 c=textureLod(tC,vUv,0.).rgb;float w=1.;
   #ifdef DOF
   if(uDof.x>0.){float coc=clamp(abs(1./uDof.y-1./max(v.z,.1))*uDof.x,0.,uDof.z);float an=ign(gl_FragCoord.xy+uFrame*5.588)*6.283;for(int i=0;i<40;i++){float t=sqrt((float(i)+.5)/40.);float a=an+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*t;vec2 q=vUv+o*max(coc,uDof.z*.55)*px;float z=textureLod(tV,q,0.).z;float c2=clamp(abs(1./uDof.y-1./max(z,.1))*uDof.x,0.,uDof.z);float rr=t*max(coc,uDof.z*.55);float ww=(z<v.z-.3?smoothstep(rr-1.5,rr+1.,c2):smoothstep(rr-1.5,rr+1.,min(c2,coc)));vec3 s=min(textureLod(tC,q,0.).rgb,vec3(60.));ww*=1.+dot(s,vec3(.05));c+=s*ww;w+=ww;}c/=w;oC=vec4(c,1.);return;}
   #endif
   mv*=uMb;float mxl=.05;float L=length(mv);if(L>mxl)mv*=mxl/L;if(length(mv/px)>1.){float j=ign(gl_FragCoord.xy+uFrame*5.588)-.5;for(int i=0;i<MBN;i++){float t=(float(i)+.5+j)/float(MBN)-.5;vec2 q=vUv-mv*t;vec4 s=textureLod(tV,q,0.);float ww=(v.w>.5!=s.w>.5)?(s.w<.5&&v.w>.5?.0:.35):1.;if(v.w<.5&&s.w>.5&&length(s.xy/px)<2.)ww=0.;c+=textureLod(tC,q,0.).rgb*ww;w+=ww;}c/=w;}
   oC=vec4(c,1.);}`,u,{MBN:Q.tier>=2?14:Q.mobile?6:8,DIL:Q.mobile?2:4,DOF:1});
  this.pDn=new Pass(`uniform sampler2D tC;uniform vec2 px;uniform float uCutF;vec3 s(vec2 o){return min(textureLod(tC,vUv+o*px,0.).rgb,vec3(400.));}void main(){vec3 c=s(vec2(0.))*.125+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125;oC=vec4(c,1.);}`,u);
  this.pUp=new Pass(`uniform sampler2D tC;uniform vec2 px;uniform vec4 uK;vec3 s(vec2 o){return textureLod(tC,vUv+o*px,0.).rgb;}void main(){oC=vec4((s(vec2(0.))*4.+(s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,1.))+s(vec2(0.,-1.)))*2.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))/16.*uK.x,1.);}`,u,{},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
  this.pEx=new Pass(`uniform sampler2D tC,tE;uniform float uDt,uCutF;uniform vec4 uK;void main(){float s=0.,w=0.;for(int y=0;y<12;y++)for(int x=0;x<20;x++){vec2 u=(vec2(x,y)+.5)/vec2(20.,12.);float k=exp(-dot((u-vec2(.5,.42))*vec2(1.5,2.),(u-vec2(.5,.42))*vec2(1.5,2.))*1.6);vec3 c=textureLod(tC,u,0.).rgb;s+=log2(clamp(dot(c,vec3(.2126,.7152,.0722)),1e-4,40.))*k;w+=k;}float l=exp2(s/w);float t=.20/max(pow(l,.80)*uK.x,1e-3);t=clamp(t,uK.y,uK.z);float p=texelFetch(tE,ivec2(0),0).r;float r=uCutF>.5||p<=0.?1.:1.-exp(-uDt*(t<p?2.6:1.3));oC=vec4(mix(p,t,r),l,0.,1.);}`,u);
  this.pFin=new Pass(`uniform sampler2D tC,tB,tE,tD;uniform vec2 px;uniform vec4 uK,uK2,uK3,uSunS;uniform float uFade,uRadial,uLens,uFlip;
   vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=m*v;v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return v;}
   vec3 agi(vec3 v){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return m*v;}
   vec3 look(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c*uK3.x,0.),vec3(uK2.y));return l+(c-l)*uK2.x;}
   vec2 dirt(vec2 uv){vec2 o=vec2(0.);
    #ifdef LENS
    for(int k=0;k<3;k++){float s=float(k)*5.+7.;vec2 g=uv*vec2(s*1.7,s*.8);g.y+=uTime*(.0+.35*float(k))*.35;vec2 i=floor(g),f=fract(g)-.5;vec3 r=vec3(h22(i+float(k)*31.),h12(i*1.7+3.));float life=fract(r.z*7.+uTime*(.18+.3*r.x));vec2 q=f-(r.xy-.5)*.6;q.x*=.9;q.y*=mix(1.,.55,float(k)*.4);float d=length(q);float R=.16*r.z*(1.-life*.7)*step(.45,r.y);float m=R>.012?1.-smoothstep(R*.6,R,d):0.;o+=q*m*1.4;}
    #endif
    return o*uLens;}
   void main(){vec2 uv=mix(vUv,1.-vUv,uFlip);vec2 o=dirt(uv);uv+=o*.35;vec2 cc=uv-.5;float r2=dot(cc,cc);
    vec3 c;float ca=.0012*r2*uK3.w;c.r=textureLod(tC,uv+cc*ca*2.,0.).r;c.g=textureLod(tC,uv,0.).g;c.b=textureLod(tC,uv-cc*ca*2.,0.).b;
    vec3 n=(textureLod(tC,uv+vec2(px.x,0.),0.).rgb+textureLod(tC,uv-vec2(px.x,0.),0.).rgb+textureLod(tC,uv+vec2(0.,px.y),0.).rgb+textureLod(tC,uv-vec2(0.,px.y),0.).rgb)*.25;
    {vec3 a=c/(1.+c),b=n/(1.+n);vec3 q=clamp(a+(a-b)*SHP,0.,.9995);c=mix(c,q/(1.-q),step(max(c.r,max(c.g,c.b)),40.));}
    vec3 b=textureLod(tB,uv,0.).rgb;c=mix(c,b,uK.y);
    float vis=uSunS.z;if(vis>0.){float oc=0.;for(int i=0;i<9;i++)oc+=step(.99999,textureLod(tD,uSunS.xy+vec2(i%3-1,i/3-1)*px*4.,0.).r);vis*=oc/9.;vec2 s=uSunS.xy,ax=.5-s;float as=px.y/px.x;vec3 f=vec3(0.);
     for(int i=0;i<5;i++){float t=.45+float(i)*.42;vec2 g=(uv-(s+ax*t*1.25));g.x*=as;float R=.018+.03*fract(float(i)*.37+.2);float d=length(g);f+=smoothstep(R,R*.86,d)*(.25+.75*smoothstep(R*.5,R,d))*mix(vec3(.9,.55,.25),vec3(.3,.65,.9),fract(float(i)*.61))*.035;}
     vec2 g=uv-s;g.x*=as;float d=length(g);float an=atan(g.y,g.x);f+=vec3(1.,.8,.55)*exp(-d*7.)*.30*(.85+.15*sin(an*14.)*sin(an*9.+1.));f+=vec3(1.,.75,.5)*exp(-abs(g.y)*220.)*exp(-abs(g.x)*3.)*.06;c+=f*uSunCol*vis*uK3.y*.32;}
    float ex=texelFetch(tE,ivec2(0),0).r*exp2(uK2.w);c*=ex;c*=mix(1.,smoothstep(.95,.12,r2*1.25),uK2.z);
    c*=vec3(1.045,1.,.955);c=agx(c);c=look(c);c=agi(c);c=clamp(c,0.,1.);c=pow(c,vec3(2.2));
    c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(h12(gl_FragCoord.xy+fract(uTime)*317.)-.5)*uK.z*(1.-.5*c);c*=1.-uFade;oC=vec4(c,1.);}`,u,{SHP:Q.mobile?'.95':'.55',...(Q.tier>=1?{LENS:1}:{})});
  this.te=[0,1].map(()=>rt(1,1,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}));
 }
 // two pictures on one screen: every picture keeps its own targets, shadow boxes and history
 use(k){const KEY=['w','h','ow','oh','main','ao','vol','hist','mb','bl','prevD','te','sm','sc','pvp','idM','idPrev','idD','frame','cut','rect','smat','smi'];k|=0;this.vk??=0;if(k===this.vk)return;this.vs??=[{},null];this.smat=U.uSMat.value;this.smi=U.uSMi.value;const o=this.vs[this.vk]={};for(const q of KEY)o[q]=this[q];
  let n=this.vs[k];if(!n){n={w:0,h:0,ow:0,oh:0,bl:[],pvp:new M4,frame:0,cut:true,smat:[new M4,new M4,new M4],smi:U.uSMi.value.clone(),sc:[0,1,2].map(()=>new THREE.OrthographicCamera(-1,1,1,-1,1,1000)),te:this.te.map(t=>t.clone()),
   sm:this.sm.map(a=>{const s=a.width,t=new THREE.WebGLRenderTarget(s,s,{depthBuffer:true,format:THREE.RedFormat,type:THREE.UnsignedByteType});t.depthTexture=new THREE.DepthTexture(s,s,THREE.UnsignedIntType);t.depthTexture.compareFunction=THREE.LessEqualCompare;t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.LinearFilter;this.R.initRenderTarget(t);return t;})};for(const q of['idM','idPrev','idD'])n[q]=[...Array(14)].map(()=>new M4);}
  for(const q of KEY)this[q]=n[q];this.vk=k;U.uSMat.value=this.smat;U.uSMi.value=this.smi;this.sm.forEach((t,i)=>{U['uSM'+i].value=t.depthTexture;});this.u.uIdD.value=this.idD;if(this.w){U.uRes.value.set(this.w,this.h);U.uLb.value=Math.max(-1,Math.log2(this.w/this.ow));}}
 // w,h: size the scene is drawn at. ow,oh: size of the finished picture (phones rebuild it over several frames)
 size(w,h,ow=w,oh=h){w=Math.max(2,w|0);h=Math.max(2,h|0);if(w===this.w&&h===this.h&&ow===this.ow&&oh===this.oh)return;const d=t=>t&&t.dispose(),same=ow===this.ow&&oh===this.oh;this.w=w;this.h=h;this.ow=ow;this.oh=oh;if(!same&&!this.rect){this.R.setPixelRatio(1);this.R.setSize(ow,oh,false);}
  [this.main,this.ao,this.vol,...(same?[]:[...(this.hist||[]),this.mb]),...(this.bl||[]),this.prevD].forEach(d);
  this.main=rt(w,h,{depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.main.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  this.main2=null;this.ao=rt(w>>1,h>>1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:THREE.HalfFloatType});this.vol=rt(w>>2,h>>2);
  if(!same){this.hist=[0,1].map(()=>rt(ow,oh,{count:2}));this.mb=rt(ow,oh);this.cut=true;}this.bl=[];let a=w>>1,b=h>>1;for(let i=0;i<6&&a>4&&b>4;i++){this.bl.push(rt(a,b));a>>=1;b>>=1;}
  this.prevD=rt(w>>1,h>>1,{type:THREE.FloatType,format:THREE.RedFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  this.pCopy=this.pCopy||new Pass(`uniform sampler2D tD;void main(){oC=vec4(textureLod(tD,vUv,0.).r);}`,this.u);U.uRes.value.set(w,h);U.uLb.value=Math.max(-1,Math.log2(w/ow));}
 collect(scene){this.casters=[];scene.traverse(o=>{if(o.isMesh&&o.userData.cast!==false&&(o.userData.depth||o.material.userData&&o.material.userData.depth)){o.userData.dm=o.userData.depth||o.material.userData.depth;this.casters.push(o);}});}
 shadows(scene,cam){
  const R=this.R,s=U.uSunDir.value,cc=U.uCasc.value,rad=[cc.x,cc.y,cc.z],f=this.frame;if(!this.casters.length)this.collect(scene);
  if(this.less&2)this.cone.set(cam,s,cc.z);const fw=new V3;cam.getWorldDirection(fw);
  for(let i=0;i<NC;i++){if(!this.cut&&!this.still&&(Q.mobile?i===1&&f%3||i===2&&f%9!==1:this.rect?i===1&&f%4!==(this.vk?2:0)||i===2&&f%12!==(this.vk?7:1):i===1&&f%2||i===2&&f%6!==1))continue;
   const r=rad[i]*1.0,c=this.sc[i];const ctr=cam.position.clone().addScaledVector(fw,r*(i===2?.45:.42)); // bias the box ahead of the view
   const R2=r*(i===2?.72:.72);const far=i===2?900:420;c.left=c.bottom=-R2;c.right=c.top=R2;c.near=1;c.far=far*2;
   c.position.copy(ctr).addScaledVector(s,far);c.up.set(0,1,0);if(Math.abs(s.y)>.99)c.up.set(1,0,0);c.lookAt(ctr);c.updateMatrixWorld();c.updateProjectionMatrix();
   lodSet(i,cam);const tx=2*R2/Q.shadow;const v=ctr.clone().applyMatrix4(c.matrixWorldInverse);const dx=v.x-Math.round(v.x/tx)*tx,dy=v.y-Math.round(v.y/tx)*tx; // snap
   const o=new V3(0,0,0).applyMatrix4(c.matrixWorldInverse);const ox=o.x-Math.round(o.x/tx)*tx,oy=o.y-Math.round(o.y/tx)*tx;
   c.position.add(new V3().setFromMatrixColumn(c.matrixWorld,0).multiplyScalar(ox)).add(new V3().setFromMatrixColumn(c.matrixWorld,1).multiplyScalar(oy));c.updateMatrixWorld();
   const m=U.uSMat.value[i];m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
   const sv=[];for(const o of this.casters){const mm=o.material;sv.push(mm,o.visible,o.layers.mask);const cs=o.userData.casc;if(cs&&!cs[i]||i&&this.less&2&&o.visible&&!this.cone.reaches(o))o.visible=false;o.material=o.userData.dm;if(o.userData.shLay)o.layers.enable(0);}
   this.lights=[];const hid=[];scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.visible&&!o.userData.dm){hid.push(o);o.visible=false;}});
   // meshes that carry children keep them hidden too; cars are flat groups so this is safe
   R.setRenderTarget(this.sm[i]);R.clear(true,true,false);R.render(scene,c);
   for(const o of hid)o.visible=true;let k=0;for(const o of this.casters){o.material=sv[k++];o.visible=sv[k++];o.layers.mask=sv[k++];}
   const tex=2*R2/Q.shadow;U.uSMi.value.setComponent(i+1,tex*(i===2?2.2:1.6));}
 }
 render(scene,cam,dt){
  const R=this.R,u=this.u,o=this.o,w=this.w,h=this.h,f=this.frame++;R.info.reset();
  cam.updateMatrixWorld();U.uCam.value.setFromMatrixPosition(cam.matrixWorld);U.uNear.value=cam.near;U.uFar.value=cam.far;U.uFrame.value=f%1024;U.uSSR.value=Q.ssr&&!this.cut?1:0;
  if(this.cut){this.pvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);for(let i=0;i<14;i++)this.idPrev[i].copy(this.idM[i]);}
  for(let i=1;i<14;i++)this.idD[i].copy(this.idM[i]).invert().premultiply(this.idPrev[i]);
  this.shadows(scene,cam);
  const vp=new M4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uPrevVP.value.copy(this.pvp);
  const hal=(i,b)=>{let r=0,q=1/b;i++;while(i){r+=q*(i%b);i=Math.floor(i/b);q/=b;}return r-.5;};const jx=Q.taa?hal(f%16,2):0,jy=Q.taa?hal(f%16,3):0;
  u.uJ.value.set(jx/w,jy/h);const P=cam.projectionMatrix,s8=P.elements[8],s9=P.elements[9];P.elements[8]+=jx*2/w;P.elements[9]+=jy*2/h;cam.projectionMatrixInverse.copy(P).invert();U.uVP.value.multiplyMatrices(P,cam.matrixWorldInverse);
  u.px.value.set(1/w,1/h);u.uCutF.value=this.cut?1:0;u.uDt.value=dt;
  U.uPrevCol.value=this.hist[f&1].textures[0];U.uPrevDep.value=this.prevD.texture;
  if(this.less&1&&(this.cut||f%4===0))rank(scene,cam.position);lodSet('main',cam);R.setRenderTarget(this.main);R.clear(true,true,false);R.render(scene,cam);
  u.uIVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);u.uPVP.value.copy(this.pvp);u.tD.value=this.main.depthTexture;
  if(Q.ao)this.pAO.draw(R,this.ao);if(Q.shafts){u.uK.value.x=o.shaft??.0008;this.pVol.draw(R,this.vol);}
  u.tC.value=this.main.texture;u.tH.value=this.hist[f&1].textures[0];u.tA.value=this.ao.texture;u.tV.value=this.vol.texture;
  const H=this.hist[1-(f&1)];this.pTAA.draw(R,H);
  this.pCopy.draw(R,this.prevD);
  P.elements[8]=s8;P.elements[9]=s9;cam.projectionMatrixInverse.copy(P).invert();
  let src=H.textures[0];u.tV.value=H.textures[1];const ow=this.ow,oh=this.oh;u.px.value.set(1/ow,1/oh);
  if(o.mb>0||o.dof>0){u.tC.value=src;u.uMb.value=this.cut?0:o.mb;u.uDof.value.set(o.dof*oh*.02,o.focus,oh*.022,0);this.pMB.draw(R,this.mb);src=this.mb.texture;}
  let q=src,pw=ow,ph=oh;for(const b of this.bl){u.tC.value=q;u.px.value.set(1/pw,1/ph);this.pDn.draw(R,b);q=b.texture;pw=b.width;ph=b.height;}
  const te=this.te;u.tC.value=this.bl[Math.min(2,this.bl.length-1)].texture;u.tE.value=te[f&1].texture;u.uK.value.set(o.exk??1,o.exmin??.012,o.exmax??2.2,0);this.pEx.draw(R,te[1-(f&1)]);
  for(let i=this.bl.length-1;i>0;i--){const b=this.bl[i];u.tC.value=b.texture;u.px.value.set(1/b.width,1/b.height);u.uK.value.x=.72;this.pUp.draw(R,this.bl[i-1]);}
  // final grade
  u.tC.value=src;u.tB.value=this.bl[0].texture;u.tE.value=te[1-(f&1)].texture;u.px.value.set(1/ow,1/oh);
  const sp=U.uSunDir.value.clone().multiplyScalar(8000).add(cam.position).project(cam);const fwd=new V3;cam.getWorldDirection(fwd);const on=fwd.dot(U.uSunDir.value)>0&&Math.abs(sp.x)<1.2&&Math.abs(sp.y)<1.2;u.uSunS.value.set(sp.x*.5+.5,sp.y*.5+.5,on&&this.sunVis!==0?(this.sunVis??1):0,0);
  u.uK.value.set(1,o.bloom*.34,o.grain,0);u.uK2.value.set(o.sat*1.16,1.22*o.con,o.vig,o.ev);u.uK3.value.set(1.06,o.flare*.05,0,1);
  if(this.rect){const q=this.rect;R.setRenderTarget(null);R.setViewport(q.x,q.y,q.w,q.h);u.uFlip.value=q.flip?1:0;this.pFin.draw(R,null);R.setViewport(0,0,q.W,q.H);}else{u.uFlip.value=0;this.pFin.draw(R,null);}
  this.pvp.copy(vp);for(let i=1;i<14;i++)this.idPrev[i].copy(this.idM[i]);this.cut=false;
 }
}
