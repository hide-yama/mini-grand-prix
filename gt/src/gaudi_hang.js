// Gaudí's hanging model: strings with little sacks of shot find the curve by their own weight; turned upside down, the same curve stands as stone.
import * as THREE from 'three';import {mat} from './core.js';import {part,merge} from './items.js';
const K0=2.1,CK=Math.cosh(K0)-1;
// depth of a hanging string at u (0 = the middle, 1 = where it is tied), 1 at the lowest point
export const cat=u=>1-(Math.cosh(K0*Math.min(1,Math.abs(u)))-1)/CK;
// a thin line through points, n-sided; many strings in one mesh
export function lines(L,r,c,m=[0,.9,0,0],n=4){const p=[],N=[],ix=[],A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
 for(const P of L){const b0=p.length/3;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();A.crossVectors(T,Math.abs(T.y)>.95?X:UP).normalize();B.crossVectors(T,A);const q=P[i][3]??r;
   for(let k=0;k<n;k++){const t=k/n*Math.PI*2,x=Math.cos(t),y=Math.sin(t),nx=A.x*x+B.x*y,ny=A.y*x+B.y*y,nz=A.z*x+B.z*y;p.push(P[i][0]+nx*q,P[i][1]+ny*q,P[i][2]+nz*q);N.push(nx,ny,nz);}}
  for(let i=0;i<P.length-1;i++)for(let k=0;k<n;k++){const a=b0+i*n+k,b=b0+i*n+(k+1)%n;ix.push(a,a+n,b,b,a+n,b+n);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);return part(g,c,m);}
// a string from a to b sagging by d, as points
export const sag=(a,b,d,n=18)=>Array.from({length:n+1},(_,k)=>{const t=k/n;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-d*cat(2*t-1),a[2]+(b[2]-a[2])*t];});
// a sack of shot on its bit of string; the knot is at 0
export const sack=()=>merge([part(new THREE.CylinderGeometry(.035,.035,1,4).translate(0,-.5,0),[.50,.44,.34],[0,.9,0,0]),part(new THREE.ConeGeometry(.20,.34,7).translate(0,-1.06,0),[.56,.43,.26],[0,.95,0,0]),part(new THREE.CylinderGeometry(.10,.10,.10,7).translate(0,-.96,0),[.42,.10,.06],[0,.9,0,0]),part(new THREE.SphereGeometry(.42,9,8).scale(1,1.28,.86).translate(0,-1.50,0),[.50,.37,.21],[0,.95,0,0]).translate(0,0,0)]);
// the whole model. T = [x,z,radius,depth]; hangs from y=0. Returns the lines and the places of the sacks
export function hanging(T){const L=[],S=[],R=[];for(const[x,z,r,d]of T){const n=r>12?20:r>7?14:10,m=r>12?16:12;const at=(u,a)=>[x+Math.cos(a)*r*u,-d*cat(u),z+Math.sin(a)*r*u];
  for(let k=0;k<n/2;k++){const a=k/n*2*Math.PI,P=[];for(let j=-m;j<=m;j++)P.push(at(Math.sin(j/m*Math.PI/2),a+(j<0?0:0)).map((v,q)=>q===1?v:v));for(let j=0;j<P.length;j++){const u=Math.sin((j-m)/m*Math.PI/2);P[j]=[x+Math.cos(a)*r*u,-d*cat(u),z+Math.sin(a)*r*u];}L.push(P);}
  for(const u of[.42,.66,.84,.95,1]){const P=[];for(let k=0;k<=n;k++){const a=k/n*2*Math.PI,q=at(u,a);P.push(q);if(u<1&&k<n&&(k%2===(u>.8?1:0)||u===.66))S.push([...q,r>12?1:r>7?.8:.62]);}(u===1?R:L).push(P);}
  S.push([x,-d,z,r>12?1.5:1.1]);}
 return{L,S,R};}
// the same model stood on its feet, in stone: ribs on the same curves, and the shell between them
export function standing(T,c=[.62,.50,.33]){const G=[];for(const[x,z,r,d]of T){const pr=[];for(let j=0;j<=26;j++){const u=Math.cos(j/26*Math.PI/2);pr.push(new THREE.Vector2(Math.max(.02,r*u*.955),d*cat(u)));}G.push(part(new THREE.LatheGeometry(pr,r>12?40:28),c,[0,.9,0,0],[x,0,z]));
  const n=r>12?20:r>7?14:10,L=[];for(let k=0;k<n;k++){const a=k/n*2*Math.PI,P=[];for(let j=0;j<=18;j++){const u=Math.cos(j/18*Math.PI/2);P.push([x+Math.cos(a)*r*u,d*cat(u),z+Math.sin(a)*r*u,r*.045*(.45+.55*u)]);}L.push(P);}G.push(lines(L,1,[.74,.62,.43],[0,.9,0,0],6));
  for(const u of[.66,.84,.95]){const P=[];for(let k=0;k<=36;k++){const a=k/36*2*Math.PI;P.push([x+Math.cos(a)*r*u,d*cat(u),z+Math.sin(a)*r*u,r*.03]);}G.push(lines([P],1,[.70,.58,.40],[0,.9,0,0],5));}
  // windows between the ribs, coloured glass; a cross of four arms on the top
  for(const u of[.90,.75])for(let k=0;k<n;k++){const a=(k+.5)/n*2*Math.PI;G.push(part(new THREE.SphereGeometry(r*.055,8,6).scale(1,1.9,1),[[.10,.34,.62],[.72,.40,.06],[.62,.10,.10],[.14,.44,.20]][k%4],[0,.15,0,0],[x+Math.cos(a)*r*u*.965,d*cat(u),z+Math.sin(a)*r*u*.965]));}
  const s=r*.07;G.push(part(new THREE.SphereGeometry(s*1.3,10,8),[.80,.60,.16],[1,.3,0,0],[x,d+s,z]));}
 return merge(G.map(g=>g.index?g.toNonIndexed():g));}
// still water that works as the mirror: clear from above, full of sky at a low angle
export const poolM=()=>mat({name:'specchio',transparent:true,premul:true,depthWrite:false,side:THREE.DoubleSide,vs:'out vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fpre:'in vec3 vW;',fs:`void main(){vec3 v=normalize(uCam-vW);float a=texture(uNoise,vW.xz*.03+uTime*.006).r,b=texture(uNoise,vW.xz*.11-uTime*.01).g;vec3 n=normalize(vec3((a-.5)*.05,1.,(b-.5)*.05));Surf s=Surf(vec3(.01,.03,.04),n,.05,vec3(.04),1.,0.,0.);float sh;vec3 c=shade(s,vW,v,sh);float f=.10+.34*pow(1.-max(v.y,0.),4.);oC=vec4(atmos(c,vW)*f,f);}`});
