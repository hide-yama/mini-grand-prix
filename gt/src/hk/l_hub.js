// ================= 町を歩いて、遊びの場所へ（12/27 ひでさん「その場所に行ってゲームが始まる感じにしたい」「家からスタートにして」） =================
// 家の玄関から出かける。時間制限なし。遊びの場所にある白い輪に入って、少し待つと始まる（通りぬけるだけなら始まらない）。終わると、同じ場所からさんぽの続き。
// ムーの木だけは輪がなく、あいさつをせずに前を通ると始まる。2人対戦では、2人とも同じ輪に入ると始まる（ムーの木にも輪が出る）。
// 遊びの場所：箱ブランコ・ピンクの板・木は、ひでさんの思い出の場所。北小学校では、アイテム探しか鬼ごっこをえらぶ（12/27 ひでさん。三本道の鬼ごっこは、ここへ移した）
const HUB = {on: 0, net: 0, at: -1, fill: 0, lock: -1, done: {}, sel: -1, R: 1.25, HOLD: .9, ask: 0};
const HSP = [
  {n: '箱ブランコ', g: 'ガッタン', c: '#e8a13a', at: () => { const f = ST.hako[0].f; for (const r of [1.15, .8]) for (const v of [0, .8, -.8, 1.6, -1.6]) for (const u of [3.1, -3.1, 3.8, -3.8]) { const q = stL(f, u, v); if (!stHit(q[0], q[1], r)) return q; } return stL(f, 3.1, 0); }},
  {n: 'ピンクの板', g: '野球・サッカー', c: '#d8697f', at: () => blW(0, BL.D - 5.2)},
  {n: '北小学校', g: '学校の遊び', c: '#5f9a5a', at: tagKita},
  {n: 'ムーの木', g: 'ムーがくるぞ', c: '#6b6f9c', at: muHome, tree: 1},
  {n: 'モトハシのお兄さん', g: '追いかけっこ', c: '#8f9398', at: hubHome, jog: 1},
  {n: 'うち', g: 'うちへ帰る', c: '#c8452f', at: hubHome, home: 1}];   // 走っているお兄さんに近づくと始められる（12/27 ひでさん「捕まえるゲームも追加」）
const hubOpenL = v => $('hub').classList.toggle('open', !!v);   // 場所の一覧は、ふだんは小さなボタンだけ（1/1 ひでさん「この表示邪魔」）
const hubCard = v => { $('hub').hidden = !v; hubOpenL(0); $('hubT').onclick = () => hubOpenL(!$('hub').classList.contains('open')); document.body.classList.toggle('hubon', !!v); };
const hubNet = () => HUB.net && NET.c, hubFree = () => HUB.on && !DAY.sc && !G.mg && MU.s < 2 && !NET.on;
function hubMake() {
  if (HSP[0].p) return; const ul = $('spots');
  HSP.forEach((s, i) => {
    const [x, z] = s.at(), y = stGr(x, z), g = new T.Group(), ring = (a, b, o) => { const m = new T.Mesh(new T.RingGeometry(a, b, 48), new T.MeshBasicMaterial({color: o ? 0xffffff : s.c, transparent: true, opacity: o || .55, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6})), q = m.geometry.attributes.position; for (let j = 0; j < q.count; j++) { const u = q.getX(j), v = q.getY(j); q.setXYZ(j, u, stGr(x + u, z + v) - y + .05, v); } m.frustumCulled = false; m.renderOrder = 4; return m; };
    s.p = [x, y, z]; s.ring = ring(1.12, HUB.R, .85); s.fill = ring(.02, 1.12); g.add(s.ring, s.fill); const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; const c = cv.getContext('2d'); c.fillStyle = '#f7f0dc'; c.strokeStyle = s.c; c.lineWidth = 10; c.beginPath(); c.moveTo(20, 8); c.lineTo(492, 8); c.lineTo(492, 132); c.lineTo(284, 132); c.lineTo(256, 168); c.lineTo(228, 132); c.lineTo(20, 132); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#3b2d20'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 66px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans CJK JP",sans-serif`; c.fillText(s.g, 256, 74, 440);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; s.sp = new T.Sprite(new T.SpriteMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false})); s.sp.scale.set(1.7, .584, 1); s.sp.renderOrder = 41; g.add(s.sp); g.position.set(x, y, z); g.visible = false; scene.add(g); s.o = g;
    const b = document.createElement('button'); b.innerHTML = '<i></i><b></b><small></small>'; b.querySelector('b').textContent = s.n; b.querySelector('small').textContent = s.g; b.onclick = () => { HUB.sel = HUB.sel === i ? -1 : i; hubList(); hubOpenL(0); }; ul.append(b); s.b = b;
  });
}
function hubList() { HSP.forEach((s, i) => { if (s.home && !dayCan()) s.b.hidden = true; s.b.className = HUB.sel === i ? 'sel' : ''; s.b.firstChild.textContent = HUB.done[i] ? '✓' : '・'; }); }
function hubHome() { const [f, lx, d] = ST.home, a = stL(f, lx, -d / 2 - 3.2), b = stL(f, lx - 1, -d / 2 - 3.2);   // 玄関を出た所の通路。公園のほうを向く
  return [a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; }
// spot＝さっき遊んだ場所（なければ家の玄関から）
function hubGo(net, spot) {
  hubMake(); if (G.mg) mgOff(); tagUse('danchi'); JOG.oj = 0; NET.on = false; if (!net) { NET.ai = 1; } Object.assign(HUB, {on: 1, net: net ? 1 : 0, at: -1, fill: 0, lock: spot === undefined ? -1 : spot, ask: 0, wait: 0, snd: 0}); G.mode = 'walk'; G.mg = G.free = 0; { const s = rdSave(); if (spot === undefined) pcNew(); start(G.me); if (spot !== undefined) rdLoad(s); } clearTimeout(start.t); if (spot !== undefined) $('look').className = '';
  let [x, z, a] = hubHome(); if (spot !== undefined) { const s = HSP[spot].p; x = s[0]; z = s[2]; a = spot === 1 ? BL.A : spot === 2 ? TAGC.kita.pl[2] : spot === 0 ? Math.atan2(ST.hako[0].x - x, ST.hako[0].z - z) : G.yaw; if (HSP[spot].jog) { if (TAG.at) [x, z, a] = TAG.at; JOG.on = 0; } if (HSP[spot].tree) { const g = muGoal(); a = Math.atan2(g[0] - x, g[1] - z); MU.ok = G.t + 75; } }
  P.forEach((p, i) => { const s = i ? .42 : -.42; Object.assign(p, {x: x + Math.cos(a) * s, z: z - Math.sin(a) * s, a, vx: 0, vz: 0, vy: 0, air: 0, cl: 0, sk: 0, sp: 0}); p.y = floorAt(p.x, p.z, stGr(p.x, p.z) + .4)[0]; }); G.yaw = a; G.cx = 0; G.pitch = .1; G.trail = []; G.cheer = 0; NET.rp = null; NET.at = G.t;
  for (const id of ['memo', 'bh', 'mm', 'stm', 'res', 'mgBack', 'vs', 'gat', 'blk', 'sch', 'title', 'vsb']) $(id).hidden = true; hubCard(1); $('tagQuit').hidden = true; $('bd').hidden = $('bj').hidden = false; $('arr').classList.remove('bad'); $('arr').firstElementChild.style.opacity = 1; items.forEach(it => { it.g.visible = false; }); G.bw = -1; hubList();
  if (spot === undefined) say('いってきます！', net ? '白い輪に2人で入ると、遊びが始まる。' : '白い輪に入ると、遊びが始まる。', 6); else $('cap').className = ''; dayHub(spot);
}
function hubBack() { const n = hubNet(), s = HUB.last || 0; if (n) netSend({t: 'hub', s}); HUB.done[s] = 1; hubGo(n, s); }
const HGM = ['gat', '', '', 'muu'], HCD = ['', 'blk', 'sch', ''], hubOpen = () => !$('blk').hidden || !$('sch').hidden, hubShut = () => { $('blk').hidden = $('sch').hidden = true; };
function hubPlay(i) {   // 遊びを始める。2人の時は、部屋を作った側だけが呼ぶ
  if (i === HOME) { dayEnd(); return; } HUB.last = i; HUB.fill = 0; HUB.lock = i; if (HCD[i]) { $(HCD[i]).hidden = false; return; } if (hubNet()) { NET.game = HGM[i]; netGo(); return; } NET.ai = 1; hubHide(); if (i === 0) mgStart(0, 0); else muGame(1);
}
function hubPick(k) { hubShut(); if (!k) return; hubHide(); if (hubNet()) { NET.game = k; netGo(); } else { NET.ai = 1; if (TAGG[k]) tagSolo(G.me, k); else blStart(0, 0, k); } }
function hubHide() { hubCard(0); HSP.forEach(s => { if (s.o) s.o.visible = false; }); $('arr').style.opacity = 0; }
function hubTick(dt, p) {
  const net = hubNet(), card = hubOpen(); let at = -1;
  HSP.forEach((s, i) => { const no = s.home ? !dayCan() : !!DAY.home; s.b.hidden = no; if (no) { s.o.visible = false; return; } if (s.jog) { s.o.visible = false; if (JOG.on) s.p = [JOG.p.x, JOG.p.y, JOG.p.z]; const l = Math.hypot(s.p[0] - p.x, s.p[2] - p.z); s.b.lastChild.textContent = JOG.on ? `${s.g}　${Math.round(l)}m` : s.g; if (JOG.on && l < 13 && !HUB.jt && G.t > 5) { HUB.jt = 1; say(s.n, '近づいて「おいかける」を押すと、追いかけっこが始まる。', 5); } return; } const l = Math.hypot(s.p[0] - p.x, s.p[2] - p.z), tree = s.tree && !net; s.o.visible = !tree && l < 130; s.sp.position.y = 2.5 + Math.sin(G.t * 2 + i) * .06 + Math.min(2.5, l * .02); const k = Math.max(1, l / 11); s.sp.scale.set(1.7 * k, .584 * k, 1); s.sp.material.opacity = Math.max(0, Math.min(1, (l - 1.2) / 2)); s.ring.material.opacity = .65 + .25 * Math.sin(G.t * 3); if (!tree && l < HUB.R && !p.sk && !p.cl && Math.abs(p.y - s.p[1]) < 1) at = i; s.b.lastChild.textContent = `${s.g}　${Math.round(l)}m`; });
  if (at < 0) { HUB.lock = -1; if (card && !net) hubShut(); } if (at !== HUB.at) { HUB.at = at; HUB.fill = 0; HUB.wait = 0; if (at >= 0 && HUB.lock !== at) { AU.tone(660, 0, .2, .08); const s = HSP[at]; say(s.n, s.g, 2); } } const live = at >= 0 && HUB.lock !== at && !card; HUB.fill = live ? Math.min(1, HUB.fill + dt / HUB.HOLD) : 0; HSP.forEach((s, i) => { if (s.jog) return; const v = i === at ? HUB.fill : 0; s.fill.visible = v > 0; s.fill.scale.set(v, 1, v); });
  const rs = net && NET.rp && NET.rp.hs !== undefined ? NET.rp.hs : -1; if (net && live && HUB.fill >= 1 && rs !== at && !HUB.wait) { HUB.wait = 1; say(HSP[at].n, `${KID[1 - G.me].n}が来るのを待っている。`, 4); } if (net && rs >= 0 && rs !== at && HUB.ask !== rs + 1) { HUB.ask = rs + 1; HUB.sel = rs; hubList(); AU.tone(880, 0, .3, .08); say(`${KID[1 - G.me].n}が呼んでいる！`, `${HSP[rs].n}の輪で待っている。`, 4); } else if (rs < 0) HUB.ask = 0;
  if (HUB.fill >= 1) { if (!net) hubPlay(at); else if (rs === at) { if (NET.host) hubPlay(at); else { HUB.last = at; if (HCD[at] && HUB.wait < 2) { HUB.wait = 2; say(HSP[at].n, `${KID[1 - G.me].n}が、遊びをえらんでいる。`, 6); } } } } if (!hubFree()) return;
  const s = HSP[HUB.sel], ar = $('arr'); if (s) { const l = Math.hypot(s.p[0] - p.x, s.p[2] - p.z), a = Math.atan2(s.p[0] - p.x, s.p[2] - p.z) - G.yaw; if (l < 3) { HUB.sel = -1; hubList(); } ar.style.opacity = .9; ar.firstElementChild.style.transform = `rotate(${-a * 57.3}deg)`; ar.lastElementChild.textContent = `${s.n}　${Math.round(l)}m`; } else ar.style.opacity = 0;
}
