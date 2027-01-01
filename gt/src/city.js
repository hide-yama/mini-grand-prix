// real cities from map data: walls, tiled roofs, quays, paving, little bridges. Shared by the Italian city courses
// Map data (c) OpenStreetMap contributors, ODbL. The files are made by tools/citygen.py
import * as THREE from 'three';import {Q,mat,lerp,clamp,gz,LAY} from './core.js';import {RD} from './road.js';import {part,merge} from './items.js';import {yawAt} from './world.js';
import {OBJ,V,M4,PI,mx,bx,cy,wall,WHT,DRK} from './italy_kit.js';
export const CITY={};
export async function loadCity(n){if(CITY.n===n)return;const d=JSON.parse(new TextDecoder().decode(await gz('assets/city/'+n+'.json.gz')));const un=a=>{const o=[];let x=0,z=0;for(let i=0;i<a.length;i+=2){x+=a[i];z+=a[i+1];o.push([x/10,z/10]);}return o;};
 CITY.n=n;CITY.f=d.f;CITY.br=d.br;CITY.tr=d.tr;CITY.pi=d.pi;CITY.land=d.land.map(un);CITY.b=d.b.map(b=>({k:b[0],h:b[1]/10,b:b[2]/10,s:b[3]/1000,sh:b[4],rh:b[5]/10,c:b[6],i:b[7],r:un(b[8]),o:b.slice(9).map(un)}));}
export const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
export const inside=(x,z,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c;};
const lin=h=>[1,3,5].map(k=>Math.pow(parseInt(h.slice(k,k+2),16)/255,2.2));
// move every wall of a ring outwards by d (inwards if negative); null when that breaks the shape
const off=(r,d,lim=2.5)=>{const n=r.length,o=[];for(let i=0;i<n;i++){const a=r[(i+n-1)%n],b=r[i],c=r[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const l=Math.hypot(ux,uz)||1,m=Math.hypot(vx,vz)||1;ux/=l;uz/=l;vx/=m;vz/=m;const n0=[uz,-ux],n1=[vz,-vx];let x=n0[0]+n1[0],z=n0[1]+n1[1];const q=x*x+z*z;if(q<.08){x=n0[0];z=n0[1];}else{const k=2/q;x*=k;z*=k;const L=Math.hypot(x,z);if(L>lim){x*=lim/L;z*=lim/L;}}o.push([b[0]+x*d,b[1]+z*d]);}
 if(d<0){for(let i=0;i<n;i++){const j=(i+1)%n;if((r[j][0]-r[i][0])*(o[j][0]-o[i][0])+(r[j][1]-r[i][1])*(o[j][1]-o[i][1])<=0)return null;}if(area(o)<area(r)*.12)return null;}return o;};
// ---- plaster, windows, shutters, stone frames: all drawn from real measures of each wall
// p: g ground floor, s storey, w window spacing, hw half width, arch(seed) 0 flat 1 round 2 pointed, shut colour
export const facM=p=>mat({name:'fac',side:THREE.DoubleSide,vs:`in vec3 col;in vec4 fa,fb;out vec3 vW,vN,vC;out vec4 vF,vG;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vC=col;vF=fa;vG=fb;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fpre:`in vec3 vW,vN,vC;in vec4 vF,vG;
 float wsd(vec2 p,float hw,float t,float ty){float a=abs(p.x);if(p.y<t)return max(a-hw,-p.y);float y=p.y-t;if(ty<.5)return max(a-hw,y-.22);if(ty<1.5)return length(vec2(a,y))-hw;float R=1.75*hw;return length(vec2(a+R-hw,y))-R-.10*exp(-a*a*120.)*step(hw*.6,y);}
 vec3 brick(vec2 q,vec3 a){vec2 b=vec2(q.x/.52+.5*mod(floor(q.y/.16),2.),q.y/.16);vec2 f=abs(fract(b)-.5);float h=h12(floor(b));return a*(.7+.5*h)*mix(.72,1.,smoothstep(.5,.40,f.y)*smoothstep(.5,.46,f.x));}`,
 fs:`vec3 shopw(vec2 q,float hw,float hh,float s,float nr){vec3 c=vec3(.16,.105,.055)*(1.-.3*abs(q.x)/hw);vec2 k=vec2(q.x/.30,(q.y-.55)/.52),f=fract(k)-.5;float h=h12(floor(k)+floor(s*13.)),t=h12(vec2(floor(s*7.),3.));vec3 g=mix(vec3(.5),.5+.5*cos(6.283*(h*.5+t+vec3(0.,.33,.67))),.42)*.34;float it=smoothstep(.06,-.02,length(f*vec2(1.,.9)+vec2(0.,.12))-.22-.12*h)*step(.15,h);c=mix(c,g,it*step(0.,k.y)*step(q.y,hh+.1)*nr);c=mix(c,vec3(.07,.04,.02),smoothstep(.46,.49,abs(f.y))*step(0.,k.y)*step(q.y,hh+.4));c=mix(c,vec3(.10,.06,.035),step(q.y,.5));float m=min(abs(abs(q.x)-hw*.36),abs(q.y-hh));return mix(vec3(.05,.07,.06),c,smoothstep(.03,.05,m));}
	 void main(){vec3 N=normalize(vN),n=N,v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;vec3 T=vec3(-N.z,0.,N.x);float u=vF.x,y=vF.y,W=vF.z,H=vF.w,sd=vG.x,kd=vG.y;bool tw=kd>3.5;if(tw)kd=2.;float d=distance(vW,uCam);
 float px=max(fwidth(u),fwidth(y))+.004,near=smoothstep(.55,.10,px);vec2 nq=vec2(u+sd*91.,y);
 float g0=texture(uNoise,nq*.021).r,g1=texture(uNoise,nq*.11).g,g2=texture(uNoise,nq*.43).b;vec3 al=vC;float r=.9,em=0.,me=0.;vec3 st=vec3(.72,.69,.62)*(.78+.3*g1);
 al*=.66+.34*g0+.30*g1+.12*(g2-.5);
 // old plaster: bricks show through low on the wall
 if(kd>2.5){al=vC*(.93+.10*g1);st=vec3(.72,.69,.62)*(.90+.10*g1);}float wear=smoothstep(${(.62+(p.neat||0)).toFixed(2)},${(.76+(p.neat||0)).toFixed(2)},g0+.22*g1-.05*y*${(p.wear??.35).toFixed(2)}+.08*sin(sd*40.));if(kd>1.5&&kd<2.5)wear=tw?1.:step(.45,fract(sd*7.))*.9;if(kd>2.5&&kd<3.5)wear=0.;al=mix(al,brick(vec2(u,y),${p.tow&&`tw?${p.tow}:`||''}vec3(.42,.18,.105)),wear*mix(.6,1.,near));${p.rust?`if(kd>.5&&kd<1.5&&fract(sd*3.)<${p.rust}){vec2 rs=y<${p.g.toFixed(1)}?vec2(1.1,.56):vec2(.85,.38);vec2 rb=vec2(u/rs.x+.5*mod(floor(y/rs.y),2.),y/rs.y);vec2 rf=.5-abs(fract(rb)-.5);float rh=h12(floor(rb)),re=min(rf.x*rs.x,rf.y*rs.y);al=${p.stone||'vec3(.46,.36,.23)'}*(.68+.30*rh+.25*g1)*mix(1.,mix(.45,1.,smoothstep(0.,.06,re)),near);n=normalize(n+(T*(step(.5,fract(rb.x))-.5)*smoothstep(.10,.0,rf.x*rs.x)+vec3(0.,(step(.5,fract(rb.y))-.5)*smoothstep(.10,0.,rf.y*rs.y),0.))*near*1.2);}`:''}
 float G=${p.g.toFixed(2)},top=${(p.top??.9).toFixed(2)},S0=${p.s.toFixed(2)};if(kd>2.5){G=5.7;S0=5.3;}float ns=max(1.,floor((H-G-top)/S0+.5)),S=(H-G-top)/ns;float cw0=${p.w.toFixed(2)}*(kd>.5&&kd<1.5?1.08:.92+.25*fract(sd*13.));
 bool blank=W<1.9||H<3.4||S<1.8||vG.w>.5;
 if(kd>2.5&&kd<3.5)cw0=3.9;float nc=max(1.,floor((W-.5)/cw0+.5)),cw=W/nc;float ci=floor(u/cw),x=(fract(u/cw)-.5)*cw;
 if(kd>2.5&&y>G){cw*=.5;nc*=2.;ci=floor(u/cw);x=(fract(u/cw)-.5)*cw;}
  float fl=floor((y-G)/S),yy=y-G-fl*S;float ty=${p.arch};if(kd>1.5)ty=1.;
 if(tw){ // bell towers: brick, corner strips, open arches under the roof
  float e0=min(u,W-u),t0=H-7.6;if(W>2.4&&H>14.){float pl=smoothstep(px,-px,min(e0-.7,abs(u-W*.5)-.35));al*=mix(.80,1.08,step(t0,y)>0.?1.:pl);float n0=W>5.2?3.:2.,c0=(W-1.2)/n0;vec2 q=vec2((fract((u-.6)/c0)-.5)*c0,y-t0-.5);float w=wsd(q,c0*.34,4.0,1.);if(u<.6||W-u<.6)w=9.;
   al=mix(al,st,smoothstep(px,-px,w-.20));float in0=smoothstep(px,-px,w);al=mix(al,vec3(.02,.022,.026),in0);al=mix(al,st,smoothstep(px,-px,min(abs(y-t0),abs(y-t0-6.6))-.22));if(y<t0-2.){float s=max(abs(u-W*.5)-.16,abs(mod(y,7.)-4.)-.6);al=mix(al,vec3(.03),smoothstep(px,-px,s));}}
 }else if(kd>1.5&&kd<2.5){ // churches: tall sparse windows and flat buttresses
  blank=blank||H<7.;float bw=6.5;nc=max(1.,floor(W/bw+.5));cw=W/nc;ci=floor(u/cw);x=(fract(u/cw)-.5)*cw;float pl=smoothstep(cw*.5-.45,cw*.5-.40,abs(x));al=mix(al,al*1.25+.03,pl);if(!blank){vec2 q=vec2(x,y-H*.42);float w=wsd(q,.75,H*.27,1.);al=mix(al,st,smoothstep(px,-px,w-.28));float in0=smoothstep(px,-px,w);al=mix(al,vec3(.025,.028,.035),in0);r=mix(r,.2,in0);}
 }else if(!blank){
  vec3 V3=vec3(dot(v,T),v.y,max(abs(dot(v,N)),.12));
  bool gf=y<G;float s0=gf?0.:1.,ro=h12(vec2(ci+fl*37.,sd*977.)),rc=h12(vec2(ci*3.,sd*311.));float hw=${p.hw.toFixed(2)},sill=.95,hh=S-sill-1.25;bool mid=abs(ci-(nc-1.)*.5)<(nc>6.5?1.6:1.1);bool poly=kd>.5&&kd<1.5&&mid&&!gf&&fl<2.5&&nc>2.5;
  if(kd>2.5){hw=cw*.34;sill=.55;hh=S-2.2-hw;if(gf){hw=cw*.38;sill=0.;hh=G-1.0-hw;}yy=gf?y:yy;poly=!gf;}
  else if(poly){hw=cw*.40;sill=.25;hh=S-.9-sill-hw*1.3;}
  else if(gf){bool door=rc<${(p.shop??.30).toFixed(2)};yy=y;if(door){hw=min(1.25,cw*.36);sill=0.;hh=G-1.5;ty=rc<.1?1.:ty;}else{hw=.48;sill=1.5;hh=min(1.15,G-2.6);ty=0.;}}
  else if(fl>ns-1.5&&ns>2.5){hh*=.62;ty=min(ty,1.);}
  vec2 q=vec2(x,yy-sill);float w=wsd(q,hw,hh,ty);float gone=(!poly&&kd<2.5&&ro<.10)?1.:0.;if(gone>.5)w=9.;
  // carved frame, sill, little roof over the window
  float fr=kd>2.5?.0:poly?.13:.17;float f1=smoothstep(px,-px,w-fr);float sl=smoothstep(px,-px,max(abs(q.x)-hw-.28,abs(q.y+.10)-.10))*(1.-gone);vec3 sc=mix(st,vec3(.40,.37,.33),step(.72,fract(sd*29.))*(kd<.5?1.:0.)*${(p.grey??0).toFixed(1)});
  al=mix(al,sc,max(f1,sl));r=mix(r,.7,f1);float drip=smoothstep(.0,.5,-q.y)*smoothstep(1.6,.2,-q.y)*smoothstep(hw+.35,hw,abs(q.x))*(1.-gone);al*=1.-.22*drip*g2;
  al*=1.-.45*smoothstep(.22,0.,w-fr)*step(0.,w-fr)*smoothstep(-.1,.3,q.y-hh)*near; // shade above
  // the opening has real depth: look past its edge
  float dp=kd>2.5?(gf?2.6:.9):.30;vec2 q2=q-V3.xy/V3.z*dp;float w2=wsd(q2,hw,hh,ty);float in0=smoothstep(px,-px,w);
  float rev=smoothstep(-px,px,w2);vec3 gl;float gr=.10,ge=0.;
  if(kd>2.5){vec2 q3=q2;gl=vec3(.05,.042,.034);if(gf){float sh=smoothstep(hw*.95,hw*.8,abs(q3.x))*step(q3.y,2.7);gl=mix(vec3(.13,.11,.085),mix(vec3(.05,.03,.02),vec3(.45,.30,.12),step(.35,rc)),sh);ge=.15*sh+uNight*1.6*sh;gr=.5;}else{float m=min(abs(q3.x),abs(fract(q3.y/1.1)-.5)*1.1);gl=mix(vec3(.22,.20,.17),vec3(.02,.025,.03),smoothstep(.03,.06,m));}}
  else if(gf&&sill<.1){gl=rc<.10?vec3(.10,.045,.02)*(.7+.6*step(.5,fract(q2.x*3.5))):shopw(q2,hw,hh,ci+sd*91.,near);gr=.35;ge=.12+uNight*1.8*step(.10,rc);}
  else{float cu=step(.45,ro)*smoothstep(hw*(.15+.5*fract(ro*9.)),hw*(.20+.5*fract(ro*9.)),abs(q2.x));gl=mix(vec3(.014,.018,.022),vec3(.34,.31,.26),cu*.5);float m=min(abs(q2.x),abs(q2.y-hh*.62));gl=mix(vec3(.24,.21,.17),gl,smoothstep(.025,.05,m)*near+1.-near);ge=uNight*step(.55,fract(ro*17.))*2.2;if(ge>.05)gl=mix(gl,vec3(.95,.55,.20),.8);}
  vec3 rv=sc*(.34+.25*step(0.,q2.x*q.x));vec3 ic=mix(gl,rv,rev);al=mix(al,ic,in0);r=mix(r,mix(gr,.8,rev),in0);em=in0*(1.-rev)*ge;
  // wooden shutters, open or closed
  if(kd<.5&&!gf&&gone<.5){float op=step(.24,fract(ro*5.));float a=abs(q.x);float ht=hh+(ty>.5?hw*.2:.15);float s1=op>.5?max(abs(a-hw-.12-hw*.5)-hw*.5,max(-q.y,q.y-ht)):max(a-hw,max(-q.y,q.y-ht));float s2=smoothstep(px,-px,s1);vec3 c0=${p.shut};c0*=.75+.5*fract(sd*57.);float sl2=abs(fract(q.y/.11)-.5)*2.;c0*=mix(.8,.5+.6*sl2,near);al=mix(al,c0,s2);r=mix(r,.65,s2);em*=1.-s2*(1.-op);al*=1.-.3*smoothstep(.09,0.,s1)*step(0.,s1)*near;}
  // stone bands between floors, balustrade in front of the big windows
  float bd=kd>.5?.16:.07;if(!gf||y>G-.3){float b=smoothstep(px,-px,abs(y-G-fl*S)-bd);if(kd>.5||fract(sd*19.)>.55)al=mix(al,st,b);}
  if(poly&&yy<1.05){float k=abs(fract(q.x/.24)-.5)*.24;float b=max(smoothstep(px,-px,k-.055),smoothstep(px,-px,min(abs(yy-.98),abs(yy-.06))-.07));al=mix(al*.75,st,b);}
  if(kd>2.5){float c=smoothstep(px,-px,cw*.5-abs(x)-.24);al=mix(al,st*1.08,c*.8);float b=smoothstep(px,-px,abs(y-G-fl*S)-.3);al=mix(al,st*1.1,b);}
 }
 // plinth, cornice, water marks
 if(vG.z<.5){al=mix(al,st*.72,smoothstep(px,-px,y-1.0-.25*fract(sd*7.))*${(p.pl??.85).toFixed(2)});float wt=smoothstep(1.7,.2,vW.y+.8*(g1-.5));al*=mix(vec3(1.),vec3(.34,.38,.28),wt*${(p.wet??0).toFixed(1)});al*=1.-.22*smoothstep(3.5,0.,y)*g0;}
 float cn=smoothstep(px,-px,H-y-(kd>.5?.55:.28));al=mix(al,st*.95,cn*.85);al*=1.-.30*smoothstep(1.4,.3,H-y)*(1.-cn);
 n=normalize(n+(T*(g2-.5)+vec3(0.,g1-.5,0.))*.16*near);
 Surf s=Surf(al*(1.-me),n,clamp(r,.06,1.),vec3(.04),1.,0.,0.);float sh;vec3 c=shade(s,vW,v,sh);c+=al*em;oC=vec4(atmos(c,vW),1.);}`,dfs:'void main(){oC=vec4(1.);}'});
export const roofM=(c0='vec3(.30,.115,.055)',c1='vec3(.52,.24,.13)')=>OBJ({fs:`if(vM.z<.5){vec2 h=n.xz;float l=length(h);h=l<.05?vec2(.8,.6):h/l;float a=dot(vW.xz,vec2(-h.y,h.x)),b=dot(vW.xz,h);float px=fwidth(a)+.002,nr=smoothstep(.22,.05,px);float k=fract(a/.34)-.5;float row=floor(b/.42);float g=texture(uNoise,vW.xz*.017).r,g2=h12(vec2(floor(a/.34),row));al=mix(${c0},${c1},g*.6+g2*.5*nr+.2*(1.-nr));al=mix(al,vec3(.20,.17,.12),smoothstep(.55,.75,texture(uNoise,vW.xz*.05).g)*.55);al*=mix(.8,.45+.75*smoothstep(.5,.15,abs(k)),nr);al*=mix(1.,.75+.25*smoothstep(0.,.15,fract(b/.42)),nr);n=normalize(n+vec3(-h.y,0.,h.x)*k*1.5*nr);r=.88;}else{float g=texture(uNoise,vW.xz*.05+vW.y*.03).g;al*=.75+.4*g;}`});
// ---- the whole town. o: fac (material), pal (plaster colours), y ground height(x,z), pitch
export function town(K,o){const ch={},CS=o.chunk||230,roof=o.roof||roofM(),cell=(x,z)=>{const k=Math.floor(x/CS)+','+Math.floor(z/CS);return ch[k]=ch[k]||{p:[],n:[],c:[],a:[],b:[],rp:[],rn:[],rc:[],rm:[]};};
 const Y=o.y||(()=>o.y0??1.55),fronts=[],chim=[];
 const tri=(C,a,b,c,col,t)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1,s=(t===1||y>=0?1:-1)/l;x*=s;y*=s;z*=s;C.rp.push(...a,...b,...c);for(let k=0;k<3;k++){C.rn.push(x,y,z);C.rc.push(...col);C.rm.push(0,.88,t||0,0);}};
 const cap=(C,r,h,y,col,t)=>{const F=THREE.ShapeUtils.triangulateShape(r.map(p=>new THREE.Vector2(...p)),h.map(q=>q.map(p=>new THREE.Vector2(...p)))),A=[...r,...h.flat()];for(const f of F)tri(C,[A[f[0]][0],y,A[f[0]][1]],[A[f[1]][0],y,A[f[1]][1]],[A[f[2]][0],y,A[f[2]][1]],col,t);};
 const band=(C,r,y0,q,y1,col,t)=>{for(let i=0;i<r.length;i++){const j=(i+1)%r.length,a=[r[i][0],y0,r[i][1]],b=[r[j][0],y0,r[j][1]],c=[q[j][0],y1,q[j][1]],d=[q[i][0],y1,q[i][1]];tri(C,a,b,c,col,t);tri(C,a,c,d,col,t);}};
 const TL=[1,1,1],LD=[.36,.40,.40];
 for(const b of CITY.b){let cx=0,cz=0;for(const p of b.r){cx+=p[0];cz+=p[1];}cx/=b.r.length;cz/=b.r.length;if(b.k===6||o.skip&&o.skip(b,cx,cz))continue;const C=cell(cx,cz),g=Y(cx,cz),gm=o.y?Math.min(g,...b.r.map(p=>Y(p[0],p[1]))):g,pc=b.c?lin(b.c).map(v=>Math.min(v,.75)):o.pal[Math.floor(b.s*997)%o.pal.length],col=b.k===3?[.66,.62,.53]:b.k===2&&!b.c?[.60,.53,.44]:pc;
  const A=Math.abs(area(b.r)),H=Math.max(2.2,b.h-b.b-(b.rh&&b.rh<b.h?b.rh:0)),y0=gm+b.b-(b.b?0:.6),y1=g+b.b+H;
  for(const r of[b.r,...b.o])for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dz=q[1]-p[1],W=Math.hypot(dx,dz);if(W<.05)continue;const nx=dz/W,nz=-dx/W,kd=b.k===5?0:b.k,bl=b.k===5||b.b>0&&b.k!==2&&H<4?1:0;
   const P=[[p[0],y0,p[1],0,y0-g-b.b],[q[0],y0,q[1],W,y0-g-b.b],[q[0],y1,q[1],W,H],[p[0],y1,p[1],0,H]];for(const k of[0,1,2,0,2,3]){const v=P[k];C.p.push(v[0],v[1],v[2]);C.n.push(nx,0,nz);C.c.push(...col);C.a.push(v[3],v[4],W,H);C.b.push(b.s,kd,b.b?1:0,bl);}
   if(!b.b&&W>6&&r===b.r){const mxx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;fronts.push({x:mxx,z:mz,nx,nz,tx:dx/W,tz:dz/W,W,H,b,g});}}
  // roofs
  const sh=b.sh,r0=Math.sqrt(A/PI);
  if(sh==='dom'||sh==='oni'){const n=Math.max(14,Math.min(36,b.r.length)),hh=b.rh||r0*(sh==='oni'?1.6:1);const pr=[];for(let k=0;k<=9;k++){const t=k/9;pr.push(sh==='oni'?[r0*(1-t)**.6*(1+.45*Math.sin(t*PI*.9)),t*hh]:[r0*Math.cos(t*PI/2),Math.sin(t*PI/2)*hh]);}for(let k=0;k<9;k++)for(let j=0;j<n;j++){const f=(m,a)=>[cx+Math.cos(a/n*2*PI)*pr[m][0],y1+pr[m][1],cz+Math.sin(a/n*2*PI)*pr[m][0]];tri(C,f(k,j),f(k,j+1),f(k+1,j+1),LD,1);tri(C,f(k,j),f(k+1,j+1),f(k+1,j),LD,1);}continue;}
  if(sh==='pyr'||sh==='con'||b.k===4){const e=off(b.r,.35)||b.r,h=b.rh||r0*(b.k===4?(b.s*9%1<.5?2.6:1.0):.7);for(let i=0;i<e.length;i++){const q=e[(i+1)%e.length];tri(C,[e[i][0],y1,e[i][1]],[q[0],y1,q[1]],[cx,y1+h,cz],A<160?LD:TL,A<160&&b.h>25?1:0);}continue;}
  if(sh==='fla'||A<9||b.k===5&&A<30){cap(C,b.r,b.o,y1,[.55,.50,.43],1);continue;}
  const e=off(b.r,o.eave||.5)||b.r;band(C,b.r,y1-.02,e,y1+.10,[.62,.57,.48],1);
  const pt=o.pitch??.36;let done=false;
  if(b.r.length===4&&!b.o.length){const l=[0,1,2,3].map(i=>Math.hypot(e[(i+1)%4][0]-e[i][0],e[(i+1)%4][1]-e[i][1])),s=l[0]+l[2]<l[1]+l[3]?0:1,sw=(l[s]+l[s+2])/4,a=e[s],c=e[(s+1)%4],d=e[(s+2)%4],f=e[(s+3)%4],m0=[(a[0]+c[0])/2,(a[1]+c[1])/2],m1=[(d[0]+f[0])/2,(d[1]+f[1])/2],L=Math.hypot(m1[0]-m0[0],m1[1]-m0[1]),hip=b.k===2||sh==='gab'?0:Math.min(sw/L,.5),h=b.rh||Math.min(sw*pt*(b.k===2?1.25:1),6),R0=[lerp(m0[0],m1[0],hip),y1+h,lerp(m0[1],m1[1],hip)],R1=[lerp(m1[0],m0[0],hip),y1+h,lerp(m1[1],m0[1],hip)],E=p=>[p[0],y1+.1,p[1]];
   if(L>1){tri(C,E(a),E(c),R0,hip?TL:col,hip?0:1);tri(C,E(d),E(f),R1,hip?TL:col,hip?0:1);tri(C,E(c),E(d),R1,TL,0);tri(C,E(c),R1,R0,TL,0);tri(C,E(f),E(a),R0,TL,0);tri(C,E(f),R0,R1,TL,0);done=true;}}
  if(!done){let q=null,w=0;for(const t of[4.2,2.8,1.7]){if(t>r0*.7)continue;q=off(b.r,-t,3);if(q){w=t;break;}}if(q&&!b.o.some(h=>h.some(p=>!inside(p[0],p[1],q)))){band(C,e,y1+.1,q,y1+.1+(w+.5)*pt,TL,0);cap(C,q,b.o,y1+.1+(w+.5)*pt,TL,0);if(b.o.length)for(const h of b.o)band(C,h,y1-.1,h,y1+.1+(w+.5)*pt,col,1);}else cap(C,e,b.o,y1+.1,TL,0);}
  if(b.k<2&&A>45&&H>6)chim.push([b,y1,cx,cz]);}
 const F=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);
 for(const k in ch){const C=ch[k];for(const[gz_,m]of[[()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',F(C.p,3));g.setAttribute('normal',F(C.n,3));g.setAttribute('col',F(C.c,3));g.setAttribute('fa',F(C.a,4));g.setAttribute('fb',F(C.b,4));return C.p.length?g:null;},o.fac],[()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',F(C.rp,3));g.setAttribute('normal',F(C.rn,3));g.setAttribute('col',F(C.rc,3));g.setAttribute('mt',F(C.rm,4));return C.rp.length?g:null;},roof]]){const g=gz_();if(!g)continue;g.computeBoundingSphere();const e=K.add(g,m,{cube:k.length?1:0});e.userData.far=o.far||1400;K.far.push(e);}}
 return{fronts,chim};}
// ---- ground, quay walls with a white stone edge
export function ground(K,o){const y=o.y0??1.55,out=CITY.land.filter(r=>area(r)>0),hol=CITY.land.filter(r=>area(r)<0);const P=[];for(const r of out){const h=hol.filter(q=>inside(q[0][0]+.01,q[0][1]+.01,r)&&!out.some(s=>s!==r&&Math.abs(area(s))<Math.abs(area(r))&&inside(q[0][0]+.01,q[0][1]+.01,s)));const A=[...r,...h.flat()],F=THREE.ShapeUtils.triangulateShape(r.map(p=>new THREE.Vector2(...p)),h.map(q=>q.map(p=>new THREE.Vector2(...p))));for(const f of F)for(const k of f)P.push(A[k][0],y,A[k][1]);}
 const g=new THREE.BufferGeometry(),n=P.length/3;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));const N=new Float32Array(n*3),c=new Float32Array(n*3),m=new Float32Array(n*4);for(let i=0;i<n;i++){N[i*3+1]=1;c.set([.5,.5,.5],i*3);m.set([0,.8,0,0],i*4);}g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('col',new THREE.BufferAttribute(c,3));g.setAttribute('mt',new THREE.BufferAttribute(m,4));K.add(g,o.mat,{cast:0,cull:0,cube:0});
 if(o.quay===0)return;const W=[],box=(a,b,y0,y1,t,cl)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.3)return;W.push(bx(L+.05,y1-y0,t,cl,[0,.75,0,0]).applyMatrix4(mx((a[0]+b[0])/2,(y0+y1)/2,(a[1]+b[1])/2,Math.atan2(dz,dx))));};const B={};
 for(const r of CITY.land)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],mx0=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(!o.near(mx0,mz))continue;const k=Math.floor(mx0/300)+','+Math.floor(mz/300);W.length=0;box(a,b,(o.wy||0)-2,y-.05,.5,o.qc||[.40,.33,.27]);box(a,b,y-.05,y+.16,.75,[.74,.71,.64]);(B[k]=B[k]||[]).push(...W);}
 const qm=OBJ({fs:`float g=texture(uNoise,vec2(vW.x+vW.z,vW.y*2.)*.13).g,g2=texture(uNoise,vec2(vW.x-vW.z,vW.y)*.6).b;if(vC.x<.6){vec2 b=vec2((abs(n.x)>.7?vW.z:vW.x)/.7+.5*mod(floor(vW.y/.28),2.),vW.y/.28);vec2 f=abs(fract(b)-.5);al*=(.7+.5*h12(floor(b)))*mix(.7,1.,smoothstep(.5,.42,max(f.x,f.y)));}al*=.7+.35*g+.25*g2;float w=smoothstep(.95,.15,vW.y-(${(o.wy||0).toFixed(1)})+.5*(g-.5));al=mix(al,vec3(.035,.055,.022),w*.9);r=mix(r,.35,w);`});
 for(const k in B)K.add(merge(B[k]),qm,{cast:0});}
// ---- the small bridges over the side canals
export function bridges(K,y=1.55){const L=10,h=2.3,s=new THREE.Shape();s.moveTo(-L/2,-.2);for(let k=0;k<=12;k++){const t=k/12*2-1;s.lineTo(t*L/2,h*(1-t*t)+.12);}s.lineTo(L/2,-.2);s.lineTo(L*.36,-1);s.quadraticCurveTo(L*.28,h*.72,0,h*.74);s.quadraticCurveTo(-L*.28,h*.72,-L*.36,-1);s.closePath();const body=new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:false,curveSegments:10});body.translate(0,0,-1.5);const o=[part(body,[.46,.24,.16],[0,.85,0,0])];
 for(const z of[-1.42,1.42]){for(let k=0;k<10;k++){const a=k/10*2-1,b=(k+1)/10*2-1,ya=h*(1-a*a),yb=h*(1-b*b),l=Math.hypot((b-a)*L/2,yb-ya);o.push(bx(l+.03,.16,.24,WHT,[0,.7,0,0],[(a+b)/4*L,(ya+yb)/2+1.05,z],[0,0,Math.atan2(yb-ya,(b-a)*L/2)]),bx(l+.03,.95,.10,[.10,.10,.11],[.6,.5,0,0],[(a+b)/4*L,(ya+yb)/2+.52,z],[0,0,Math.atan2(yb-ya,(b-a)*L/2)]),bx(l+.03,.2,.30,WHT,[0,.7,0,0],[(a+b)/4*L,(ya+yb)/2+.05,z*1.03],[0,0,Math.atan2(yb-ya,(b-a)*L/2)]));}}
 for(let k=0;k<14;k++){const t=(k+.5)/14*2-1;o.push(bx(.5,.16,2.6,[.62,.59,.53],[0,.8,0,0],[t*L/2,h*(1-t*t)+.10,0]));}
 const m=OBJ({fs:`if(vC.x<.11&&vM.x>.5&&d0()>.0)discard;float g=texture(uNoise,vW.xz*.2+vW.y*.3).g;if(vC.x>.4&&vC.y<.3){vec2 b=vec2(vL.x/.5+.5*mod(floor(vL.y/.18),2.),vL.y/.18);vec2 f=abs(fract(b)-.5);al*=(.7+.5*h12(floor(b)))*mix(.7,1.,smoothstep(.5,.4,max(f.x,f.y)));}al*=.7+.5*g;`,fpre:'float d0(){float a=abs(fract(vL.x/.42)-.5)*.42;float c=abs(length(vec2(a,fract(vL.y*1.05)-.5))-.17);return min(a-.0,c)>.035?1.:0.;}'});
 K.instS(merge(o),m,CITY.br.map(b=>mx(b[0],y,b[1],b[2],b[3]/L*1.15,clamp(b[3]/L,.75,1.3),b[4]/3)),{far:420},260);}
// ---- balconies, chimneys and awnings close to the road, standing out from the walls
export function trim(K,T,o){const g0=o.g,s0=o.s,w0=o.w,bal=[],ch=[],aw=[],ln=[];
 const d2=(x,z,i)=>{let m=1e9;for(let q=-14;q<=14;q+=2){const j=RD.w(i+q),e=(RD.x[j]-x)**2+(RD.z[j]-z)**2;if(e<m)m=e;}return Math.sqrt(m);};
 for(const f of T.fronts){const b=f.b;if(b.k>1)continue;const d=d2(f.x,f.z,b.i);if(d>(Q.mobile?34:60))continue;const j=RD.w(b.i);if((RD.x[j]-f.x)*f.nx+(RD.z[j]-f.z)*f.nz<0)continue;const H=f.H,ns=Math.max(1,Math.floor((H-g0-.9)/s0+.5)),S=(H-g0-.9)/ns;if(H<7||S<1.8)continue;const cw0=w0*(b.k===1?1.08:.92+.25*((b.s*13)%1)),nc=Math.max(1,Math.floor((f.W-.5)/cw0+.5)),cw=f.W/nc,yaw=Math.atan2(f.tz,f.tx);
  const put=(A,u,y,sx,sy,dz=0)=>A.push(mx(f.x+f.tx*(u-f.W/2)+f.nx*dz,f.g+y,f.z+f.tz*(u-f.W/2)+f.nz*dz,yaw+PI,sx,sy,1));
  if(b.k===1&&nc>2){const n=Math.abs(nc-1)<1?1:(nc>6.5?1.6:1.1);let a=nc,e=-1;for(let c=0;c<nc;c++)if(Math.abs(c-(nc-1)/2)<n){a=Math.min(a,c);e=Math.max(e,c);}for(let q=0;q<Math.min(ns,2);q++)put(bal,(a+e+1)/2*cw,g0+q*S,(e-a+1)*cw/3,1);}
  else for(let c=0;c<nc;c++)for(let q=0;q<Math.min(ns,3);q++)if(((b.s*7919+c*17+q*31)%1000/1000+((c*.377+q*.61)%1))%1<(o.bal??.10))put(bal,(c+.5)*cw,g0+q*S+.1,cw*.8/3,1);
  if(d<(o.aw??16)&&b.k<2)for(let c=0;c<nc;c++)if((b.s*131+c*.413)%1<.42)put(aw,(c+.5)*cw,Math.min(g0-.9,3.0),Math.min(cw*.92,3.2)/3,1);}
 const B=merge([bx(3,.16,1.1,WHT,[0,.7,0,0],[0,.02,.5]),bx(3,.14,.16,WHT,[0,.7,0,0],[0,1.02,.97]),...[-1,1].flatMap(s=>[bx(.14,.14,1,WHT,[0,.7,0,0],[s*1.43,1.02,.5]),bx(.16,1,.16,WHT,[0,.7,0,0],[s*1.42,.52,.97]),bx(.2,.42,.8,WHT,[0,.7,0,0],[s*1.1,-.22,.35])]),...Array.from({length:o.iron?17:11},(_,k)=>o.iron?bx(.035,.95,.035,[.03,.03,.035],[.5,.5,0,0],[(k-8)*.165,.5,.97]):cy(.055,.075,.9,6,WHT,[0,.7,0,0],[(k-5)*.25,.5,.97]))]);
 K.instS(B,K.ob0,bal,{far:260},200);
 const C=o.chim||merge([bx(.8,2.6,.8,[.52,.30,.20],[0,.9,0,0],[0,1.0,0]),cy(.95,.45,1.1,12,[.60,.42,.32],[0,.9,0,0],[0,2.8,0]),cy(.97,.97,.16,12,[.70,.62,.54],[0,.9,0,0],[0,3.4,0])]);
 for(const[b,y,cx,cz]of T.chim){const p=b.r[Math.floor(b.s*b.r.length)];if(d2(cx,cz,b.i)>(Q.mobile?60:130))continue;ch.push(mx(lerp(p[0],cx,.34),y+.1,lerp(p[1],cz,.34),b.s*6));}K.instS(C,K.ob0,ch,{far:380,cast:0},220);
 const am=OBJ({fs:`if(vC.y>.5){float k=h12(floor(vW.xz*.11));vec3 a=k<.3?vec3(.45,.03,.03):k<.55?vec3(.03,.16,.10):k<.8?vec3(.55,.34,.10):vec3(.05,.09,.25);al=step(.5,fract(vL.x*1.66))>.5?a:mix(a,vec3(.74,.70,.60),step(.4,k));al*=.8;}`}),A=merge([bx(3,.06,1.7,[.8,.8,.8],[0,.85,0,0],[0,.0,.78],[.42,0,0]),bx(3,.32,.05,[.8,.8,.8],[0,.85,0,0],[0,-.46,1.52])]);K.instS(A,am,aw,{far:200},160);
 return{n:[bal.length,ch.length,aw.length]};}
// ---- old white stone: joints, rain streaks, dark corners (for the landmarks); `more` is extra shader text
export const stoM=(more='',bw=.95,bh=.46)=>OBJ({fs:`float f=texture(uNoise,vec2(vW.x+vW.z,vW.y*.6)*.06).g,g=texture(uNoise,vec2(vW.x-vW.z,vW.y)*.3).b,lu=dot(vC,vec3(.3,.6,.1)),nr=exp(-distance(vW,uCam)*.022);float side=step(abs(n.y),.45);
 if(me<.5&&r>.45&&lu>.30&&side>.5){float u=dot(vW.xz,normalize(vec2(-n.z,n.x)+1e-4));vec2 b=vec2(u/${bw.toFixed(2)}+.5*mod(floor(vW.y/${bh.toFixed(2)}),2.),vW.y/${bh.toFixed(2)}),q=(.5-abs(fract(b)-.5))*vec2(${bw.toFixed(2)},${bh.toFixed(2)});al*=mix(1.,(.90+.18*h12(floor(b)))*mix(.72,1.,smoothstep(.0,.028,min(q.x,q.y))),nr);float st=texture(uNoise,vec2(u*.35,vW.y*.018)).r;al*=mix(1.,.66,smoothstep(.50,.72,st)*.8);al=mix(al,al*vec3(.80,.74,.62),smoothstep(.45,.75,f));}
 al*=.74+.30*f+.20*g;al*=1.-.30*smoothstep(.2,-.9,n.y);${more}al=mix(al,vec3(.05,.07,.045),smoothstep(1.1,.2,vW.y+.6*(g-.5))*.75);`});
// ---- people: legs, coat, arms, head, hair or hat; six kinds, standing and looking along +z
export const folk=(pal)=>{const sk=[[.62,.40,.28],[.40,.24,.15],[.72,.50,.36],[.55,.34,.22]],hr=[[.05,.035,.03],[.20,.11,.05],[.45,.30,.13],[.35,.34,.33]];return pal.map((c,k)=>{const o=[],m=[0,.85,0,0],s=sk[k%4],h=hr[(k*3+1)%4],pn=[[.05,.06,.10],[.12,.10,.09],[.30,.26,.20]][k%3],sp=(r,x,y,z,cc,sy=1,sz=1)=>o.push(part(new THREE.SphereGeometry(r,9,7).scale(1,sy,sz),cc,m,[x,y,z]));const skirt=k%3===1;
  for(const q of[-1,1]){o.push(cy(skirt?.05:.085,.065,.80,6,skirt?s:pn,m,[q*.10,.42,0]),bx(.11,.08,.26,[.06,.045,.04],m,[q*.10,.04,.05]));}
  if(skirt)o.push(cy(.17,.30,.55,9,pn.map(v=>v*1.6+.06),m,[0,.78,0]));
  o.push(part(new THREE.CylinderGeometry(.225,.17,.56,9).scale(1,1,.66),c,m,[0,1.13,0]),part(new THREE.SphereGeometry(.225,9,6).scale(1,.42,.66),c,m,[0,1.40,0]),cy(.055,.06,.12,6,s,m,[0,1.50,0]));sp(.115,0,1.63,0,s,1.18,1.05);sp(.128,0,1.675,-.022,h,1.02,1.02);
  if(k%3===2)o.push(cy(.20,.20,.02,12,[.72,.62,.42],m,[0,1.70,0]),cy(.11,.125,.11,10,[.72,.62,.42],m,[0,1.75,0]));
  const up=k%2;for(const q of[-1,1]){const ra=up&&q>0||k===4;o.push(ra?cy(.045,.055,.52,6,c,m,[q*.31,1.50,.16],[.9,0,-q*.5]):cy(.045,.055,.56,6,c,m,[q*.265,1.12,.03],[.10,0,q*.13]));sp(.05,ra?q*.42:q*.305,ra?1.68:.84,ra?.36:.06,s);}
  if(k===0)o.push(bx(.16,.10,.03,[.03,.03,.035],[.2,.3,0,0],[.1,1.60,.34]));if(k===3)o.push(bx(.26,.34,.15,[.45,.20,.08],m,[0,1.20,-.22]));return merge(o);});};
// ---- is there a house here?
let BH=null;export const built=(x,z)=>{if(!BH||BH.n!==CITY.n){BH={n:CITY.n,m:new Map};for(const b of CITY.b){if(b.b>3)continue;let a=1e9,c=-1e9,d=1e9,e=-1e9;for(const p of b.r){a=Math.min(a,p[0]);c=Math.max(c,p[0]);d=Math.min(d,p[1]);e=Math.max(e,p[1]);}for(let i=Math.floor(a/40);i<=c/40;i++)for(let j=Math.floor(d/40);j<=e/40;j++){const k=i*4099+j;if(!BH.m.has(k))BH.m.set(k,[]);BH.m.get(k).push(b);}}}const l=BH.m.get(Math.floor(x/40)*4099+Math.floor(z/40));if(l)for(const b of l)if(inside(x,z,b.r)&&!b.o.some(h=>inside(x,z,h)))return true;return false;};
export const onLand=(x,z)=>{let c=false;for(const r of CITY.land)if(inside(x,z,r))c=!c;return c;};
// ---- hills. h(x,z): metres above the flat ground; near the road the ground follows the road
export function roadH(o){const C=24,G=new Map;for(const[a,b]of o.road)for(let i=a;i<b;i+=2){const j=RD.w(i),k=Math.floor(RD.x[j]/C)*4099+Math.floor(RD.z[j]/C);if(!G.has(k))G.set(k,[]);G.get(k).push(j);}
 const y0=o.y0??1.55,r1=o.blend||26;return(x,z)=>{let H=y0+o.h(x,z),m=1e9,w=0,y=0;const a=Math.floor(x/C),b=Math.floor(z/C),q=Math.ceil((r1+10)/C);for(let i=a-q;i<=a+q;i++)for(let k=b-q;k<=b+q;k++){const l=G.get(i*4099+k);if(l)for(const j of l){const e=(RD.x[j]-x)**2+(RD.z[j]-z)**2;if(e<m){m=e;y=RD.y[j];w=o.wid(j);}}}
  const d=Math.sqrt(m)-w-3.5;if(d<r1){const t=d<=0?0:d/r1;H=lerp(y-.45,H,t*t*(3-2*t));}return H;};}
export function terrain(K,o){const[x0,z0,x1,z1]=o.box,S=o.chunk||120,y0=o.y0??1.55,H=o.H;for(let X=x0;X<x1;X+=S)for(let Z=z0;Z<z1;Z+=S){let close=false;for(const[a,b]of o.road)for(let i=a;i<b&&!close;i+=6){const j=RD.w(i);if(Math.hypot(Math.max(0,Math.abs(RD.x[j]-X-S/2)-S/2),Math.max(0,Math.abs(RD.z[j]-Z-S/2)-S/2))<34)close=true;}
  const n=close?Math.round(S/(o.fine||6)):o.coarse||6,P=[],N=[],ix=[];let top=-1e9;const h=(x,z)=>H(x,z);for(let i=-1;i<=n+1;i++)for(let j=-1;j<=n+1;j++){const ci=clamp(i,0,n),cj=clamp(j,0,n),x=X+ci/n*S,z=Z+cj/n*S;let y=h(x,z);top=Math.max(top,y);if(o.land&&y<y0+.3)y=y0-.5;const e=S/n*.6,a=h(x+e,z)-h(x-e,z),b=h(x,z+e)-h(x,z-e),l=Math.hypot(a,2*e,b);N.push(-a/l,2*e/l,-b/l);P.push(x,i!==ci||j!==cj?y-(close?5:9):y,z);}
  if(top<y0+.3)continue;const m=n+3;for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(ix);g=part(g,[.5,.5,.5],[0,.9,0,0]);g.computeBoundingSphere();const e=K.add(g,o.mat,{cast:0});e.userData.far=o.far||4000;K.far.push(e);}}
// ---- spectators behind a rope. segs [[from,to,density]]; y(x,z) ground
export function crowd(K,o){const ds=RD.ds,R=o.R,gs=folk(o.pal),B=gs.map(()=>[]),P=[];const sgm=[];for(let q=0;q<4;q++){const a=q,b=q+1;sgm.push(bx(1.05,.05,.05,o.rope||[.45,.03,.04],[0,.8,0,0],[(a+b)/2,.94-.28*Math.sin(PI*(q+.5)/4),0],[0,0,-Math.cos(PI*(q+.5)/4)*.22]));}
 const ps=merge([cy(.05,.06,1,8,[.62,.44,.14],[1,.3,0,0],[0,.5,0]),part(new THREE.SphereGeometry(.09,10,7),[.7,.5,.16],[1,.25,0,0],[0,1.04,0]),cy(.18,.2,.06,12,[.62,.44,.14],[1,.3,0,0],[0,.03,0]),...sgm]);
 const ok=(x,z)=>!built(x,z)&&(o.any||onLand(x,z));
 for(const[a,b,dn]of o.segs)for(let i=a;i<b;i+=2)for(const s of[-1,1]){const wd=o.wid(i),yw=yawAt(RD.w(i)*ds),c=RD.P(i,s*(wd+1.0),.02);if(!ok(c[0],c[2])||!ok(...[0,2].map(k=>RD.P(i,s*(wd+3.2),0)[k])))continue;if(ok(...[0,2].map(k=>RD.P(i+2,s*(wd+1.0),0)[k])))P.push(mx(c[0],o.y(c[0],c[2],c[1]),c[2],yw));
  for(let q=0;q<2;q++)if(R()<dn){const u=wd+1.7+R()*1.8,p=RD.P(i,s*u,0,R()*2);if(ok(p[0],p[2]))B[Math.floor(R()*gs.length)].push(mx(p[0],o.y(p[0],p[2],p[1]),p[2],yw+(s>0?0:PI)+(R()-.5)*.8,.95+R()*.13));}}
 K.instS(ps,K.ob0,P,{far:150,cast:0},120);gs.forEach((g,k)=>K.instS(g,K.ob0,B[k],{far:240},120));}
// ---- an old stone bridge: L long, W wide, n arches, top(t) -1..1, feet at yb
export const archBridge=(L,W,n,y,rise,yb,col,o={})=>{const s=new THREE.Shape(),T=t=>y+rise*(1-t*t);s.moveTo(-L/2,yb);for(let k=0;k<=24;k++){const t=k/24*2-1;s.lineTo(t*L/2,T(t));}s.lineTo(L/2,yb);const pw=o.pier||4,aw=(L-pw*(n+1))/n;for(let k=n-1;k>=0;k--){const a=-L/2+pw+k*(aw+pw),t=(a+aw/2)/(L/2),hh=T(t)-(o.crown||1.2);s.lineTo(a+aw,yb);s.lineTo(a+aw,yb+(hh-yb)*(o.spring??.25));const b=yb+(hh-yb)*(o.spring??.25);for(let q=1;q<=14;q++){const v=Math.PI*q/14;s.lineTo(a+aw/2+Math.cos(v)*aw/2,b+(hh-b)*Math.pow(Math.sin(v),.8));}s.lineTo(a,yb);}s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:W,bevelEnabled:false});g.translate(0,0,-W/2);const q=[part(g,col,[0,.8,0,0])];for(const z of[-W/2+.2,W/2-.2])for(let k=0;k<16;k++){const a=k/16*2-1,b=(k+1)/16*2-1,l=Math.hypot((b-a)*L/2,T(b)-T(a));if(o.par!==0)q.push(bx(l+.05,1.05,.4,o.pc||col,[0,.8,0,0],[(a+b)/4*L,(T(a)+T(b))/2+.5,z],[0,0,Math.atan2(T(b)-T(a),(b-a)*L/2)]));q.push(bx(l+.05,.3,.75,o.pc||col,[0,.7,0,0],[(a+b)/4*L,(T(a)+T(b))/2-.05,z*1.02],[0,0,Math.atan2(T(b)-T(a),(b-a)*L/2)]));}
 for(let k=0;k<=n;k++){const x=-L/2+pw/2+k*(aw+pw);if(k&&k<n)for(const z of[-1,1])q.push(part(new THREE.CylinderGeometry(pw*.5,pw*.62,(T(x/L*2)-yb)*.55,3).rotateY(z>0?0:Math.PI),col,[0,.8,0,0],[x,yb+(T(x/L*2)-yb)*.275,z*(W/2+.6)]));}return merge(q);};
