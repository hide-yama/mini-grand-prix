// みんなのタイム：ログイン、ランキング、ほかの人のゴースト。つながらない時は黙って休み、ゲームはそのまま遊べる（サーバーは worker/）
import {MAPS} from './maps.js';
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname||''),qs=new URLSearchParams(globalThis.location?.search||'');
const API=LOCAL?qs.get('api')||sessionStorage.getItem('gt_api')||'':'https://mini-touring-ranking.mini-touring-gp.workers.dev';if(LOCAL&&API)sessionStorage.setItem('gt_api',API);
const J=(k,d)=>{try{return JSON.parse(localStorage[k])??d;}catch(e){return d;}},put=(k,v)=>{try{if(v==null)delete localStorage[k];else localStorage[k]=JSON.stringify(v);return true;}catch(e){return false;}};
// the outline of the course is part of the board's name: a course with a new shape starts a new list by itself
const hash=a=>{let h=2166136261;for(const c of JSON.stringify(a)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36).padStart(7,'0').slice(-7);};
const B={};export const board=id=>B[id]??=id+'.'+hash([MAPS[id]?.p,MAPS[id]?.o?1:0]);
// ---- ghosts: x y z heading pitch distance, ten times a second, 16 bits each
const PI2=Math.PI*2,YD=65536/PI2;
export function pack(d){const n=Math.min(4000,d.length/6|0),o=[],k=[];for(let a=0;a<3;a++){let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){const v=d[i*6+a];if(v<lo)lo=v;if(v>hi)hi=v;}o.push(+lo.toFixed(2));k.push(Math.max(.02,(hi-lo+.02)/65500));}
 const u=new Uint8Array(n*12),w=new DataView(u.buffer);for(let i=0;i<n;i++){const q=i*6,s=(j,v)=>w.setUint16(i*12+j*2,Math.max(0,Math.min(65535,Math.round(v))),true);for(let a=0;a<3;a++)s(a,(d[q+a]-o[a])/k[a]);w.setUint16(i*12+6,Math.round(((d[q+3]%PI2)+PI2)%PI2*YD)&65535,true);s(4,(d[q+4]+3.2)*1e4);s(5,d[q+5]*5);}
 let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode(...u.subarray(i,i+8192));return{n,o,k,d:btoa(t)};}
export function unpack(g){const t=atob(g.d),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);const w=new DataView(u.buffer),d=new Array(g.n*6);for(let i=0;i<g.n;i++){const v=j=>w.getUint16(i*12+j*2,true);for(let a=0;a<3;a++)d[i*6+a]=g.o[a]+v(a)*g.k[a];d[i*6+3]=v(3)/YD;d[i*6+4]=v(4)/1e4-3.2;d[i*6+5]=v(5)/5;}return d;}
// ---- talking to the server
class Er extends Error{constructor(s,e){super(e);this.s=s;}}
async function call(m,p,b){let r;try{r=await fetch(API+p,{method:m,headers:{...(b?{'content-type':'application/json'}:{}),...(RK.me?{authorization:'Bearer '+RK.me.token}:{})},body:b&&JSON.stringify(b),signal:AbortSignal.timeout?.(9000)});}catch(e){throw new Er(0,'down');}let j=null;try{j=await r.json();}catch(e){throw new Er(0,'down');}if(!r.ok){if(r.status===401&&j.e==='login'&&RK.me){RK.me=null;put('gt_rk',null);}throw new Er(r.status,j.e);}return j;}
// the word itself never leaves the phone: only the result of a slow sum over it does
export const nkey=n=>n.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
async function slow(name,word){const t=new TextEncoder(),k=await crypto.subtle.importKey('raw',t.encode(word.normalize('NFKC')),'PBKDF2',false,['deriveBits']);return[...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:t.encode('mini-touring|'+nkey(name)),iterations:210000},k,256))].map(v=>v.toString(16).padStart(2,'0')).join('');}
const SAY={taken:'その名前はもう使われています。別の名前にするか、「登録ずみ」から入ってください',wrong:'名前か合言葉がちがいます',many:'何度もまちがえたので、しばらく休みます。15分ほどたってからもう一度どうぞ',name:'名前に使えない文字が入っています',down:'いまランキングにつながりません。少したってからもう一度どうぞ'};
export const say=e=>SAY[e&&e.message]||SAY.down;
const C={},nm=r=>{r.name=String(r.name).replace(/[<>&"'`]/g,'');return r;};let run=null;
export const RK={on:!!API&&!!globalThis.crypto?.subtle,local:LOCAL,me:J('gt_rk',null),
 async enter(how,name,word){const r=await call('POST',how,{name,key:await slow(name,word)});RK.me=nm(r);put('gt_rk',r);RK.clear();await Promise.race([RK.flush(),new Promise(f=>setTimeout(f,5000))]);return r;},
 async out(){const c=call('POST','/logout').catch(()=>{});RK.me=null;put('gt_rk',null);put('gt_rk_sent',null);RK.clear();await c;},
 async erase(){await call('POST','/erase');RK.me=null;put('gt_rk',null);put('gt_rk_sent',null);RK.clear();},
 clear(){for(const k in C)delete C[k];},
 async top(id,cls){const k=board(id)+'|'+cls,c=C[k];if(c&&Date.now()-c.t<30000)return c.v;const v=await call('GET',`/top?b=${board(id)}&c=${cls}`);v.a.forEach(nm);C[k]={t:Date.now(),v};return v;},
 async ghost(id,cls,u){const r=await call('GET',`/ghost?b=${board(id)}&c=${cls}&u=${u}`);nm(r);const o={b:board(id),cls,uid:r.uid,name:r.name,t:r.ms/1000,car:r.car,col:r.col,wet:r.wet,g:r.g};try{sessionStorage.gt_chase=JSON.stringify(o);}catch(e){}RK._ch=null;return o;},
 // whose ghost is being chased. It lives as long as the tab: choosing another course loads the page again
 get chase(){if(RK._ch)return RK._ch;try{const o=JSON.parse(sessionStorage.gt_chase||'null');if(o){o.d=unpack(o.g);RK._ch=o;}return o;}catch(e){return null;}},
 chaseOn(id){const c=RK.on&&RK.chase;return c&&c.b===board(id)?c:null;},
 drop(){RK._ch=null;try{delete sessionStorage.gt_chase;}catch(e){}},
 // a lap: keep it if it beats what was sent or waits, then send. Without login it waits on this device
 lap(o,told){if(!RK.on)return;const k=board(o.course)+'|'+o.cls,ms=Math.round(o.t*1000),sent=J('gt_rk_sent',{}),w=J('gt_rk_wait',{});if(RK.me&&sent[k]<=ms||w[k]&&w[k].ms<=ms)return;w[k]={board:board(o.course),cls:o.cls,ms,car:o.car,col:o.col,wet:o.wet?1:0,ghost:pack(o.d)};const ks=Object.keys(w);if(ks.length>12)delete w[ks.find(x=>x!==k)];if(!put('gt_rk_wait',w))put('gt_rk_wait',{[k]:w[k]});if(!RK.me){told&&told(null);return;}RK.flush(r=>r.k===k&&told&&told(r));},
 flush(f){if(!RK.on||!RK.me)return Promise.resolve();return run=(run||Promise.resolve()).then(async()=>{for(const[k,o]of Object.entries(J('gt_rk_wait',{}))){let r=null;try{r=await call('POST','/run',o);}catch(e){if(!(e.s>=400&&e.s<500)||e.s===401||e.s===429)return;}const w=J('gt_rk_wait',{});if(w[k]&&w[k].ms===o.ms){delete w[k];put('gt_rk_wait',w);}if(r){const s=J('gt_rk_sent',{});s[k]=Math.round(r.best);put('gt_rk_sent',s);delete C[k];f&&f({...r,k});}}});}
};
if(RK.on)setTimeout(()=>RK.flush(),6000);
