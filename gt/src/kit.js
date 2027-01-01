// Parts for scenery: a small builder of beams, posts and roofs with a local frame, plus printed boards
import * as THREE from 'three';import {U,Q,mat,LAY} from './core.js';import {RD,STR} from './road.js';import {lod} from './lod.js';
const M4=THREE.Matrix4,V3=THREE.Vector3,_p=new V3,_q=[0,0,0],_n=[0,0,0];
// the six sides of a box: four corners and the way it faces
const FC=[1,-1,-1,1,1,-1,1,1,1,1,-1,1,1,0,0, -1,-1,1,-1,1,1,-1,1,-1,-1,-1,-1,-1,0,0, -1,1,-1,-1,1,1,1,1,1,1,1,-1,0,1,0, -1,-1,1,-1,-1,-1,1,-1,-1,1,-1,1,0,-1,0, -1,-1,1,1,-1,1,1,1,1,-1,1,1,0,0,1, 1,-1,-1,-1,-1,-1,-1,1,-1,1,1,-1,0,0,-1];
// a list of numbers in plain memory: a whole town is millions of corners, and ordinary arrays of them are too heavy for a phone
const CH=49152;class Num{constructor(T){this.T=T;this.L=[];this.b=new T(192);this.k=0;this.length=0;}
 push(...v){for(let i=0;i<v.length;i++)this.one(v[i]);return this.length;}
 one(x){if(this.k===this.b.length){if(this.k<CH){const b=new this.T(Math.min(CH,this.k*4));b.set(this.b);this.b=b;}else{this.L.push(this.b);this.b=new this.T(CH);this.k=0;}}this.b[this.k++]=x;this.length++;}
 // all of it in one piece (a copy)
 get v(){const o=new this.T(this.length);let n=0;for(const b of this.L){o.set(b,n);n+=b.length;}o.set(this.b.subarray(0,this.k),n);return o;}
 [Symbol.iterator](){return this.v[Symbol.iterator]();}}
const plain=(a,k)=>new THREE.BufferAttribute(a,k);
// three or four numbers a corner, kept as halves (padded to four); older phones have no such list: whole numbers then
const small=(a,k)=>{if(typeof Float16Array==='undefined')return plain(a,k);const n=a.length/k,o=new Float16Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<k;j++)o[i*4+j]=a[i*k+j];return plain(o,4);};
// a phone lets go of its own copy once the picture chip has one
const gone=a=>{if(Q.mobile)a.onUpload(function(){this.array=null;});return a;};
export class Kit{constructor(){this.p=new Num(Float32Array);this.n=new Num(Float32Array);this.c=new Num(Float32Array);this.m=new Num(Float32Array);this.ix=new Num(Uint32Array);this.M=new M4;this.S=[];this.K={p:[],n:[],u:[],k:[],ix:[]};}
 frame(o,yaw){this.X=null;this.M=new M4().makeRotationY(-yaw).setPosition(...o);return this;}
 // on the course: X along the road, Y up, Z to the right
 at(i,lat,y,yaw=0,fw=0){if(RD.J)i=RD.J(i);const q=RD.PV(i,lat,0,fw),a=RD.w(Math.floor(i)),b=RD.w(a+1),f=i-Math.floor(i);if(y!=null)q[1]=y;const h=Math.atan2(RD.tz[a]*(1-f)+RD.tz[b]*f,RD.tx[a]*(1-f)+RD.tx[b]*f);this.frame(q,h+yaw);if(RD.J&&Math.abs(lat)<1&&RD.Ea[a]>.01)this.X=[q[0],q[2],-Math.sin(h),Math.cos(h),RD.Ea[a],lat];return this;}
 // gates and arches drawn for the plain road: whatever stands beside it moves out with the edge of a wider one (v: world point, c: use the shift of this point)
 x(v,c=v){const X=this.X;if(!X)return v;const l=(c.x-X[0])*X[2]+(c.z-X[1])*X[3]+X[5],d=Math.sign(l)*X[4]*Math.min(1,Math.max(0,(Math.abs(l)-4.85)/.6));v.x+=X[2]*d;v.z+=X[3]*d;return v;}
 push(x,y,z,ry=0,rx=0,rz=0){this.S.push(this.M);this.M=this.M.clone().multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));return this;}
 pop(){this.M=this.S.pop();return this;}
 // mute: go through the motions (the same dice are thrown) but keep nothing
 v(p,n,c,m){if(this.mute)return 0;const e=this.M.elements,x=p[0],y=p[1],z=p[2],g=n[0],h=n[1],l=n[2],P=this.p,N=this.n,C=this.c,T=this.m;_p.set(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);if(this.X)this.x(_p);P.one(_p.x);P.one(_p.y);P.one(_p.z);
  const a=e[0]*g+e[4]*h+e[8]*l,b=e[1]*g+e[5]*h+e[9]*l,d=e[2]*g+e[6]*h+e[10]*l,q=1/(Math.sqrt(a*a+b*b+d*d)||1);N.one(a*q);N.one(b*q);N.one(d*q);C.one(c[0]);C.one(c[1]);C.one(c[2]);T.one(m[0]);T.one(m[1]);T.one(m[2]);T.one(m[3]);return P.length/3-1;}
 quad(a,b,c,d,col,mt,n){if(this.mute)return;if(!n){const u=new V3(...b).sub(new V3(...a)),w=new V3(...d).sub(new V3(...a));n=w.cross(u).normalize().toArray();}const q=[a,b,c,d].map(p=>this.v(p,n,col,mt));this.ix.push(q[0],q[1],q[2],q[0],q[2],q[3]);}
 // side: which sides to draw (bits: +x -x +y -y +z -z)
 box(x,y,z,hx,hy,hz,col,mt,side=63){if(this.mute)return;for(let f=0;f<6;f++){if(!(side>>f&1))continue;let o=0;_n[0]=FC[f*15+12];_n[1]=FC[f*15+13];_n[2]=FC[f*15+14];for(let k=0;k<4;k++){const q=f*15+k*3;_q[0]=x+hx*FC[q];_q[1]=y+hy*FC[q+1];_q[2]=z+hz*FC[q+2];const e=this.v(_q,_n,col,mt);if(!k)o=e;}const I=this.ix;I.one(o);I.one(o+1);I.one(o+2);I.one(o);I.one(o+2);I.one(o+3);}}
 // round post from a to b
 cyl(a,b,r0,r1,col,mt,seg=12,cap=1){if(this.mute)return;const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A).normalize(),s=Math.abs(d.y)>.9?new V3(1,0,0):new V3(0,1,0),x=s.cross(d).normalize(),y=d.clone().cross(x);const o=this.p.length/3;for(let i=0;i<=seg;i++){const t=i/seg*6.28318,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));for(const[P,r]of[[A,r0],[B,r1]])this.v(P.clone().addScaledVector(n,r).toArray(),n.toArray(),col,mt);}
  for(let i=0;i<seg;i++){const k=o+i*2;this.ix.push(k,k+2,k+1,k+1,k+2,k+3);}if(cap)for(const[P,r,q]of[[A,r0,-1],[B,r1,1]]){if(r<.01)continue;const c=this.v(P.toArray(),d.clone().multiplyScalar(q).toArray(),col,mt),e=[];for(let i=0;i<=seg;i++){const t=i/seg*6.28318;e.push(this.v(P.clone().addScaledVector(x,Math.cos(t)*r).addScaledVector(y,Math.sin(t)*r).toArray(),d.clone().multiplyScalar(q).toArray(),col,mt));}for(let i=0;i<seg;i++)this.ix.push(c,e[i],e[i+1]);}}
 ball(x,y,z,r,col,mt,N=12){if(this.mute)return;const o=this.p.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=N*2;j++){const a=i/N*Math.PI,b=j/N*Math.PI,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];this.v([x+n[0]*r,y+n[1]*r,z+n[2]*r],n,col,mt);}for(let i=0;i<N;i++)for(let j=0;j<N*2;j++){const a=o+i*(N*2+1)+j;this.ix.push(a,a+1,a+N*2+1,a+1,a+N*2+2,a+N*2+1);}}
 // gable roof: ridge along x, eaves at y, rise h, half length L, half width W, thickness t, curved (sag)
 gable(y,h,L,W,t,col,mt,sag=.12,under){const N=6,f=u=>{const a=Math.abs(u);return[u*W,y+h*(1-a)-Math.sin(a*3.14159)*sag*h];};for(const s of[-1,1])for(let i=0;i<N;i++){const a=f(s*i/N),b=f(s*(i+1)/N);const n=[0,b[0]*s-a[0]*s,-(b[1]-a[1])*s].map((v,k)=>k===2?v:v);const l=Math.hypot(...n);const m=n.map(v=>v/l);
   this.quad([-L,a[1],a[0]],[L,a[1],a[0]],[L,b[1],b[0]],[-L,b[1],b[0]],col,mt,m);this.quad([-L,a[1]-t,a[0]],[L,a[1]-t,a[0]],[L,b[1]-t,b[0]],[-L,b[1]-t,b[0]],under||col,mt,m.map(v=>-v));for(const e of[-L,L])this.quad([e,a[1],a[0]],[e,b[1],b[0]],[e,b[1]-t,b[0]],[e,a[1]-t,a[0]],col,mt,[Math.sign(e),0,0]);if(i===N-1)this.quad([-L,b[1],b[0]],[L,b[1],b[0]],[L,b[1]-t,b[0]],[-L,b[1]-t,b[0]],col,mt,[0,0,s]);}}
 gend(y,h,W,x,col,mt,s){if(this.mute)return;const a=this.v([x,y,-W],[s,0,0],col,mt),b=this.v([x,y,W],[s,0,0],col,mt),c=this.v([x,y+h,0],[s,0,0],col,mt);this.ix.push(a,b,c);}
 // printed card, rect in pixels of the atlas; k: 0 board, 1 cloth that waves, 2 shining at night, 3 always shining
 card(x,y,z,hx,hy,r,k=0,ry=0){if(this.mute)return;this.push(x,y,z,ry);const K=this.K,o=K.p.length/3,n=new V3(0,0,1).transformDirection(this.M),C=new V3(0,0,0).applyMatrix4(this.M);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=this.x(new V3(a*hx,b*hy,0).applyMatrix4(this.M),C);K.p.push(q.x,q.y,q.z);K.n.push(n.x,n.y,n.z);K.u.push(r[0]+(a+1)/2*r[2],r[1]+(1-b)/2*r[3]);K.k.push(k,k===1?(a+1)/2:0);}K.ix.push(o,o+1,o+2,o,o+2,o+3);this.pop();}
 geo(){const g=new THREE.BufferGeometry();for(const[n,a,k]of[['position',this.p,3],['normal',this.n,3],['col',this.c,3],['mt',this.m,4]])g.setAttribute(n,new THREE.BufferAttribute(a.v,k));g.setIndex(new THREE.BufferAttribute(this.ix.v,1));g.computeBoundingSphere();return g;}
 build(scene,tex,size){const m=STR(),ps=this.p.v,ix=this.ix.v,nt=ix.length/3,n=ps.length/3;
  // triangles sorted into squares of 128 m: first count, then fill
  const B=new Map,id=new Uint32Array(nt),len=[];for(let i=0;i<nt;i++){const a=ix[i*3]*3,q=((ps[a]+4096)>>7)*4096+((ps[a+2]+4096)>>7);let e=B.get(q);if(e===undefined){B.set(q,e=len.length);len.push(0);}id[i]=e;len[e]+=3;}
  const S=len.map(l=>new Uint32Array(l)),f=len.map(()=>0);for(let i=0;i<nt;i++){const e=id[i],o=S[e];for(let j=0;j<3;j++)o[f[e]++]=ix[i*3+j];}
  const take=(k,T)=>{const a=this[k].v;this[k]=new Num(T);return a;};take('p',Float32Array);take('ix',Uint32Array);const P=ps,at={position:plain(ps,3)};
  {const a=take('n',Float32Array),N=new Int16Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<3;j++)N[i*4+j]=Math.round(a[i*3+j]*32767);at.normal=new THREE.BufferAttribute(N,4,true);}
  at.col=small(take('c',Float32Array),3);at.mt=small(take('m',Float32Array),4);for(const k in at)gone(at[k]);
  for(const o of S){const h=new THREE.BufferGeometry();for(const k in at)h.setAttribute(k,at[k]);h.setIndex(new THREE.BufferAttribute(o,1));const bb=new THREE.Box3,v=new V3;for(const i of o)bb.expandByPoint(v.fromArray(P,i*3));h.boundingSphere=bb.getBoundingSphere(new THREE.Sphere);const e=new THREE.Mesh(h,m);e.userData.cast=true;e.layers.enable(LAY.CUBE);scene.add(e);lod(e);}
  if(tex&&this.K.ix.length){scene.add(cards(this.K,tex,size));this.K={p:[],n:[],u:[],k:[],ix:[]};}return this;}
 // the same thing many times: list of [x,y,z,yaw,scale]
 many(scene,L){const g=this.geo(),m=STR({defines:{INST:1}});for(let s=0;s<L.length;s+=12){const l=L.slice(s,s+12),q=new THREE.InstancedBufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(g.index);const A=new Float32Array(l.length*4),B=new Float32Array(l.length*4),bb=new THREE.Box3;l.forEach((o,i)=>{A.set(o.slice(0,4),i*4);B.set([0,0,-1,o[4]||1],i*4);bb.expandByPoint(new V3(o[0],o[1],o[2]));});q.setAttribute('iPos',new THREE.InstancedBufferAttribute(A,4));q.setAttribute('iRot',new THREE.InstancedBufferAttribute(B,4));q.instanceCount=l.length;q.boundingSphere=bb.getBoundingSphere(new THREE.Sphere);q.boundingSphere.radius+=g.boundingSphere.radius+g.boundingSphere.center.length();const e=new THREE.Mesh(q,m);e.userData.cast=true;e.layers.enable(LAY.CUBE);scene.add(e);lod(e);(this.im=this.im||[]).push(e);}return this.im;}
 // the same, grouped by place so that far groups can be drawn lighter (when nobody needs the order)
 manyS(scene,L){L=L.filter(o=>isFinite(o[0]+o[1]+o[2]));const k=o=>{const a=Math.floor(o[0]/70),b=Math.floor(o[2]/70);return a*1000+(a&1?-b:b);};return this.many(scene,L.sort((a,b)=>k(a)-k(b)));}
}
function cards(K,tex,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(K.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(K.n),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(K.u.map(v=>v/size)),2));g.setAttribute('kk',new THREE.BufferAttribute(new Float32Array(K.k),2));g.setIndex(K.ix);
 const m=mat({name:'cards',side:THREE.DoubleSide,uniforms:{uA:{value:tex}},vs:`in vec2 kk;out vec3 vW,vN;out vec2 vU;flat out float vK;void main(){vec3 p=position;if(kk.x>.5&&kk.x<1.5)p+=normal*sin(uTime*5.-kk.y*4.+p.x*.7+p.z*.5)*.12*kk.y;vW=p;vN=normal;vU=uv;vK=kk.x;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fpre:'in vec3 vW,vN;in vec2 vU;flat in float vK;uniform sampler2D uA;',
  fs:`void main(){vec4 t=texture(uA,vU);vec3 v=normalize(uCam-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;Surf s=Surf(t.rgb*.75,n,.62,vec3(.03),1.,vK>.5&&vK<1.5?.6:0.,0.);float sh;vec3 c=shade(s,vW,v,sh);if(vK>1.5)c+=t.rgb*(vK>2.5?1.6:uNight*1.5);oC=vec4(atmos(c,vW),1.);if(t.a<.5)discard;}`,dpre:'in vec2 vU;uniform sampler2D uA;',dfs:'void main(){oC=vec4(1.);if(texture(uA,vU).a<.5)discard;}'});
 const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.userData.cast=true;e.layers.enable(LAY.CUBE);e.renderOrder=12;return e;}
export function atlas(n,draw){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');draw(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t;}
export const near=(x,z)=>{let b=0,d=1e18;for(let i=0;i<RD.M;i++){const e=(RD.x[i]-x)**2+(RD.z[i]-z)**2;if(e<d){d=e;b=i;}}return RD.K?Math.round(RD.K(b)):b;};
