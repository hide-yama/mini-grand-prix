// シチリア: the island itself. Coast from the map, mountains at their real places, the ground near the road, the sea, the towns house by house
import * as THREE from 'three';import {Q,clamp,lerp,sst,rng} from './core.js';import {RD} from './road.js';import {part} from './items.js';
import {I,ET,cone} from './sicilia.js';import {COAST,CALA} from './sicilia_map.js';
import {OBJ,PI,WV} from './italy_kit.js';import {CITY,area} from './city.js';
export const T=(lat,lon)=>[(lon-14)*1002.27,(37.6-lat)*1261.25];
// ---- how far from the sea, on a grid; negative in the water
const X0=-1900,Z0=-1120,CS=20,NX=185,NZ=136;let SD=null;
const ins=(x,z)=>{let c=false;for(const r of COAST)for(let i=0,n=r.length/2,j=n-1;i<n;j=i++){const a=r[i*2],b=r[i*2+1],d=r[j*2],e=r[j*2+1];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c;}return c;};
const grid=()=>{SD=new Float32Array(NX*NZ).fill(1e9);for(const r of COAST)for(let i=0,n=r.length/2,j=n-1;i<n;j=i++){const a=r[j*2],b=r[j*2+1],u=r[i*2]-a,v=r[i*2+1]-b,l=u*u+v*v||1,R=400,i0=clamp(Math.floor((Math.min(a,a+u)-R-X0)/CS),0,NX-1),i1=clamp(Math.ceil((Math.max(a,a+u)+R-X0)/CS),0,NX-1),k0=clamp(Math.floor((Math.min(b,b+v)-R-Z0)/CS),0,NZ-1),k1=clamp(Math.ceil((Math.max(b,b+v)+R-Z0)/CS),0,NZ-1);
  for(let p=i0;p<=i1;p++)for(let q=k0;q<=k1;q++){const x=X0+p*CS-a,z=Z0+q*CS-b,t=clamp((x*u+z*v)/l,0,1),d=(x-u*t)**2+(z-v*t)**2,k=p*NZ+q;if(d<SD[k])SD[k]=d;}}
 for(let p=0;p<NX;p++)for(let q=0;q<NZ;q++){const k=p*NZ+q,d=Math.min(400,Math.sqrt(SD[k]));SD[k]=ins(X0+p*CS,Z0+q*CS)?d:-d;}};
export const sd=(x,z)=>{const a=clamp((x-X0)/CS,0,NX-1.01),b=clamp((z-Z0)/CS,0,NZ-1.01),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=i*NZ+j;return lerp(lerp(SD[k],SD[k+1],v),lerp(SD[k+NZ],SD[k+NZ+1],v),u)+(x>1060?85*Math.exp(-(((z+170)/150)**2))*sst(1060,1180,x)+62*Math.exp(-(((z+345)/75)**2))*sst(1150,1230,x):0);};
// ---- mountains: latitude, longitude, real height, width here
const PK=[[38.035,12.592,750,44],[38.166,13.354,606,40],[38.115,13.266,1050,46],[38.001,12.859,1064,50],[38.056,12.776,1110,42],[37.992,13.262,1333,60],[37.856,13.394,1613,85],[37.69,13.175,1180,80],[37.653,13.418,1436,70],[37.619,13.608,1578,85],[37.745,13.33,1420,60],[37.944,13.734,1326,48],[37.894,14.025,1979,105],[37.868,13.93,1750,80],[37.906,14.524,1686,95],[37.932,14.695,1847,110],[37.985,14.85,1500,90],[37.995,15.146,1340,70],[38.083,15.363,1279,70],[38.15,15.44,1000,55],[37.565,14.28,931,46],[37.49,14.06,727,60],[37.464,14.398,880,60],[37.505,14.638,760,46],[37.117,14.82,986,100],[36.98,14.76,800,90],[37.24,14.51,690,60],[37.31,13.60,360,46],[37.43,13.50,800,70],[37.75,13.75,1000,90],[37.72,14.25,1100,90],[37.80,14.45,1200,90],[37.96,12.96,826,40],[37.94,12.84,420,44]].map(([a,b,h,w])=>[...T(a,b),h*.045,w]);
const fb=(x,z)=>Math.sin(x*.021+1.3*Math.sin(z*.013))*Math.sin(z*.024+1.1*Math.sin(x*.017))*.6+Math.sin(x*.053+z*.031)*Math.sin(z*.047-x*.026)*.3+Math.sin(x*.11-z*.07)*.1;
const G=(x,z,a,b,r)=>Math.exp(-((x-a)**2+(z-b)**2)/(r*r));
export const etna=(x,z)=>{const dx=x-ET[0],dz=z-ET[1],r=Math.hypot(dx,dz),a=Math.atan2(dz,dx);const pk=(a,b,w,t)=>{const q=Math.hypot(dx-a,dz-b);return t*Math.max(0,1-q/w)-t*1.1*Math.max(0,1-q/(w*.3));};return cone(r)+Math.max(0,pk(56,54,46,40),pk(-52,-58,44,34))+sst(75,150,r)*sst(620,260,r)*(3.2*Math.sin(a*9+r*.02)+2.2*Math.sin(a*21-r*.05));};
export const raw=(x,z)=>{const d=sd(x,z);if(d<-30)return -9;const sh=sst(-4,16,d)*3.4-2;if(d<-3)return sh+d*.2;const f=fb(x,z);let h=19*sst(8,240,d)*(1-.8*G(x,z,905,190,150))*(1-.7*sst(-950,-1300,x))*(1-.7*G(x,z,230,620,150))+6*f*sst(25,140,d);
 for(const p of PK){const q=((x-p[0])**2+(z-p[1])**2)/(p[3]*p[3]);if(q<7)h+=Math.max(0,p[2]-14)*Math.exp(-q)*(1+.22*f);}
 h*=sst(-2,46,d);const e=etna(x,z);if(e>.5)h=Math.max(h,0)*sst(380,520,Math.hypot(x-ET[0],z-ET[1]))+e*sst(-6,58,d);return sh+Math.max(0,h);};
// ---- special places
export const TUR={a:0,b:0};const S2=(x,z,i)=>{const p=RD.P(i,0,0),t=[RD.tx[RD.w(i)],RD.tz[RD.w(i)]],u=(x-p[0])*t[0]+(z-p[2])*t[1],v=-(x-p[0])*t[1]+(z-p[2])*t[0];return[u,v];};
export const pans=(x,z)=>sst(-1562,-1548,x)*sst(-1352,-1368,x)*sst(-452,-440,z)*sst(-188,-204,z);
const turchi=(x,z)=>sst(-668,-630,x)*sst(-430,-470,x)*sst(330,345,z);
let N=null,FL=null;const C=24,BL=36,RG=[];
export const roadSkip=(i)=>i>I.g1-1&&i<I.l1+1||i>I.g2-1&&i<I.l2+1||i>I.br-24&&i<I.br+24;
export function init(){if(SD)return;grid();N=new Map;FL=new Set;for(let i=I.s0-50;i<RD.M+I.end;i+=2){const j=RD.w(i);if(roadSkip(j))continue;const a=Math.floor(RD.x[j]/C),b=Math.floor(RD.z[j]/C),k=a*4099+b;if(!N.has(k))N.set(k,[]);N.get(k).push(j);for(let p=-2;p<=2;p++)for(let q=-2;q<=2;q++)FL.add((a+p)*4099+b+q);}
 const c=RD.P(I.fin+3,0,0);Object.assign(TH,{x:c[0],y:c[1],z:c[2],yw:Math.atan2(RD.tz[I.fin+3],RD.tx[I.fin+3])});clear.push([c[0],c[2],46]);}
// nearest stretch of road: [distance, index]
export const nearR=(x,z)=>{const a=Math.floor(x/C),b=Math.floor(z/C);if(!FL.has(a*4099+b))return[1e3,0];let m=1e9,w=0;for(let i=a-2;i<=a+2;i++)for(let k=b-2;k<=b+2;k++){const l=N.get(i*4099+k);if(l)for(const j of l){const e=(RD.x[j]-x)**2+(RD.z[j]-z)**2;if(e<m){m=e;w=j;}}}return[Math.sqrt(m),w];};
// level ground under the big buildings: x, z, radius, height
export const pads=[];
export const H=(x,z)=>{let h=raw(x,z);for(const p of pads){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+26)h=lerp(p[3],h,sst(p[2],p[2]+26,d));}const pn=pans(x,z);if(pn>0)h=lerp(h,1.15,pn);const[m,j]=nearR(x,z);if(m<1e3){const wd=I.wid(j)+(j>I.mo-8&&j<I.mo2+8?16:j>I.se-16&&j<I.se2+16?9:j>I.vc-10&&j<I.vc2+10?15:j>I.ta-8&&j<I.end?6:3.4),d=m-wd,bl=Math.min(BL,48-wd);if(d<bl){const t=clamp(d/bl,0,1);h=lerp(RD.y[j]-.45,h,t*t*(3-2*t));}
  // the white cliff: steps from the road down to the sea
  const tu=turchi(x,z);if(tu>0&&j>I.tu-30&&j<I.vt+6){const[,v]=S2(x,z,j);if(v>I.wid(j)+1){const y=RD.y[j]-.45,q=clamp((v-I.wid(j)-2)/46,0,1),n=.10*Math.sin(x*.11)+.05*Math.sin(x*.31+z*.2);let s=y+.5-(y+4.5)*Math.pow(clamp(q+n*q,0,1.1),1.15);const st=1.7;s=(Math.floor(s/st)+sst(.0,.30,s/st-Math.floor(s/st)))*st;h=lerp(h,s,tu);}}}
 // the gorge below Ragusa, the crater
 {const[u,v]=S2(x,z,(I.g1+I.l1)>>1);if(Math.abs(u)<22&&Math.abs(v)<170){const k=sst(17.5,12.5,Math.abs(u)+1.5*Math.sin(v*.16))*sst(165,90,Math.abs(v));h-=k*(34+4*Math.sin(v*.1));}}
 {const r=Math.hypot(x-ET[0]+4,z-ET[1]-5),w=r+1.2*Math.sin(Math.atan2(z-ET[1],x-ET[0])*7);if(w<20)h-=32*sst(18.5,12,w);}
 {const d=Math.hypot(x-TH.x,z-TH.z);if(d<50)h=lerp(TH.y-.45,h,sst(39.5,48,d));}
 return h;};
export const TH={};
export const gy=(x,z)=>Math.max(.3,H(x,z));
// how much of a town is here, 0..1
let TM=null;const townAt=(x,z)=>{if(!TM){TM=new Map;for(const b of CITY.b){let a=0,c=0;for(const p of b.r){a+=p[0]/b.r.length;c+=p[1]/b.r.length;}const k=Math.floor(a/32)*4099+Math.floor(c/32);if(!TM.has(k))TM.set(k,[]);TM.get(k).push([a,c]);}}let s=0;const a=Math.floor(x/32),b=Math.floor(z/32);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const p of TM.get(i*4099+j)||[]){const d=Math.hypot(p[0]-x,p[1]-z);if(d<30)s+=1-d/30;}return sst(.25,1.1,s);};
// ---- mesh of the land, in squares; fine where the road is near
export function land(K,mat){const S=120,far=[];for(let X=-1800;X<1740;X+=S)for(let Z=-960;Z<1440;Z+=S){let any=false;for(let a=0;a<=S;a+=20)for(let b=0;b<=S&&!any;b+=20)if(sd(X+a,Z+b)>-26)any=true;let cl=0;for(const[x,z]of[[20,20],[60,20],[100,20],[20,60],[60,60],[100,60],[20,100],[60,100],[100,100]]){const[m]=nearR(X+x,Z+z);if(m<1e3)cl=1;}if(!any&&!cl)continue;
  const top=Math.hypot(X+60-ET[0],Z+60-ET[1])<130,tk=X<-440&&X>-680&&Z>230&&Z<440,n=cl?(tk?(Q.mobile?48:80):Q.mobile?24:top?48:36):Q.mobile?10:14,s=S/n,m=n+3,P=new Float32Array(m*m*3),NN=new Float32Array(m*m*3),h=new Float32Array(m*m),ix=[];for(let i=0;i<m;i++)for(let j=0;j<m;j++)h[i*m+j]=H(X+(i-1)*s,Z+(j-1)*s);
  let hi=-1e9;for(let i=0;i<m;i++)for(let j=0;j<m;j++){const ci=clamp(i,1,n+1),cj=clamp(j,1,n+1),k=i*m+j,y=h[ci*m+cj];hi=Math.max(hi,y);const a=h[(ci+1)*m+cj]-h[(ci-1)*m+cj],b=h[ci*m+cj+1]-h[ci*m+cj-1],l=Math.hypot(a,2*s,b);NN[k*3]=-a/l;NN[k*3+1]=2*s/l;NN[k*3+2]=-b/l;P[k*3]=X+(ci-1)*s;P[k*3+1]=y-(ci!==i||cj!==j?cl?4:12:0);P[k*3+2]=Z+(cj-1)*s;}if(hi<-1.5)continue;
  for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m*m*2),2));g.setIndex(ix);g=part(g,[.5,.5,.5],[0,.9,0,0]);{const ps=g.attributes.position,cl2=g.attributes.col;for(let i=0;i<ps.count;i++)cl2.setX(i,townAt(ps.getX(i),ps.getZ(i)));}g.computeBoundingSphere();const e=K.add(g,mat,{cast:cl&&top?1:0,cube:cl});e.userData.far=Q.mobile?1900:4200;K.far.push(e);}}
export const landM=()=>OBJ({fs:`vec2 p=vW.xz;float d=distance(vW,uCam),fd=exp(-d*.02);float g=texture(uNoise,p*.0061).g,g2=texture(uNoise,p*.05).r,g3=texture(uNoise,p*.35).b,gl=texture(uNoise,p*.0013+.37).r;vec2 eq=p-vec2(${ET[0]}.,${ET[1]}.);float er=length(eq),ea=atan(eq.y,eq.x);
 // patchwork of wheat, green corn, ploughed earth and olive groves
 vec2 w=p+22.*vec2(texture(uNoise,p*.004).r-.5,texture(uNoise,p*.004+.5).g-.5),c=w/vec2(46.,34.);c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),f=abs(fract(c)-.5);float h=h12(id),h2=h12(id+7.);vec3 wh=mix(vec3(.42,.30,.085),vec3(.54,.41,.14),h2),gn=mix(vec3(.085,.135,.028),vec3(.16,.20,.05),h2),er1=mix(vec3(.25,.15,.08),vec3(.33,.22,.13),h2);vec3 fl=h<.44?wh:h<.74?gn:h<.88?er1:vec3(.20,.20,.07);float rw=.5+.5*sin((h2<.5?w.x:w.y)*(h<.44?2.1:1.4));fl*=mix(1.,.74+.36*rw,exp(-d*.012));fl=mix(fl,vec3(.10,.12,.04),smoothstep(.455,.49,max(f.x,f.y))*.8);
 vec3 mq=mix(vec3(.10,.125,.035),vec3(.30,.26,.11),smoothstep(.38,.66,g+.3*(g2-.5)));float fm=smoothstep(.90,.955,n.y)*smoothstep(3.,7.,vW.y)*smoothstep(62.,40.,vW.y+18.*(g-.5))*smoothstep(.34,.44,gl+.12);al=mix(mq,fl,fm)*(.55+.8*mix(.5,g3,.4+.6*fd));
 // woods high up, rock on the slopes, sand by the sea
 al=mix(al,mix(vec3(.035,.065,.018),vec3(.07,.10,.03),g3),smoothstep(38.,58.,vW.y+26.*(g2-.5)));al=mix(al,mix(mix(vec3(.40,.34,.25),vec3(.58,.52,.41),g2),mix(vec3(.060,.052,.050),vec3(.13,.105,.092),g2),smoothstep(430.,340.,er))*(.6+.6*g3),smoothstep(.74,.56,n.y+.14*(g3-.5)));al=mix(al,mix(vec3(.62,.52,.34),vec3(.72,.62,.44),g2)*(.8+.3*g3),smoothstep(3.1,1.9,vW.y+.9*(g2-.5)));
 // Etna: woods and vineyards at the foot, then black and red lava
 {float nz=texture(uNoise,vec2(ea*1.6,er*.004)).r,fl2=texture(uNoise,vec2(ea*5.,er*.011)).g;float hv=vW.y+34.*(nz-.5)+14.*(g2-.5);float on=smoothstep(430.,330.,er);vec3 lv=mix(vec3(.026,.024,.025),vec3(.075,.066,.062),g3*.7+.3*fl2);lv=mix(lv,vec3(.17,.065,.035),smoothstep(.52,.72,fl2+.2*(g2-.5))*smoothstep(95.,165.,vW.y)*.8);lv=mix(lv,vec3(.30,.26,.10),smoothstep(.62,.75,g2)*smoothstep(150.,70.,vW.y)*.5);al=mix(al,lv,on*smoothstep(50.,86.,hv));
  al=mix(al,vec3(.42,.33,.06),on*smoothstep(62.,30.,er)*smoothstep(.50,.66,g2+.3*(g3-.5))*.55);}
 // the white marl of the Scala dei Turchi
 {float tq=smoothstep(-672.,-640.,p.x)*smoothstep(-428.,-462.,p.x)*smoothstep(338.,350.,p.y+8.*(g2-.5))*smoothstep(-.5,.7,vW.y);float ln=.5+.5*sin(vW.y*11.+g2*2.);float sp=smoothstep(.93,.60,n.y);al=mix(al,mix(vec3(.88,.86,.80),vec3(.62,.58,.50),sp*(.55+.45*ln))*(.80+.20*g3),tq);}
 {float pq=smoothstep(-1562.,-1548.,p.x)*smoothstep(-1352.,-1368.,p.x)*smoothstep(-452.,-440.,p.y)*smoothstep(-188.,-204.,p.y);al=mix(al,mix(vec3(.50,.42,.31),vec3(.74,.70,.64),g2)*(.7+.4*g3),pq);}
 // a red glow on the walls of the crater
 {vec2 q=p-vec2(${ET[0]-4}.,${ET[1]+5}.);float cr=smoothstep(20.,15.,length(q))*smoothstep(182.,160.,vW.y);al=mix(al,vec3(.10,.03,.02),cr);em=cr*.55*smoothstep(174.,158.,vW.y);al=mix(al,vec3(1.,.20,.04),em*.8);}
 {vec2 a=vec2(p.x*.88+p.y*.47,-p.x*.47+p.y*.88);float rw=floor(a.y/.62),w=.8+.5*h12(vec2(rw,3.));vec2 c=vec2(a.x/w+h12(vec2(rw,7.)),a.y/.62),f=(.5-abs(fract(c)-.5))*vec2(w,.62);vec3 pv=mix(vec3(.40,.33,.22),vec3(.60,.51,.36),h12(floor(c))*.5+g2*.5)*(.72+.4*g3)*mix(1.,smoothstep(0.,.05,min(f.x,f.y)),.7*fd);pv=mix(pv,vec3(.17,.16,.16)*(.7+.5*g3),smoothstep(1040.,1056.,p.x)*smoothstep(450.,420.,p.y)*smoothstep(150.,170.,p.y));al=mix(al,pv,vC.x);}
 al*=1.-.18*(1.-g2);n=normalize(n+vec3(g3-.5,0.,g2-.5)*.45*fd);r=.95;`});
// ---- sea, and the coast of Calabria on the other side of the strait
export function sea(K){const sm=OBJ({fpre:WV,fs:`vec2 p=vW.xz;float d=distance(vW,uCam),fd=exp(-d*.0016);vec3 W=wvs(p*.22,uTime*.9);float h=texture(uNoise,p*.0021).g,h2=texture(uNoise,p*.011).r;n=normalize(vec3(0.,1.,0.)+vec3(-W.y,0.,-W.z)*.10*fd+vec3(h2-.5,0.,h-.5)*.02);al=mix(vec3(.004,.060,.090),vec3(.010,.115,.130),h)*(.8+.4*h2);r=.07+.13*(1.-fd);`}),o={cast:0,cull:0,ro:9};K.add(part(new THREE.PlaneGeometry(40000,40000).rotateX(-PI/2),[.03,.09,.11],[0,.1,0,0],[0,0,0]),sm,o);// beyond the far plane: a band of sea that always reaches the height of the eye
const g=new THREE.CylinderGeometry(15000,15000,1,64,1,true);g.scale(-1,1,1);g.translate(0,.5,0);K.rim=K.add(part(g,[.03,.09,.11],[0,.1,0,0],[0,0,0]),sm,o);K.rim.frustumCulled=false;}
// ---- streets of houses along the road: each house gets its outline, height and colour
export const clear=[];export const ok0=(x,z,r=0)=>clear.every(c=>Math.hypot(c[0]-x,c[1]-z)>c[2]+r);
export function towns(list,R){CITY.n='sicilia';CITY.land=[];CITY.b=[];CITY.br=[];const used=new Map,uk=(x,z)=>Math.floor(x/16)*4099+Math.floor(z/16);
 const put=(r,h,c,i,k=0)=>{if(area(r)<0)r.reverse();const cx=r.reduce((a,p)=>a+p[0],0)/r.length,cz=r.reduce((a,p)=>a+p[1],0)/r.length,rad=Math.max(...r.map(p=>Math.hypot(p[0]-cx,p[1]-cz)));
  if(!ok0(cx,cz,rad*.8)||sd(cx,cz)<5)return false;for(const p of[...r,[cx,cz]]){const[m,j]=nearR(p[0],p[1]);if(m<I.wid(j)+1.7)return false;if(Math.abs(p[0]-ET[0])<30&&Math.abs(p[1]-ET[1])<30)return false;}
  const ys=r.map(p=>H(p[0],p[1]));if(Math.max(...ys)-Math.min(...ys)>7||Math.min(...ys)<.4)return false;
  const a=Math.floor(cx/16),b=Math.floor(cz/16);for(let p=a-2;p<=a+2;p++)for(let q=b-2;q<=b+2;q++)for(const o of used.get(p*4099+q)||[])if(Math.hypot(o[0]-cx,o[1]-cz)<(o[2]+rad)*.66)return false;const key=uk(cx,cz);if(!used.has(key))used.set(key,[]);used.get(key).push([cx,cz,rad]);
  CITY.b.push({k,h,b:0,s:R(),sh:0,rh:0,c,i,r,o:[]});return true;};
 const hex=c=>'#'+c.map(v=>Math.round(Math.pow(clamp(v,0,1),1/2.2)*255).toString(16).padStart(2,'0')).join('');
 for(const t of list){const P=t.pal,pick=()=>{const c=P[Math.floor(R()*P.length)],k=.92+R()*.14;return hex(c.map(v=>v*k));};
  if(t.seg){const[a,b]=t.seg;for(const s of t.side||[-1,1])for(let row=0,lo=t.gap??2.6;row<(t.rows||3);row++){let i=a;const dp=9+R()*3;while(i<b){const w=Math.max(3,Math.round((8+R()*7)/RD.ds)),l0=j=>s*(I.wid(j)+lo),l1=j=>s*(I.wid(j)+lo+dp+R()*.01);const q=[RD.P(i,l0(i),0),RD.P(i+w,l0(i+w),0),RD.P(i+w,l1(i+w),0),RD.P(i,l1(i),0)].map(p=>[p[0],p[2]]);if(R()<(t.fill??.94)){const h=t.h[0]+R()*(t.h[1]-t.h[0]);const[,c]=nearR(...q[0]);void c;const mid=RD.P(i+(w>>1),s*(I.wid(i)+lo+dp/2),0),nn=nearR(mid[0],mid[2]);if(nn[0]>I.wid(i)+lo+dp/2-3.5||nn[0]===1e3)put(q,h*(row?.85+.3*R():1),pick(),RD.w(i+(w>>1)),!row&&R()<(t.pz??.12)?1:0);}i+=w+(R()<(t.al??.10)?2:0);}lo+=dp+(row%2?4.5:.4);}}
  if(t.at){const[x0,z0,r0,n]=t.at;for(let k=0;k<n;k++){const a=R()*2*PI,d=Math.sqrt(R())*r0,x=x0+Math.cos(a)*d*(t.ax||1),z=z0+Math.sin(a)*d,e=6,gx=H(x+e,z)-H(x-e,z),gz=H(x,z+e)-H(x,z-e),yw=Math.hypot(gx,gz)>1?Math.atan2(gz,gx)+PI/2:(t.yaw||0)+Math.round(R()*3)*PI/2,w=7+R()*7,dp=7+R()*4,c=Math.cos(yw),s=Math.sin(yw);const q=[[-w/2,-dp/2],[w/2,-dp/2],[w/2,dp/2],[-w/2,dp/2]].map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]);put(q,t.h[0]+R()*(t.h[1]-t.h[0]),pick(),nearR(x,z)[1]);}}}
 return CITY.b.length;}
export const calabria=()=>{const o=[];for(let i=0;i<CALA.length-4;i+=6)o.push([CALA[i],CALA[i+1]]);return o;};
