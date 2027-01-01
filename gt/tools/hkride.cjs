// node hkride.cjs [w h tier] : スケボー・自転車・（おまけの）車に、本物の入力で乗って確かめる。SHOT=1 で写真。ひみつの場所は出力しない
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root='/root/gt/public';const mt={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const W=+process.argv[2]||240,H=+process.argv[3]||136,TI=process.argv[4]||'0',SH=process.env.SHOT,WHO=+(process.env.WHO||1),ONLY=process.env.ONLY||'';
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage({viewport:{width:W,height:H}});pg.setDefaultTimeout(110000);
pg.on('pageerror',e=>console.log('PE',e.message,(e.stack||'').split('\n').slice(1,3).join('')));pg.on('console',m=>{const t=m.text();if(/GPU stall/.test(t))return;if(/error|warning/.test(m.type()))console.log('C',t.slice(0,300))});
await pg.addInitScript(()=>{localStorage.shin_mode='0';});await pg.goto(`http://localhost:${srv.address().port}/houkago.html?still&t=${TI}`);await pg.waitForFunction('window.READY||window.ERR');
await pg.evaluate(()=>{const H=HK_;window.$=i=>document.getElementById(i);window.tk=0;window.p=()=>H.P[H.G.me];
 window.run=(s,f)=>{const D=H.VW.draw,L=H.VW.light;H.VW.draw=H.VW.light=()=>{};let n=0;for(let i=0;i<s*60;i++){tk++;if(f&&f(i/60)){n=1;break;}H.frame(tk*16,1/60);}H.VW.draw=D;H.VW.light=L;return n;};
 window.dr=async n=>{for(let i=0;i<n;i++){tk++;H.frame(tk*16,1/60);await new Promise(r=>setTimeout(r,0));}};window.J=()=>{H.IN.jump=.14;run(.05);};
 window.put=(x,z,a)=>{for(const q of H.P){Object.assign(q,{x,z,y:H.floorAt(x,z,H.stGr(x,z)+.4)[0],vx:0,vz:0,vy:0,air:0,cl:0,sp:0});q.a=a||0;}H.G.yaw=a||0;const q=p(),b=q.sk&&H.boards[q.sk-1];if(b&&b.k!=='c')for(const e of H.boards)if(e!==b&&e.k===b.k&&e.i>1){e.x=x+1;e.z=z;e.y=q.y;}H.G.trail=[];H.G.cx=0;};
 // 曲がった道を、先の点を追いかけて進む
 window.way=(P,lim,near)=>{const q=p();let i=0,lx=q.x,lz=q.z,t0=0,top=0,bad='';run(lim,t=>{if(i>=P.length)return true;const a=Math.atan2(P[i][0]-q.x,P[i][1]-q.z);H.G.yaw=a;H.KEY.ArrowUp=1;top=Math.max(top,q.sp);if(Math.hypot(P[i][0]-q.x,P[i][1]-q.z)<(near||1.5))i++;if(t-t0>2.5){if(Math.hypot(q.x-lx,q.z-lz)<.4){bad=' 止まった '+i;return true;}lx=q.x;lz=q.z;t0=t;}});H.KEY.ArrowUp=0;return (i>=P.length?'着いた':'着かない'+i+'/'+P.length)+bad+' 最高'+top.toFixed(1)+'m/s';};});
const shot=async(n,k=5)=>{if(!SH)return;await pg.evaluate(k=>dr(k),k);await pg.screenshot({path:'/tmp/hk/r_'+n+'.png'});};const ev=async(n,f,a)=>{if(ONLY&&!ONLY.split(',').includes(n[0]))return;console.log(n.slice(1),await pg.evaluate(f,a));};
await pg.click(`[data-k="${WHO}"]`);await pg.evaluate(()=>run(.5));
await ev('a家の前',()=>{const H=HK_;return H.boards.slice(2,6).map(b=>b.k+' 家から'+Math.hypot(b.x-p().x,b.z-p().z).toFixed(1)+'m').join(' ');});
await ev('b自転車に乗る',()=>{const H=HK_,b=H.boards[4+H.G.me];put(b.x+.6,b.z+.6,0);run(.1);const lab=$('bj').textContent;J();return lab+' → sk='+p().sk+' 相手 '+H.P[1-H.G.me].sk;});
const R=`const R=HK_.STD.roads,cut=(i,a,b)=>{const P=R[i][2];return a<b?P.slice(a,b+1):P.slice(b,a+1).reverse();};`;
const PT=`(()=>{${R}return [[-600,-50.5],[-640,-38.5],...cut(296,8,0),...cut(74,0,6),[-650,-290]];})()`;
await ev('b自転車で幼稚園から堀まで',`(()=>{const H=HK_,P=${PT};const q=p();H.P.forEach((o,i)=>{});put(P[0][0],P[0][1],-1.4);const t0=tk;const r=way(P,70);return r+' '+((tk-t0)/60).toFixed(0)+'秒 乗ったまま='+q.sk+' 相手='+H.P[1-H.G.me].sk+' はなれ='+Math.hypot(H.P[1-H.G.me].x-q.x,H.P[1-H.G.me].z-q.z).toFixed(1)+' '+$('bj').textContent;})()`);
if(!ONLY||/b/.test(ONLY)){await pg.evaluate(()=>{const H=HK_;put(-430,-16,.9);H.KEY.ArrowUp=1;run(1.5);});await shot('bike');await pg.evaluate(()=>{HK_.KEY.ArrowUp=0;run(7);});await shot('bike0');}
await ev('b止まっておりる',()=>{run(6);const s=$('bj').textContent;J();return s+' → sk='+p().sk+' 相手='+(run(.3),HK_.P[1-HK_.G.me].sk);});
await ev('sスケボー',`(()=>{${R}const H=HK_,b=H.boards[2];H.hubGo(0);run(.2);put(b.x+.3,b.z+.3,0);J();const k=p().sk;put(-600,-50.5,-1.4);const P=${PT};return 'sk='+k+' '+way(P,70)+' 乗ったまま='+p().sk;})()`);
if(!ONLY||/s/.test(ONLY)){await pg.evaluate(()=>{const H=HK_;put(-430,-16,.9);H.KEY.ArrowUp=1;run(1.2);});await shot('skate');await pg.evaluate(()=>{HK_.KEY.ArrowUp=0;});}
await ev('c鍵がない時の車',async()=>{const H=HK_;H.hubGo(0);run(.1);const b=H.PC.b;put(b.x,b.z-1.6,0);run(.1);for(let i=0;i<300&&!b.m;i++){run(.02);await new Promise(r=>setTimeout(r,100));}run(.1);const l=$('bj').textContent;J();return '読みこみ='+!!b.m+' '+l+' sk='+p().sk+' 「'+$('cap').textContent+'」 車をぬけない='+(Math.hypot(p().x-b.x,p().z-b.z)>1);});
await ev('c鍵をひろう',()=>{const H=HK_;const k=H.PC.kp;put(k[0]-2,k[2]+1.5,0);H.G.yaw=Math.atan2(2,-1.5);H.KEY.ArrowUp=1;run(3,()=>Math.hypot(p().x-k[0],p().z-k[2])<.8);H.KEY.ArrowUp=0;run(.3);const l=$('bj').textContent;J();return l+' 鍵='+H.PC.key+' 「'+$('cap').textContent+'」 '+localStorage.shin_picc;});
if(SH&&(!ONLY||/c/.test(ONLY))){await pg.evaluate(()=>{put(-430,-16,.9);run(.6);});await shot('key');await pg.evaluate(()=>run(6));}
await ev('c車に乗って、外の道まで出る',()=>{const H=HK_,b=H.PC.b;put(b.x,b.z-1.7,0);run(.1);J();const k=p().sk,o=[];if(H.PC.b.out)o.push(way(H.PC.b.out,40,2));return 'sk='+k+' 「'+$('cap').textContent+'」 '+o.join();});
if(process.env.OUT)await ev('c出る道',(P)=>way(P,45,2.2)+' 速さ'+p().sp.toFixed(1),JSON.parse(process.env.OUT));
await ev('c車で幼稚園から堀まで',`(()=>{put(-600,-50.5,-1.4);return way(${PT},60,3)+' 乗ったまま='+p().sk;})()`);
if(!ONLY||/c/.test(ONLY)){await pg.evaluate(()=>{const H=HK_;put(-430,-16,.9);p().sv=0;H.KEY.ArrowUp=1;run(1.6);});await shot('car');await pg.evaluate(()=>{const H=HK_;H.KEY.ArrowUp=0;run(3);});await shot('car0');}
await ev('cバックとおりる',()=>{const H=HK_,a=p().a,x=p().x,z=p().z;run(.5);H.G.cam=9;H.G.yaw=p().a;H.KEY.ArrowDown=1;run(1.5);const bk=((p().x-x)*Math.sin(a)+(p().z-z)*Math.cos(a)).toFixed(1);H.KEY.ArrowDown=0;run(2);J();run(.2);return 'バック '+bk+'m おりた sk='+p().sk+' 相手との間 '+Math.hypot(H.P[0].x-H.P[1].x,H.P[0].z-H.P[1].z).toFixed(1);});
await ev('c次の時は家の近く',()=>{const H=HK_;H.hubGo(0);run(.2);const b=H.PC.b;return Math.hypot(b.x-p().x,b.z-p().z).toFixed(0)+'m';});
await b.close();srv.close();process.exit();})().catch(e=>{console.log(e.message);process.exit(1)});
