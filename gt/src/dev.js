import * as THREE from 'three';
import {U,Q,setTier} from './core.js';
import {Sky} from './sky.js';import {loadTerrain,loadArrays,buildTerrain,TerrShadow,buildWater,hAt} from './terrain.js';import {loadRoad,buildRoad,portals,RD,updateLamps} from './road.js';import {Veg} from './veg.js';import {Renderer} from './render.js';import {loadCar,CarModel,CarCube} from './car.js';
const q=new URLSearchParams(location.search);setTier(+(q.get('t')??2));
const c=document.createElement('canvas');document.body.style.margin=0;document.body.append(c);
(async()=>{const RR=new Renderer(c),R=RR.R;const W=+(q.get('w')||1280),H=+(q.get('h')||720);RR.size(W,H);
 const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=true;const cam=new THREE.PerspectiveCamera(60,W/H,.2,16000);
 await loadArrays('assets/',R);await loadTerrain('assets/');await loadRoad('assets/');
 const sky=new Sky(R);scene.add(sky.mesh);const ts=new TerrShadow(R);const ter=buildTerrain(scene,portals());buildWater(scene);buildRoad(scene);RD.finish();const veg=new Veg();scene.add(await veg.load('assets/',R));
 const cube=new CarCube(R);const cars={};window.putCar=async(n,i,lat,yaw=0,id=1,paint)=>{const d=await loadCar('assets/',n);const m=cars[id]?.n===n?cars[id]:new CarModel(d,id,paint);m.n=n;if(cars[id]!==m){if(cars[id])scene.remove(cars[id].grp);scene.add(m.grp);cars[id]=m;}RR.casters=[];const p=RD.P(i,lat,0),q=RD.P(i+1,lat,0);m.grp.position.set(p[0],p[1]-d.h.ground,p[2]);m.gy.value=p[1];m.grp.rotation.y=-Math.atan2(q[2]-p[2],q[0]-p[0])+yaw;m.grp.updateMatrixWorld(true);RR.idM[id].copy(m.grp.matrixWorld);scene.updateMatrixWorld();cube.update(scene,new THREE.Vector3(p[0],p[1]+.7,p[2]),true);return m;};
 window.G_={cube,cars,veg,RR,scene,cam,sky,ts,ter,U,RD,THREE,hAt,Q};
 window.shot=(o)=>{if(o.sky){sky.set(o.sky);ts.update();}if(o.i!=null){const p=RD.P(o.i,o.lat||0,o.up||1.6),t=RD.P(o.i+(o.look||20),o.tl||0,o.tu||1);cam.position.set(...p);cam.lookAt(...t);}else{cam.position.set(...o.p);cam.lookAt(...o.t);}
  cam.fov=o.fov||60;cam.updateProjectionMatrix();if(o.wet!=null)U.uWet.value=o.wet;RR.cut=true;cam.updateMatrixWorld();ter.update(cam.position);veg.update(cam);updateLamps(cam.position.x,cam.position.z);RR.still=true;const n=o.n||10;for(let i=0;i<n;i++){U.uTime.value+=.016;RR.render(scene,cam,.016);}R.getContext().finish();return R.info.render.triangles+' tris '+R.info.render.calls;};
 window.ready=1;})().catch(e=>{console.error('ERR '+e.stack);window.ready=2;});
