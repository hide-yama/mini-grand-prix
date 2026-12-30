// a clumsy human: digital steering, reaction delay, full gas, brakes late
import fs from 'fs';globalThis.navigator??={userAgent:'x',maxTouchPoints:0,platform:'x'};
globalThis.fetch=async u=>{const b=fs.readFileSync('/root/gt/public/'+u);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),json:async()=>JSON.parse(b)};};
const {load,Car,RD,cornerHelp}=await import('/root/gt/work/simlib.mjs');await load();
const o=Object.fromEntries(process.argv.slice(2).map(a=>a.split('=')));const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const c=new Car('mini',{pw:1.7});c.c.mu=1.19;c.arc=+(o.arc||0);c.place(2,0);const D=[];let t=0,wall=0,big=0,dr=0,air=0;const sp=[];
while((c.dist===undefined||c.dist<RD.L)&&t<420){const q=c.qc,v=Math.max(5,c.vl);
 const la=8+v*.55;const j=RD.w(Math.round(q.i+la/2));const P=[RD.x[j],RD.z[j]];const dx=P[0]-c.p[0],dz=P[1]-c.p[2];const hd=c.sp>5?Math.atan2(c.v[2],c.v[0]):c.yaw;let e=Math.atan2(dz,dx)-hd;e=Math.atan2(Math.sin(e),Math.cos(e));
 let brake=0;for(let k=0;k<40;k++){const vv=RD.vmaxB[RD.w(q.i+k)]*(+(o.over||1.25));if(v>Math.sqrt(vv*vv+2*7*k*2))brake=1;}
 let km=0;for(let k=4;k<20;k++){const z=RD.k[RD.w(q.i+k)];if(Math.abs(z)>Math.abs(km))km=z;}
 D.push([Math.abs(e)>.045?Math.sign(e):0,brake,Math.abs(km)>.011&&o.drift?1:0]);const u=D.length>11?D[D.length-11]:[0,0,0];const I=c.in;const rt=u[0]===0?(o.arc?9:6.5):(o.arc?5.5:3.6);I.st+=clamp(u[0]-I.st,-rt/60,rt/60);
 I.th=u[1]&&!o.drift?0:1;I.br=u[1]&&!o.drift?1:0;I.hb=u[2]||0;
 if(+o.cap)cornerHelp(c,1/60);c.step(1/60);t+=1/60;if(c.hit>.02||c.touch)wall++;if(c.hit>.35)big++;if(c.dr)dr++;if(Number.isNaN(c.p[0])){console.log('NaN');break;}}
console.log(JSON.stringify(o),'lap',t.toFixed(1),'wall s',(wall/60).toFixed(1),'big',(big/60).toFixed(1),'drift s',(dr/60).toFixed(1),'d',c.dist|0);
