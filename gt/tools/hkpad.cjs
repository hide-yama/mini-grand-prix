// コントローラーだけで：人をえらぶ→ピンクの板→まと当て→やめる
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const root='/root/gt/public';const mt={'.js':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:240,height:136}});let n=0;pg.on('pageerror',e=>{if(n++<2)console.log('PE',e.stack.slice(0,500));});
await pg.addInitScript(()=>{localStorage.mgp_face='{"R":1,"D":0,"L":2,"U":3}';window.PB=Array(17).fill(0);navigator.getGamepads=()=>[{connected:true,id:'t',index:0,mapping:'standard',buttons:window.PB.map(v=>({value:v,pressed:v>.5})),axes:[0,0,0,0]}]});
await pg.goto(`http://localhost:${srv.address().port}/houkago.html?from=1&still&t=0`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:80000});
const act=async i=>{for(const v of[1,0]){await pg.evaluate(([i,v])=>{PB[i]=v;},[i,v]);await pg.waitForTimeout(90);}};
const st=async l=>console.log(l,await pg.evaluate(()=>{const e=document.querySelector('.pf');return[e&&e.textContent.slice(0,12),HK_.G.on,HK_.G.me,HK_.G.mg,HK_.BL.kind,['title','blk','res'].map(i=>+document.getElementById(i).hidden).join('')].join(' | ');}));
await pg.evaluate(()=>{window.run=s=>{const D=HK_.VW.draw,L=HK_.VW.light;HK_.VW.draw=HK_.VW.light=()=>{};for(let i=0;i<s*60;i++)HK_.frame(i*16,1/60);HK_.VW.draw=D;HK_.VW.light=L;}});
await st('はじめ');await act(15);await st('右');await act(15);await st('右');await act(13);await st('下');await act(12);await st('上');await act(1);await st('決定');
await pg.evaluate(()=>{run(.3);const s=HK_.HSP[1].p,p=HK_.P[HK_.G.me];Object.assign(p,{x:s[0]+3,z:s[2],y:s[1]});run(.1);Object.assign(p,{x:s[0],z:s[2],y:s[1]});run(1.6);});await st('板');await act(15);await act(15);await act(1);await st('えらんだ');await pg.evaluate(()=>run(1));await act(9);await pg.evaluate(()=>run(.2));await st('＋');
await b.close();process.exit();})().catch(e=>{console.log(e.message.slice(0,300));process.exit(1)});
