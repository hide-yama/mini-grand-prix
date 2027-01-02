import * as THREE from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mat,clamp,lerp,U} from './core.js';import {RD} from './road.js';import {duck,duckM} from './animals.js';import {mirror,signal,lamp,bolt,blobMat,bowl,bowlM,glove,gloveM} from './items_fun.js';
// item: name, weight when leading, weight when last, thrown (1) or used on yourself (0)
export const IT={turbo:['ダッシュ',2,5,0],turbo3:['3連ダッシュ',0,4,0],magnet:['マグネット',0,3.5,0],mirror:['カーブミラー',5,1.5,0],oil:['オイル',3.5,1,1],wind:['つむじ風',1,2.5,1],duck:['カルガモの親子',3.5,2.5,0],bowl:['ボウリングの玉',3,3.5,1],punch:['パンチグローブ',2,4.5,0],nav:['カーナビ誤案内',3,3,0],sig:['信号機',1.5,1.2,0],bolt:['かみなり',0,1.4,0],star:['無敵ダッシュ',0,3,0],
 // spells: only on the night of the full moon (the fifth entry names the course)
 ice:['氷の道',5,2,1,'manabi'],tiny:['小さくなる魔法',1,5,0,'manabi'],thru:['すきとおる魔法',4,3,0,'manabi']};
export const ids=()=>Object.keys(IT).filter(k=>!IT[k][4]||IT[k][4]===RD.world);
// now and then only: seconds before the first one may be handed out, and between one and the next, for the whole field
const RARE={bolt:[40,170],sig:[20,55]};
export function pick(f,no=()=>false){const IDS=ids().filter(k=>!no(k));let s=0;const w=IDS.map(k=>{let v=lerp(IT[k][1],IT[k][2],f);if(f>.02&&f<.3&&/star|turbo3/.test(k))v*=.4;s+=v;return v;});let r=Math.random()*s;for(let i=0;i<w.length;i++)if((r-=w[i])<0)return IDS[i];return'turbo';}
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
const AIM=/duck|sig|nav|punch/,G1=dt=>Math.exp(-dt);
const NB=4,LT=[-3.3,-1.1,1.1,3.3];
export class Items{constructor(scene,api){this.api=api;this.scene=scene;this.on=false;this.t=0;this.objs=[];this.boxes=[];
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,256,256);x.strokeStyle='#f00';x.lineWidth=16;x.strokeRect(14,14,228,228);x.fillStyle='#0f0';x.font='700 190px "Helvetica Neue",Arial';x.textAlign='center';x.fillText('?',128,196);
  const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;
  this.bg=new THREE.BoxGeometry(1.3,1.3,1.3);this.bm=mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:tx}},vs:'in vec2 uv;out vec2 vU;out vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'.replace('in vec2 uv;',''),fpre:'in vec2 vU;in vec3 vW,vN;uniform sampler2D uT;',
   fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);bool bk=dot(n,v)<0.;if(bk)n=-n;vec3 t=texture(uT,vU).rgb;float f=pow(1.-max(dot(n,v),0.),3.);vec3 r=envS(reflect(-v,n),.05);float day=mix(1.,.16,uNight);vec3 c=r*(.06+.7*f)*(bk?.3:1.);c+=vec3(1.5,.10,.07)*t.r*1.5*day+vec3(2.6,2.5,2.3)*t.g*day*(bk?0.:1.);float a=clamp((bk?.25:.42)+f*.35+t.r*.7+t.g*.9*(bk?0.:1.),0.,1.);c+=vec3(1.0,.045,.03)*(bk?.35:.8)*day;oC=vec4(atmos(c,vW)*a,a);}`});
  this.obm=OBJ();this.obs=[];this.bl=blobMat();

  const di=new THREE.CircleGeometry(1.45,40);di.rotateX(-Math.PI/2);{const p=di.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i));const k=1+.13*Math.sin(a*3+1)+.09*Math.sin(a*7);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);}}this.og=part(di,[.006,.006,.008],[0,.05,0,0]);
  this.oilm=mat({transparent:true,premul:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,vs:'out vec2 vU;out vec3 vW;void main(){vU=position.xz;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec2 vU;in vec3 vW;',fs:`void main(){float r=length(vU)/1.5;float a=smoothstep(1.02,.86,r);vec3 v=normalize(uCam-vW);vec2 q=vU*.23+uTime*.01;vec3 n=normalize(vec3((texture(uNoise,q).r-.5)*.12,1.,(texture(uNoise,q+.5).g-.5)*.12));float f=.05+.95*pow(1.-max(dot(n,v),0.),5.);float h=texture(uNoise,vU*.045+uTime*.004).r*2.2+r*1.3;vec3 ir=.5+.5*cos(6.283*(h*.35+vec3(0.,.33,.67)));vec3 c=envS(reflect(-v,n),.04)*(f*.9+.03)*(1.+ir*.8)+ir*envD(vec3(0.,1.,0.))*.010;oC=vec4(atmos(c,vW)*a,a*.97);}`});
  const tw=new THREE.CylinderGeometry(1.9,.35,4.2,40,16,true);tw.translate(0,2.1,0);this.wg=tw;this.wm=mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,vs:'out vec2 vU;out vec3 vW,vN;void main(){vU=uv;vec3 p=position;p.x+=sin(uTime*5.+p.y*1.6)*.22*p.y*.4;p.z+=cos(uTime*4.3+p.y*1.3)*.22*p.y*.4;vec4 w=modelMatrix*vec4(p,1.);vN=normal;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec2 vU;in vec3 vW,vN;',fs:`void main(){float n=texture(uNoise,vec2(vU.x*2.-uTime*2.2,vU.y*.8-uTime*.7+vU.x)).r*.6+texture(uNoise,vec2(vU.x*4.-uTime*3.,vU.y*2.+vU.x*2.)).g*.4;float a=smoothstep(.42,.72,n)*smoothstep(0.,.15,vU.y)*smoothstep(1.,.6,vU.y)*.75;vec3 c=vec3(.80,.86,.92)*(envD(vec3(0.,1.,0.))+uSunCol*.12);oC=vec4(atmos(c,vW)*a,a);}`});
  this.sg=new THREE.SphereGeometry(1,48,24);this.sm=()=>mat({transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uK:{value:0},uA:{value:1}},vs:'out vec3 vW,vN,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec3 vW,vN,vL;uniform float uK,uA;',fs:`void main(){vec3 n=normalize(vN),v=normalize(uCam-vW);float f=pow(1.-abs(dot(n,v)),2.6);float h=smoothstep(.93,1.,sin(vL.y*22.-uTime*7.))*.35;vec3 col=mix(vec3(.18,.62,1.6),.6+.6*cos(6.283*(vL.x*.5+uTime*.9+vec3(0.,.33,.67))),uK);float day=mix(1.,.35,uNight);float a=(f*.9+h*.3+.03)*.8*uA;oC=vec4(col*(f*1.5+h+.05)*day*1.6,a*.45);}`});
  this.sh=new Map();
  this.im=mat({name:'ice',transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,vs:'out vec2 vU;out vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fpre:'in vec2 vU;in vec3 vW;',fs:`void main(){vec2 p=vW.xz;float e=min(min(vU.x,1.-vU.x)*5.,min(vU.y,1.-vU.y)*16.),g=texture(uNoise,p*.11).r,h=texture(uNoise,p*.9).b;float a=smoothstep(.15,.55,e+g-.35);vec2 i=floor(p*1.1),f=fract(p*1.1);float m=9.,m2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));float d=length(o+h22(i+o)-f);if(d<m){m2=m;m=d;}else m2=min(m2,d);}float k=smoothstep(.10,.0,m2-m);vec3 v=normalize(uCam-vW),n=normalize(vec3((g-.5)*.2,1.,(h-.5)*.2));float fr=.06+.94*pow(1.-max(dot(n,v),0.),5.);vec3 c=envS(reflect(-v,n),.05)*fr+vec3(.10,.22,.34)*(.6+.6*g)+vec3(.55,.85,1.1)*k*.5+step(.985,h12(floor(p*9.)))*vec3(1.6);oC=vec4(atmos(c,vW)*a,a*.86);}`});}
 // rows of boxes along the course
 place(rows,sky=[]){duck(0);duck(1);for(const o of this.boxm?[this.boxm]:[])this.scene.remove(o);const n=rows.length*NB+sky.length;this.boxm=new THREE.InstancedMesh(this.bg,this.bm,n);this.boxm.frustumCulled=false;this.boxm.userData.cast=false;this.boxm.renderOrder=40;this.boxm.visible=false;this.scene.add(this.boxm);this.boxes=[];for(const i of rows)for(let k=0;k<NB;k++)this.boxes.push({i,lat:LT[k]*(RD.boxW||RD.sx(i)),off:0,p:RD.P(i,LT[k]*(RD.boxW||RD.sx(i)),1.0),s:0});for(const[q,lat,h]of sky){const i=RD.w(Math.round(q/RD.ds));this.boxes.push({i,lat,off:0,p:RD.P(i,lat,h+.8),s:0,air:1});}}
 start(on){this.on=on;this.rare={};for(const k in RARE)this.rare[k]=this.t+RARE[k][0];for(const o of this.objs)this.scene.remove(o.m);this.objs=[];this.obs.length=0;for(const m of this.sh.values())m.visible=false;if(this.mm)for(const m of this.mm.values())m.visible=false;if(this.boxm)this.boxm.visible=on;for(const b of this.boxes){b.off=0;b.s=1;}let ci=0;for(const c of this.api.act()){c.ix=ci++;c.it=[];c.roul=0;c.spn=0;c.lift=0;c.inv=0;c.shd=0;c.mag=0;c.nav=0;c.oil=0;c.kn=0;c.ss=1;c.mini=0;c.sc=1;c.sig=null;c.halt=0;c.tiny=c.thru=c.icy=0;c.tz=1;c.vy=0;c.vh=0;c.slow=0;c.wait=2+Math.random()*4;c.star=0;}}
 seldom(id){if(RARE[id])this.rare[id]=this.t+RARE[id][1];}
 give(c){if(c.net)return;if(c.it.length>=(this.api.me(c)?2:1))return;const A=this.api.act();const f=(this.api.rank(c)-1)/Math.max(1,A.length-1);const id=pick(f,k=>this.t<(this.rare[k]||0));this.seldom(id);c.it.push(id==='turbo3'?'turbo3:3':id);if(this.api.me(c)){c.roul=.9;}else c.wait=(1.5+Math.random()*5)*(c.iw||1);}
 // one of everything that can turn up in a race, for the loading screen (see ready.js); the shield keeps its program for the next one
 samples(){const g=new THREE.Group(),a=(G,m,cast)=>{const e=new THREE.Mesh(G,m);if(!cast)e.userData.cast=false;g.add(e);};a(this.og,this.oilm);a(this.wg,this.wm);a(this.sg,this.sk||=this.sm());a(this.bq||=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),this.bl);a(mirror(),this.obm);a(bolt(),this.obm);for(const k of['g','y','r'])a(lamp(k),this.obm);a(duck(0),duckM(0),1);a(duck(1),duckM(1),1);a(bowl(),bowlM(),1);a(glove(),gloveM(),1);if(ids().includes('ice'))a(this.sg,this.im);return g;}
 use(c,fwd=0,rm){if(!this.on||!rm&&(!c.it.length||c.spn>0||c.lift>0||(this.api.me(c)&&c.roul>0)))return;const A=this.api,q=rm?rm.id:c.it[0];const[id,n]=q.split(':');const me=A.me(c),r1=rm?!!rm.r1:A.rank(c)===1;if(!rm){if(+n>1)c.it[0]=id+':'+(n-1);else c.it.shift();}
  const ahead=()=>A.act().filter(o=>o!==c&&o.dist>c.dist&&o.fin==null).sort((a,b)=>a.dist-b.dist)[0];
  // who it is meant for: the next car ahead, or for the leader the next one behind
  let t=null,x=0;if(rm){t=A.by?.(rm.y)||null;x=rm.x|0;}else if(AIM.test(id)){const o=A.act().filter(o=>o!==c&&o.fin==null&&(r1?o.dist<c.dist&&o.dist>c.dist-220:o.dist>c.dist&&o.dist<c.dist+(id==='nav'?170:id==='punch'?240:400))).sort((a,b)=>r1?b.dist-a.dist:a.dist-b.dist);t=o[0]||null;
   if(id==='duck')x=this.spot(r1?c.qc.i+3:(t||c).qc.i+Math.round((34+Math.max(8,(t||c).vl)*1.5)/RD.ds));else if(id==='sig'&&t)x=this.spot(t.qc.i+Math.round((26+Math.max(8,t.vl)*1.7)/RD.ds));}
  if(!rm)A.sent?.(c,id,fwd,r1,x,t);else this.seldom(id);
  if(id==='turbo'||id==='turbo3'){c.dB=Math.max(c.dB,1.7);c.dF=11;this.puff(c,[60,24,6]);if(me)A.snd.whoosh?.(1);}
  else if(id==='star'){c.star=c.inv=5.5;if(me){A.snd.whoosh?.(1.2);}}
  else if(id==='mirror'){c.shd=14;if(me)A.snd.beep(1320,.25);}
  else if(id==='duck'){this.put(id,c,x,t);if(me)A.snd.beep(740,.25);}
  else if(id==='sig'){if(!t){if(me)A.note?.('近くに車がいなかった',c);}else if(t.net)this.light(t,x);else this.hitBy(t,id,c,x);if(me)A.snd.beep(880,.25);}
  else if(id==='bolt'){for(const o of A.act())if(o!==c&&o.fin==null){if(o.net){o.mini=7;this.flash(o);}else this.hitBy(o,'bolt',c);}if(me){A.snd.beep(70,.6,.3);A.note?.('みんなミニカーになあれ',c);}}
  else if(id==='bowl'){this.ball(c,!fwd&&r1);if(me){A.snd.beep(110,.5,.25);}}
  else if(id==='punch'){this.jab(c,t,t?r1:0);if(me){A.snd.whoosh?.(1.2);if(!t)A.note?.('近くに車がいなかった',c);}}
  else if(id==='nav'){if(t)this.hitBy(t,'nav',c);else if(me)A.note?.('近くに車がいなかった',c);if(me)A.snd.beep(980,.1);}
  else if(id==='magnet'){c.mag=5;c.magT=ahead();if(me)A.snd.beep(300,.3);}
  else if(id==='oil'){const ds=RD.ds,j=RD.w(Math.round(c.qc.i+(fwd?26+c.vl*1.2:-4.6)/ds)),l=clamp(c.qc.lat,-4.3-RD.Ea[j],4.3+RD.Ea[j]),m=new THREE.Mesh(this.og,this.oilm);m.frustumCulled=false;m.userData.cast=false;m.renderOrder=11;const g=RD.gr[j],b=RD.bk[j];m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-g*RD.tx[j]-b*RD.tz[j],1,-g*RD.tz[j]+b*RD.tx[j]).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(RD.tz[j],RD.tx[j])));this.add({k:'oil',m,own:c,t:0,life:45,hit:new Set,tx:RD.tx[j],tz:RD.tz[j],to:RD.P(j,l,.02),fr:[c.p[0],c.p[1]+1,c.p[2]],fl:fwd?.75:.28,i:j,lat:l,arm:fwd?.75:.6});if(me)A.snd.whoosh?.(.5);}
  else if(id==='wind'){const back=!fwd&&r1;const m=new THREE.Mesh(this.wg,this.wm);m.userData.cast=false;m.frustumCulled=false;m.renderOrder=45;this.add({k:'wind',m,own:c,t:0,life:9,s:c.qc.s,lat:c.qc.lat,v:back?-16:c.vl+20,dir:back?-1:1,n:0,arm:.35,hit:new Set});if(me)A.snd.whoosh?.(1);}
  else if(id==='ice'){const i0=c.qc.i+Math.round((fwd?20+c.vl*.9:-20)/RD.ds),n=Math.round(16/RD.ds),lt=clamp(c.qc.lat,-3.2-RD.Ea[RD.w(i0)],3.2+RD.Ea[RD.w(i0)]),p=[],u=[],ix=[];for(let k=0;k<=n;k++)for(let j=0;j<=4;j++){p.push(...RD.P(RD.w(i0+k),lt+(j/4-.5)*5.6,.03));u.push(j/4,k/n);if(k<n&&j<4){const a=k*5+j;ix.push(a,a+1,a+5,a+1,a+6,a+5);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(u),2));g.setIndex(ix);const m=new THREE.Mesh(g,this.im);m.userData.cast=false;m.frustumCulled=false;m.renderOrder=11;this.add({k:'ice',m,own:c,t:0,life:22,fr:[0,0,0],i:RD.w(i0),n,lat:lt});if(me)A.snd.beep(1320,.3,.12);}
  else if(id==='tiny'){const o=ahead()||A.act().filter(o=>o!==c&&o.dist<c.dist&&o.fin==null).sort((a,b)=>b.dist-a.dist)[0];if(o){this.hitBy(o,'tiny',c);for(let k=0;k<16;k++){const f=k/16;this.api.fx.add([lerp(c.p[0],o.p[0],f),lerp(c.p[1],o.p[1],f)+1.2+Math.sin(f*3.14)*3,lerp(c.p[2],o.p[2],f)],[c.v[0],Math.random(),c.v[2]],.6,.03,0,[26,12,60],1,2,0);}}if(me)A.snd.beep(740,.35,.14);}
  else if(id==='thru'){c.thru=6;if(me){A.snd.beep(523,.4,.12);A.snd.whoosh?.(.6);}}
  if(me)A.used?.(IT[id][0]);}
 add(o){const p=o.fr||RD.P(0,0,0);o.m.position.set(...p);this.scene.add(o.m);this.objs.push(o);}
 hitBy(c,k,by,x){const A=this.api;if(c.net)return;if(c.inv>0){return;}if(c.shd>0){c.shd=0;c.inv=.8;if(A.me(c)){A.snd.beep(1400,.1);A.note?.('カーブミラーではね返した',c);}if(by&&by!==c){if(by.net)A.back?.(c,k,by);else{if(A.me(by))A.note?.('はね返された',by);this.hitBy(by,k,null);}}return;}const me=A.me(c);
  if(k==='oil')c.oil=2.3;
  if(k==='duck'){c.spn=1.15;c.kn=0;c.ss=.45;c.v[0]*=.85;c.v[2]*=.85;c.dB=0;}
  if(k==='bowl'||k==='punch'){c.ss=1;const p=k==='punch',f=p?.35:.5;c.spn=1.15;c.kn=p?1.8:1.0;c.v[0]*=f;c.v[2]*=f;c.dB=0;c.hit=Math.max(c.hit||0,.9);this.burst(c,p);}
  if(k==='sig')this.light(c,x);
  if(k==='bolt'){c.mini=7;this.flash(c);}
  if(k==='nav'){c.nav=3.2;}
  if(k==='wind'){if(c.lift>0)return;c.lift=1.5;}
  
  
  if(k==='tiny'){c.tiny=5.5;}
  if(c.dr){c.dr=0;}A.struck?.(c,k,by);
  if(me){A.note?.({oil:'オイル　曲がれない',bowl:'ストライク！　はね飛ばされた',punch:'パンチをくらった',duck:'カルガモの親子でスリップ',sig:'この先、あなただけ赤信号',bolt:'かみなり　ミニカーになった',nav:'カーナビ誤案内　ハンドルが逆',wind:'つむじ風に巻きこまれた',tiny:'小さくなった！'}[k],c);A.snd.beep(170,.35,.2);}if(by&&by!==c&&A.me(by)&&k!=='bolt')A.note?.((me?'相手':c.c.name)+'に命中',by);}
 // a place on the road to put something: never in the air over a jump
 spot(i){for(const g of RD.gaps||[])for(const j of[i,i+RD.M,i-RD.M])if(j>g.a-16&&j<g.b+10)i+=g.b+12-j;for(let k=0;k<60&&RD.keep&&RD.keep(RD.w(i));k++)i++;return RD.w(i);}
 put(k,c,i,tg){const A=this.api,g=new THREE.Group(),sh=(w,l)=>{const m=new THREE.Mesh(this.bq||=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),this.bl);m.scale.set(l,1,w);m.position.y=.03;m.renderOrder=10;m.userData.cast=false;return m;};const wd=4.8+RD.Ea[i];
  const o={k,m:g,own:c,tg,t:0,s:i*RD.ds,n:new Map,sd:i%2?1:-1,fr:RD.P(i,0,0)};
  {o.w=wd+1;o.life=(2*o.w+8)/2.1;o.ds=[];for(let j=0;j<8;j++){const d=new THREE.Group(),b=new THREE.Mesh(duck(j?0:1),duckM(j?0:1));d.add(b,sh(j?.5:.9,j?.6:1.1));g.add(d);o.ds.push({g:d,b,up:0});}o.q={s:o.s,lat:0};o.v=0;}
  o.ob={qc:o.q,vl:0,item:1};this.obs.push(o.ob);this.add(o);}
 // sparks and a thud where it lands
 burst(c,p){const A=this.api;for(let i=0;i<26;i++){const a=Math.random()*6.283,r=5+Math.random()*7;A.fx.add([c.p[0],c.p[1]+.9,c.p[2]],[c.v[0]+Math.cos(a)*r,2+Math.random()*6,c.v[2]+Math.sin(a)*r],.55,.035,0,i%3?[30,20,5]:[26,26,24],1,2,9.8);}if(A.me(c)){A.snd.beep(p?90:130,.28,.35);if(!p)for(let i=0;i<3;i++)setTimeout(()=>A.snd.beep(900-i*170,.06,.15),40+i*55);}}
 // a bowling ball rolls straight on, and a boxing glove flies after one car: both hit at once and hard
 ball(c,back){const m=new THREE.Group(),b=new THREE.Mesh(bowl(),bowlM()),h=new THREE.Mesh(this.bq||=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),this.bl);b.frustumCulled=false;b.position.y=.95;h.scale.set(2.1,1,2.1);h.position.y=.03;h.renderOrder=10;h.userData.cast=false;m.add(b,h);this.add({k:'bowl',m,b,own:c,t:0,life:6,s:c.qc.s+(back?-4:4),lat:c.qc.lat,v:back?-14:Math.max(24,c.vl+22),n:0,hit:new Set,fr:c.p.slice()});}
 jab(c,t,back){const m=new THREE.Mesh(glove(),gloveM());m.frustumCulled=false;this.add({k:'punch',m,own:c,tg:t,t:0,life:t?7:1.6,s:c.qc.s+(back?-3:3),lat:c.qc.lat,y:c.p[1]-this.at(c.qc.s,c.qc.lat)[1]+.9,back,fr:c.p.slice()});}
 at(s,lat,h=0){const j=s/RD.ds,q=Math.floor(j),f=j-q,a=RD.P(q,lat,h),b=RD.P(q+1,lat,h);return[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f),Math.atan2(b[2]-a[2],b[0]-a[0])];}
 roll(o,dt,cs){o.s+=o.v*dt;const e=3.9+RD.Ea[RD.w(Math.round(o.s/RD.ds))];o.lat=clamp(o.lat,-e,e);const p=this.at(o.s,o.lat);o.m.position.set(p[0],p[1],p[2]);o.m.rotation.y=-p[3];o.b.rotation.z-=o.v*dt/.95;let dead=0;
  for(const c of cs){if(c===o.own&&o.t<2.5||o.hit.has(c)||c.star>0)continue;const dx=c.p[0]-p[0],dz=c.p[2]-p[2],ca=Math.cos(p[3]),sa=Math.sin(p[3]);if(Math.abs(dx*ca+dz*sa)>2.9||Math.abs(dz*ca-dx*sa)>1.75||Math.abs(c.p[1]-p[1])>1.6)continue;o.hit.add(c);this.hitBy(c,'bowl',o.own);if(++o.n>=5)dead=1;}return dead;}
 fist(o,dt){const A=this.api,t=o.tg;let v=o.back?-26:Math.max(40,(o.own.vl||0)+30),d=99;if(t){if(t.fin!=null)return 1;d=t.qc.s-o.s;d-=Math.round(d/RD.L)*RD.L;if(o.back?d>4:d<-4)return 1;v=o.back?Math.min(-18,(t.vl||0)-34):(t.vl||0)+lerp(26,34,clamp(d/60,0,1));const q=clamp(Math.abs(d)/120,0,1);{const r=(t.fly?22:5.5)*dt;o.lat+=clamp(t.qc.lat-o.lat,-r,r);}const w=t.p[1]-this.at(t.qc.s,t.qc.lat)[1]+.8;o.y+=(w-o.y)*Math.min(1,dt*(3+8*(1-q)));
   if(!o.wn&&Math.abs(d)<45&&A.me(t)&&!t.net){o.wn=1;A.note?.('パンチが来る　よけろ！',t);A.snd.beep(1200,.08);setTimeout(()=>A.snd.beep(1200,.08),120);}}
  o.s+=v*dt;const p=this.at(o.s,o.lat);o.m.position.set(p[0],p[1]+o.y,p[2]);o.m.rotation.set(Math.sin(o.t*9)*.12,-p[3]+(o.back?Math.PI:0),0,'YXZ');if(Math.random()<dt*40)A.fx.add([p[0],p[1]+o.y,p[2]],[0,.6,0],.35,.05,.5,[.9,.85,.8],.25);
  if(t&&Math.abs(d)<2.6+Math.abs(v-(t.vl||0))*dt&&o.t>.15){if(Math.abs(t.qc.lat-o.lat)<1.9){if(t.net)this.burst(t,1);else this.hitBy(t,'punch',o.own);}else if(A.me(t)&&!t.net)A.note?.('パンチをかわした！',t);return 1;}return 0;}
 // a traffic light for one car only. It brakes by itself, waits at the line, and is away on green; the others drive straight on
 light(c,i){if(i==null)return;const old=c.sig;if(old)old.t=99;const g=new THREE.Group(),L=['g','y','r'].map(k=>{const m=new THREE.Mesh(lamp(k),this.obm);m.userData.cast=false;g.add(m);return m;});const b=new THREE.Mesh(signal(4.9+RD.Ea[i]),this.obm);b.userData.cast=false;g.add(b);g.rotation.y=-Math.atan2(RD.tz[i],RD.tx[i]);const o={k:'sig',m:g,L,c,t:0,w:0,life:16,s:i*RD.ds,st:1,fr:RD.P(i,0,0)};c.sig=o;this.add(o);}
 wait(o,dt){const c=o.c,A=this.api,me=!c.net&&A.me(c);let d=o.s-3.2-c.qc.s;d-=Math.round(d/RD.L)*RD.L;if(o.st===1&&(o.t>.8||d<40))o.st=2;
  if(c.net){if(o.t>7)o.st=0;}else if(o.st){if(c.star>0||c.fin!=null||d<-5)o.st=0;else if(!c.fly&&d<140){const v=Math.hypot(c.v[0],c.v[2]),mx=Math.sqrt(2*17*Math.max(0,d-.3));if(v>mx){const f=mx/v;c.v[0]*=f;c.v[2]*=f;c.dr=0;c.dB=0;c.brk=1;if(me&&!o.sq){o.sq=1;A.snd.beep(240,.3,.12);}}if(d<1.2){c.halt=.3;o.w+=dt;c.in.th=0;if(o.w>1.7){o.st=0;if(me){A.note?.('青信号',c);A.snd.beep(1046,.3);}}}}}
  if(!o.st&&!o.off){o.off=1;o.life=Math.min(o.life,o.t+2.2);if(c.sig===o)c.sig=null;}o.L.forEach((m,k)=>m.visible=k===o.st);}
 // lightning: a bolt on the roof and the car is a toy for a while
 flash(c){const m=new THREE.Mesh(bolt(),this.obm);m.userData.cast=false;m.frustumCulled=false;this.add({k:'bolt',m,c,t:0,life:.38,fr:c.p.slice()});for(let i=0;i<10;i++)this.api.fx.add([c.p[0],c.p[1]+.8,c.p[2]],[c.v[0]+(Math.random()-.5)*9,2+Math.random()*4,c.v[2]+(Math.random()-.5)*9],.5,.03,0,[30,26,8],1,2,6);}
 // ducks: everybody waits until the family is across
 folk(o,dt,cs){const A=this.api,fx=A.fx,at=(s,lat,h=0)=>{const j=s/RD.ds,q=Math.floor(j),f=j-q,a=RD.P(q,lat,h),b=RD.P(q+1,lat,h);return[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];},gap=c=>{let d=c.qc.s-o.s;return d-Math.round(d/RD.L)*RD.L;},i=RD.w(Math.round(o.s/RD.ds)),yaw=Math.atan2(RD.tz[i],RD.tx[i]);
  {let mid=0;o.m.position.set(0,0,0);o.ds.forEach((d,j)=>{const lat=o.sd*(-o.w+2.1*o.t-j*(j?.85:0)-(j?.45:0));d.lat=lat;if(j===2)mid=lat;d.up=Math.max(0,d.up-dt);const u=d.up/.9,h=d.up>0?4*u*(1-u)*1.7:Math.abs(Math.sin(o.t*9+j*1.3))*.06,p=at(o.s,lat);d.g.position.set(...p);d.b.position.y=h;d.g.rotation.y=-(yaw+o.sd*Math.PI/2)+Math.sin(o.t*9+j)*.14;d.g.visible=lat*o.sd>-o.w&&lat*o.sd<o.w;});o.q.lat=mid;
   // in the way like anything else on the road: who touches the row slips, and the birds in front of the car flutter aside just in time
   for(const c of cs){if(c.fly||c===o.own&&o.t<2||c.star>0||o.n.has(c)||Math.abs(c.p[1]-o.fr[1])>2)continue;const d=gap(c);if(d>1.6||d<-2.7-c.vl*.03)continue;let n=0;for(const e of o.ds)if(e.g.visible&&!e.up&&Math.abs(e.lat-c.qc.lat)<1.15)n++;if(!n)continue;
    o.n.set(c,1);for(const e of o.ds)if(Math.abs(e.lat-c.qc.lat)<1.9)e.up=.9;if(!c.net){this.hitBy(c,'duck',o.own);if(A.me(c)){A.snd.beep(620,.08);setTimeout(()=>A.snd.beep(520,.1),110);}}}}}
 puff(c,col){const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw);for(let i=0;i<10;i++)this.api.fx.add([c.p[0]-cy*2+sy*(i%2?.45:-.45),c.p[1]+.3,c.p[2]-sy*2-cy*(i%2?.45:-.45)],[c.v[0]*.6-cy*4*Math.random(),Math.random(),c.v[2]*.6-sy*4*Math.random()],.25+Math.random()*.25,.02,0,col,1,2,0);}
 step(dt){this.t+=dt;const A=this.api,cs=A.act(),fx=A.fx;if(this.boxm&&this.on){const m=new THREE.Matrix4,e=new THREE.Euler(),q=new THREE.Quaternion(),v=new THREE.Vector3,s=new THREE.Vector3;for(let i=0;i<this.boxes.length;i++){const b=this.boxes[i];if(b.off>0)b.off-=dt;b.s+=((b.off>0?0:1)-b.s)*Math.min(1,dt*(b.off>0?20:6));e.set(.35,this.t*1.3+i,.2);q.setFromEuler(e);const k=Math.max(.001,b.s)*(b.air?3.3:1);this.boxm.setMatrixAt(i,m.compose(v.set(b.p[0],b.p[1]+Math.sin(this.t*2+i)*.08,b.p[2]),q,s.set(k,k,k)));}this.boxm.instanceMatrix.needsUpdate=true;}
  if(!this.on)return;
  for(const c of cs){ // timers and what they do to the car
   if(c.roul>0)c.roul-=dt;const ny=c.vy,nh=c.vh;c.vy=c.fly?ny||0:0;c.vh=0;c.slT=Math.max(0,(c.slT||0)-dt);let sl=c.slT>0?2.2:(c.mini>0?.10:0);const me=A.me(c);c.sc=(c.sc||1)+((c.mini>0?.42:1)-(c.sc||1))*Math.min(1,dt*7);if(c.mini>0&&c.star>0)c.mini=0;if(c.oil>0){c.vy=Math.sin((2.3-c.oil)*5.5)*.5*Math.min(1,c.oil);if(c.arc!==2)c.in.st*=.85;c.dr=0;for(let i=0;i<4;i++)c.slip[i]=1.5;}
   if(c.spn>0){c.spn-=dt;const u=clamp(1-c.spn/1.15,0,1);c.vy=6.2832*2*(1-(1-u)*(1-u))*(c.ix%2?1:-1);sl=c.ss||1;c.vh=Math.sin(Math.min(1,u*1.5)*Math.PI)*(c.kn||0);if(c.spn<=0){c.spn=0;c.kn=0;c.vy=0;c.vh=0;c.inv=Math.max(c.inv||0,1.6);}c.in.th=0;c.in.hb=0;for(let i=0;i<4;i++)c.slip[i]=1.8;}
   if(c.lift>0){c.lift-=dt;const u=clamp(1-c.lift/1.5,0,1);c.vh=Math.sin(u*Math.PI)*2.0;c.vy=6.2832*3*u;sl=1.15;c.in.th=0;c.in.hb=0;}
   if(c.tiny>0)sl=Math.max(sl,c.vl>12?.16:0);if(c.thru>0)c.inv=Math.max(c.inv||0,.1);c.tz+=((c.tiny>0?.42:1)-c.tz)*Math.min(1,dt*7);if(c.icy>0){c.vy+=.28*Math.sin(this.t*7+c.ix);sl=Math.max(sl,.30);}c.slow=sl;for(const k of['inv','shd','star','mag','nav','oil','mini','halt','tiny','thru','icy'])if(c[k]>0)c[k]=Math.max(0,c[k]-dt);
   if(c.star>0){c.dB=Math.max(c.dB,.1);c.dF=8.5;if(Math.random()<dt*40){const h=this.t*6;fx.add([c.p[0]+(Math.random()-.5)*2,c.p[1]+.3+Math.random(),c.p[2]+(Math.random()-.5)*2],[c.v[0]*.5,1,c.v[2]*.5],.5,.02,0,[8+8*Math.cos(h),8+8*Math.cos(h+2.1),8+8*Math.cos(h+4.2)],1,2,0);}}
   if(c.mag>0){const o=c.magT;if(!o||o.dist-c.dist<6||o.dist-c.dist>400)c.mag=0;else{c.dB=Math.max(c.dB,.1);c.dF=10;if(Math.random()<dt*50){const f=Math.random();const d=Math.min(1,18/(o.dist-c.dist));fx.add([lerp(c.p[0],o.p[0],f*d),lerp(c.p[1],o.p[1],f*d)+.5,lerp(c.p[2],o.p[2],f*d)],[(o.p[0]-c.p[0])*.5+c.v[0],Math.random(),(o.p[2]-c.p[2])*.5+c.v[2]],.3,.018,0,[6,18,60],1,2,0);}}}
   
   if(!me&&c.nav>0)c.in.st=clamp(c.in.st+Math.sin(this.t*3.1+c.ix)*.5,-1,1);if(c.nav>0&&Math.random()<dt*12)fx.add([c.p[0],c.p[1]+1.8,c.p[2]],[c.v[0]+(Math.random()-.5)*3,1.5,c.v[2]+(Math.random()-.5)*3],.45,.03,0,[4,26,40],1,2,0);
   if(c.net){c.vy=ny;c.vh=nh;}
   // pick up
   for(const b of this.boxes){if(b.off>0)continue;let d=b.i-c.qc.i;if(d>4||d<-4||!b.air&&Math.abs(d)>3)continue;const dx=b.p[0]-c.p[0],dz=b.p[2]-c.p[2],dy=b.air?b.p[1]-c.p[1]-.7:0;if(dx*dx+dz*dz+dy*dy<(b.air?30:3.1)){b.off=2.2;this.give(c);if(me)A.snd.beep(880,.12);for(let k=0;k<12;k++)fx.add(b.p.slice(),[c.v[0]*.7+(Math.random()-.5)*7,Math.random()*4,c.v[2]*.7+(Math.random()-.5)*7],.5,.02,0,[40,8,6],1,2,9.8);}}
   // rivals decide
   if(!me&&!c.net&&c.it.length&&!c.hold&&c.fin==null){c.wait-=dt;if(c.wait<=0){const id=c.it[0].split(':')[0];const near=(a,b)=>cs.some(o=>{const d=o.dist-c.dist;return o!==c&&d>a&&d<b;});let ok=1;if(id==='oil')ok=near(-45,-6);else if(AIM.test(id))ok=A.rank(c)===1?near(-120,-12):near(6,160);if(id==='bowl')ok=A.rank(c)===1?cs.some(o=>{const d=o.dist-c.dist;return o!==c&&d>-60&&d<-8&&Math.abs(o.qc.lat-c.qc.lat)<1.6;}):cs.some(o=>{const d=o.dist-c.dist;return o!==c&&d>7&&d<70&&Math.abs(o.qc.lat-c.qc.lat)<1.6;});else if(/turbo|star/.test(id))ok=Math.abs(RD.k[RD.w(c.qc.i+12)])<.012;else if(id==='magnet')ok=near(10,160);else if(id==='wind')ok=near(8,90)||A.rank(c)===1;else if(id==='ice')ok=near(-70,-22);else if(id==='tiny')ok=near(6,200);if(ok||c.wait<-8){this.use(c);c.wait=(1.2+Math.random()*2)*(c.iw||1);}}}
   // barrier
   const want=c.star>0;let m=this.sh.get(c);if(want&&!m){m=new THREE.Mesh(this.sg,this.sm());m.userData.cast=false;m.frustumCulled=false;m.renderOrder=60;m.scale.set(2.5,1.15,1.32);m.material.uniforms.uA.value=A.me(c)?.45:1;this.scene.add(m);this.sh.set(c,m);}if(m){m.visible=want&&!(A.inside&&me);if(want){m.position.set(c.p[0],c.p[1]+.62+c.vh,c.p[2]);m.rotation.y=-c.yaw;m.material.uniforms.uK.value=1;}}
   {const M=this.mm||=new Map,w=c.shd>0;let m=M.get(c);if(w&&!m){m=new THREE.Mesh(mirror(),this.obm);m.userData.cast=false;m.scale.setScalar(.6);this.scene.add(m);M.set(c,m);}if(m){m.visible=w&&!(A.inside&&me);if(w){const a=Math.cos(c.yaw),b=Math.sin(c.yaw);m.position.set(c.p[0]-a*.5-b*.42,c.p[1]+1.38*c.sc+c.vh,c.p[2]-b*.5+a*.42);m.rotation.y=-c.yaw+Math.sin(this.t*3)*.12;}}}
  }
  for(let i=this.objs.length-1;i>=0;i--){const o=this.objs[i];o.t+=dt;let dead=o.t>o.life;
   if(o.ob){if(!dead){this.folk(o,dt,cs);dead=o.t>o.life;}if(dead)this.obs.splice(this.obs.indexOf(o.ob),1);}else
   if(o.k==='wind'){o.s+=o.v*dt;const j=o.s/RD.ds,q=Math.floor(j),f=j-q;const a=RD.P(q,o.lat,0),b=RD.P(q+1,o.lat,0);o.m.position.set(lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f));if(Math.random()<dt*60)fx.add([o.m.position.x+(Math.random()-.5)*2,o.m.position.y+.1,o.m.position.z+(Math.random()-.5)*2],[(Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5],.8,.2,1.3,[.6,.55,.45],.2);
    let bd=70,tg=null;for(const c of cs){if(c===o.own&&o.t<3)continue;if(o.hit.has(c))continue;const d=(c.dist-(o.own.dist))*0+Math.hypot(c.p[0]-o.m.position.x,c.p[2]-o.m.position.z);if(d<2.6&&o.t>o.arm){o.hit.add(c);this.hitBy(c,'wind',o.own);if(++o.n>=3)dead=1;}else if(d<bd){bd=d;tg=c;}}if(tg)o.lat+=clamp(tg.qc.lat-o.lat,-3.2*dt,3.2*dt);}
   else if(o.k==='ice'){if(o.t<.1)o.m.position.set(0,0,0);if(o.t>o.life-1)o.m.position.y=-.5*(o.t-o.life+1);else for(const c of cs){if(c.net||c.fly||c.lift>0)continue;const d=c.qc.i-o.i;if(d>=0&&d<=o.n&&Math.abs(c.qc.lat-o.lat)<3.1){if(c===o.own){c.dB=Math.max(c.dB,.3);c.dF=8;}else if(!(c.icy>.5)&&!(c.inv>0)){if(c.shd>0){this.hitBy(c,'spin',o.own);continue;}if(!(c.icy>0)){if(A.me(c)){A.note?.('すべる！',c);A.snd.beep(1500,.2,.1);}if(A.me(o.own))A.note?.(c.c.name+'に命中',o.own);}c.icy=.9;if(c.dr)c.dr=0;}}}}
   else if(o.k==='bowl'){if(this.roll(o,dt,cs))dead=1;}
   else if(o.k==='punch'){if(this.fist(o,dt))dead=1;}
   else if(o.k==='sig')this.wait(o,dt);
   else if(o.k==='bolt'){o.m.position.set(...o.c.p);o.m.rotation.y=(o.t*26|0)*2.1;}
   else{const u=clamp(o.t/o.fl,0,1);o.m.position.set(lerp(o.fr[0],o.to[0],u),lerp(o.fr[1],o.to[1],u)+Math.sin(u*Math.PI)*(o.fl>.5?2.6:.4),lerp(o.fr[2],o.to[2],u));{const z=.25+.75*u;o.m.scale.set(z*2.5,1,z*1.2);}
    if(o.t>o.arm)for(const c of cs){if(c===o.own&&o.t<1.6||o.hit.has(c))continue;const dx=c.p[0]-o.to[0],dz=c.p[2]-o.to[2];if(Math.abs(dx*o.tx+dz*o.tz)<3.6&&Math.abs(dz*o.tx-dx*o.tz)<1.9&&Math.abs(c.p[1]-o.to[1])<2&&!(c.lift>0)){o.hit.add(c);this.hitBy(c,'oil',o.own);if(o.hit.size>2)dead=1;}}}
   if(dead){this.scene.remove(o.m);this.objs.splice(i,1);}}}
}
// ---- icons, drawn so they match the rest of the display
export function icon(x,id,cx,cy,s){x.save();x.translate(cx,cy);x.scale(s/24,s/24);x.lineCap=x.lineJoin='round';const P=(d,f,st,w=2)=>{const p=new Path2D(d);if(f){x.fillStyle=f;x.fill(p);}if(st){x.strokeStyle=st;x.lineWidth=w;x.stroke(p);}};const W='#f3f1ea';
 if(id==='turbo'||id==='turbo3'){P('M-9-8L0 0L-9 8M1-8L10 0L1 8',0,'#ff7a2a',4);}
 else if(id==='star'){P('M0-11L3.2-3.6L11-3L5 2.2L7 10L0 5.8L-7 10L-5 2.2L-11-3L-3.2-3.6Z','#ffd34a','#fff3c0',1.2);}
 else if(id==='magnet'){P('M-9-8V1A9 9 0 0 0 9 1V-8H3.5V1A3.5 3.5 0 0 1-3.5 1V-8Z','#d8232a');P('M-9-8h5.5v4H-9ZM3.5-8H9v4H3.5Z',W);}
 else if(id==='mirror'){P('M0 2V11',0,'#ff7a1a',3);P('M0-11A7.5 7.5 0 1 1 0 4A7.5 7.5 0 1 1 0-11Z','#bcd6e6','#ff7a1a',2.6);P('M-4-4.5A4.6 4.6 0 0 1 0-8',0,W,1.6);}
 else if(id==='duck'){P('M-2-3C-2-9 6-10 7-5L11-3.6L7-2.4C7 1 9 1 8 4C6.5 8-7 8-9 3L-10.5-1C-7 1-3 1-2-3Z','#8a6134','#f3e2c2',1.2);P('M7-5L11.4-3.6L7-2.2Z','#ffb81a');P('M4.4-5.6h.1',0,'#15100a',2.2);P('M-3 7V10.5M3 7V10.5',0,'#ffb81a',1.8);}
 else if(id==='sig'){P('M0 2V11M-11-3',0,'#c9ccd0',2.6);P('M-11-7.5Q-11-9 -9.5-9H9.5Q11-9 11-7.5V1.5Q11 3 9.5 3H-9.5Q-11 3-11 1.5Z','#1d2024',W,1.4);P('M-6.6-5.9A2.9 2.9 0 1 1-6.6-.1A2.9 2.9 0 1 1-6.6-5.9Z','#1f5a4c');P('M0-5.9A2.9 2.9 0 1 1 0-.1A2.9 2.9 0 1 1 0-5.9Z','#6a5312');P('M6.6-5.9A2.9 2.9 0 1 1 6.6-.1A2.9 2.9 0 1 1 6.6-5.9Z','#ff3a28');}
 else if(id==='bolt'){P('M3-11.5L-7.5 1.5H-1L-3.5 11.5L7.5-2.5H1Z','#ffd834','#fff6c8',1.4);}
 else if(id==='bowl'){P('M0-11A11 11 0 1 1 0 11A11 11 0 1 1 0-11Z','#1c2c78','#8fb0ff',1.4);P('M-8-3Q-3-8 3-5Q8-2 5 3',0,'#4f78e0',2.2);P('M-1.5-5.5h.1M3.2-5h.1M1-.6h.1',0,'#070912',4);}
 else if(id==='punch'){P('M-10-3H-6V7H-10Z',W);P('M-6-4C-5-10 2-11 6-9C11-7.500 11 3 8 6C5 9-3 8-6 7Z','#e02a22','#ffc9bd',1.3);P('M-3 4C0 6.500 5 5 5 1.500C5-1-1-1-3 0',0,'#8e120e',2);}
 else if(id==='nav'){P('M-10-8H10V7H-10Z','#14324a',W,1.8);P('M5 4V-1C5-5-3-5-3-1V1',0,'#48d0ff',2.6);P('M-6.8 0L-3 4.6L.8 0Z','#48d0ff');P('M-4 10.5H4',0,W,2);}
 else if(id==='oil'){P('M0-11C4-4 8 0 8 4.5A8 8 0 0 1-8 4.5C-8 0-4-4 0-11Z','#17181c','#b9b4c8',1.6);P('M-4 5A4.5 4.5 0 0 0 0 8.6',0,'#c58be8',2);}
 else if(id==='wind'){P('M-10-8H8M-8-3.5H6M-5 1H4M-3 5.5H3M-1 10H1',0,'#cfe6f2',3);}
 else if(id==='ice'){P('M-5-11H5L10 11H-10Z','rgba(120,205,255,.55)','#dff4ff',1.8);P('M-3-4L2 0L-2 4L4 8M2 0L5-3',0,'#ffffff',1.5);}
 else if(id==='tiny'){P('M-10 5V0L-7-1L-4-6H4L7-1L10 0V5Z','rgba(190,150,255,.45)','#e6d8ff',1.4);P('M-3 9V7L-2 6.6L-1 5H1L2 6.6L3 7V9Z','#ffd34a');P('M-11-10L-6-6M11-10L6-6',0,'#ffd34a',2);}
 else if(id==='thru'){x.setLineDash([3,2.6]);P('M-10 6V1L-7 0L-4-6H4L7 0L10 1V6Z','rgba(150,230,255,.20)','#bff0ff',2);x.setLineDash([]);P('M-12-9L-9-9M9-9L12-9M0-12L0-10',0,'#fff',2);}
 x.restore();}
