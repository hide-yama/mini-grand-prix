// 駐車ゲームの映像：新しいゲームの描画（core・sky・render・car）を、真上から見る1つの場面に合わせて使う
import * as THREE from 'three';
import {U,G,Q,setTier,mat,img,pixels} from '../core.js';
import {Renderer} from '../render.js';import {Sky} from '../sky.js';import {GND} from '../terrain.js';
import {broad,bush} from '../veg.js';
const V3=THREE.Vector3,M4=THREE.Matrix4;
const QS=new URLSearchParams(location.search);
setTier(QS.has('t')?+QS.get('t'):Q.mobile?1:2);Object.assign(Q,{shafts:false,ssr:false,shadow:Q.mobile?2048:3072});
// 影は2枚：動かない物の影（1回だけ描く）と、自分の車の影
export const uP={uPS:{value:new THREE.Vector4(1,1,.0004,.0008)}};U.uPS=uP.uPS;
G.light=G.light.replace(/float sunShadow\([\s\S]*?(?=float D_ggx)/,`uniform vec4 uPS;float sunShadow(vec3 wp,vec3 n){float ndl=max(dot(n,uSunDir),0.);vec3 off=n*(1.-ndl*.6);float an=ign(gl_FragCoord.xy+5.588*mod(uFrame,8.))*6.283;vec2 rot=vec2(cos(an),sin(an));
 vec3 q=(uSMat[0]*vec4(wp+off*uSMi.y,1.)).xyz;float s=pcf(uSM0,q,uPS.x,rot,uPS.z);vec3 r=(uSMat[1]*vec4(wp+off*uSMi.z,1.)).xyz;
 if(r.x>.01&&r.y>.01&&r.x<.99&&r.y<.99)s*=pcf(uSM1,r,uPS.y,rot,uPS.w);return s;}
`);
export async function loadTex(base){const S=512,L=5,A=new Uint8Array(S*S*4*L),B=new Uint8Array(S*S*4*L);
 const nz=img(base+'tex/noise.png');
 await Promise.all([0,1,2,3,4].flatMap(i=>[['a',A],['n',B]].map(async([k,D])=>{const im=await img(base+`park/g${i}${k}.webp`);D.set(pixels(im,S),i*S*S*4);im.close();})));
 const tx=(D,s)=>{const t=new THREE.DataArrayTexture(D,S,S,L);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 U.uGA={value:tx(A,1)};U.uGN={value:tx(B)};
 const t=new THREE.DataTexture(new Uint8Array(pixels(await nz,512)),512,512,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.uNoise.value=t;
 // 葉
 const im=await img(base+'park/leaf.webp'),s=512,cv=document.createElement('canvas');cv.width=1024;cv.height=2048;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const D=new Uint8Array(s*s*16);
 for(let l=0;l<4;l++){const d=x.getImageData(0,l*s,1024,s).data;for(let j=0;j<s;j++)for(let i=0;i<s;i++){const a=((s-1-j)*1024+i)*4,b=a+s*4,o=(l*s*s+j*s+i)*4;D[o]=d[a];D[o+1]=d[a+1];D[o+2]=d[a+2];D[o+3]=d[b];}}
 const lt=new THREE.DataArrayTexture(D,s,s,4);lt.format=THREE.RGBAFormat;lt.colorSpace=THREE.SRGBColorSpace;lt.minFilter=THREE.LinearMipmapLinearFilter;lt.magFilter=THREE.LinearFilter;lt.generateMipmaps=true;lt.anisotropy=4;lt.needsUpdate=true;U.uLeaf={value:lt};
}
// ---------------- 地面 ----------------
export const K={ASPH:0,ROAD:1,CONC:2,PAVE:3,GRASS:4,SOIL:5,GRAVEL:6,STEEL:7,RICE:8,DECK:9};
const NOI=`float N1(vec2 p){return textureLod(uNoise,p,0.).r;}`;
export const groundMat=()=>mat({name:'pgnd',uniforms:{uGA:U.uGA,uGN:U.uGN},vs:`in vec2 gu;in vec4 gk;out vec3 vW,vN;out vec2 vG;flat out vec4 vK;void main(){vW=position;vN=normal;vG=gu;vK=gk;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fpre:GND+NOI+`in vec3 vW,vN;in vec2 vG;flat in vec4 vK;`,fs:`void main(){
 vec3 n=normalize(vN),v=normalize(uCam-vW);if(!gl_FrontFacing)n=-n;float k=vK.x;vec2 p=vG,q=vW.xz;vec2 dx=dFdx(q),dy=dFdy(q);float fw=max(length(dx),length(dy))+1e-5;
 float m0=texture(uNoise,q*.011).r,m1=texture(uNoise,q*.043+.3).g,m2=texture(uNoise,q*.17).r,m3=texture(uNoise,q*.63).b,m4=texture(uNoise,q*2.1).g;vec3 al=vec3(.1);vec2 dn=vec2(0.);float ro=.9,ao=1.;
 if(k<1.5){Gs a=gs(q*.62,3.,dx*.62,dy*.62),b=gs(q.yx*.23+.5,3.,dx.yx*.23,dy.yx*.23);float g=mix(dot(a.a,vec3(.333)),dot(b.a,vec3(.333)),.35)/.0165;float tone=k<.5?.105:.082;tone*=vK.y;
  al=vec3(1.,.955,.925)*tone*(.62+.38*min(g,3.))*(.74+.30*m0+.26*m1)*(.90+.20*m3);
  // 古い補修あと・ひび・継ぎ目
  vec2 c=floor(p/vec2(5.3,3.1));float pr=h12(c+vK.w);vec2 pf=(fract(p/vec2(5.3,3.1))-.5)*vec2(5.3,3.1);vec2 hs=vec2(.6+1.6*h12(c+9.),.45+.8*h12(c+5.));float e=max(abs(pf.x)-hs.x,abs(pf.y)-hs.y);float pat=step(.90,pr)*smoothstep(fw,-fw,e);al=mix(al,al*vec3(.70,.71,.74),pat);
  float seal=step(.90,pr)*smoothstep(.022+fw,.012,abs(e));
  float cr=abs(texture(uNoise,q*vec2(.031,.037)+vK.w*.1).g-.5+(m3-.5)*.05+(m4-.5)*.02);float cw=.0024+fw*.05;float crk=smoothstep(cw,cw*.35,cr)*smoothstep(.50,.72,m0*.55+m1*.45);
  float cr2=abs(texture(uNoise,q*.105+.6).r-.5+(m4-.5)*.05);crk=max(crk,.7*smoothstep(cw*2.4,cw,cr2)*smoothstep(.60,.75,m1));
  al=mix(al,vec3(.016),max(crk*.65,seal*.6));al=mix(al,al*vec3(1.22,1.20,1.12),smoothstep(.55,.8,m2)*.5);
  dn=(a.n*.9+b.n*.3)*.8;ro=mix(.9,.66,max(crk,seal)*.6);ao=.80+.20*smoothstep(.1,.5,a.h);
  if(k>.5){float t1=(mod(p.y,vK.z)-vK.z*.5+.75)*2.6,t2=(mod(p.y,vK.z)-vK.z*.5-.75)*2.6;al*=1.-.16*exp(-t1*t1)-.16*exp(-t2*t2);}}
 else if(k<2.5||k>8.5){Gs a=gs(q*.42,4.,dx*.42,dy*.42),b=gs(q*.13+.3,4.,dx*.13,dy*.13);al=mix(a.a,b.a,.5);float g=dot(al,vec3(.333))/.21;al=vec3(.330,.308,.282)*vK.y*(.55+.45*g)*(.78+.24*m1+.16*m3);float st=smoothstep(.52,.78,m0*.5+m2*.5);al*=1.-.24*st;
  float j=vK.z;vec2 e=abs(fract(p/j+.5)-.5)*j;float ed=min(e.x,e.y);float gr=smoothstep(.006+fw,.003,ed);al*=1.-.62*gr;al*=1.-.16*smoothstep(.16,.0,ed)*m2;dn=a.n*.35;ro=.82;
  float cr=abs(texture(uNoise,q*.05+.2).b-.5);al*=1.-.35*smoothstep(.006,.002,cr)*smoothstep(.55,.7,m1);
  if(k>8.5){al*=vec3(.62,.72,.66);}}
 else if(k<3.5){vec2 s=vec2(.2,.1);float r=floor(p.y/s.y);vec2 c=vec2(p.x/s.x+.5*mod(r,2.),p.y/s.y),i=floor(c),f=(.5-abs(fract(c)-.5))*s;float h=h12(i),h2=h12(i+3.7);float ed=min(f.x,f.y);float mm=smoothstep(.002,.005+fw,ed);
  vec3 A=vK.y<.5?vec3(.33,.31,.285):vK.y<1.5?vec3(.36,.20,.145):vec3(.30,.29,.27),B=vK.y<.5?vec3(.27,.255,.24):vK.y<1.5?vec3(.30,.225,.18):vec3(.37,.345,.30);al=mix(A,B,h)*(.80+.34*h2)*(.78+.3*m1+.12*m4);al=mix(al*.40,al,mm);al=mix(al,al*vec3(.68,.76,.50),smoothstep(.62,.85,m0*.6+m2*.4)*(1.-mm*.6));dn=(vec2(m4,m3)-.5)*.10;ao=mix(.7,1.,mm);}
 else if(k<4.5){Gs a=gs(q*.45,0.,dx*.45,dy*.45),b=gs(q.yx*.14,0.,dx.yx*.14,dy.yx*.14);al=mix(a.a,b.a,.4)*mix(vec3(.85,1.02,.58),vec3(1.55,1.32,.80),smoothstep(.35,.7,m1*.6+m0*.4))*(.62+.55*m3+.4*m4);Gs c=gs(q*.4,1.,dx*.4,dy*.4);al=mix(al,c.a*.6,smoothstep(.66,.80,m2*.6+m1*.4)*.8);dn=a.n*1.5+(vec2(m4,texture(uNoise,q*2.1+.4).r)-.5)*.9;ao=.6+.4*m4;}
 else if(k<5.5){Gs a=gs(q*.5,1.,dx*.5,dy*.5);al=a.a*vec3(.62,.55,.47)*(.6+.6*m2)*vK.y;dn=a.n*1.4;al=mix(al,vec3(.05,.075,.025),smoothstep(.60,.75,m3*.5+m1*.5)*.6);ao=.55+.45*a.h;}
 else if(k<6.5){vec2 c=q/.055;vec2 i=floor(c);float bd=9.,id=0.;vec2 bo=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(x,y);vec2 r=g+.5+(h22(g)-.5)*.8-c;float d=dot(r,r);if(d<bd){bd=d;id=h12(g+3.);bo=r;}}float fd=saturate(.035/fw-.2);al=vec3(.34,.325,.30)*mix(.85,.5+.75*id,fd)*mix(.72,1.-.7*smoothstep(.10,.5,bd),fd)*(.8+.35*m1);al=mix(al,vec3(.10,.12,.05),smoothstep(.62,.8,m2*.5+m0*.5)*.6);dn=-bo*.9*fd;ao=mix(.8,1.-.6*smoothstep(.1,.5,bd),fd);}
 else if(k<7.5){vec2 c=p/.055;vec2 f=fract(c)-.5;float al_=mod(floor(c.x)+floor(c.y),2.)<.5?1.:-1.;vec2 r=vec2(f.x+f.y*al_,f.y-f.x*al_)*.707;float b=smoothstep(.13,.05,abs(r.y))*step(abs(r.x),.36)*saturate(.03/fw);al=vec3(.34,.35,.35)*vK.y*(.72+.3*m1+.15*m3);al=mix(al,vec3(.17,.085,.04),smoothstep(.60,.80,m2*.5+m1*.5)*.65);dn=vec2(b*.5,b*.3);ro=.52;float j=abs(fract(p.x/.42)-.5)*.42;al*=1.-.55*smoothstep(.012+fw,.006,j);}
 else{vec2 c=vec2(p.x/.18,p.y/.30);vec2 i=floor(c),f=fract(c)-.5+(h22(i)-.5)*.25;float a=atan(f.y,f.x),d=length(f*vec2(.18,.30));float bl=.10+.035*sin(a*5.+h12(i)*9.)+.02*sin(a*11.);float g=smoothstep(bl,bl*.35,d);vec3 w=vec3(.035,.032,.026)*(.7+.6*m1);al=mix(w,mix(vec3(.10,.20,.03),vec3(.22,.32,.06),h12(i+2.))*(.7+.5*m2),g);dn=f*g*1.8;ro=mix(.12,.8,g);ao=mix(.6,1.,g);}
 if(uWet>0.&&k<3.5){float ph=smoothstep(.52,.66,m0*.45+m1*.55);al*=mix(1.,.45,uWet);ro=mix(ro,mix(.34,.04,ph),uWet);dn*=1.-uWet*mix(.4,.97,ph);}
 vec3 N=normalize(n+vec3(dn.x,0.,-dn.y)*.55*step(.5,n.y));Surf s=Surf(al,N,ro,vec3(.035),ao,0.,0.);float sh;oC=vec4(shade(s,vW,v,sh),1.);}`});
// ---------------- 地面にのせる物：白線・文字・しみ・落ち葉・影だまり ----------------
export const D={AO:0,LINE:1,TEXT:2,OIL:3,SCUFF:4,LEAF:5,MOSS:6,LID:7,GRATE:8,RECT:9};
export const decalMat=tex=>mat({name:'pdec',transparent:true,premul:true,depthWrite:false,uniforms:{uGA:U.uGA,uGN:U.uGN,uTx:{value:tex}},vs:`in vec4 du;in vec4 dk;in vec3 dc;out vec3 vW;out vec4 vD;flat out vec4 vK;flat out vec3 vC;void main(){vW=position;vD=du;vK=dk;vC=dc;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fpre:GND+NOI+`in vec3 vW;in vec4 vD;flat in vec4 vK;flat in vec3 vC;uniform sampler2D uTx;`,fs:`void main(){vec2 p=vD.xy,h=vK.yz,q=vW.xz;float k=vK.x,s=vK.w,a=0.;vec3 al=vC;float ro=.62;vec3 v=normalize(uCam-vW);float fw=length(fwidth(p))*.7+1e-5;bool lit=true;vec2 dn=vec2(0.);
 float g=dot(gs(q*.62,3.,dFdx(q)*.62,dFdy(q)*.62).a,vec3(.333))/.0165;float m1=texture(uNoise,q*.21).r,m2=texture(uNoise,q*.9).g,m3=texture(uNoise,q*3.1).b;float wear=smoothstep(.98,.55,.34*m1+.30*m2+.22*m3+.16*min(g,2.)+s*.35);
 if(k<.5){vec2 e=abs(p)-h;float d=length(max(e,0.))+min(max(e.x,e.y),0.);float w=vD.z;a=s*pow(1.-clamp(d/w,0.,1.),2.2);if(d<0.)a=s;lit=false;al=vec3(0.);}
 else if(k<1.5||k>8.5){vec2 e=h-abs(p);a=smoothstep(-fw,fw,min(e.x,e.y))*wear;al*=.80+.16*min(g,2.)-.10*m1;}
 else if(k<2.5){float t=texture(uTx,vD.zw).a;a=t*wear;al*=.80+.16*min(g,2.)-.10*m1;}
 else if(k<3.5){float r=length(p/h);float n=texture(uNoise,p*.31+s*7.).r*.6+texture(uNoise,p*1.3+s*3.).g*.4;a=smoothstep(1.,.35,r+(n-.5)*1.3)*.42;al=vec3(.012,.011,.010);ro=.42;}
 else if(k<4.5){float R=vD.z;float e=abs(length(p)-R);float an=atan(p.y,p.x);float n=texture(uNoise,vec2(an*3.,length(p)*2.5)+s).g;a=smoothstep(.115,.075,e)*smoothstep(.30,.75,n)*.33*smoothstep(h.x,h.x*.6,abs(an-h.y));al=vec3(.012);}
 else if(k<5.5){vec2 c=q/.10;vec2 i=floor(c);float r=h12(i+s);vec2 f=fract(c)-.5-(h22(i+s)-.5)*.5;float an=h12(i+4.)*6.28;f=vec2(f.x*cos(an)-f.y*sin(an),f.x*sin(an)+f.y*cos(an));float d=length(f*vec2(1.,2.1));vec2 e=abs(p)/h;float w=(1.-smoothstep(.35,1.,length(e)));a=step(1.-w*.62,r)*smoothstep(.34,.28,d);al=mix(vec3(.23,.10,.02),mix(vec3(.30,.20,.04),vec3(.13,.16,.04),h12(i+8.)),h12(i+6.));ro=.8;}
 else if(k<6.5){vec2 e=abs(p)/h;float n=.5*m1+.35*m2+.25*m3;a=smoothstep(1.-e.y,1.-e.y-.35,1.-n)*.0+smoothstep(.45,.75,n*(1.15-e.y))*.8*smoothstep(1.,.9,e.x);al=mix(vec3(.035,.055,.018),vec3(.07,.09,.03),m2)*(.6+.8*m3);ro=.95;}
 else if(k<7.5){float r=length(p)/h.x;a=smoothstep(1.+fw/h.x,1.-fw/h.x,r);vec2 c=p/.05;float pt=step(.5,fract(c.x*.5+floor(c.y)*.5))*step(r,.80);al=vec3(.13,.128,.125)*(.75+.35*m2)*mix(1.,.72,pt);float rg=smoothstep(.02+fw/h.x,.0,abs(r-.86));al*=1.-.75*rg;al=mix(al,vec3(.13,.07,.035),smoothstep(.6,.85,m1)*.4);ro=.5;}
 else{vec2 e=h-abs(p);a=smoothstep(-fw,fw,min(e.x,e.y));float b=abs(fract(p.x/.034)-.5);float hole=smoothstep(.22,.30,b)*step(.022,e.y)*step(.02,e.x);float fd=saturate(.02/fw);al=mix(vec3(.22,.225,.23)*.6,mix(vec3(.24,.245,.25),vec3(.006),hole),fd)*(.8+.3*m1);ro=.45;}
 if(k>8.5){a=smoothstep(-fw,fw,min(h.x-abs(p.x),h.y-abs(p.y)))*mix(1.,wear,.35);}
 vec3 c=vec3(0.);if(lit){al*=mix(1.,.6,uWet);Surf S=Surf(al,vec3(0.,1.,0.),mix(ro,ro*.5,uWet),vec3(.035),1.,0.,0.);float sh;c=shade(S,vW,v,sh);}oC=vec4(c,a);oC.rgb*=a;}`});
// ---------------- 建物・塀・小物（Kit の形）：素材の種類は mt.z ----------------
export const M={PLAIN:0,CONC:1,BLOCK:2,SLATE:3,KAWARA:4,SEAM:5,MEMB:6,SIDING:7,SOLAR:8,WOOD:9,GRILL:10,HAZARD:11};
export const kitMat=(mm)=>mat({name:'pkit',defines:mm?{MM:1}:{},side:THREE.DoubleSide,uniforms:{uGA:U.uGA,uGN:U.uGN,uKid:{value:0}},vs:`in vec3 col;in vec4 mt;out vec3 vW,vN,vC;flat out vec4 vM;void main(){vW=position;vN=normal;
 #ifdef MM
 vW=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;
 #endif
 vC=col;vM=mt;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fpre:GND+NOI+`in vec3 vW,vN,vC;flat in vec4 vM;uniform float uKid;`,fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;vec3 al=vC;float me=vM.x,ro=vM.y,k=vM.z,ao=1.;vec3 dn=vec3(0.);
 bool H=abs(n.y)>.97;vec3 t=H?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),n));vec3 b=H?vec3(0.,0.,1.):cross(t,n);if(vM.w>.5&&H){t=vec3(0.,0.,1.);b=vec3(1.,0.,0.);}vec2 p=vec2(dot(vW,t),dot(vW,b));float fw=max(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y))))+1e-5;
 float m0=texture(uNoise,p*.045+.1).r,m1=texture(uNoise,p*.23).g,m2=texture(uNoise,p*.9).b,m3=texture(uNoise,p*3.3).r;
 if(k>.5&&k<1.5){vec2 q=p*.42;Gs c=gs(q,4.,dFdx(q),dFdy(q));al*=mix(1.,dot(c.a,vec3(.333))/.21,.55)*(.80+.25*m1+.12*m2);al*=1.-.30*smoothstep(.5,.8,m0*.4+m1*.6);dn=(t*c.n.x+b*c.n.y)*.3;}
 else if(k<2.5&&k>1.5){vec2 s=vec2(.40,.20);if(H)s=vec2(.40,9.);float r=floor(p.y/s.y);vec2 c=vec2(p.x/s.x,p.y/s.y),i=floor(c),f=(.5-abs(fract(c)-.5))*s;float mm=smoothstep(.003,.009+fw,min(f.x,f.y));al*=(.86+.22*h12(i))*(.76+.30*m1+.16*m3)*mix(.62,1.,mm);al=mix(al,al*vec3(.45,.46,.40),smoothstep(.50,.80,m0*.35+m1*.65)*(H?.7:.35));ao=mix(.8,1.,mm);}
 else if(k<3.5&&k>2.5){vec2 s=vec2(.91,.182);float r=floor(p.y/s.y);vec2 c=vec2(p.x/s.x+.37*mod(r,3.),p.y/s.y),i=floor(c),f=fract(c);float lp=smoothstep(.86,1.,f.y),jt=smoothstep(.006+fw,.002,min(f.x,1.-f.x)*s.x);al*=(.82+.30*h12(i))*(.80+.25*m1+.14*m3)*(1.-.45*lp)*(1.-.35*jt);dn=-b*.18*(1.-lp);ro=.78;}
 else if(k<4.5&&k>3.5){vec2 s=vec2(.265,.235);float r=floor(p.y/s.y);vec2 c=p/s,i=floor(c),f=fract(c);float w=sin((f.x-.15)*6.283);float lp=smoothstep(.84,1.,f.y);al*=(.84+.26*h12(i))*(.82+.24*m1)*(.80+.20*w)*(1.-.55*lp);float fd=saturate(.12/fw);dn=(t*cos((f.x-.15)*6.283)*-.62-b*.22)*fd;ro=.42;ao=.8+.2*w;}
 else if(k<5.5&&k>4.5){float f=abs(fract(p.x/.42)-.5)*.42;float r=smoothstep(.020+fw,.008,f);al*=(.86+.18*m0+.08*m2)*(1.+.25*r);al*=1.-.35*smoothstep(.030+fw,.022,f)*(1.-r);al=mix(al,al*vec3(.75,.62,.50),smoothstep(.62,.85,m1)*.35);dn=t*sign(fract(p.x/.42)-.5)*r*.4;ro=mix(ro,.55,m1);}
 else if(k<6.5&&k>5.5){al*=(.74+.26*m0+.20*m1+.08*m3);float st=smoothstep(.50,.72,m0*.55+m1*.45);al=mix(al,al*vec3(.62,.62,.58),st*.7);vec2 e=abs(fract(p/vec2(1.05,8.)+.5)-.5)*vec2(1.05,8.);al*=1.-.28*smoothstep(.012+fw,.006,min(e.x,e.y));ro=mix(.85,.6,st);}
 else if(k<7.5&&k>6.5){float f=fract(p.y/.16);al*=(1.-.35*smoothstep(.88,.98,f))*(.88+.16*m0);dn=b*.12;}
 else if(k<8.5&&k>7.5){vec2 c=p/vec2(.165,.165),f=abs(fract(c)-.5);float g=smoothstep(.485-fw*4.,.495,max(f.x,f.y));vec2 c2=p/vec2(.99,1.65),f2=(.5-abs(fract(c2)-.5))*vec2(.99,1.65);float fr=smoothstep(.022+fw,.014,min(f2.x,f2.y));al=mix(vec3(.010,.014,.034)*(1.+.4*h12(floor(c2))),vec3(.10,.11,.14),g*.35*saturate(.04/fw));al=mix(al,vec3(.42,.43,.44),fr);ro=mix(.13,.4,fr);}
 else if(k<9.5&&k>8.5){float r=floor(p.y/.12);float f=abs(fract(p.y/.12)-.5);float g=texture(uNoise,vec2(p.x*.25+r*.37,p.y*3.)).r;al*=(.55+.7*g)*(.8+.35*h12(vec2(r,2.)))*(1.-.7*smoothstep(.42,.49,f));}
 else if(k<10.5&&k>9.5){float f=abs(fract(p.x/.028)-.5);al*=mix(.55,1.-.8*smoothstep(.2,.3,f),saturate(.018/fw));}
 else if(k<11.5&&k>10.5){float f=fract((vW.x+vW.z+vW.y*1.4)/.36);al=mix(vec3(.60,.40,.02),vec3(.02),smoothstep(.5-fw,.5+fw,f))*(.85+.2*m1);}
 else al*=.90+.14*m1+.06*m3;
 if(me<.5)al=mix(al,al*.7,uWet);if(uWet>0.)ro=mix(ro,ro*.45,uWet);
 vec3 N=normalize(n+dn);Surf s=Surf(al*(1.-me),N,clamp(ro,.08,1.),mix(vec3(.04),al,me),ao,0.,0.);float sh;vec3 c=shade(s,vW,v,sh);oC=vec4(c,1.-uKid/16.);}`,dfs:''});
// ---------------- 木と生けがき ----------------
const LF=`uniform sampler2DArray uLeaf;in vec3 vW,vN;in vec2 vU;flat in float vL;in float vA,vT;float la(vec2 uv,float l){vec4 c=texture(uLeaf,vec3(uv,l));vec2 t=uv*512.;float d=max(0.,.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t)))));return c.a*(1.+d*.24);}`;
export function trees(L){const g=new THREE.Group();trees.sp=trees.sp||[broad(5,11,4.6,1),broad(12,9.5,3.9,2),bush(2,2,1.25,1),bush(9,1,.95,.9),broad(21,11,4.2,3)];
 const m=trees.m=trees.m||mat({name:'ptree',side:THREE.DoubleSide,uniforms:{uLeaf:U.uLeaf},vs:`in vec3 la;in vec4 iA,iB;out vec3 vW,vN;out vec2 vU;flat out float vL;out float vA,vT;void main(){float c=cos(iB.x),s=sin(iB.x);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 p=R*(position*vec3(iA.w,iB.w,iA.w));vW=p+iA.xyz;vN=R*normal;vU=uv;vL=la.x;vA=la.y;vT=iB.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fpre:LF,
  fs:`void main(){vec3 v=normalize(uCam-vW),n=normalize(vN);Surf s;float cut=vL<-.5?1.:la(vU,vL);if(vL<-.5)s=Surf(vec3(.13,.10,.075),n,.9,vec3(.03),.7,0.,0.);else{vec3 c=texture(uLeaf,vec3(vU,vL)).rgb;c*=vL<1.5?mix(vec3(.44,.62,.32),vec3(.86,.84,.40),vT*vT):vL<2.5?mix(vec3(.50,.76,.44),vec3(.98,1.,.48),vT):mix(vec3(1.,.42,.22),vec3(1.05,.92,.55),vT);n=normalize(n+(h22(floor(vU*7.)+vL).xyx-.5)*.6);s=Surf(c*mix(.6,1.45,vA),n,.72,vec3(.02),vA*vA,.35,0.);}float sh;oC=vec4(shade(s,vW,v,sh),1.);if(cut<.42)discard;}`,
  dpre:LF,dfs:'void main(){if(vL>-.5&&la(vU,vL)<.42)discard;oC=vec4(1.);}'});
 trees.sp.forEach((s,k)=>{const l=L.filter(o=>o[5]===k);if(!l.length)return;const q=new THREE.InstancedBufferGeometry();for(const a in s.attributes)q.setAttribute(a,s.attributes[a]);q.setIndex(s.index);const a=new Float32Array(l.length*4),b=new Float32Array(l.length*4);l.forEach((o,i)=>{a.set(o.slice(0,4),i*4);b.set([o[4],k,o[6],o[7]||o[3]],i*4);});q.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));q.setAttribute('iB',new THREE.InstancedBufferAttribute(b,4));q.instanceCount=l.length;const e=new THREE.Mesh(q,m);e.frustumCulled=false;e.userData.depth=m.userData.depth;e.userData.own=1;g.add(e);});return g;}
// ---------------- 描く人 ----------------
export class PR extends Renderer{
 constructor(cv){super(cv);Object.assign(this.o,{mb:0,dof:0,flare:0,vig:.06,grain:.006,bloom:.03,sat:1.02,con:.97,ev:0,exmin:.27,exmax:.27});
  this.sm[2].dispose();const s=1024,t=this.sm[1];t.dispose();this.sm[1]=new THREE.WebGLRenderTarget(s,s,{depthBuffer:true,format:THREE.RedFormat,type:THREE.UnsignedByteType});const d=this.sm[1].depthTexture=new THREE.DepthTexture(s,s,THREE.UnsignedIntType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;U.uSM1.value=d;
  this.R.setRenderTarget(this.sm[1]);this.R.clear(true,true,false);this.R.setRenderTarget(null);
  this.u.uAOr={value:.05};const f=this.pAO.m;f.fragmentShader=f.fragmentShader.replace('uniform vec2 px;','uniform vec2 px;uniform float uAOr;').replace('clamp(1.1/z*.9,3.*px.y,.22)','uAOr').replace('-.012*z*.12-.01','-.025').replace('smoothstep(1.7,.3,sqrt(l2))','smoothstep(1.3,.2,sqrt(l2))');
  this.pTAA.m.fragmentShader=this.pTAA.m.fragmentShader.replace('smoothstep(60.,220.,z)','0.');
  this.shS=new THREE.Scene();this.shD=new THREE.Scene();this.dyn=[];this.box={c:new V3,r:20};this.sDirty=true;}
 // o の中の影を落とす物を、影用の場面に写す
 cast(o,dyn){o.updateMatrixWorld(true);const S=dyn?this.shD:this.shS,l=[];o.traverse(m=>{if(!m.isMesh)return;const d=m.userData.depth||m.material.userData&&m.material.userData.depth;if(!d||m.userData.cast===false)return;const c=new THREE.Mesh(m.geometry,d);c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;c.matrixWorld.copy(m.matrixWorld);c.frustumCulled=false;S.add(c);l.push([m,c]);});if(dyn)this.dyn=l;else this.sDirty=true;}
 clearCast(){this.shS.clear();this.shD.clear();this.dyn=[];this.sDirty=true;}
 one(i,S,ctr,r,cr){const R=this.R,s=U.uSunDir.value,c=this.sc[i],z=this.sm[i].width;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=160;c.position.copy(ctr).addScaledVector(s,80);c.up.set(0,1,0);c.lookAt(ctr);c.updateMatrixWorld();c.updateProjectionMatrix();U.uSMat.value[i].set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  R.setRenderTarget(this.sm[i]);R.clear(true,true,false);R.render(S,c);U.uSMi.value.setComponent(i+1,2*r/z*1.5);uP.uPS.value.setComponent(i,cr/(2*r)*Q.shadow);}
 shadows(){if(this.sDirty){this.one(0,this.shS,this.box.c,this.box.r,.026);this.sDirty=false;}for(const[m,c]of this.dyn)c.matrixWorld.copy(m.matrixWorld);if(this.dyn.length&&this.carAt)this.one(1,this.shD,this.carAt,this.carR,.022);}
}
export {Sky,U,Q,G,mat,THREE};
