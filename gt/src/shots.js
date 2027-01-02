// Photos taken while test driving (only on this Mac: http://localhost). One press of L keeps the picture and a record of the
// scene, without stopping the car; the pictures are laid out after the race, each with room for a comment.
// Everything slow (JPEG, storage, sending) happens in a worker. tools/photo_server.py writes the files; while it is not
// running the pictures wait in this browser and are sent later.
const ON=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const TO='http://127.0.0.1:8793';
const work=()=>{
 const TO='@@TO@@';let db;const open=()=>db??=new Promise((ok,no)=>{const q=indexedDB.open('gt_shots',1);q.onupgradeneeded=()=>q.result.createObjectStore('s',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
 const tx=async(m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('s',m),r=f(t.objectStore('s'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error);});};
 const all=()=>tx('readonly',s=>s.getAll());
 // read and change inside one transaction: a comment typed while the picture is being sent must not be lost
 const edit=(id,f)=>tx('readwrite',s=>{const q=s.get(id);q.onsuccess=()=>{const r=q.result;if(!r)return;f(r);if(r.seen&&r.up&&r.told===r.note)s.delete(id);else s.put(r);};});
 const post=async(p,b)=>{const r=await fetch(TO+p,{method:'POST',body:b});if(!r.ok)throw Error('HTTP '+r.status);};
 const due=r=>!r.up||r.told!==r.note;
 let busy=false,more=false;const flush=async()=>{if(busy){more=true;return;}busy=true;let left=0;try{do{more=false;left=0;for(const r of await all())if(due(r))try{
   if(!r.up){const j=new TextEncoder().encode(JSON.stringify(r.meta));await post('/shot',new Blob([new Uint32Array([j.length]),j,r.jpg]));await edit(r.id,o=>{o.up=1;});}
   if(r.told!==r.note){await post('/note',JSON.stringify({id:r.id,note:r.note}));await edit(r.id,o=>{o.told=r.note;});}
  }catch(e){left++;}}while(more);}finally{busy=false;}postMessage({t:'state',left});};
 setInterval(async()=>{if((await all()).some(due))flush();},20000);flush();
 const shot=async({meta,pic,hud})=>{const k=Math.min(1,1920/pic.width),w=Math.round(pic.width*k),h=Math.round(pic.height*k),c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.drawImage(pic,0,0,w,h);pic.close();if(hud){x.drawImage(hud,0,0,w,h);hud.close();}
  const jpg=await c.convertToBlob({type:'image/jpeg',quality:.88});await tx('readwrite',s=>s.put({id:meta.id,meta,jpg,note:'',told:'',up:0,seen:0}));};
 let q=Promise.resolve();onmessage=e=>{const m=e.data;q=q.then(async()=>{
  if(m.t==='shot'){await shot(m);flush();}
  if(m.t==='note'){await edit(m.id,r=>{r.note=m.note;});flush();}
  if(m.t==='seen'){for(const id of m.ids)await edit(id,r=>{r.seen=1;});flush();}
  if(m.t==='list')postMessage({t:'list',n:m.n,l:(await all()).filter(r=>!r.seen).sort((a,b)=>a.id<b.id?-1:1)});}).catch(x=>postMessage({t:'fail',why:String(x)}));};
};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`#shots{position:fixed;inset:0;z-index:60;background:#0c0e11;color:#f3f1ea;overflow:auto;touch-action:pan-y;font-family:"Helvetica Neue","Hiragino Sans",Arial,sans-serif;padding:28px clamp(18px,4vw,56px) 110px}
#shots h2{margin:0 0 6px;font-size:26px;font-weight:600}#shots>p{margin:0 0 22px;font-size:14px;color:#b9b8b2}
#shots .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr));gap:26px 22px}#shots .one img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#000;cursor:zoom-in}
#shots .one.big{grid-column:1/-1}#shots .one.big img{aspect-ratio:auto;max-height:78vh;cursor:zoom-out}
#shots .one p{margin:8px 0;font-size:13px;color:#b9b8b2}#shots .one p b{color:#f3f1ea;font-weight:600}
#shots textarea{display:block;width:100%;min-height:76px;resize:vertical;padding:10px 12px;font:16px/1.5 "Helvetica Neue","Hiragino Sans",Arial,sans-serif;color:#f3f1ea;background:#1b1e23;border:1px solid #50545b;border-radius:4px;user-select:text;-webkit-user-select:text}#shots textarea:focus{outline:2px solid #f3f1ea;outline-offset:1px}#shots textarea::placeholder{color:#94959a}
#shots .ft{position:fixed;left:0;right:0;bottom:0;display:flex;gap:18px;align-items:center;justify-content:flex-end;padding:16px clamp(18px,4vw,56px);background:#14171b;border-top:1px solid #33373d}#shots .ft span{font-size:13px;color:#b9b8b2}
#shots .ft button{min-height:48px;padding:0 30px;font-size:16px;font-weight:600;color:#fff;background:#c8161d;border-radius:4px}#shots .ft button:focus{outline:3px solid #fff;outline-offset:3px}`;
let w=null,left=0,n=0,wait=new Map,box=null,t0=0,armed=0,last=-1e9,ver=null,fin=null;
const ask=()=>new Promise(ok=>{const k=++n;wait.set(k,ok);w.postMessage({t:'list',n:k});setTimeout(()=>{if(wait.delete(k))ok([]);},4000);});
const state=()=>{const e=box&&box.querySelector('.ft span');if(e)e.textContent=left?'まだ保存先に届いていません。このブラウザに残してあり、あとで自動で送ります':'写真とコメントは、このMacに保存しています';};
export const SH={on:ON,want:0,ms:0,get open(){return!!box},fail:null,n:0,
 // called from the button: the picture itself is taken at the end of the same frame
 press(){const t=performance.now();if(!w||box||t-last<350)return false;last=t;this.want=1;return true;},
 grab(c,g,meta){this.want=0;const t=performance.now(),d=new Date(),p=(v,k=2)=>String(v).padStart(k,'0');
  const id=`${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${p(d.getMilliseconds(),3)}`;
  // the copies are made on the graphics side now; turning them into files is left to the worker
  const a=[createImageBitmap(c),g?createImageBitmap(g):null];meta={id,at:d.toISOString(),...meta,version:ver,page:location.href};
  const sent=Promise.all(a).then(([pic,hud])=>w.postMessage({t:'shot',meta,pic,hud},[pic,hud].filter(Boolean))).catch(e=>{this.fail&&this.fail(String(e));});this.sent=sent;this.n++;this.ms=performance.now()-t;},
 // show what has not been looked at yet, then go on with done(); without pictures go on at once
 review(done){if(!w){done();return;}if(box)return;box=document.createElement('div');box.id='shots';box.style.visibility='hidden';document.body.append(box);fin=done;Promise.resolve(this.sent).then(ask).then(l=>{if(!l.length){this.close();return;}this.draw(l);});},
 draw(l){const urls=[];t0=performance.now();armed=0;box.style.visibility='';box.innerHTML=`<style>${CSS}</style><h2>撮った写真　${l.length}枚</h2><p>気になったことを書いてください。書いたそばから保存します。何も書かずに進んでも、写真は残ります。写真を押すと大きくなります。</p><div class="gr"></div><div class="ft"><span></span><button>つぎへ</button></div>`;
  const gr=box.querySelector('.gr');l.forEach((r,i)=>{const m=r.meta,e=document.createElement('div'),u=URL.createObjectURL(r.jpg);urls.push(u);e.className='one';e.innerHTML=`<img src="${u}" alt="${i+1}枚目の写真"><p><b>${i+1}　${esc(m.courseName)}</b>　${esc(m.where)}　${esc(m.at2)}</p><textarea aria-label="${i+1}枚目のコメント" placeholder="ここが変、こうしたい、など"></textarea>`;
   const a=e.querySelector('textarea');a.value=r.note;let h=0;const put=()=>{clearTimeout(h);h=0;w.postMessage({t:'note',id:r.id,note:a.value});};a.oninput=()=>{clearTimeout(h);h=setTimeout(put,400);};a.onblur=()=>{if(h)put();};e.querySelector('img').onclick=()=>{e.classList.toggle('big');e.scrollIntoView({block:'nearest'});};gr.append(e);});
  box.urls=urls;box.ids=l.map(r=>r.id);box.querySelector('.ft button').onclick=()=>this.close();state();},
 close(){if(!box)return;document.activeElement&&document.activeElement.blur();if(box.ids)w.postMessage({t:'seen',ids:box.ids});for(const u of box.urls||[])URL.revokeObjectURL(u);box.remove();box=null;const f=fin;fin=null;f&&f();},
 // controller on the page: the stick scrolls, the right button first points at "next" and then presses it
 pad(y,ok){if(!box||!box.ids)return;if(Math.abs(y)>.25)box.scrollTop+=y*16;if(!ok||performance.now()-t0<700)return;const b=box.querySelector('.ft button');if(armed&&document.activeElement===b)this.close();else{armed=1;b.focus();}},
};
if(ON){try{w=new Worker(URL.createObjectURL(new Blob(['('+work.toString().replace('@@TO@@',TO)+')()'],{type:'text/javascript'})));
  w.onmessage=e=>{const m=e.data;if(m.t==='state'){left=m.left;state();}if(m.t==='list'){const f=wait.get(m.n);wait.delete(m.n);f&&f(m.l);}if(m.t==='fail'){console.warn('shots',m.why);SH.fail&&SH.fail(m.why);}};}catch(e){console.warn('shots',e);SH.on=false;}
 // while the page is open the keys belong to the comment boxes, not to the game
 for(const k of['keydown','keyup','keypress'])addEventListener(k,e=>{if(box)e.stopPropagation();},true);
 fetch(import.meta.url,{method:'HEAD',cache:'no-store'}).then(r=>{ver={file:new URL(import.meta.url).pathname,built:r.headers.get('last-modified'),bytes:+r.headers.get('content-length')};}).catch(()=>{});}
