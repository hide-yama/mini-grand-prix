// node hkmise.cjs x 240 136 : 向陽中学校までの道と、お店のまわりを歩いて確かめる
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

const r=await pg.evaluate(()=>{const o=[],H=HK_,K=H.KEY,p=()=>H.P[H.G.me],R=H.STD.roads;
 // 曲がった道を、0.8m先の点を追いかけて歩く。止まったら場所を出す
 const way=(n,P,lim)=>{const q=p();put(P[0][0],P[0][1],Math.atan2(P[1][0]-P[0][0],P[1][1]-P[0][1]));run(.1);let i=1,st=0,lx=q.x,lz=q.z,t0=0,stuck=null;const t=(run(lim,tt=>{if(i>=P.length)return true;H.G.yaw=Math.atan2(P[i][0]-q.x,P[i][1]-q.z);K.ArrowUp=1;if(Math.hypot(P[i][0]-q.x,P[i][1]-q.z)<1.1)i++;if(tt-t0>1){if(Math.hypot(q.x-lx,q.z-lz)<.3){stuck=[q.x.toFixed(1),q.z.toFixed(1),'高さ'+(q.y-H.stGr(q.x,q.z)).toFixed(2)];return true;}lx=q.x;lz=q.z;t0=tt;}}),K.ArrowUp=0,0);o.push(n+' '+(i>=P.length?'着いた':'止まった '+i+'/'+P.length+' '+(stuck||[q.x.toFixed(1),q.z.toFixed(1)]))+' 高さ '+(q.y-H.stGr(q.x,q.z)).toFixed(2));};
 const cut=(ri,a,b)=>{const P=R[ri][2];return a<b?P.slice(a,b+1):P.slice(b,a+1).reverse();};
 way('幼稚園前から向陽中の正門の中へ',[[-600,-50.5],[-640,-38.5],...cut(296,8,0),...cut(74,0,6),[-650,-290],[-649.5,-318],[-641,-322],...cut(346,0,1),...cut(350,7,0),...cut(312,0,7),[-807,-460],...(()=>{const g=H.ST['gate所沢市立向陽中学校'],c=Math.cos(g[2]),s=Math.sin(g[2]),w=c*0-s*1<0?1:-1,L=(u,v)=>[g[0]+c*u-s*v*w,g[1]+s*u+c*v*w];return [L(-1.8,-4),L(-1.8,0),L(-1.8,8)];})()],150);
 way('北小の前からカキヌマ、上砂公園を通って幼稚園へ',[[-460,61],[-486,48.5],[-504.5,40],[-506,48],[-520,55],[-531.5,40],[-531.5,27],[-560,15],[-590,2]],60);
 way('プチロードを通りぬける',cut(61,0,2).concat([[-431,-20]]),40);
 way('むらやまの前からバーミヤン、デニーズへ',[[-425,-130],[-410,-137],[-396,-143],[-360,-149.5],[-346,-164],[-326,-170]],50);
 {const g=H.ST.miseK.tengu.P;const a=[];for(let i=0;i<=40;i++)a.push(i);const S=H.ST.miseK.tengu.W;if(S)way('天狗の丸い階段をのぼる',S,25);}
 way('歩道橋をわたる',H.ST.miseBr&&H.ST.miseBr||[[0,0],[1,1]],40);
 const stop=(n,x0,z0,x1,z1)=>{const q=p();put(x0,z0,Math.atan2(x1-x0,z1-z0));run(.1);run(3,()=>{H.G.yaw=Math.atan2(x1-q.x,z1-q.z);K.ArrowUp=1;return Math.hypot(q.x-x1,q.z-z1)<.6;});K.ArrowUp=0;o.push(n+' '+(Math.hypot(q.x-x1,q.z-z1)<.7?'通りぬけた×':'止まる')+' '+q.x.toFixed(1)+','+q.z.toFixed(1));};
 stop('堀のさく',-700,-328,-700,-324);stop('カキヌマの中',-487,46,-485,30);stop('バーミヤンの壁',-366,-150,-371,-165);stop('幼稚園の壁',-590,-54,-588,-44);stop('体育館の壁',-833,-485,-833,-497);
 o.push('看板 '+(H.ST.signLost||0)+' 使用 '+H.ST.signUse.toFixed(2)+' 建てる '+H.ST.tBuild.toFixed(0)+'ms');return o;});console.log(r.join('\n'));
await b.close();srv.close();process.exit();})().catch(e=>{console.log(e.message);process.exit(1)});
