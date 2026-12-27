// ================= 公園の板でピッチング（12/27 ひでさん「公園の赤い的にピッチングするゲーム」「2人ではバッターにもなれる」） =================
// ピンクの板の赤いシミは、野球の球をぶつけ続けてできたもの。その前で投げる。
// mato＝まと当て：10球ずつ。まん中3点、シミ2点、板1点。 bat＝バッター勝負：8球ずつ。大当たり3点、ヒット1点、ボール3つで1点（打つ人の点）。
// 投げた球はその時に行き先が決まり、両方の端末で同じように飛ぶ。当たったかどうかは、まと当ては投げる人、バッター勝負は打つ人の端末で決める。
// 座標：a＝投げる人から見た右、h＝高さ、d＝投げる人から板への向き。投げる距離と点は推定
const BL = {N: {mato: 10, bat: 8}, D: 8.6, PL: 1.35, W: 2.5, H: 1.0, SA: -.09, SH: .55, kind: 'mato', READY: 3, DLY: .07};
const blF = () => BL.f || (BL.f = stF(0, 0, -.64)), blW = (a, d) => stL(blF(), -273.4 - a, -101.475 - BL.D + d), blY = () => { if (BL.y === undefined) { const w = blW(0, BL.D); BL.y = stGr(w[0], w[1]); } return BL.y; };
const blPk = () => BL.kind === 'mato' ? MG.ord[MG.i] : 1 - MG.ord[MG.i], blBk = () => 1 - blPk(), blAlone = () => !MG.net || !NET.c, blPit = () => blPk() === G.me || blAlone(), blJudge = () => (BL.kind === 'mato' ? blPk() : blBk()) === G.me || blAlone();
const blNear = p => MU.s < 2 && G.mode === 'walk' && !G.mg && !p.air && !p.cl && !p.sk && [2.5, 5].some(q => { const w = blW(0, BL.D - q); return Math.hypot(w[0] - p.x, w[1] - p.z) < 1.6; });
const blGauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.1;
// ---- 見た目：球・バット・ねらいの丸 ----
function blMake() {
  if (BL.ball) return; const s = new StS(); s.sph(0, 0, 0, .052, '#f4f1e6'); BL.ball = new T.Mesh(s.geo(), ST.mat(ST.SOLID)); const b = new StS(); b.limb([0, .10, 0], [0, -.22, 0], .016, '#b98a4e', .018, 10); b.limb([0, -.22, 0], [0, -.72, 0], .019, '#d9b06c', .034, 12); b.sph(0, -.72, 0, .034, '#d9b06c'); b.sph(0, .10, 0, .023, '#b98a4e'); BL.bat = new T.Mesh(b.geo(), ST.mat(ST.SOLID)); BL.ball.castShadow = BL.bat.castShadow = true; scene.add(BL.ball);
  BL.mk = new T.Mesh(new T.RingGeometry(.085, .115, 32), new T.MeshBasicMaterial({color: 0xffe14a, transparent: true, depthTest: false, side: T.DoubleSide})); BL.dot = new T.Mesh(new T.CircleGeometry(.022, 16), BL.mk.material); BL.mk.add(BL.dot); BL.mk.renderOrder = 9; BL.dot.renderOrder = 9; scene.add(BL.mk); BL.sh = new T.Mesh(new T.CircleGeometry(.09, 18), new T.MeshBasicMaterial({color: 0, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})); BL.sh.rotation.x = -Math.PI / 2; scene.add(BL.sh);
}
function blHide() { if (BL.ball) { BL.ball.visible = BL.mk.visible = BL.sh.visible = BL.bat.visible = false; } $('mgB').firstElementChild.textContent = 'いきおい'; if (cam.zoom !== 1) { cam.zoom = 1; cam.updateProjectionMatrix(); } }
// ---- はじめ・交代・おわり ----
function blStart(net, back, kind) { BL.kind = kind || BL.kind; mgOpen(net, back, 2); blMake(); MG.n = [0, 0]; $('mgB').firstElementChild.textContent = 'ため'; blTurn(); }
function blTurn() {
  Object.assign(BL, {b: 0, bl: 0, ax: BL.SA, ay: BL.SH, ph: 'rd', t: -BL.READY, lh: 0, g: 0, sw: -1, lastT: .9}); const pk = blPk(), me = G.me, w = blW(0, 0), v = blW(0, 1), A = Math.atan2(v[0] - w[0], v[1] - w[1]); BL.A = A;
  P.forEach((p, i) => { const pit = i === pk, [x, z] = pit ? blW(-.28, -.35) : BL.kind === 'bat' ? blW(.66, BL.D - BL.PL) : blW(2.1, 1.6); Object.assign(p, {x, z, y: stGr(x, z), vx: 0, vz: 0, vy: 0, air: 0, cl: 0, sk: 0, sp: 0, tn: 0, a: pit ? A : BL.kind === 'bat' ? A + Math.PI / 2 : A + .9}); }); if (BL.bat.parent) BL.bat.parent.remove(BL.bat); if (BL.kind === 'bat') { kids[1 - pk].userData.aR[1].add(BL.bat); BL.bat.position.set(0, -.98 * KID[1 - pk].tor * .5, .02); BL.bat.visible = true; }
  $('mgT').textContent = ''; mgHud(); const c = blCount(); if (BL.kind === 'mato') say(pk === me ? 'あなたの番' : `${KID[pk].n}の番`, pk === me ? `赤いシミをねらって10球。画面をなぞってねらい、押してためて、はなすと投げる。` : 'まずは、よく見ていよう。', 4); else say(pk === me ? 'あなたが、ピッチャー' : 'あなたが、バッター', pk === me ? 'なぞってねらい、押してためて、はなすと投げる。赤までためると速いけれど、それやすい。' : '球が来たら、ボタンを押してふる。ボールは見送る。ボール3つで1点。', 4.5); $('mgSkip').hidden = !(BL.kind === 'mato' && pk !== me && !MG.net); return c;
}
function blCount() { const n = BL.N[BL.kind]; $('clk').textContent = `${Math.min(n, BL.b + 1)} / ${n}`; $('clk').classList.toggle('hot', BL.b >= n - 2); return n; }
function blNext() { BL.ph = 'rd'; BL.t = 0; BL.g = 0; BL.sw = -1; BL.res = null; if (++BL.b >= BL.N[BL.kind]) { if (++MG.i < 2) { AU.tone(660, 0, .3, .12); blTurn(); } else { MG.i = 1; BL.b--; BL.ph = 'end'; blHide(); mgFinish(); } return; } blCount(); }
function blSkip() { const k = blPk(); while (BL.b < BL.N.mato) { const [a, h] = blAiAim(1); MG.n[k] += blMato(a + blGauss() * .04, h + blGauss() * .04)[1]; BL.b++; } say(`${KID[k].n}は ${MG.n[k]}点`, '', 2); mgHud(); BL.b--; blNext(); }
// ---- 判定 ----
function blStain(a, h, m) { const t = Math.max(0, Math.min(1, (.71 - h) / .42)), rx = .165 * (1 - t * .8) + m; return h < .80 + m && h > .28 - m && Math.abs(a - BL.SA) < rx; }
function blMato(a, h) { if (Math.abs(a) > BL.W || h > BL.H + .04 || h < .03) return ['miss', 0]; if (Math.hypot(a - BL.SA, (h - .60) * .8) < .10) return ['core', 3]; return blStain(a, h, .05) ? ['stain', 2] : ['wall', 1]; }
const blZone = (a, h) => Math.abs(a - BL.SA) < .62 && h > .16 && h < 1.04;
const BLT = {core: ['ど真ん中！ ＋3点'], stain: ['シミに当たった！ ＋2点'], wall: ['板に当たった ＋1点'], miss: ['はずれ'], big: ['大当たり！ ＋3点'], hit: ['ヒット！ ＋1点'], goro: ['ゴロ'], swing: ['空ぶり！'], look: ['ストライク！'], ball: ['ボール'], walk: ['ボール3つ ＋1点']};
function blRes(c, v, e) {   // 結果を出す（両方の端末）
  if (BL.res) return; BL.res = c; BL.ph = 'r'; BL.t = 0; $('cap').className = ''; const k = MG.ord[MG.i], good = k === G.me; MG.n[k] += v; mgHud(); const E = $('mgT'); E.textContent = cam.aspect < 1 ? BLT[c][0].replace(/！\s*/, '！\n') : BLT[c][0]; E.className = ''; void E.offsetWidth; E.className = 'hit';
  if (c === 'ball') { BL.bl++; E.textContent = `ボール ${BL.bl}`; } else if (c === 'walk') BL.bl = 0; const g = $('mgG'); if (e !== undefined && ['big', 'hit', 'goro', 'swing'].includes(c)) { const n = Math.abs(e) < .045; g.textContent = n ? 'ちょうど！' : e < 0 ? 'はやい' : 'おそい'; g.className = n ? 'ok' : 'ng'; MG.gt = 1.1; }
  if (v) { AU.tone(good ? 880 : 520, 0, .22, .10); if (v > 1) AU.tone(good ? 1175 : 440, .10, .3, .10); } else if (c !== 'goro') AU.tone(260, 0, .2, .06);
}
// ---- 投げる ----
function blAim() { const s = BL.sway = (BL.sway || 0); return [BL.ax + Math.sin(s * 2.1) * .17 + Math.sin(s * 3.7 + 1) * .05, BL.ay + Math.sin(s * 2.9 + .6) * .12 + Math.sin(s * 1.3) * .05]; }
function blAiAim(m) { const q = [.44, .29, .18][TAG.lv]; return m ? [BL.SA + blGauss() * q * 1.3, .58 + blGauss() * q * .8] : [BL.SA + blGauss() * .55, .58 + blGauss() * .42]; }
function blThrow(a, h, V, own) { const p = P[blPk()], H = KID[blPk()].H; BL.th = {a0: .02, h0: H * .98, a, h, V, T: BL.D / V}; BL.ph = 'f'; BL.t = 0; BL.sw = -1; BL.done = 0; BL.res = null; BL.fy = null; AU.hiss(900, .16, .3, .8); if (own && MG.net) { const r = v => Math.round(v * 1000) / 1000; netSend({t: 'bl', k: 'p', i: MG.i, n: BL.b, a: r(a), h: r(h), V: r(V)}); } BL.ai = null; if (BL.kind === 'bat' && blAlone() && blBk() !== G.me) { const T = BL.th.T, z = blZone(a, h), s = [.115, .080, .052][TAG.lv]; BL.ai = Math.random() < (z ? .92 : .30) ? T * (1 - BL.PL / BL.D) - BL.DLY + blGauss() * s + (BL.lastT - T) * .22 : null; } BL.lastT = BL.D / V; if (own && blPk() === G.me || BL.b) $('cap').className = ''; return p; }
function blPos(t) { const o = BL.th, u = t / o.T; return [o.a0 + (o.a - o.a0) * u, o.h0 + (o.h - o.h0) * u + 4.9 * t * (o.T - t), BL.D * u]; }
function blFree(p, v) { BL.fy = {p, v, n: 0}; }   // 当たったあとは、ふつうの物理で転がる
function blEnd(c, v, e) { if (blJudge()) { blRes(c, v, e); if (MG.net) netSend({t: 'bl', k: 'r', i: MG.i, n: BL.b, c, v, e: e === undefined ? null : Math.round(e * 1000) / 1000}); } }
function blHit(c, e) { const u = BL.D - BL.PL + .25, t = u / BL.D * BL.th.T, p = blPos(t), s = e * 9, V = {big: 19, hit: 13, goro: 7}[c]; blFree(p, [-s * V * .28 + .5, c === 'goro' ? -1 : c === 'big' ? 9 : 4.6, -V]); AU.tone(c === 'goro' ? 300 : 520, 0, .09, .3, 'square'); AU.hiss(2300, .06, .7, 1); if (c === 'big') MG.shk = .25; }
// ---- 1コマ ----
function blTick(dt) {
  const own = blPit(), me = G.me, pk = blPk(), mine = pk === me, hold = MG.hold || KEY.Space ? 1 : 0; let pad = 0; for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && [0, 1].some(i => g.buttons[i] && g.buttons[i].pressed)) pad = 1; const h = hold || pad, press = h && !BL.lh; BL.lh = h; BL.sway = (BL.sway || 0) + dt * (BL.ph === 'w' ? 1.15 : .9);
  if (G.end) { mgEndCam(dt); return; } if (MG.net && NET.c) { if ((MG.snd -= dt) <= 0) { MG.snd = 1; netSend({t: 'mg', i: -1}); } if (G.t - MG.at > 7) { netSend({t: 'bye'}); netLost(); } } MG.gt = Math.max(0, (MG.gt || 0) - dt); if (!MG.gt) $('mgG').className = ''; BL.t += dt;
  if (mine) { const [x, y] = readIn(); BL.ax = Math.max(-1.6, Math.min(1.6, BL.ax + x * dt * .9)); BL.ay = Math.max(.05, Math.min(1.35, BL.ay - y * dt * .9)); }
  if (BL.ph === 'rd') {
    if (BL.t >= 0 && own) { const go = () => { BL.ph = 'w'; BL.g = 0; if (MG.net) netSend({t: 'bl', k: 'w', i: MG.i, n: BL.b}); }; if (mine) { if (press) go(); else if (BL.t > 12) { go(); BL.auto = .6; } } else if (BL.t > .8) { go(); BL.auto = .35 + Math.random() * .55; BL.aim = blAiAim(BL.kind === 'mato' || Math.random() < .35); } if (BL.ph === 'w' && mine && press) BL.auto = 0; }
  } else if (BL.ph === 'w') {
    BL.g += dt / .95; if (own) { const rel = BL.auto ? BL.g >= BL.auto : !h || BL.g > 1.12; if (rel) { if (BL.g < .22 && !BL.auto) { BL.ph = 'rd'; BL.t = Math.max(BL.t, 0); BL.g = 0; } else { const red = BL.g > .85, m = mine ? blAim() : BL.aim, q = red ? .42 : .03; blThrow(m[0] + blGauss() * q, m[1] + blGauss() * q, 7.5 + 6.5 * Math.min(1, BL.g / .85) + (red ? 1.5 : 0), 1); } } }
  } else if (BL.ph === 'f') {
    const o = BL.th, tp = o.T * (1 - BL.PL / BL.D);
    if (BL.kind === 'bat' && BL.sw < 0) { if (blBk() === me && press || BL.ai !== null && BL.t >= BL.ai && blAlone()) { BL.sw = BL.t; AU.hiss(500, .14, .35, .7); if (MG.net) netSend({t: 'bl', k: 's', i: MG.i, n: BL.b}); } }
    if (BL.sw >= 0 && !BL.done && blJudge()) { const e = BL.sw + BL.DLY - tp, q = Math.abs(e), w = blPos(tp), rch = Math.abs(w[0] - BL.SA) < .85 && w[1] > .10 && w[1] < 1.45; if (BL.t >= Math.min(tp + .02, BL.sw + BL.DLY + .02) || q > .17) { BL.done = 1; BL.e = e; const c = !rch || q > .15 ? 0 : q < .045 && blZone(o.a, o.h) ? 'big' : q < .10 ? 'hit' : 'goro'; if (c) { blHit(c, e); blEnd(c, c === 'big' ? 3 : c === 'hit' ? 1 : 0, e); } } }
    if (BL.ph === 'f' && !BL.fy) { const p = blPos(BL.t); if (p[1] < .05) { blFree(p, [0, 1.6, o.V * .55]); AU.hiss(420, .08, .4, .8); } else if (BL.t >= o.T) { const on = Math.abs(o.a) < BL.W && o.h < BL.H + .04; if (on) { blFree(p, [(o.a - o.a0) / o.T * .3 + blGauss(), 1.2, -o.V * .34]); AU.tone(150, 0, .10, .55, 'square'); AU.hiss(700, .09, .8, .8); } else blFree(p, [(o.a - o.a0) / o.T, (o.h - o.h0) / o.T - 4.9 * o.T, o.V]); } if (BL.fy) { const swg = BL.sw >= 0; BL.cs = BL.kind === 'mato' ? blMato(o.a, BL.t < o.T ? 0 : o.h) : swg ? ['swing', 0] : blZone(o.a, o.h) && BL.t >= o.T ? ['look', 0] : BL.bl >= 2 ? ['walk', 1] : ['ball', 0]; blEnd(BL.cs[0], BL.cs[1], swg ? BL.e : undefined); } }
    if (BL.fy && BL.ph === 'f' && BL.t > o.T + 3) blRes(BL.cs[0], BL.cs[1]);   // 相手の返事が来ない時
  } else if (BL.ph === 'r' && BL.t > (BL.res === 'big' ? 2.4 : 1.7)) { blNext(); if (G.end) return; }
  if (BL.fy) { const f = BL.fy; f.v[1] -= 9.8 * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; const w = blW(f.p[0], f.p[2]), y = stGr(w[0], w[1]) - blY(); if (f.p[1] < y + .05) { f.p[1] = y + .05; f.v[1] = Math.abs(f.v[1]) > .8 ? Math.abs(f.v[1]) * .5 : 0; f.v[0] *= .8; f.v[2] *= .8; } }
  $('mgP').style.width = Math.min(100, (BL.ph === 'w' ? BL.g : 0) * 100 / 1.12) + '%'; $('mgP').style.background = BL.g > .85 ? '#e2442f' : ''; $('mgB').hidden = !mine; $('bj').textContent = mine ? BL.ph === 'w' ? 'はなす' : 'ためる' : BL.kind === 'bat' ? 'ふる' : ''; $('bj').hidden = !mine && BL.kind === 'mato'; $('bj').classList.toggle('on', !!h); blCam(dt);
}
const mgEndCam = dt => blCam(dt);
function blCam(dt) {   // 投げる人のうしろ、打つ人は板のうしろから
  const bat = BL.kind === 'bat' && blBk() === G.me, tv = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect * 1.25), y = blY(); MG.shk = Math.max(0, (MG.shk || 0) - dt); const s = Math.sin(G.t * 75) * .05 * MG.shk; let a, b, h, q;
  const zm = bat ? 1.25 : Math.max(1.35, Math.min(1.75, 1.0 / (cam.aspect * .62))), tall = cam.aspect < 1; if (Math.abs(cam.zoom - zm) > .001) { cam.zoom = zm; cam.updateProjectionMatrix(); }
  if (bat) { a = tall ? blW(.02, BL.D + 1.35) : blW(-.30, BL.D + .95); b = blW(tall ? .10 : -.12, 0); h = tall ? 1.95 : 1.72; q = tall ? .5 : .72; } else { const r = Math.max(1.5, Math.min(2.6, 1.0 / tv)); a = blW(tall ? .22 : .55, -r); b = blW(tall ? -.14 : .15, BL.D); h = 1.55; q = tall ? .7 : .85; }
  cam.position.set(a[0], Math.max(y, stGr(a[0], a[1])) + h + s, a[1]); cam.lookAt(b[0], y + q + s, b[1]); G.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
}
function blKids() {   // 投げる姿・打つ姿・球・ねらいの丸
  const pk = blPk(), y = blY(), o = kids[pk].userData, w = BL.ph === 'w' ? Math.min(1, BL.g * 2.2) : 0, f = BL.ph === 'f' || BL.ph === 'r' ? Math.min(1, (BL.ph === 'f' ? BL.t : 9) / .2) * Math.max(0, 1 - (BL.ph === 'r' ? BL.t : Math.max(0, BL.t - .5)) / .8) : 0, put = BL.ph === 'f' && BL.t < .2 ? 1 - BL.t / .2 : 0;
  if (w || f || put) { const e = Math.max(w, put), g = f * (1 - put); o.tor.rotation.x = -.22 * e + .52 * g; o.tor.rotation.y = -.75 * e + .5 * g; o.aR[0].rotation.set(-3.5 * e - .7 * g, 0, -.35 * e); o.aR[1].rotation.x = -.9 * e - .2 * g; o.aL[0].rotation.set(-1.5 * e + .5 * g, 0, .25); o.aL[1].rotation.x = -.3; o.lL[0].rotation.x = -1.15 * e * (1 - put) - .62 * Math.max(g, put); o.lL[1].rotation.x = 1.2 * e * (1 - put) + .25 * g; o.lR[0].rotation.x = .38 * g; o.lR[1].rotation.x = .55 * g; o.head.rotation.x = .1 * e - .4 * g; o.head.rotation.y = .6 * e - .35 * g; o.hip.position.y -= .07 * g; }
  if (BL.kind === 'bat') { const u = kids[1 - pk].userData, s = BL.sw < 0 ? 0 : Math.min(1, (BL.ph === 'f' ? BL.t - BL.sw : 9) / .15), q = s * s * (3 - 2 * s), z = BL.ph === 'r' ? Math.max(0, 1 - Math.max(0, BL.t - .5) * 2) : 1, r = q * z; u.lL[0].rotation.set(-.42, 0, .22); u.lL[1].rotation.x = .5; u.lR[0].rotation.set(-.30, 0, -.22); u.lR[1].rotation.x = .5; u.hip.position.y -= .07; u.hip.rotation.y = -.15 + .55 * r; u.tor.rotation.set(.18, -.95 + 1.9 * r, 0); u.head.rotation.set(-.05, 1.35 - .9 * r, 0); u.aR[0].rotation.set(-1.15 - .3 * r, 0, .30); u.aR[1].rotation.set(-1.15 * (1 - r) - .12, 0, 0); u.aL[0].rotation.set(-1.25 - .2 * r, 0, -.55); u.aL[1].rotation.set(-.85 * (1 - r) - .15, 0, 0); BL.bat.rotation.set(-1.35 * (1 - r) - .05, 0, .10 + .3 * r); }
  let p = null; if (BL.fy) p = BL.fy.p; else if (BL.ph === 'f') p = blPos(BL.t); const S = BL.sh; if (p) { const g = blW(p[0], p[2]); BL.ball.position.set(g[0], y + p[1], g[1]); S.position.set(g[0], stGr(g[0], g[1]) + .02, g[1]); BL.ball.scale.setScalar(1); } else { o.aR[1].updateWorldMatrix(true, false); BL.ball.position.set(.0, -KID[pk].tor * .53, .03).applyMatrix4(o.aR[1].matrixWorld); } BL.ball.visible = !G.end; S.visible = !!p && !G.end;
  const m = pk === G.me && (BL.ph === 'rd' || BL.ph === 'w') && !G.end; BL.mk.visible = m; if (m) { const [a, h] = blAim(), g = blW(a, BL.D - .03); BL.mk.position.set(g[0], y + h, g[1]); BL.mk.rotation.y = BL.A; BL.mk.material.color.set(BL.ph === 'w' && BL.g > .85 ? 0xff5a3c : 0xffe14a); }
}
function blGot(o) {
  if (G.mg !== 2) return; MG.at = G.t; for (let j = 0; j < 3 && !G.end && (o.i > MG.i || o.i === MG.i && o.n > BL.b); j++) { if (BL.ph === 'f' && BL.cs) blRes(BL.cs[0], BL.cs[1]); blNext(); } if (o.i !== MG.i || o.n !== BL.b || G.end) return;
  if (o.k === 'w') { if (BL.ph === 'rd') { BL.ph = 'w'; BL.g = 0; } } else if (o.k === 'p') blThrow(o.a, o.h, o.V, 0); else if (o.k === 's') BL.sw = BL.t; else if (o.k === 'r') { if (o.e !== null && ['big', 'hit', 'goro'].includes(o.c)) blHit(o.c, o.e); blRes(o.c, o.v, o.e === null ? undefined : o.e); }
}
function blDrag(dx, dy) { if (blPk() !== G.me) return; const s = 2.6 / Math.min(W, H * 1.4); BL.ax = Math.max(-1.6, Math.min(1.6, BL.ax + dx * s)); BL.ay = Math.max(.05, Math.min(1.35, BL.ay - dy * s)); }
