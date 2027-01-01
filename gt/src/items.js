import * as THREE from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mat,clamp,lerp,U} from './core.js';import {RD} from './road.js';
// item: name, weight when leading, weight when last, thrown (1) or used on yourself (0)
export const IT={turbo:['ダッシュ',2,5,0],turbo3:['3連ダッシュ',0,4.5,0],magnet:['マグネット',0,5,0],shield:['バリア',6,1.5,0],oil:['オイル',6,1.5,1],cones:['コーン',6,1,1],wind:['つむじ風',1,4,1],foam:['あわスプレー',3,2.5,0],fireworks:['打ち上げ花火',1,3,0],star:['無敵ダッシュ',0,3,0]};
const IDS=Object.keys(IT);
export function pick(f,left){let s=0;const w=IDS.map(k=>{let v=lerp(IT[k][1],IT[k][2],f);if(f>.02&&f<.3&&/star|turbo3/.test(k))v*=.4;s+=v;return v;});let r=Math.random()*s;for(let i=0;i<w.length;i++)if((r-=w[i])<0)return IDS[i];return'turbo';}
// ---- small objects lit like everything else
export const OBJ=(o={})=>mat({name:'obj',side:THREE.DoubleSide,vs:`in vec3 col;in vec4 mt;out vec3 vW,vN,vC,vL;out vec4 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);
 #ifdef USE_INSTANCING
 w=modelMatrix*instanceMatrix*vec4(position,1.);
 #endif
 vW=w.xyz;mat3 m=mat3(modelMatrix);
 #ifdef USE_INSTANCING
 m=m*mat3(instanceMatrix);
 #endif
 vN=normalize(m*normal);vC=col;vM=mt;vL=position;gl_Position=projectionMatrix*viewMatrix*w;}`,fpre:'in vec3 vW,vN,vC,vL;in vec4 vM;'+(o.fpre||''),
 fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;vec3 al=vC;float r=vM.y,me=vM.x,em=vM.w;${o.fs||''}Surf s=Surf(al*(1.-me),n,clamp(r,.05,1.),mix(vec3(.04),al,me),1.,0.,0.);float sh;vec3 c=shade(s,vW,v,sh);c+=al*em;${o.post||''}oC=vec4(atmos(c,vW),1.);}`,uniforms:o.uniforms,dfs:'void main(){oC=vec4(1.);}'});
export function part(g,col,mt=[0,.6,0,0],at=[0,0,0],rot=[0,0,0]){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new THREE.Vector3(1,1,1)));const n=g.attributes.position.count,c=new Float32Array(n*3),m=new Float32Array(n*4);for(let i=0;i<n;i++){c.set(col,i*3);m.set(mt,i*4);}g.setAttribute('col',new THREE.BufferAttribute(c,3));g.setAttribute('mt',new THREE.BufferAttribute(m,4));return g;}
export const merge=a=>mergeGeometries(a);
const NB=4,LT=[-3.3,-1.1,1.1,3.3];
export class Items{constructor(scene,api){this.api=api;this.scene=scene;this.on=false;this.t=0;this.objs=[];this.boxes=[];
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,256,256);x.strokeStyle='#f00';x.lineWidth=16;x.strokeRect(14,14,228,228);x.fillStyle='#0f0';x.font='700 190px "Helvetica Neue",Arial';x.textAlign='center';x.fillText('?',128,196);
  const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;
  this.bg=new THREE.BoxGeometry(1.3,1.3,1.3);this.bm=mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:tx}},vs:'in vec2 uv;out vec2 vU;out vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'.replace('in vec2 uv;',''),fpre:'in vec2 vU;in vec3 vW,vN;uniform sampler2D uT;',
   fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);bool bk=dot(n,v)<0.;if(bk)n=-n;vec3 t=texture(uT,vU).rgb;float f=pow(1.-max(dot(n,v),0.),3.);vec3 r=envS(reflect(-v,n),.05);float day=mix(1.,.16,uNight);vec3 c=r*(.06+.7*f)*(bk?.3:1.);c+=vec3(1.5,.10,.07)*t.r*1.5*day+vec3(2.6,2.5,2.3)*t.g*day*(bk?0.:1.);float a=clamp((bk?.25:.42)+f*.35+t.r*.7+t.g*.9*(bk?0.:1.),0.,1.);c+=vec3(1.0,.045,.03)*(bk?.35:.8)*day;oC=vec4(atmos(c,vW)*a,a);}`});
  this.obm=OBJ();const cyl=(a,b,h,s=20)=>new THREE.CylinderGeometry(a,b,h,s);
  this.cg=merge([part(new THREE.BoxGeometry(.42,.035,.42),[.02,.02,.02],[0,.7,0,0],[0,.018,0]),part(cyl(.028,.155,.66),[.85,.12,.015],[0,.45,0,.12],[0,.36,0]),part(cyl(.080,.108,.15),[.82,.82,.80],[0,.35,0,.10],[0,.46,0])]);
  const di=new THREE.CircleGeometry(1.45,40);di.rotateX(-Math.PI/2);{const p=di.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i));const k=1+.13*Math.sin(a*3+1)+.09*Math.sin(a*7);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);}}this.og=part(di,[.006,.006,.008],[0,.05,0,0]);
  this.oilm=mat({transparent:true,premul:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,vs:'out vec2 vU;out vec3 vW;void main(){vU=position.xz;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec2 vU;in vec3 vW;',fs:`void main(){float r=length(vU)/1.5;float a=smoothstep(1.02,.86,r);vec3 v=normalize(uCam-vW);vec2 q=vU*.23+uTime*.01;vec3 n=normalize(vec3((texture(uNoise,q).r-.5)*.12,1.,(texture(uNoise,q+.5).g-.5)*.12));float f=.05+.95*pow(1.-max(dot(n,v),0.),5.);float h=texture(uNoise,vU*.045+uTime*.004).r*2.2+r*1.3;vec3 ir=.5+.5*cos(6.283*(h*.35+vec3(0.,.33,.67)));vec3 c=envS(reflect(-v,n),.04)*(f*.9+.03)*(1.+ir*.8)+ir*envD(vec3(0.,1.,0.))*.010;oC=vec4(atmos(c,vW)*a,a*.97);}`});
  const tw=new THREE.CylinderGeometry(1.9,.35,4.2,40,16,true);tw.translate(0,2.1,0);this.wg=tw;this.wm=mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,vs:'out vec2 vU;out vec3 vW,vN;void main(){vU=uv;vec3 p=position;p.x+=sin(uTime*5.+p.y*1.6)*.22*p.y*.4;p.z+=cos(uTime*4.3+p.y*1.3)*.22*p.y*.4;vec4 w=modelMatrix*vec4(p,1.);vN=normal;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec2 vU;in vec3 vW,vN;',fs:`void main(){float n=texture(uNoise,vec2(vU.x*2.-uTime*2.2,vU.y*.8-uTime*.7+vU.x)).r*.6+texture(uNoise,vec2(vU.x*4.-uTime*3.,vU.y*2.+vU.x*2.)).g*.4;float a=smoothstep(.42,.72,n)*smoothstep(0.,.15,vU.y)*smoothstep(1.,.6,vU.y)*.75;vec3 c=vec3(.80,.86,.92)*(envD(vec3(0.,1.,0.))+uSunCol*.12);oC=vec4(atmos(c,vW)*a,a);}`});
  this.sg=new THREE.SphereGeometry(1,48,24);this.sm=()=>mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uK:{value:0},uA:{value:1}},vs:'out vec3 vW,vN,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec3 vW,vN,vL;uniform float uK,uA;',fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);float f=pow(1.-abs(dot(n,v)),2.6);float h=smoothstep(.93,1.,sin(vL.y*22.-uTime*7.))*.35;vec3 col=mix(vec3(.18,.62,1.6),.6+.6*cos(6.283*(vL.x*.5+uTime*.9+vec3(0.,.33,.67))),uK);float day=mix(1.,.35,uNight);float a=(f*.9+h*.3+.03)*.8*uA;oC=vec4(col*(f*1.5+h+.05)*day*1.6,a*.45);}`});
  this.sh=new Map();}
 // rows of boxes along the course
 place(rows){for(const o of this.boxm?[this.boxm]:[])this.scene.remove(o);const n=rows.length*NB;this.boxm=new THREE.InstancedMesh(this.bg,this.bm,n);this.boxm.frustumCulled=false;this.boxm.userData.cast=false;this.boxm.renderOrder=40;this.boxm.visible=false;this.scene.add(this.boxm);this.boxes=[];for(const i of rows)for(let k=0;k<NB;k++)this.boxes.push({i,lat:LT[k]*(RD.boxW||RD.sx(i)),off:0,p:RD.P(i,LT[k]*(RD.boxW||RD.sx(i)),1.0),s:0});}
 start(on){this.on=on;for(const o of this.objs)this.scene.remove(o.m);this.objs=[];for(const m of this.sh.values())m.visible=false;if(this.boxm)this.boxm.visible=on;for(const b of this.boxes){b.off=0;b.s=1;}let ci=0;for(const c of this.api.act()){c.ix=ci++;c.it=[];c.roul=0;c.spn=0;c.lift=0;c.inv=0;c.shd=0;c.mag=0;c.foam=0;c.fw=0;c.vy=0;c.vh=0;c.slow=0;c.wait=2+Math.random()*4;c.star=0;}}
 give(c){if(c.net)return;if(c.it.length>=(this.api.me(c)?2:1))return;const A=this.api.act();const f=(this.api.rank(c)-1)/Math.max(1,A.length-1);const id=pick(f);c.it.push(id==='turbo3'?'turbo3:3':id);if(this.api.me(c)){c.roul=.9;}else c.wait=1.5+Math.random()*5;}
 use(c,fwd=0,rm){if(!this.on||!rm&&(!c.it.length||c.spn>0||c.lift>0||(this.api.me(c)&&c.roul>0)))return;const A=this.api,q=rm?rm.id:c.it[0];const[id,n]=q.split(':');const me=A.me(c),r1=rm?!!rm.r1:A.rank(c)===1;if(!rm){if(+n>1)c.it[0]=id+':'+(n-1);else c.it.shift();A.sent?.(c,id,fwd,r1);}
  const ahead=()=>A.act().filter(o=>o!==c&&o.dist>c.dist&&o.fin==null).sort((a,b)=>a.dist-b.dist)[0];
  if(id==='turbo'||id==='turbo3'){c.dB=Math.max(c.dB,1.7);c.dF=11;this.puff(c,[60,24,6]);if(me)A.snd.whoosh?.(1);}
  else if(id==='star'){c.star=c.inv=5.5;if(me){A.snd.whoosh?.(1.2);}}
  else if(id==='shield'){c.shd=14;if(me)A.snd.beep(660,.25);}
  else if(id==='magnet'){c.mag=5;c.magT=ahead();if(me)A.snd.beep(300,.3);}
  else if(id==='oil'||id==='cones'){const d=fwd?1:-1;const i=c.qc.i,ds=RD.ds;const dd=fwd?26+c.vl*1.2:-4.6;const j=RD.w(Math.round(i+dd/ds));const L=id==='oil'?[c.qc.lat]:[-1.5,0,1.5].map(v=>c.qc.lat+v);L.forEach((l,k)=>{l=clamp(l,-4.3-RD.Ea[j],4.3+RD.Ea[j]);const p=RD.P(RD.w(j+(id==='cones'?(k%2)*1:0)*d),l,.02);const m=new THREE.Mesh(id==='oil'?this.og:this.cg,id==='oil'?this.oilm:this.obm);m.frustumCulled=false;if(id==='oil')m.userData.cast=false;m.renderOrder=11;const o={k:id,m,own:c,t:0,life:45,to:p,fr:[c.p[0],c.p[1]+1,c.p[2]],fl:fwd?.75:.28,i:j,lat:l,arm:fwd?.75:.6,v:null};if(id==='oil'){const g=RD.gr[j],b=RD.bk[j];m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-g*RD.tx[j]-b*RD.tz[j]*-1*-1,1,-g*RD.tz[j]+b*RD.tx[j]).normalize());}this.add(o);});if(me)A.snd.whoosh?.(.5);}
  else if(id==='wind'){const back=!fwd&&r1;const m=new THREE.Mesh(this.wg,this.wm);m.userData.cast=false;m.frustumCulled=false;m.renderOrder=45;this.add({k:'wind',m,own:c,t:0,life:9,s:c.qc.s,lat:c.qc.lat,v:back?-16:c.vl+20,dir:back?-1:1,n:0,arm:.35,hit:new Set});if(me)A.snd.whoosh?.(1);}
  else if(id==='foam'){for(const o of A.act())if(o!==c&&o.fin==null){const d=o.dist-c.dist;if((d>0&&d<260)||(r1&&d<0&&d>-160))this.hitBy(o,'foam',c);}if(me)A.snd.whoosh?.(.7);}
  else if(id==='fireworks'){for(const o of A.act())if(o!==c&&o.fin==null)this.hitBy(o,'fw',c);this.fw={t:0,c,n:0};}
  if(me)A.used?.(IT[id][0]);}
 add(o){const p=o.fr||RD.P(0,0,0);o.m.position.set(...p);this.scene.add(o.m);this.objs.push(o);}
 hitBy(c,k,by){const A=this.api;if(c.net)return;if(c.inv>0){return;}if(c.shd>0&&k!=='fw'){c.shd=0;c.inv=.8;if(A.me(c)){A.snd.beep(990,.2);A.note?.('バリアで防いだ',c);}return;}const me=A.me(c);
  if(k==='spin'){if(c.spn>0)return;c.spn=1.15;c.hit=Math.max(c.hit,.4);}
  if(k==='cone'){c.slow=2.2;c.slT=.45;c.hit=Math.max(c.hit,.35);}
  if(k==='wind'){if(c.lift>0)return;c.lift=1.5;}
  if(k==='foam'){c.foam=4.5;}
  if(k==='fw'){c.fw=2.6;}
  if(c.dr){c.dr=0;}A.struck?.(c,k,by);
  if(me){A.note?.({spin:'スリップ',cone:'コーンに当たった',wind:'つむじ風に巻きこまれた',foam:'あわで前が見えない',fw:'花火がまぶしい'}[k],c);A.snd.beep(170,.35,.2);}if(by&&by!==c&&A.me(by))A.note?.((me?'相手':c.c.name)+'に命中',by);}
 puff(c,col){const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);for(let i=0;i<10;i++)this.api.fx.add([c.p[0]-cy*2+sy*(i%2?.45:-.45),c.p[1]+.3,c.p[2]-sy*2-cy*(i%2?.45:-.45)],[c.v[0]*.6-cy*4*Math.random(),Math.random(),c.v[2]*.6-sy*4*Math.random()],.25+Math.random()*.25,.02,0,col,1,2,0);}
 step(dt){this.t+=dt;const A=this.api,cs=A.act(),fx=A.fx;if(this.boxm&&this.on){const m=new THREE.Matrix4,e=new THREE.Euler(),q=new THREE.Quaternion(),v=new THREE.Vector3,s=new THREE.Vector3;for(let i=0;i<this.boxes.length;i++){const b=this.boxes[i];if(b.off>0)b.off-=dt;b.s+=((b.off>0?0:1)-b.s)*Math.min(1,dt*(b.off>0?20:6));e.set(.35,this.t*1.3+i,.2);q.setFromEuler(e);const k=Math.max(.001,b.s);this.boxm.setMatrixAt(i,m.compose(v.set(b.p[0],b.p[1]+Math.sin(this.t*2+i)*.08,b.p[2]),q,s.set(k,k,k)));}this.boxm.instanceMatrix.needsUpdate=true;}
  if(!this.on)return;
  for(const c of cs){ // timers and what they do to the car
   if(c.roul>0)c.roul-=dt;const ny=c.vy,nh=c.vh;c.vy=c.fly?ny||0:0;c.vh=0;c.slT=Math.max(0,(c.slT||0)-dt);let sl=c.slT>0?2.2:0;const me=A.me(c);
   if(c.spn>0){c.spn-=dt;const u=clamp(1-c.spn/1.15,0,1);c.vy=6.2832*2*(1-(1-u)*(1-u))*(c.ix%2?1:-1);sl=1.0;c.in.th=0;c.in.hb=0;for(let i=0;i<4;i++)c.slip[i]=1.8;}
   if(c.lift>0){c.lift-=dt;const u=clamp(1-c.lift/1.5,0,1);c.vh=Math.sin(u*Math.PI)*2.0;c.vy=6.2832*3*u;sl=1.15;c.in.th=0;c.in.hb=0;}
   c.slow=sl;for(const k of['inv','shd','foam','fw','star','mag'])if(c[k]>0)c[k]=Math.max(0,c[k]-dt);
   if(c.star>0){c.dB=Math.max(c.dB,.1);c.dF=8.5;if(Math.random()<dt*40){const h=this.t*6;fx.add([c.p[0]+(Math.random()-.5)*2,c.p[1]+.3+Math.random(),c.p[2]+(Math.random()-.5)*2],[c.v[0]*.5,1,c.v[2]*.5],.5,.02,0,[8+8*Math.cos(h),8+8*Math.cos(h+2.1),8+8*Math.cos(h+4.2)],1,2,0);}}
   if(c.mag>0){const o=c.magT;if(!o||o.dist-c.dist<6||o.dist-c.dist>400)c.mag=0;else{c.dB=Math.max(c.dB,.1);c.dF=10;if(Math.random()<dt*50){const f=Math.random();const d=Math.min(1,18/(o.dist-c.dist));fx.add([lerp(c.p[0],o.p[0],f*d),lerp(c.p[1],o.p[1],f*d)+.5,lerp(c.p[2],o.p[2],f*d)],[(o.p[0]-c.p[0])*.5+c.v[0],Math.random(),(o.p[2]-c.p[2])*.5+c.v[2]],.3,.018,0,[6,18,60],1,2,0);}}}
   if(!me&&c.foam>0)c.in.st+=Math.sin(this.t*4+c.ix)*.02;if(!me&&(c.foam>0||c.fw>0)&&c.vl>14)c.slow=Math.max(c.slow,.10);
   if(c.net){c.vy=ny;c.vh=nh;}
   // pick up
   for(const b of this.boxes){if(b.off>0)continue;let d=b.i-c.qc.i;if(d>3||d<-3)continue;const dx=b.p[0]-c.p[0],dz=b.p[2]-c.p[2];if(dx*dx+dz*dz<3.1){b.off=2.2;this.give(c);if(me)A.snd.beep(880,.12);for(let k=0;k<12;k++)fx.add(b.p.slice(),[c.v[0]*.7+(Math.random()-.5)*7,Math.random()*4,c.v[2]*.7+(Math.random()-.5)*7],.5,.02,0,[40,8,6],1,2,9.8);}}
   // rivals decide
   if(!me&&!c.net&&c.it.length&&!c.hold&&c.fin==null){c.wait-=dt;if(c.wait<=0){const id=c.it[0].split(':')[0];const near=(a,b)=>cs.some(o=>{const d=o.dist-c.dist;return o!==c&&d>a&&d<b;});let ok=1;if(/oil|cones/.test(id))ok=near(-45,-6);else if(/turbo|star/.test(id))ok=Math.abs(RD.k[RD.w(c.qc.i+12)])<.012;else if(id==='magnet')ok=near(10,160);else if(id==='wind')ok=near(8,90)||A.rank(c)===1;if(ok||c.wait<-8){this.use(c);c.wait=1.2+Math.random()*2;}}}
   // barrier
   const want=c.shd>0||c.star>0;let m=this.sh.get(c);if(want&&!m){m=new THREE.Mesh(this.sg,this.sm());m.userData.cast=false;m.frustumCulled=false;m.renderOrder=60;m.scale.set(2.5,1.15,1.32);m.material.uniforms.uA.value=A.me(c)?.45:1;this.scene.add(m);this.sh.set(c,m);}if(m){m.visible=want&&!(A.inside&&me);if(want){m.position.set(c.p[0],c.p[1]+.62+c.vh,c.p[2]);m.rotation.y=-c.yaw;m.material.uniforms.uK.value=c.star>0?1:0;}}
  }
  for(let i=this.objs.length-1;i>=0;i--){const o=this.objs[i];o.t+=dt;let dead=o.t>o.life;
   if(o.k==='wind'){o.s+=o.v*dt;const j=o.s/RD.ds,q=Math.floor(j),f=j-q;const a=RD.P(q,o.lat,0),b=RD.P(q+1,o.lat,0);o.m.position.set(lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f));if(Math.random()<dt*60)fx.add([o.m.position.x+(Math.random()-.5)*2,o.m.position.y+.1,o.m.position.z+(Math.random()-.5)*2],[(Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5],.8,.2,1.3,[.6,.55,.45],.2);
    let bd=70,tg=null;for(const c of cs){if(c===o.own&&o.t<3)continue;if(o.hit.has(c))continue;const d=(c.dist-(o.own.dist))*0+Math.hypot(c.p[0]-o.m.position.x,c.p[2]-o.m.position.z);if(d<2.6&&o.t>o.arm){o.hit.add(c);this.hitBy(c,'wind',o.own);if(++o.n>=3)dead=1;}else if(d<bd){bd=d;tg=c;}}if(tg)o.lat+=clamp(tg.qc.lat-o.lat,-3.2*dt,3.2*dt);}
   else{const u=clamp(o.t/o.fl,0,1);if(!o.v){o.m.position.set(lerp(o.fr[0],o.to[0],u),lerp(o.fr[1],o.to[1],u)+Math.sin(u*Math.PI)*(o.fl>.5?2.6:.4),lerp(o.fr[2],o.to[2],u));if(o.k==='oil')o.m.scale.setScalar(.25+.75*u);}
    else{o.v[1]-=9.8*dt;for(let k=0;k<3;k++)o.m.position.setComponent(k,o.m.position.getComponent(k)+o.v[k]*dt);o.m.rotation.x+=dt*9;o.m.rotation.z+=dt*7;}
    if(o.t>o.arm&&!o.v)for(const c of cs){if(c===o.own&&o.t<1.6)continue;const dx=c.p[0]-o.to[0],dz=c.p[2]-o.to[2];const r=o.k==='oil'?2.0:1.55;if(dx*dx+dz*dz<r*r&&Math.abs(c.p[1]-o.to[1])<2&&!(c.lift>0)){if(o.k==='oil'){this.hitBy(c,'spin',o.own);dead=1;}else{this.hitBy(c,'cone',o.own);o.v=[c.v[0]*1.1+(Math.random()-.5)*4,4+Math.random()*3,c.v[2]*1.1+(Math.random()-.5)*4];o.life=o.t+1.4;}break;}}}
   if(dead){this.scene.remove(o.m);this.objs.splice(i,1);}}
  if(this.fw){const w=this.fw;w.t+=dt;if(w.t>w.n*.28&&w.n<9){w.n++;const p=A.pl,cy=Math.cos(p.yaw),sy=Math.sin(p.yaw);const L=(Math.random()-.5)*50,F=55+Math.random()*45,H=22+Math.random()*16;const o=[p.p[0]+cy*F-sy*L,p.p[1]+H,p.p[2]+sy*F+cy*L];const col=[[60,14,10],[14,30,60],[60,44,12],[20,60,24]][w.n%4];for(let k=0;k<42;k++){const a=Math.random()*6.283,b=Math.acos(2*Math.random()-1),v=9+Math.random()*3;fx.add(o.slice(),[p.v[0]*.8+v*Math.sin(b)*Math.cos(a),v*Math.cos(b),p.v[2]*.8+v*Math.sin(b)*Math.sin(a)],1.1+Math.random()*.6,.06,0,col,1,2,4);}A.snd.beep(90+Math.random()*40,.3,.22);}if(w.t>3)this.fw=null;}}
}
// ---- icons, drawn so they match the rest of the display
export function icon(x,id,cx,cy,s){x.save();x.translate(cx,cy);x.scale(s/24,s/24);x.lineCap=x.lineJoin='round';const P=(d,f,st,w=2)=>{const p=new Path2D(d);if(f){x.fillStyle=f;x.fill(p);}if(st){x.strokeStyle=st;x.lineWidth=w;x.stroke(p);}};const W='#f3f1ea';
 if(id==='turbo'||id==='turbo3'){P('M-9-8L0 0L-9 8M1-8L10 0L1 8',0,'#ff7a2a',4);}
 else if(id==='star'){P('M0-11L3.2-3.6L11-3L5 2.2L7 10L0 5.8L-7 10L-5 2.2L-11-3L-3.2-3.6Z','#ffd34a','#fff3c0',1.2);}
 else if(id==='magnet'){P('M-9-8V1A9 9 0 0 0 9 1V-8H3.5V1A3.5 3.5 0 0 1-3.5 1V-8Z','#d8232a');P('M-9-8h5.5v4H-9ZM3.5-8H9v4H3.5Z',W);}
 else if(id==='shield'){P('M0-11L9-7V0C9 6 4.5 9.5 0 11C-4.5 9.5-9 6-9 0V-7Z','rgba(70,160,255,.55)','#bfe0ff',2);}
 else if(id==='oil'){P('M0-11C4-4 8 0 8 4.5A8 8 0 0 1-8 4.5C-8 0-4-4 0-11Z','#17181c','#b9b4c8',1.6);P('M-4 5A4.5 4.5 0 0 0 0 8.6',0,'#c58be8',2);}
 else if(id==='cones'){P('M-2-10H2L7 7H-7Z','#ff6a1a');P('M-3.6-4.5H3.6L4.9 0H-4.9Z',W);P('M-10 7H10V10H-10Z','#ff6a1a');}
 else if(id==='wind'){P('M-10-8H8M-8-3.5H6M-5 1H4M-3 5.5H3M-1 10H1',0,'#cfe6f2',3);}
 else if(id==='foam'){for(const[a,b,r]of[[-4,2,6],[5,4,4.5],[3,-6,4],[-6,-7,2.6]]){x.beginPath();x.arc(a,b,r,0,7);x.fillStyle='rgba(230,240,250,.45)';x.fill();x.strokeStyle=W;x.lineWidth=1.4;x.stroke();}}
 else if(id==='fireworks'){x.lineWidth=2.4;for(let i=0;i<10;i++){const a=i*.6283;x.strokeStyle=['#ff5a4a','#ffd34a','#6fb6ff'][i%3];x.beginPath();x.moveTo(Math.cos(a)*4,Math.sin(a)*4);x.lineTo(Math.cos(a)*10.5,Math.sin(a)*10.5);x.stroke();}}
 x.restore();}
