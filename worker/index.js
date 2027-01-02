// ツーリング・グランプリの「みんなのタイム」。ログイン（ニックネームと合言葉）、1周のタイム、ゴースト。
// 合言葉はスマホの側で重い計算をかけてから届く。こちらは人ごとの塩と PEPPER をまぜたものだけを置く。
const OK=/^https:\/\/mini-grand-prix(-[a-z0-9-]+)?\.vercel\.app$|^http:\/\/localhost(:\d+)?$/;
const DAY=864e5,TTL=180*DAY,TOP=50;
const te=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
const rnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',te.encode(s)));
const mac=async(k,s)=>hex(await crypto.subtle.sign('HMAC',await crypto.subtle.importKey('raw',te.encode(k),{name:'HMAC',hash:'SHA-256'},false,['sign']),te.encode(s)));
const same=(a,b)=>{let d=a.length^b.length;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i%b.length);return!d;};
class No extends Error{constructor(s,m){super(m);this.s=s;}}
const nkey=n=>n.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function nameOf(v){if(typeof v!=='string')throw new No(400,'name');const n=v.normalize('NFKC').trim().replace(/\s+/g,' ');if(!n||[...n].length>10||/[\p{C}<>&"'`]/u.test(n))throw new No(400,'name');return n;}
const str=(v,re)=>{if(typeof v!=='string'||!re.test(v))throw new No(400,'bad');return v;};
const int=(v,a,b)=>{if(!Number.isInteger(v)||v<a||v>b)throw new No(400,'bad');return v;};
const BOARD=/^[a-z0-9]{2,16}\.[a-z0-9]{4,8}$/,CLS=/^[nm][012]$/;

// 決まった時間に max 回まで
async function full(db,k,max){const r=await db.prepare('SELECT n,until FROM tries WHERE k=?').bind(k).first();return!!r&&r.until>Date.now()&&r.n>=max;}
const count=(db,k,span)=>{const t=Date.now();return db.prepare('INSERT INTO tries(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END, until=CASE WHEN until<?3 THEN ?2 ELSE until END').bind(k,t+span,t).run();};

async function who(q,db){const t=(q.headers.get('authorization')||'').match(/^Bearer ([0-9a-f]{64})$/);if(!t)return null;
 return db.prepare('SELECT u.id,u.name,s.th FROM sessions s JOIN users u ON u.id=s.uid WHERE s.th=? AND s.exp>?').bind(await sha(t[1]),Date.now()).first();}
async function open(db,u){const t=rnd(32);await db.batch([db.prepare('INSERT INTO sessions(th,uid,exp) VALUES(?,?,?)').bind(await sha(t),u.id,Date.now()+TTL),db.prepare('DELETE FROM sessions WHERE exp<?').bind(Date.now()),db.prepare('DELETE FROM tries WHERE until<?').bind(Date.now())]);return{token:t,id:u.id,name:u.name};}

// ゴーストの形：{n, o:[x,y,z], k:[x,y,z の目盛り], d:base64（1/10秒ごとに x y z 向き 傾き 道のり を16ビットずつ）}
// 走りとして成り立つかだけを見る：長さがタイムと合う、ありえない速さで動いていない
function ghostOf(g,ms){if(g==null)return null;const n=int(g.n,20,4000);for(const a of[g.o,g.k])if(!Array.isArray(a)||a.length!==3||a.some(v=>typeof v!=='number'||!isFinite(v)||Math.abs(v)>1e5))throw new No(400,'ghost');if(typeof g.d!=='string'||g.d.length>70000)throw new No(400,'ghost');
 let b;try{b=atob(g.d);}catch(e){throw new No(400,'ghost');}if(b.length!==n*12)throw new No(400,'ghost');if(Math.abs(n*100-Math.min(ms,4e5))>1500)throw new No(400,'ghost');
 const u=i=>b.charCodeAt(i)|b.charCodeAt(i+1)<<8;let far=0,len=0,x,y,z;for(let i=0;i<n;i++){const X=u(i*12)*g.k[0],Y=u(i*12+2)*g.k[1],Z=u(i*12+4)*g.k[2];if(i){const d=Math.hypot(X-x,Y-y,Z-z);len+=d;if(d>16)far++;}x=X;y=Y;z=Z;}
 if(far>6||len<500||len/(ms/1000)>125)throw new No(400,'ghost');return JSON.stringify({n,o:g.o,k:g.k,d:g.d});}

const H={
 async 'POST /join'(q,db,env,ip){const b=await q.json(),name=nameOf(b.name),key=str(b.key,/^[0-9a-f]{64}$/),k='j:'+ip;if(await full(db,k,8))throw new No(429,'many');await count(db,k,DAY);
  const salt=rnd(16),r=await db.prepare('INSERT INTO users(name,nkey,salt,hash,at) VALUES(?,?,?,?,?) ON CONFLICT(nkey) DO NOTHING RETURNING id,name').bind(name,nkey(name),salt,await mac(env.PEPPER,salt+key),Date.now()).first();if(!r)throw new No(409,'taken');return open(db,r);},
 async 'POST /login'(q,db,env,ip){const b=await q.json(),name=nameOf(b.name),key=str(b.key,/^[0-9a-f]{64}$/),n=nkey(name),a='l:'+ip+':'+await sha(n),c='l:'+ip,e='n:'+await sha(n);if(await full(db,a,8)||await full(db,c,40)||await full(db,e,60))throw new No(429,'many');
  const u=await db.prepare('SELECT id,name,salt,hash FROM users WHERE nkey=?').bind(n).first(),h=await mac(env.PEPPER,(u?u.salt:'-')+key);if(!u||!same(h,u.hash)){await count(db,a,9e5);await count(db,c,9e5);await count(db,e,36e5);throw new No(401,'wrong');}return open(db,u);},
 async 'GET /me'(q,db){const u=await who(q,db);if(!u)throw new No(401,'login');return{id:u.id,name:u.name};},
 async 'POST /logout'(q,db){const u=await who(q,db);if(u)await db.prepare('DELETE FROM sessions WHERE th=?').bind(u.th).run();return{ok:1};},
 // 名前も記録もぜんぶ消す
 async 'POST /erase'(q,db){const u=await who(q,db);if(!u)throw new No(401,'login');await db.batch(['DELETE FROM ghosts WHERE run IN (SELECT id FROM runs WHERE uid=?)','DELETE FROM runs WHERE uid=?','DELETE FROM sessions WHERE uid=?','DELETE FROM users WHERE id=?'].map(s=>db.prepare(s).bind(u.id)));return{ok:1};},
 async 'GET /top'(q,db,env,ip,p){const b=str(p.get('b'),BOARD),c=str(p.get('c'),CLS),u=await who(q,db);const L='SELECT r.uid,u.name,r.ms,r.car,r.col,r.wet,r.at FROM runs r JOIN users u ON u.id=r.uid WHERE r.board=?1 AND r.cls=?2';
  const a=(await db.prepare(L+' ORDER BY r.ms,r.at LIMIT '+TOP).bind(b,c).all()).results;let me=null;if(u){const i=a.findIndex(r=>r.uid===u.id);if(i>=0)me={...a[i],rank:i+1};else{const r=await db.prepare(L+' AND r.uid=?3').bind(b,c,u.id).first();if(r)me={...r,rank:await rank(db,b,c,r.ms)};}}return{a,me};},
 async 'GET /ghost'(q,db,env,ip,p){const r=await db.prepare('SELECT r.uid,u.name,r.ms,r.car,r.col,r.wet,g.g FROM runs r JOIN users u ON u.id=r.uid JOIN ghosts g ON g.run=r.id WHERE r.board=? AND r.cls=? AND r.uid=?').bind(str(p.get('b'),BOARD),str(p.get('c'),CLS),int(+p.get('u'),1,1e12)).first();if(!r)throw new No(404,'none');return{...r,g:JSON.parse(r.g)};},
 async 'POST /run'(q,db,env,ip){const u=await who(q,db);if(!u)throw new No(401,'login');const k='r:'+u.id;if(await full(db,k,400))throw new No(429,'many');
  const b=await q.json(),o={b:str(b.board,BOARD),c:str(b.cls,CLS),ms:int(b.ms,15000,36e5),car:str(b.car,/^[a-z0-9]{2,12}$/),col:int(b.col,0,30),wet:int(b.wet,0,1)},g=ghostOf(b.ghost,o.ms);
  const old=await db.prepare('SELECT id,ms FROM runs WHERE board=? AND cls=? AND uid=?').bind(o.b,o.c,u.id).first();let best=old?old.ms:null,up=false;
  if(!old||o.ms<old.ms){up=true;best=o.ms;await count(db,k,DAY);const r=await db.prepare('INSERT INTO runs(board,cls,uid,ms,car,col,wet,at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(board,cls,uid) DO UPDATE SET ms=?4,car=?5,col=?6,wet=?7,at=?8 WHERE excluded.ms<runs.ms RETURNING id').bind(o.b,o.c,u.id,o.ms,o.car,o.col,o.wet,Date.now()).first();
   if(r)await(g?db.prepare('INSERT INTO ghosts(run,g) VALUES(?1,?2) ON CONFLICT(run) DO UPDATE SET g=?2').bind(r.id,g):db.prepare('DELETE FROM ghosts WHERE run=?').bind(r.id)).run();}
  const n=await db.prepare('SELECT COUNT(*) c FROM runs WHERE board=? AND cls=?').bind(o.b,o.c).first();return{up,best,old:old?old.ms:null,rank:await rank(db,o.b,o.c,best),of:n.c};}
};
const rank=async(db,b,c,ms)=>1+(await db.prepare('SELECT COUNT(*) c FROM runs WHERE board=? AND cls=? AND ms<?').bind(b,c,ms).first()).c;

export default{async fetch(q,env){const o=q.headers.get('origin')||'',h={'content-type':'application/json; charset=utf-8','cache-control':'no-store','vary':'Origin','x-content-type-options':'nosniff'};if(OK.test(o))Object.assign(h,{'access-control-allow-origin':o,'access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST','access-control-max-age':'86400'});
 if(q.method==='OPTIONS')return new Response(null,{status:204,headers:h});const url=new URL(q.url),f=H[q.method+' '+url.pathname];const out=(s,b)=>new Response(JSON.stringify(b),{status:s,headers:h});if(!f)return out(404,{e:'none'});
 try{if(!env.PEPPER||env.PEPPER.length<32)throw Error('PEPPER');if(+(q.headers.get('content-length')||0)>1e5)throw new No(413,'big');
  // 住所（IP）はそのまま置かず、まぜた値だけを短い時間だけ使う
  const ip=(await mac(env.PEPPER,'ip'+(q.headers.get('cf-connecting-ip')||'-'))).slice(0,16);return out(200,await f(q,env.DB,env,ip,url.searchParams));}
 catch(e){if(e instanceof No)return out(e.s,{e:e.message});if(e instanceof SyntaxError)return out(400,{e:'bad'});console.error(e&&e.message);return out(503,{e:'down'});}}};
