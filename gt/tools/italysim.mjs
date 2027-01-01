// node tools/italysim.mjs : bundles the course without pictures and lets a field of cars run it
import {build} from 'esbuild';
await build({stdin:{contents:"export * from './src/phys.js';export {RD} from './src/road.js';export * as IT from './src/italy.js';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',outfile:'work/italysim.mjs',logLevel:'error'});
globalThis.location??={search:''};
const {Car,Driver,RD,IT,limits,CARS}=await import('../work/italysim.mjs');const I=IT.setup();limits();
const km=i=>(i*RD.ds/1000).toFixed(2);console.log('L',RD.L|0,'M',RD.M,'fin',RD.fin|0,Object.entries(I).filter(e=>typeof e[1]==='number').map(([k,v])=>k+' '+km(v)).join('  '));
for(const[n,a,b]of[['roman',0,I.g1],['road',I.l1,I.t0],['tower',I.t0,I.wo],['canal',I.wa,I.end]]){let mk=0,mi=0,mg=0,gi=0;for(let i=a;i<b;i++){if(Math.abs(RD.k[i])>mk){mk=Math.abs(RD.k[i]);mi=i;}if(Math.abs(RD.gr[i])>mg){mg=Math.abs(RD.gr[i]);gi=i;}}console.log(n,'tightest R',(1/mk).toFixed(0),'at',mi,'steepest',mg.toFixed(2),'at',gi);}
// crossings with little room
const near=[];for(let i=0;i<I.end;i+=4)for(let j=i+60;j<I.end;j+=4)if(Math.hypot(RD.x[i]-RD.x[j],RD.z[i]-RD.z[j])<19&&Math.abs(RD.y[i]-RD.y[j])<10)near.push([i,j,Math.abs(RD.y[i]-RD.y[j]).toFixed(1)].join('/'));console.log('close',near.slice(0,12).join(' ')||'none');
const ids=['mini','fit','gtr','n500','jimny','roadster'],cs=ids.map((id,k)=>{const c=new Car(id,{});if(k===0){c.arc=2;c.smart=true;c.fol=1;}else{c.pw=Math.max(.95,.185/(c.c.ps/c.c.m))*1.1;c.grip=1.17/c.c.mu*1.36;}c.place(RD.M-8-k*4,k%2?2:-2);c.lap=-1;c.ix=k;c.drv=new Driver(c,{skill:k?1.05-k*.01:1,seed:k+1});return c;});
let t=0,left=cs.length;const marks=['c0','g1','l1','aq1','t0','t1','wo','wa','ria','g2','fin'],seen=cs.map(()=>({}));
while(t<330&&left){for(const[n,c]of cs.entries()){if(c.fin!=null)continue;const st=!c.fly&&c.drv.drive(1/60,cs);if(st){console.log('stuck',c.id,c.qc.i,c.qc.lat.toFixed(1),t|0);const l=c.lap;c.place(c.qc.i,0);c.lap=l;c.drv.stuck=0;}c.step(1/60);if(Number.isNaN(c.p[0])){console.log('NaN',c.id,t);process.exit(1);}if(c.hit>.25&&!c.hh){(c.hc??=[]).push(c.qc.i);}c.hh=c.hit>.25;for(const m of marks)if(seen[n][m]==null&&c.dist>=I[m]*RD.ds)seen[n][m]=t;c.mx=Math.max(c.mx||0,c.sp);c.rg=Math.max(c.rg||0,c.fly?.c||0);if(c.dist>=RD.fin){c.fin=t;left--;}}t+=1/60;IT.SEAT.t=t;}
for(const[i,c]of cs.entries())console.log(c.id,'fin',c.fin?.toFixed(1),'hits',(c.hc||[]).join(','),'max',(c.mx*3.6)|0,'rings',c.rg,Object.entries(seen[i]).map(([k,v])=>k+' '+v.toFixed(0)).join(' '));
