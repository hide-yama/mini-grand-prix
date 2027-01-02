import * as THREE from 'three';
import {U,G,Q} from './core.js';import {RD} from './road.js';
const quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
quad.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e9);
const cam=new THREE.Camera();
export class Pass{constructor(fs,uniforms={},defines={},o={}){this.m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,defines,depthTest:false,depthWrite:false,...o,
  vertexShader:'out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:G.common+'in vec2 vUv;layout(location=0) out vec4 oC;\n'+fs});
  this.mesh=new THREE.Mesh(quad,this.m);this.mesh.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.mesh);this.u=this.m.uniforms;}
  draw(r,t){r.setRenderTarget(t);r.render(this.s,cam);}}
export const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
const ATM=`
const float RG=6360.,RT=6460.;
const vec3 bR=vec3(5.802,13.558,33.1)*1e-3;const float bM=3.996e-3;const vec3 bO=vec3(.650,1.881,.085)*1e-3;
uniform float uMie,uAng;
vec2 dens(float h){return vec2(exp(-h/8.),exp(-h/1.2)*uMie);}
float ozo(float h){return max(0.,1.-abs(h-25.)/15.);}
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,q=b*b-c;if(q<0.)return vec2(-1.);q=sqrt(q);return vec2(-b-q,-b+q);}
vec3 trans(vec3 p,vec3 d){vec2 g=rs(p,d,RG);if(g.x>0.)return vec3(0.);float t=rs(p,d,RT).y,s=t/16.;vec3 od=vec3(0.);
 for(int i=0;i<16;i++){float h=length(p+d*(float(i)+.5)*s)-RG;vec2 e=dens(h);od+=(bR*e.x+bM*1.11*e.y+bO*ozo(h))*s;}return exp(-od);}
float pR(float c){return 3./(16.*PI)*(1.+c*c);}
float pM(float c,float g){float k=3./(8.*PI)*(1.-g*g)/(2.+g*g);return k*(1.+c*c)/pow(1.+g*g-2.*g*c,1.5);}
vec3 E0(){return vec3(1.474,1.850,1.912)*13.;}
vec3 scat(vec3 o,vec3 d,vec3 sun){float t=rs(o,d,RT).y;vec2 g=rs(o,d,RG);bool gr=g.x>0.;if(gr)t=g.x;
 vec3 L=vec3(0.),T=vec3(1.);float c=dot(d,sun);float a=pR(c),m=pM(c,.80);float pt=0.;
 for(int i=0;i<40;i++){float f=(float(i)+1.)/40.;float nt=t*f*f;float s=nt-pt;vec3 p=o+d*(pt+s*.4);pt=nt;float h=max(length(p)-RG,0.);vec2 e=dens(h);
  vec3 sR=bR*e.x;float sM=bM*e.y;vec3 ex=sR+sM*1.11+bO*ozo(h);vec3 ts=trans(p,sun);
  float mu=dot(normalize(p),sun);vec3 ms=vec3(.72,.86,1.)*smoothstep(-.14,.40,mu)*.30*exp(-h*.05);
  vec3 S=(ts*(sR*a+sM*m)+ms*(sR+sM)/ (4.*PI)*2.6)*E0();vec3 st=exp(-ex*s);L+=T*(S-S*st)/max(ex,vec3(1e-6));T*=st;}
 if(gr){L+=T*vec3(.06,.075,.09)*trans(o+d*t,sun)*max(sun.y,0.)*E0()/PI;}
 return L;}
`;
const NOI=`
uniform highp sampler3D uN3;
float wcl(vec3 p){return textureLod(uN3,p,0.).r;}
`;
const CLOUD=ATM+NOI+G.atmos+`
uniform float uCov,uCDen,uHigh;uniform vec2 uOff;uniform vec3 uAmbC,uSunC;
float cd(vec3 p,float h,bool det){ // p in km
 vec2 w=p.xz+uOff;float cv=textureLod(uNoise,w*.021,1.).r*.60+textureLod(uNoise,w*.075+.3,1.).r*.32+textureLod(uN3,vec3(w*.11,.5).xzy,0.).r*.10;
 float cov=smoothstep(.62-uCov*.5,1.02-uCov*.5,cv);float prof=smoothstep(0.,.12,h)*smoothstep(1.,.35+.4*cov,h);
 float b=textureLod(uN3,vec3(w.x,p.y,w.y)*.42,0.).r;float d=cov*1.25*prof-(1.-b)*.62;if(d<=0.)return 0.;
 if(det){float e=textureLod(uN3,vec3(w.x,p.y,w.y)*1.9+.1,0.).g;d-=(1.-e)*.24*(1.-clamp(d*1.6,0.,1.));float e2=textureLod(uN3,vec3(w.x,p.y,w.y)*5.3,0.).g;d-=(1.-e2)*.09*(1.-clamp(d*2.,0.,1.));}
 return max(d,0.)*uCDen;}
void main(){
 vec2 uv=vUv;float az=(uv.x-.5)*2.*PI;float el=uv.y*uv.y*PI*.5;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
 vec3 o=vec3(0.,RG+.02,0.);float B=1.35,H=1.5;
 float t0=rs(o,d,RG+B).y,t1=rs(o,d,RG+B+H).y;vec3 L=vec3(0.);float T=1.;float tw=0.,ta=0.;
 if(t0<70.){t1=min(t1,t0+14.);int N=72;float s=(t1-t0)/float(N);float t=t0+s*h12(gl_FragCoord.xy);
  float c=dot(d,uSunDir);float ph=mix(pM(c,.75),pM(c,-.25),.42)*.9+.028;float ph2=.075;
  for(int i=0;i<72;i++){vec3 p=o+d*t;float h=(length(p)-RG-B)/H;vec3 q=vec3(p.x,p.y-RG,p.z);float de=cd(q,h,true);
   if(de>.001){float ls=.0,st=.09;vec3 lp=q;float lod=0.;for(int k=0;k<6;k++){lp+=uSunDir*st;float lh=(lp.y-B)/H;if(lh>1.)break;lod+=cd(lp,lh,k<2)*st;st*=1.55;}
    float od=lod*34.;float be=exp(-od)*ph+exp(-od*.32)*ph2*.8+exp(-od*.09)*.022;float pw=1.-exp(-de*22.);
    vec3 S=(uSunC*be*mix(1.,pw,.35*(1.-max(c,0.)))+uAmbC*(.35+.65*h))*1.;float ex=de*34.;float st2=exp(-ex*s);L+=T*S*(1.-st2);ta+=T*(1.-st2)*t;tw+=T*(1.-st2);T*=st2;if(T<.01)break;}
   t+=s;}
 }
 float A=1.-T;
 // aerial fade towards the horizon
 float dist=tw>0.?ta/tw:60.;float f=1.-exp(-dist*.030);vec3 hz=textureLod(uSkyLut,skyUV(normalize(vec3(d.x,max(d.y*.6,.02),d.z))),0.).rgb;L=mix(L,hz*A,f);
 // high cirrus
 float tc=rs(o,d,RG+8.).y;if(tc<140.){vec2 p=(d.xz*tc)*.011+uOff*.004;vec2 w=vec2(textureLod(uNoise,p*.35,0.).g,textureLod(uNoise,p*.35+.5,0.).g)-.5;
  float n=textureLod(uNoise,vec2(p.x*.10,p.y*.42)+w*.05,0.).g*.55+textureLod(uNoise,p*vec2(.12,.9)+w*.08,0.).g*.25+textureLod(uNoise,p*vec2(.25,1.3),0.).b*.20;float m=textureLod(uNoise,p*.16+.7,0.).r;
  float ci=smoothstep(.42,.95,n)*smoothstep(.35,.7,m)*uHigh*exp(-tc*.009);float c=dot(d,uSunDir);vec3 C=uSunC*(pM(c,.6)*.5+.05)+uAmbC*.55;L+=T*C*ci;A=1.-(1.-A)*(1.-ci);}
 oC=vec4(L,A);}
`;
const AUR=()=>RD.cfg.snow&&!RD.cfg.noaur?`if(uNight>.5&&d.y>.03){vec3 A=vec3(0.);float t=uTime*.012;for(int i=0;i<14;i++){float f=float(i)/13.;float h=.55+.55*f;vec2 q=d.xz/(d.y+.10)*h;float w=textureLod(uNoise,q*.022+vec2(t,.3*t),0.).r;float n=textureLod(uNoise,vec2(q.x*.030+w*.22-t*.5,q.y*.012+w*.16)+.2,0.).g;float b=smoothstep(.075,.0,abs(n-.52))*(.45+.9*textureLod(uNoise,vec2(q.x*.25+q.y*.1+t*3.,w),0.).b);A+=b*exp(-f*2.3)*mix(vec3(.10,1.,.42),vec3(.55,.18,.95),smoothstep(.25,.95,f));}c+=A*.022*smoothstep(.5,.85,uNight)*smoothstep(.03,.22,d.y)*(1.-.4*smoothstep(.75,1.,d.y));}\n`:'';
const SKYFS=()=>`
uniform sampler2D uClA,uStars;uniform float uDisc;uniform vec3 uSunT,uMoonDir;uniform float uFuji;
float n1(float x){return textureLod(uNoise,vec2(x,.37),0.).r;}
vec3 skyFull(vec3 d,bool disc){
 vec3 c=skyLut(d);
 if(uNight>.01&&d.y>0.){vec2 g=skyUV(d)*vec2(900.,420.);vec2 i=floor(g);float r=h12(i);vec2 f=fract(g)-.5-(h22(i+7.)-.5)*.7;float s=step(.985,r)*exp(-dot(f,f)*mix(60.,18.,fract(r*71.)))*(.3+2.5*pow(fract(r*917.),6.));
  float mw=textureLod(uNoise,d.xz/(d.y+.6)*.28,0.).r*exp(-pow(dot(d,normalize(vec3(.6,.35,-.7))),2.)*9.);c+=(s*vec3(.9,.95,1.1)*.12+mw*vec3(.010,.011,.016)*.8)*uNight*smoothstep(0.,.25,d.y);
  float m=dot(d,uMoonDir);c+=uNight*vec3(.75,.85,1.)*(smoothstep(.99988,.99992,m)*2.2+.02*pow(max(m,0.),300.)+.008*pow(max(m,0.),20.));}
 ${AUR()}${RD.cfg.city?'c+=uNight*(vec3(.030,.019,.013)*exp(-max(d.y,0.)*7.)+vec3(.003,.003,.005)*exp(-max(d.y,0.)*2.));':''}float cs=dot(d,uSunDir);
 if(disc&&uDisc>0.){c+=uSunT*uDisc*smoothstep(.999955,.999972,cs)*600.;}
 // Mt. Fuji on the northern/western horizon
 float az=atan(d.z,d.x);float da=az-uFuji;da=mod(da+PI,2.*PI)-PI;float el=d.y;float w=abs(da);
 float prof=.118*exp(-w*7.2)+.012;prof=min(prof,.0985+.0016*n1(az*9.));prof+=(.0035*(n1(az*2.7)-.5)+.0012*(n1(az*13.)-.5))*smoothstep(.0,.06,w);
 float rg=.021+.022*n1(az*.55+.2)+.008*n1(az*2.3)+.0025*n1(az*9.);
 vec3 hz=skyLut(normalize(vec3(d.x,.03,d.z)));float shd=dot(normalize(vec3(-sign(da)*sin(uFuji)*-1.,.6,cos(uFuji)*-sign(da)*-1.)),uSunDir)*.5+.5;
 if(uFuji>-90.&&el<prof&&w<.75){float t=el/.1;float str=n1(da*22.+el*3.)*.5+n1(da*61.-el*9.)*.5;float snow=smoothstep(.050,.078,el+(str-.5)*.055);
  vec3 b=mix(vec3(.030,.045,.075),vec3(.80,.86,.95),snow);vec3 lit=b*(uSunCol*.22*shd*(.65+.7*(str-.2))+hz*.5);float haze=mix(.93,.62,smoothstep(0.,.07,el));c=mix(lit,hz,haze*.86);}
 if(el<rg&&uFuji>-90.){vec3 b=vec3(.05,.07,.06)*(uSunCol*.10+hz*.5);c=mix(b,hz,.80);}
 vec2 uv=vec2(az/(2.*PI)+.5,sqrt(max(asin(clamp(d.y,0.,1.)),0.)/(PI*.5)));vec4 cl=textureLod(uClA,uv,0.);
 float k=smoothstep(.0,.02,d.y);c=c*(1.-cl.a*k)+cl.rgb*k${RD.cfg.city?'+uNight*cl.a*k*vec3(.014,.010,.009)*exp(-max(d.y,0.)*2.)':''};
 return c;}
`;
export class Sky{
 constructor(R){this.R=R;const f=THREE.RepeatWrapping;
  this.lut=rt(256,192,{wrapS:f});U.uSkyLut.value=this.lut.texture;
  this.pLut=new Pass(ATM+`uniform float uOver;void main(){float az=(vUv.x-.5)*2.*PI;float v=vUv.y*2.-1.;float el=sign(v)*v*v*PI*.5;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
   vec3 sc=scat(vec3(0.,RG+.05,0.),d,uSunDir);float sl=dot(sc,vec3(.3,.55,.15));sc=mix(sc,sl*vec3(.95,1.,1.05)*mix(1.,.55+.35*max(d.y,0.),uOver),uOver);oC=vec4(sc+vec3(.0030,.0048,.0095)*uNight*(1.+.6*exp(-abs(el)*4.)),1.);}`,{...U,uMie:{value:1.4},uAng:{value:0},uOver:{value:0}});
  this.pTr=new Pass(ATM+`void main(){oC=vec4(trans(vec3(0.,RG+.05,0.),uSunDir)*E0(),1.);}`,{...U,uMie:this.pLut.u.uMie,uAng:{value:0}});
  this.tr=new THREE.WebGLRenderTarget(1,1,{type:THREE.FloatType,depthBuffer:false});
  this.n3=new THREE.WebGL3DRenderTarget(96,96,96,{type:THREE.UnsignedByteType,depthBuffer:false});
  const t=this.n3.texture;t.wrapS=t.wrapT=t.wrapR=f;t.minFilter=t.magFilter=THREE.LinearFilter;
  const p=new Pass(`uniform float uZ;
   vec3 hh(vec3 p,float n){uvec3 v=uvec3(mod(p,n)+.5)+uvec3(uint(n)*7u,uint(n)*13u,uint(n)*29u);v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v>>8u)/16777216.;}
   float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float m=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+hh(i+g,n)-f;m=min(m,dot(r,r));}return 1.-sqrt(m);}
   float vh(vec3 p,float n){vec3 i=floor(p*n),f=fract(p*n);f=f*f*(3.-2.*f);float r=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,o);r+=hh(i+o,n).x*w.x*w.y*w.z;}return r;}
   void main(){vec3 p=vec3(vUv,uZ);float w=wo(p,4.)*.625+wo(p,8.)*.25+wo(p,16.)*.125;float per=vh(p,4.)*.5+vh(p,8.)*.3+vh(p,16.)*.2;
    float b=clamp(per*.45+w*.75-.05,0.,1.);float d=wo(p,6.)*.6+wo(p,12.)*.3+wo(p,24.)*.1;oC=vec4(b,d,0.,1.);}`,{uZ:{value:0}});
  for(let i=0;i<96;i++){p.u.uZ.value=(i+.5)/96;R.setRenderTarget(this.n3,i);R.render(p.s,cam);}
  this.cl=[0,1].map(()=>rt(Q.tier>=2?2048:1280,Q.tier>=2?640:400,{wrapS:f}));
  this.pCl=new Pass(CLOUD,{...U,uMie:this.pLut.u.uMie,uAng:{value:0},uN3:{value:t},uCov:{value:.5},uCDen:{value:1},uHigh:{value:.8},uOff:{value:new THREE.Vector2(3,5)},uAmbC:{value:new THREE.Vector3},uSunC:{value:new THREE.Vector3}});
  this.su={uClA:{value:this.cl[0].texture},uDisc:{value:1},uSunT:{value:new THREE.Vector3},uMoonDir:{value:new THREE.Vector3(-.4,.45,-.8).normalize()},uFuji:{value:-2.55}};
  const g=new THREE.BufferGeometry();g.setAttribute('position',quad.attributes.position);
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...this.su,uIPV:{value:new THREE.Matrix4}},depthWrite:false,depthFunc:THREE.LessEqualDepth,
   vertexShader:'out vec3 vD;uniform mat4 uIPV;void main(){vec4 a=uIPV*vec4(position.xy,1.,1.);vD=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,.999999,1.);}',
   fragmentShader:G.common+G.atmos+SKYFS()+'in vec3 vD;layout(location=0) out vec4 oC;void main(){oC=vec4(min(skyFull(normalize(vD),uDisc>0.),vec3(4000.)),1.);}'}));
  this.mesh.frustumCulled=false;this.mesh.renderOrder=50;
  this.mesh.onBeforeRender=(r,s,c)=>{const m=this.mesh.material.uniforms.uIPV.value;m.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);this.mesh.material.uniformsNeedUpdate=true;};
  this.envS=new THREE.Scene();const em=this.mesh.clone();em.material=this.mesh.material;em.onBeforeRender=this.mesh.onBeforeRender;this.envS.add(em);
  this.env=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  this.cc=new THREE.CubeCamera(.1,100,this.env);U.uEnv.value=this.env.texture;U.uEnvMax.value=7;
 }
 set(o){ // {el,az,cov,mie,...}
  const R=this.R,e=o.el*Math.PI/180,a=o.az*Math.PI/180;this.o=o;
  const sun=new THREE.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));
  U.uSunDir.value.copy(sun);U.uNight.value=o.night||0;this.pLut.u.uOver.value=o.over||0;this.pLut.u.uMie.value=o.mie??1.4;
  this.pLut.draw(R,this.lut);this.pTr.draw(R,this.tr);const b=new Float32Array(4);R.readRenderTargetPixels(this.tr,0,0,1,1,b);
  const T=new THREE.Vector3(b[0],b[1],b[2]);this.su.uSunT.value.copy(T);
  this.su.uDisc.value=o.night?0:(o.sunK??1);
  const dim=o.sunK??1;U.uSunCol.value.copy(T).multiplyScalar(dim);
  if(o.moon)this.su.uMoonDir.value.set(...o.moon).normalize();
  if(o.night){U.uSunDir.value.copy(this.su.uMoonDir.value);U.uSunCol.value.set(.055,.068,.095).multiplyScalar((o.over||0)>.5||o.cov>1?3:9.);}
  const c=this.pCl.u;c.uCov.value=o.cov??.5;c.uCDen.value=o.cden??1;c.uHigh.value=o.high??.8;
  c.uSunC.value.copy(T).multiplyScalar(o.night?.02:Math.max(dim,.18));const zen=this.sample(.5,.93),hor=this.sample(.1,.62);
  c.uAmbC.value.set((zen[0]+hor[0])*.5,(zen[1]+hor[1])*.5,(zen[2]+hor[2])*.5).multiplyScalar(o.cloudAmb??.9);
  this.pCl.draw(R,this.cl[0]);
  U.uHaze.value.set(hor[0],hor[1],hor[2]);this.bakeEnv();}
 // ---- a sky that keeps moving: everything read back from the GPU is prepared once, then each step only draws
 prep(f,n=44){this.F={f,n,k:-1,o:null,E:[]};const R=this.R;for(let i=0;i<=n;i++){const o=f(i/n);this.lutAt(o);this.pTr.draw(R,this.tr);const b=new Float32Array(4);R.readRenderTargetPixels(this.tr,0,0,1,1,b);this.F.E.push([[b[0],b[1],b[2]],this.sample(.5,.93),this.sample(.1,.62)]);}}
 lutAt(o){const e=o.el*Math.PI/180,a=o.az*Math.PI/180;const v=U.uSunDir.value.set(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));U.uNight.value=o.n;this.pLut.u.uOver.value=o.over||0;this.pLut.u.uMie.value=o.mie??1.4;this.pLut.draw(this.R,this.lut);return v;}
 // sun, moon and colours for this moment
 sunAt(o,p){const F=this.F,x=Math.min(.9999,Math.max(0,p))*F.n,i=x|0,t=x-i,m=j=>F.E[i][j].map((v,k)=>v+(F.E[i+1][j][k]-v)*t),s=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};const T=m(0),zen=m(1),hor=m(2),e=o.el*Math.PI/180,a=o.az*Math.PI/180,dn=o.el<-2.6;
  const k=s(-2.5,-.4,o.el)*(o.sunK??1);if(dn){U.uSunDir.value.copy(this.su.uMoonDir.value);U.uSunCol.value.set(.055,.068,.095).multiplyScalar((o.cov>1?3:9)*s(-2.7,-6.5,o.el));}else{U.uSunDir.value.set(Math.cos(a)*Math.cos(e),Math.max(Math.sin(e),.012),Math.sin(a)*Math.cos(e)).normalize();U.uSunCol.value.set(...T).multiplyScalar(k);}
  this.su.uSunT.value.set(...T);this.su.uDisc.value=dn?0:(o.sunK??1);U.uNight.value=o.n;U.uHaze.value.set(...hor);
  const c=this.pCl.u;c.uCov.value=o.cov??.5;c.uCDen.value=1;c.uHigh.value=o.high??.8;c.uSunC.value.set(...T).multiplyScalar(Math.max(.02,s(-6,.5,o.el))*Math.max(o.sunK??1,.18));c.uAmbC.value.set((zen[0]+hor[0])*.5,(zen[1]+hor[1])*.5,(zen[2]+hor[2])*.5).multiplyScalar(.9);}
 // one slice of the work per frame: light table, forty strips of cloud, surroundings
 flow(p,all,ts){const F=this.F,R=this.R,o=F.f(p);if(all){this.lutAt(o);this.sunAt(o,p);this.pCl.draw(R,this.cl[0]);this.su.uClA.value=this.cl[0].texture;F.a=0;F.k=-1;this.bakeEnv();ts.update();return o;}
  F.k=(F.k+1)%44;const k=F.k;if(k===0)this.lutAt(o);this.sunAt(o,p);if(k>0&&k<41){const t=this.cl[1-F.a],h=t.height;t.scissorTest=true;const y0=Math.round((k-1)*h/40),y1=Math.round(k*h/40);t.scissor.set(0,y0,t.width,y1-y0);this.pCl.draw(R,t);t.scissorTest=false;}
  if(k===41){F.a=1-F.a;this.su.uClA.value=this.cl[F.a].texture;}if(k===42)this.bakeEnv();if(k===43&&o.el>-1)ts.update();return o;}
 sample(u,v){const b=new Uint16Array(4);this.R.readRenderTargetPixels(this.lut,u*255|0,v*191|0,1,1,b);return[0,1,2].map(i=>THREE.DataUtils.fromHalfFloat(b[i]));}
 bakeEnv(){const d=this.su.uDisc.value;this.su.uDisc.value=0;this.cc.update(this.R,this.envS);this.su.uDisc.value=d;}
}
