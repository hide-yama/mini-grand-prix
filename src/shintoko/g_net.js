// ================= 2人対戦：宝もの集め＋鬼ごっこ（それぞれの端末。判定はすべて部屋を作った側） =================
// オニが相手にタッチすると、宝ものを1つうばって、オニを交代する。
const NET = {on: false, host: false, c: null, peer: null, code: '', kid: 0, st: null, rp: null, sendT: 0, ui: 'menu', BC: /[?&]vsbc/.test(location.search), TAG: 1.15, SAFE: 5};
const netUi = (h, m) => { $('vsMsg').textContent = m || ''; for (const id of ['vsMenu', 'vsWait']) $(id).hidden = id !== h; };
function netErr(m) { netClose(); netUi('vsMenu', m); }
function netClose() { const c = NET.c, p = NET.peer; NET.c = NET.peer = null; NET.on = false; if (c) { try { c.send({t: 'bye'}); } catch (e) {} setTimeout(() => { try { c.close(); } catch (e) {} }, 200); } if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 400); }
function netLoad(cb) { if (window.Peer) return cb(); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'; s.onload = cb; s.onerror = () => netErr('通信の準備ができませんでした。ネットにつながっているか確かめてください。'); document.head.appendChild(s); }
function netBind(c) { NET.c = c; if (c.on) { c.on('data', netGot); c.on('close', netLost); c.on('error', netLost); } }
function netBus(code, me, to) { const ch = new BroadcastChannel('shin-' + code); ch.onmessage = e => { if (e.data.to === me) { if (e.data.o.t === 'hi' && !NET.c) netBind(c); netGot(e.data.o); } }; const c = {send: o => ch.postMessage({to, o: JSON.parse(JSON.stringify(o))}), close() { ch.close(); }}; return c; }
function netMake() {
  netClose(); NET.host = true; NET.code = String(1000 + Math.floor(Math.random() * 9000)); $('vsCode').textContent = NET.code; $('vsGo').hidden = true; netUi('vsWait', '相手に、この番号を伝えてください。'); if (NET.BC) { netBus(NET.code, 'h', 'g'); return; }
  netLoad(() => { const p = NET.peer = new Peer('mgpshin-' + NET.code); p.on('connection', c => c.on('open', () => { if (NET.c) { c.send({t: 'full'}); setTimeout(() => c.close(), 300); return; } netBind(c); })); p.on('error', e => { if (e.type === 'unavailable-id') netMake(); else if (!NET.c) netErr('部屋を作れませんでした。もう一度ためしてください。'); }); });
}
function netJoin(code) {
  if (!/^\d{4}$/.test(code)) { netUi('vsMenu', '4ケタの番号を入れてください。'); return; } netClose(); NET.host = false; NET.code = code; $('vsCode').textContent = code; $('vsGo').hidden = true; netUi('vsWait', 'つないでいます……'); if (NET.BC) { netBind(netBus(code, 'g', 'h')); NET.c.send({t: 'hi'}); return; }
  netLoad(() => { const p = NET.peer = new Peer(); p.on('open', () => { const c = p.connect('mgpshin-' + code, {reliable: true}); c.on('open', () => { netBind(c); c.send({t: 'hi'}); }); }); p.on('error', () => { if (!NET.c) netErr('その番号の部屋が見つかりません。'); }); setTimeout(() => { if (!NET.c && NET.peer === p) netErr('つながりませんでした。番号を確かめてください。'); }, 15000); });
}
const netSend = o => { try { NET.c && NET.c.send(o); } catch (e) {} };
function netLost() { if (!NET.c) return; const was = NET.on; NET.c = null; NET.on = false; if (was && !G.end) { G.solo = 1; say('相手との接続が切れました', 'このまま1人で続けられます。', 5); $('vsb').hidden = true; items.forEach((it, i) => { if (!it.got) $('it' + i).style.opacity = ''; }); } else if (!G.on) netErr('相手との接続が切れました。'); }
function netGot(o) {
  if (!o || !o.t) return; const N = NET;
  if (o.t === 'hi' && N.host && !G.on) { AU.tone(660, 0, .3, .12); AU.tone(990, .12, .4, .12); $('vsGo').hidden = false; $('vsMsg').textContent = '相手が来ました！'; netSend({t: 'kid', k: 1 - N.kid}); }
  else if (o.t === 'kid' && !N.host) { N.kid = o.k; $('vsMsg').textContent = `あなたは「${KID[o.k].n}」。相手がスタートを押すのを待っています。`; }
  else if (o.t === 'full') netErr('この部屋は、もう2人そろっています。');
  else if (o.t === 'go' && !N.host) { N.kid = o.k; netStart(o.st); }
  else if (o.t === 's') { N.rp = o; N.at = G.t; }
  else if (o.t === 'st' && !N.host) netApply(o.st);
  else if (o.t === 'take' && N.host) netTake(o.i, 1 - G.me);
  else if (o.t === 'tag' && N.host) netTag(1 - G.me);
  else if (o.t === 'bye') netLost();
}
function netGo() { NET.st = {own: items.map(() => -1), sc: [0, 0], oni: 0, safe: NET.SAFE + 3, clock: 0, last: 0, ev: null, n: 0}; netSend({t: 'go', k: 1 - NET.kid, st: NET.st}); netStart(NET.st); }   // はじめのオニは小6
function netStart(st) { NET.on = true; NET.rp = null; NET.n = 0; NET.st = JSON.parse(JSON.stringify(st)); $('vs').hidden = true; start(NET.kid); $('vsb').hidden = false; $('memoT').textContent = '宝もの'; netHud(); say(NET.st.oni === G.me ? 'あなたがオニ！' : 'にげろ！', NET.st.oni === G.me ? '相手にタッチすると、宝ものを1つうばえる。' : 'オニにタッチされると、宝ものを1つ取られる。', 6); }
// ---- 判定（部屋を作った側だけ） ----
function netTake(i, k) { const s = NET.st; if (!NET.host || !s || s.own[i] >= 0 || G.end) return; s.own[i] = k; s.sc[k]++; if (s.own.every(o => o >= 0) && !s.last) s.last = Math.min(TOTAL, G.clock + 60); netEv({k: 'take', i, w: k}); }
function netTag(k) { const s = NET.st; if (!NET.host || !s || s.oni !== k || s.safe > 0 || G.end) return; const v = 1 - k, a = P[k], b = P[v]; if (Math.hypot(a.x - b.x, a.z - b.z) > NET.TAG + 2.2) return; const got = s.sc[v] > 0 ? 1 : 0; s.sc[v] -= got; s.sc[k] += got; s.oni = v; s.safe = NET.SAFE; netEv({k: 'tag', w: k, got}); }
function netEv(ev) { NET.st.ev = ev; NET.st.n++; const s = JSON.parse(JSON.stringify(NET.st)); netSend({t: 'st', st: s}); netApply(s); }
// ---- 画面に反映（両方の端末） ----
function netApply(s) {
  NET.st = Object.assign(NET.host ? NET.st : {}, s); const me = G.me; if (!NET.host) G.clock = s.clock;
  s.own.forEach((o, i) => { const it = items[i]; if (o >= 0 && !it.got) { it.got = .001; const e = $('it' + i); e.classList.remove('near'); e.classList.add('ok'); e.firstChild.textContent = o === me ? it.i : '×'; } });
  if (s.n !== NET.n && s.ev) { NET.n = s.n; const v = s.ev, nm = KID[1 - me].n; if (v.k === 'take') { if (v.w === me) { AU.get(); G.cheer = 1; say(items[v.i].n + 'を見つけた！', items[v.i].s, 5); } else { AU.tone(330, 0, .4, .12); say(`${items[v.i].p}の宝ものを取られた！`, `${nm}が先に見つけた。`, 4); } if (s.last && s.own.every(o => o >= 0)) setTimeout(() => say('宝ものは全部見つかった！', 'あと1分。あとは鬼ごっこで決まる。', 5), 2600); }
    else if (v.k === 'tag') { AU.hiss(1200, .18, .5, .8); if (v.w === me) { AU.get(); G.cheer = .8; say('タッチ！', v.got ? `${nm}から宝ものを1つうばった。こんどは、にげる番。` : 'オニ交代。こんどは、にげる番。', 4.5); } else { AU.tone(220, 0, .5, .18, 'square'); say('つかまった！', v.got ? '宝ものを1つ取られた。5秒たったら追いかけろ。' : '5秒たったら追いかけろ。', 4.5); } } }
  netHud();
}
function netHud() { const s = NET.st, me = G.me; [0, 1].forEach(k => { const e = $('vk' + k); e.querySelector('b').textContent = s.sc[k]; e.classList.toggle('oni', s.oni === k); }); $('cnt').textContent = s.sc[me]; }
// ---- 毎コマ ----
function netTick(dt, p, q) {
  const s = NET.st; NET.sendT -= dt; if (NET.sendT <= 0) { NET.sendT = .06; const r = v => Math.round(v * 100) / 100; netSend({t: 's', x: r(p.x), y: r(p.y), z: r(p.z), a: r(p.a), sp: r(p.sp), air: p.air, vx: r(p.vx), vz: r(p.vz), vy: r(p.vy), tn: r(p.tn || 0)}); if (NET.host) { NET.hb = (NET.hb || 0) + 1; if (NET.hb % 16 === 0) { s.clock = G.clock; netSend({t: 'st', st: s}); } } }
  s.safe = Math.max(0, s.safe - dt); const o = NET.rp; if (o) { const e = Math.min(.25, G.t - NET.at), f = 1 - Math.exp(-dt * 13), tx = o.x + o.vx * e, tz = o.z + o.vz * e; if (Math.hypot(tx - q.x, tz - q.z) > 8) { q.x = tx; q.z = tz; q.y = o.y; } q.x += (tx - q.x) * f; q.z += (tz - q.z) * f; q.y += (o.y + (o.air ? o.vy * e : 0) - q.y) * (1 - Math.exp(-dt * 18)); const d = o.a - q.a; q.a += Math.atan2(Math.sin(d), Math.cos(d)) * f; q.sp = o.sp; q.air = o.air; q.vy = o.vy; q.tn = o.tn; }
  const l = Math.hypot(p.x - q.x, p.z - q.z); if (s.oni === G.me && s.safe <= 0 && l < NET.TAG && Math.abs(p.y - q.y) < 1.3 && G.t - (NET.tt || 0) > .4) { NET.tt = G.t; if (NET.host) netTag(G.me); else netSend({t: 'tag'}); }
  const show = s.oni === G.me && G.hint <= 0; if (show) { const a = Math.atan2(q.x - p.x, q.z - p.z) - G.yaw; $('arr').style.opacity = .95; $('arr').firstElementChild.style.transform = `rotate(${-a * 57.3}deg)`; $('arr').lastElementChild.textContent = s.safe > 0 ? `オニ！ あと${Math.ceil(s.safe)}秒待って` : `${KID[1 - G.me].n}　${Math.round(l)}m`; } else if (!(G.hint > 0)) { $('arr').style.opacity = l < 30 ? .9 : 0; if (l < 30) { $('arr').firstElementChild.style.transform = `rotate(${-(Math.atan2(q.x - p.x, q.z - p.z) - G.yaw) * 57.3}deg)`; $('arr').lastElementChild.textContent = s.safe > 0 ? 'いまのうちに、にげろ！' : `オニが近い！ ${Math.round(l)}m`; } }
  if (NET.host && (G.clock >= (s.last || TOTAL))) netEnd();
}
function netEnd() { if (G.end) return; NET.st.done = 1; netSend({t: 'st', st: NET.st}); finish(0); }
function netResult() { const s = NET.st, a = s.sc[G.me], b = s.sc[1 - G.me]; $('rh').textContent = a > b ? 'あなたの勝ち！' : a < b ? `${KID[1 - G.me].n}の勝ち！` : '引き分け'; $('rn').textContent = `${a} 対 ${b}`; $('rt').textContent = a === b ? '決着はまた明日。' : '5時のチャイム。きょうの勝負はここまで。'; }
function netCtrl() {
  $('toVs').onclick = () => { AU.init(); $('title').hidden = true; $('vs').hidden = false; netUi('vsMenu'); netPick(0); }; $('vsBack').onclick = () => { netClose(); $('vs').hidden = true; $('title').hidden = false; }; $('vsMake').onclick = netMake; $('vsJoin').onclick = () => netJoin($('vsIn').value.trim()); $('vsIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') netJoin($('vsIn').value.trim()); }); $('vsGo').onclick = netGo; document.querySelectorAll('[data-vk]').forEach(b => { b.onclick = () => netPick(+b.dataset.vk); }); addEventListener('pagehide', () => { if (NET.c) netSend({t: 'bye'}); });
}
function netPick(k) { NET.kid = k; document.querySelectorAll('[data-vk]').forEach(b => b.classList.toggle('sel', +b.dataset.vk === k)); }
