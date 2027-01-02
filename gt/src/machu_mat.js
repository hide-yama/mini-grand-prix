// マチュピチュ: photographs on stone, grass, rock and straw. The same pictures as the long course by the sea (assets/tex/g0-g6, already in memory on every course),
// used as light and dark around their own mean, so that the colours chosen for this place stay as they are and far away nothing changes.
import * as THREE from 'three';import {Q} from './core.js';import {OBJ as OBJ_,surfM as surfM_} from './italy_kit.js';import {pave} from './italy_mat.js';
import {broad} from './veg.js';
const TWO=Q.mobile?0:1; // a second, larger scale of each picture against repetition
// layers: 0 meadow, 1 needles and straw, 2 brown rock, 3 rock with lichen, 4 dry clay, 5 fine gravel, 6 concrete
const PHO=`uniform sampler2DArray uGA,uGN;
vec3 gX,gY;
vec3 pMean(float l){return l<.5?vec3(.083,.098,.028):l<1.5?vec3(.349,.228,.140):l<2.5?vec3(.228,.154,.096):l<3.5?vec3(.164,.157,.103):l<4.5?vec3(.640,.361,.177):l<5.5?vec3(.031,.030,.029):vec3(.214,.205,.183);}
// the picture divided by its mean; q: slope in x and y, height. sat: how much of its own colour it keeps
vec3 pho(vec2 uv,vec2 dx,vec2 dy,float l,float sat,out vec3 q){vec3 a=textureGrad(uGA,vec3(uv,l),dx,dy).rgb/pMean(l);q=textureGrad(uGN,vec3(uv,l),dx,dy).rgb;q.xy=(q.xy*2.-1.)*vec2(1.,-1.);return mix(vec3(dot(a,vec3(.333))),a,sat);}
// from three sides, for rock of any shape
vec3 pho3(vec3 P,vec3 N,float S,float l,float sat,out vec3 dn,out float h){vec3 w=abs(N);w*=w;w*=w;w/=w.x+w.y+w.z;vec3 o=vec3(0.),q;dn=vec3(0.);h=0.;float t=0.;
 if(w.x>.13){o+=w.x*pho(P.zy*S,gX.zy*S,gY.zy*S,l,sat,q);dn+=w.x*vec3(0.,q.y,q.x);h+=w.x*q.z;t+=w.x;}
 if(w.y>.13){o+=w.y*pho(P.xz*S,gX.xz*S,gY.xz*S,l,sat,q);dn+=w.y*vec3(q.x,0.,q.y);h+=w.y*q.z;t+=w.y;}
 if(w.z>.13){o+=w.z*pho(P.xy*S,gX.xy*S,gY.xy*S,l,sat,q);dn+=w.z*vec3(q.x,q.y,0.);h+=w.z*q.z;t+=w.z;}
 h/=t;return o/t;}
// grass seen from above, two sizes laid over each other
vec3 turf(vec2 p,vec2 dx,vec2 dy,out vec3 q){vec3 a=pho(p*.27,dx*.27,dy*.27,0.,.75,q);${TWO?'vec3 q2;a=mix(a,pho(p.yx*.061+.3,dx.yx*.061,dy.yx*.061,0.,.75,q2),.45);':''}return a;}
// field stones set in clay. q along and up the wall, T and B the same two directions in the world
void pirka(vec2 q,vec2 dx,vec2 dy,vec3 T,vec3 B,float px,float nr,inout vec3 al,inout vec3 n,inout float r){
 vec2 nz=texture(uNoise,q*.19).rg;vec3 f=flag(q*vec2(1.55,2.25)+.42*(nz-.5));float t=h12(f.yz),t2=h12(f.yz+9.),t3=h12(f.yz+4.),g1=texture(uNoise,q*.11).g,g2=texture(uNoise,q*1.9).b,ed=f.x*.5+.035*(g2-.5);
 // every stone is its own piece of the picture
 float S=.34+.30*t2;vec3 c,c1;vec3 a=pho(q*S+vec2(t,t3)*5.,dx*S,dy*S,t<.64?3.:2.,t<.64?.45:.30,c);
 float jn=gap(ed,.040,px),rd=smoothstep(0.,.11,ed),nb=smoothstep(.5,.08,px);
 vec3 st=al*mix(.90,.58+.56*t3,nb)*(.80+.34*g1);st=mix(st,st*vec3(1.08,.95,.77),step(.58,t2)*.75);st*=mix(vec3(1.),a,.92);st*=mix(1.,.66+.38*rd,nr);
 vec3 cl=vec3(.120,.100,.070)*pho(q*.9,dx*.9,dy*.9,1.,.5,c1);al=mix(st,cl,jn*.9);
 float ms=smoothstep(.55,.72,g1*.62+.40*texture(uNoise,q*.5).r+.10*(c.z-.5));al=mix(al,vec3(.062,.080,.026)*(.45+1.1*c.z),ms*.62);
 n=bmp(n,vW,(.040*rd+.018*t)*nr);n=normalize(n+(T*c.x+B*c.y)*(1.-jn)*1.5*mix(.35,1.,nr));r=.9;}
`;
export const own=m=>{m.fragmentShader=m.fragmentShader.replace('void main(){',PHO+'void main(){gX=dFdx(vW);gY=dFdy(vW);');return m;};
export const pOBJ=o=>own(OBJ_(o));const pSurf=(n,f)=>own(surfM_(n,f));
// walls, thatch and rock: the kinds of machu_kit.js (1 field stone, 2 fitted stone, 3 thatch, 4 living rock, 5 tin, 6 plaster)
export const incM=()=>pOBJ({fs:`float k=vM.z,px=pxl(vW),nr=smoothstep(.11,.015,px);vec3 an=abs(n);vec2 t0=normalize(vec2(-n.z,n.x)+vec2(1e-4,0.));bool up=an.y>.72;vec3 T=up?vec3(1.,0.,0.):vec3(t0.x,0.,t0.y),B=up?vec3(0.,0.,1.):vec3(0.,1.,0.);float u=dot(vW,vec3(t0.x,0.,t0.y));vec2 q=vec2(dot(vW,T),dot(vW,B)),dx=vec2(dot(gX,T),dot(gX,B)),dy=vec2(dot(gY,T),dot(gY,B));
 if(k>.5&&k<1.5)pirka(q,dx,dy,T,B,px,nr,al,n,r);
 else if(k>1.5&&k<2.5){
  // courses of uneven height, blocks of uneven length, joints you cannot put a knife into
  vec2 w=q;w.y+=.16*sin(q.y*1.9+.6)+.07*sin(q.y*4.3);float j=floor(w.y/.70);w.x+=.34*sin(q.x*1.25+j*2.1)+.012*sin(q.y*9.);vec4 b=bond(w,vec2(1.22,.70));float g1=texture(uNoise,q*.09).g,g2=texture(uNoise,q*1.5).b,t=h12(b.zw),t2=h12(b.zw+5.),ed=min(b.x,b.y)+.018*(g2-.5),jn=gap(ed,.013,px),rd=smoothstep(0.,.055,ed),st=texture(uNoise,vec2(q.x*.35,q.y*.025)).r;
  float S=.30+.16*t2;vec3 c;vec3 a=pho(q*S+vec2(t,t2)*5.,dx*S,dy*S,t2<.75?3.:2.,.28,c);al*=.90*mix(.95,.74+.36*t,smoothstep(.5,.1,px))*(.80+.34*g1);al=mix(al,al*vec3(1.06,.97,.84),step(.6,t2)*.7);al*=mix(vec3(1.),a,.74);al*=1.-.70*jn;al*=mix(1.,.80+.22*rd,nr);al*=mix(1.,.62,smoothstep(.52,.74,st));
  n=bmp(n,vW,.020*rd*nr);n=normalize(n+(T*c.x+B*c.y)*(1.-jn)*.95);r=.84;}
 else if(k>2.5&&k<3.5){
  vec3 c,c2;vec2 m=vec2(1.1,.30);vec3 a=pho(vec2(u,vW.y)*m,vec2(dx.x,gX.y)*m,vec2(dy.x,gY.y)*m,1.,.55,c),a2=pho(vec2(vW.y,u)*vec2(.16,.62)+.4,vec2(gX.y,dx.x)*vec2(.16,.62),vec2(gY.y,dy.x)*vec2(.16,.62),1.,.55,c2);float b=texture(uNoise,vec2(u*2.6,vW.y*.30)).r,e=texture(uNoise,vW.xz*.12).b,la=fract(vW.y*.95+.30*b);
  al*=pow(a,vec3(1.5))*mix(vec3(1.),a2,.8)*(.62+.62*b)*(.75+.5*e);al=mix(al,vec3(.25,.235,.20)*a,smoothstep(.42,.70,e)*.65);al=mix(al,vec3(.07,.085,.03)*a,smoothstep(.62,.78,b*.5+e*.5)*.6);al*=mix(1.,.60+.48*la,nr*step(an.y,.97));
  n=bmp(n,vW,(.06*b+.05*la)*nr);n=normalize(n+(T*(c.x+c2.y)*1.6+B*c.y*.5)*mix(.4,1.,nr));r=.97;}
 else if(k>3.5&&k<4.5){
  vec3 c,c2;float h,h2=.5;float a=texture(uNoise,q*.10).g,b=texture(uNoise,q*.47).b,st=texture(uNoise,vec2(u*.30,vW.y*.03)).r;vec3 p=pho3(vW,n,.24,3.,.45,c,h);${TWO?'p*=mix(vec3(1.),pho3(vW+7.,n,.055,2.,.25,c2,h2),.75);c+=c2;':''}
  al*=.86*(.74+.52*a)*p;al*=mix(1.,.62,smoothstep(.52,.74,st)*(1.-an.y));float ms=smoothstep(.50,.72,a*.8+.35*(h-.5)+.20*b)*smoothstep(.15,.75,n.y);al=mix(al,vec3(.062,.085,.026)*(.5+h),ms*.75);
  n=bmp(n,vW,(.10*b+.12*a)*nr);n=normalize(n+c*1.7);r=.9;}
 else if(k>4.5&&k<5.5){float w=sin(u*26.),a=texture(uNoise,vec2(u*.4,vW.y*.10)).g,b=texture(uNoise,q*.9).b;vec3 c;vec3 p=pho(q*.5,dx*.5,dy*.5,2.,.3,c);al*=(.75+.35*a+.2*b)*mix(1.,.86+.16*w,nr)*mix(vec3(1.),p,.45);al=mix(al,vec3(.25,.10,.045)*(.7+.6*b)*p,smoothstep(.50,.66,a*.6+b*.4)*.85);n=bmp(n,vW,.018*w*nr);}
 else if(k>5.5&&k<6.5){plas(q,vW.y-floor(vW.y/40.)*40.+4.,px,vW,al,n,r);vec3 c,c2;vec3 p=pho(q*.42,dx*.42,dy*.42,6.,.5,c)*mix(vec3(1.),pho(q.yx*.13+.3,dx.yx*.13,dy.yx*.13,4.,.15,c2),.8);al*=mix(vec3(1.),p,.9);float st=texture(uNoise,vec2(q.x*.55,q.y*.03)).g;al*=mix(vec3(1.),vec3(.70,.66,.58),smoothstep(.50,.72,st)*(1.-an.y)*.8);n=normalize(n+(T*c.x+B*c.y)*.8*nr);}
 else al*=.86+.22*texture(uNoise,q*.6).g;`});
// the road: paving of italy_mat.js with a picture on every stone. s along, l across
export const wayS=(name,c0,c1,sx,sl,kind,ck='vec3(.45,.43,.39)')=>{
 const per=(id,s,ly)=>`{float z=h12(${id}+3.),z2=h12(${id}+8.);vec3 a=pho(sq*${s}+vec2(z,z2)*5.,sx_*${s},sy_*${s},${ly},.35,pc);al*=mix(vec3(1.),a,.76);}`;
 let f=pave(c0,c1,sx,sl,ck,kind).replace('float pt=','float pt=0.*').replace('float px=','vec3 pc=vec3(0.);vec2 sq=vec2(s,l),sx_=dFdx(sq)*1.9,sy_=dFdy(sq)*1.9;vec3 e1=cross(gY,n),e2=cross(n,gX),T=normalize(e1*sx_.x+e2*sy_.x+1e-9),B=normalize(e1*sx_.y+e2*sy_.y+1e-9);if(dot(T,cross(B,n))*dot(gX,cross(gY,n))<0.){}float px=');
 // thinner joints filled with earth, flatter stones
 f=f.replace('jn=gap(ed,.055,px)','jn=gap(ed,.030,px)').replace('rd=smoothstep(0.,.30,ed)','rd=smoothstep(0.,.13,ed)').replace('mix(1.,.72+.36*rd,nr)','mix(1.,.80+.22*rd,nr)').replace('h=.050*rd+.005*g3+.008*g2-.012*jn+.02*t;',per('v.yz','.36','z2<.6?3.:2.')+'al=mix(al,vec3(.125,.108,.078)*(.6+.7*g2),jn*.8);h=.022*rd+.014*t;')
  .replace('h=-.022*jn+.010*g3+.03*smoothstep(0.,.20,ed)+.02*t;',per('id','.34','z2<.7?3.:2.')+'h=-.014*jn+.018*smoothstep(0.,.10,ed)+.012*t;')
  // earth: packed clay with gravel pressed into it, soft ruts
  .replace('.70+.30*rk+.22*g3','.78+.10*rk+.18*g2').replace('h=.03*rk+.05*ru+.012*g3;r=.95;','{vec3 p2;vec3 a=pho(sq*.31,sx_*.31,sy_*.31,4.,.25,pc);float e=texture(uNoise,sq*.07).g,gv=smoothstep(.44,.66,e+.25*(g2-.5)+.18*ru);vec3 b=pho(sq*1.1,sx_*1.1,sy_*1.1,1.,.5,p2);al*=mix(a,b,.55);vec3 c=pho(sq*.62,sx_*.62,sy_*.62,5.,.3,p2);al=mix(al,al*.35+vec3(.30,.27,.22)*min(c,vec3(2.2))*.62,gv*.75);pc=mix(pc,p2,gv);al=mix(al,al*vec3(.72,.68,.62),smoothstep(.5,.72,texture(uNoise,sq*vec2(.02,.05)).b)*.7);}h=.016*ru;r=.95;');
 f=f.replace(/n=bmp\(n,vW,h\*nr\);(?![\s\S]*n=bmp\(n,vW,h\*nr\);)/,'n=bmp(n,vW,h*nr);n=normalize(n+(T*pc.x+B*pc.y)*.72*mix(.40,1.,nr));');
 return pSurf(name,f+`if(k>.5){n=normalize(vN);if(dot(n,v)<0.)n=-n;al=${ck};float nr=smoothstep(.11,.015,px);bool up=abs(n.y)>.6;vec2 q=up?vec2(s,l):vec2(s,vR.w);pirka(q,dFdx(q),dFdy(q),T,up?B:vec3(0.,1.,0.),px,nr,al,n,r);}`);};
// mown grass: on the shelves of the terraces, and the same inside landM
const LAWN=`vec3 lawn(vec2 p,vec2 dx,vec2 dy,float nr,out vec3 q){float a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,a4=texture(uNoise,p*1.7).b;vec3 g=mix(vec3(.070,.112,.028),vec3(.128,.166,.052),a1*.5+a2*.5);g=mix(g,vec3(.235,.200,.095),smoothstep(.56,.82,a2*.55+a3*.45)*.42);g*=turf(p,dx,dy,q)*mix(1.,.80+.24*a3+.18*a4,nr);
 float e=smoothstep(.66,.76,a2*.45+a3*.35+.25*(q.z-.3));if(e>.01){vec3 c;vec3 s=vec3(.205,.160,.105)*pho(p*.33,dx*.33,dy*.33,1.,.6,c);g=mix(g,s,e*.8);q=mix(q,c,e);}return g;}
`;
const withLawn=m=>{m.fragmentShader=m.fragmentShader.replace('void main(){',LAWN+'void main(){');return m;};
export const turfM=()=>withLawn(pOBJ({fs:`float nr=exp(-distance(vW,uCam)*.022);vec3 q;al=lawn(vW.xz,gX.xz,gY.xz,nr,q);n=normalize(n+vec3(q.x,0.,q.y)*1.2*mix(.4,1.,nr));r=.95;`}));
// the mountains
export const landM=()=>withLawn(pOBJ({fs:`vec2 p=vW.xz;float d=distance(vW,uCam),px=pxl(vW);vec3 an=abs(n);vec2 w=an.x>an.z?vW.zy:vW.xy;float ny=n.y;
 float a0=texture(uNoise,p*.0023).g,a1=texture(uNoise,p*.013).r,a2=texture(uNoise,p*.071).b,a3=texture(uNoise,p*.33).g,nr=exp(-d*.022),nm=exp(-d*.0045);
 // cloud forest: crowns of trees from afar, moss and leaves underfoot
 float cr=texture(uNoise,p*.045+.02*vW.y).g*.55+a2*.45,cc=smoothstep(.34,.64,cr),far=smoothstep(40.,190.,d);vec3 c0=vec3(0.,0.,.38),c1,tf=vec3(1.);vec2 w0=w*vec2(.24,.13);float s2=texture(uNoise,w0).b,rk0=smoothstep(.60,.40,ny+.20*(s2-.5)+.10*(a1-.5)),cty=vC.x*smoothstep(.55,.72,ny);bool gs=cty<.98&&vC.y<.98;
 if(gs&&rk0<.995)tf=turf(p+vW.y*.35,gX.xz+gX.y*.35,gY.xz+gY.y*.35,c0);
 vec3 jg=mix(vec3(.014,.026,.009),mix(vec3(.040,.072,.020),vec3(.085,.108,.032),a1),mix(.35+.65*cc,cc,far));jg=mix(jg,vec3(.15,.145,.055),smoothstep(.58,.78,a1*.6+a3*.4)*.35);jg*=pow(tf,vec3(1.35))*(.50+.62*a3+.38*a2);
 if(far<.99&&rk0<.995){float li=smoothstep(.47,.60,a3*.55+a2*.45+.35*(.38-c0.z))*(1.-far);if(li>.02){vec3 b=vec3(.120,.085,.050)*pho(p*.33,gX.xz*.33,gY.xz*.33,1.,.6,c1);jg=mix(jg,b,li*.85);c0=mix(c0,c1,li);}}
 // granite, streaked by water, with plants on every ledge
 float s0=texture(uNoise,vec2(w.x*.05,w.y*.008)).r,s1=texture(uNoise,w*.045).g;vec3 gr=mix(vec3(.215,.205,.185),vec3(.41,.39,.35),s1*.6+s2*.4)*.86,rn=vec3(0.);float rh=.5;
 if(gs&&rk0>.01){vec3 r1,r2;float h1,h2=.5;gr*=pho3(vW,n,.135,3.,.45,r1,h1);rn=r1;rh=h1;${TWO?'gr*=mix(vec3(1.),pho3(vW+11.,n,.026,2.,.30,r2,h2),.85);rn+=r2*1.2;rh=.5*(h1+h2);':''}
  gr=mix(gr,gr*.30,smoothstep(.50,.70,s0)*.75);gr=mix(gr,gr*vec3(1.12,.86,.58),smoothstep(.56,.78,s1)*.55);vec3 f=flag(w*vec2(.10,.055)+.55*(vec2(s1,s2)-.5));gr*=mix(.66,1.,smoothstep(.0,.05,f.x))*(.84+.28*h12(f.yz));}
 float rk=smoothstep(.34,.66,rk0+(rh-c0.z)*.35*(1.-abs(2.*rk0-1.)));al=mix(jg,gr,rk);float lg=rk*smoothstep(.46,.60,s2*.5+s1*.5+.16*(.5-rh));al=mix(al,jg*1.15,lg*.9);
 float hi=smoothstep(330.,470.,vW.y+60.*(a1-.5));al=mix(al,mix(vec3(.17,.15,.06),vec3(.10,.115,.04),a2)*(.7+.5*a3)*tf,hi*(1.-rk)*.8);
 vec3 dn=mix(vec3(c0.x,0.,c0.y)*1.8,rn*1.25,rk*(1.-lg));
 // the green of the old city, grazed short by llamas
 {float c=cty;if(c>.01){vec3 q;vec3 g=lawn(p,gX.xz,gY.xz,nr,q);al=mix(al,g,c);cc*=1.-c;rk*=1.-c;dn=mix(dn,vec3(q.x,0.,q.y)*1.2*mix(.4,1.,nr),c);}}
 // gravel and sand by the water
 if(vC.y>.01){vec2 u=p*.9;vec3 f=flag(u),c;float e=smoothstep(0.,.14,f.x),S=.5;vec3 gv=mix(vec3(.17,.165,.15),vec3(.46,.44,.40),h12(f.yz))*pho(p*S+f.yz*.37,gX.xz*S,gY.xz*S,3.,.3,c)*mix(1.,.50+.55*e,nr);al=mix(al,gv*(.75+.4*a2),vC.y);cc*=1.-vC.y;dn=mix(dn,vec3(c.x,0.,c.y),vC.y);}
 n=bmp(n,vW,(1.6*cc*(1.-rk))*nm*.8*far+.35*s2*rk*nm);n=normalize(n+dn*mix(.55,1.,nm));r=.95;`}));
// snow peaks on the horizon
export const nevM=()=>pOBJ({fs:`float f=texture(uNoise,vW.xz*.0009+vW.y*.0007).g,g=texture(uNoise,vW.xz*.006).b,h,h2;vec3 c,c2;vec3 p=pho3(vW,n,.0023,3.,.15,c,h)*mix(vec3(1.),pho3(vW+900.,n,.0007,2.,.15,c2,h2),.8);float sn=smoothstep(820.,1080.,vW.y+360.*(f-.5)+260.*(.5-h)+160.*(g-.5)-300.*(1.-n.y));vec3 rk=mix(vec3(.050,.085,.030),vec3(.20,.18,.15),smoothstep(300.,760.,vW.y+200.*(g-.5)))*p;al=mix(rk*(.7+.6*g),vec3(.80,.84,.90)*mix(1.,p.g,.10),sn);r=.9;n=normalize(n+vec3(g-.5,0.,f-.5)*.35+(c+c2)*mix(2.6,1.1,sn));`});
// ---- trees with photographed leaves and bark: full ones near by, sparser ones from there on, and the sparse ones also throw the shadow.  kit: see leafKit in veg.js
const R1=Q.mobile?52:95,RW_=16;
export function woods(K,kit,L,tone='vec3(.60,.70,.58),vec3(.92,.86,.66)'){ // L=[x,y,z,size,turn,kind 0-3,tint]
 const lo=[broad(5,11,4.6,1,.34),broad(12,9.5,3.9,2,.34),kit.sp[2],kit.sp[3]],sh=[broad(5,11,4.6,1,.3),broad(12,9.5,3.9,2,.3)],mk=(rep)=>{const m=kit.mk();m.vertexShader=m.vertexShader.replace('vFade=iB.w;',`{float D=distance(b,uCam);vFade=${rep};}`);m.fragmentShader=m.fragmentShader.replace('vL,vTi);',`vL,vTi)*mix(${tone},vTi)*mix(1.,.50,smoothstep(140.,480.,distance(vW,uCam)));`)
   // light from the sky and through the leaves reaches the shaded side and the inside of a crown
   .replace('a*mix(.55,1.,vAo)','a*mix(.80,1.,vAo)').replace('vAo*vAo,.42','.45+.55*vAo,.42').replace('vec3(.03),.65,0.,0.)','vec3(.03),.9,0.,0.)').replace('vec3(.55,.45,.38),vec3(.75),vTi)','vec3(.85,.72,.62),vec3(1.05),vTi)')
   .replace('vec3 c=shade(s,vW,v,sh);','vec3 c=shade(s,vW,v,sh);c+=s.alb*(vL<-.5?.25:1.)*(envD(vec3(0.,1.,0.))*vec3(.38,.41,.27)+uSunCol*max(uSunDir.y,0.)*vec3(.034,.038,.015));');return m;};
 const near=mk(`clamp((${(R1+RW_).toFixed(1)}-D)/${RW_.toFixed(1)},0.,1.)`),far=mk(`-clamp((D-${R1.toFixed(1)})/${RW_.toFixed(1)},0.,1.)`),one=mk('1.01');
 const dep=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:one.uniforms,defines:{...one.defines,DEPTH:1},side:THREE.DoubleSide,vertexShader:one.vertexShader,fragmentShader:kit.depth,colorWrite:false});
 const B=new Map,C=Q.mobile?80:110;for(const o of L){const k=Math.floor(o[0]/C)+','+Math.floor(o[2]/C)+','+o[5];if(!B.has(k))B.set(k,[]);B.get(k).push(o);}
 for(const l of B.values()){const k=l[0][5],a=new Float32Array(l.length*4),b=new Float32Array(l.length*4),bx=new THREE.Box3;l.forEach((o,i)=>{a.set(o.slice(0,4),i*4);b.set([o[4],k,o[6],1.01],i*4);bx.expandByPoint(new THREE.Vector3(o[0],o[1],o[2]));bx.expandByPoint(new THREE.Vector3(o[0],o[1]+(k<2?15:3)*o[3],o[2]));});bx.expandByScalar(k<2?6:2);const sp=bx.getBoundingSphere(new THREE.Sphere);const A=new THREE.InstancedBufferAttribute(a,4),E=new THREE.InstancedBufferAttribute(b,4);
  const put=(s,m,u)=>{const q=new THREE.InstancedBufferGeometry;for(const n in s.attributes)q.setAttribute(n,s.attributes[n]);q.setIndex(s.index);q.setAttribute('iA',A);q.setAttribute('iB',E);q.instanceCount=l.length;q.boundingSphere=sp;const e=new THREE.Mesh(q,m);e.renderOrder=12;e.userData.cast=false;Object.assign(e.userData,u);K.g.add(e);K.far.push(e);return e;};
  if(k<2){put(kit.sp[k],near,{far:R1+RW_});put(lo[k],far,{far:Q.mobile?420:900,near:R1});const s=put(sh[k],one,{far:Q.mobile?60:170,depth:dep,cast:true,shLay:1});s.layers.set(7);}
  else put(kit.sp[k],one,{far:Q.mobile?130:230});}}
