// node carshot.cjs <outdir> <id[:colour],id,...> [course] [views] : each car in the menu, from behind, from the driver's seat and from the bonnet
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'../public');const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){console.log('404',q.url);r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const[,,O,L,C='somen',VW='menu,2,0,1']=process.argv,W=+process.env.W||960,H=+process.env.H||Math.round(W*9/16),T=process.env.T||2,X=process.env.X||'';
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:W,height:H},hasTouch:!!X,isMobile:!!X});pg.setDefaultTimeout(200000);pg.on('pageerror',e=>console.log('PE',e.message));const sn={};pg.on('console',m=>{const k=m.text().slice(0,80);if(!/error|warning/.test(m.type())||/GPU stall/.test(k)||sn[k])return;sn[k]=1;console.log('C',m.text().slice(0,500));});
await pg.addInitScript(()=>{localStorage.gt_pk='99999';});const t0=Date.now();await pg.goto(`http://localhost:${srv.address().port}/index.html?manual&fix&t=${T}&c=${C}${X}`);await pg.waitForFunction('window.ready');console.log('ready',Date.now()-t0);
const fr=(n,dt)=>pg.evaluate(async([n,dt])=>{const G=G_,R=G.RR.render;for(let i=0;i<n;i++){G.RR.render=i<n-4?()=>{}:R;G.frame(dt);if(i%8==0)await new Promise(r=>setTimeout(r,0));}G.RR.render=R;},[n,dt]);
for(const q of L.split(',')){const[id,c]=q.split(':');await pg.evaluate(async([id,c])=>{G_.toMenu&&G_.toMenu();G_.S.cols??={};await G_.pick(id,c|0);},[id,c]);
 for(const v of VW.split(',')){if(v==='menu'){await pg.evaluate(()=>{G_.menu.mode='free';G_.menu.open('car');});await pg.waitForTimeout(500);await fr(8,.03);}
  else{await pg.evaluate(async v=>{const G=G_;if(G.phase==='menu'||!G.__r){G.intro=false;await G.start('free');G.__r=1;G.sim(4,1/60,true);}G.view(+v);},v);await fr(10,.016);}
  await pg.screenshot({path:`${O}/${id}_${v}.jpg`,type:'jpeg',quality:90});}
 await pg.evaluate(()=>{G_.__r=0;});console.log(id,Date.now()-t0);}
await b.close();process.exit();})().catch(e=>{console.log(e.message);process.exit(1)});
