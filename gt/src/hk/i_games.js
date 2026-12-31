// ================= 思い出のミニゲーム =================
// ガッタン（12/27 ひでさん「よく遊んでた」）：箱ブランコの背もたれの上に立ち、上の横棒を鉄棒のように握る。足を伸ばす・しゃがむで勢いをつけ、
// 箱がいちばん上まで上がると、手前のいすの柱が、反対側の横棒に下から当たる＝「ガッタン」（HIT は当たる角度）。30秒ずつ交代して、点の多いほうが勝ち。
// 自分の番の動きは自分の端末で計算し、相手の端末へ送る。
const MG = {LEN: 30, READY: 3.4, HIT: 1.56, W2: 6.05, DAMP: .10, UP: .83, DN: -.50, LAG: [.35, .24, .10], hold: 0};
const mgOwn = () => MG.ord[MG.i] === G.me || !MG.net || !NET.c, mgAuto = () => MG.ord[MG.i] !== G.me;
const mgNear = p => MU.s < 2 && G.mode === 'walk' && !G.mg && !p.air && !p.cl && !p.sk && Math.hypot(ST.hako[0].x - p.x, ST.hako[0].z - p.z) < 2.7;
// ---- はじめ・交代・おわり ----
function mgStart(net, back) { if (!net) gameOn('gat'); mgOpen(net, back, 1); mgTurn(); }
function mgOpen(net, back, g) {   // net＝2人対戦、back＝さんぽの途中から、g＝1 ガッタン 2 ピッチング
  if (!G.on || !back) start(G.me); if (back) MG.sv = P.map(p => [p.x, p.y, p.z, p.a]); muOff(); G.mg = g; if (typeof BL === 'object') blHide(); G.end = 0; NET.on = false; Object.assign(MG, {net: !!net, back: !!back, i: 0, n: [0, 0], ord: net ? [1, 0] : [1 - G.me, G.me], at: G.t, snd: 0, rp: null});
  G.free = 1; $('vs').hidden = $('res').hidden = $('title').hidden = true; for (const id of ['memo', 'mm', 'stm', 'bh', 'bd']) $(id).hidden = true; $('vsb').hidden = false; $('mg').hidden = false; $('arr').style.opacity = 0; document.body.classList.add('mgon'); $('bj').textContent = 'のばす'; G.bw = -1; clearTimeout(start.t); $('look').className = ''; $('bj').hidden = $('mgB').hidden = false;
}
function mgTurn() {
  const k = MG.ord[MG.i]; Object.assign(MG, {c: -MG.READY, th: 0, w: 0, e: 0, lh: 0, ax: .6, J: {t: 0, h: 0, at: [-9, -9], in: [null, null], ok: [0, 0], st: 0}, hold: 0, rp: null, cd: 9, sg: 0, ai: {t: 0, h: 0, q: []}}); const w = ST.hako[0]; P.forEach((p, i) => { const [x, z] = i === k ? stL(w.f, -HK.r, 0) : stL(w.f, 2.95, -1.3); Object.assign(p, {x, z, y: stGr(x, z), vx: 0, vz: 0, vy: 0, air: 0, cl: 0, sk: 0, sp: 0, tn: 0}); p.a = Math.atan2(w.x - x, w.z - z); });
  $('mgSkip').hidden = !(mgAuto() && !MG.net); $('mgT').textContent = ''; mgHud(); const me = k === G.me; say(me ? 'あなたの番' : `${KID[k].n}の番`, me ? (MG.net ? '' : `${KID[1 - k].n}は ${MG.n[1 - k]}点。`) + '手前のはしで押してのばす。向こうのはしで、はなしてしゃがむ。ぴったりだと点がふえる。' : MG.net ? 'まずは、よく見ていよう。' : 'もう、いきおいがついている。', MG.READY); MG.ov = 0;
  if (mgAuto() && !MG.net) { MG.c = 0; while (MG.c < MG.LEN - 8) { MG.c += 1 / 120; MG.n[k] += mgRun(1 / 120, mgAi(1 / 120), k); } MG.cd = 0; mgHud(); }   // 1人用では、相手の番は、のこり8秒だけ見る（待つ時間を短く。1/1）
}
function mgNext(send) { if (send && MG.net) netSend({t: 'mge', i: MG.i, n: MG.n}); if (++MG.i < 2) { AU.tone(660, 0, .3, .12); mgTurn(); } else mgFinish(); }
const mgKey = () => G.mg === 2 ? BL.kind : 'gat', mgWins = add => { let w = {}; try { w = JSON.parse(localStorage.getItem('shin_wins')) || {}; } catch (e) {} const n = mgKey(), a = w[n] || [0, 0]; if (add !== undefined) { a[add]++; w[n] = a; try { localStorage.setItem('shin_wins', JSON.stringify(w)); } catch (e) {} } return a; };
function mgFinish() {
  G.end = 1; $('mg').hidden = true; $('cap').className = ''; $('bj').classList.remove('on'); const [a, b] = [MG.n[G.me], MG.n[1 - G.me]], w = a === b ? -1 : a > b ? G.me : 1 - G.me, t = mgWins(w < 0 ? undefined : w), gl = gameEnd(mgKey(), a, b); AU.fin(a > b);
  $('rh').textContent = w < 0 ? '引き分け' : w === G.me ? 'あなたの勝ち！' : `${KID[w].n}の勝ち！`; $('rn').textContent = `${a} 対 ${b}`; $('rt').textContent = `${{gat: 'ガッタンの点。', mato: `${BL.N.mato}球ずつの点。`, bat: '打った点。8球ずつ。', soc: `${BL.N.soc}本ずつの点。`, pk: 'ゴールの数。'}[mgKey()]}${gl}\nこれまでの勝ち数　${t[G.me]} 対 ${t[1 - G.me]}`; const g = MG.net && NET.c && !NET.host; $('again').hidden = g || dayOver(); if (g) $('rt').textContent += '\nもう一度やるときは、相手が押すのを待ってね。'; $('mgBack').hidden = false; $('mgBack').textContent = MG.back || HUB.on ? backT() : 'タイトルへ'; setTimeout(() => { if (G.mg && G.end) $('res').hidden = false; }, 1300);
}
function mgAgain() { if (MG.net && NET.c) netGo(); else if (G.mg === 2) blStart(0, MG.back); else mgStart(0, MG.back); }
function mgOff() { G.mg = 0; blHide(); document.body.classList.remove('mgon'); for (const id of ['mg', 'res', 'mgBack', 'vsb']) $(id).hidden = true; $('again').hidden = false; ST.hakoTh = null; G.end = 0; G.free = 0; kids.forEach(o => { o.scale.setScalar(1); o.userData.hip.rotation.set(0, 0, 0); o.rotation.x = 0; }); }
function mgExit() {
  if (HUB.on) { hubBack(); return; } if (MG.net) { netClose(); location.reload(); return; } G.mg = 0; blHide(); $('bj').hidden = false; G.free = 0; G.end = 0; G.cx = 0; document.body.classList.remove('mgon'); $('mg').hidden = $('res').hidden = $('mgBack').hidden = true; $('again').hidden = false; $('vsb').hidden = true; $('cap').className = ''; $('bh').hidden = $('bd').hidden = false; $('bj').textContent = 'ジャンプ'; ST.hakoTh = null; kids.forEach(o => { o.scale.setScalar(1); o.userData.hip.rotation.set(0, 0, 0); o.rotation.x = 0; });
  if (MG.back) { $('memo').hidden = false; P.forEach((p, i) => { const s = MG.sv[i]; Object.assign(p, {x: s[0], y: s[1], z: s[2], a: s[3]}); }); G.trail = []; } else { G.on = false; $('hud').hidden = true; $('title').hidden = false; document.body.classList.remove('play'); P.forEach((p, i) => { Object.assign(p, {x: -478 + (i ? .29 : -.29), z: 158 + (i ? .32 : -.32), a: 2.3}); p.y = stGr(p.x, p.z); }); }
}
// ---- 1コマ ----
function mgStep(dt, hold) {   // 振り子＋こぐ力。ぶつかったら 1 を返す
  MG.e += ((hold ? 1 : 0) - MG.e) * Math.min(1, dt * 9); MG.w += (-MG.W2 * Math.sin(MG.th) - MG.DAMP * MG.w + MG.DN + (MG.UP - MG.DN) * MG.e) * dt; MG.th += MG.w * dt; if (MG.th < -1.35 && MG.w < 0) MG.w *= .8;
  if (MG.th > MG.HIT && MG.w > 0) { MG.th = MG.HIT; MG.sp = MG.w; MG.w *= -.5; return 1; } return 0;
}
function mgAi(dt) { const A = MG.ai, want = MG.w > .02 || MG.w > -.02 && MG.th <= 0 ? 1 : 0; A.t -= dt; A.q.push(want); const n = Math.round((MG.LAG[TAG.lv] + (A.j || 0)) * 120); if (want !== A.lw) { A.lw = want; A.j = (Math.random() - .5) * .16; } while (A.q.length > n + 1) A.q.shift(); return A.q[0]; }
function mgClang(k, n) { const h = Math.min(1, .55 + (MG.sp || .5) * .35); AU.hiss(1700, .12, .5 * h, .8); AU.hiss(300, .2, .7 * h, .7); for (const [f, l, v] of [[412, .9, .16], [1093, .6, .10], [1862, .35, .06], [96, .25, .4]]) AU.tone(f, 0, l, v * h, f < 100 ? 'sine' : 'triangle'); const e = $('mgT'); e.textContent = n > 4 ? `大ガッタン！ ＋${n}点` : `ガッタン！ ＋${n}点`; if (k === G.me) { SNAP(n, 0); if (!MG.net && !MG.ov && MG.n[k] > MG.n[1 - k]) { MG.ov = 1; e.textContent = `${KID[1 - k].n}をぬいた！`; AU.tone(1568, .2, .5, .12); } } if (n > 4) { AU.tone(784, .05, .3, .10); AU.tone(1175, .15, .4, .10); } e.className = ''; void e.offsetWidth; e.className = 'hit'; mgHud(); }
function mgHud() { [0, 1].forEach(k => { const e = $('vk' + k); e.querySelector('b').textContent = MG.n[k]; e.classList.remove('oni'); }); }
// 点：ガッタン1回で1点。その前の「はなす」と「押す」が、ぴったり（ずれ0.1秒以内）なら1点ずつ足す。3点が2回つづくと、5点の大ガッタン。
// 往復の時間は決まっていて、回数だけだと、だれがやっても同じくらいになるため（12/27 ひでさん）。at＝はしに着いた時刻 [手前, 向こう]、in＝押した時刻 [押す, はなす]
function mgRun(dt, H, k) {
  const J = MG.J; J.t += dt; const w0 = MG.w, hit = mgStep(dt, H), w1 = MG.w, end = e => { J.at[e] = J.t; if (J.in[e] !== null && J.t - J.in[e] < .45) mgJudge(e, J.in[e] - J.t, k); }; let p = 0;
  if (H !== J.h) { J.h = H; const e = H ? 0 : 1; J.in[e] = J.t; if (J.t - J.at[e] < .5) mgJudge(e, J.t - J.at[e], k); }
  if (hit) { p = 1 + J.ok[0] + J.ok[1]; J.st = p === 3 ? J.st + 1 : 0; if (J.st > 1) p = 5; J.ok = [0, 0]; } if (hit || w0 > 0 && w1 <= 0 && MG.th > .1) end(1); else if (w0 < 0 && w1 >= 0 && MG.th < -.1) end(0); return p;
}
function mgJudge(e, d, k) { const J = MG.J, a = Math.abs(d); J.in[e] = null; J.at[e] = -9; J.ok[e] = a <= .10 ? 1 : 0; if (k === G.me && !mgAuto()) mgGrade(d); }
function mgGrade(h) {   // 押す・はなすタイミングのずれ（秒）。押す＝手前のはし、はなす＝向こうのはし
  const a = Math.abs(h), g = $('mgG'); g.textContent = a <= .10 ? 'ぴったり！' : h < 0 ? a < .2 ? '少し、はやい' : 'はやい' : a < .2 ? '少し、おそい' : 'おそい'; g.className = a <= .10 ? 'ok' : 'ng'; if (a <= .10) AU.tone(1175, 0, .12, .05); MG.gt = .7;
}
function mgTick(dt) {
  const k = MG.ord[MG.i] === undefined ? MG.ord[1] : MG.ord[MG.i];
  if (!G.end) {
    const own = mgOwn(), auto = mgAuto(); let h = MG.hold || KEY.Space || KEY.ArrowUp || KEY.KeyW ? 1 : 0; for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && [0, 1].some(i => g.buttons[i] && g.buttons[i].pressed)) h = 1;
    if (own) {
      MG.c += dt; const cd = Math.ceil(-MG.c); if (cd !== MG.cd && cd < 4 && cd >= 0) { MG.cd = cd; AU.tone(cd ? 523 : 1046, 0, cd ? .15 : .5, .14); $('mgT').className = 'cd'; $('mgT').textContent = cd ? cd : 'はじめ！'; }
      if (MG.c >= 0) { let H = h; for (MG.ac = (MG.ac || 0) + dt; MG.ac >= 1 / 120; MG.ac -= 1 / 120) { if (auto) H = mgAi(1 / 120); const p = mgRun(1 / 120, H, k); if (p) { MG.n[k] += p; mgClang(k, p); } } if (MG.c > .8 && $('mgT').className === 'cd') $('mgT').textContent = ''; }
      if (MG.net && (MG.snd -= dt) <= 0) { MG.snd = .06; const r = v => Math.round(v * 1000) / 1000; netSend({t: 'mg', i: MG.i, c: r(MG.c), th: r(MG.th), w: r(MG.w), e: r(MG.e), n: MG.n[k], sp: r(MG.sp || 0)}); }
    } else { MG.c += dt; const o = MG.rp; if (o) { const e = Math.min(.2, G.t - o.at); MG.c = o.c + e; MG.e += (o.e - MG.e) * Math.min(1, dt * 14); const t = Math.min(MG.HIT, o.th + o.w * e); MG.th += (t - MG.th) * (1 - Math.exp(-dt * 22)); if (o.n > MG.n[k]) { const p = o.n - MG.n[k]; MG.n[k] = o.n; MG.sp = o.sp; mgClang(k, p); } } if ((MG.snd -= dt) <= 0) { MG.snd = 1; netSend({t: 'mg', i: -1}); } }
    if (MG.net && NET.c && G.t - MG.at > 7) { netSend({t: 'bye'}); netLost(); }
    const s = Math.sign(MG.w); if (s !== MG.sg && Math.abs(MG.th) > .12) { MG.sg = s; AU.tone(s > 0 ? 610 : 740, 0, .16, .018, 'sawtooth'); }   // きしむ音
    MG.gt = Math.max(0, (MG.gt || 0) - dt); if (!MG.gt) $('mgG').className = ''; const A = Math.hypot(MG.th, MG.w / 2.46); $('mgP').style.width = Math.min(100, A / MG.HIT * 100) + '%'; const L = Math.max(0, Math.ceil(MG.LEN - Math.max(0, MG.c))); $('clk').textContent = `0:${String(L).padStart(2, '0')}`; $('clk').classList.toggle('hot', L <= 5); $('bj').classList.toggle('on', !!(h && !auto)); if (own && MG.c >= MG.LEN) mgNext(1);
  } else { MG.w += (-MG.W2 * Math.sin(MG.th) - .6 * MG.w) * dt; MG.th += MG.w * dt; MG.e *= .95; }
  ST.hakoTh = MG.th; mgCam(dt);
}
function mgSkip() { const k = MG.ord[MG.i]; if (G.end || !mgAuto() || MG.net) return; MG.c = Math.max(0, MG.c); while (MG.c < MG.LEN) { MG.c += 1 / 120; MG.n[k] += mgRun(1 / 120, mgAi(1 / 120), k); } say(`${KID[k].n}は ${MG.n[k]}点`, '', 2); mgHud(); mgNext(0); }
function mgCam(dt) {   // 公園のほうから、横むきに見る。ゆれても、ぶつかっても、画面は動かさない（12/27 ひでさん）。縦の画面では少し遠くから
  const w = ST.hako[0], tv = Math.tan(cam.fov * Math.PI / 360), D = Math.max(4.1, Math.min(6.6, 2.5 / (tv * cam.aspect))), t = .42, a = stL(w.f, t + .55, D), b = stL(w.f, t, 0); cam.position.set(a[0], Math.max(w.y, stGr(a[0], a[1])) + 1.55, a[1]); cam.lookAt(b[0], w.y + 1.22, b[1]); G.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
}
// ---- こぐ姿：手は上の横棒、足は背もたれの上。その間のきょりに合わせて、ひじ・腰・ひざを決める（i＝ゆれる向き、h＝高さ） ----
function mgPose(o, kd) {
  const u = o.userData, k = u.k, th = MG.th, w = ST.hako[0], Hx = -HK.r, Hy = HK.h, sn0 = Math.sin(th), cs0 = Math.cos(th), bx = Hx + HK.et * sn0 - HK.ex * cs0, by = HK.pv - HK.et * cs0 - HK.ex * sn0, A = k.tor * .5, aL = A * 1.98, Lt = k.leg * .48, Ls = k.leg * .52 - .05, lL = Lt + Ls, tb = .06 + k.tor * .90; let d = Math.hypot(bx - Hx, by - Hy); const ux = (bx - Hx) / d, uy = (by - Hy) / d; d -= .055;
  const S = Math.max(1, d / ((aL + tb + lL + .02) * .985)), Fx = Hx + ux * d, Fy = Hy + uy * d, a = aL * S * .97, b = tb * S, q = Math.max(0, Math.min(1, (d - .72) / .6)), lg = lL * S * Math.min(.99, .60 + .22 * MG.e + .25 * q), an = Math.atan2(uy, ux); let bs = null;   // an＝手から足への向き。背中がわ＝an から時計回り
  for (let j = 0; j <= 60 && !bs; j++) for (const sg of [1, -1]) { const be = (1 - q) * 1.12 + sg * j * .025; if (be < -.1 || be > 1.7) continue; const sx = Hx + a * Math.cos(an - be), sy = Hy + a * Math.sin(an - be), D = Math.hypot(Fx - sx, Fy - sy); if (D > b + lg || D < Math.abs(b - lg)) continue; const c = (b * b + D * D - lg * lg) / (2 * b * D), v = Math.atan2(Fy - sy, Fx - sx) - Math.acos(Math.max(-1, Math.min(1, c))); bs = [sx, sy, sx + b * Math.cos(v), sy + b * Math.sin(v)]; break; }
  if (!bs) { const f = d / (a + b + lL * S), m = t => [Hx + ux * t, Hy + uy * t]; bs = [...m(a * f), ...m((a + b) * f)]; }
  const [sx, sy, px, py] = bs, up = (dx, dy) => Math.atan2(dx, dy), dn = (dx, dy) => Math.atan2(-dx, -dy), two = (x0, y0, x1, y1, l0, l1, sd) => { const dx = x1 - x0, dy = y1 - y0, D = Math.min(l0 + l1 - 1e-4, Math.hypot(dx, dy)), g = Math.atan2(dy, dx) + sd * Math.acos(Math.max(-1, Math.min(1, (l0 * l0 + D * D - l1 * l1) / (2 * l0 * D)))), mx = x0 + l0 * Math.cos(g), my = y0 + l0 * Math.sin(g); return [dn(mx - x0, my - y0), dn(x1 - mx, y1 - my)]; };
  const T0 = up(sx - px, sy - py), [t1, t2] = two(px, py, Fx, Fy, Lt * S, Ls * S, 1), [r1, r2] = two(sx, sy, Hx, Hy, A * S, A * .98 * S, -1), ft = -(Math.PI / 2 + an) * .85 - .1;
  o.scale.setScalar(S); o.rotation.set(0, Math.atan2(w.f.c, w.f.s), 0); u.hip.position.y = u.y0; u.hip.rotation.set(T0, 0, 0); u.tor.rotation.set(0, 0, 0); const p = stL(w.f, px, 0); o.position.set(p[0], w.y + py - u.y0 * S, p[1]); u.head.rotation.set(Math.max(-.5, Math.min(.75, -T0 * .55)), 0, 0); u.bag.position.y = 0; u.bag.rotation.x = 0; u.fuk.rotation.set(-T0, 0, 0);
  for (const [l, s] of [[u.lL, 1], [u.lR, -1]]) { l[0].rotation.set(t1 - T0, 0, s * .05); l[1].rotation.set(t2 - t1, 0, 0); l[2].rotation.set(ft - t2, 0, 0); } for (const m of [u.aL, u.aR]) { m[0].rotation.set(r1 - T0, 0, 0); m[1].rotation.set(r2 - r1, 0, 0); }
}
// もう1人は、反対のいすに座る（12/27 ひでさん「もう1人が乗っている状態に」）。いすごと回るので、体はいすにそって動き、床が近づく分だけ、ひざを折りたたむ
// （同「ものすごく体を折り曲げた状態」）。いすの中の位置で考える：F＝前（こぐ人のほう）、U＝上、原点は柱の下
function mgSit(o) {
  const u = o.userData, k = u.k, th = MG.th, w = ST.hako[0], sn = Math.sin(th), cs = Math.cos(th), Lt = k.leg * .48, Ls = k.leg * .52 - .05, A = k.tor * .47, q = Math.max(0, Math.min(1, th / 1.5)), hF = -.20 + .03 * q, hU = HK.n - HK.st + .03 + k.tor * .16, bk = -.10 + .42 * q;
  const two = (F, V, a, b, sd) => { const D = Math.max(Math.abs(a - b) + .002, Math.min(a + b - .002, Math.hypot(F, V))), g = Math.atan2(F, V) + sd * Math.acos(Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D)))); return [g, Math.atan2(F - a * Math.sin(g), V - a * Math.cos(g))]; };   // 下からの角度（前がプラス）
  const X = -.24 + .02 * q, V0 = -.13 + .075, fF = -X * cs - V0 * sn * -1, fU = X * sn * -1 + V0 * cs, S = k.tor * .90, [l0, l1] = two(Math.max(.02, fF - hF), hU - .06 - fU, Lt, Ls, 1), [a0, a1] = two(-.02 - hF - S * Math.sin(bk), hU + S * Math.cos(bk) - (HK.n - HK.et - .15), A, A, -1);
  o.scale.setScalar(1); o.rotation.order = 'YXZ'; o.rotation.set(th, Math.atan2(-w.f.c, -w.f.s), 0); const i = HK.L + HK.n * sn - hF * cs - (hU - u.y0) * sn, h = HK.pv - HK.n * cs - hF * sn + (hU - u.y0) * cs, p = stL(w.f, i, 0); o.position.set(p[0], w.y + h, p[1]); u.hip.position.y = u.y0; u.hip.rotation.set(0, 0, 0); u.tor.rotation.set(bk, 0, 0); u.head.rotation.set(-.55 * q - bk * .4, 0, 0); u.bag.position.y = 0; u.bag.rotation.x = 0; u.fuk.rotation.set(-bk - th, 0, 0);
  for (const [l, s] of [[u.lL, 1], [u.lR, -1]]) { l[0].rotation.set(-l0, 0, s * .14); l[1].rotation.set(l0 - l1, 0, 0); l[2].rotation.set(l1 - th * .9, 0, -s * .14); } for (const [m, s] of [[u.aL, 1], [u.aR, -1]]) { m[0].rotation.set(-a0 - bk, 0, s * .42); m[1].rotation.set(a0 - a1, 0, 0); }   // 両手は、ひじかけのパイプをにぎる
}
function mgKids() { const k = MG.ord[Math.min(1, MG.i)], w = ST.hako[0]; mgSit(kids[1 - k]); mgPose(kids[k], k); ST.U.uCars.value[k].set(w.x + w.f.c * HK.n * Math.sin(MG.th), w.y, w.z + w.f.s * HK.n * Math.sin(MG.th), 0); ST.U.uCars.value[1 - k].set(0, -999, 0, 0); }
function mgCtrl() {
  addEventListener('pointerdown', e => { if (!G.mg) return; const b = e.target.closest && e.target.closest('button'); if (!b && G.mg !== 2 || b && b.id === 'bj') { MG.hold = 1; MG.hp = e.pointerId; } }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (n === 'blur' || e.pointerId === MG.hp) MG.hold = 0; }, true);
  $('mgSkip').onclick = () => { if (G.mg === 2) blSkip(); else mgSkip(); }; $('mgQuit').onclick = mgExit; $('muQuit').onclick = muExit; $('muP').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); muBaitTap(+b.dataset.c); } }); $('mgBack').onclick = () => { if (G.mg) mgExit(); else if (MU.s) muExit(); else if (HUB.on) hubBack(); }; $('toGat').onclick = () => { $('title').hidden = true; $('gat').hidden = false; }; $('gatBack').onclick = () => { $('gat').hidden = true; $('title').hidden = false; }; document.querySelectorAll('[data-gk]').forEach(b => { b.onclick = () => { $('gat').hidden = true; netClose(); NET.ai = 1; G.me = +b.dataset.gk; if (MG.pick === 'tag') tagSolo(G.me); else if (MG.pick === 'muu') { G.mode = 'walk'; muGame(1); } else if (BL.N[MG.pick]) blStart(0, 0, MG.pick); else mgStart(0, 0); }; });
  document.querySelectorAll('[data-bk]').forEach(b => { b.onclick = () => { $('blk').hidden = true; if (HUB.on) hubPick(b.dataset.bk); else if (b.dataset.bk && G.on && !G.mg) { NET.ai = 1; blStart(0, 1, b.dataset.bk); } }; }); document.querySelectorAll('[data-mg]').forEach(b => { b.onclick = () => { MG.pick = b.dataset.mg; document.querySelectorAll('[data-mg]').forEach(c => c.classList.toggle('sel', c === b)); document.querySelectorAll('[data-md]').forEach(c => { c.hidden = c.dataset.md !== MG.pick; }); }; });
  document.querySelectorAll('[data-vg]').forEach(b => { b.onclick = () => { NET.game = b.dataset.vg; document.querySelectorAll('[data-vg]').forEach(c => c.classList.toggle('sel', c === b)); }; });
}
