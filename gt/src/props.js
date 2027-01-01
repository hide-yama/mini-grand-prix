// Roadside: start gantry, grandstand & crowd, paddock tents, flags, corner boards, Japanese road signs
import * as THREE from 'three';
import {U,LAY,mat,rng,clamp} from './core.js';
import {RD} from './road.js';
import {hAt} from './terrain.js';
const AT=1024;const old=L=>L.map(a=>[Math.round(RD.J?RD.J(a[0]):a[0]),...a.slice(1)]);
function atlas(){const c=document.createElement('canvas');c.width=c.height=AT;const x=c.getContext('2d');const F='"Helvetica Neue","Hiragino Sans","Noto Sans JP",Arial,sans-serif';const R=(a,b,w,h,f)=>{x.fillStyle=f;x.fillRect(a,b,w,h);};const T=(t,a,b,s,f,w=700,al='center',st='')=>{x.fillStyle=f;x.font=`${st} ${w} ${s}px ${F}`;x.textAlign=al;x.textBaseline='middle';x.fillText(t,a,b);};
 // 0: gantry banner 1024x128
 R(0,0,1024,128,'#b5121b');R(0,0,1024,10,'#f4f1ea');R(0,118,1024,10,'#f4f1ea');T('MINI TOURING GRAND PRIX',512,66,62,'#fff',800);for(let i=0;i<8;i++)for(let j=0;j<4;j++){if((i+j)&1){R(i*14,10+j*27,14,27,'#111');R(1024-112+i*14,10+j*27,14,27,'#111');}else{R(i*14,10+j*27,14,27,'#fff');R(1024-112+i*14,10+j*27,14,27,'#fff');}}
 // 1: chevron 128x128 pointing right (at 0,128); pointing left via flipped uv
 R(0,128,128,128,'#f2f2ee');x.fillStyle='#c3151c';x.beginPath();x.moveTo(20,138);x.lineTo(66,138);x.lineTo(112,192);x.lineTo(66,246);x.lineTo(20,246);x.lineTo(66,192);x.fill();
 // 2: guide signs 384x256
 const G=(X,Y,a,b,c)=>{R(X,Y,384,256,'#fff');R(X+6,Y+6,372,244,'#0b3f8f');T(a,X+150,Y+62,46,'#fff',700);T(b,X+150,Y+128,46,'#fff',700);T(c,X+150,Y+196,46,'#fff',700);T('↑',X+330,Y+62,60,'#fff');T('↗',X+330,Y+128,60,'#fff');T('↑',X+330,Y+196,60,'#fff');};
 G(0,256,...(RD.cfg.sg?.[0]||['海岸通り','みさき灯台','峠'])); G(384,256,...(RD.cfg.sg?.[1]||['峠のトンネル','赤い橋','海岸通り']));
 // 3: warning diamonds 128
 const D=(X,Y,f)=>{x.save();x.translate(X+64,Y+64);x.rotate(Math.PI/4);R(-44,-44,88,88,'#f6c40e');x.strokeStyle='#111';x.lineWidth=4;x.strokeRect(-39,-39,78,78);x.restore();x.save();x.translate(X+64,Y+64);x.strokeStyle='#111';x.lineWidth=9;x.lineJoin='round';f();x.restore();};
 const ar=(s)=>()=>{x.beginPath();x.moveTo(-10*s,28);x.lineTo(-10*s,0);x.quadraticCurveTo(-10*s,-14,8*s,-14);x.lineTo(14*s,-14);x.stroke();x.fillStyle='#111';x.beginPath();x.moveTo(30*s,-14);x.lineTo(10*s,-28);x.lineTo(10*s,0);x.fill();};
 D(128,128,ar(1));D(256,128,ar(-1));
 // 4: banners for the barriers 256x64
 [['#f4f1ea','#b5121b','PICCADILLY'],['#14302a','#f4f1ea','COOPER'],['#f4f1ea','#111','MINI GP'],['#b5121b','#fff','5 DOOR']].forEach((b,i)=>{R(384+(i&1)*256,128+(i>>1)*64,256,64,b[0]);T(b[2],512+(i&1)*256,160+(i>>1)*64+2,40,b[1],800);});
 // 5: flags 128x96: chequered, red, union-like, white
 for(let i=0;i<8;i++)for(let j=0;j<6;j++)R(i*16,512+j*16,16,16,(i+j)&1?'#111':'#fff');R(128,512,128,96,'#b5121b');T('MINI',192,562,44,'#fff',800);
 {const X=256,Y=512;R(X,Y,128,96,'#0b2a6b');x.save();x.beginPath();x.rect(X,Y,128,96);x.clip();x.lineCap='butt';for(const[c,w]of[['#fff',20],['#c3151c',7]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.lineTo(X+128,Y+96);x.moveTo(X+128,Y);x.lineTo(X,Y+96);x.stroke();}R(X+50,Y,28,96,'#fff');R(X,Y+34,128,28,'#fff');R(X+56,Y,16,96,'#c3151c');R(X,Y+40,128,16,'#c3151c');x.restore();}
 // 6: people 64x128 ×8 (front) : drawn shapes with alpha
 const r=rng(5);const cl=['#c3151c','#f4f1ea','#1f4e8c','#1a1a1c','#e0a21a','#2f6b45','#7b3f8c','#d86a2a','#5d7fa3','#e8c9c0'],hr=['#17120f','#2b1c14','#0e0e10','#4a3423'];
 for(let i=0;i<16;i++){const X=(i%16)*64,Y=640;const s=cl[r()*cl.length|0],h=hr[r()*4|0],p=['#23262d','#3a4a63','#8a7f6c','#1b1b1d'][r()*4|0];const wv=r()<.45;x.save();x.translate(X+32,Y);x.fillStyle=p;x.fillRect(-11,74,9,48);x.fillRect(2,74,9,48);x.fillStyle='#ddd';x.fillRect(-13,120,12,7);x.fillRect(2,120,12,7);x.fillStyle=s;x.beginPath();x.roundRect(-15,32,30,46,8);x.fill();x.strokeStyle=s;x.lineWidth=8;x.lineCap='round';x.beginPath();if(wv){x.moveTo(-13,38);x.lineTo(-22,16);x.moveTo(13,38);x.lineTo(23,14);}else{x.moveTo(-14,40);x.lineTo(-18,64);x.moveTo(14,40);x.lineTo(18,64);}x.stroke();x.fillStyle='#d9a886';if(wv){x.beginPath();x.arc(-23,11,4.5,0,7);x.arc(24,9,4.5,0,7);x.fill();}x.beginPath();x.ellipse(0,18,8.5,10.5,0,0,7);x.fill();x.fillStyle=h;x.beginPath();x.ellipse(0,13,9.5,9,0,Math.PI,0);x.fill();x.fillRect(-9.5,12,3.5,8);x.fillRect(6,12,3.5,8);if(r()<.3){x.fillStyle=cl[r()*5|0];x.beginPath();x.ellipse(0,10,10,7,0,Math.PI,0);x.fill();x.fillRect(-11,9,22,3);}x.restore();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t;}
export function buildProps(scene){const {box,quad}=RD.tools,P=RD.PV,w=RD.w;const up=[0,1,0];const ax=i=>{i=w(i);return[[RD.tx[i],RD.gr[i],RD.tz[i]],up,[-RD.tz[i],0,RD.tx[i]]];};const r=rng(77);
 const pos=[],nor=[],uv=[],kd=[],ix=[];RD.clear=[];
 const dec=(c,X,Y,hw,hh,u,n,k=0,two=true)=>{ // textured card
  const o=pos.length/3;const q=(a,b)=>pos.push(c[0]+X[0]*hw*a+Y[0]*hh*b,c[1]+X[1]*hw*a+Y[1]*hh*b,c[2]+X[2]*hw*a+Y[2]*hh*b);q(-1,-1);q(1,-1);q(1,1);q(-1,1);const[a,b,d,e]=u.map(v=>v/AT);uv.push(a,b+e,a+d,b+e,a+d,b,a,b);for(let i=0;i<4;i++){nor.push(...n);kd.push(k,k===2?r():i>1?1:0,i===1||i===2?1:0);}ix.push(o,o+1,o+2,o,o+2,o+3);};
 const S=.45,ST=[.62,.63,.64],DK=[.05,.05,.055];const gr=(i,l)=>{const p=P(i,l,0);p[1]=hAt(p[0],p[2]);return p;};
 // start gantry at 20 m
 {const i=10,A=ax(i);for(const s of[-1,1]){const c=P(i,s*6.9,0);for(const[a,b]of[[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]])box([c[0]+A[0][0]*a+A[2][0]*b,c[1]+3.1,c[2]+A[0][2]*a+A[2][2]*b],...A,.04,3.7,.04,ST,[.2,.4,0,0]);for(let y=-.2;y<6.6;y+=.62)box([c[0],c[1]+y,c[2]],...A,.32,.022,.32,ST,[.2,.4,0,0]);box([c[0],c[1]-.3,c[2]],...A,.7,.3,.7,[.5,.5,.48],[0,.9,1,0]);}
  for(const y of[6.1,7.35])for(const a of[-.3,.3])box(P(i,0,y,a),...A,.05,.05,7.2+RD.Ea[10],ST,[.2,.4,0,0]);for(let l=-6.8-RD.Ea[10];l<7+RD.Ea[10];l+=.85)box(RD.P(i,l,6.72),...A,.30,.62,.022,ST,[.2,.4,0,0]);
  const b=P(i,0,6.72,-.38);dec(b,A[2],up,6.2,.74,[0,0,1024,128],A[0].map(v=>-v));const b2=P(i,0,6.72,.38);dec(b2,A[2].map(v=>-v),up,6.2,.74,[0,0,1024,128],A[0]);
  for(let k=0;k<5;k++){const q=P(i,-1.2+k*.6,5.72,-.34);box(q,...A,.10,.17,.17,DK,[0,.4,0,0]);const e=P(i,-1.2+k*.6,5.72,-.45);box(e,...A,.012,.11,.11,[.9,.03,.02],[0,.3,0,0]);}
  for(const s of[-1,1])for(const l of[2.6,4.6])box(P(i,s*l,5.95,-.2),...A,.14,.10,.3,[1,.97,.9],[0,.3,0,6]);}
 // grandstand on the hill side, before the line
 const i0=RD.M-58,i1=RD.M-14;const stand=(a,b,sd,rows)=>{for(let i=a;i<b;i+=6){const m=i+3,A=ax(m);const yb=P(m,0,0)[1];for(let q=0;q<rows;q++){const l=sd*(10.4+q*.95);const y=yb+.9+q*.52;box(P(m,l,0).map((v,k)=>k===1?(y-1.6):v),...A,6.0,1.6,.475,q&1?[.60,.61,.62]:[.55,.56,.57],[0,.8,1,0]);
    for(let k=0;k<11;k++){if(r()<.18)continue;const hh=.84+.1*r();const f=-5.6+k*1.09+r()*.3;const c=P(m,l+sd*.05,0,f);c[1]=y+hh;const u=[(r()*16|0)*64,640,64,128];dec(c,A[2].map((v,j)=>A[0][j]*(sd<0?1:-1)*(1)),up,.42*hh/.84,hh,u,A[2].map(v=>-v*sd),2);}}
    const l=sd*(10.4+rows*.95+.3);const top=yb+rows*.52;for(const f of[-5.9,5.9])box([...P(m,l,0,f)].map((v,k)=>k===1?top+1.2:v),...A,.09,4.6,.09,ST,[.2,.4,0,0]);
    const c=P(m,sd*(10.4+rows*.95*.55),0);c[1]=top+5.7;const Z=[A[2][0],.12*sd*-1*-1,A[2][2]];box(c,A[0],up,Z,6.02,.06,rows*.62,[.70,.08,.07],[0,.5,0,0]);
    const u=[384+((i/6|0)&1)*256,128+(((i/6|0)>>1)&1)*64,256,64];const fr=P(m,sd*9.75,0);fr[1]=yb+.55;box(fr.slice(),...A,6.0,.62,.04,[.8,.8,.8],[0,.6,0,0]);for(const f of[-3,3]){const g=P(m,sd*9.69,0,f);g[1]=yb+.62;dec(g,A[0].map(v=>v*(sd<0?1:-1)),up,2.0,.5,u,A[2].map(v=>-v*sd));}}
   for(let i=a-2;i<b+2;i+=3){const c=P(i,sd*(10.4+rows*.5),0);RD.clear.push([c[0],c[2],rows*.6+7]);}};
 if(!RD.cfg.nostand){stand(i0,i1,-1,9);stand(14,38,-1,7);}
 // flags along the straight, tents opposite
 const FL=[[0,512,128,96],[128,512,128,96],[256,512,128,96]];let n=0;for(let i=-60;i<62;i+=9){for(const sd of[-1,1]){if(!RD.cfg.nostand&&sd<0&&i>-60&&i<38&&(i<-12||i>12))continue;const c=gr(i,sd*8.2);const y=P(i,sd*6,0)[1];c[1]=Math.max(c[1],y-1.2);box([c[0],y+2.4,c[2]],...ax(i),.03,3.6,.03,ST,[.5,.35,0,0]);const A=ax(i);dec([c[0]+A[0][0]*.68,y+5.45,c[2]+A[0][2]*.68],A[0],up,.65,.48,FL[n++%3],A[2].map(v=>-v*sd),3);}}
 // chevrons on the outside of tight corners, warning signs before them
 for(let i=0;i<RD.M;i++){const k=RD.k[i],a=Math.abs(k);if(RD.fl[i])continue;const s=Math.sign(k)||1;if(a>.0105&&i%6===0){const l=-s*6.75;const p=P(i,l,1.62);const A=ax(i);const d=A[0].map((v,j)=>-(v*.82+A[2][j]*s*.57*1));const N=[d[0],0,d[2]];const X=[-N[2],0,N[0]];dec(p,X,up,.34,.34,s>0?[128,128,-128,128]:[0,128,128,128],N,1);box([p[0]-N[0]*.04,p[1]-.5,p[2]-N[2]*.04],...A,.03,.85,.03,ST,[.3,.4,0,0]);
   }
  if(a>.0095&&Math.abs(RD.k[w(i-1)])<=.0095){let ok=1;for(let j=2;j<46;j++)if(Math.abs(RD.k[w(i-j)])>.0095)ok=0;if(ok&&!RD.fl[w(i-42)]){const q=i-42,A=ax(q);const p=P(q,-6.7,2.35);const N=A[0].map(v=>-v);dec(p,A[2],up,.62,.62,s>0?[128,128,128,128]:[256,128,128,128],[N[0],0,N[2]],1);box([p[0]+A[0][0]*.05,p[1]-1.3,p[2]+A[0][2]*.05],...A,.035,1.5,.035,ST,[.3,.4,0,0]);}}}
 // big blue guide signs on arms over the left lane
 for(const[i,u]of RD.cfg.signs||old([[150,[0,256,384,256]],[1080,[384,256,384,256]],[2150,[384,256,384,256]],[3180,[0,256,384,256]]])){const A=ax(i);if(RD.fl[i])continue;const p=P(i,-6.9,0);box([p[0],p[1]+3,p[2]],...A,.10,3.4,.10,ST,[.4,.4,0,0]);box(P(i,-4.7,6.1),...A,.06,.06,2.3,ST,[.4,.4,0,0]);const N=A[0].map(v=>-v);dec(P(i,-3.9,5.75,-.12),A[2],up,1.65,1.1,u,[N[0],0,N[2]],1);}
 // small groups of spectators behind the rail
 for(const[i,sd,nn]of RD.cfg.spect||old([[640,-1,9],[1004,-1,8],[1290,-1,10],[1498,1,8],[1840,-1,9],[3120,-1,10],[3420,-1,12]]))for(let k=0;k<nn;k++){const j=i+(r()*14|0),l=sd*(7.4+r()*1.6);if(RD.fl[w(j)])continue;const c=gr(j,l);const y=P(j,sd*6,0)[1];if(Math.abs(c[1]-y)>1.4)continue;if(RD.cfg.spy)c[1]=y+RD.cfg.spy;const hh=.80+.1*r();c[1]+=hh;const A=ax(j);dec(c,A[0].map(v=>v*(sd<0?1:-1)),up,.42,hh,[(r()*16|0)*64,640,64,128],A[2].map(v=>-v*sd),2);RD.clear.push([c[0],c[2],2.6]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setAttribute('kd',new THREE.BufferAttribute(new Float32Array(kd),3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));
 const V=`in vec3 kd;out vec3 vW,vN,vK;out vec2 vU;void main(){vec3 p=position;if(kd.x>1.5&&kd.x<2.5)p.y+=max(0.,sin(uTime*(4.+3.*kd.y)+kd.y*40.))*.09*step(.45,kd.y);if(kd.x>2.5){float a=kd.z;p+=normal*sin(uTime*6.-a*5.+p.x*.7)*.14*a;p.y-=a*.06;}vW=p;vN=normal;vU=uv;vK=kd;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const m=mat({name:'props',side:THREE.DoubleSide,uniforms:{uA:{value:atlas()}},vs:V,fpre:'in vec3 vW,vN,vK;in vec2 vU;uniform sampler2D uA;',fs:`void main(){vec4 t=texture(uA,vU);if(t.a<.5)discard;vec3 v=normalize(uCam-vW),n=normalize(vN);bool bk=dot(n,v)<0.;if(bk)n=-n;vec3 al=t.rgb*(vK.x>1.5&&vK.x<2.5?.52:.72);if(bk&&vK.x>.5&&vK.x<1.5)al=vec3(.45);Surf s=Surf(al,n,.6,vec3(.03),1.,vK.x>2.5?.6:0.,0.);float sh;vec3 c=shade(s,vW,v,sh);oC=vec4(atmos(c,vW),1.);}`,dpre:'in vec2 vU;uniform sampler2D uA;',dfs:'void main(){if(texture(uA,vU).a<.5)discard;oC=vec4(1.);}'});
 const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.userData.cast=true;me.layers.enable(LAY.CUBE);me.renderOrder=12;scene.add(me);return me;}
