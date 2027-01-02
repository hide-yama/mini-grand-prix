// The first time a material is drawn the picture chip stops to finish its program (0.1 to 0.25 s): do that behind the loading screen.
// One small mesh of every material is drawn once in every kind of picture: the scene, the shadow boxes and the paint mirror.
import * as THREE from 'three';
export async function touch(scene,draw,tick){const M=new Map,all=[];
 scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;all.push(o);if(Array.isArray(o.material))return;const g=o.geometry,n=(g.index?g.index.count:g.attributes.position?g.attributes.position.count:0)*(o.isInstancedMesh?o.count:g.isInstancedBufferGeometry&&isFinite(g.instanceCount)?g.instanceCount:1);if(!n)return;
  const k=o.material.id+'|'+(o.isInstancedMesh?1:0)+(o.instanceColor?1:0)+Object.keys(g.attributes)+'|'+(o.userData.cast===false?0:1);const e=M.get(k);if(!e||n<e.n)M.set(k,{o,n});});
 const L=[...M.values()].map(e=>e.o),mask=all.map(o=>o.layers.mask),at=new Map(all.map((o,i)=>[o,i]));
 try{for(let i=0;i<L.length;i+=14){const P=L.slice(i,i+14),back=[];for(const o of all)o.layers.mask=0;
   for(const o of P){back.push([o,'frustumCulled',o.frustumCulled]);o.frustumCulled=false;o.layers.mask=mask[at.get(o)];for(let q=o;q&&q!==scene;q=q.parent)if(!q.visible){back.push([q,'visible',false]);q.visible=true;}}
   try{draw();}finally{for(const[o,k,v]of back.reverse())o[k]=v;all.forEach((o,j)=>o.layers.mask=mask[j]);}await tick();}}
 finally{all.forEach((o,j)=>o.layers.mask=mask[j]);}return L.length;}
