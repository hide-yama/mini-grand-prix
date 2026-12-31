// 源さん, the craftsman of MOTOR WORKS: the body from the first game (bones, blink, mouth, brows) with skin, cloth and light made for this one
import * as THREE from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {mat,U} from './core.js';
const VS=`
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#ifdef HC
in vec3 col3;
#endif
out vec3 vW,vN,vC,vO;out vec2 vU;
void main(){
 #include <beginnormal_vertex>
 #include <morphnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <morphtarget_vertex>
 #include <skinning_vertex>
 vO=position;vC=vec3(1.);
 #ifdef HC
 vC=col3;
 #endif
 vU=vec2(0.);
 #ifdef HU
 vU=uv;
 #endif
 vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`void main(){vec3 v=normalize(uCam-vW),n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=uC*vC;float ro=uR;
 #ifdef HM
 vec3 t=texture(uT,vU*uRp).rgb;a=t*t*vC;
 #endif
 #ifdef HN
 {vec3 q=texture(uN,vU).xyz*2.-1.;vec3 dx=dFdx(vW),dy=dFdy(vW);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 T=dx*uy.y-dy*ux.y,B=-dx*uy.x+dy*ux.x;float d=ux.x*uy.y-ux.y*uy.x;T*=sign(d);B*=sign(d);T=T/max(length(T),1e-9);B=B/max(length(B),1e-9);n=normalize(n*max(q.z,.2)+(T*q.x+B*q.y)*.9);}
 #endif
 #ifdef CL
 {float f=texture(uNoise,vU*46.).r-.5;n=normalize(n+vec3(f,f*.6,-f)*.12);a*=1.+f*.18;}
 #endif
 float nv=max(dot(n,v),.02);vec3 am=gCol*mix(.55,1.25,n.y*.5+.5);vec3 c=a*am;float sh=sunShadow(vW,n);
 #ifdef SK
 float w=.38;vec3 bl=vec3(.42,.12,.06);
 #else
 float w=.12;vec3 bl=vec3(.1);
 #endif
 for(int i=0;i<3;i++){vec3 L=uK[i].xyz-vW;float d=length(L);L/=d;float k=uK[i].w/(d*d);float q=dot(n,L);float df=max((q+w)/(1.+w),0.);vec3 lc=uKc[i]*k;c+=a*lc*(df+bl*max(w-abs(q),0.)*1.2)/PI;vec3 h=normalize(L+v);float al=max(ro*ro,.01);c+=lc*min(D_ggx(max(dot(n,h),0.),al),60.)*V_sm(max(q,0.),nv,al)*Fs(vec3(uF),max(dot(v,h),0.))*max(q,0.);}
 float q=dot(n,uSunDir);c+=a*uSunCol*sh*max((q+w*.5)/(1.+w*.5),0.)/PI;
 c+=gCol*(uF+pow(1.-nv,5.)*(1.-ro)*.6)*vec2(1.-ro*.7).x*max(vC.g,.3);
 #ifdef FZ
 c+=a*gCol*pow(1.-nv,3.)*.55;
 #endif
 oC=vec4(c,uA<1.?uA:1.);}`;
const M={skin:[[.5,.28,.18],.52,.035],eye:[[.8,.8,.8],.10,.04],cloth:[[.05,.08,.16],.92,.03],leather:[[.2,.07,.03],.42,.04],tweed:[[.2,.16,.1],.95,.03],hair:[[.78,.76,.72],.6,.04],hairM:[[.80,.78,.74],.6,.04],boot:[[.10,.045,.022],.3,.05],metal:[[.62,.46,.20],.25,.55],wrench:[[.5,.5,.5],.25,.5],plain:[[.3,.2,.15],.7,.04],lens:[[.5,.52,.52],.03,.05]};
export const genL={gCol:{value:new THREE.Color(.3,.22,.15)},uK:{value:[0,1,2].map(()=>new THREE.Vector4(0,3,0,0))},uKc:{value:[0,1,2].map(()=>new THREE.Color(1,1,1))}};
export async function loadGenzo(bytes){const tex={};const gl=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');const g=gl.scene,T=(g.userData&&g.userData.tex)||{};
 const img=async(u,rep)=>{const q=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(q.length);for(let i=0;i<a.length;i++)a[i]=q.charCodeAt(i);const im=await createImageBitmap(new Blob([a],{type:'image/jpeg'}),{colorSpaceConversion:'none'});const t=new THREE.Texture(im);t.flipY=false;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;};
 await Promise.all(Object.entries(T).map(async([k,u])=>{tex[k]=await img(u,!/skin/.test(k));}));
 const B={},Mo=[];const k=new THREE.Group();k.add(g);g.scale.setScalar(1.06);const all=[];g.traverse(o=>{if(o.isBone||/^(Hips|Chest|Neck|Head|Eye[LR]|(Arm|Fore|Hand)[LR])$/.test(o.name))B[o.name]=o;if(o.isMesh)all.push(o);});
 for(const o of all){o.frustumCulled=false;const n=o.material.name,q=M[n]||M.plain,G=o.geometry,d={},c=G.attributes.color;if(c){const a=new Float32Array(c.count*3);for(let i=0;i<c.count;i++)for(let j=0;j<3;j++){const v=c.getComponent(i,j);a[i*3+j]=v*v;}G.setAttribute('col3',new THREE.BufferAttribute(a,3));G.deleteAttribute('color');d.HC=1;}if(G.attributes.uv)d.HU=1;if(tex[n])d.HM=1;if(n==='skin'){d.SK=1;d.HN=1;}if(/cloth|tweed/.test(n)){d.CL=1;d.FZ=1;}if(/hair/.test(n))d.FZ=1;
  const ln=n==='lens',m=mat({name:'genzo_'+n,vs:VS,fpre:'in vec3 vW,vN,vC,vO;in vec2 vU;uniform sampler2D uT,uN;uniform vec3 uC;uniform float uR,uF,uA,uRp;uniform vec3 gCol;uniform vec4 uK[3];uniform vec3 uKc[3];',fs:FS,defines:d,side:THREE.DoubleSide,transparent:ln,depthWrite:!ln,uniforms:{...genL,uT:{value:tex[n]||null},uN:{value:tex.skinN||null},uC:{value:new THREE.Color(...(d.HC&&!d.HM?[1,1,1]:q[0]))},uR:{value:q[1]},uF:{value:q[2]},uA:{value:ln?.10:1},uRp:{value:1}},...(ln?{}:{dfs:''})});
  if(ln)o.renderOrder=61;o.material=m;o.userData.cast=!ln;if(n==='wrench')o.visible=false;if(o.morphTargetInfluences)Mo.push(o);}
 const S={t:Math.random()*20,bl:0,nb:1.5,lk:[0,0],lkT:[0,0],nl:1,wave:0,talk:0,jaw:0,smile:.25,brow:0,hy:0,hp:0,nod:0};const mor=(n,v)=>{for(const o of Mo){const i=o.morphTargetDictionary[n];if(i!==undefined)o.morphTargetInfluences[i]=v;}};
 const v=new THREE.Vector3,n=new THREE.Vector3,cl=(x,a,b)=>x<a?a:x>b?b:x,ap=(a,b,r)=>a+(b-a)*r;
 // look: a point in the world that he watches; o.talk, o.wave, o.nod
 function tick(dt,look,o){dt=Math.min(dt,.1);S.t+=dt;const t=S.t,e=r=>1-Math.exp(-dt*r);const br=Math.sin(t*1.55),sw=Math.sin(t*.43)+.5*Math.sin(t*.71+1);
  B.Hips.rotation.set(.004*br,.02*Math.sin(t*.31),.012*sw);B.Chest.rotation.set(-.012*br,.015*Math.sin(t*.37+2),-.012*sw);B.Chest.scale.setScalar(1+.005*br);
  k.updateMatrixWorld();B.Neck.getWorldPosition(v);k.worldToLocal(v);n.copy(v);v.copy(look);k.worldToLocal(v);v.sub(n);v.y-=.13;const yw=Math.atan2(v.x,v.z),pt=-Math.atan2(v.y,Math.hypot(v.x,v.z));
  S.nl-=dt;if(S.nl<0){S.nl=1.2+Math.random()*3;const far=Math.random()<.25?1:.22;S.lkT=[(Math.random()-.5)*.5*far,(Math.random()-.5)*.22*far];}S.lk[0]=ap(S.lk[0],S.lkT[0],e(18));S.lk[1]=ap(S.lk[1],S.lkT[1],e(18));
  S.hy=ap(S.hy,cl(yw,-1.15,1.15)+S.lkT[0]*.4,e(3.2));S.hp=ap(S.hp,cl(pt,-.35,.4),e(3));S.nod=Math.max(0,S.nod-dt*1.4);
  const nod=S.talk*(.035*Math.sin(t*5.1)+.025*Math.sin(t*2.3))+Math.sin(S.nod*6.28)*.16*Math.min(1,S.nod*2),ti=.035*Math.sin(t*.53)+S.talk*.03*Math.sin(t*1.7);
  B.Neck.rotation.set(S.hp*.4+nod*.4,S.hy*.42,ti*.4);B.Head.rotation.set(S.hp*.55+nod,S.hy*.55,ti);for(const q of[B.EyeL,B.EyeR])q.rotation.set(cl(pt-S.hp*.95+S.lk[1],-.3,.3),cl(yw-S.hy*.97+S.lk[0],-.45,.45),0);
  S.nb-=dt;if(S.nb<0){S.bl=1;S.nb=Math.random()<.18?.28:2+Math.random()*3.6;}S.bl=Math.max(0,S.bl-dt*6.2);const bk=S.bl>.55?(1-S.bl)/.45:S.bl/.55;S.talk=ap(S.talk,o.talk?1:0,e(9));const j=S.talk*cl(.42+.42*Math.sin(t*17)+.3*Math.sin(t*11.3+1)-.25*Math.sin(t*5.7),0,1);S.jaw=ap(S.jaw,j,e(26));S.smile=ap(S.smile,o.wave?1:.7,e(4));S.brow=ap(S.brow,o.wave?.8:S.talk*(.3+.3*Math.sin(t*1.9)),e(5));
  mor('blink',cl(bk*(1-.25*S.smile),0,1));mor('jaw',S.jaw);mor('smile',S.smile);mor('brow',S.brow);
  S.wave=ap(S.wave,o.wave?1:0,e(o.wave?5.5:3.5));const w=S.wave*S.wave*(3-2*S.wave),sh=Math.sin(t*8.5)*w,tk=S.talk*(1-w),g1=tk*(.5+.5*Math.sin(t*2.1)),g2=tk*(.5+.5*Math.sin(t*1.6+2));
  B.ArmR.rotation.set(-.62*w-.10*g1+.015*br,.1*w,.34*w+.02*sw);B.ForeR.rotation.set(-1.72*w-.55*g1,.25*g1,.10*w+.16*sh);B.HandR.rotation.set(-.12*w-.1*g1,1.35*w-.5*g1,.10*sh);B.ArmL.rotation.set(-.12*g2+.015*br,0,-.02*sw);B.ForeL.rotation.set(-.5*g2,-.25*g2,0);B.HandL.rotation.set(-.08*g2,.45*g2,0);}
 return{grp:k,tick,S,B};}
