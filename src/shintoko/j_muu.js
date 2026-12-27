// ================= ムーがくるぞ（12/27 ひでさんの思い出） =================
// 三本道の向こう側の公園の木には「ムー」という見えないナニカがいて、前を通るときにあいさつをしないと追いかけてくる、と兄におどかされていた。
// 遊びの決まり：ムーは音だけを聞いている。走ると聞こえて寄ってくる。しのび足（スティックを少しだけ）はほとんど聞こえない。
// 近くまで来たら、止まって息を止めると気づかれない。木の前から「そこの公園」まで60秒以内に帰れば勝ち。
// ムーの姿は出さない。足音・足あと・ゆれる植えこみ・画面のふちの暗さで、いる方向と近さを伝える。
// s: 0＝なにもない 1＝木の近く（あいさつできる） 2＝勝負中 3＝つかまって真っ暗 4＝終わり
const MU = {s: 0, m: 0, ok: -1, t: 0, R: 9, LEN: 60, HI: 'ムー、こんにちは', RUN: 6.6, WALK: 1.7, CATCH: 1.15, BR: 5.0, SPD: [8.6, 9.4, 10.4], LING: [1.0, 1.4, 1.9], NEAR: [2.4, 3.0, 3.6]};
const muLen = () => MU.v ? MV.LEN : MU.LEN, muTree = () => stL(stF(0, 0, -.64), -274.3, -186.9), muGoal = () => ST.minis[0], muHome = () => stL(stF(0, 0, -.64), -278.6, -188.6), muDist = p => { const t = MU.T || (MU.T = muTree()); return Math.hypot(p.x - t[0], p.z - t[1]); };
function muOff() { MU.v = null; kids.forEach(o => { o.visible = true; }); $('vsb').hidden = true; Object.assign(MU, {s: 0, m: 0, ok: -1, wait: 0, only: 0, nr: 0}); ST.U.uMu.value.set(0, 0, 0, 0); ST.muSw = 0; $('mu').hidden = $('mug').hidden = true; $('muv').style.opacity = 0; $('mub').className = ''; document.body.classList.remove('muon'); $('bd').textContent = 'ダッシュ'; if (MU.foot) MU.foot.forEach(f => { f.m.visible = false; }); muHum(0, 0); }
// ---- 音：左右のある足音、低いうなり、葉の音 ----
function muSnd(f, l, v, pan, ty) { if (!AU.c || !AU.on) return; const c = AU.c, t = c.currentTime, g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = Math.max(-.9, Math.min(.9, pan || 0)); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + l); let s; if (ty) { s = c.createOscillator(); s.type = ty; s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * .8, t + l); s.connect(g); s.start(t); } else { s = c.createBufferSource(); s.buffer = AU.nz; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; s.connect(b); b.connect(g); s.start(t, Math.random() * .4); } s.stop(t + l + .05); g.connect(p); p.connect(AU.g); }
// 声：data/voice.json（名前→mp3）。声がなければ、これまでどおり文字と音だけ
const VOX = {b: {}, go: 0};
function voxLoad() { if (VOX.go || !AU.c) return; VOX.go = 1; for (const n in STVOX) { const s = atob(STVOX[n]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); try { const r = AU.c.decodeAudioData(u.buffer, b => { VOX.b[n] = b; }, () => {}); if (r && r.catch) r.catch(() => {}); } catch (e) {} } }
function muVox(n, pan, v, rate, wait) {   // 鳴らせたら 1
  voxLoad(); const c = AU.c, b = VOX.b[n]; if (!c || !AU.on || !b) return 0; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = (v || 1) * 1.6; if (p.pan) p.pan.value = Math.max(-.9, Math.min(.9, pan || 0)); s.connect(g); g.connect(p); p.connect(AU.g); s.start(c.currentTime + (wait || 0)); return 1;
}
function muHum(a, w) {   // a＝うなり、w＝葉の音
  if (!AU.c) return; if (!MU.h) { if (!a && !w) return; const c = AU.c, g = c.createGain(), h = c.createGain(), n = c.createBufferSource(), b = c.createBiquadFilter(); g.gain.value = h.gain.value = 0; for (const f of [41, 43.6, 61.7]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); } n.buffer = AU.nz; n.loop = true; b.type = 'bandpass'; b.frequency.value = 2100; b.Q.value = .5; n.connect(b); b.connect(h); n.start(); g.connect(AU.g); h.connect(AU.g); MU.h = [g, h, b]; }
  const t = AU.c.currentTime, k = AU.on ? 1 : 0; MU.h[0].gain.setTargetAtTime(a * k, t, .25); MU.h[1].gain.setTargetAtTime(w * k * (.7 + .3 * Math.sin(G.t * 1.7) * Math.sin(G.t * .61)), t, .18);
}
const muPan = (x, z) => { const a = Math.atan2(x - P[G.me].x, z - P[G.me].z) - G.yaw; return -Math.sin(a) * .85; };
// ---- あいさつ・始まり・終わり ----
function muHello() { if (!G.on || G.end || G.mg || MU.s !== 1) return; MU.s = 0; MU.ok = G.t + 75; MU.nr = 0; muSnd(98, 1.6, .20, 0, 'sine'); muVox(G.me ? 'hide_hi' : 'taka_hi'); say(`「${MU.HI}」`, '葉っぱの音が、すうっと静かになった。', 4); }
function muPlace(p) { const [x, z] = muHome(), g = muGoal(); Object.assign(p, {x, z, y: stGr(x, z), vx: 0, vz: 0, vy: 0, air: 0, sk: 0, cl: 0, a: Math.atan2(g[0] - x, g[1] - z)}); G.yaw = p.a; G.cx = 0; G.pitch = .1; G.trail = []; }
function muSpawn() { const t = MU.only ? stL(stF(0, 0, -.64), -277.5, -200) : MU.T || (MU.T = muTree()); if (MU.v) { const h = muHome(), g = muGoal(), c = tagFree(h[0] + (g[0] - h[0]) * MV.AT, h[1] + (g[1] - h[1]) * MV.AT); t[0] = tagX(c); t[1] = tagZ(c); }   // 対戦のムーは、帰り道のとちゅうから
  Object.assign(MU, {x: t[0], z: t[1], a: 0, md: 'wait', mt: 1.2, tx: t[0], tz: t[1], st: 0, fl: 0, sp: 0, br: 1, gasp: 0, hold: 0, nz: 0}); }
function muGame(only) {   // only＝タイトルからこの遊びだけ
  const p0 = P[G.me]; if (only) { start(G.me); $('memo').hidden = $('bh').hidden = true; clearTimeout(start.t); $('look').className = ''; muPlace(P[G.me]); const q = P[1 - G.me], [x, z] = stL(stF(0, 0, -.64), -279.6, -185.5); Object.assign(q, {x, z, y: stGr(x, z), a: 0}); }
  MU.only = only ? 1 : 0; muSpawn(); Object.assign(MU, {s: 2, t: 0, c: 0, wait: 1, qt: 0, hb: 0, tip: 0}); if (!only) { const l = muDist(p0); if (l > 10) { MU.x = p0.x + (MU.T[0] - p0.x) / l * 10; MU.z = p0.z + (MU.T[1] - p0.z) / l * 10; } } G.bw = -1; $('mug').hidden = false; document.body.classList.add('muon'); $('bd').hidden = false; $('bd').textContent = '息を止める'; muSnd(300, .5, .5, 0); for (const f of [55, 58.3]) muSnd(f, 2.6, .5, 0, 'sine'); say('「おい、ムーが追いかけてくるぞ！！」', 'ムーは音を聞いている。そこの公園まで帰れ！', 4); muVox('kuruzo');
}
const muBest = v => { let w = {}; try { w = JSON.parse(localStorage.getItem('shin_wins')) || {}; } catch (e) {} if (v && (!w.muu || v < w.muu)) { w.muu = v; try { localStorage.setItem('shin_wins', JSON.stringify(w)); } catch (e) {} } return w.muu; };
function muFinish(win) {
  if (MU.v) { muVsEnd(win); return; }
  const t = Math.round(MU.t * 10) / 10, b = muBest(win ? t : 0); MU.s = 4; MU.et = 0; muHum(0, 0); $('mug').hidden = true; $('mu').hidden = true; if (win) { AU.get(); G.cheer = 2; muVox('uso', 0, 1, 1, 1.6); } else AU.chime(); $('arr').style.opacity = 0; $('cap').className = '';
  $('rh').textContent = win ? '逃げきった！' : '5時のチャイム'; $('rn').textContent = win ? `${t.toFixed(1)}秒` : '時間ぎれ'; $('rt').textContent = (win ? '「……うそだよ」と、たかひろが笑った。' : 'まだ、木のほうから足音がする。') + `\nつかまった回数：${MU.c}` + (b ? `\nいちばん早い記録：${b.toFixed(1)}秒` : ''); $('again').hidden = false; $('mgBack').hidden = false; $('mgBack').textContent = MU.only && !HUB.on ? 'タイトルへ' : 'さんぽにもどる'; setTimeout(() => { if (MU.s === 4) $('res').hidden = false; }, 1500);
}
function muAgain() { if (MU.v) { if (NET.c) netGo(); else muVs(1); return; } $('res').hidden = $('mgBack').hidden = true; if (MU.only) muGame(1); else { muPlace(P[G.me]); muGame(0); } }
function muExit() { if (HUB.on && (MU.v || MU.only)) { hubBack(); return; } if (MU.v) { netClose(); location.reload(); return; } const o = MU.only; $('res').hidden = $('mgBack').hidden = true; muOff(); MU.ok = G.t + 60; $('arr').style.opacity = 0; $('bj').textContent = 'ジャンプ'; $('bh').hidden = !!HUB.on; if (HUB.on) { hubCard(1); G.bw = -1; } if (o) { G.on = false; $('hud').hidden = true; $('title').hidden = false; document.body.classList.remove('play'); $('memo').hidden = false; P.forEach((p, i) => { Object.assign(p, {x: -478 + (i ? .29 : -.29), z: 158 + (i ? .32 : -.32), a: 2.3}); p.y = stGr(p.x, p.z); }); G.cx = 0; } }
function muCatch() { MU.s = 3; MU.ct = 0; MU.c++; muHum(0, 0); if (MU.v) netSend({t: 'me', i: MU.v.i, k: 'c', n: MU.c}); $('mub').className = 'on'; $('mub').textContent = ''; $('cap').className = ''; muSnd(500, .25, .5, 0); if (G.me) muVox('uwa', 0, .8); setTimeout(() => { if (MU.s === 3) { $('mub').textContent = 'ムーだよ…'; muVoice(); } }, 700); }
function muVoice() { if (muVox('muu', .7, 1.25)) { muVox('muu2', -.7, .55, 1, .35); return; } muSnd(104, 1.5, .5, .7, 'sine'); muSnd(212, 1.4, .10, .7, 'triangle'); muSnd(1300, 1.1, .10, .7); }
// ---- 兄は先に逃げて、公園で待っている ----
function muMate(q, p, k, dt) {
  if (MU.v) return 1;
  if (!MU.wait) return 0; const g = muGoal(); if ((MU.s < 2 || MU.s === 4 && !MU.only) && Math.hypot(q.x - p.x, q.z - p.z) < 6) { MU.wait = 0; G.trail = []; return 0; } q.sk = 0; q.cl = 0; const l = Math.hypot(g[0] - q.x, g[1] - q.z); if (l < 2.5) { walk(k, q, 0, 0, 0, 0, dt); q.a = Math.atan2(p.x - q.x, p.z - q.z); return 1; }
  if ((MU.qt -= dt) <= 0) { MU.qt = .5; tagFlood(TAG.D[0], tagFree(g[0], g[1]), tagFree(q.x, q.z), 0, 60000); } const c = tagStep(TAG.D[0], tagFree(q.x, q.z), 3), dx = tagX(c) - q.x, dz = tagZ(c) - q.z, L = Math.hypot(dx, dz) || 1; walk(k, q, dx / L, dz / L, 1, q.sp < .6 && G.t % 1 < .1, dt); return 1;
}
// ---- 自分の動き：強く倒す＝走る（大きな音）、少し倒す＝しのび足、息を止める＝その場で止まる ----
function muMove(p, mx, mz, hold, jump, dt) {
  if (MU.v && MU.v.muu) { muPlay(p, mx, mz, jump, dt); return; }
  const L = Math.hypot(mx, mz), k = MU.K || (MU.K = Object.create(KID[G.me])); Object.setPrototypeOf(k, KID[G.me]); if (hold && MU.gasp <= 0 && MU.br > 0) { MU.hold = 1; MU.br -= dt / MU.BR; if (MU.br <= 0) { MU.br = 0; MU.gasp = 1.6; MU.hold = 0; MU.loud = .5; muVox('puha', 0, .9, G.me ? 1 : .86) || AU.hiss(1100, .5, .4, .7); say('ぷはっ！', '息が切れて、大きな音が出た。', 1.6); } } else { MU.hold = 0; MU.gasp = Math.max(0, MU.gasp - dt); if (!hold) MU.br = Math.min(1, MU.br + dt / 4.5); }
  const run = L > .72; k.run = k.dash = run ? MU.RUN : (MU.v ? MV.WALK : MU.WALK) / Math.max(.3, L); if (MU.hold || L < .12) mx = mz = 0; const a0 = p.air; walk(k, p, mx, mz, 0, jump && !MU.hold, dt); MU.loud = Math.max(0, (MU.loud || 0) - dt); MU.nz = MU.loud > 0 ? 26 : a0 && !p.air ? 18 : p.sp > 3.4 ? 34 : p.sp > .5 ? 4.2 : MU.hold ? 0 : MU.NEAR[TAG.lv];   // 音のとどくきょり
}
// ---- ムー：聞こえた所へ走ってくる → そのあたりをうろうろ → 少し先へ行って耳をすます ----
function muMind(p, dt) {
  const l = Math.hypot(p.x - MU.x, p.z - MU.z), g = muGoal(); MU.mt -= dt; const hear = MU.md !== 'wait' && l < MU.nz;
  if (hear) { MU.md = 'hunt'; MU.tx = p.x; MU.tz = p.z; MU.mt = 9; MU.hr = .15; } else if (MU.md === 'wait') { if (MU.mt <= 0) { MU.md = 'go'; MU.mt = 0; } }
  let v = 0, dx = MU.tx - MU.x, dz = MU.tz - MU.z, L = Math.hypot(dx, dz);
  if (MU.md === 'hunt') { v = L < 3.5 && !hear ? 4.4 : MU.SPD[TAG.lv]; if (L < .5 && !hear || MU.mt <= 0) { MU.md = 'sniff'; MU.mt = MU.LING[TAG.lv] * (.8 + Math.random() * .4); MU.sx = MU.x; MU.sz = MU.z; MU.sa = Math.random() * 6; } }
  else if (MU.md === 'sniff') { MU.sa += dt * 1.5; MU.tx = MU.sx + Math.cos(MU.sa) * 1.3; MU.tz = MU.sz + Math.sin(MU.sa) * 1.3; v = 1.7; if (MU.mt <= 0) { MU.md = 'go'; MU.mt = 0; } }
  else if (MU.md === 'go') { v = 8; if (MU.mt <= 0) { MU.mt = 5; const q = Math.random(), a = Math.atan2(g[0] - p.x, g[1] - p.z) + (q < .75 ? Math.PI : 0) + (Math.random() - .5) * 1.8, r = q > .5 && q < .75 && MU.nz < 4.5 && l > 7 ? 1 + Math.random() * 3 : 20 + Math.random() * 7, c = tagFree(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); MU.tx = tagX(c); MU.tz = tagZ(c); } if (L < 1) v = 0; }
  dx = MU.tx - MU.x; dz = MU.tz - MU.z; L = Math.hypot(dx, dz); if (v && L > 2.2 && !tagClear(MU.x, MU.z, MU.tx, MU.tz)) { if ((MU.fl -= dt) <= 0) { MU.fl = .35; tagFlood(TAG.D[1], tagFree(MU.tx, MU.tz), tagFree(MU.x, MU.z), 0, 60000); } const c = tagStep(TAG.D[1], tagFree(MU.x, MU.z), 3); dx = tagX(c) - MU.x; dz = tagZ(c) - MU.z; L = Math.hypot(dx, dz); }
  if (v && L > .02) { const s = Math.min(L, v * dt); MU.x += dx / L * s; MU.z += dz / L * s; MU.a = Math.atan2(dx, dz); MU.st += s; } MU.sp = v; return Math.hypot(p.x - MU.x, p.z - MU.z);
}
function muStep(x, y, z, a, pan, v) {   // ムーの足音と足あと。はだしの小さな足
  if (!MU.foot) { const g = new T.BufferGeometry(), P0 = [], I = [], el = (cx, cz, rx, rz) => { const o = P0.length / 3; P0.push(cx, 0, cz); for (let i = 0; i <= 10; i++) P0.push(cx + Math.cos(i * .6283) * rx, 0, cz + Math.sin(i * .6283) * rz); for (let i = 1; i <= 10; i++) I.push(o, o + i + 1, o + i); }; el(0, -.055, .034, .042); el(.006, .035, .045, .05); for (let i = 0; i < 5; i++) el(-.036 + i * .019, .108 - Math.abs(i - 1.2) * .008, .0085, .0125); g.setAttribute('position', new T.Float32BufferAttribute(P0, 3)); g.setIndex(I); MU.foot = Array.from({length: 46}, () => { const m = new T.Mesh(g, new T.MeshBasicMaterial({color: 0xa9cdd0, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); return {m, t: 0}; }); }
  const f = MU.foot[MU.fi = ((MU.fi || 0) + 1) % MU.foot.length], s = MU.fi % 2 ? 1 : -1; f.m.position.set(x + Math.cos(a) * .10 * s, y + .035, z - Math.sin(a) * .10 * s); f.m.rotation.y = a; f.m.scale.set(1.35 * s, 1, 1.35); f.m.visible = true; f.t = 26; if (v > .04) { muSnd(150, .16, .75 * v, pan); muSnd(720, .07, .20 * v, pan); }
}
function muTick(dt, p) {
  const U = ST.U.uMu.value, solo = G.mode === 'walk'; let mt = 0, hum = 0, wind = 0, shake = 0; if (MU.foot) for (const f of MU.foot) if (f.m.visible) { f.t -= dt; f.m.material.opacity = Math.min(.55, f.t * .12); if (f.t <= 0) f.m.visible = false; } if (!solo) return; if (MU.v && muVsTick(dt, p)) return; const d = muDist(p), t = MU.T;
  if (MU.s < 2) {
    if (G.t < MU.ok) { MU.s = 0; MU.nr = 0; } else if (d < MU.R) { if (!MU.s) { MU.s = 1; say(MU.wait ? '葉っぱの音がする……' : '「ムーに、あいさつしろよ」', MU.wait ? 'この木の前を通るときは、ムーにあいさつをする。' : 'たかひろが、小さい声で言った。', 4); if (!MU.wait) muVox('aisatsu'); } if (d < 6.5) MU.nr = 1; } else if (MU.s === 1 && d > MU.R + 1.5) { if (MU.nr && !hubNet()) { if (HUB.on) { HUB.last = 3; HUB.done[3] = 1; hubList(); hubHide(); } muGame(0); } else MU.s = 0; }
    if (MU.s === 1) { const n = Math.max(0, 1 - d / 11); mt = .18 + .34 * n; wind = .05 + .16 * n; U.y = t[0]; U.z = t[1]; shake = .5 * n; hum = .05 * n; }
  } else if (MU.s === 2) {
    MU.t += dt; const l = MU.v && !MU.v.ai ? muNet(p, dt) : muMind(p, dt), pan = muPan(MU.x, MU.z), c = Math.max(0, Math.min(1, 1 - (l - 1) / 15)), da = Math.atan2(MU.x - p.x, MU.z - p.z) - G.yaw, on = MU.md !== 'wait'; mt = 1; hum = .10 + .24 * c; wind = .02 + .10 * c; shake = on ? 1 : 0; U.y = MU.x; U.z = MU.z;
    if (MU.st > .72) { MU.st = 0; muStep(MU.x, floorAt(MU.x, MU.z, stGr(MU.x, MU.z) + .3)[0], MU.z, MU.a, pan, Math.max(0, 1 - l / 26)); if (Math.random() < .4) muSnd(2400, .22, .14 * c, pan); }
    if ((MU.hb -= dt) <= 0) { MU.hb = 1.15 - .72 * c; muSnd(62, .17, .55, 0, 'sine'); setTimeout(() => muSnd(54, .17, .4, 0, 'sine'), 120); MU.pu = 1; } if (l < 4 && (MU.bh = (MU.bh || 0) - dt) <= 0) { MU.bh = 1.3; muSnd(900, .8, .16, pan); }
    MU.pu = Math.max(0, (MU.pu || 0) - dt * 2.5); { const v = $('muv'), k = 34 * c; v.style.opacity = Math.min(1, .22 + .70 * c); v.style.setProperty('--x', 50 + Math.sin(da) * k + '%'); v.style.setProperty('--y', 52 - Math.cos(da) * k * .8 + '%'); }   // ムーのいる側のふちが暗くなる
    const go = muGoal(), gl = Math.hypot(go[0] - p.x, go[1] - p.z), a = Math.atan2(go[0] - p.x, go[1] - p.z) - G.yaw, ar = $('arr'); ar.style.opacity = .85; ar.classList.remove('bad'); ar.firstElementChild.style.transform = `rotate(${-a * 57.3}deg)`; ar.firstElementChild.style.opacity = 1; ar.lastElementChild.textContent = `そこの公園　${Math.round(gl)}m`;
    { const L = Math.max(0, Math.ceil(muLen() - MU.t)); $('clk').textContent = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}`; $('clk').classList.toggle('hot', L <= 10); $('muH').style.transform = `scale(${1 + .35 * MU.pu * (.4 + c)})`; $('muK').style.width = c * 100 + '%'; $('muB').style.width = MU.br * 100 + '%'; $('muN').textContent = MU.hold ? '息を止めている' : MU.gasp > 0 ? 'ハア、ハア……' : p.sp > 3.4 ? '走る音が聞こえている' : p.sp > .5 ? 'しのび足' : l < 6 ? '息を止めろ！' : '静かにしている'; $('mug').className = l < 6 && !MU.hold ? 'hot' : ''; }
    if (!MU.tip && MU.t > 3 && MU.md === 'hunt' && l < 14) { MU.tip = 1; say('近づいてくる！', '止まって、「息を止める」を押したままにする。', 3); }
    if (gl < 8) muFinish(1); else if (MU.t >= muLen()) muFinish(0); else if (l < MU.CATCH && !MU.hold) muCatch();
  } else if (MU.s === 3) { mt = 1; MU.t += dt; MU.ct += dt; p.vx = p.vz = p.sp = 0; if (MU.ct > 2.6) { $('mub').className = ''; if (MU.t >= muLen()) muFinish(0); else { muPlace(p); muSpawn(); MU.s = 2; if (MU.v) { MU.v.rp = null; netSend({t: 'me', i: MU.v.i, k: 'r'}); } say('木の前に、もどされた', 'もう一度、そこの公園まで。', 2.5); } } } else { MU.et += dt; p.vx = p.vz = p.sp = 0; }
  if (MU.s < 2 || MU.s === 4) { const v = $('muv'), o = +v.style.opacity || 0; if (o) v.style.opacity = Math.max(0, o - dt * .7); }
  MU.m += (mt - MU.m) * (1 - Math.exp(-dt * (mt > MU.m ? 2.2 : 1.6))); if (MU.m < .004) MU.m = 0; U.x = MU.m; U.w += (shake - U.w) * Math.min(1, dt * 5); ST.muSw = MU.s === 2 || MU.s === 3 ? 1 : MU.m; if (hum || wind || MU.h) muHum(hum, wind);
  $('mu').hidden = MU.s !== 1; if (KEY.KeyE) { KEY.KeyE = 0; if (MU.s === 1) muHello(); }
}

// ================= ムーがくるぞ・2人対戦 =================
// 1人が帰る人、もう1人がムー。交代して、早く「そこの公園」に着いたほうの勝ち（75秒で時間ぎれ）。先にムーになるのは、たかひろ。
// ムーから見えるのは音だけ：聞こえた時だけ相手の姿が出る。とまると耳がよくなる。公園のまわり15mには入れない。ムーは帰り道のとちゅうから始まるので、走ればすぐ先回りされる。
// つかまったか・着いたかは、帰る人の端末で決める。v: i＝何回め muu＝自分がムー T＝2人のタイム C＝つかまった回数 ai＝相手がコンピューター
const MV = {ZONE: 15, SPD: 6.4, EAR: 1.5, HEAD: 2, AT: .42, WALK: 2.2, LEN: 75}, muRunner = i => i ? 0 : 1;
function muVs(ai) {
  G.mode = 'walk'; start(G.me); clearTimeout(start.t); $('look').className = ''; $('memo').hidden = $('bh').hidden = $('vs').hidden = $('res').hidden = $('mgBack').hidden = $('title').hidden = true; NET.on = false; MU.only = 1;
  MU.v = {i: 0, T: [0, 0], C: [0, 0], ai: ai ? 1 : 0, at: G.t}; $('vsb').hidden = false; muVsTurn();
}
function muVsHud() { [0, 1].forEach(k => { const e = $('vk' + k), t = MU.v.T[k]; e.querySelector('b').textContent = t ? t >= MV.LEN ? '時間ぎれ' : t.toFixed(1) + '秒' : '－'; e.classList.remove('oni'); }); }
function muVsTurn() {
  const v = MU.v, r = muRunner(v.i), p = P[r], m = P[1 - r]; Object.assign(v, {muu: G.me !== r, rp: null, snd: 0, at: G.t, lh: null, nzT: 0, still: 0, hear: 0, bm: 0, head: 0}); G.cheer = 0; $('mub').className = ''; muPlace(p); muSpawn(); Object.assign(m, {x: MU.x, z: MU.z, y: stGr(MU.x, MU.z), vx: 0, vz: 0, vy: 0, air: 0, sk: 0, cl: 0, sp: 0, a: p.a + Math.PI});
  Object.assign(MU, {s: 2, t: 0, c: 0, wait: 0, hb: 0, tip: 1, br: 1}); if (v.muu) { const g = muGoal(); G.yaw = m.a; G.cx = 0; MU.a = m.a; } G.bw = -1; $('bj').textContent = 'ジャンプ'; $('mug').hidden = false; document.body.classList.add('muon'); $('bd').hidden = v.muu; $('muH').textContent = v.muu ? '音' : '♥'; $('muI').textContent = v.muu ? '耳' : '息'; $('bd').textContent = '息を止める'; muVsHud(); muSnd(300, .5, .5, 0); for (const f of [55, 58.3]) muSnd(f, 2.6, .5, 0, 'sine');
  if (v.muu) say('あなたが、ムー', `${KID[r].n}の足音を聞いて、つかまえろ。とまると、よく聞こえる。`, 4); else { say('「おい、ムーが追いかけてくるぞ！！」', `ムーは${v.ai ? 'コンピューター' : KID[1 - r].n}。音をたてずに、そこの公園まで帰れ！`, 4); muVox('kuruzo'); }
}
function muVsEnd(win) {   // 帰る人の端末（または、コンピューターが帰る人の時）で決まる
  const v = MU.v, r = muRunner(v.i), t = win ? Math.max(.1, Math.round(MU.t * 10) / 10) : MV.LEN; netSend({t: 'me', i: v.i, k: 'f', v: t, n: MU.c}); muVsNext(t, MU.c);
}
function muVsNext(t, c) {
  const v = MU.v, r = muRunner(v.i), ok = t < MV.LEN; v.T[r] = t; v.C[r] = c; muVsHud(); muHum(0, 0); ok ? AU.get() : AU.chime(); $('arr').style.opacity = 0; $('mug').hidden = true; $('mub').className = ''; MU.s = 5; MU.et = 0; v.last = `${KID[r].n}は ${ok ? t.toFixed(1) + '秒で帰った' : '時間ぎれ'}`;
  say(v.last, `つかまった回数：${c}${v.i ? '' : '。つぎは、役を交代。'}`, 3.6);
}
const muVsWins = k => { let w = {}; try { w = JSON.parse(localStorage.getItem('shin_wins')) || {}; } catch (e) {} const a = w.muv || [0, 0]; if (k >= 0) { a[k]++; w.muv = a; try { localStorage.setItem('shin_wins', JSON.stringify(w)); } catch (e) {} } return a; };
function muVsResult() {
  const v = MU.v, [a, b] = v.T, w = a !== b ? a < b ? 0 : 1 : v.C[0] !== v.C[1] ? v.C[0] < v.C[1] ? 0 : 1 : -1, n = muVsWins(w), f = t => t >= MV.LEN ? '時間ぎれ' : t.toFixed(1) + '秒'; MU.s = 4; MU.et = 0; kids.forEach(o => { o.visible = true; }); $('cap').className = '';
  $('rh').textContent = w < 0 ? '引き分け' : w === G.me ? 'あなたの勝ち！' : `${KID[w].n}の勝ち！`; $('rn').textContent = w < 0 ? f(a) : f(v.T[w]); $('rt').textContent = `たかひろ ${f(a)}（つかまった回数 ${v.C[0]}）\nひでき ${f(b)}（つかまった回数 ${v.C[1]}）\nこれまでの勝ち数\nたかひろ ${n[0]}　ひでき ${n[1]}`;
  const g = NET.c && !NET.host; $('again').hidden = !!g; if (g) $('rt').textContent += '\nもう一度やるときは、相手が押すのを待ってね。'; $('mgBack').hidden = false; $('mgBack').textContent = HUB.on ? 'さんぽにもどる' : 'タイトルへ'; $('res').hidden = false;
}
// ---- 通信 ----
function muVsGot(o) {
  const v = MU.v; if (!v) return; v.at = G.t; if (o.i !== v.i) return;
  if (o.t === 'mp') { if (o.r === (v.muu ? 1 : 0)) { o.at = G.t; v.rp = o; } }
  else if (o.t === 'me' && v.muu && MU.s < 4) { if (o.k === 'c') { MU.c = o.n; MU.s = 3; MU.ct = 0; $('mub').className = 'on'; $('mub').textContent = 'つかまえた！'; muVoice(); } else if (o.k === 'r') muVsBack(); else if (o.k === 'f') { MU.c = o.n; muVsNext(o.v, o.n); } }
}
function muVsBack() { const v = MU.v, m = P[G.me]; muSpawn(); Object.assign(m, {x: MU.x, z: MU.z, y: stGr(MU.x, MU.z), vx: 0, vz: 0, vy: 0, air: 0, sp: 0}); G.cx = 0; v.lh = null; v.head = MU.t + MV.HEAD; MU.s = 2; $('mub').className = ''; if (v.ai) muPlace2(P[1 - G.me]); else v.rp = null; }
function muPlace2(p) { const y = G.yaw, c = G.cx; muPlace(p); G.yaw = y; G.cx = c; }
function muVsLost() { const v = MU.v; NET.c = null; if (v.ai || MU.s === 4) return; v.ai = 1; NET.ai = 1; MU.md = 'go'; MU.mt = 0; if (v.muu && MU.s === 3) MU.ct = 0; say('相手との接続が切れました', 'コンピューターが、かわりに続けます。', 4); }
function muSend(p, r) { const v = MU.v, q = n => Math.round(n * 100) / 100; netSend({t: 'mp', i: v.i, r, x: q(p.x), y: q(p.y), z: q(p.z), a: q(p.a), sp: q(p.sp || 0), vx: q(p.vx), vz: q(p.vz), air: p.air, cl: p.cl || 0, nz: r ? Math.round(MU.nz * 10) / 10 : 0, h: MU.hold ? 1 : 0, tt: q(MU.t), md: r ? 0 : MU.md === 'wait' ? 1 : 0}); }
function muNet(p, dt) {   // 帰る人の画面：届いた位置にムーを動かす
  const o = MU.v.rp; if (o) { const e = Math.min(.25, G.t - o.at), tx = o.x + o.vx * e, tz = o.z + o.vz * e, f = 1 - Math.exp(-dt * 13), x0 = MU.x, z0 = MU.z; if (Math.hypot(tx - x0, tz - z0) > 8) { MU.x = tx; MU.z = tz; } else { MU.x += (tx - x0) * f; MU.z += (tz - z0) * f; MU.st += Math.hypot(MU.x - x0, MU.z - z0); } MU.a = o.a; MU.md = o.md ? 'wait' : 'go'; } else MU.md = 'wait'; return MU.md === 'wait' ? Math.max(9, Math.hypot(p.x - MU.x, p.z - MU.z)) : Math.hypot(p.x - MU.x, p.z - MU.z);
}
// ---- 1コマ。1を返したら、1人用の処理はしない（ムーの側、合間） ----
function muVsTick(dt, p) {
  const v = MU.v; if (NET.c && G.t - v.at > 7) { netSend({t: 'bye'}); muVsLost(); }
  if ((v.snd -= dt) <= 0) { v.snd = .06; if (MU.s === 2) muSend(p, v.muu ? 0 : 1); else netSend({t: 'mp', i: -1}); }
  const U = ST.U.uMu.value, fade = m => { MU.m += (m - MU.m) * (1 - Math.exp(-dt * 2)); U.x = MU.m; U.w += (0 - U.w) * Math.min(1, dt * 5); const e = $('muv'), o = +e.style.opacity || 0; if (o) e.style.opacity = Math.max(0, o - dt * .7); };
  if (MU.s === 5) { fade(0); p.vx = p.vz = p.sp = 0; if ((MU.et += dt) > 3.6) { if (v.i) muVsResult(); else { v.i = 1; muVsTurn(); } } return 1; } if (MU.s === 4) { fade(0); p.vx = p.vz = p.sp = 0; return 1; } if (!v.muu) return 0;
  // ここから、ムーの側
  const q = P[1 - G.me], g = muGoal(); if (MU.s === 3) { MU.t += dt; p.vx = p.vz = p.sp = 0; if (v.ai && (MU.ct += dt) > 2.6) { if (MU.t >= MV.LEN) muVsEnd(0); else muVsBack(); } return 1; }
  let nz = 0; if (v.ai) { MU.t += dt; nz = muRunAi(q, p, dt); } else { MU.t += dt; const o = v.rp; if (o) { const e = Math.min(.25, G.t - o.at), f = 1 - Math.exp(-dt * 13), tx = o.x + o.vx * e, tz = o.z + o.vz * e; if (Math.hypot(tx - q.x, tz - q.z) > 8) { q.x = tx; q.z = tz; } q.x += (tx - q.x) * f; q.z += (tz - q.z) * f; q.y += (o.y - q.y) * f; const d = o.a - q.a; q.a += Math.atan2(Math.sin(d), Math.cos(d)) * f; q.sp = o.sp; q.air = o.air; q.cl = o.cl; MU.t += Math.max(-.5, Math.min(.5, o.tt + e - MU.t)) * Math.min(1, dt * 4); nz = o.nz; } }
  const l = Math.hypot(q.x - p.x, q.z - p.z); v.still = p.sp < .4 ? v.still + dt : 0; const hr = nz && l < (nz < 6 && v.still > .5 ? nz * MV.EAR : nz); if (hr) { if (!v.lh) muSnd(700, .12, .3, muPan(q.x, q.z)); v.hear = .45; v.lh = [q.x, q.z, 0]; } v.hear = Math.max(0, v.hear - dt); if (v.lh) v.lh[2] += dt;
  if (hr && nz > 10 && (v.fs = (v.fs || 0) - dt) <= 0) { v.fs = .27; const c = Math.max(.15, 1 - l / 34), a = muPan(q.x, q.z); muSnd(190, .10, .7 * c, a); muSnd(900, .05, .2 * c, a); }
  MU.x = p.x; MU.z = p.z; MU.md = MU.t < (v.head || MV.HEAD) ? 'wait' : 'go'; MU.st += p.sp * dt; if (MU.st > .72) { MU.st = 0; muStep(p.x, p.y, p.z, p.a, 0, p.air ? 0 : .3); } muHum(.07, .02);
  MU.m += (.42 - MU.m) * (1 - Math.exp(-dt * 2)); U.x = MU.m; U.y = p.x; U.z = p.z; U.w += ((p.sp > 1 ? 1 : 0) - U.w) * Math.min(1, dt * 5); ST.muSw = 1; { const e = $('muv'); e.style.opacity = .30; e.style.setProperty('--x', '50%'); e.style.setProperty('--y', '52%'); }
  { const L = Math.max(0, Math.ceil(MV.LEN - MU.t)), ar = $('arr'), h = v.lh && v.lh[2] < 9 ? v.lh : null, w = Math.ceil((v.head || MV.HEAD) - MU.t); $('clk').textContent = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}`; $('clk').classList.toggle('hot', L <= 10); ar.style.opacity = h ? Math.max(.25, 1 - h[2] / 9) : 0; ar.classList.toggle('bad', !!v.hear); if (h) { ar.firstElementChild.style.opacity = 1; ar.firstElementChild.style.transform = `rotate(${-(Math.atan2(h[0] - p.x, h[1] - p.z) - G.yaw) * 57.3}deg)`; ar.lastElementChild.textContent = v.hear ? `聞こえる！ ${Math.round(l)}m` : `さっき音がした所　${Math.round(Math.hypot(h[0] - p.x, h[1] - p.z))}m`; }
    $('muK').style.width = (v.hear ? Math.max(12, 100 - l * 3) : 0) + '%'; $('muB').style.width = Math.min(1, v.still / .5) * 100 + '%'; $('muN').textContent = w > 0 ? `あと${w}秒で、動ける` : G.t - (v.zt || -9) < 1.2 ? '公園のまわりには、入れない' : v.still > .5 ? '耳をすましている' : 'とまると、よく聞こえる'; $('mug').classList.toggle('hot', !!v.hear); }
  if (v.ai) { if (Math.hypot(g[0] - q.x, g[1] - q.z) < 8) muVsEnd(1); else if (MU.t >= MV.LEN) muVsEnd(0); else if (l < MU.CATCH && !v.bh && MU.md === 'go') { MU.c++; MU.s = 3; MU.ct = 0; $('mub').className = 'on'; $('mub').textContent = 'つかまえた！'; muVoice(); } } return 1;
}
function muPlay(p, mx, mz, jump, dt) {   // ムーを動かす
  const v = MU.v, k = MU.K2 || (MU.K2 = Object.create(KID[G.me])), g = muGoal(), L = Math.hypot(mx, mz); Object.setPrototypeOf(k, KID[G.me]); k.run = k.dash = MV.SPD; if (MU.t < (v.head || MV.HEAD)) mx = mz = jump = 0; const x = p.x, z = p.z; walk(k, p, mx, mz, 0, jump, dt); const d = Math.hypot(p.x - g[0], p.z - g[1]); if (d < MV.ZONE && L > .1) { v.zt = G.t; const s = MV.ZONE / (d || 1), nx = g[0] + (p.x - g[0]) * s, nz = g[1] + (p.z - g[1]) * s; if (stHit(nx, nz, .3)) { p.x = x; p.z = z; } else { p.x = nx; p.z = nz; } }
}
function muRunAi(q, m, dt) {   // コンピューターが帰る人：ムーが遠ければ走り、近ければ、しのび足か、息を止める
  const v = MU.v, g = muGoal(), l = Math.hypot(q.x - m.x, q.z - m.z), k = MU.K3 || (MU.K3 = Object.create(KID[1 - G.me])); Object.setPrototypeOf(k, KID[1 - G.me]); if (l < 5.5 && v.bm < 4.2) { v.bh = 1; v.bm += dt; } else { v.bh = 0; v.bm = l > 9 ? Math.max(0, v.bm - dt) : v.bm; }
  if ((v.qt = (v.qt || 0) - dt) <= 0) { v.qt = .5; tagFlood(TAG.D[0], tagFree(g[0], g[1]), tagFree(q.x, q.z), 0, 60000); } const c = tagStep(TAG.D[0], tagFree(q.x, q.z), 3), dx = tagX(c) - q.x, dz = tagZ(c) - q.z, D = Math.hypot(dx, dz) || 1, gl = Math.hypot(g[0] - q.x, g[1] - q.z), past = Math.hypot(g[0] - m.x, g[1] - m.z) - gl, run = l > 35 || past > 0 && l > gl * .1 + 3 || gl < 23 && l > 7;   // ムーを追いこしたら、走って帰る
  k.run = k.dash = run ? MU.RUN : MV.WALK; walk(k, q, v.bh ? 0 : dx / D, v.bh ? 0 : dz / D, 0, q.sp < .3 && !v.bh && G.t % 1 < .1, dt); return v.bh ? 0 : q.sp > 3.4 ? 34 : q.sp > .5 ? 4.2 : 3;
}
function muVsKids() {   // 見える・見えない：帰る人にムーは見えない。ムーには、音がした時だけ見える
  const v = MU.v, me = G.me, hide = i => { ST.U.uCars.value[i].set(0, -999, 0, 0); }; if (MU.s === 4) return; kids[me].visible = !v.muu; if (v.muu) hide(me); const s = MU.s === 5 ? !!v.muu : v.muu && v.hear > 0; kids[1 - me].visible = s; if (!s) hide(1 - me);
}
