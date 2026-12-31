// The winner's trophy, drawn live in its own small canvas: sharp on any screen and turning at the full frame rate.
import * as THREE from 'three';import {gz,Q} from './core.js';
let data=null,T=null;
export const trophyLoad=()=>data??=gz('assets/ui/trophy.bin.gz').catch(()=>{data=null;return null;});
const COL={1:[1.0,.60,.17],2:[.86,.88,.92],3:[.92,.44,.19]},ENA={1:[.42,.004,.008],2:[.010,.06,.36],3:[.006,.16,.07]};
function geo(u){const dv=new DataView(u.buffer,u.byteOffset),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(u.subarray(4,4+hl)));let o=4+hl;const b=u.slice(o).buffer,nv=h.v,ix=new Int32Array(b,0,h.i),I=new Uint32Array(h.i);let a=0;for(let i=0;i<h.i;i++)I[i]=a+=ix[i];
 o=h.i*4;const p=new Int16Array(b,o,nv*3);o+=nv*6;const n=new Int8Array(b,o,nv*3);o+=nv*3;const c=new Uint8Array(b,o,nv);const P=new Float32Array(nv*3),N=new Float32Array(nv*3),A=new Float32Array(nv);
 for(let i=0;i<nv;i++){P[i*3]=p[i]/h.s;P[i*3+1]=p[nv*2+i]/h.s;P[i*3+2]=-p[nv+i]/h.s;N[i*3]=n[i]/127;N[i*3+1]=n[nv*2+i]/127;N[i*3+2]=-n[nv+i]/127;A[i]=c[i]/255;}
 return{h,I,at:{position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(N,3),ao:new THREE.BufferAttribute(A,1)}};}
// a photo studio: long soft lights on a dark room give the long clean reflections of polished metal
function studio(){const s=new THREE.Scene();const m=new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){float y=normalize(v).y;vec3 c=mix(vec3(.17,.14,.12),vec3(.27,.28,.32),smoothstep(-.1,.6,y));c=mix(vec3(.09,.05,.03),c,smoothstep(-.55,.02,y));gl_FragColor=vec4(c,1.);}'}));s.add(m);
 const L=(x,y,z,w,h,e,c=[1,1,1])=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(...c).multiplyScalar(e),side:THREE.DoubleSide}));q.position.set(x,y,z);q.lookAt(0,.4,0);s.add(q);};
 L(-7,3,5.5,2.4,9,17);L(7.6,2.4,4.2,1.6,9,14,[1,.92,.80]);L(-2.6,2,9,.35,7,5);L(0,9,4,9,3,10);L(-6,3,-7,2,9,9,[.72,.84,1]);L(6.4,3,-6.5,2,9,8);L(1.5,-3.2,8,7,1,2.4,[1,.62,.34]);L(1.2,2.6,13,9,5,1.5,[1,.95,.88]);return s;}
function make(D){const c=document.createElement('canvas');const R=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,powerPreference:'high-performance',stencil:false});R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1;R.setClearColor(0,0);
 const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(27.4,.8,1,20);cam.position.set(0,1.78,6.2);cam.lookAt(0,1.105,0);const pm=new THREE.PMREMGenerator(R),st=studio();s.environment=pm.fromScene(st,0,.1,60).texture;pm.dispose();st.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 const{h,I,at}=geo(D),g=new THREE.Group();s.add(g);const mk=(o)=>{const m=new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,...o});m.onBeforeCompile=q=>{q.vertexShader='attribute float ao;varying float vAo;varying float vY;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;vY=position.y;');
  // hidden corners see the trophy itself, not the lights: darker and warmer
  q.fragmentShader='varying float vAo;varying float vY;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ao_=clamp(vAo*1.12,0.,1.);diffuseColor.rgb*=mix(diffuseColor.rgb*.55+.03,vec3(1.),smoothstep(.0,.92,ao_));');};return m;};
 const mats=[mk({metalness:1,roughness:.10}),mk({metalness:1,roughness:.30}),mk({metalness:0,roughness:.22,color:0x050507,clearcoat:1,clearcoatRoughness:.05}),mk({metalness:0,roughness:.4,specularIntensity:.25,clearcoat:.35,clearcoatRoughness:.04})];const dg=[];
 for(const[m,d,a,n]of h.g){const q=new THREE.BufferGeometry();for(const k in at)q.setAttribute(k,at[k]);q.setIndex(new THREE.BufferAttribute(I.subarray(a,a+n),1));q.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.1,0),1.6);const e=new THREE.Mesh(q,mats[m]);e.userData.d=d;if(d)dg.push(e);g.add(e);}
 return{c,R,s,cam,g,mats,dg,raf:0,w:0};}
// called on the loading screen: no hitch when the trophy comes up
export async function trophyWarm(){try{const u=await trophyLoad();if(u&&!T){T=make(u);await T.R.compileAsync(T.s,T.cam);T.R.setSize(8,10,false);T.R.render(T.s,T.cam);}}catch(e){console.warn('trophy',e);}}
// put the trophy for this place into a box of the page; it stops by itself when the box leaves the page
export async function trophy(box,place,still){try{const u=await trophyLoad();if(!u)throw new Error('no data');T??=make(u);const o=T;for(const e of o.dg)e.visible=e.userData.d===place;o.mats[0].color.setRGB(...COL[place]);o.mats[1].color.setRGB(...COL[place]).multiplyScalar(.92);o.mats[3].color.setRGB(...ENA[place]);
  await o.R.compileAsync(o.s,o.cam);if(!box.isConnected)return;cancelAnimationFrame(o.raf);box.append(o.c);box.classList.add('gl');const t0=performance.now();o.w=0;
  const draw=t=>{if(!box.isConnected||o.c.parentNode!==box)return;o.raf=requestAnimationFrame(draw);const pr=Math.min(devicePixelRatio||1,Q.mobile?2.5:2),w=Math.round(box.clientWidth*pr),h=Math.round(box.clientHeight*pr);if(!w||!h)return;if(w!==o.w||h!==o.h){o.w=w;o.h=h;o.R.setSize(w,h,false);o.cam.aspect=w/h;o.cam.updateProjectionMatrix();}
   const a=(t-t0)/1000;const f=(a-1.7)*.85;o.g.rotation.y=still??f-.36*Math.sin(2*f)-6.283*Math.exp(-a*2.6);/* lingers with the number in front */o.R.render(o.s,o.cam);};draw(t0);}catch(e){console.warn('trophy',e);box.classList.add('old');}}
