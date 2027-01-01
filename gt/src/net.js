// Everybody on an own phone: a room with a four digit number. Whoever opens the room is the centre of a star,
// the others send to it and get everything from it. PeerJS only introduces the phones to each other.
import {carry} from './bank.js';
const VER=1,MAX=8,PRE='minitgp-',Q=new URLSearchParams(location.search),BC=Q.has('vsbc');
const J={get:()=>{try{const s=JSON.parse(sessionStorage.gt_net||'null');return s&&Date.now()-s.t<240000?s:null;}catch(e){return null;}},set:o=>{try{o?sessionStorage.gt_net=JSON.stringify({...o,t:Date.now()}):sessionStorage.removeItem('gt_net');}catch(e){}}};
const tok0=()=>Math.random().toString(36).slice(2,10);
export const session=J.get;
export class Net{
 // h: me() → {car,col,crs}, msg(type,data,slot), change(), lost(slot), fail(text)
 constructor(h){this.h=h;this.role=null;this.st='off';this.err='';this.code='';this.slot=0;this.ros=[];this.set={};this.con=new Map;this.off=0;this.rtt=9;this.busy=0;this.tok=null;this.seats={};setInterval(()=>this.beat(),1000);addEventListener('pagehide',()=>{if(this.role&&!this.moving)this.tell({t:'bye'});});}
 get on(){return!!this.role;}get host(){return this.role==='host';}
 now(){return performance.now()/1000+this.off;}
 store(x){J.set(x===null?null:{role:this.role,code:this.code,tok:this.tok,slot:this.slot,seats:this.seats,set:this.set,keep:this.keep});}
 // ---- open / join / come back after the page was loaded again
 open(set,code){this.close(1);this.role='host';this.st='open';this.err='';this.set=set;this.slot=0;this.off=0;this.ros=[{slot:0,...this.h.me(),on:1}];this.code=code||String(1000+Math.floor(Math.random()*9000));this.listen(!!code,performance.now());this.h.change();}
 join(code,ses){this.close(1);this.role='guest';this.st='join';this.err='';this.code=code;this.tok=ses?ses.tok:tok0();this.slot=ses?ses.slot:-1;this.rtt=9;this.ros=[];this.dial(performance.now(),ses?60000:14000);this.h.change();}
 resume(s){this.keep=s.keep;this.seats=s.seats||{};if(s.role==='host'){const q=this.seats;this.open(s.set,s.code);this.seats=q;this.wait=performance.now()+45000;}else{this.join(s.code,s);this.set=s.set;}}
 lib(f){if(window.Peer)return f();const s=document.createElement('script');s.src='peerjs.min.js';s.onload=f;s.onerror=()=>this.fail('通信の準備ができませんでした。ネットにつながっているか確かめてください');document.head.append(s);}
 peer(id){const o={};if(Q.has('psrv')){const[h,p]=Q.get('psrv').split(':');Object.assign(o,{host:h,port:+p,path:'/',secure:false,config:{iceServers:[]}});}return id?new Peer(id,o):new Peer(o);}
 listen(again,t0){const g=this.gen=tok0();
  if(BC){const ch=this.bc=new BroadcastChannel(PRE+this.code),F={};ch.onmessage=e=>{const d=e.data;if(d.to!=='h')return;let c=F[d.from];if(!c||d.o.t==='hi'&&c.hi){c=F[d.from]=wire(o=>ch.postMessage({to:d.from,o}));this.accept(c);}if(d.o.t==='hi')c.hi=1;c.in(d.o);};setTimeout(()=>{if(this.gen===g){this.st='room';this.h.change();}},50);return;}
  this.lib(()=>{if(this.gen!==g)return;const p=this.p=this.peer(PRE+this.code);p.on('open',()=>{if(this.gen!==g)return;this.st='room';this.h.change();});
   p.on('connection',c=>{const w=wire(o=>c.send(o),()=>c.close());c.on('open',()=>this.accept(w));c.on('data',o=>w.in(o));c.on('close',()=>w.out());c.on('error',()=>w.out());});
   p.on('disconnected',()=>{if(this.gen===g&&!p.destroyed)setTimeout(()=>{if(this.gen===g&&!p.destroyed)p.reconnect();},1500);});
   p.on('error',e=>{if(this.gen!==g)return;if(e.type==='unavailable-id'){p.destroy();if(again&&performance.now()-t0<40000)setTimeout(()=>this.gen===g&&this.listen(1,t0),1500);else{this.code=String(1000+Math.floor(Math.random()*9000));this.listen(0,t0);this.h.change();}}else if(this.st==='open'&&/network|server|socket|browser/.test(e.type))this.fail('つながりませんでした。ネットの状態を確かめて、もう一度ためしてください');});});}
 dial(t0,lim){const g=this.gen=tok0(),left=()=>performance.now()-t0<lim,again=ms=>setTimeout(()=>{if(this.gen===g&&this.st==='join'){drop();left()?this.dial(t0,lim):this.fail(this.slot>=0?'部屋との接続が切れました':'その番号の部屋が見つかりません。番号を確かめてください');}},ms);let drop=()=>{};
  const hi=()=>({t:'hi',v:VER,tok:this.tok,...this.h.me()});
  if(BC){const ch=this.bc=new BroadcastChannel(PRE+this.code),id=tok0();const w=wire(o=>ch.postMessage({from:id,to:'h',o}));ch.onmessage=e=>{if(e.data.to===id)w.in(e.data.o);};drop=()=>ch.close();this.bind(w);w.send(hi());again(2500);return;}
  this.lib(()=>{if(this.gen!==g)return;const p=this.p=this.peer();drop=()=>p.destroy();again(9000);p.on('open',()=>{if(this.gen!==g)return;const c=p.connect(PRE+this.code,{reliable:true,serialization:'json'});const w=wire(o=>c.send(o),()=>c.close());c.on('open',()=>{if(this.gen!==g)return;this.bind(w);w.send(hi());});c.on('data',o=>w.in(o));c.on('close',()=>w.out());c.on('error',()=>w.out());});
   p.on('error',e=>{if(this.gen===g&&this.st==='join'){if(e.type==='peer-unavailable'){p.destroy();const s=this.slot>=0&&left();setTimeout(()=>{if(this.gen!==g)return;s?this.dial(t0,lim):this.fail('その番号の部屋が見つかりません。番号を確かめてください');},s?1500:0);}}});});}
 fail(t){const was=this.st;this.close();this.err=t;this.h.fail(t,was);}
 // ---- host
 accept(w){w.got=o=>{if(!o||!o.t)return;if(o.t==='hi'){this.seat(w,o);return;}if(w.slot==null)return;w.at=performance.now();const s=w.slot;
   if(o.t==='p'){w.send({t:'q',c:o.c,h:this.now()});return;}if(o.t==='bye'){this.gone(s,1);return;}if(o.t==='me'){const r=this.ros.find(r=>r.slot===s);if(r)Object.assign(r,pickMe(o));this.share();return;}this.h.msg(o.t,o,s);};w.lost=()=>{if(w.slot!=null&&this.con.get(w.slot)===w)this.gone(w.slot);};}
 seat(w,o){if(o.v!==VER){w.send({t:'no',why:'ゲームの版がちがいます。両方のページを読み直してください'});return;}let s=this.seats[o.tok];const used=this.ros.filter(r=>r.slot).map(r=>r.slot);if(s==null){for(let i=1;i<MAX&&s==null;i++)if(!used.includes(i)&&!Object.values(this.seats).includes(i))s=i;if(s==null)for(let i=1;i<MAX&&s==null;i++)if(!used.includes(i))s=i;}
  if(s==null){w.send({t:'no',why:'この部屋はいっぱいです（8人まで）'});setTimeout(()=>w.close(),500);return;}
  for(const k in this.seats)if(this.seats[k]===s)delete this.seats[k];this.seats[o.tok]=s;w.slot=s;w.at=performance.now();this.con.set(s,w);this.ros=this.ros.filter(r=>r.slot!==s);this.ros.push({slot:s,...pickMe(o),on:1});this.ros.sort((a,b)=>a.slot-b.slot);w.send({t:'wel',slot:s,set:this.set,busy:this.busy});this.share();this.h.msg('in',{},s);}
 share(){this.tell({t:'ros',ros:this.ros,set:this.set,busy:this.busy});this.h.change();}
 gone(s,bye){if(!this.con.has(s))return;this.con.delete(s);this.ros=this.ros.filter(r=>r.slot!==s);if(bye)for(const k in this.seats)if(this.seats[k]===s)delete this.seats[k];this.tell({t:'lost',slot:s});this.h.lost(s);this.share();}
 // ---- guest
 bind(w){w.got=o=>{if(!o||!o.t)return;this.hAt=performance.now();
   if(o.t==='q'){const n=performance.now()/1000,r=n-o.c;if(r<this.rtt+.004){this.rtt=Math.max(r,.001);this.off=o.h+r/2-n;}else this.rtt+=.002;}
   else if(o.t==='wel'){this.con.set(0,w);this.slot=o.slot;this.st='room';this.set=o.set;this.busy=o.busy;this.pings=0;for(let i=0;i<5;i++)setTimeout(()=>this.ping(),i*180);this.h.msg('wel',o,0);this.h.change();}
   else if(o.t==='no')this.fail(o.why);else if(o.t==='ros'){this.ros=o.ros;this.set=o.set;this.busy=o.busy;this.h.change();}else if(o.t==='lost')this.h.lost(o.slot);else if(o.t==='bye')this.fail('部屋をつくった人が部屋を閉じました');else this.h.msg(o.t,o,0);};
  w.lost=()=>{if(this.con.get(0)===w)this.cutOff();};}
 cutOff(){if(this.role!=='guest'||this.st==='join')return;this.con.clear();this.h.msg('cut',{},0);this.st='join';this.shut();this.dial(performance.now(),40000);this.h.change();}
 ping(){if(this.role==='guest')this.con.get(0)?.send({t:'p',c:performance.now()/1000});}
 // ---- both
 beat(){const t=performance.now();if(this.host)for(const[s,w]of this.con)if(t-w.at>12000)this.gone(s);if(this.role==='guest'&&this.st==='room'){this.ping();if(t-this.hAt>12000)this.cutOff();}}
 tell(o,not){if(this.host){for(const[s,w]of this.con)if(s!==not)w.send(o);}else this.con.get(0)?.send(o);}
 to(s,o){if(this.host)this.con.get(s)?.send(o);}
 mine(){const m=this.h.me();if(this.host){Object.assign(this.ros[0],m);this.share();}else this.con.get(0)?.send({t:'me',...m});}
 // everybody loads the page again, with another course
 move(set){this.moving=1;if(this.host){this.set=set;this.tell({t:'mv',set});}else this.set=set;this.store();setTimeout(()=>{try{this.p&&this.p.destroy();}catch(e){}setTimeout(()=>{carry();const u=new URL(location.href);if(u.searchParams.has('c')||u.searchParams.has('room')){u.searchParams.delete('c');u.searchParams.delete('room');location.replace(u);}else location.reload();},120);},this.host?260:0);}
 shut(){const p=this.p,b=this.bc;this.p=this.bc=null;this.gen=null;setTimeout(()=>{try{p&&p.destroy();b&&b.close();}catch(e){}},250);}
 close(keep){if(this.role)this.tell({t:'bye'});this.shut();this.con.clear();this.role=null;this.st='off';this.ros=[];this.busy=0;this.seats={};if(!keep)J.set(null);}
}
const pickMe=o=>({car:String(o.car).slice(0,12),col:o.col|0,crs:String(o.crs).slice(0,24)});
function wire(send,close){const w={slot:null,at:performance.now(),q:[],send:o=>{try{send(o);}catch(e){}},close:()=>{try{close&&close();}catch(e){}},in:o=>{w.got?w.got(o):w.q.push(o);},out:()=>w.lost&&w.lost()};let g=null;Object.defineProperty(w,'got',{get:()=>g,set:f=>{g=f;const q=w.q;w.q=[];q.forEach(f);}});return w;}
