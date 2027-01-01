// node hkchuo.cjs : 中央公園を歩いて確かめる（出入り口・柵・大きな遊具・犬のすべり台）
// もと：hkplay.cjs 遊び[,遊び] [w h tier touch] : 放課後の遊びを、本物の入力で始めて、写真を撮り、最後まで進める。gat mato bat soc pk sag otag muu oji skate climb bero walk
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root='/root/gt/public';const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const W=+process.argv[3]||960,H=+process.argv[4]||540,TI=process.argv[5]||'2',TC=process.argv[6]==='touch';
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const cx=await b.newContext({viewport:{width:W,height:H},hasTouch:TC,isMobile:TC});const pg=await cx.newPage();pg.setDefaultTimeout(280000);
pg.on('pageerror',e=>console.log('PE',e.message,(e.stack||'').split('\n')[1]));const sn={};pg.on('console',m=>{const k=m.text().slice(0,90);if(/GPU stall/.test(k)||sn[k])return;sn[k]=1;if(/error|warning/.test(m.type()))console.log('C',m.text().slice(0,400))});const t0=Date.now(),lg=(...s)=>console.log(((Date.now()-t0)/1000).toFixed(0)+'s',...s);
await pg.addInitScript(()=>{localStorage.shin_mode='0';});await pg.goto(`http://localhost:${srv.address().port}/houkago.html?still&t=${TI}`);await pg.waitForFunction('window.READY||window.ERR');
await pg.evaluate(()=>{const H=HK_;window.$=i=>document.getElementById(i);window.tk=0;
 window.run=(s,f)=>{const D=H.VW.draw,L=H.VW.light;H.VW.draw=H.VW.light=()=>{};let n=0;const T0_=performance.now();for(let i=0;i<s*60;i++){tk++;if(f&&f(i/60)){n=1;break;}H.frame(tk*16,1/60);}H.VW.draw=D;H.VW.light=L;window.LR=`${(performance.now()-T0_).toFixed(0)}ms ${s}s n=${n} end=${H.G.end} c=${(H.MG.c||0).toFixed(1)}`;return n;};
 window.dr=async n=>{for(let i=0;i<n;i++){tk++;H.frame(tk*16,1/60);await new Promise(r=>setTimeout(r,0));}};
 window.put=(x,z,a)=>{const p=H.P[H.G.me];Object.assign(p,{x,z,y:H.stGr(x,z),vx:0,vz:0,vy:0,air:0,cl:0,sk:0});if(a!==undefined){p.a=a;H.G.yaw=a;}H.G.trail=[];};});
fs.mkdirSync('/tmp/hk',{recursive:true});const FA=process.env.FAST;const shot=async(n,k=6)=>{if(FA&&/_menu|_res|_2|oji0|walk1/.test(n))return;await pg.evaluate(k=>dr(k),k);await pg.screenshot({path:'/tmp/hk/p_'+n+(TC?'_t':'')+'.png'});lg('写真',n);};
const tap=s=>TC?pg.tap(s):pg.click(s);
await tap('[data-k="1"]');await pg.evaluate(()=>run(.5));lg('町へ');

const r=await pg.evaluate(()=>{const o=[],H=HK_,K=H.KEY,p=()=>H.P[H.G.me];
 const go=(x0,z0,x1,z1,s,jump)=>{const a=Math.atan2(x1-x0,z1-z0),L=Math.hypot(x1-x0,z1-z0);put(x0,z0,a);run(.1);let hi=-9,best=-9;const q=p();run(s,t=>{H.G.yaw=Math.atan2(x1-q.x,z1-q.z);if(jump&&t>jump&&t<jump+.05)H.IN.jump=.14;K.ArrowUp=1;hi=Math.max(hi,q.y-H.stGr(q.x,q.z));best=Math.max(best,((q.x-x0)*(x1-x0)+(q.z-z0)*(z1-z0))/L);return best>L-.6;});K.ArrowUp=0;return [(best/L*100).toFixed(0)+'%','高さ'+hi.toFixed(2)].join(' ');};
 const C=H.CHUO,cx=-300,cz=245;C.gate.forEach((g,i)=>{const e=C.edge.reduce((b,q)=>{const d=Math.hypot(q[0]-g[0],q[1]-g[1]);return d<b[0]?[d,q]:b;},[99])[1],E=C.edge,j=E.indexOf(e),a=E[(j+E.length-3)%E.length],b=E[(j+3)%E.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(nx*(cx-g[0])+nz*(cz-g[1])<0){nx=-nx;nz=-nz;}const tx=-nz,tz=nx;o.push('門'+i+g[3]+' '+[0,.95,-.95].map(k=>go(g[0]+tx*k-nx*2.5,g[1]+tz*k-nz*2.5,g[0]+tx*k+nx*5,g[1]+tz*k+nz*5,4)).join(' / '));});
 const E=C.edge;for(const k of [.05,.2,.33,.5,.62,.8]){const j=Math.floor(E.length*k),a=E[j],b=E[(j+2)%E.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(nx*(cx-a[0])+nz*(cz-a[1])<0){nx=-nx;nz=-nz;}const A=[a[0]-nx*1.6,a[1]-nz*1.6,a[0]+nx*4,a[1]+nz*4];o.push('柵 '+a.map(v=>v.toFixed(0))+' 歩く '+go(...A,2.5)+' / とぶ '+go(...A,2.5,.12));}
 const f={x:-294.5,z:211.5,c:Math.cos(.18),s:Math.sin(.18)},L=(u,v)=>[f.x+u*f.c-v*f.s,f.z+u*f.s+v*f.c];for(const me of[1,0]){H.G.me=me;const A=L(-7,0),B=L(8.4,0);o.push('大きな遊具 '+me+' '+go(...A,...B,12)+' 最後 '+[p().x,p().y-H.stGr(p().x,p().z),p().z].map(v=>v.toFixed(1)));}H.G.me=1;
 {const g={x:-287.3,z:203.2,c:Math.cos(2.5),s:Math.sin(2.5)},D=(u,v)=>[g.x+u*g.c-v*g.s,g.z+u*g.s+v*g.c];o.push('犬 うしろから '+go(...D(2.2,0),...D(-2.6,0),5)+' とぶ '+go(...D(2.2,0),...D(-2.6,0),5,.15));}
 return o;});console.log(r.join('\n'));
await b.close();srv.close();process.exit();})().catch(e=>{console.log(e.message);process.exit(1)});
