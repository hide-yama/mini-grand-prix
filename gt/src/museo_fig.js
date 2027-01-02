// painted people: faces with brows, lids, noses and lips, hair and beards in locks, hands with fingers, cloth in deep folds.
// A figure stands about 4.3 high on y=0 and looks to +x; z+ is its right side.
import * as THREE from 'three';import {Q,rng,lerp,sst,clamp} from './core.js';import {OBJ} from './italy_kit.js';import {FB} from './museo_table.js';
const PI=Math.PI,G2=(a,s)=>Math.exp(-a*a/(s*s)),V=THREE.Vector3;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),len=a=>Math.hypot(...a),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mixc=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
// ---- a small mesh builder: grids that close on themselves, with a colour and [metal, rough, kind, hollow] at every point
// kinds: 0 cloth, 1 skin, 2 hair, 3 eye, 4 gold
export class Clay{constructor(){this.p=[];this.c=[];this.m=[];this.ix=[];this.X=null;}
 v(q,c,m){if(this.X)q=this.X(q);this.p.push(q[0],q[1],q[2]);this.c.push(c[0],c[1],c[2]);this.m.push(m[0],m[1],m[2],m[3]);}
 // f(u,v) -> [point, colour, kind, hollow 0..1, rough]; u closes
 grid(nu,nv,f,open){const b=this.p.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const r=f(open?i/(nu-1):i/nu,j/nv);this.v(r[0],r[1],[r[5]||0,r[4]??.8,r[2],r[3]??1]);}for(let j=0;j<nv;j++)for(let i=0;i<(open?nu-1:nu);i++){const k=(i+1)%nu,a=b+j*nu+i,e=b+j*nu+k,c=a+nu,d=e+nu;this.ix.push(a,c,e,e,c,d);}}
 // a tube along points; rad(t,a) -> radius, col(t,a) -> [colour, kind, hollow, rough]
 tube(P,ns,na,rad,col,flat=1){const C=new THREE.CatmullRomCurve3(P.map(q=>new V(...q)),false,'centripetal'),fr=[];let N=null;for(let j=0;j<=ns;j++){const t=j/ns,o=C.getPoint(t).toArray(),T=C.getTangent(Math.min(.999,Math.max(.001,t))).toArray();if(!N){N=Math.abs(T[1])>.85?[1,0,0]:[0,1,0];}N=nrm(sub(N,T.map(v=>v*dot(N,T))));fr.push([o,N,crs(T,N)]);}
  this.grid(na,ns,(u,v)=>{const a=u*2*PI,[o,n,b]=fr[Math.round(v*ns)],r=rad(v,a),c=Math.cos(a)*r,s=Math.sin(a)*r*flat,q=col(v,a);return[[o[0]+n[0]*c+b[0]*s,o[1]+n[1]*c+b[1]*s,o[2]+n[2]*c+b[2]*s],...q];});}
 ball(c,r,nu,nv,col,kind,ro,h=1){this.grid(nu,nv,(u,v)=>{const a=u*2*PI,t=v*PI;return[[c[0]+Math.cos(a)*Math.sin(t)*r[0],c[1]+Math.cos(t)*r[1],c[2]+Math.sin(a)*Math.sin(t)*r[2]],col,kind,h,ro];});}
 done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('col',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('mt',new THREE.Float32BufferAttribute(this.m,4));g.setIndex(this.ix);g.computeVertexNormals();return g;}}
// ---- the head: turned by yaw, pitch and roll round the top of the neck, at c
const turn=(yaw,pit,rol)=>{const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rol,-yaw,pit,'YZX'));return m;};
function face(K,c,o,D){const{skin=[.66,.43,.28],hair=[.10,.05,.025],beard=0,long=1,old=0,fem=0,wind=[0,0],yaw=0,pitch=0,roll=0,seed=1,curl=.5,veil,bald=0,mouth=0}=o,r=rng(seed*97+3),m=turn(yaw,pitch,roll),q=new V();
 const X=K.X,out=p=>{q.set(...p).applyMatrix4(m);const w=[q.x*1.05+c[0],q.y*1.05+c[1],q.z*1.05+c[2]];return X?X(w):w;};K.X=out;
 const lip=mixc(skin,[.50,.13,.10],fem?.75:.5),red=mixc(skin,[.66,.24,.15],.55),dk=mixc(skin,[.20,.09,.05],.55),nx=fem?.80:1;
 // the skull and everything that pushes out of it or sinks into it
 const sh=(a,t)=>{let x=Math.cos(a)*Math.sin(t)*.262,y=Math.cos(t)*.325,z=Math.sin(a)*Math.sin(t)*.218;const s=Math.abs(z),lo=Math.max(0,-y/.325);z*=1-(fem?.44:.36)*lo**1.35;const F=sst(.04,.16,x);
  if(x>0){x*=1-.10*G2(y-.01,.20)*F;x+=F*(.055*lo**2);}else x*=1.06;
  const ey=y-.022,sx=s-.084;let d=0;
  d+=(fem?.006:.018)*G2(y-.072,.028)*G2(s-.07,.075);d-=.046*G2(ey,.036)*G2(sx,.042);d-=.014*G2(y-.045,.03)*G2(s-.028,.018);
  const nu=clamp((.060-y)/.165,0,1),nb=y<.060&&y>-.145?Math.pow(nu,.85)*sst(-.140,-.100,y):0;d+=nx*.098*nb*G2(s,.019+.017*nu)+.030*G2(y-.05,.035)*G2(s,.024);d+=.026*nx*G2(y+.098,.022)*G2(s-.033,.016);
  d+=.016*G2(y+.030,.05)*G2(s-.115,.045)*(fem?1.1:1);d-=.014*G2(y+.120,.045)*G2(s-.125,.04)*(1+old);
  const my=y+.172;d+=.014*G2(my,.040)*G2(s,.055);d+=(.017+.006*fem)*G2(my-.014,.012)*G2(s,.040)+(.020+.006*fem)*G2(my+.014+mouth*.02,.014)*G2(s,.036);d-=(.020+.03*mouth)*G2(my,.006+.012*mouth)*G2(s,.048);d-=.012*G2(y+.212,.015)*G2(s,.04);
  d+=(fem?.018:.030)*G2(y+.262,.034)*G2(s,.050);if(old){d-=.010*G2(s-.062-(-.085-y)*.35,.008)*sst(-.20,-.15,y)*sst(-.06,-.10,y);d+=.005*Math.sin(y*170)*sst(.11,.14,y)*sst(.24,.19,y);}
  return[[x+d*F,y,z],F,s,d];};
 const nu=D>1?76:D?48:26,nv=D>1?64:D?42:24;
 K.grid(nu,nv,(u,v)=>{const a0=(u-.5)*2*PI,a=a0-.72*Math.sin(a0),t=v*PI+.16*Math.sin(v*2*PI),[p,F,s,d]=sh(a,t),y=p[1];let c=skin.slice();c=mixc(c,red,F*(.55*G2(y+.045,.055)*G2(s-.115,.05)+.45*G2(y+.095,.03)*G2(s,.035)));c=mixc(c,lip,clamp(F*1.25*(G2(y+.158,.011)*G2(s,.040)+G2(y+.187,.012)*G2(s,.036)),0,1));c=mixc(c,dk,F*clamp(.75*G2(y-.030,.020)*G2(s-.084,.036)+.8*G2(y+.172,.0045+.014*mouth)*G2(s,.046)+.55*G2(y+.116,.008)*G2(s-.020,.010),0,1));
  if(!fem&&!beard)c=mixc(c,dk,.16*F*sst(-.10,-.16,y)*(1-G2(y+.172,.03)*G2(s,.05)));c=mixc(c,mixc(hair,skin,.2),F*(fem?.6:.85)*G2(y-.086+.35*(s-.085)**2*10,.0095+.004*(fem?0:1))*sst(.022,.040,s)*sst(.150,.125,s));
  return[p,c,1,clamp(1+d*7,.35,1),.50];});
 // eyes: ball, iris, pupil, a spark, lids
 const ic=old?[.10,.14,.16]:[[.09,.05,.025],[.07,.10,.07],[.08,.12,.16]][seed%3],E=[];for(const s of[-1,1]){const e=[.196,.020,s*.080],R=.036;if(D){K.grid(D>1?18:12,D>1?14:10,(u,v)=>{const a=u*2*PI,t=v*PI*.62,w=Math.sin(t)*R;const cc=v<.16?[.006,.005,.005]:v<.40?mixc(ic,[.02,.015,.01],v>.35?.8:0):mixc([.66,.60,.54],[.50,.30,.24],sst(.75,1,v));return[[e[0]+Math.cos(t)*R,e[1]+Math.cos(a)*w,e[2]+Math.sin(a)*w-.0*s],cc,3,1,.12];});
   for(const[up,w]of[[1,.0085],[-1,.0055]])K.tube([-1,-.5,0,.5,1].map(k=>[e[0]+.031*Math.sqrt(1-k*k*.62)+.004,e[1]+up*(.024-.004*(up<0))*(1-k*k)+(-.002),e[2]+k*.046]),D>1?10:6,6,t=>w*(.6+.6*Math.sin(t*PI)),()=>[mixc(skin,dk,up>0?.45:.15),1,.8,.5]);}}
 // ears
 if(D&&long<1.5)for(const s of[-1,1]){K.grid(10,8,(u,v)=>{const a=u*2*PI,t=v*PI;const w=Math.sin(t);return[[-.02+Math.cos(a)*w*.045,-.01+Math.cos(t)*.072,s*(.212+.018*Math.sin(a)*w-.012*G2(Math.cos(a)*w,.5))],mixc(skin,red,.5),1,.8,.5];});}
 // ---- hair: a cap that dives under the skin along the hairline, and locks laid over it
 const line=(a)=>{const f=Math.cos(a);return f>.32?lerp(-.02,.215+(bald*.10),sst(.32,.74,f)):lerp(-.21,-.02,sst(-.6,.32,f));};const hs=(a,t,e)=>{const[p]=sh(a,t);const y=Math.cos(t)*.325,k=1+e;return[p[0]*k-.012,p[1]*k+.012,p[2]*(k+.02)];};
 const hv=()=>mixc(hair,[hair[0]*1.9+.03,hair[1]*1.9+.02,hair[2]*1.7+.01],r()*.8);
 if(!(bald>1)){K.grid(D>1?56:D?36:20,D>1?30:D?20:12,(u,v)=>{const a=(u-.5)*2*PI,t=v*PI*.78,y=Math.cos(t)*.325,cv=sst(-.012,.035,y-line(a)),w=.5+.5*Math.sin(a*19+Math.sin(t*9+a*3)*1.6);return[hs(a,t,lerp(-.10,.085+.030*w,cv)),mixc(hair,[hair[0]*1.7+.02,hair[1]*1.7+.015,hair[2]*1.6],w*.5),2,lerp(.45,1,w),.45];});}
 const lock=(P,w,n=8)=>{const cl=hv();K.tube(P,n,D>1?6:4,(t,a)=>w*(1-.80*t**2.2)*(1+.18*Math.cos(a*3)),(t,a)=>[mixc(cl,[cl[0]*.45,cl[1]*.45,cl[2]*.45],.5+.5*Math.cos(a*3)),2,.75+.25*Math.sin(a*3),.42],.62);};
 if(D&&bald<2){const n=D>1?(long>1?84:58):26;for(let k=0;k<n;k++){const a=(k/n-.5)*2*PI+r()*.06;const f=Math.cos(a),back=f<.35;const t0=.10+r()*.75,yl=line(a),t1=Math.acos(clamp(yl/.325,-.98,.98));const P=[];for(let j=0;j<4;j++){const t=lerp(t0,t1,j/3),q=hs(a+.20*Math.sin(j*2.1+k)*curl+(f>0?Math.sign(a)*f*.85*(j/3)**1.3:0),t,.090+.02*Math.sin(j*2+k));P.push(q);}const L=long*(back?1:.25)*(.8+r()*.4);if(L>.12){const e=P[3],dx=e[0]*.10,dz=e[2]*.12;const fl=long>1?.10:0;for(let j=1;j<=4;j++){const u=j/4,w=curl*.045*Math.sin(j*2.4+k*1.7);P.push([e[0]+dx*u-fl*u*Math.abs(e[0]>0?0:1)+w+wind[0]*u*u*L,e[1]-L*.42*u,e[2]+dz*u*2+curl*.04*Math.cos(j*2.1+k)+wind[1]*u*u*L]);}}lock(P,(D>1?.030:.045)*(.75+r()*.5),P.length>5?(D>1?12:7):6);}}
 if(beard){const n=D>1?64:D?24:0;K.grid(D?26:14,D?14:8,(u,v)=>{const a=(u-.5)*2.9,y=lerp(lerp(-.150,-.015,sst(.55,1.35,Math.abs(a))),-.33,v),t=Math.acos(clamp(y/.327,-.99,.99)),[p,,s]=sh(a,t),mo=1-sst(.0,.35,1-G2(y+.172,.022)*G2(s,.050)*1.25),e=(sst(1.45,1.1,Math.abs(a))*sst(0,.40,v)*(1-mo)*(1-.9*G2(y+.100,.030)*G2(s,.06)))*(.045+.03*v)-.018;const w=.5+.5*Math.sin(a*26+y*30);return[[p[0]+e*(1+.3*w),p[1]-v*v*.05*beard,p[2]*(1+e*1.6)],mixc(mixc(skin,hair,.35+.65*sst(0,.30,v)),hair.map(h=>h*1.7+.02),w*.4),2,.60+.40*w,.5];},1);
  for(let k=0;k<n;k++){const a=(r()-.5)*2.5,y=lerp(-.13,-.30,Math.sqrt(r())),t=Math.acos(clamp(y/.327,-.98,.98)),[p,,s]=sh(a,t);if(G2(y+.172,.026)*G2(s,.058)>.35)continue;const L=(.07+.16*beard)*(.6+r()*.7)*(1-.45*Math.abs(a)/1.3),w=curl*.03;lock([[p[0]-.01,p[1]+.01,p[2]],[p[0]+.035,p[1]-L*.3,p[2]*1.02+w*Math.sin(k)],[p[0]+.030+w*Math.sin(k*2),p[1]-L*.7,p[2]*.92],[p[0]+.012,p[1]-L*1.05,p[2]*.78+w*Math.cos(k)]],(D>1?.019:.034)*(.8+r()*.5),6);}
  if(D)for(const s of[-1,1])for(let k=0;k<(D>1?7:3);k++)lock([[.262,-.128-k*.002,s*(.006+k*.008)],[.262,-.140,s*(.035+k*.006)],[.225,-.168-k*.006,s*(.072+k*.003)],[.195,-.215-k*.008,s*.088]],.013,6);}
 if(veil)K.grid(40,22,(u,v)=>{const a=(u-.5)*2*PI,t=v*PI,f=Math.cos(a),k=.14+.02*Math.sin(a*9+t*4),[p]=sh(a,Math.min(t,2.2)),fr=sst(.55,.15,f)+sst(.9,.5,t);if(t<2.0)return[[p[0]*(1+k)-.03,p[1]*(1+k)+.01-(fr<.5?0:0),p[2]*(1+k)],veil,0,.9,.85];const d=(t-2)/1.14;return[[p[0]*(1.14+d*.5)-.05-d*.08*(f>0?4:1),p[1]-d*.5,p[2]*(1.15+d*.9)],veil,0,.7+.3*Math.sin(a*9),.85];});
 K.X=X;}
// ---- a hand at w pointing along f with the back of it towards n. pose: open, flat, point, hold
function hand(K,w,f,n,sk,pose,side,D){f=nrm(f);n=nrm(sub(n,f.map(v=>v*dot(n,f))));const s=crs(f,n).map(v=>v*side),at=(a,b,c)=>add(add(add(w,f,a),s,b),n,c),cs=()=>[sk,1,1,.5],cn=(t,a)=>[mixc(sk,[.60,.26,.17],t>.8?.35:.05),1,.85+.15*Math.cos(a),.5];
 K.tube([at(-.05,0,0),at(.05,0,.004),at(.13,0,.006),at(.20,0,0)],6,D>1?12:8,(t,a)=>lerp(.062,.082,Math.sin(Math.min(1,t*1.4)*PI/2))*(t>.95?.72:1)*Math.sqrt((Math.cos(a)*.52)**2+Math.sin(a)**2),cs);
 const C={open:[.06,.10,.16,.26,.35],flat:[.05,.05,.07,.09,.10],point:[.0,.95,1.05,1.15,.9],hold:[.55,.65,.75,.85,.6]}[pose],SP={open:.17,flat:.05,point:.05,hold:.07}[pose];
 if(!D)return;for(let k=0;k<4;k++){const b=(k-1.5)*.040,L=[.185,.205,.190,.150][k],sp=(k-1.5)*SP,c=C[k];let p=at(.185,b,0),d=0;const P=[p],dir=q=>nrm(add(add(f.map(v=>v*Math.cos(q)),n,-Math.sin(q)),s,sp));for(let j=0;j<3;j++){d+=c*(j?1:.6);p=add(p,dir(d),L*[.45,.32,.23][j]);P.push(p);}K.tube(P,D>1?8:5,D>1?7:5,t=>.0225*(t>.93?.62:1)*(1-.16*t)*(1+.10*G2(t-.45,.07)+.08*G2(t-.77,.06)),cn);}
 const tc=C[4];K.tube([at(.02,-.055,0),at(.085,-.105,-.02),at(.150,-.125-SP*.1,-.03-tc*.05),at(.205,-.118,-.045-tc*.10)],D>1?8:5,D>1?7:5,t=>.029*(t>.93?.6:1)*(1-.22*t),cn);}
// ---- the whole figure
// o: tunic, mantle, side (the shoulder the mantle hangs from), lean [x,z], R and L: [elbow, wrist, hand direction, back of hand, pose]; D detail 0..2
export function person(o,D=Q.mobile?1:2,K=new Clay()){const{tunic=[.5,.1,.08],mantle,side=1,lean=[0,0],seed=1,girl=0,trim,seat=0,skin=[.66,.43,.28],slv=.17,pat}=o,sd=seed*1.7,Ht=3.36;
 const ax=h=>{const t=h/Ht;return[lean[0]*t*t,lean[1]*t*t];},R=(h,a)=>{const t=h/Ht,c=Math.cos(a),s=Math.sin(a);let w=lerp(.60,.47,sst(0,.56,t))+.17*sst(.58,.84,t),d=lerp(.50,.34,sst(0,.58,t))+.03*sst(.6,.8,t);if(girl){w*=.90-.07*G2(t-.63,.07);d*=.93;}const top=sst(.84,.985,t);w=lerp(w,.215,top**.85);d=lerp(d,.205,top**1.2);return[w,d,c,s];};
 const ridge=v=>1-Math.abs(Math.sin(v)),fold=(a,h)=>{const t=h/Ht,low=1-sst(.38,.66,t);let f=low*(.105*(ridge(a*4.5+1.1*Math.sin(h*1.25+a*2+sd)+sd)**1.6-.35)+.035*ridge(a*11+h*.8+sd*2));const z=Math.sin(a),up=sst(.44,.62,t)*(1-sst(.94,1,t));f+=up*(.078*(ridge(h*5.2+Math.abs(z)*-3.4+.7*Math.sin(a*3+sd)+sd)**2-.3)+.034*ridge(a*9+h*3));f+=.030*G2(t-.55,.035)*(ridge(a*8+sd)-.4);return f;};
 const pt=(h,a,e)=>{const[w,d,c,s]=R(h,a),[x,z]=ax(h);return[x+c*(d+e),h+-.16*s*s*sst(.80,.95,h/Ht)*(1-sst(.95,1.0,h/Ht)),z+s*(w+e)];};
 const nu=D>1?112:D?60:30,nv=D>1?56:D?30:14,h0=seat||0;
 const TC=mixc(tunic,[tunic[0]*.35,tunic[1]*.35,tunic[2]*.35],.0);
 K.grid(nu,nv,(u,v)=>{const a=u*2*PI,h=lerp(h0,Ht*.962,v),f=fold(a,h);let c=TC;const t=h/Ht;if(trim&&(t>.945||h<.16&&h>.06))c=trim;if(pat&&h<Ht*.93)c=pat(a,h,TC);return[pt(h,a,f),c,0,clamp(.62+f*4.6,.16,1),.82];});
 // the belt
 if(!mantle||girl)K.tube(Array.from({length:17},(_,k)=>{const a=k/16*2*PI;return pt(Ht*.60,a,.035);}),D?48:20,6,()=>.035,t=>[trim||mixc(tunic,[.3,.16,.05],.7),0,.9,.6],1.6);
 if(mantle){// wraps the body below, climbs over one shoulder, dives under the tunic at its edge
  const md=(a,h)=>{const z=Math.sin(a)*side,c=Math.cos(a),t=h/Ht;return z*.72+(.58-t)*1.9+(c<0?.18:0)+.06*Math.sin(a*3+sd);};
  K.grid(nu,nv,(u,v)=>{const a=u*2*PI,h=lerp(Math.max(h0,.42+.25*Math.sin(a+sd)),Ht*.955,v),q=md(a,h),c=sst(0,.26,q),z=Math.sin(a)*side;const dg=ridge(q*9.5+.9*Math.sin(a*2+h*1.1+sd)),d2=ridge(a*6+h*1.7+sd*1.3),low=1-sst(.25,.55,h/Ht);const f=(.120*(dg**1.7-.3)*(1-low*.55)+.10*low*(d2**1.5-.3)+.03*ridge(q*23+a));const e=lerp(fold(a,h)-.06,.085+f*c,c)+.035*G2(q-.22,.08);let cl=mantle;return[pt(h,a,e),cl,0,clamp(.60+f*4.2,.2,1)*lerp(.6,1,c),.84];});}
 // neck and head
 const nk=ax(Ht),hc=[nk[0]*1.10+.09+(o.hx||0),Ht+.43,nk[1]*1.10+(o.hz||0)];K.tube([[nk[0]-.03,Ht-.14,nk[1]],[nk[0]-.01,Ht+.06,nk[1]],[hc[0]-.07,hc[1]-.20,hc[2]],[hc[0]-.05,hc[1]-.05,hc[2]]],8,D>1?18:10,(t,a)=>(girl?.105:.128)*(1+.30*(1-t)**3)+.006*Math.sin(a*4),(t)=>[mixc(skin,[.35,.17,.10],.18),1,lerp(.8,.55,t),.5]);
 face(K,hc,{...o,skin},D);
 // arms: sleeve with rings of folds at the elbow, a cuff, the forearm and the hand
 for(const[q,s]of[[o.R,1],[o.L,-1]]){if(!q)continue;const sh=[nk[0]*.93-.01,Ht*.895,nk[1]*.93+s*(girl?.42:.50)],[el,wr,fd,bk,ps='open']=q,cc=mantle&&side===s&&!o.bare?mantle:tunic,d=nrm(sub(wr,el)),cu=add(wr,d,-(o.cuff??.20)),mid=add(el,nrm(sub(el,add(sh.map(v=>v*.5),wr,.5))),.05);
  K.tube([add(sh,[0,.07,-s*.30]),add(sh,[0,-.01,s*.02]),sh.map((v,k)=>lerp(v,mid[k],.5)),mid,mid.map((v,k)=>lerp(v,cu[k],.5)),cu],D>1?44:D?22:10,D>1?26:D?14:8,(t,a)=>{const e=G2(t-.60,.16),f=ridge(t*26+1.3*Math.sin(a+sd)+s)*.5+ridge(t*13+a*2+sd)*.5;return slv*(1.12-.30*t+.42*sst(.72,1,t)*(o.wide||.35))*(.62+.38*sst(0,.14,t))+(.075*e+.040)*(f-.4)+.02*Math.sin(a*3+t*9)*sst(.5,1,t);},(t,a)=>{const f=ridge(t*26+1.3*Math.sin(a+sd)+s);return[trim&&t>.945?trim:cc,0,clamp(.34+f*.75,.16,1),.82];});
  K.tube([add(cu,d,-.12),cu,add(wr,d,-.05),add(wr,d,.03)],6,D>1?14:8,(t,a)=>lerp(.085,.060,t)*(1+.08*Math.cos(a*2)),t=>[mixc(skin,[.3,.13,.08],.55*(1-sst(.1,.5,t))),1,lerp(.35,1,sst(.1,.5,t)),.5]);hand(K,wr,fd||d,bk||[0,1,0],skin,ps,s,D);}
 // feet
 if(!seat)for(const s of[-1,1])K.ball([.34+.06*s,.07,s*.22],[.25,.085,.105],12,8,mixc(skin,[.3,.16,.09],.2),1,.55);
 return K;}
export const figM=()=>OBJ({fs:`float hw=em;em=.04;{float lu=dot(al,vec3(.33));al=mix(vec3(lu),al,.74)*.68;if(vM.z>.5)al*=1.28;}if(me>.5){r=.25;}else if(vM.z<.5){float w1=texture(uNoise,vL.xy*.9+vL.z*.7).r,w2=texture(uNoise,vL.zy*2.6+vL.x*1.9).b;al*=(.34+.80*hw)*(.84+.22*w1+.10*w2);al=mix(al,al*vec3(1.12,1.04,.86)+.015,smoothstep(.75,1.,hw)*.7);al=mix(al,al*vec3(.80,.78,1.05),smoothstep(.5,.2,hw)*.5);float sc=length(dFdx(vW))/max(length(dFdx(vL)),1e-6);vec2 fq=vec2(vL.x+vL.z*.8,vL.y*.34);float f1=texture(uNoise,fq*.16,2.5).g,f2=texture(uNoise,vec2(vL.z-vL.x*.6,vL.y*.30+vL.x*.3)*.33,2.5).r;n=bmp(n,vW,sc*(f1*.060+f2*.016+.0010*w2));al*=.78+.28*f1+.14*f2;float sh0=pow(1.-max(dot(n,v),0.),3.);al*=1.+.35*sh0;r=.78;}
 else if(vM.z<1.5){float w1=texture(uNoise,vL.xy*2.1+vL.z*1.3).r,nl=dot(n,uSunDir);al*=(.52+.48*hw)*(.90+.18*w1);al=mix(al,al*vec3(1.20,.74,.62),.45*exp(-nl*nl*9.));al*=mix(vec3(.80,.66,.60),vec3(1.),smoothstep(-.6,.35,nl));r=.48;em=.07;}
 else if(vM.z<2.5){float st=texture(uNoise,vec2(vL.x*7.+vL.z*7.,vL.y*1.1)).b;al*=(.35+.75*hw)*(.60+.75*st);r=.40+.2*st;}
 else if(vM.z<3.5){r=.07;em=.10;}`+FB});
