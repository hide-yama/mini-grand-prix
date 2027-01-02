// Less work for the same picture: near things first, and nothing for shadows or reflections that nobody can see.
import * as THREE from 'three';
const V3=THREE.Vector3,S=new THREE.Sphere,C=new V3;
// the ball around a mesh in the world; null when it is not known
function ball(o){const h=o.boundingSphere!==undefined?o:o.geometry;let s=h.boundingSphere;
 if(!s){const p=o.geometry.attributes.position;if(!p||!p.array||o.isSkinnedMesh||h.noBall)return null;h.computeBoundingSphere();s=h.boundingSphere;}
 if(!s||!(s.radius>=0)||!isFinite(s.radius)){h.noBall=1;return null;}return S.copy(s).applyMatrix4(o.matrixWorld);}
// how near a mesh is, in steps that double (so that neighbours of one material still go together)
export function rank(scene,eye){scene.traverseVisible(o=>{if(!o.isMesh)return;const s=ball(o);o.nk=s?Math.max(0,Math.ceil(Math.log2(Math.max(1,(s.center.distanceTo(eye)-s.radius)/6)))):20;});}
// three.js sorts by material and by the origin of a mesh, which is the same point for nearly all scenery
export const nearFirst=RR=>(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(RR.less&1?(a.object.nk|0)-(b.object.nk|0):0)||a.material.id-b.material.id||a.materialVariant-b.materialVariant||a.z-b.z||a.id-b.id;
// The part of the world whose shadows can be seen: a caster is left out when its shadow, followed along the light, never
// comes into view and never near the car (the paint mirrors what is beside it). Wider than the picture, because the
// larger shadow boxes are drawn only every few frames.
const WIDE=.22,BACK=12,CAR=50;
export class Cone{constructor(){this.N=[0,1,2,3,4].map(()=>new V3);this.D=[0,0,0,0,0];this.e=new V3;this.p=new V3;this.l=new V3;}
 set(cam,sun,reach){const e=cam.matrixWorld.elements,x=new V3(e[0],e[1],e[2]),y=new V3(e[4],e[5],e[6]),f=new V3(-e[8],-e[9],-e[10]);this.e.copy(cam.position);this.l.copy(sun).negate();this.p.copy(cam.position).addScaledVector(f,-BACK);
  const P=cam.projectionMatrix.elements,a=Math.min(1.5,Math.atan((1+Math.abs(P[8]))/P[0])+WIDE),b=Math.min(1.5,Math.atan((1+Math.abs(P[9]))/P[5])+WIDE);
  this.N[0].copy(f).multiplyScalar(Math.sin(a)).addScaledVector(x,Math.cos(a));this.N[1].copy(f).multiplyScalar(Math.sin(a)).addScaledVector(x,-Math.cos(a));this.N[2].copy(f).multiplyScalar(Math.sin(b)).addScaledVector(y,Math.cos(b));this.N[3].copy(f).multiplyScalar(Math.sin(b)).addScaledVector(y,-Math.cos(b));
  this.N[4].copy(f).negate();for(let i=0;i<4;i++)this.D[i]=-this.N[i].dot(this.p);this.D[4]=-this.N[4].dot(this.p)+reach+BACK*2;}
 reaches(o){if(!o.frustumCulled||o.children.length)return true;const s=ball(o);if(!s)return true;const r=s.radius+1,c=s.center;
  // past the car on its way down?
  C.copy(this.e).sub(c);const t=Math.max(0,C.dot(this.l));if(C.addScaledVector(this.l,-t).lengthSq()<(r+CAR)**2)return true;
  for(let i=0;i<5;i++)if(this.N[i].dot(c)+this.D[i]<-r&&this.N[i].dot(this.l)<=0)return false;return true;}}
// meshes that would cover less than half a dot of the mirror picture (n dots wide): hidden, and handed back to be shown again
export function far(scene,eye,n){const H=[];scene.traverseVisible(o=>{if(!o.isMesh||!o.frustumCulled||o.children.length||!o.layers.isEnabled(1))return;const s=ball(o);if(!s)return;let d=s.center.distanceTo(eye),r=s.radius;
  if(o.isInstancedMesh){const g=o.geometry.boundingSphere;if(!g)return;d-=r;let k=o.nbig;const M=o.instanceMatrix;if(k===undefined||o.nver!==M.version){k=0;const a=M.array;if(!a)return;o.nver=M.version;for(let i=0;i<a.length;i+=16)k=Math.max(k,Math.hypot(a[i],a[i+1],a[i+2]),Math.hypot(a[i+4],a[i+5],a[i+6]),Math.hypot(a[i+8],a[i+9],a[i+10]));o.nbig=k;}r=(g.radius+g.center.length())*k;}
  else if(o.geometry.isInstancedBufferGeometry)return;if(d>0&&r/d*n<.5)H.push(o);});for(const o of H)o.visible=false;return H;}
