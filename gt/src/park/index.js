// 駐車ゲームの本物の3D（真上から）。window.PARKGL.render() を毎コマ呼ぶ。用意ができるまで・使えないときは false を返し、これまでの絵のままにする
import {THREE,U,Q,Sky,PR,loadTex,decalMat,D} from './gfx.js';import {loadCar,CarModel,carUni,dropCar} from '../car.js';import {lodDrop} from '../lod.js';
import {dress} from './stages.js';import {lin} from './world.js';import {rng} from '../core.js';import {Kit} from '../kit.js';import {kitMat,M} from './gfx.js';
const V3=THREE.Vector3;const BASE=(window.PARKGL_BASE||'touring/')+'assets/';
// 自分の車
const ME={picc:'mini',van:'every_p',rover:'rover_p',sedan:'crown_p',vell:'vell_p',bus:'bus_p'};
const LK={fit:'fit',axela:'axela_p',alphard:'alphard_p'};
// となりの車：[長さ,幅]（実車）
const PK={hustler:[3.395,1.475],nbox:[3.395,1.475],carry:[3.395,1.475],every:[3.395,1.475],jimny:[3.395,1.475],n500:[2.97,1.32],passo:[3.65,1.665],roadster:[3.955,1.675],fit:[3.995,1.695],beetle:[4.07,1.54],ae86:[4.2,1.625],axela:[4.46,1.795],gtr:[4.54,1.755],harrier:[4.74,1.855],crown:[4.91,1.8],vell:[4.995,1.85],alphard:[4.995,1.85],bus_p:[10.43,2.485]};
const COL=[0xeeeeea,0xeeeeea,0xe6e4dc,0x15161a,0x1a1b20,0x8f9296,0xb4b7bb,0x5a5d62,0x1f2b44,0x7c1418,0xa8977c,0x3a4a5e];const OWN={hustler:[0xf08a1e,0x8fc4d8,0xf2f1ec],carry:[0xeeeeea],every:[0xeeeeea,0xb4b7bb,0x15161a],jimny:[0x3b4a33,0xd8ccae,0x6f7276,0xf0f0ec],n500:[0xecd98c,0xb3201f,0x8fb4cf,0xece8dc],beetle:[0x8fb3cf,0xe8dfc4,0xa8221e,0x9cc7a6],ae86:[0xf2f2ee,0xb9bcc0,0xf2f2ee,0x8e1218],roadster:[0x173d2b,0x9a1018,0xeeeee8,0x1d4a8c],passo:[0x24402f,0xeeeeea,0xb4b7bb,0x7c1418],nbox:[0xeeeeea,0x15161a,0xa8977c,0x8fb0bd],crown:[0xeeeeea,0x15161a,0xb4b7bb],vell:[0x15161a,0xeeeeea],alphard:[0xefeee9,0x121316],bus_p:null};
const FP=/[?&]fps/.test(location.search);const paint=h=>lin(h).map(v=>v*.88);
const fitK=(n,L,W)=>{const[l,w]=PK[n];return Math.min(1.05,(L+.04)/l,(W+.05)/w);};
function pool(L,W,seed){const r=rng(seed);const c=Object.keys(PK).map(n=>{const k=fitK(n,L,W);return[n,k<.915?99:Math.abs(L-PK[n][0]*k)+.8*Math.abs(W-PK[n][1]*k)+r()*.12];}).filter(a=>a[1]<99).sort((a,b)=>a[1]-b[1]);const g=c.filter(a=>a[1]<Math.max(.5,c[0][1]+.25));return(g.length?g:c).slice(0,Q.mobile?3:5).map(a=>a[0]);}
// バスの屋根：帯・点検口・冷房のファン・継ぎ目（真上から見えるのは屋根だけなので足す）
function busTop(id){const k=new Kit,w=[.58,.57,.54],g=[.03,.20,.075],q=[0,.5,0,0],d=[.10,.10,.105];k.frame([0,0,0],0);for(const s of[-1,1]){k.box(-.1,2.972,s*1.02,4.95,.012,.10,g,q);k.box(-.1,2.985,s*.62,4.85,.012,.018,[.40,.40,.38],q);}for(let i=0;i<9;i++)k.box(-4.6+i*1.12,2.972,0,.008,.012,.92,[.36,.36,.35],q);for(const x of[-3.55,3.05]){k.box(x,3.0,0,.40,.045,.36,w,q);k.box(x,3.05,0,.33,.012,.29,[.42,.42,.41],q);k.box(x+.44,2.99,0,.03,.03,.16,d,q);}
 k.box(4.45,3.0,0,.16,.05,.10,d,[0,.4,0,0]);k.cyl([3.9,2.96,.5],[3.9,3.28,.5],.012,.012,d,q,6);for(const x of[-.85,0,.85])for(const s of[-.42,.42]){k.cyl([x,3.02,s],[x,3.085,s],.30,.30,[.045,.045,.05],q,28);k.cyl([x,3.085,s],[x,3.10,s],.07,.07,[.45,.45,.44],q,14);for(let i=0;i<8;i++){const t=i*.785;k.cyl([x,3.092,s],[x+Math.cos(t)*.31,3.092,s+Math.sin(t)*.31],.008,.008,[.40,.40,.39],q,4,0);}}k.box(1.35,3.06,0,.12,.025,.7,[.30,.30,.30],[0,.5,M.GRILL,0]);
 const m=kitMat(1);m.uniforms={...m.uniforms,uKid:{value:id}};if(m.userData.depth)m.userData.depth.uniforms=m.uniforms;const e=new THREE.Mesh(k.geo(),m);e.renderOrder=5;e.userData.depth=m.userData.depth;return e;}
class Eng{
 constructor(cv){this.cv=cv;this.dead=false;this.key='';this.frames=0;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;this.ok=null;});this.boot=this.init().catch(e=>{console.error('PARKGL',e);this.dead=true;});}
 async init(){this.r=new PR(this.cv);await loadTex(BASE);this.sky=new Sky(this.r.R);carUni.uCarEnv.value=U.uEnv.value;U.uWind.value.set(0,.35,0);U.uAmb.value=1.55;U.uAmbT.value.set(1.06,.97,.92);U.uFogD.value.set(0,0,40,0);U.uCloudShAmt&&(U.uCloudShAmt.value=0);this.cam=new THREE.PerspectiveCamera(30,1,20,120);this.cam.up.set(0,0,-1);this.booted=true;}
 // 場面を用意する（車の形の読みこみを待つ）
 async stage(o,key){await this.boot;if(this.dead||this.key!==key)return;const flip=!!o.st.flipped,st=flip?o.raw:o.st;const W=dress(st,o.car,flip,o.view.w/o.view.h);const L=W.cars.filter(c=>c.L);
  const me=LK[o.look]&&!o.car.big?o.look:null,nm=ME[o.car.id]||'mini';const P=new Map;for(const c of L){const k=c.L.toFixed(1)+c.W.toFixed(1);if(!P.has(k))P.set(k,pool(c.L,c.W,st.id*13+P.size));c.n=P.get(k)[Math.floor(c.s*P.get(k).length*.999)];}
  // 隣り合う車が同じにならないように
  const srt=L.slice().sort((a,b)=>a.y-b.y||a.x-b.x);for(let i=1;i<srt.length;i++){const p=P.get(srt[i].L.toFixed(1)+srt[i].W.toFixed(1));if(srt[i].n===srt[i-1].n&&p.length>1)srt[i].n=p[(p.indexOf(srt[i].n)+1)%p.length];}
  {let q=-1;for(const c of srt){const a=OWN[c.n]===undefined?COL:OWN[c.n];if(!a)continue;let i=Math.floor(c.c*a.length*.999);if(a[i]===q&&a.length>1)i=(i+1)%a.length;q=c.h=a[i];}}const names=[...new Set(L.map(c=>c.n))].filter(n=>n!==nm);const defs=Object.fromEntries(await Promise.all([nm,...names].map(async n=>[n,await loadCar(BASE,n)])));if(this.dead||this.key!==key){W.dispose();return;}
  if(defs.bus_p&&!defs.bus_p.dim){const d=defs.bus_p;d.dim=1;for(const c of d.mc)if(c.w===1){}d.h.mats.forEach((m,i)=>{if(m&&/Paint/.test(m.n))for(const k of['x','y','z'])d.mc[i][k]*=.66;});}const S=new THREE.Scene;S.add(W.grp);const r=this.r;const own=[];
  for(const c of L){const d=defs[c.n],k=fitK(c.n,c.L,c.W);const m=new CarModel(d,0,c.h&&paint(c.h));lodDrop(m);own.push(m);const b=bb(d);m.envK.value=0;m.gy.value=0;m.dirt.value=.12+.25*c.s;const l=new V3(-b[0]*k,-d.h.ground*k,0).applyAxisAngle(new V3(0,1,0),c.a);m.grp.position.set(c.x+l.x,l.y,-c.y+l.z);m.grp.rotation.y=c.a;m.grp.scale.setScalar(k);this.lv(m,Q.mobile?2:1);if(c.n==='bus_p')m.grp.add(busTop(0));S.add(m.grp);}
  const m=new CarModel(defs[nm],1,null);lodDrop(m);m.envK.value=0;m.gy.value=0;this.lv(m,Q.mobile?1:0);if(nm==='bus_p')m.grp.add(busTop(1));S.add(m.grp);own.push(m);
  // 車の下の影だまり
  const N=L.length+1,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('du',new THREE.BufferAttribute(new Float32Array(N*16),4));g.setAttribute('dk',new THREE.BufferAttribute(new Float32Array(N*16),4));g.setAttribute('dc',new THREE.BufferAttribute(new Float32Array(N*12),3));const ix=[];for(let i=0;i<N;i++)ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);g.setIndex(ix);const am=new THREE.Mesh(g,this.dm??=decalMat(null));am.frustumCulled=false;am.renderOrder=61;S.add(am);
  const A={g,put(i,x,y,a,L,W){const c=Math.cos(a),s=Math.sin(a),h=[L/2-.12,W/2-.10],e=.42;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v],j)=>{const p=u*(h[0]+e),q=v*(h[1]+e);g.attributes.position.setXYZ(i*4+j,x+p*c-q*s,.02,-(y+p*s+q*c));g.attributes.du.setXYZW(i*4+j,p,q,e,0);g.attributes.dk.setXYZW(i*4+j,D.AO,h[0],h[1],.80);});g.attributes.position.needsUpdate=true;}};L.forEach((c,i)=>A.put(i+1,c.x,c.y,c.a,c.L*.98,c.W));
  const old=this.ok;r.clearCast();this.sky.set({cov:.36,mie:1.5,high:.5,...W.sky,...(flip?{az:180-W.sky.az}:{})});const e=U.uSunDir.value;U.uSunDir.value.set(-Math.abs(e.x),e.y,-Math.abs(e.z)*1).normalize();
  this.warm=true;const ok={key,S,W,m,own,A,def:defs[nm],b:bb(defs[nm]),names:[nm,...names]};
  this.view(o);try{await r.R.compileAsync(S,this.cam);}catch(e){}if(this.dead||this.key!==key){this.drop(ok);return;}
  S.updateMatrixWorld(true);r.cast(W.grp,0);for(const c of own)if(c!==m)r.cast(c.grp,0);r.cast(m.grp,1);this.ok=ok;if(old)this.drop(old);r.cut=true;this.frames=0;this.sig='';this.dl=null;
  const keep=new Set(ok.names);for(const n of this.loaded||[])if(!keep.has(n)&&(!old||!old.names.includes(n)))dropCar(n);this.loaded=[...new Set([...(this.loaded||[]).filter(n=>keep.has(n)||old&&old.names.includes(n)),...ok.names])];}
 drop(k){k.W.dispose();k.A.g.dispose();for(const m of k.own)m.grp.traverse(o=>{if(o.isMesh)o.material.dispose&&o.material.dispose();});}
 lv(m,l){m.grp.traverse(o=>{if(o.isMesh){o.frustumCulled=false;const p=m.def.parts.find(p=>p.g_===o.geometry);if(p&&p.lv)o.geometry=p.lv[Math.min(l,p.lv.length-1)];}});}
 view(o){const v=o.view,H=62,c=this.cam,w=v.w/v.S,h=v.h/v.S,x=(v.w/2-v.OX)/v.S,y=(v.OY-v.h/2)/v.S;c.fov=2*Math.atan(h/2/H)*180/Math.PI;c.aspect=v.w/v.h;c.near=H-16;c.far=H+16;c.position.set(x,H,-y);c.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(1,0,0,0,0,0,1,0,0,-1,0,0,0,0,0,1));c.updateProjectionMatrix();c.updateMatrixWorld();
  const R=Math.hypot(w,h)/2+1.5,r=this.r;r.box.c.set(x,0,-y);if(Math.abs(r.box.r-R)>.01||this.bx!==x+y*99){r.box.r=R;this.bx=x+y*99;r.sDirty=true;}U.uCasc.value.set(200,400,900);r.u.uAOr.value=Math.min(.12,.75/h);
  const k=Q.mobile?.72:Q.tier>=2?1:.85;r.size(v.w*k,v.h*k,v.w,v.h);}
 render(o){if(this.dead)return false;const v=o.view;const key=o.car.id+o.st.id+(o.st.flipped?'f':'')+(o.look||'');{const k=this.ok,a=v.w/v.h;if(k&&k.key===key&&this.key===key&&(a>k.W.asp*1.06||a<k.W.asp/1.06)&&!this.re){this.re=1;clearTimeout(this.rt);this.rt=setTimeout(()=>{this.re=0;if(this.key===key)this.stage(o,key);},250);}}if(this.key!==key){this.key=key;this.t0=performance.now();this.stage(o,key).catch(e=>{console.error('PARKGL',e);this.dead=true;});}
  const k=this.ok;if(!k||k.key!==key)return performance.now()-this.t0<9000?null:false;
  const {pose:p,car}=o;if(this.dl==null)this.dl=o.delta;const dt=1/60;this.dl+=(o.delta-this.dl)*.22;if(Math.abs(o.delta-this.dl)<.002)this.dl=o.delta;
  const lt=[0,o.moving?0:1,o.moving<0?1:0,0];const sig=[p.x.toFixed(4),p.y.toFixed(4),p.th.toFixed(5),this.dl.toFixed(3),lt,v.w,v.h,v.S.toFixed(3),v.OX|0,v.OY|0].join();const vs=[v.w,v.h,v.S,v.OX,v.OY].join();if(this.vs!==vs){this.vs=vs;this.r.cut=true;}
  if(sig!==this.sig){this.sig=sig;this.frames=0;}else if(++this.frames>(Q.mobile?40:26)&&!FP)return true;
  this.view(o);const m=k.m,g=m.grp,W=m.wheels,rx=W.RL?W.RL.t[0]:-car.WB/2;const l=new V3(-rx,-k.def.h.ground,0).applyAxisAngle(new V3(0,1,0),p.th);g.position.set(p.x+l.x,l.y,-p.y+l.z);g.rotation.y=p.th;
  for(const w of['FL','FR'])if(W[w])W[w].piv.rotation.y=this.dl;if(this.lp){const d=(p.x-this.lp.x)*Math.cos(p.th)+(p.y-this.lp.y)*Math.sin(p.th);if(Math.abs(d)<.5){this.roll=(this.roll||0)-d/.3;for(const w in W)W[w].me.rotation.z=this.roll;}}this.lp={x:p.x,y:p.y};
  m.lamp.value.set(...lt);g.updateMatrixWorld(true);carUni.uCarC.value.copy(g.position);this.r.idM[1].copy(g.matrixWorld);const cx=(k.b[0]-rx);k.A.put(0,p.x+Math.cos(p.th)*cx,p.y+Math.sin(p.th)*cx,p.th,k.b[1],car.W);
  this.r.carAt=new V3(p.x+Math.cos(p.th)*cx,0,-(p.y+Math.sin(p.th)*cx));this.r.carR=k.b[1]*.62+1.6;this.r.render(k.S,this.cam,dt);return true;}
}
function bb(d){if(d.bb)return d.bb;let a=9,b=-9;for(const p of d.parts)if(p.n==='CarBody'){const q=p.g_.attributes.pq;for(let i=0;i<p.v;i++){const x=q.getX(i)*p.s;if(x<a)a=x;if(x>b)b=x;}}return d.bb=[(a+b)/2,b-a];}
let E=null;
window.PARKGL={init(cv){if(!E)try{E=new Eng(cv);}catch(e){console.error('PARKGL',e);E={dead:true};}return!E.dead;},render(o){try{return E&&!E.dead?E.render(o):false;}catch(e){console.error('PARKGL',e);E.dead=true;return false;}},get e(){return E;},Q,U};
dispatchEvent(new Event('parkgl'));
