// node test.mjs        … 手元の Cloudflare まがい（miniflare）で一通り確かめる
// node test.mjs serve  … 8788番で動かしたままにする（ゲームの確認用）
import {Miniflare} from 'miniflare';import fs from 'fs';import assert from 'assert';
const serve=process.argv[2]==='serve';
const mf=new Miniflare({modules:true,script:fs.readFileSync('index.js','utf8'),compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{PEPPER:'t'.repeat(40)},port:serve?8788:0});
const db=await mf.getD1Database('DB');for(const s of fs.readFileSync('schema.sql','utf8').replace(/^--.*$/gm,'').split(';').map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean))await db.prepare(s).run();
const O='https://mini-grand-prix.vercel.app';
const call=async(m,p,b,t,h={})=>{const r=await mf.dispatchFetch('http://x'+p,{method:m,headers:{origin:O,...(t?{authorization:'Bearer '+t}:{}),...h},body:b&&(typeof b==='string'?b:JSON.stringify(b))});return{s:r.status,h:r.headers,b:await r.json().catch(()=>null)};};
const K=c=>c.repeat(64);
const ghost=(ms,v=30)=>{const n=Math.floor(ms/100)+1,b=Buffer.alloc(n*12);for(let i=0;i<n;i++)b.writeUInt16LE(Math.min(65535,Math.round(i*v*.1/.05)),i*12);return{n,o:[0,0,0],k:[.05,.05,.05],d:b.toString('base64')};};
const run=(ms,o={})=>({board:'somen.abc123',cls:'n1',ms,car:'mini',col:0,wet:0,ghost:ghost(ms),...o});
export const seed=async()=>{const a=[];for(const[n,c]of[['ひで','a'],['あに','b'],['Ken','c']])a.push((await call('POST','/join',{name:n,key:K(c)})).b);return a;};
if(serve){console.log('ready',await mf.ready+'');}else{
 const[a,b,c]=await seed();assert(a.token&&b.token&&c.token);let r;
 r=await call('POST','/join',{name:'ｋｅｎ',key:K('d')});assert.equal(r.s,409);
 for(const n of['','<b>','12345678901','a\u0000',5])assert.equal((await call('POST','/join',{name:n,key:K('d')})).s,400,String(n));
 r=await call('POST','/login',{name:'KEN',key:K('c')});assert.equal(r.s,200);assert.equal(r.b.name,'Ken');
 r=await call('GET','/me',null,a.token);assert.equal(r.b.name,'ひで');assert.equal((await call('GET','/me')).s,401);assert.equal((await call('GET','/me',null,K('0'))).s,401);
 assert.equal((await call('POST','/run',run(90000))).s,401);
 r=await call('POST','/run',run(90000),a.token);assert.deepEqual([r.b.up,r.b.rank,r.b.of],[true,1,1]);
 r=await call('POST','/run',run(85000,{car:'gtr'}),b.token);assert.deepEqual([r.b.rank,r.b.of],[1,2]);
 r=await call('POST','/run',run(95000),a.token);assert.deepEqual([r.b.up,r.b.best,r.b.rank],[false,90000,2]);
 r=await call('POST','/run',run(80000),a.token);assert.deepEqual([r.b.up,r.b.old,r.b.rank],[true,90000,1]);
 r=await call('GET','/top?b=somen.abc123&c=n1',null,b.token);assert.deepEqual(r.b.a.map(x=>[x.name,x.ms]),[['ひで',80000],['あに',85000]]);assert.equal(r.b.me.rank,2);assert(!JSON.stringify(r.b).includes('hash'));
 r=await call('GET','/top?b=somen.abc123&c=m1');assert.deepEqual(r.b,{a:[],me:null});
 r=await call('GET','/ghost?b=somen.abc123&c=n1&u='+a.id);assert.equal(r.b.ms,80000);assert.equal(r.b.g.n,801);
 // 成り立たない走り
 for(const x of[run(5000),run(80000,{ghost:ghost(40000)}),run(80000,{ghost:ghost(80000,1)}),run(80000,{ghost:{...ghost(80000),d:'!!'}}),run(80000,{board:"x' OR 1"}),run(80000,{cls:'z'}),run(80000.5),run(80000,{ghost:{...ghost(80000),o:['<',0,0]}})])assert.equal((await call('POST','/run',x,c.token)).s,400);
 const J=ghost(80000),B=Buffer.from(J.d,'base64');for(let i=0;i<801;i+=2)B.writeUInt16LE(60000,i*12);assert.equal((await call('POST','/run',run(80000,{ghost:{...J,d:B.toString('base64')}}),c.token)).s,400);
 assert.equal((await call('POST','/run','{bad',c.token)).s,400);assert.equal((await call('GET','/nope')).s,404);
 // 合言葉の総当たりは止まる。正しい人も同じ場所からは15分待つ
 for(let i=0;i<8;i++)assert.equal((await call('POST','/login',{name:'あに',key:K('f')},null,{'cf-connecting-ip':'9.9.9.9'})).s,401);assert.equal((await call('POST','/login',{name:'あに',key:K('b')},null,{'cf-connecting-ip':'9.9.9.9'})).s,429);assert.equal((await call('POST','/login',{name:'あに',key:K('b')},null,{'cf-connecting-ip':'8.8.8.8'})).s,200);
 // よその場所には読ませない、プレビューは通す
 r=await call('GET','/top?b=somen.abc123&c=n1',null,null,{origin:'https://evil.example'});assert.equal(r.h.get('access-control-allow-origin'),null);r=await call('OPTIONS','/run',null,null,{origin:'https://mini-grand-prix-git-x-y.vercel.app'});assert.equal(r.s,204);assert(r.h.get('access-control-allow-origin'));
 assert.equal((await call('POST','/logout',null,b.token)).s,200);assert.equal((await call('GET','/me',null,b.token)).s,401);
 assert.equal((await call('POST','/erase',null,a.token)).s,200);assert.equal((await call('GET','/top?b=somen.abc123&c=n1')).b.a.length,1);assert.equal((await db.prepare('SELECT COUNT(*) c FROM ghosts').first()).c,1);
 const row=await db.prepare('SELECT * FROM users').first();assert(!Object.values(row).includes(K('b')));
 console.log('サーバー側：全部OK');await mf.dispose();}
