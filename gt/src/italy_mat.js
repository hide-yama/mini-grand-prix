// stone, brick, plaster, tiles and paving for the Italian courses, worked out in the shader:
// joints and edges that catch the light up close and fade into the mean colour far away
export const GL=`
// tilt a normal by a height given in metres
vec3 bmp(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a);float D=dot(a,r1);vec3 g=sign(D)*(dFdx(h)*r1+dFdy(h)*r2);float q=abs(D)+1e-9;g/=q;float m=length(g);if(m>1.4)g*=1.4/m;return normalize(n-g);}
vec3 cloth(float k){return k<.24?vec3(.74,.70,.62):k<.40?vec3(.46,.09,.06):k<.52?vec3(.58,.40,.17):k<.64?vec3(.15,.21,.32):k<.76?vec3(.30,.20,.12):k<.88?vec3(.20,.26,.13):vec3(.66,.52,.36);}
// how much of a gap w wide can be seen e away from its middle, when one dot covers p metres
float gap(float e,float w,float p){float q=max(w,p*.8);return (1.-smoothstep(q*.35,q,e))*w/q;}
// courses of blocks: x,y distance to the joints, zw which block
vec4 bond(vec2 p,vec2 c){float j=floor(p.y/c.y);float x=p.x/c.x+.5*mod(j,2.)+.23*h12(vec2(j,3.));float i=floor(x);return vec4((.5-abs(fract(x)-.5))*c.x,(.5-abs(fract(p.y/c.y)-.5))*c.y,i,j);}
// cells of irregular flat stones: distance to the joint, which stone
vec3 flag(vec2 p){vec2 i=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.),id=i;float md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h22(i+g)*.62+.19,r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=i+g;}}md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=mg+vec2(float(x),float(y)),o=h22(i+g)*.62+.19,r=g+o-f;if(dot(mr-r,mr-r)>1e-4)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec3(md,id);}
float pxl(vec3 p){return max(length(dFdx(p)),length(dFdy(p)));}
// travertine: lying bands, holes, rain streaks, and big blocks where asked for
void trav(vec2 q,float px,float mas,vec3 P,inout vec3 al,inout vec3 n,inout float r){
 float a=texture(uNoise,vec2(q.x*.035,q.y*.19)).r,b=texture(uNoise,vec2(q.x*.11,q.y*.83)+.3).g,c=texture(uNoise,q*vec2(.021,.011)+.7).b,e=texture(uNoise,q*vec2(.47,1.1)).a;
 float h=0.;al*=.72+.24*a+.17*b+.16*e;al=mix(al,al*vec3(1.06,.93,.76),smoothstep(.45,.75,c)*.8);
 float st=texture(uNoise,vec2(q.x*.33,q.y*.018)).g*.6+texture(uNoise,vec2(q.x*.9,q.y*.03)+.5).r*.4;al*=mix(1.,.74,smoothstep(.55,.76,st)*(1.-abs(n.y)));
 float nr=smoothstep(.16,.03,px);float pit=smoothstep(.66,.74,texture(uNoise,q*vec2(.55,2.1)+.13).b)*nr;al*=1.-.45*pit;h-=.012*pit;
 if(mas>.5){vec4 k=bond(q,vec2(2.3,1.05));float t=h12(k.zw+.5),ed=min(k.x,k.y)+.05*(e-.5);al*=mix(1.,.82+.34*t,smoothstep(1.6,.3,px));al=mix(al,al*vec3(.95,.86,.74),step(.72,h12(k.zw+7.)));float g=gap(ed,.045,px);al*=1.-.62*g;h-=.05*g*nr;
  // where the iron clamps were dug out
  vec2 u=vec2(k.x-.34,k.y-.18);float ho=smoothstep(.115,.07,length(u*vec2(1.,1.2))+.08*(b-.5))*step(.70,h12(k.zw+2.))*smoothstep(.3,.08,px);al*=1.-.72*ho;h-=.07*ho*nr;}
 h+=.018*(b+e-1.)*nr;n=bmp(n,P,h);r=.84;}
// thin Roman bricks, here and there a flat arch or a band of bigger ones
void bric(vec2 q,float px,vec3 P,inout vec3 al,inout vec3 n,inout float r){
 float a=texture(uNoise,q*.019).r,c=texture(uNoise,q*vec2(.07,.05)).g,e=texture(uNoise,q*.61).b;vec4 k=bond(q,vec2(.62,.17));float t=h12(k.zw),nr=smoothstep(.13,.03,px),m=gap(min(k.x,k.y),.028,px);
 al*=(.60+.34*a+.34*c);al*=mix(1.,.70+.55*t,smoothstep(.30,.06,px));al=mix(al,vec3(.50,.40,.29)*(.7+.5*e),m*.75);al=mix(al,al*vec3(.72,.66,.56)+.02,smoothstep(.52,.74,c)*.8);
 float bd=abs(mod(q.y,3.4)-.3);al=mix(al,al*vec3(1.25,1.16,1.05),smoothstep(.24,.18,bd)*.6);
 float fall=smoothstep(.70,.78,texture(uNoise,q*.043+.4).a*.6+e*.35);al=mix(al,al*vec3(.60,.58,.54),fall);
 n=bmp(n,P,(-.020*m-.035*fall+.008*e)*nr);r=.92;}
// half-round tiles in rows down a slope; w = which way the slope faces
void tile(vec3 P,vec3 w,float px,inout vec3 al,inout vec3 n,inout float r){vec2 hz=abs(w.x)>abs(w.z)?vec2(P.z,P.x):vec2(P.x,P.z);float ho=length(w.xz)+1e-4;float u=hz.x/.46,t=hz.y/ho/.62*max(.3,abs(w.y));float i=floor(u),f=fract(u)-.5;t+=.5*mod(i,2.);float j=floor(t),q=h12(vec2(i,j)),nr=smoothstep(.24,.05,px),c=texture(uNoise,hz*.06).g,e=texture(uNoise,hz*.5).b;
 al*=mix(.95,.62+.72*q,smoothstep(.55,.12,px))*(.62+.62*c);al=mix(al,vec3(.34,.30,.20)*(.6+.6*e),smoothstep(.50,.76,c*.6+e*.5)*.55);float ro=sqrt(max(0.,.25-f*f))*2.;al*=mix(.84,.42+.62*ro,nr);al*=mix(1.,.62+.38*smoothstep(0.,.16,fract(t)),nr);n=bmp(n,P,(.10*ro-.025*fract(t))*nr);r=.88;}
// plaster that the sun has bleached, with damp at the foot and bare brick where it fell off
void plas(vec2 q,float y,float px,vec3 P,inout vec3 al,inout vec3 n,inout float r){float a=texture(uNoise,q*.023).r,b=texture(uNoise,q*vec2(.10,.16)).g,c=texture(uNoise,q*.57).b,d=texture(uNoise,vec2(q.x*.42,q.y*.022)).g;al*=.70+.36*a+.22*b+.14*c;al=mix(al,al*vec3(1.10,1.08,1.05)+.03,smoothstep(.45,.7,b)*.6);al*=mix(1.,.70,smoothstep(.54,.74,d));
 float f=b*.55+a*.35+c*.12+.20*smoothstep(3.2,.2,y);float w=smoothstep(.735,.755,f);if(w>.0){vec3 k=vec3(.44,.19,.10),m=n;float rr=r;bric(q,px,P,k,m,rr);al=mix(al,k,w);n=normalize(mix(n,m,w));}
 al=mix(al,vec3(.10,.10,.075),smoothstep(1.3,.1,y+.9*(b-.5))*.65);n=bmp(n,P,(.014*c+.02*b-.02*w)*smoothstep(.2,.04,px));r=.9;}
`;
// pick a flat coordinate along the face: from its own shape, so a copy that is turned keeps its courses level
const FACE=`vec3 ln=abs(cross(dFdx(vL),dFdy(vL)));float px=pxl(vW);vec2 q=abs(n.y)>.75?vW.xz:vec2(ln.x>ln.z?vL.z:vL.x,vW.y);`;
export const stoneF='{'+FACE+`if(vC.r>vC.b*1.9&&me<.5){if(n.y>.2&&n.y<.985)tile(vW,n,px,al,n,r);else bric(q,px,vW,al,n,r);}else if(me<.5&&vC.b>vC.r&&dot(vC,vec3(1.))>.6){float a=texture(uNoise,vec2(q.x*.3,q.y*.02)).g,b=texture(uNoise,q*.09).r;al*=.55+.5*a+.4*b;al=mix(al,vec3(.30,.40,.35),smoothstep(.5,.75,b)*.35);r=.5;}else if(me<.5&&vM.y<.52&&dot(vC,vec3(1.))>1.4){float a=texture(uNoise,q*vec2(.13,.09)).r,b=texture(uNoise,q*vec2(.5,.21)+a).g,c=texture(uNoise,vec2(q.x*.9,q.y*.05)).b;al*=.70+.26*a+.18*b;al*=mix(1.,.72,smoothstep(.55,.75,c)*(1.-abs(n.y)));al*=mix(.55,1.,smoothstep(-.9,.1,n.y));n=bmp(n,vW,.012*b*smoothstep(.12,.03,px));}else if(me<.5&&dot(vC,vec3(1.))>.3)trav(q,px,vM.y>.84?1.:0.,vW,al,n,r);}`;
// houses: painted plaster, tiled roofs, slatted shutters, stone frames; rusticated ground floor
export const houseF=FACE+`if(me<.5){if(vC.r>vC.b*4.5&&n.y>.2)tile(vW,n,px,al,n,r);else if(vC.g>vC.r*1.6){float s1=abs(fract(vL.y/.16)-.5)*2.;al*=mix(.8,.45+.75*smoothstep(.1,.7,s1),smoothstep(.14,.03,px))*(.75+.5*texture(uNoise,q*.2).g);r=.7;}
 else if(vM.y>.84){plas(q,vL.y,px,vW,al,n,r);if(vL.y<5.2&&vL.y>.8&&abs(n.y)<.3){vec4 k=bond(q+vec2(0.,-.8),vec2(1.9,.74));float g=gap(min(k.x,k.y),.07,px);al*=(1.-.5*g)*(.88+.2*h12(k.zw));n=bmp(n,vW,-.05*g*smoothstep(.2,.04,px));}}
 else if(dot(vC,vec3(1.))>1.)trav(q,px,0.,vW,al,n,r);}`;
// paving. kind 0 long slabs, 1 basalt polygons, 2 small stones laid in fans, 3 raked sand
export const pave=(c0,c1,sx,sl,ck,kind=0)=>`float px=pxl(vW),h=0.,g=texture(uNoise,vec2(s,l)*.021).r,g2=texture(uNoise,vec2(s,l)*.23).b,g3=texture(uNoise,vec2(s,l)*1.3).g,nr=smoothstep(.14,.03,px),a=abs(l);
 if(k>.5){vec2 q=abs(n.y)>.6?vec2(s,l):vec2(s,vR.w);al=${ck};float y=vR.w;if(al.r>al.b*1.9&&abs(n.y)<.6)bric(q,px,vW,al,n,r);else trav(q,px,0.,vW,al,n,r);float j=(.5-abs(fract(s/1.85+.37*step(.5,h12(vec2(floor(y/.5),1.))))-.5))*1.85,e=gap(j,.04,px);al*=(1.-.6*e)*(.86+.24*h12(vec2(floor(s/1.85),sign(l))));al=mix(al,vec3(.10,.11,.06)*(.6+.8*g2),smoothstep(.30,.0,y+.35*(g2-.5))*step(abs(n.y),.6)*step(-.2,y)*.40);n=bmp(n,vW,-.03*e*nr);r=.8;}
 else{${[`float j=floor(l/${sl.toFixed(2)}),u=s/${sx.toFixed(2)}+.37*mod(j,3.)+.3*h12(vec2(j,1.));vec2 id=vec2(floor(u),j),e=vec2((.5-abs(fract(u)-.5))*${sx.toFixed(2)},(.5-abs(fract(l/${sl.toFixed(2)})-.5))*${sl.toFixed(2)});float t=h12(id),ed=min(e.x,e.y)+.016*(g-.5),jn=gap(ed,.030,px);al=mix(${c0},${c1},t*.55+g*.55)*(.66+.34*g2+.24*g3);al*=1.-.52*jn;al*=mix(1.,.86+.14*smoothstep(0.,.16,ed),nr);h=-.022*jn+.010*g3+.03*smoothstep(0.,.20,ed)+.02*t;r=.60+.22*g2;`,
 `vec3 v=flag(vec2(s,l)/${sx.toFixed(2)}+.30*(texture(uNoise,vec2(s,l)*.06).rg-.5));float ed=v.x*${sx.toFixed(2)},t=h12(v.yz),jn=gap(ed,.055,px);al=mix(${c0},${c1},t*.6+g*.5)*(.62+.40*g2+.28*g3);al=mix(al,vec3(.13,.115,.085)*(.6+.7*g2),jn*.85);float rd=smoothstep(0.,.30,ed);al*=mix(1.,.72+.36*rd,nr);h=.050*rd+.005*g3+.008*g2-.012*jn+.02*t;r=.46+.25*g2+.15*(1.-rd);`,
 `float W=2.6,c=floor(l/W),x=(fract(l/W)-.5)*W,y=s+1.25*sqrt(max(0.,1.9-x*x))+.5*W*mod(c,2.);float R0=y/.21,j=floor(R0),u=x/.20+.5*mod(j,2.);vec2 id=vec2(floor(u)+c*17.,j);vec2 e=vec2(.5-abs(fract(u)-.5),.5-abs(fract(R0)-.5))*.205;float t=h12(id),ed=min(e.x,e.y),jn=gap(ed,.026,px);float near=smoothstep(.16,.04,px);al=mix(${c0},${c1},g*.6+.25)*(.72+.30*g2);al*=mix(1.,.62+.76*t,near);al=mix(al,vec3(.10,.095,.08),jn*.8);float rd=smoothstep(0.,.07,ed);h=(.015*rd+.006*t)*near+.01*g2;al*=mix(1.,.80+.25*rd,near);r=.44+.22*g2+.16*(1.-rd);`,
 `float rk=texture(uNoise,vec2(s*.05,l*1.1)).r,ru=texture(uNoise,vec2(s*.022,l*.42)+.3).g;al=mix(${c0},${c1},g*.7+g2*.35)*(.70+.30*rk+.22*g3);al*=1.-.22*smoothstep(.52,.70,ru);h=.03*rk+.05*ru+.012*g3;r=.95;`][kind]}
 float wr=smoothstep(1.2,.2,abs(a-2.1));al*=1.-.20*wr*(.5+g);r-=.10*wr;al*=mix(1.,.72,smoothstep(.8,0.,7.9-a)*(.4+g2));n=bmp(n,vW,h*nr);${kind===3?'':`float pt=smoothstep(.11,.08,abs(a-6.9))*smoothstep(.16,.40,g2*.6+g3*.5);al=mix(al,vec3(.78,.75,.67),pt*.8);`}}`;
// the houses behind, seen over the roofs: windows with shutters, floor bands
export const farF=`float px=pxl(vW);if(vC.r>vC.b*4.&&n.y>.2)tile(vW,n,px,al,n,r);else if(abs(n.y)<.3){float u=abs(n.x)>abs(n.z)?vW.z:vW.x;vec2 Q0=vec2(u/3.4,vW.y/4.2),id=floor(Q0),f=fract(Q0)-.5;plas(vec2(u,vW.y),vW.y,px,vW,al,n,r);float ax=abs(f.x)*3.4,y=f.y*4.2;float w=step(ax,.52)*step(abs(y),1.05),fr=step(ax,.68)*step(abs(y),1.22)*(1.-w),sh=step(.68,ax)*step(ax,1.22)*step(abs(y),1.1)*step(.35,h12(id+3.)),cl=step(.80,h12(id+9.))*w;al=mix(al,vec3(.70,.66,.58),fr);al=mix(al,vec3(.02,.03,.04),w);vec3 gr=h12(floor(vW.xz/40.))<.6?vec3(.05,.12,.08):vec3(.16,.09,.05);float sl=mix(.8,.5+.7*step(.35,fract(vW.y/.17)),smoothstep(.12,.03,px));al=mix(al,gr*sl,max(sh,cl));r=mix(r,.10,w*(1.-cl));al=mix(al,al*1.25,step(1.86,abs(y)));al*=mix(1.,.72,step(-1.5,y)*step(y,-1.22)*step(ax,.8));}`;
export const hillF=`float f=texture(uNoise,vW.xz*.004+vW.y*.003).g,g=texture(uNoise,vW.xz*.03).b,e=texture(uNoise,vW.xz*.011).r,sl=n.y;al=mix(vec3(.055,.085,.028),vec3(.13,.15,.055),smoothstep(.35,.65,e+.3*(f-.5)));al=mix(al,vec3(.27,.24,.20)*(.7+.5*g),smoothstep(.60,.36,sl+.25*(g-.5))*smoothstep(20.,120.,vW.y+60.*(f-.5)));al=mix(al,vec3(.30,.27,.22),smoothstep(190.,330.,vW.y+120.*(f-.5))*.6);al*=.55+.45*g+.35*e;n=normalize(n+vec3(f-.5,0.,g-.5)*.35);r=.95;`;
