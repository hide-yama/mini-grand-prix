// 遊ばれ方の計測：スタート・ゴール・途中でやめた所をGAへ送る。公開版のアドレスだけで動き（/tag.js が dataLayer を作る）、ほかでは何もしない
const ON=()=>globalThis.location?.hostname==='mini-grand-prix.vercel.app'&&window.top===window.self&&!!window.dataLayer;
const L3=['やさしい','ふつう','つよい'],V3=['ゆっくり','ふつう','はやい'],MD={race:'レース',ta:'タイムアタック',free:'ドライブ',duo:'2人',net:'部屋の対戦'};
function send(){window.dataLayer.push(arguments);}
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){}return null;};
let cur=null;
const emit=(n,o)=>{const q={send_to:'G-VLL5HRMV8R'};for(const k in o)if(o[k]!=null&&o[k]!=='')q[k]=o[k];send('event',n,q);};
export const STAT={
 // where()：{progress 0-100（レース全体）, place 0-95（コースの中の場所、5刻み）, sec, rank, laps}
 start({md,S,course,car,tuned,where}){if(!ON())return;this.quit();
  const key=course+'/'+md,last=ss('mgp_st_key'),no=(+ss('mgp_st_no')||0)+1;ss('mgp_st_no',no);ss('mgp_st_key',key);
  const b={mode:MD[md]||md,course,car,level:md==='ta'||md==='free'?null:L3[S.lv],speed:V3[S.cc],laps:md==='race'||md==='duo'||md==='net'?S.laps:null,item_use:md==='race'||md==='duo'||md==='net'?(S.items?'あり':'なし'):null,tuned:tuned?'あり':'なし',time_set:S.tm,weather:S.wx,race_no:no,replay:last===key?'もう1回':last?'別のコース・遊び方':'最初'};
  cur={b,where};emit('race_start',b);},
 end(rank,sec){if(!cur)return;const b=cur.b;cur=null;emit('race_end',{...b,result:'ゴール',rank,race_sec:Math.round(sec*10)/10,progress:100});},
 // ゴールしないまま終わった（メニューへ・やり直し・ページを閉じた）
 quit(){if(!cur)return;const{b,where}=cur;cur=null;let w={};try{w=where()||{};}catch(e){}emit('race_end',{...b,result:'途中でやめた',...w});}};
globalThis.addEventListener?.('pagehide',()=>STAT.quit());
