// node shopshot.cjs <list of states> [w h] : pictures of the shop without waiting for real time
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root='/root/gt/public';const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){console.log('404',q.url);r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const W=+process.argv[3]||1280,H=+process.argv[4]||720,T=process.argv[5]||'2';
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:W,height:H},hasTouch:T==='p',isMobile:T==='p'});pg.setDefaultTimeout(200000);
pg.on('pageerror',e=>console.log('PE',e.message));const sn={};pg.on('console',m=>{const k=m.text().replace(/^\S+ /,'').slice(0,80);if(/GPU stall/.test(m.text())||sn[k])return;sn[k]=1;if(/error|warning/.test(m.type()))console.log('C',m.text().slice(0,700))});const t0=Date.now(),lg=s=>console.log(((Date.now()-t0)/1000).toFixed(0)+'s',s);
await pg.addInitScript(()=>{localStorage.gt_pk='3500';localStorage.gt_own='["mini","fit"]';localStorage.gt_tn='{"mini":[2,1,3,0,1]}';});
await pg.goto(`http://localhost:${srv.address().port}/index.html?manual&fix&t=${T==='p'?1:T}&c=somen${T==='p'?'&phone&touch':''}`);await pg.waitForFunction('window.ready');lg('ready');
const fr=(n,dt)=>pg.evaluate(async([n,dt])=>{const G=G_;const R=G.RR.render;for(let i=0;i<n;i++){if(i<n-5)G.RR.render=()=>{};else G.RR.render=R;G.frame(dt);if(i%8==0)await new Promise(r=>setTimeout(r,0));}G.RR.render=R;},[n,dt]);const shot=async n=>{await pg.waitForTimeout(450);await pg.screenshot({path:'/tmp/sh/'+n+'.png'});lg(n);};
const open=(id,o)=>pg.evaluate(([i,o])=>G_.menu.open(i,o||{}),[id,o]);
const L=process.argv[2].split(',');
if(L.includes('home')){await open('home');await fr(5,.03);await shot('home');}
await pg.evaluate(async()=>{const m=G_.menu;m.mine='mini';m.dirty=1;await G_.shop.load();await G_.shop.open(true);m.open('shop',{enter:1});});lg('loaded');
for(const s of L){if(s==='home')continue;if(/^e\d/.test(s)){const t=+s.slice(1)/10;await pg.evaluate(t=>{G_.shop.t=t-.12;G_.shop.mode='enter'},t);await fr(6,.02);await shot(s);}
else if(s==='face'){await pg.evaluate(()=>{const s=G_.shop;s.t=5.3;s.frame=(f=>function(d){const w=this.want;this.want=[[-2.9,1.62,-4.45],[-3.75,1.60,-5.55],26,0];this.cp.set(...this.want[0]);this.ct.set(...this.want[1]);this.cf=26;this.cs=0;const r=f.call(this,d);this.want=w;return r;})(s.frame);});await fr(70,.04);await shot(s);}
else if(s==='card'){await pg.evaluate(()=>{G_.shop.t=.5;document.getElementById('ui').style.opacity=0;G_.shop.frame=(f=>function(d){const r=f.call(this,0);return r;})(G_.shop.frame)});await fr(24,.02);await pg.evaluate(async()=>{for(let i=0;i<14;i++)G_.shop.frame(0)});await shot(s);}
else if(s==='ask'){await pg.evaluate(()=>{G_.shop.t=5.3});await fr(60,.04);await shot(s);}
else if(s==='res'||s==='car'){await pg.evaluate(async s=>{const G=G_,R=G.RR.render;G.RR.render=()=>{};if(G.shop.on)G.shop.close();G.menu.mode='race';if(s==='car'){G.menu.open('car');return;}G.intro=false;await G.start('race');const a=G.menu;G.sim(1,1/60,true);G.pl.fin=61.3;G.pl.lap=1;a.close();window.PZ=1;},s);if(s==='res')await pg.evaluate(()=>{const G=G_,m=G.menu,t=m.h.table;m.h.table=()=>({...t(),p:1,prize:window.PR??={a:300,b:200,sum:500,from:1500}});G.results();});await pg.waitForTimeout(2300);await fr(6,.02);await shot(s);}
else if(s==='buy'||s==='tune'){await open(s);await fr(90,.05);await pg.waitForTimeout(1500);await fr(10,.03);await shot(s);}
else if(s==='pay'){await open('buy');await pg.evaluate(()=>{const m=G_.menu;m.navX(1,0);m.navX(1,0);m.navX(1,0);});await pg.waitForTimeout(2500);await fr(60,.05);await pg.evaluate(()=>G_.menu.ok());await shot('cf');await pg.evaluate(()=>G_.menu.ok());await fr(8,.05);await pg.waitForTimeout(300);await shot(s);}
else if(s==='bike'){await open('shop',{});await pg.evaluate(()=>{const m=G_.menu;for(const k of'LLRRLRLR')m.navX(k==='R'?1:-1,0);for(let i=0;i<7;i++)m.any&&m.any();});await fr(70,.05);await shot(s);}
else if(s==='ral'){await open('shop',{});await pg.evaluate(()=>{const m=G_.menu;for(const k of'LLRRLRLR')m.navX(k==='R'?1:-1,0);for(let i=0;i<14;i++)m.any&&m.any();});await pg.waitForTimeout(1500);await fr(60,.05);await shot(s);await pg.evaluate(()=>{G_.shop.yaw=-1.3});await fr(6,.02);await shot('ral2');}
else if(/^o\d/.test(s)){await pg.evaluate(()=>{G_.menu.lay.innerHTML='';G_.shop.go('out')});await fr(+s.slice(1)*2,.05);await shot(s);}}
await b.close();srv.close();process.exit();})().catch(e=>{console.log(e);process.exit(1)});
