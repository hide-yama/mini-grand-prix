// マルタ: honey-coloured limestone, dry stone walls, sun-bleached tarmac and the fields of early autumn. Photographs as in machu_mat.js
import * as THREE from 'three';import {Q} from './core.js';import {pOBJ,own} from './machu_mat.js';import {surfM} from './italy_kit.js';import {facM} from './city.js';
const pS=(n,f)=>own(surfM(n,f));
// dry stone: flat weathered lumps, darker in the joints
const DRY=`void dry(vec2 q,vec2 dx,vec2 dy,vec3 T,vec3 B,float px,float nr,inout vec3 al,inout vec3 n,inout float r){vec2 nz=texture(uNoise,q*.17).rg;vec3 f=flag(q*vec2(2.9,4.7)+.5*(nz-.5));float t=h12(f.yz),t2=h12(f.yz+9.),g=texture(uNoise,q*.09).g,ed=f.x*.26+.02*(nz.x-.5);float S=.42+.3*t2;vec3 c;vec3 a=pho(q*S+vec2(t,t2)*5.,dx*S,dy*S,t<.6?3.:2.,.22,c);float jn=gap(ed,.030,px),rd=smoothstep(0.,.075,ed);
 al*=mix(.92,.66+.52*t,smoothstep(.5,.08,px))*(.74+.40*g);al=mix(al,al*vec3(1.10,.94,.74),step(.6,t2)*.7);al=mix(al,vec3(.30,.29,.26),smoothstep(.5,.72,g*.6+t*.35)*.45);al*=mix(vec3(1.),a,.85);al*=1.-.80*jn;al*=mix(1.,.72+.34*rd,nr);n=bmp(n,vW,(.042*rd+.018*t)*nr);n=normalize(n+(T*c.x+B*c.y)*(1.-jn)*1.3*mix(.35,1.,nr));r=.92;}
// sawn limestone in courses: soft, pitted by salt and wind, black where the rain runs
void ash(vec2 q,vec2 dx,vec2 dy,vec3 T,vec3 B,vec2 sz,float old,float px,float nr,inout vec3 al,inout vec3 n,inout float r){vec4 b=bond(q,sz);float t=h12(b.zw),t2=h12(b.zw+5.),t3=h12(b.zw+11.),g=texture(uNoise,q*.031).g,g1=texture(uNoise,q*.11).b,g2=texture(uNoise,q*.9).r,ed=min(b.x,b.y)+.022*(g2-.5)*old,jn=gap(ed,.020+.016*old,px),rd=smoothstep(0.,.05+.03*old,ed),st=texture(uNoise,vec2(q.x*.21,q.y*.020)).r;float S=.33+.2*t2;vec3 c,c2=vec3(0.);vec3 a=pho(q*S+vec2(t,t2)*5.,dx*S,dy*S,t3<.55?6.:3.,.22,c);
 al*=mix(.94,.78+.32*t,smoothstep(.7,.1,px)*(.5+.5*old))*(.80+.36*g);al=mix(al,al*vec3(1.08,.93,.72),step(.62,t2)*.6);al*=mix(vec3(1.),a,.45+.30*old);
 float ho=old*smoothstep(.50,.66,g1*.55+t3*.42);if(ho>.02){vec3 p=pho(q*1.15,dx*1.15,dy*1.15,2.,.15,c2);al*=mix(vec3(1.),p*.86,ho);}
 al*=1.-.55*jn;al=mix(al,al*vec3(.50,.47,.43),smoothstep(.53,.74,st)*(.35+.5*old));al=mix(al,al*vec3(1.22,1.18,1.12),smoothstep(.55,.75,g1)*.35);n=bmp(n,vW,(.022*rd*(.5+old)+.018*t*old-.035*ho*c2.z)*nr);n=normalize(n+(T*(c.x+c2.x*ho*1.5)+B*(c.y+c2.y*ho*1.5))*(1.-jn)*(.45+.55*old)*mix(.4,1.,nr));r=.88;}
`;
const plus=(m,s)=>{m.fragmentShader=m.fragmentShader.replace('void main(){',s+'void main(){');return m;};
const AX=`float px=pxl(vW),nr=smoothstep(.11,.015,px);vec3 an=abs(n);vec2 t0=normalize(vec2(-n.z,n.x)+vec2(1e-4,0.));bool up=an.y>.72;vec3 T=up?vec3(1.,0.,0.):vec3(t0.x,0.,t0.y),B=up?vec3(0.,0.,1.):vec3(0.,1.,0.);vec2 q=vec2(dot(vW,T),dot(vW,B)),dx=vec2(dot(gX,T),dot(gX,B)),dy=vec2(dot(gY,T),dot(gY,B));`;
// third number of a surface: 1 dry stone, 2 rampart, 3 smooth ashlar, 4 rock, 5 straw, 6 painted dome, 7 lead and tin
export const malM=()=>plus(pOBJ({fs:`float k=vM.z;${AX}
 if(k>.5&&k<1.5)dry(q,dx,dy,T,B,px,nr,al,n,r);
 else if(k>1.5&&k<2.5)ash(q,dx,dy,T,B,vec2(.92,.44),1.,px,nr,al,n,r);
 else if(k>2.5&&k<3.5)ash(q,dx,dy,T,B,vec2(.74,.31),.22,px,nr,al,n,r);
 else if(k>3.5&&k<4.5){vec3 c;float h;al*=pho3(vW,n,.22,3.,.25,c,h)*(.7+.5*texture(uNoise,q*.07).g);n=normalize(n+c*1.5);r=.92;}
 else if(k>4.5&&k<5.5){vec3 c;vec3 a=pho(q*.9,dx*.9,dy*.9,1.,.5,c);float w=texture(uNoise,q*vec2(3.,.8)).g;al*=pow(a,vec3(1.3))*(.7+.6*w);n=normalize(n+(T*c.x+B*c.y)*1.3);r=.97;}
 else if(k>5.5&&k<6.5){float g=texture(uNoise,vec2(q.x*.3,q.y*.05)).r,g1=texture(uNoise,q*.4).b;vec3 c;vec3 a=pho(q*.35,dx*.35,dy*.35,6.,.4,c);al*=mix(vec3(1.),a,.55)*(.72+.35*g+.2*g1);al=mix(al,vec3(.25,.20,.15),smoothstep(.55,.75,g)*.4);n=normalize(n+(T*c.x+B*c.y)*.5*nr);r=.8;}
 else if(k>7.5){vec2 f=fract(q/.085+.5*floor(mod(q.y/.085,2.)))-.5;float d=smoothstep(.17,.09,length(f))*smoothstep(.03,.008,px),g=texture(uNoise,q*.5).g;al*=.72+.5*g;al=mix(al,vec3(.42,.38,.22),d*.6);al=mix(al,vec3(.34,.29,.16),smoothstep(.60,.75,g)*.5);r=.85;}
 else if(k>6.5){float g=texture(uNoise,q*.25).g;al*=.75+.45*g;r=mix(r,.7,smoothstep(.5,.7,g));}
 else al*=.86+.22*texture(uNoise,q*.6).g;`}),DRY);
// tarmac and what runs along it. third number of the ribbon: -1..0 dust to clean road, 1 dry stone, 2 painted kerb, 3 sawn stone, 4 the verge in the middle
export const roadM=(name,dash)=>plus(pS(name,`float px=pxl(vW),nr=smoothstep(.10,.012,px),a=abs(l);vec2 sq=vec2(s,l),dx=dFdx(sq),dy=dFdy(sq);vec3 e1=cross(gY,n),e2=cross(n,gX),T=normalize(e1*dx.x+e2*dy.x+1e-9),B=normalize(e1*dx.y+e2*dy.y+1e-9);
 if(k<.5){float g=texture(uNoise,sq*vec2(.013,.05)).r,g1=texture(uNoise,sq*.071).g,g2=texture(uNoise,sq*.47).b;vec3 c,c2;vec3 p=pho(sq*.42,dx*.42,dy*.42,5.,.15,c);al=mix(vec3(.128,.122,.112),vec3(.205,.194,.172),.55*g+.45*g1)*mix(vec3(1.),clamp(p,0.,2.4),.62);
  // old repairs, darker and smoother, with a tarred edge
  vec2 cb=vec2(s/17.,l/3.3+7.),ci=floor(cb),cf=fract(cb)-.5;float h=h12(ci),h2=h12(ci+3.);vec2 hw=vec2(.16+.28*h2,.28+.2*h12(ci+8.));float pd=max((abs(cf.x+(h2-.5)*.1)-hw.x)*17.,(abs(cf.y)-hw.y)*3.3)+.10*(g2-.5);float pa=step(.70,h)*smoothstep(.05,-.05,pd);al=mix(al,vec3(.088,.085,.080)*mix(vec3(1.),p,.5)*(.8+.4*g1),pa*.8);al*=1.-.5*step(.70,h)*smoothstep(.10,.03,abs(pd));
  float cr=abs(texture(uNoise,sq*.063+.35*(vec2(g1,g2)-.5)).r-.5);al*=1.-.55*smoothstep(.007,.0,cr)*smoothstep(.45,.62,g1)*smoothstep(.12,.02,px)*(1.-pa);
  // polished by wheels; rubber where everybody brakes
  float wr=smoothstep(1.3,.2,abs(a-2.2));al*=1.-.16*wr*(.5+g);float rb=texture(uNoise,vec2(s*.008,l*.20)).g;al*=1.-.20*smoothstep(.50,.72,rb);
  ${dash?`float da=step(fract(s/9.),.42)*smoothstep(.085,.065,a);al=mix(al,vec3(.60,.58,.52)*(.7+.5*g2),da*smoothstep(.25,.5,g2+g1*.4)*.85);`:''}
  float ce=floor(-k/100.)*.1,hw2=mod(-k,100.),du=clamp(1.-(hw2-abs(l-ce))/1.5,0.,1.);vec3 d2=vec3(.46,.375,.255)*pho(sq*.55,dx*.55,dy*.55,4.,.2,c2);float dm=smoothstep(.25,.95,du+.55*(g2-.5)+.4*(g1-.5));al=mix(al,d2*(.75+.4*g2),dm*.85);${dash?'al=mix(al,vec3(.62,.60,.54)*(.75+.4*g2),smoothstep(.07,.02,abs(du-.42)-.02)*smoothstep(.30,.52,g2+.2)*.8);':''}
  n=normalize(n+(T*c.x+B*c.y)*.42*mix(.35,1.,nr));r=mix(.74+.12*g2-.10*pa-.06*wr,.95,dm);}
 else{n=normalize(vN);if(dot(n,v)<0.)n=-n;bool up=abs(n.y)>.6;vec2 q=up?vec2(s,l):vec2(s,vR.w),ex=dFdx(q),ey=dFdy(q);vec3 B2=up?B:vec3(0.,1.,0.);
  if(k<1.5){al=vec3(.60,.50,.36);dry(q,ex,ey,T,B2,px,nr,al,n,r);}
  else if(k<2.5){float j=gap((.5-abs(fract(s/1.1)-.5))*1.1,.03,px),e=step(.5,fract(s/2.2)),g=texture(uNoise,q*.5).g,g1=texture(uNoise,q*2.1).b;vec3 c;vec3 p=pho(q*.6,ex*.6,ey*.6,6.,.2,c);al=mix(vec3(.045,.045,.047),vec3(.72,.70,.64),e);al=mix(al,vec3(.42,.35,.24),smoothstep(.50,.72,g*.6+g1*.4)*.75)*mix(vec3(1.),p,.5)*(1.-.5*j);n=normalize(n+(T*c.x+B2*c.y)*.5*nr);r=.8;}
  else if(k<3.5){al=vec3(.66,.535,.35);ash(q,ex,ey,T,B2,vec2(.86,.36),.7,px,nr,al,n,r);}
  else{vec3 c;float g=texture(uNoise,q*.16).g,g1=texture(uNoise,q*.7).b;vec3 so=vec3(.34,.235,.14)*pho(q*.33,ex*.33,ey*.33,4.,.3,c),gr=mix(vec3(.16,.155,.055),vec3(.34,.27,.13),g1)*pho(q*.4,ex*.4,ey*.4,0.,.4,c);al=mix(so,gr,smoothstep(.40,.56,g));n=normalize(n+(T*c.x+B2*c.y)*nr);r=.95;}}`),DRY);
// the fields. uF: see fields() in malta_land.js
export const landM=uF=>pOBJ({uniforms:{uF:{value:uF}},fpre:'uniform sampler2D uF;',fs:`vec2 p=vW.xz;float d=distance(vW,uCam),px=pxl(vW),nr=exp(-d*.02),nm=exp(-d*.0035);vec2 nz=texture(uNoise,p*.19).rg,n2=texture(uNoise,p*.83).gb;float a0=texture(uNoise,p*.0031).g,a1=texture(uNoise,p*.017).r,a2=texture(uNoise,p*.083).b,a3=texture(uNoise,p*.37).g;
 vec4 f=textureLod(uF,(p+(nz-.5)*1.9+(n2-.5)*.7)/2420.+.5,0.);float k=floor(f.g*255./28.),t=f.r,an=f.b*3.14159,t2=fract(t*17.3),t3=fract(t*41.7);vec2 D=vec2(cos(an),sin(an));float u=dot(p,vec2(-D.y,D.x));vec3 c=vec3(0.,0.,.4),c1=c;vec3 soil=mix(vec3(.335,.205,.110),vec3(.50,.385,.245),t2)*(.80+.25*a1+.25*a2),dryg=mix(vec3(.40,.315,.165),vec3(.56,.46,.27),t3)*(.72+.35*a2+.25*a3),grn=mix(vec3(.105,.135,.036),vec3(.19,.19,.062),t2)*(.7+.4*a2+.3*a3);
 vec3 P4=pho(p*.29,gX.xz*.29,gY.xz*.29,4.,.25,c);vec3 P1=pho(p.yx*.37,gX.zx*.37,gY.zx*.37,1.,.35,c1);float rw=smoothstep(.32,.02,px);al=dryg;
 if(k<.5){vec3 q;vec3 g=grn*turf(p,gX.xz,gY.xz,q);float e=smoothstep(.38,.64,a2*.5+a3*.3+a1*.3-.12*t3+.25*(q.z-.4));al=mix(dryg*pow(P1,vec3(.9)),g,e*.62);al=mix(al,soil*P4,smoothstep(.60,.72,a3*.6+a1*.5)*.6);c=mix(c1,q,e);}
 else if(k<1.5){float w=sin(u*6.283/.62+a3*1.5);al=soil*P4*mix(1.,.80+.24*w,rw*.8);n=bmp(n,vW,.05*w*rw*nr);}
 else if(k<2.5){float w=abs(fract(u/.85+.10*(n2.x-.5))-.5)*2.,e=smoothstep(.62,.25,w+.5*(a3-.5));vec3 q;vec3 g=grn*1.15*turf(p,gX.xz,gY.xz,q);al=mix(soil*P4*.8,g,mix(.62,e,rw));c=mix(c,q,e);n=bmp(n,vW,.10*e*rw*nr);}
 else if(k<3.5){float w=abs(fract(u/2.3)-.5)*2.,e=smoothstep(.42,.18,w+.35*(a3-.5)+.25*(n2.x-.5));al=mix(soil*P4,vec3(.115,.135,.040)*(.6+.9*a3),mix(.36,e,rw));n=bmp(n,vW,.34*e*rw*nm);}
 else if(k<4.5){float w=sin(u*6.283/1.05);al=mix(soil*P4,dryg*1.12*P1,.62+.25*w*rw);c=c1;}
 else if(k<5.5){al=vec3(.55,.46,.33)*P4;}
 else{vec3 q;vec3 g=pho(p*.5,gX.xz*.5,gY.xz*.5,5.,.1,q);al=mix(vec3(.165,.155,.138),vec3(.235,.215,.18),a1)*mix(vec3(1.),clamp(g,0.,2.2),.5);c=q*.5;}
 // pines and carobs: needles and shade. town: pale concrete and dust
 if(f.a>.35&&f.a<.7){vec3 q;vec3 g=vec3(.28,.20,.115)*pho(p*.31,gX.xz*.31,gY.xz*.31,1.,.6,q);float e=smoothstep(.42,.62,a2*.5+a3*.5);al=mix(g,mix(vec3(.10,.115,.035),vec3(.30,.25,.12),a3)*P1,e);c=q;}
 else if(f.a>.9&&k<5.5){vec3 q;vec3 g=pho(p*.33,gX.xz*.33,gY.xz*.33,6.,.3,q);al=mix(vec3(.42,.375,.30),vec3(.56,.49,.375),a1)*g*(.75+.4*a2);c=q*.6;}
 else if(f.a>.2&&f.a<.3&&k<5.5){vec3 q;al=mix(grn*1.1,dryg*.8,.35*a3)*turf(p,gX.xz,gY.xz,q);c=q;}
 // limestone comes out where it is steep
 {float st=smoothstep(.84,.66,n.y+.16*(a2-.5)+.1*(a3-.5));if(st>.01){vec3 q;float h;vec3 g=mix(vec3(.50,.41,.275),vec3(.66,.575,.43),a1)*pho3(vW,n,.17,3.,.22,q,h);vec2 w=vec2(dot(p,D),vW.y);g*=.72+.34*smoothstep(.1,.35,abs(fract(w.y/.9+.3*a2)-.5));float pl=smoothstep(.50,.66,a3*.5+a2*.55);g=mix(g,mix(vec3(.10,.11,.035),vec3(.27,.235,.11),a3)*P1,pl*.8);al=mix(al,g,st);c=mix(c,vec3(q.x+q.y,q.z,h),st);}}
 // trodden and dusty beside the road
 if(vC.x>.01){vec3 q;vec3 g=vec3(.50,.41,.285)*pho(p*.52,gX.xz*.52,gY.xz*.52,4.,.15,q)*mix(1.,.55+.9*n2.x,.5);float e=smoothstep(.30,.75,vC.x+.7*(a3-.5));al=mix(al,g,e*.85);c=mix(c,q,e);}
 n=normalize(n+vec3(c.x,0.,c.y)*1.15*mix(.25,1.,nr));r=.95;`});
// beyond: fields too small to see one by one, towns in their stone
export const farM=()=>pOBJ({fs:`vec2 p=vW.xz;float a=texture(uNoise,p*.00021).g,b=texture(uNoise,p*.0011).r,e=texture(uNoise,p*.0067).b,g=texture(uNoise,p*.031).g;float an=floor(b*5.)*.6;vec2 D=vec2(cos(an),sin(an)),q=vec2(dot(p,D),dot(p,vec2(-D.y,D.x)))/vec2(74.,38.);q.x+=.5*mod(floor(q.y),2.);float t=h12(floor(q)),t2=h12(floor(q)+7.);vec2 f=.5-abs(fract(q)-.5);float w=min(f.x*74.,f.y*38.);
 al=t<.42?mix(vec3(.44,.35,.19),vec3(.54,.45,.27),t2):t<.72?mix(vec3(.36,.23,.13),vec3(.47,.36,.23),t2):mix(vec3(.115,.135,.045),vec3(.19,.185,.07),t2);al*=.72+.35*e+.3*g;al=mix(al,vec3(.55,.47,.35),smoothstep(2.2,.8,w)*.6);al=mix(al,vec3(.085,.10,.035),smoothstep(.60,.70,e*.6+g*.4)*.8);al=mix(al,vec3(.50,.42,.30)*(.7+.6*g),smoothstep(.86,.70,n.y));float sh=smoothstep(7.,1.,vW.y);al=mix(al,vec3(.60,.53,.41),sh);r=.95;`});
export const seaM=()=>pOBJ({fs:`float d=distance(vW,uCam);vec2 p=vW.xz;float a=texture(uNoise,p*.0006+uTime*.0006).r,b=texture(uNoise,p*.0041-uTime*.0021).g;al=mix(vec3(.010,.060,.110),vec3(.014,.095,.150),a);r=.20;n=normalize(vec3((b-.5)*.10,1.,(a-.5)*.10));`});
// houses of limestone: the painted plaster of the Italian streets turned into courses of stone
export const casaM=p=>{const m=facM(p),a='al*=.66+.34*g0+.30*g1+.12*(g2-.5);',f=m.fragmentShader;if(!f.includes(a))throw new Error('facM changed');
 m.fragmentShader=f.replace(a,`float pn=step(.80,fract(sd*23.));{vec3 o0=n;float r0=r;vec2 qa=vec2(u,vW.y),ex=dFdx(qa),ey=dFdy(qa);ash(qa+vec2(sd*50.,0.),ex,ey,T,vec3(0.,1.,0.),vec2(.62,.27),.12+.45*step(.55,fract(sd*67.)),px,near,al,n,r);if(pn>.5){al=mix(al,vec3(dot(vC,vec3(.333)))*vec3(1.06,.98,.86)*(.75+.3*g0+.2*g1),.7);n=normalize(mix(n,o0,.6));}al*=1.06;r=r0;}`)
  // no painted coats and no bricks: stone all the way
  .replace('if(kd<1.5){float ol=','if(kd<-1.5){float ol=').replace('wear*mix(.6,1.,near)','0.').replace('HT+=wear*(','HT+=0.*wear*(').replace('al=mix(al,al*.55,we*.5*near)','al=al');
 return plus(own(m),DRY);};
