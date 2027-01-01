// node netshot.cjs <out.jpg> <car1[:col]> <car2[:col]> [course] : two tabs race each other in a room (?vsbc), each picture shows the other car
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'../public');const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const[,,O,A,B,C='somen']=process.argv;
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const cx=await b.newContext({viewport:{width:480,height:300}});
await cx.addInitScript(()=>{localStorage.gt_pk='99999';});const P=[];for(const q of[A,B]){const p=await cx.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log('PE',e.message));P.push(p);}
await Promise.all(P.map(p=>p.goto(`http://localhost:${srv.address().port}/index.html?manual&vsbc&t=0&c=${C}`).then(()=>p.waitForFunction('window.ready'))));
for(const[i,q]of[A,B].entries()){const[c,n]=q.split(':');await P[i].evaluate(([c,n])=>G_.pick(c,n|0),[c,n]);}
for(const p of P)await p.evaluate(()=>{const R=G_.RR.render;let l=performance.now();G_.__R=R;G_.RR.render=()=>{};G_.__i=setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;G_.frame(d);},33);});
await P[0].evaluate(()=>{G_.S.riv=0;G_.menu.h.netOpen();G_.menu.open('room');});await P[0].waitForFunction(()=>G_.NET.st==='room');const code=await P[0].evaluate(()=>G_.NET.code);
await P[1].evaluate(c=>{G_.NET.join(c);G_.menu.open('join');},code);await P[0].waitForFunction(()=>G_.NET.ros.length===2);
await P[0].evaluate(()=>G_.menu.h.netGo());await Promise.all(P.map(p=>p.waitForFunction(()=>G_.phase==='run'&&G_.nt)));await P[0].evaluate(()=>{G_.drive(.9);});await P[1].waitForTimeout(5000);
for(const[i,p]of P.entries()){console.log(i,await p.evaluate(()=>G_.cars.filter(c=>c.on!==false).map(c=>c.id+' i'+c.qc.i+' '+(c.sp*3.6|0)).join(' | ')));await p.evaluate(()=>{clearInterval(G_.__i);G_.RR.render=G_.__R;G_.RR.cut=true;for(let k=0;k<3;k++)G_.frame(.016);});await p.screenshot({path:O.replace('.jpg',i+'.jpg'),type:'jpeg'});}
await b.close();process.exit();})().catch(e=>{console.log(e.message);process.exit(1)});
