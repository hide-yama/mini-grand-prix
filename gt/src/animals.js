// Animals. Each body is modelled from bones and muscles that flow into one another, then turned into one smooth skin. Head towards +x, feet at y 0
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {part,merge,OBJ} from './items.js';
const X=Math.PI/2,memo=f=>{const m=new Map;return(...a)=>{const k=a.join();if(!m.has(k))m.set(k,f(...a));return m.get(k);};};
// bones: L(from,to,r0,r1) a limb, E(centre,radii) an egg. w: squeezed sideways, k: how softly it joins, t: which tissue it is (its colour)
export const L=(a,b,r0,r1,o={})=>({a,b,r0,r1,w:1,k:.06,t:0,...o}),E=(a,r,o={})=>({a,r,k:.06,t:0,rz:0,...o}),two=q=>[q,{...q,a:[q.a[0],q.a[1],-q.a[2]],...(q.b?{b:[q.b[0],q.b[1],-q.b[2]]}:{})}];
const dist=(q,x,y,z)=>{let px=x-q.a[0],py=y-q.a[1],pz=z-q.a[2];if(q.r){if(q.rz){const c=Math.cos(q.rz),s=Math.sin(q.rz),u=px*c+py*s;py=-px*s+py*c;px=u;}const[a,b,c]=q.r,k0=Math.hypot(px/a,py/b,pz/c),k1=Math.hypot(px/(a*a),py/(b*b),pz/(c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1;}
 const bx=q.b[0]-q.a[0],by=q.b[1]-q.a[1],bz=q.b[2]-q.a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*t,py-by*t,(pz-bz*t)/q.w)*Math.min(1,q.w*1.15)-lerp(q.r0,q.r1,t)*Math.min(1,q.w*1.15);};
// the skin: one smooth surface around all the bones. Returns positions, normals and the tissue of every corner
export function skin(B,h,bump){const f=(x,y,z)=>{let d=9;for(const q of B){const e=dist(q,x,y,z),k=q.k,u=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-u*u*k*.25;}return bump?d-bump(x,y,z):d;};
 const lo=[9,9,9],hi=[-9,-9,-9];for(const q of B)for(const[p,r]of q.r?[[q.a,Math.max(...q.r)]]:[[q.a,q.r0],[q.b,q.r1]])for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-r*(q.w>1?q.w:1)-h*2.5);hi[i]=Math.max(hi[i],p[i]+r*(q.w>1?q.w:1)+h*2.5);}
 const n=lo.map((v,i)=>Math.ceil((hi[i]-v)/h)+1),id=(i,j,k)=>i+n[0]*(j+n[1]*k),V=new Float32Array(n[0]*n[1]*n[2]);for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)V[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const C=new Map,P=[],N=[],T=[],ed=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){c[q]=V[id(i+(q&1),j+(q>>1&1),k+(q>>2))];if(c[q]<0)m++;}if(!m||m===8)continue;let x=0,y=0,z=0,s=0;for(const[a,b]of ed)if(c[a]<0!==c[b]<0){const t=c[a]/(c[a]-c[b]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);s++;}
  let p=[lo[0]+(i+x/s)*h,lo[1]+(j+y/s)*h,lo[2]+(k+z/s)*h],g;const e=h*.3;for(let q=0;q<3;q++){g=[f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)];const l=Math.hypot(...g)||1;g=g.map(v=>v/l);if(q<2){const d=clamp(f(...p),-h*.5,h*.5);p=p.map((v,u)=>v-g[u]*d);}}
  let bt=0,bd=9;for(const q of B){const d=dist(q,...p);if(d<bd){bd=d;bt=q.t;}}C.set(id(i,j,k),P.length);P.push(p);N.push(g);T.push(bt);}
 const pos=[],nor=[],tis=[],tri=(a,b,c)=>{for(const v of[a,b,c]){pos.push(...P[v]);nor.push(...N[v]);tis.push(T[v]);}},S=[1,n[0],n[0]*n[1]];
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const o=id(i,j,k),a=V[o]<0;for(let q=0;q<3;q++){if(a===V[o+S[q]]<0)continue;const u=S[(q+1)%3],v=S[(q+2)%3],w=[C.get(o-u-v),C.get(o-v),C.get(o),C.get(o-u)];if(w.some(x=>x===undefined))continue;if(a){tri(w[0],w[1],w[2]);tri(w[0],w[2],w[3]);}else{tri(w[0],w[2],w[1]);tri(w[0],w[3],w[2]);}}}
 return{pos,nor,tis};}
// pal: colour and material of each tissue
export const body=(s,pal)=>{const n=s.tis.length,g=new THREE.BufferGeometry,c=new Float32Array(n*3),m=new Float32Array(n*4);for(let i=0;i<n;i++){const[a,b]=pal[s.tis[i]];c.set(a,i*3);m.set(b,i*4);}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(s.pos),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(s.nor),3));g.setAttribute('col',new THREE.BufferAttribute(c,3));g.setAttribute('mt',new THREE.BufferAttribute(m,4));return g;};
const sph=(r,c,m,p,s=[1,1,1])=>part(new THREE.SphereGeometry(r,10,8).scale(...s),c,m,p),cyl=(a,b,r0,r1,c,m,n=7)=>{const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),g=new THREE.CylinderGeometry(r1,r0,l,n,1);g.translate(0,l/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...a);return part(g,c,m);};
// rounded tufts: height of the fleece over the skin
const h3=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v);},tuft=(x,y,z)=>{const X0=Math.floor(x),Y0=Math.floor(y),Z0=Math.floor(z);let d=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const a=X0+i,b=Y0+j,c=Z0+k,u=a+.2+.6*h3(a,b,c)-x,v=b+.2+.6*h3(b,c,a+7)-y,w=c+.2+.6*h3(c,a+3,b)-z;d=Math.min(d,u*u+v*v+w*w);}return Math.max(0,1-d*1.15);};
const HI=Q.mobile?1.3:1,EYE=[[.006,.005,.004],[0,.08,0,0]];

// ---------------------------------------------------------------- spot-billed duck and her ducklings. The plumage is painted in duckM
const foot=(x,z,c,s)=>{const g=new THREE.BufferGeometry,y=.012,a=[x-.03*s,y+.02,z],t=[[x+.13*s,y,z-.07*s],[x+.155*s,y,z],[x+.13*s,y,z+.07*s]];g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...t[1],...t[0],...a,...t[2],...t[1]],3));g.computeVertexNormals();return merge([part(g,c,[0,.5,0,0]),...t.map(q=>cyl(a,q,.010*s,.007*s,c,[0,.5,0,0],5))]);};
export const duck=memo(mom=>{const W=[0,.72,0,0],O=[.72,.20,.02];let g;if(mom){
  const s=skin([E([-.04,.33,0],[.40,.185,.20],{rz:.06}),E([.22,.36,0],[.19,.175,.165]),L([-.28,.36,0],[-.60,.45,0],.125,.022,{w:1.5}),...two(E([-.10,.385,.15],[.33,.115,.062],{k:.025,rz:.05,t:1})),...two(L([-.30,.43,.085],[-.56,.47,.03],.045,.012,{k:.02,t:1})),
   L([.28,.42,0],[.375,.70,0],.105,.062),L([.375,.70,0],[.40,.80,0],.062,.066),E([.43,.825,0],[.112,.084,.072],{k:.05,rz:-.12}),L([.50,.805,0],[.60,.775,0],.040,.026,{w:1.25,k:.03,t:2}),E([.625,.768,0],[.075,.019,.043],{k:.025,t:2})],.0235*HI);
  g=merge([body(s,[[[.2,.12,.07],W],[[.2,.12,.07],W],[[.02,.02,.02],[0,.35,0,0]]]),...[-1,1].flatMap(k=>[sph(.0165,...EYE,[.468,.842,k*.060]),cyl([-.02,.20,k*.085],[.0,.02,k*.09],.021,.015,O,[0,.5,0,0]),foot(.0,k*.09,O,1)])]);
 }else{const s=skin([E([-.03,.30,0],[.27,.185,.185]),E([.12,.33,0],[.17,.17,.16]),L([-.20,.34,0],[-.36,.42,0],.10,.03),...two(E([-.02,.34,.165],[.13,.07,.035],{k:.03,t:1})),L([.14,.40,0],[.22,.56,0],.12,.10),E([.26,.63,0],[.155,.135,.13]),L([.38,.61,0],[.47,.585,0],.042,.026,{w:1.3,k:.03,t:2}),E([.49,.58,0],[.055,.018,.040],{k:.02,t:2})],.030*HI);
  g=merge([body(s,[[[.5,.3,.06],W],[[.5,.3,.06],W],[[.05,.045,.04],[0,.4,0,0]]]),...[-1,1].flatMap(k=>[sph(.023,...EYE,[.335,.665,k*.108]),cyl([-.01,.16,k*.07],[.0,.02,k*.08],.022,.017,[.16,.11,.07],[0,.5,0,0]),foot(.0,k*.08,[.16,.11,.07],.9)])]);}
 const k=mom?1.25:.62;return g.scale(k,k,k);});
// feet that step, for anything that walks: what lies under y h swings about it
const stride=(m,h,f,a,sd='P.x*P.z')=>{m.vertexShader=m.vertexShader.replace('void main(){',`void main(){vec3 P=position;{vec3 q=vec3(0.);\n#ifdef USE_INSTANCING\nq=instanceMatrix[3].xyz;\n#endif\nfloat ph=uTime*${f.toFixed(1)}+(${sd}>0.?0.:3.1416)+q.x*3.,d=max(0.,${h.toFixed(3)}-P.y);P.x+=sin(ph)*d*${a.toFixed(2)};P.y+=max(0.,cos(ph))*d*.25;}`).replaceAll('vec4(position,1.)','vec4(P,1.)');return m;};
export const duckM=memo(mom=>stride(OBJ({fs:mom?`vec3 p=vL/1.25;float az=abs(p.z),g=texture(uNoise,p.xy*3.1+p.z).g;
 if(r>.7){vec3 buff=vec3(.56,.43,.27),dk=vec3(.045,.026,.014),br=vec3(.125,.070,.035);
  // every feather: dark in the middle, pale at its rim, laid towards the tail
  vec2 q=vec2(-p.x*19.,(p.y+az*.55)*17.);q+=(vec2(texture(uNoise,p.xy*1.7).b,texture(uNoise,p.yx*1.9+.3).g)-.5)*.28;float row=ceil(q.x-1.5),e=0.;for(int k=0;k<3;k++){float R=row+float(k);vec2 c=vec2(q.x-R,fract(q.y+.5*mod(R,2.))-.5);float l=length(c*vec2(.66,1.45));if(l<1.&&c.x>-.3){e=smoothstep(.60,.97,l)*smoothstep(-.1,.5,c.x);break;}}
  float back=smoothstep(.36,.50,p.y)*smoothstep(.30,.05,p.x),neck=smoothstep(.44,.62,p.y)*smoothstep(.20,.30,p.x);
  vec3 f=mix(mix(br,dk,back*.6+smoothstep(-.34,-.50,p.x)*.7),buff*mix(.95,.52,back),e*(1.-smoothstep(-.42,-.56,p.x)*.7));f*=.80+.45*g;
  // long pale edges on the folded wing, and the small blue window
  float wg=step(.95,1.)*smoothstep(.10,.13,az)*smoothstep(.338,.346,p.y)*smoothstep(-.17,-.19,p.x)*smoothstep(-.33,-.30,p.x)*smoothstep(.386,.378,p.y);f=mix(f,vec3(.60),wg*.85);float bl=smoothstep(-.18,-.20,p.x)*smoothstep(-.32,-.29,p.x)*smoothstep(.349,.355,p.y)*smoothstep(.376,.370,p.y);f=mix(f,vec3(.012,.035,.17),bl);r=mix(r,.25,bl);
  f=mix(f,vec3(.62,.58,.50),smoothstep(-.28,-.36,p.x)*smoothstep(.455,.475,p.y)*smoothstep(-.50,-.44,p.x));
  // cream face and throat, dark cap, a line through the eye and another across the cheek
  float st=texture(uNoise,p.xy*vec2(9.,5.)).b;vec3 h=mix(buff*1.12,br*1.3,smoothstep(.50,.72,st)*.55*smoothstep(.80,.62,p.y));float cx=p.x-.43,cap=smoothstep(.868,.880,p.y+cx*.10-smoothstep(.0,-.10,cx)*.045);h=mix(h,dk,cap);
  float ey=smoothstep(.014,.008,abs(p.y-.838-cx*.10))*smoothstep(-.12,-.06,cx);h=mix(h,dk,ey);float ck=smoothstep(.013,.006,abs(p.y-.795+abs(cx-.02)*.12))*smoothstep(-.06,.0,cx)*.75;h=mix(h,dk,ck);
  al=mix(f,h,neck);n=normalize(n+(g-.5)*.18+vec3(e*.12,0.,0.));}
 else if(vC.x<.05&&p.x>.45&&p.y>.7&&r>.3)al=mix(vec3(.018),vec3(.80,.48,.03),smoothstep(.668,.676,p.x));`
 :`vec3 p=vL/.62;float az=abs(p.z),g=texture(uNoise,vL.xy*9.+vL.z*5.).g,g2=texture(uNoise,vL.zy*17.+vL.x*3.).b;
 if(r>.7){vec3 yl=vec3(.58,.37,.075),dk=vec3(.085,.050,.022);float w=(g-.5)*.05;
  float back=smoothstep(.37,.43,p.y+w-az*.10)*smoothstep(.22,.12,p.x+p.y*.15);vec2 s1=(vec2(p.x+.13,az-.10))/vec2(.055,.05),s2=(vec2(p.x-.05,az-.13))/vec2(.05,.045);back*=1.-max(smoothstep(1.2,.6,length(s1)),smoothstep(1.2,.6,length(s2)));
  float cx=p.x-.26,cap=smoothstep(.700,.725,p.y+w*.5+az*.10-smoothstep(.0,-.12,cx)*.10),ey=smoothstep(.022,.012,abs(p.y-.662+w*.2))*step(.08,az+max(0.,cx));
  al=mix(yl,dk,max(back,max(cap,ey*smoothstep(-.15,-.05,cx))*step(.5,p.y)));al*=.62+.75*g2;n=normalize(n+vec3(g-.5,g2-.5,g-g2)*.75);r=.95;float rim=pow(1.-max(dot(n,v),0.),2.);al+=yl*rim*.25;}`}),mom?.26:.11,14,.55,'P.z'));

// ---------------------------------------------------------------- mountain sheep. kind 0 standing, 1 grazing, 2 lying; face 0 white, 1 black
const WOOL=[[.70,.65,.53],[0,.99,0,0]];
export const sheep=memo((kind=0,face=0,far=0)=>{const F=face?[.022,.019,.018]:[.66,.58,.47],FM=[0,.82,0,0],HF=[[.035,.028,.022],[0,.55,0,0]],dy=kind===2?-.56:0;
 const hd=kind===1?{n:[[.50,1.04,0],[.86,.66,0]],h:[.93,.60],m:[1.10,.24]}:{n:[[.52,1.14+dy,0],[.80,1.46+dy,0]],h:[.85,1.55+dy],m:[1.17,1.36+dy]},[hx,hy]=hd.h,[mx,my]=hd.m,l=Math.hypot(mx-hx,my-hy),ux=(mx-hx)/l,uy=(my-hy)/l,at=(a,b,z)=>[hx+ux*a-uy*b,hy+uy*a+ux*b,z];
 const s=skin([E([0,1.0+dy,0],[.60,.37,.33],{k:.16}),E([.40,1.0+dy,0],[.29,.36,.28],{k:.16}),E([-.42,1.03+dy,0],[.30,.35,.30],{k:.16}),L(...hd.n,.25,.145,{k:.14}),L([-.68,1.14+dy,0],[-.78,.78+dy*.9,0],.085,.06,{k:.06}),
  ...(kind===2?[...two(E([-.40,.24,.27],[.30,.20,.13],{k:.1})),...two(L([.45,.22,.18],[.72,.09,.20],.10,.055,{k:.06}))]:[...two(L([.43,.82,.17],[.44,.52,.165],.145,.070,{k:.09})),...two(L([-.44,.86,.18],[-.54,.52,.175],.185,.075,{k:.10}))]),
  L([hx,hy,0],[lerp(hx,mx,.55),lerp(hy,my,.55),0],.118,.085,{w:.82,k:.05,t:1}),L([lerp(hx,mx,.5),lerp(hy,my,.5),0],[mx,my,0],.084,.058,{w:.86,k:.05,t:1}),...two(E(at(.16,-.055,.035),[.10,.05,.045],{k:.05,t:1,rz:Math.atan2(uy,ux)})),
  ...two(L(at(.015,.045,.085),at(-.035,.015,.235),.036,.014,{k:.022,t:1}))],(far?.095:.042)*HI,far?null:(x,y,z)=>{const u=x-hx,v=y-hy;if(u*u+v*v<.06||x>hx+.03||y<.55+dy*.6)return 0;return .040*tuft(x*7.5,y*7.5,z*7.5)-.012;});
 const o=[body(s,[WOOL,[F,FM]])];for(const k of[-1,1]){o.push(sph(.021,...EYE,at(.10,.045,k*.083)));if(!far)o.push(sph(.011,[.02,.015,.015],[0,.5,0,0],at(l+.035,.022,k*.024),[1,1.3,.8]));
  if(kind!==2)for(const[a,b,c]of[[[.44,.54,k*.165],[.45,.30,k*.165],[.45,.07,k*.165]],[[-.54,.54,k*.175],[-.60,.34,k*.175],[-.55,.07,k*.175]]])o.push(cyl(a,b,.056,.040,F,FM,far?5:8),cyl(b,c,.041,.036,F,FM,far?5:8),cyl([c[0],c[1]+.02,c[2]],[c[0]+.025,0,c[2]],.040,.052,...HF,far?5:8));
  else o.push(cyl([.72,.09,k*.20],[.50,.05,k*.24],.045,.036,F,FM,7));}
 return merge(o);});
const WOOLF=`if(r>.985){float a=texture(uNoise,vL.xy*1.9+vL.z*1.3).b,b=texture(uNoise,vL.zy*4.7+vL.x*3.1).g,c=texture(uNoise,vL.xz*7.3+vL.y*5.).b;float l=a*.5+b*.3+c*.2;al*=.42+1.05*l;al=mix(al,al*vec3(.72,.62,.46),smoothstep(.75,.30,vL.y)*.75);n=normalize(n+vec3(b-.5,a-.5,c-.5)*1.15);}else if(r>.8)al*=.75+.5*texture(uNoise,vL.xy*6.+vL.z*4.).g;`;
export const sheepM=memo(walk=>walk?stride(OBJ({fs:WOOLF}),.60,7,.55):OBJ({fs:WOOLF}));

// ---------------------------------------------------------------- horses. pose: gallop, walk (one foreleg up) or stand
const horseS=memo(pose=>{const H=.052*HI,G=pose==='gallop',legs=G?[[[.60,1.22,.15],[1.00,.88,.15],[.94,.44,.15]],[[.56,1.22,-.15],[.78,.70,-.15],[.52,.28,-.15]],[[-.60,1.28,.16],[-.52,.80,.16],[-.92,.42,.16]],[[-.64,1.28,-.16],[-.84,.80,-.16],[-1.26,.52,-.16]]]
  :[[[.56,1.22,.15],[.56,.68,.15],[.56,.16,.15]],pose==='walk'?[[.58,1.22,-.15],[.90,.88,-.15],[.76,.44,-.15]]:[[.56,1.22,-.15],[.58,.68,-.15],[.57,.16,-.15]],[[-.60,1.28,.16],[-.74,.74,.16],[-.68,.16,.16]],[[-.60,1.28,-.16],[-.80,.74,-.16],[-.76,.16,-.16]]],B=[];
 B.push(E([0,1.30,0],[.62,.31,.27],{k:.14}),E([.50,1.34,0],[.31,.34,.25],{k:.14}),E([-.54,1.40,0],[.35,.32,.27],{k:.14}),L([.60,1.46,0],[1.08,2.00,0],.245,.125,{w:.72,k:.12}),L([1.10,2.06,0],[1.46,1.74,0],.130,.078,{w:.74,k:.06}),E([1.20,1.91,0],[.13,.14,.078],{k:.05}),E([1.49,1.73,0],[.085,.078,.062],{k:.05,t:2}),
  ...two(L([1.07,2.13,.05],[1.07,2.27,.062],.034,.010,{k:.03})),...two(E([.58,1.20,.14],[.15,.24,.10],{k:.08})),...two(E([-.58,1.24,.15],[.22,.28,.11],{k:.08})));
 for(const[a,b,c]of legs)B.push(L(a,b,a[0]<0?.155:.125,.062,{k:.09}),L(b,c,.060,.042,{k:.03}));
 for(let k=0;k<6;k++){const u=k/5,x=lerp(.56,1.06,u),y=lerp(1.72,2.19,u);B.push(E([x-.02,y-.02,0],[.12,.13,.034],{k:.03,t:1,rz:.8}));}B.push(L([1.10,2.17,0],[1.28,2.02,0],.05,.022,{k:.03,t:1}));
 if(G)B.push(L([-.86,1.56,0],[-1.16,1.52,0],.06,.10,{k:.04,t:1,w:.7}),L([-1.16,1.52,0],[-1.58,1.22,0],.10,.03,{k:.06,t:1,w:.6}));else B.push(L([-.86,1.55,0],[-.98,1.36,0],.055,.085,{k:.04,t:1,w:.8}),L([-.98,1.36,0],[-1.02,.62,0],.09,.035,{k:.06,t:1,w:.7}));
 return{s:skin(B,H,(x,y,z)=>x<1.06&&y>1.5&&Math.abs(z)<.045&&y>1.16*x+1.0?.010*Math.sin((x-y*.3)*70):0),legs};});
export const horseG=(c,mane=[.05,.035,.025],m=[0,.55,0,0],pose='gallop')=>{const{s,legs}=horseS(pose),o=[body(s,[[c,m],[mane,m],[mane.map((v,i)=>lerp(v,c[i],.35)),m]])];
 for(const[,b,q]of legs){const d=pose==='gallop'||q[1]>.2?[q[0]+(q[0]>b[0]?-.02:.06),q[1]-.13,q[2]]:[q[0]+.05,.055,q[2]],e=[d[0]+(d[0]-q[0])*.5,d[1]-.055,d[2]];o.push(cyl(q,d,.044,.050,c,m),cyl(d,e,.052,.070,mane,m));}for(const k of[-1,1])o.push(sph(.022,...EYE,[1.225,2.015,k*.084]),sph(.014,[.01,.01,.01],[0,.5,0,0],[1.545,1.755,k*.040]));return merge(o);};

// ---------------------------------------------------------------- pigeons
export const pigeon=memo(()=>{const A=[0,.7,0,0],s=skin([E([0,.125,0],[.125,.060,.058],{k:.03,rz:.22}),L([-.08,.115,0],[-.215,.075,0],.034,.016,{w:1.5,k:.03,t:1}),L([.08,.15,0],[.118,.215,0],.046,.030,{k:.03,t:2}),E([.130,.232,0],[.034,.030,.027],{k:.02}),...two(E([-.03,.135,.048],[.115,.036,.018],{k:.012,rz:.2,t:3}))],.0165*HI);
 return merge([body(s,[[[.20,.23,.28],A],[[.05,.055,.065],A],[[.045,.15,.11],[.5,.32,0,0]],[[.29,.32,.37],A]]),part(new THREE.ConeGeometry(.010,.036,5).rotateZ(-X-.25),[.03,.03,.03],[0,.5,0,0],[.176,.226,0]),...[-1,1].flatMap(k=>[part(new THREE.SphereGeometry(.006,5,4),[.75,.16,.02],[0,.2,0,0],[.140,.238,k*.024]),part(new THREE.BoxGeometry(.016,.044,.012),[.03,.03,.035],A,[-.07,.128,k*.0565],[0,0,.3]),part(new THREE.BoxGeometry(.016,.044,.012),[.03,.03,.035],A,[-.02,.136,k*.0595],[0,0,.3]),cyl([.0,.08,k*.022],[.005,.004,k*.024],.006,.005,[.50,.06,.05],A,4),part(new THREE.BoxGeometry(.046,.005,.022),[.50,.06,.05],A,[.016,.003,k*.024])])]);});
