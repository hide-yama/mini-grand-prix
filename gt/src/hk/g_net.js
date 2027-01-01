// ================= 2人対戦：宝もの集め＋鬼ごっこ（それぞれの端末。判定はすべて部屋を作った側） =================
// オニが相手にタッチすると、宝ものを1つうばって、オニを交代する。
const NET = {on: false, host: false, c: null, peer: null, code: '', kid: 0, st: null, rp: null, ai: 0, game: 'hub', sendT: 0, ui: 'menu', BC: /[?&]vsbc/.test(location.search), TAG: 1.25, SAFE: 5};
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
function netLost() { if (!NET.c) return; if (hubFree()) { NET.c = null; NET.ai = 1; HUB.net = 0; hubShut(); G.trail = []; say('相手との接続が切れました', 'ここからは、コンピューターがいっしょに歩きます。', 5); return; } if (MU.v) { muVsLost(); return; } if (G.mg) { NET.c = null; NET.ai = 1; if (!G.end) say('相手との接続が切れました', 'コンピューターが、かわりに続けます。', 4); return; } const was = NET.on; NET.c = null; if (was && !G.end) { NET.host = true; NET.ai = 1; TAG.ai = {t: 0, h: []}; say('相手との接続が切れました', 'コンピューターが、かわりに続けます。', 5); } else if (was) NET.on = false; if (!was && !G.on) netErr('相手との接続が切れました。'); }
function netGot(o) {
  if (!o || !o.t) return; const N = NET;
  if (o.t === 'hi' && N.host && !G.on) { AU.tone(660, 0, .3, .12); AU.tone(990, .12, .4, .12); $('vsGo').hidden = false; $('vsMsg').textContent = '相手が来ました！'; netSend({t: 'kid', k: 1 - N.kid}); }
  else if (o.t === 'kid' && !N.host) { N.kid = o.k; $('vsMsg').textContent = `あなたは「${KID[o.k].n}」。相手がスタートを押すのを待っています。`; }
  else if (o.t === 'full') netErr('この部屋は、もう2人そろっています。');
  else if (o.t === 'go' && !N.host) { N.kid = o.k; if (HUB.on) hubHide(); if (o.g === 'hub') { PC.want = Array.isArray(o.pc) && o.pc.every(v => v >= 0 && v < 999) ? o.pc : null; NET.ai = 0; G.me = o.k; hubGo(1); } else if (o.g === 'gat') { NET.ai = 0; G.me = o.k; mgStart(1); } else if (BL.N[o.g]) { NET.ai = 0; G.me = o.k; blStart(1, 0, o.g, o.s); } else if (o.g === 'muu') { NET.ai = 0; G.me = o.k; muVs(); } else { tagGame(o.g || 'tag'); netStart(o.st); } }
  else if (o.t === 'hub' && HUB.on) { HUB.done[o.s] = 1; HUB.last = o.s; hubGo(1, o.s); }
  else if (o.t === 'bl') blGot(o);
  else if (o.t === 'mp' || o.t === 'me') muVsGot(o);
  else if (o.t === 'mg' && G.mg) { MG.at = G.t; if (o.i === MG.i && MG.ord[MG.i] !== G.me) { o.at = G.t; MG.rp = o; } }
  else if (o.t === 'mge' && G.mg && !G.end && o.i === MG.i && MG.ord[MG.i] !== G.me) { MG.n[MG.ord[MG.i]] = o.n[MG.ord[MG.i]]; mgHud(); mgNext(0); }
  else if (o.t === 's') { N.rp = o; N.at = G.t; }
  else if (o.t === 'st' && !N.host) netApply(o.st);
  else if (o.t === 'take' && N.host) netTake(o.i, 1 - G.me);
  else if (o.t === 'oji' && N.host) { if (HUB.on && !NET.on) ojiGo(o.at); }
  else if (o.t === 'br' && HUB.on) beroCurse(G.me, o.sec, o.run);
  else if (o.t === 'otc' && N.host) ojiHit(1 - G.me);
  else if (o.t === 'tag' && N.host) netTag(1 - G.me);
  else if (o.t === 'bye') netLost();
}
function netGo() { NET.ai = 0; if (HUB.on) hubHide(); if (NET.game === 'hub') { PC.want = pcPick(); netSend({t: 'go', k: 1 - NET.kid, g: 'hub', pc: PC.want}); G.me = NET.kid; hubGo(1); return; } if (NET.game === 'gat') { netSend({t: 'go', k: 1 - NET.kid, g: 'gat'}); G.me = NET.kid; mgStart(1); return; } if (BL.N[NET.game]) { const s = Math.floor(Math.random() * 1000); netSend({t: 'go', k: 1 - NET.kid, g: NET.game, s}); G.me = NET.kid; blStart(1, 0, NET.game, s); return; } if (NET.game === 'muu') { netSend({t: 'go', k: 1 - NET.kid, g: 'muu'}); G.me = NET.kid; muVs(); return; } tagGame(NET.game); NET.st = tagNew(Math.random() < .5 ? 0 : 1); netSend({t: 'go', k: 1 - NET.kid, g: NET.game, st: NET.st}); netStart(NET.st); }
function netStart(st) { NET.ai = 0; tagStart(st); }
// ---- 判定（部屋を作った側だけ） ----
function netTake(sn, k) { const s = NET.st; if (!NET.host || !s || s.oni === k || G.end) return; const i = s.it.findIndex(e => e[3] === sn); if (i < 0) return; const e = s.it.splice(i, 1)[0]; const v = e[4] || 1; s.sc[k] += v; s.it.push(tagSpawn(s, v > 1)); netEv({k: 'take', i: e[0], w: k, v}); }
function netTag(k) { const s = NET.st; if (!NET.host || !s || s.oni !== k || s.safe > 0 || G.end) return; const v = 1 - k, a = P[k], b = P[v]; if (Math.hypot(a.x - b.x, a.z - b.z) > NET.TAG + (NET.ai ? .1 : 2.2)) return; const got = s.sc[v] > 0 ? 1 : 0; s.sc[v] -= got; s.sc[k]++; s.oni = v; s.safe = 4; s.os = G.clock; P[k].st = 1; if (NET.ai) TAG.ai.t = 0; netEv({k: 'tag', w: k, got}); }
function netEv(ev) { NET.st.ev = ev; NET.st.n++; const s = JSON.parse(JSON.stringify(NET.st)); netSend({t: 'st', st: s}); netApply(s); }
// ---- 画面に反映（両方の端末） ----
function netApply(s) {
  NET.st = Object.assign(NET.host ? NET.st : {}, s); const me = G.me; if (!NET.host) G.clock = s.clock; tagShow(NET.st);
  if (s.n !== NET.n && s.ev) { NET.n = s.n; const v = s.ev, nm = KID[1 - me].n; if (v.k === 'take') { if (v.w === me) { AU.get(); G.cheer = .7; SNAP(v.v > 1 ? 4 : 1, .3); say(TAG.T[v.i].n + (v.v > 1 ? 'を見つけた！' : 'をひろった！'), `＋${v.v || 1}点`, 2); } else { AU.tone(330, 0, .4, .12); say(`${nm}が${TAG.T[v.i].n}をひろった`, s.oni < 0 ? `${nm}に ＋${v.v}点` : 'はやくつかまえろ！', 2); } }
    else if (v.k === 'oji') { AU.hiss(1200, .18, .5, .8); if (v.w === me) { AU.get(); G.cheer = .8; SNAP(4, .12); say('つかまえた！ ＋1点', 'お兄さんは、また走りだした。', 2.5); } else { AU.tone(330, 0, .4, .12); say(`${nm}がつかまえた`, `${nm}に ＋1点`, 2.5); } }
    else { AU.hiss(1200, .18, .5, .8); G.shk = .35; if (v.w === me) { P[me].st = 1; AU.get(); G.cheer = .8; SNAP(4, .12); say('タッチ！ ＋1点', v.got ? `${nm}から1つうばった。4秒のうちに、にげろ！` : '4秒のうちに、にげろ！', 3); } else { AU.tone(220, 0, .5, .18, 'square'); say('つかまった！', '4秒かぞえたら、つかまえに行け！', 3); } } }
  netHud();
}
function netHud() { const s = NET.st; [0, 1].forEach(k => { const e = $('vk' + k); e.querySelector('b').textContent = s.sc[k]; e.classList.toggle('oni', s.oni === k); }); }
// ---- 毎コマ ----
function netPose(p) { const r = v => Math.round(v * 100) / 100; netSend({t: 's', x: r(p.x), y: r(p.y), z: r(p.z), a: r(p.a), sp: r(p.sp), air: p.air, cl: p.cl || 0, sk: p.sk || 0, pu: p.pu || 0, bd: boards.filter(b => b.own === G.me && b.on < 0).map(b => [b.i, r(b.x), r(b.z), r(b.a)]), vx: r(p.vx), vz: r(p.vz), vy: r(p.vy), tn: r(p.tn || 0), jg: NET.host && JOG.on ? [r(JOG.p.x), r(JOG.p.y), r(JOG.p.z), r(JOG.p.a), r(JOG.p.sp || 0)] : 0, be: NET.host && BERO.s ? [r(BERO.p.x), r(BERO.p.y), r(BERO.p.z), r(BERO.p.a), r(BERO.p.sp || 0), BERO.s, BERO.w || 0] : 0, nr: r(p.nr || 0), hs: hubFree() && HUB.fill >= 1 ? HUB.at : -1}); }
function netPos(dt, p) { if ((NET.sendT -= dt) <= 0) { NET.sendT = .06; netPose(p); } if (NET.c && G.t - NET.at > 7) { netSend({t: 'bye'}); netLost(); } }
function netMove(q, dt) { const o = NET.rp; if (o) { const e = Math.min(.25, G.t - NET.at), f = 1 - Math.exp(-dt * 13), tx = o.x + o.vx * e, tz = o.z + o.vz * e; if (Math.hypot(tx - q.x, tz - q.z) > 8) { q.x = tx; q.z = tz; q.y = o.y; } q.x += (tx - q.x) * f; q.z += (tz - q.z) * f; q.y += (o.y + (o.air ? o.vy * e : 0) - q.y) * (1 - Math.exp(-dt * 18)); const d = o.a - q.a; q.a += Math.atan2(Math.sin(d), Math.cos(d)) * f; q.sp = o.sp; q.air = o.air; q.cl = o.cl || 0; q.sk = o.sk || 0; q.pu = o.pu || 0; if (o.bd) for (const [n, x, z, a] of o.bd) { const b = boards[n]; if (b && b.on < 0 && b.own !== G.me) { b.own = 1 - G.me; b.v = 0; b.x += (x - b.x) * f; b.z += (z - b.z) * f; b.a = a; b.y = stGr(b.x, b.z); } } q.vy = o.vy; q.tn = o.tn; } }
function netTick(dt, p, q) {
  const s = NET.st; NET.sendT -= dt; if (NET.sendT <= 0) { NET.sendT = .06; netPose(p); if (NET.host) { NET.hb = (NET.hb || 0) + 1; if (NET.hb % 16 === 0) { s.clock = G.clock; netSend({t: 'st', st: s}); } } }
  if (NET.c && G.t - Math.max(4, NET.at) > 7) { netSend({t: 'bye'}); netLost(); } s.safe = Math.max(0, s.safe - dt); netMove(q, dt);
  if (NET.ai) tagAi(q, p, dt); q.hid = 1 - G.me === 1 && !q.air && q.sp < 3.2 && inHedge(q.x, q.z, q.y) ? 1 : 0; const l = Math.hypot(p.x - q.x, p.z - q.z), ne = l < NET.TAG && Math.abs(p.y - q.y) < 1.3 && s.safe <= 0;
  if (s.oni === G.me && ne && G.t - (NET.tt || 0) > .4) { NET.tt = G.t; if (NET.host) netTag(G.me); else netSend({t: 'tag'}); } if (NET.ai && ne && s.oni === 1 - G.me) netTag(1 - G.me);
  for (const e of s.it.slice()) { if (Math.hypot(e[1] - p.x, e[2] - p.z) < 1.3 && Math.abs(p.y - items[e[0]].y) < 2) { if (s.oni === G.me) { if (G.t - (TAG.ot || -9) > 4) { TAG.ot = G.t; say('オニは、宝ものをひろえない', '先に相手をつかまえよう。', 2); } } else if (NET.host) netTake(e[3], G.me); else if (G.t - (NET.ak || -9) > .5) { NET.ak = G.t; netSend({t: 'take', i: e[3]}); } } if (NET.ai && s.oni !== 1 - G.me && Math.hypot(e[1] - q.x, e[2] - q.z) < 1.3) netTake(e[3], 1 - G.me); }
  if (TAG.g === 'oji') ojiHud(dt, p, q, s); else if (s.oni < 0) sagHud(dt, p, s); else { const o = s.oni === G.me, ar = $('arr'), a = Math.atan2(q.x - p.x, q.z - p.z) - G.yaw, h = q.hid && l > 5; ar.style.opacity = o || l < 34 || s.safe > 0 ? .95 : 0; ar.classList.toggle('bad', !o); ar.firstElementChild.style.transform = `rotate(${-a * 57.3}deg)`; ar.firstElementChild.style.opacity = h ? 0 : 1; ar.lastElementChild.textContent = s.safe > 0 ? (o ? `${Math.ceil(s.safe)}` : `いまのうちに、にげろ！ ${Math.ceil(s.safe)}`) : h ? 'かくれた……どこだ？' : o ? `${KID[1 - G.me].n}　${Math.round(l)}m` : p.hid ? 'かくれている' : `オニが近い！ ${Math.round(l)}m`; if (!o && s.safe <= 0 && l < 22 && !G.end) { NET.hbt = (NET.hbt || 0) - dt; if (NET.hbt <= 0) { NET.hbt = .35 + l * .03; AU.tone(62, 0, .16, .5, 'sine'); AU.tone(54, .13, .16, .35, 'sine'); } } }
  { const b = $('stm').firstElementChild; b.style.width = p.st * 100 + '%'; b.className = p.out ? 'out' : ''; } tagMap(); const L = TAG.LEN - G.clock; if (L < 30 && !TAG.w30) { TAG.w30 = 1; say('あと30秒！', '', 2); } if (L > 100) TAG.w30 = 0; if (NET.host && L <= 0) netEnd();
}
function netEnd() { if (G.end) return; NET.st.done = 1; netSend({t: 'st', st: NET.st}); finish(0); }
function netResult() { const s = NET.st, a = s.sc[G.me], b = s.sc[1 - G.me]; $('rh').textContent = a > b ? 'あなたの勝ち！' : a < b ? `${KID[1 - G.me].n}の勝ち！` : '引き分け'; $('rn').textContent = `${a} 対 ${b}`; $('rt').textContent = {sag: 'ひろった点。', otag: '鬼ごっこの点。', tag: '宝ものとタッチの点。', oji: 'お兄さんにタッチした数。'}[TAG.g] + gameEnd(TAG.g, a, b); $('rn').title = ''; }
function netCtrl() {
  $('toVs').onclick = () => { AU.init(); $('title').hidden = true; $('vs').hidden = false; netUi('vsMenu'); netPick(0); }; $('vsBack').onclick = () => { netClose(); $('vs').hidden = true; $('title').hidden = false; }; $('vsMake').onclick = netMake; $('vsJoin').onclick = () => netJoin($('vsIn').value.trim()); $('vsIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') netJoin($('vsIn').value.trim()); }); $('vsGo').onclick = netGo; document.querySelectorAll('[data-vk]').forEach(b => { b.onclick = () => netPick(+b.dataset.vk); }); $('lv').querySelectorAll('button').forEach((b, i) => { b.onclick = () => { LVA.on = i === 0; TAG.lv = i ? i - 1 : 1; $('lv').querySelectorAll('button').forEach((e, j) => e.classList.toggle('sel', i === j)); }; }); addEventListener('pagehide', () => { if (NET.c) netSend({t: 'bye'}); });
}
function netPick(k) { NET.kid = k; document.querySelectorAll('[data-vk]').forEach(b => b.classList.toggle('sel', +b.dataset.vk === k)); }
