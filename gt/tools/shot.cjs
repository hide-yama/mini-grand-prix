const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../public');const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.png':'image/png','.json':'application/json','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2]));await new Promise(r=>srv.listen(0,r));const pt=srv.address().port;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage({viewport:{width:jobs.w||1280,height:jobs.h||720}});
pg.setDefaultTimeout(110000);const seen={};pg.on('console',m=>{const t=m.text();const k=t.slice(0,90).replace(/0x\w+/,'');seen[k]=(seen[k]||0)+1;if(seen[k]>2)return;if(!/GPU stall|GL Driver/.test(t))console.log(t.slice(0,1800));});pg.on('pageerror',e=>console.log('PE',e.message));
const t0=Date.now();await pg.goto(`http://localhost:${pt}/${jobs.page||'dev.html'}?manual&fix${jobs.q||""}&w=${jobs.w||1280}&h=${jobs.h||720}&t=${jobs.t??1}${jobs.touch?"&touch":""}`);await pg.waitForFunction('window.ready',null,{timeout:120000});console.log('ready',Date.now()-t0);
for(const j of jobs.shots){const t=Date.now();const r=j.js?await pg.evaluate(j.js):await pg.evaluate(o=>window.shot(o),j);await pg.screenshot({path:'/tmp/s_'+j.name+'.jpg',type:'jpeg',quality:90});console.log(j.name,r,Date.now()-t);}
await b.close();srv.close();})();
