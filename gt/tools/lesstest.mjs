// node tools/lesstest.mjs : does the shadow test ever leave out a shadow that would be seen? (random balls, followed along the light)
import * as THREE from 'three';import {Cone} from '../src/less.js';
const V=THREE.Vector3,r=(a,b)=>a+Math.random()*(b-a);let seen=0,cut=0,bad=0,N=40000;
for(let n=0;n<N;n++){const cam=new THREE.PerspectiveCamera(r(40,80),r(1,2.2),.2,16000);cam.position.set(r(-50,50),r(1,30),r(-50,50));cam.lookAt(r(-100,100),r(-5,30),r(-100,100));cam.updateMatrixWorld();
 const sun=new V(r(-1,1),r(.05,1),r(-1,1)).normalize(),c=new Cone;c.set(cam,sun,340);const R=r(.3,40),m=new THREE.Mesh(new THREE.BufferGeometry);m.geometry.boundingSphere=new THREE.Sphere(new V,R);m.position.set(cam.position.x+r(-300,300),r(-5,120),cam.position.z+r(-300,300));m.updateMatrixWorld();
 const got=c.reaches(m),vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);let need=false;
 for(let k=0;k<60&&!need;k++){const p=new V().randomDirection().multiplyScalar(R*Math.cbrt(Math.random())).add(m.position).addScaledVector(sun,-r(0,400)*Math.random());if(p.distanceTo(cam.position)>340)continue;const q=p.clone().applyMatrix4(vp),f=new V(0,0,-1).transformDirection(cam.matrixWorld);if(p.sub(cam.position).dot(f)>.2&&Math.abs(q.x)<1&&Math.abs(q.y)<1)need=true;}
 if(need)seen++;if(!got)cut++;if(need&&!got)bad++;}
console.log({balls:N,seen,leftOut:cut,wronglyLeftOut:bad});if(bad)process.exit(1);
