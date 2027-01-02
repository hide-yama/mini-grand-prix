// Lighter triangle lists for far, shadow and reflection drawing. All levels share the same vertices.
import * as THREE from 'three';import {Q} from './core.js';
const CELL=[.05,.13,.36,1.0],FROM=[26,60,150,360].map(v=>Q.mobile?v:v*1.9);const L=[];
export const lodCars=[],LK={v:1}; // LK: small (split) pictures need less detail
// join vertices that fall in the same small box and face the same way, drop triangles that collapse
// (one table kept for all calls: thousands of little lists made and thrown away would fill a phone's memory)
let TK=null,TG,TE,GN=0,OUT=null,TT=0;
function thin(pos,nor,ix,c,w=3){const N=ix.length;let cap=1024;while(cap<N*2)cap*=2;if(!TK||TK.length<cap){TK=new Float64Array(cap);TG=new Uint32Array(cap);TE=new Int32Array(cap*6);OUT=new Uint32Array(cap);GN=0;}cap=TK.length;GN++;clearTimeout(TT);TT=setTimeout(()=>{TK=TG=TE=OUT=null;},3000);const mask=cap-1;let n=0;
 const cell=i=>{const x=Math.round(pos[i*3]/c)+65536,y=Math.round(pos[i*3+1]/c)+32768,z=Math.round(pos[i*3+2]/c)+65536,k=(x*131072+z)*65536+y;let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791));h=(h^h>>>15)&mask;while(TG[h]===GN&&TK[h]!==k)h=h+1&mask;if(TG[h]!==GN){TG[h]=GN;TK[h]=k;TE.fill(-1,h*6,h*6+6);}return h;};
 const rep=(h,i)=>{const a=nor[i*w],b=nor[i*w+1],d=nor[i*w+2],A=Math.abs(a),B=Math.abs(b),D=Math.abs(d),s=h*6+(A>B&&A>D?(a>0?0:1):B>D?(b>0?2:3):(d>0?4:5));if(TE[s]<0)TE[s]=i;return TE[s];};
 for(let t=0;t<N;t+=3){const i=ix[t],j=ix[t+1],k=ix[t+2],a=cell(i),p=rep(a,i),b=cell(j),q=rep(b,j),d=cell(k),r=rep(d,k);if(a===b||b===d||a===d)continue;OUT[n++]=p;OUT[n++]=q;OUT[n++]=r;}return OUT.subarray(0,n);}
const cache=new Map; // same index list (instanced batches) → same levels
function levels(g){let r=cache.get(g.index);if(r)return r;r=[g.index];const P=g.attributes.position.array,N=g.attributes.normal.array;let s=g.index.array;for(const c of CELL){if(s.length>90){const o=thin(P,N,s,c,g.attributes.normal.itemSize);if(o.length<s.length*.8){const q=new THREE.BufferAttribute(P.length/3<65536?new Uint16Array(o):new Uint32Array(o),1);r.push(q);s=q.array;continue;}}r.push(r[r.length-1]);}cache.set(g.index,r);return r;}
export function lod(me){const g=me.geometry;if(!g.index||g.index.count<120)return;const ix=levels(g);if(ix[4]===ix[0])return;const G=ix.map((x,i)=>{if(!i)return g;if(x===ix[i-1])return null;const q=g.isInstancedBufferGeometry?new THREE.InstancedBufferGeometry:new THREE.BufferGeometry;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(x.count?x:new THREE.BufferAttribute(new Uint16Array([0,0,0]),1));if(g.isInstancedBufferGeometry)q.instanceCount=g.instanceCount;q.boundingSphere=g.boundingSphere;return q;});for(let i=1;i<5;i++)G[i]??=G[i-1];L.push({me,G,l:0,r:rad(g)});}
const rad=g=>{const p=g.attributes.position.array;let r=0;for(let i=0;i<g.index.count;i++){const k=g.index.array[i]*3;r=Math.max(r,p[k]**2+p[k+1]**2+p[k+2]**2);}return Math.sqrt(r);};
// cars: levels come ready-made from <id>_l.bin.gz (tools/carlod.mjs)
export function carLevels(p,ixs){const g=p.g_;p.lv=[g,...ixs.map(a=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(a,1));q.boundingSphere=g.boundingSphere;return q;})];}
export function lodCar(m,parts){lodCars.push({m,parts});}
const v=new THREE.Vector3;
export function lodDrop(m){for(let i=lodCars.length;i--;)if(lodCars[i].m===m)lodCars.splice(i,1);}
// pass: 'main' | 'cube' | 0,1,2 (shadow boxes)
export function lodSet(pass,cam){const c=cam.position;
 if(pass==='main')for(const o of L){const s=o.G[0].boundingSphere,I=!o.me.frustumCulled&&o.G[0].attributes.iPos;let d;if(I){d=1e9;const a=I.array;for(let i=0;i<a.length;i+=4)d=Math.min(d,Math.hypot(a[i]-c.x,a[i+1]-c.y,a[i+2]-c.z));d-=o.r;}else d=v.copy(s.center).applyMatrix4(o.me.matrixWorld).distanceTo(c)-s.radius;d*=LK.v;let l=0;while(l<4&&d>FROM[l])l++;o.l=l;o.me.geometry=o.G[l];}
 else{const k=pass==='cube'?3:Q.mobile?pass+1:pass;for(const o of L)o.me.geometry=o.G[Math.max(k,Math.min(o.l,4))];}
 for(const o of lodCars){let l;const d=o.m.grp.position.distanceTo(c)*LK.v;if(pass==='main')l=Q.mobile||LK.v>1?(d<13*(Q.mobile?1:1.5)?1:d<42*(Q.mobile?1:1.5)?2:3):d<16?0:d<34?1:d<90?2:3;else if(!Q.mobile)l=pass===0?(d<12&&LK.v===1?1:2):3;else l=pass===0&&d<22?2:3;for(const[me,p]of o.parts)me.geometry=p.lv[l];}}
