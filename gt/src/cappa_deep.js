// カッパドキア: the city under the ground. A gallery winds down round a great shaft open to the sky, arches on the inside, rooms and lamps on the outside, then a hall
import * as THREE from 'three';import {Q,clamp,lerp,sst} from './core.js';import {RD} from './road.js';import {part,merge} from './items.js';import {yawAt} from './world.js';
import {I,SH} from './cappa.js';import {DRK,GLD,PI,WOD,block,bx,cy,mx,wall} from './italy_kit.js';
import {BLK,CRE,MIN,PL,STN,TUF,arch,chapel,mineM,pot,potTree,plants,rod,wheel} from './cappa_kit.js';import {HOLE,roof} from './cappa_land.js';
// a surface drawn along the road from a list of [side, height, kind] that may change from place to place
export const swp=(K,a,b,f,m)=>{for(let s=a;s<b;s+=32){const e=Math.min(b,s+32),p=[],r=[],ix=[];let n=0;for(let i=s;i<=e;i++){const L=f(i);n=L.length;for(const[l,h,k]of L){p.push(...RD.P(i,l,h));r.push(i*RD.ds,l,k,h);}}for(let i=0;i<e-s;i++)for(let j=0;j<n-1;j++){const q=i*n+j;ix.push(q,q+1,q+n,q+1,q+n+1,q+n);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('ra',new THREE.BufferAttribute(new Float32Array(r),4));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();const o=K.add(g,m,{cast:1});o.userData.far=900;K.far.push(o);}};
export function deep(K,{J,iM,R}){const ds=RD.ds,{instS,ob0}=K,M0=mineM(),u0=I.u0,u1=I.u1;let a0=u0,best=1e9;const A=SH.a0*PI/180,ax=SH.x+Math.cos(A)*SH.r,az=SH.z+Math.sin(A)*SH.r;for(let i=u0-5;i<u0+60;i++){const d=Math.hypot(RD.x[i]-ax,RD.z[i]-az);if(d<best){best=d;a0=i;}}
 const a1=I.dn,turn=Math.round(2*PI*SH.r/ds),LI=11,BOT=84.3,LIP=142.4,w=i=>I.wid(i)+2,on=i=>i>=a0&&i<=a1,in2=i=>on(i)?LI:w(i);
 swp(K,u0-2,u1+2,i=>[[-w(i),0,0],[0,0,0],[in2(i),0,0]],M0);
 swp(K,u0,u1,i=>[[-w(i),-.1,1],[-w(i)-.25,2.5,1],[-w(i),5,1],[-w(i)+.5,roof(i)*.68,1]],M0);
 const top=i=>{const W=w(i),H=roof(i),e=in2(i);return[[-W+.5,H*.68,2],[-W*.72,H*.87,2],[-W*.36,H*.97,2],[0,H,2],[e*.36,H*.97,2],[e*.72,H*.87,2],[e-.3,H*.72,2]];};swp(K,u0,u1,top,M0);
 const sideW=i=>[[w(i),-.1,1],[w(i)+.25,2.5,1],[w(i),5,1],[w(i)-.3,roof(i)*.72,1]];swp(K,u0,a0,sideW,M0);swp(K,a1,u1,sideW,M0);
 // the inside of the shaft: the edge of every floor, and the rock between one turn and the next
 swp(K,a0,a1,i=>{const y=RD.y[RD.w(i)],lo=i>a1-turn?BOT-y:-6.6;return[[LI,1,1],[LI,Math.max(lo,-3),1],[LI,lo,1]];},M0);swp(K,a0,a1,i=>[[LI-.9,0,1],[LI-.9,1,1],[LI,1,1]],M0);
 swp(K,a0,Math.min(a1,a0+turn+1),i=>[[LI-.3,roof(i)*.72,1],[LI,roof(i)*.72,1],[LI,LIP-RD.y[RD.w(i)],1]],M0);
 swp(K,a0+turn,a1,i=>[[LI-.3,roof(i)*.72,1],[LI,roof(i)*.72,1],[LI,roof(i)+.2,1]],M0);
 {// arches on the inside
  const st=Math.round(12/ds),g=wall(st*ds*.86,10.4,1.3,[[0,1.9,4.1,5.2]],[.66,.55,.40],MIN,9).translate(0,-1,0),cap=merge([g,...[-1,1].map(e=>bx(1.5,.45,1.7,CRE,MIN,[e*st*ds*.43,5.0,0]))]),L=[];for(let i=a0+(st>>1);i<a1-2;i+=st){const p=RD.P(i,LI-.75,0);L.push(mx(p[0],p[1],p[2],yawAt(i*ds)));}instS(cap,iM,L,{far:420},200);}
 {// lamps, doors, store jars, the rolling doors kept in their slots
  const lamp=merge([arch(1.1,1.7,.5,[.72,.60,.44],MIN,.14),arch(.8,1.45,.5,DRK,PL,.18),part(new THREE.SphereGeometry(.24,12,7,0,2*PI,PI/2,PI/2),[.42,.20,.09],[0,.6,0,0],[0,.55,.34]),part(new THREE.SphereGeometry(.12,9,7).scale(1,1.9,1),[1,.58,.16],[0,.5,0,4],[0,.78,.34])]),
   room=merge([arch(3.4,4.3,.7,[.70,.58,.42],MIN,.22),arch(2.6,3.9,.6,[.34,.19,.085],[0,.9,0,.45],.28),arch(1.9,3.2,.5,[.62,.34,.13],[0,.9,0,.55],.285),arch(1.15,2.4,.4,[.95,.56,.22],[0,.9,0,.65],.29),...[0,1,2].map(j=>bx(2.6-.5*j,.09,.12,[.30,.18,.09],[0,.9,0,.3],[0,.18+j*.28,.33]))]),
   slot=merge([wheel(1.7,.6).rotateY(.0).translate(0,1.6,.45),arch(2.0,3.0,.6,[.22,.15,.09],[0,.9,0,.2],.2).translate(-3.0,0,0)]),jars=merge([pot(1.7,[.50,.25,.13],[.36,.17,.09]).translate(-.9,0,.7),pot(1.35,[.56,.32,.18],[.36,.17,.09]).translate(.5,0,.6),pot(1.0,[.44,.21,.11],[.64,.52,.36]).translate(1.5,0,.9)]),
   Ls=[[],[],[],[]],F=(s,l,h)=>{const i=Math.floor(s/ds),p=RD.P(i,l,h),e=l<0?0:PI;return mx(p[0],p[1],p[2],yawAt(s)+e);};
  for(let k=Math.ceil((u0+2)*ds/14);k<(u1-1)*ds/14;k++){const s=k*14,i=Math.floor(s/ds);Ls[0].push(F(s,-w(i)-.05,2.9));if(!on(i))Ls[0].push(F(s,w(i)+.05,2.9));const s2=s+7,j=Math.floor(s2/ds);if(j>=u1-3)continue;const t=k%4;Ls[t===0?2:t===2?3:1].push(F(s2,-w(j)-.05,0));if(!on(j))Ls[t===0?1:t===2?1:2].push(F(s2,w(j)+.05,0));}
  [lamp,room,slot,jars].forEach((g,k)=>instS(g,iM,Ls[k],{far:300,cast:0},140));}
 {// pillars with arches across the hall
  const q=[];for(const u of[.25,.5,.75]){const i=Math.round(lerp(I.dn+14,u1,u)),W=w(i),p=RD.P(i,0,0),H=roof(i),g=wall(W*2+1,H+.5,1.8,[[0,.05,W-1.3,H-W+.2>3?H-W+.2:3.4]],[.66,.55,.40],MIN,16);q.push(g.applyMatrix4(mx(p[0],p[1]-.4,p[2],yawAt(i*ds)+PI/2)));for(const e of[-1,1]){const c=RD.P(i,e*(W-1),0);q.push(cy(.7,.85,6.4,14,CRE,MIN,[c[0],c[1]+3.2,c[2]]),bx(2,.5,2,CRE,MIN,[c[0],c[1]+6.5,c[2]]));}}J(merge(q),500);}
 // ---- portals: rock-cut fronts at the two mouths
 for(const[i,e]of[[u0,-1],[u1,1]]){const p=RD.P(i,0,0),W=w(i),H=roof(i),g=[wall(W*2+14,H+7,2.4,[[0,.05,W-.3,Math.max(2.5,H-W+1.9)]],[.68,.57,.41],MIN,18).translate(0,-1.5,0),bx(W*2+15,.8,3.4,CRE,MIN,[0,H+4.9,0])];for(const s of[-1,1]){for(const x of[W+1.6,W+5.6])g.push(bx(1.1,H+1,.8,CRE,MIN,[s*x,(H+1)/2-1,-e*0+1.4]),bx(1.1,H+1,.8,CRE,MIN,[s*x,(H+1)/2-1,-1.4]),bx(1.7,.6,4,CRE,MIN,[s*x,H+.2,0]));for(const z of[1,-1]){const d=arch(2.0,3.4,.5,DRK,PL,.1);if(z<0)d.rotateY(PI);g.push(d.translate(s*(W+3.6),0,z*1.22));const d2=arch(1.5,2.2,.5,DRK,PL,.1);if(z<0)d2.rotateY(PI);g.push(d2.translate(s*(W+3.6),5.6,z*1.22));}}J(merge(g).applyMatrix4(mx(p[0],p[1],p[2],yawAt(i*ds)+PI/2)),1400);}
 // lids over the two mouths, where the ground is left out
 for(const[i,e]of[[u0,1],[u1,-1]]){const c=RD.P(i+Math.round(e*4/ds),0,0),W=w(i)+2,Y=RD.y[RD.w(i)]+roof(i)+4.3;J(merge([bx(13,1.2,W*2+4,[.35,.25,0],TUF,[0,0,0])]).applyMatrix4(mx(c[0],Y-.6,c[2],yawAt(i*ds))),900);}
 // ---- the top edge of the shaft, and a railing
 {const n=Q.mobile?40:72,q=[];const r=new THREE.LatheGeometry([[HOLE-.1,-6],[HOLE-.1,1.1],[HOLE+1.3,1.1],[HOLE+1.4,.15],[HOLE+5.5,.05],[HOLE+6.4,-1.8]].map(p=>new THREE.Vector2(...p)),n);q.push(part(r,STN,BLK,[SH.x,LIP-.9,SH.z]));for(let k=0;k<36;k++){const a=k/36*2*PI;q.push(bx(.9,.5,.9,CRE,BLK,[SH.x+Math.cos(a)*(HOLE+.6),LIP+.4,SH.z+Math.sin(a)*(HOLE+.6)],[0,-a,0]));}J(merge(q),1500);}
 // ---- the bottom: a round court with a church, a well, a pool, trees in the light
 {const Y=BOT+.35,q=[part(new THREE.CircleGeometry(HOLE+1,56).rotateX(-PI/2),[.60,.49,.35],BLK,[SH.x,Y,SH.z])];for(const[r,c]of[[31,CRE],[20,STN],[11,CRE]])q.push(part(new THREE.RingGeometry(r,r+1.1,56).rotateX(-PI/2),c,PL,[SH.x,Y+.03,SH.z]));
  q.push(cy(8.8,9.2,1.0,40,CRE,BLK,[SH.x,Y+.5,SH.z]),cy(8.1,8.1,.06,40,[.03,.16,.19],[0,.06,0,0],[SH.x,Y+1.0,SH.z]),cy(1.5,1.9,3.0,16,CRE,BLK,[SH.x,Y+1.5,SH.z]),cy(3.0,1.0,.6,24,CRE,BLK,[SH.x,Y+3.1,SH.z]),part(new THREE.SphereGeometry(.7,14,10),GLD,[1,.22,0,0],[SH.x,Y+4.0,SH.z]));
  const P=plants(),pt=potTree();for(let k=0;k<10;k++){const a=k/10*2*PI+.2,r=25.5,x=SH.x+Math.cos(a)*r,z=SH.z+Math.sin(a)*r;q.push(cy(1.5,1.7,.8,14,CRE,BLK,[x,Y+.4,z]));if(k%3===1)J(pt.clone().applyMatrix4(mx(x,Y+.8,z,a)),320,ob0);else K.grn.push([k%3?'apr':'pop2',mx(x,Y+.7,z,a,k%3?1:.75)]);}
  // little chapels cut into the foot of the wall, three ways
  const ch=chapel(0);ch.scale(.9,.9,.9);for(const a of[2.95,3.85,4.75]){J(ch.clone().applyMatrix4(mx(SH.x+Math.cos(a)*(HOLE-1.0),Y,SH.z+Math.sin(a)*(HOLE-1.0),a+PI/2)),420);}
  for(let k=0;k<26;k++){const a=R()*6.28,r=34+R()*6;q.push(pot(.9+R()*.9,[[.50,.24,.12],[.60,.34,.18],[.42,.19,.10]][k%3],[.66,.54,.38]).translate(SH.x+Math.cos(a)*r,Y,SH.z+Math.sin(a)*r));}J(merge(q),700);}
 {// ropes of lamps across the shaft
  const q=[];for(let k=0;k<5;k++){const a=k*1.27,y=LIP-3-k*9.2,p0=[SH.x+Math.cos(a)*HOLE,y,SH.z+Math.sin(a)*HOLE],p1=[SH.x-Math.cos(a)*HOLE,y-1,SH.z-Math.sin(a)*HOLE];let b=null;for(let j=0;j<=22;j++){const u=j/22,c=[lerp(p0[0],p1[0],u),lerp(p0[1],p1[1],u)-7*4*u*(1-u),lerp(p0[2],p1[2],u)];if(b)q.push(rod(b,c,.03,[.1,.08,.06],PL,3));b=c;if(j%2&&j<22){const C=[[1,.56,.16],[1,.30,.10],[.18,.62,.80],[.95,.80,.28]][(j+k)%4];q.push(part(new THREE.SphereGeometry(.34,10,8).scale(1,1.25,1),C,[0,.4,0,1.5],[c[0],c[1]-.75,c[2]]),cy(.18,.28,.16,8,GLD,[1,.3,0,0],[c[0],c[1]-.18,c[2]]));}}}J(merge(q),420,ob0);}
}
