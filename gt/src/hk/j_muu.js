// ================= ムーがくるぞ（12/27 ひでさんの思い出） =================
// 三本道の向こう側の公園の木には「ムー」という見えないナニカがいて、前を通るときにあいさつをしないと追いかけてくる、と兄におどかされていた。
// 遊びの決まり（Ver.217で作り直し。12/27 ひでさん「どうすればいいのかわからない」「ゲームとして成立するように」）：決まりは1つだけ、「ザワザワしたら、止まる」。
//   go＝今のうちに走る（ムーは後ろをゆっくりついてくる） → za＝葉がザワザワ（合図。すぐ止まる） → ear＝ムーが聞いている（動くと、いっきに来る） → go …
//   つかまると12〜18m後ろへもどされ、♥が1つへる。3回で負け。「そこの公園」に着けば勝ち。あいさつは1回だけ使えるお守りで、ムーが遠くへもどる。
//   途中の「？」は運試し（下の MUG）。強くなるほど、合図が短く、合図だけのうそが混じる。星は3つ（帰れた・♥が3つとも残った・早い）
// ムーの姿は出さない。ムーは、自分の通った道をついてくる。足音・足あと・葉のゆれ・暗さと、下の道の図で近さを伝える。
// s: 0＝なにもない 1＝木の近く（あいさつできる） 2＝勝負中 3＝つかまって真っ暗 4＝終わり
const MU = {s: 0, m: 0, ok: -1, t: 0, R: 9, HI: 'ムー、こんにちは', HM: ['ok', '「ムー、こんにちは」', 'あいさつをされて、遠くへもどった'], RUN: 4.8, CATCH: 1.3, GAP: 11, BACK: [12, 16, 18], CD: 3, PAR: 32};
const MUP = {go: [2.2, 1.8, 1.4], gr: [1.0, 1.3, 1.6], za: [1.3, 1.0, .78], ear: [1.7, 1.9, 2.1], fk: [0, .18, .32], cr: [2.4, 2.9, 3.3], ch: [17, 20, 24]};   // 強さごと：走れる秒・そのばらつき・合図の秒・聞いている秒・うその合図・ムーの歩く速さ・気づいた時の速さ
const muTree = () => stL(stF(0, 0, -.64), -282.3, -190), muGoal = () => ST.minis[0], muHome = () => stL(stF(0, 0, -.64), -277.7, -189.6), muDist = p => { const t = MU.T || (MU.T = muTree()); return Math.hypot(p.x - t[0], p.z - t[1]); };
function muOff() { $('stick').style.visibility = $('bj').style.opacity = $('bd').style.opacity = ''; MU.v = null; kids.forEach(o => { o.visible = true; }); $('vsb').hidden = true; Object.assign(MU, {s: 0, m: 0, ok: -1, wait: 0, only: 0, nr: 0}); ST.U.uMu.value.set(0, 0, 0, 0); ST.muSw = 0; $('mu').hidden = $('mug').hidden = $('muS').hidden = $('muP').hidden = true; MU.pz = ''; muGateHide(); $('muv').style.opacity = 0; $('mub').className = ''; document.body.classList.remove('muon'); $('bd').textContent = 'ダッシュ'; if (MU.foot) MU.foot.forEach(f => { f.m.visible = false; }); muHum(0, 0); }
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
function muTrail(p) {   // はじめの道：木の方へ14m
  const t = MU.T || (MU.T = muTree()), l = Math.hypot(t[0] - p.x, t[1] - p.z) || 1; MU.tr = []; for (let i = 48; i >= 0; i--) MU.tr.push([p.x + (t[0] - p.x) / l * i * .3, p.z + (t[1] - p.z) / l * i * .3]); MU.lx = p.x; MU.lz = p.z;
}
function muSpawn(p) { MU.near = Math.min(1, MU.near || 0); MU.gap = muCap(); muFollow(p); MU.sd = 0; muPhase('rd', MU.CD); }
function muPhase(n, t) {   // 合図を切りかえる
  if (MU.ph === 'rd' && n === 'go') $('cap').className = ''; MU.ph = n; MU.pt = 0; MU.pl = t; const v = MU.v, l = TAG.lv; if (n === 'go') { if (t === undefined) MU.pl = v && !v.ai ? 1e9 : MUP.go[l] + Math.random() * MUP.gr[l]; muSnd(523, .25, .10, 0, 'sine'); muSnd(784, .35, .09, 0, 'sine'); }
  else if (n === 'za') { if (t === undefined) MU.pl = v && !v.ai ? MV.ZA : MUP.za[l]; for (let i = 0; i < 5; i++) setTimeout(() => { if (MU.s === 2) muSnd(1700 + Math.random() * 1500, .28, .55, Math.random() * 1.4 - .7); }, i * 130); }
  else if (n === 'ear') { if (t === undefined) MU.pl = v && !v.ai ? MV.EAR : MUP.ear[l] + Math.random() * .7; muSnd(70, .5, .8, 0, 'sine'); muSnd(1900, .05, .4, 0); }
}
function muFollow(p) {   // ムーは、通った道の gap メートル後ろ
  let g = MU.gap, x = p.x, z = p.z; const T = MU.tr; for (let i = T.length - 1; i >= 0; i--) { const d = Math.hypot(T[i][0] - x, T[i][1] - z); if (d >= g) { x += (T[i][0] - x) / d * g; z += (T[i][1] - z) / d * g; g = 0; break; } g -= d; x = T[i][0]; z = T[i][1]; }
  const o = Math.hypot(x - (MU.x || x), z - (MU.z || z)); if (o > .01 && o < 3) { MU.a = Math.atan2(x - MU.x, z - MU.z); MU.st = (MU.st || 0) + o; } MU.x = x; MU.z = z;
}
function muCore(p, dt) {   // 決まりのすべて。p＝帰る人。つかまったら 1
  const v = MU.v, l = TAG.lv, d = Math.hypot(p.x - MU.lx, p.z - MU.lz); MU.pt += dt; MU.lx = p.x; MU.lz = p.z; if (MU.ph === 'rd') { if (MU.pt >= MU.pl) muPhase('go'); return 0; } MU.t += dt;
  if (MU.pt >= MU.pl) { if (MU.ph === 'go') { MU.fk = v && v.muu ? MU.fk : MU.nth++ > 1 && Math.random() < MUP.fk[l]; muPhase('za'); } else if (MU.ph === 'za') muPhase(MU.fk ? 'go' : 'ear'); else { muPhase('go'); if (p === P[G.me] && MU.gap < 7 && Math.random() < .5) muVox('puha', 0, .7, G.me ? 1 : .86); } }
  const mv = p.sp > .8 || p.air, seen = MU.ph === 'ear' && MU.pt > .2 && mv; if (seen && !MU.seen) { MU.sd++; muSnd(330, .3, .5, 0, 'square'); MG.shk = .2; } MU.seen = seen ? 1 : 0;
  if (d < 3) { MU.gap += d; const T = MU.tr, e = T[T.length - 1]; if (Math.hypot(p.x - e[0], p.z - e[1]) > .3) T.push([p.x, p.z]); if (T.length > 900) T.splice(0, 200); } MU.gap = Math.min(MU.gap > muCap() && MU.gr > 0 ? MU.GAP : muCap(), MU.gap - (seen ? v ? MV.CH : MUP.ch[l] : MU.ph === 'ear' ? 0 : v ? MV.CR : MUP.cr[l]) * dt); const x3 = muPick(p); muFollow(p); return x3 || MU.gap < MU.CATCH;
}
function muBackTo(p) {   // つかまったあと：通った道をもどる
  const T = MU.tr; let g = MU.v ? 10 : MU.BACK[TAG.lv]; while (T.length > 42 && g > 0) { const e = T.pop(), q = T[T.length - 1]; g -= Math.hypot(e[0] - q[0], e[1] - q[1]); } const e = T[T.length - 1], o = muGoal(), a = Math.atan2(o[0] - e[0], o[1] - e[1]); Object.assign(p, {x: e[0], z: e[1], y: floorAt(e[0], e[1], stGr(e[0], e[1]) + .3)[0], vx: 0, vz: 0, vy: 0, air: 0, sp: 0, cl: 0, a}); MU.lx = p.x; MU.lz = p.z; if (p === P[G.me]) { G.yaw = a; G.cx = 0; G.trail = []; }
}
function muBtn() { const v = MU.v, m = v && v.muu; $('bd').hidden = false; $('bd').textContent = m ? '聞き耳' : MU.hi ? 'あいさつ' : 'ずみ'; $('bd').style.opacity = !m && !MU.hi ? .4 : ''; $('bj').textContent = m ? 'おどかす' : 'ジャンプ'; $('stick').style.visibility = m ? 'hidden' : ''; }
function muGame(only) {   // only＝タイトルからこの遊びだけ
  const p0 = P[G.me]; gameOn('muu'); if (only) { start(G.me); $('memo').hidden = $('bh').hidden = true; clearTimeout(start.t); $('look').className = ''; muPlace(P[G.me]); const q = P[1 - G.me], [x, z] = stL(stF(0, 0, -.64), -279.6, -185.5); Object.assign(q, {x, z, y: stGr(x, z), a: 0}); }
  MU.only = only ? 1 : 0; MU.x = MU.z = undefined; muTrail(p0); Object.assign(MU, {s: 2, t: 0, c: 0, wait: 1, qt: 0, hb: 0, nth: 0, hi: 1, life: 3, seen: 0, fk: 0}); MU.D0 = muLeft(p0); muGates(p0); muSpawn(p0); G.bw = -1; $('mug').hidden = false; document.body.classList.add('muon'); muBtn(); muSnd(300, .5, .5, 0); for (const f of [55, 58.3]) muSnd(f, 2.6, .5, 0, 'sine'); say('「おい、ムーが追いかけてくるぞ！！」', 'そこの公園まで走れ。「？」は3つから1つ。ザワザワしたら、止まる！', 3); muVox('kuruzo');
}
const muLeft = p => { const g = muGoal(); return Math.max(0, Math.hypot(g[0] - p.x, g[1] - p.z) - 8); };
const muBest = v => { let w = {}; try { w = JSON.parse(localStorage.getItem('shin_wins')) || {}; } catch (e) {} if (v && (!w.muu3 || v < w.muu3)) { w.muu3 = v; try { localStorage.setItem('shin_wins', JSON.stringify(w)); } catch (e) {} } return w.muu3; };
function muFinish(win) {
  if (MU.v) { muVsEnd(win); return; }
  const t = Math.round(MU.t * 10) / 10, b = muBest(win ? t : 0), st = win ? 1 + (MU.life < 3 ? 0 : 1) + (t <= MU.PAR ? 1 : 0) : 0; MU.s = 4; MU.et = 0; muGateHide(); muHum(0, 0); $('mug').hidden = $('mu').hidden = $('muS').hidden = true; if (win) { AU.get(); G.cheer = 2; muVox('uso', 0, 1, 1, 1.6); } else AU.fin(0); SNAP(win ? 5 : 1, .5); const gl = gameEnd('muu', win ? 1 : 0, win ? 0 : 1, t); $('arr').style.opacity = 0; $('cap').className = '';
  $('rh').textContent = win ? '逃げきった！' : 'ムーに、つかまった'; $('rn').textContent = win ? '★'.repeat(st) + '☆'.repeat(3 - st) : `あと${Math.ceil(muLeft(P[G.me]))}m`; $('rt').textContent = (win ? `${t.toFixed(1)}秒\n★ 帰れた\n${MU.life < 3 ? '☆' : '★'} ♥を3つとも残した（${MU.life}つ）\n${t <= MU.PAR ? '★' : '☆'} ${MU.PAR}秒以内` : 'ザワザワと聞こえたら、すぐに止まろう。\n「？」は、あたりで♥がふえ、はずれでへる。\nあぶない時は、一度だけ「あいさつ」が使える。') + (b ? `\nいちばん早い記録：${b.toFixed(1)}秒` : '') + gl; $('again').hidden = dayOver(); $('mgBack').hidden = false; $('mgBack').textContent = MU.only && !HUB.on ? 'タイトルへ' : backT(); setTimeout(() => { if (MU.s === 4) $('res').hidden = false; }, 1500);
}
function muAgain() { if (MU.v) { if (NET.c) netGo(); else muVs(1); return; } $('res').hidden = $('mgBack').hidden = true; if (MU.only) muGame(1); else { muPlace(P[G.me]); muGame(0); } }
function muExit() { if (HUB.on && (MU.v || MU.only)) { hubBack(); return; } if (MU.v) { netClose(); location.reload(); return; } const o = MU.only; $('res').hidden = $('mgBack').hidden = true; muOff(); MU.ok = G.t + 60; $('arr').style.opacity = 0; $('bj').textContent = 'ジャンプ'; $('stick').style.visibility = $('bj').style.opacity = $('bd').style.opacity = ''; $('bh').hidden = !!HUB.on; if (HUB.on) { hubCard(1); G.bw = -1; } if (o) { G.on = false; $('hud').hidden = true; $('title').hidden = false; document.body.classList.remove('play'); $('memo').hidden = false; P.forEach((p, i) => { Object.assign(p, {x: -478 + (i ? .29 : -.29), z: 158 + (i ? .32 : -.32), a: 2.3}); p.y = stGr(p.x, p.z); }); G.cx = 0; } }
function muCatch() { MU.s = 3; MU.ct = 0; MU.c++; MU.life--; $('muS').hidden = true; muHum(0, 0); if (MU.v) netSend({t: 'me', i: MU.v.i, k: 'c', n: MU.c}); $('mub').className = 'on'; $('mub').textContent = ''; $('cap').className = ''; muSnd(500, .25, .5, 0); if (G.me) muVox('uwa', 0, .8); setTimeout(() => { if (MU.s === 3) { $('mub').textContent = 'ムーだよ…'; muVoice(); } }, 700); }
function muVoice() { if (muVox('muu', .7, 1.25)) { muVox('muu2', -.7, .55, 1, .35); return; } muSnd(104, 1.5, .5, .7, 'sine'); muSnd(212, 1.4, .10, .7, 'triangle'); muSnd(1300, 1.1, .10, .7); }
// ---- 兄は先に逃げて、公園で待っている ----
function muMate(q, p, k, dt) {
  if (MU.v) return 1;
  if (!MU.wait) return 0; const g = muGoal(); if ((MU.s < 2 || MU.s === 4 && !MU.only) && Math.hypot(q.x - p.x, q.z - p.z) < 6) { MU.wait = 0; G.trail = []; return 0; } q.sk = 0; q.cl = 0; const l = Math.hypot(g[0] - q.x, g[1] - q.z); if (l < 2.5) { walk(k, q, 0, 0, 0, 0, dt); q.a = Math.atan2(p.x - q.x, p.z - q.z); return 1; }
  if ((MU.qt -= dt) <= 0) { MU.qt = .5; tagFlood(TAG.D[0], tagFree(g[0], g[1]), tagFree(q.x, q.z), 0, 60000); } const c = tagStep(TAG.D[0], tagFree(q.x, q.z), 3), dx = tagX(c) - q.x, dz = tagZ(c) - q.z, L = Math.hypot(dx, dz) || 1; walk(k, q, dx / L, dz / L, 1, q.sp < .6 && G.t % 1 < .1, dt); return 1;
}
// ================= 運試し（Ver.218。12/27 ひでさん「3つの選択肢の中からどれかあたり、どれかが外れ」「何回も間違えた選択肢を選んでいるとムーに捕まっちゃう」） =================
// 帰り道の何か所かに「？」が3つならぶ。走って通った所を選んだことになる。1人用：あたり＝♥が1つふえてムーが遠くへ、はずれ＝♥が1つへってムーが近くへ。♥がなくなると、つかまって負け。2人対戦：はずれが3つたまると、つかまる。
// 考えている間もムーは来る。あいさつを使うと、次の「？」のはずれが1つ見える。2人対戦では、ムーの人が、はずれの場所をしかける
// g: x,z＝まん中 a＝進む向き q＝3つの位置 o＝中身（2 あたり・1 なにもなし・0 はずれ） c＝選んだ番号（−1 まだ）
const MUG = {AT: [14, 28, 41, 53, 66], SP: 1.9, CAP: [1, .72, .5], N: ['左', 'まん中', '右']};
function muGates(p) {
  const g = muGoal(), D = TAG.D[0], s0 = tagFree(p.x, p.z), L = []; tagFlood(D, tagFree(g[0], g[1]), s0, 0, 60000); let c = s0, x = p.x, z = p.z, l = 0; for (let i = 0; i < 400; i++) { const n = tagStep(D, c, 1); if (n === c) break; l += Math.hypot(tagX(n) - x, tagZ(n) - z); c = n; x = tagX(c); z = tagZ(c); L.push([x, z, l]); }
  MU.gt = []; const E = l - 11; for (const at of MUG.AT) { let b = null, bs = 1e9; L.forEach((q, i) => { if (q[2] > E || Math.abs(q[2] - at) > 6 || MU.gt.some(e => q[2] - e.l < 8)) return; const u = L[Math.max(0, i - 4)], v = L[Math.min(L.length - 1, i + 5)], a = Math.atan2(v[0] - u[0], v[1] - u[1]), rx = -Math.cos(a), rz = Math.sin(a); for (const of of [0, -1, 1, -2, 2, -3, 3, -4, 4]) { const cx = q[0] + rx * of, cz = q[1] + rz * of, Q = [-1, 0, 1].map(k => [cx + rx * k * MUG.SP, cz + rz * k * MUG.SP]), s = Math.abs(q[2] - at) + Math.abs(of) * .5; if (s < bs && Q.every((w, k) => !stHit(w[0], w[1], .38) && (k === 1 || tagClear(cx, cz, w[0], w[1])) && tagClear(w[0] - Math.sin(a) * 1.2, w[1] - Math.cos(a) * 1.2, w[0] + Math.sin(a) * 1.2, w[1] + Math.cos(a) * 1.2))) { bs = s; b = {x: cx, z: cz, a, q: Q, l: q[2], c: -1}; } } }); if (b) MU.gt.push(b); }
  MU.gt.forEach(e => { const k = Math.floor(Math.random() * 3), d = Math.random() < .5 ? 1 : 2, h = TAG.lv === 2 && !MU.v; e.o = [0, 0, 0]; e.o[k] = 2; e.o[(k + d) % 3] = h ? 0 : !TAG.lv && !MU.v ? 2 : 1; }); MU.near = 0; MU.gi = 0; muGateHide();
}
const muGate = () => MU.gt && MU.gt[MU.gi];
function muBait(i, k) { const g = MU.gt[i]; if (!g || g.c >= 0) return; const j = g.o.indexOf(0); g.o[j] = g.o[k]; g.o[k] = 0; g.bt = k; }   // 2人対戦：ムーの人が、はずれの場所を決める
function muLane(g, p) { const x = p.x - g.x, z = p.z - g.z, s = Math.sin(g.a), c = Math.cos(g.a), l = x * c - z * s; return [x * s + z * c, l, l > MUG.SP / 2 ? 0 : l < -MUG.SP / 2 ? 2 : 1]; }   // 進んだ量・左へのずれ・どの「？」か
const muCap = () => (MU.v ? MV.GAP : MU.GAP) * MUG.CAP[Math.min(2, MU.near || 0)];   // はずれがたまると、ムーはずっと近いまま
function muPick(p) {   // 「？」の列を通ったか。つかまったら 1
  const g = muGate(); if (!g || MU.ph === 'rd') return 0; const [f, l, k] = muLane(g, p), o = muGoal(), far = Math.hypot(o[0] - p.x, o[1] - p.z) < Math.hypot(o[0] - g.x, o[1] - g.z) - 3; if (!(f > 0 && f < 4 && Math.abs(l) < 7) && !far) return 0;
  g.c = k; MU.gi++; MU.gr = 3.2; const r = g.o[k]; const solo = !MU.v; let x = 0;
  if (r === 2) { MU.gap = MU.GAP; MU.st = 0; if (solo) MU.life = Math.min(3, MU.life + 1); else { MU.near = Math.max(0, MU.near - 1); muPhase('go', MU.v.ai ? 3.6 : undefined); } }
  else if (!r) { if (solo) { MU.gap = Math.min(MU.gap, MU.GAP * .5); if (MU.life > 1) { MU.life--; MU.c++; } else x = 1; } else { MU.near++; MU.gap = Math.min(MU.gap, muCap() * .62); x = MU.near >= 3; } }
  muTell(r); if (MU.v && !MU.v.ai) netSend({t: 'me', i: MU.v.i, k: 'g', n: MU.gi - 1, c: k, o: g.o, v: MU.near}); return x ? 1 : 0;
}
function muTell(r) {   // えらんだ結果
  const m = MU.v && MU.v.muu, n = MU.near; MU.hx = 1.7; MU.msg = r === 2 ? ['ok', 'あたり！', m ? '遠くへ、もどされた' : MU.v ? 'ムーが、遠くへ行った' : '♥が1つふえた。ムーは遠い'] : r ? ['no', 'なにもなし', ''] : ['ng', 'はずれ！', m ? 'ぐっと近づいた' : MU.v ? 'ムーが、近づいた' : '♥が1つへった。ムーが近い']; if (r === 2) { AU.tone(880, 0, .2, .12); AU.tone(1318, .12, .35, .12); } else if (r) AU.tone(440, 0, .15, .08); else { muSnd(110, .7, .7, 0, 'sawtooth'); muSnd(400, .3, .6, 0); }
}
// ---- 「？」の見た目 ----
const MUQ = {}; function muQTex(t, c) { if (MUQ[t]) return MUQ[t]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = c; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 82px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 69); const e = new T.CanvasTexture(cv); e.colorSpace = T.SRGBColorSpace; return MUQ[t] = e; }
function muGateHide() { if (MU.qs) for (const q of MU.qs) q.g.visible = false; }
function muGateDraw(dt) {
  if (!MU.qs) MU.qs = [0, 1, 2].map(() => { const g = new T.Group(), sp = new T.Sprite(new T.SpriteMaterial({map: muQTex('？', '#c98a00'), transparent: true, depthWrite: false, toneMapped: false})), r = new T.Mesh(new T.RingGeometry(.62, .78, 36), new T.MeshBasicMaterial({color: 0xffe14a, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6})); r.rotation.x = -Math.PI / 2; r.position.y = .07; sp.renderOrder = 41; g.add(sp, r); scene.add(g); return {g, sp, r}; });
  MU.gr = Math.max(0, (MU.gr || 0) - dt); const on = MU.s === 2 && MU.gt, old = on && MU.gr > 1.4 && MU.gt[MU.gi - 1], g = on && (old || muGate()), m = MU.v && MU.v.muu;
  MU.qs.forEach((q, i) => { q.g.visible = !!g; if (!g) return; const [x, z] = g.q[i], v = old || m && g.bt === i || g.see === i ? g.o[i] : -1, me = old && g.c === i; q.g.position.set(x, floorAt(x, z, stGr(x, z) + .3)[0], z); q.sp.position.y = 1.35 + Math.sin(G.t * 3 + i) * .07 + (me ? .35 + (3.2 - MU.gr) * 1.1 : 0); q.sp.scale.setScalar(me ? .8 : v >= 0 ? .75 : .9); q.sp.material.map = v < 0 ? muQTex('？', '#c98a00') : v === 2 ? muQTex('○', '#2f8a3c') : v ? muQTex('－', '#6d747c') : muQTex('×', '#c0281a'); q.sp.material.opacity = old ? Math.min(me ? 1 : .75, Math.max(0, MU.gr - 1.4)) : 1; q.r.material.color.set(v < 0 ? 0xffe14a : v === 2 ? 0x4ddc62 : v ? 0xaab2ba : 0xff4a34); });
}
// ---- 自分の動き。あいさつは1回だけ ----
function muMove(p, mx, mz, hold, jump, dt) {
  const hp = hold && !MU.lh, jp = jump && !MU.lj; MU.lh = hold ? 1 : 0; MU.lj = jump ? 1 : 0; if (MU.v && MU.v.muu) { if (hp) muPress(0); else if (jp) muPress(1); return; } if (MU.ph === 'rd') mx = mz = jump = 0;
  if (hp && MU.hi && MU.ph !== 'rd') { MU.hi = 0; MU.gap = MU.GAP; MU.st = 0; muPhase('go', 4.2); { const g = muGate(); if (g) g.see = g.o.indexOf(0); } MU.hx = 2.2; MU.msg = ['ok', `「${MU.HI}」`, '遠くへもどり、はずれが1つ見えた']; muVox(G.me ? 'hide_hi' : 'taka_hi'); muSnd(98, 1.6, .20, 0, 'sine'); muBtn(); if (MU.v) netSend({t: 'me', i: MU.v.i, k: 'h'}); }
  const k = MU.K || (MU.K = Object.create(KID[G.me])); Object.setPrototypeOf(k, KID[G.me]); k.run = k.dash = MU.RUN; walk(k, p, mx, mz, 0, jump, dt);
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
    const hit = muCore(p, dt), l = MU.gap, ph = MU.ph, pan = muPan(MU.x, MU.z), c = Math.max(0, Math.min(1, 1 - (l - 1) / 12)), da = Math.atan2(MU.x - p.x, MU.z - p.z) - G.yaw, za = ph === 'za', ear = ph === 'ear'; mt = ear ? 1 : za ? .72 : .5; hum = ear ? .04 : .08 + .2 * c; wind = za ? .55 : ear ? 0 : .02 + .06 * c; shake = za ? 1 : ear ? 0 : .5; U.y = za ? p.x : MU.x; U.z = za ? p.z : MU.z;
    if (MU.st > .72) { MU.st = 0; muStep(MU.x, floorAt(MU.x, MU.z, stGr(MU.x, MU.z) + .3)[0], MU.z, MU.a || 0, pan, Math.max(0, 1 - l / 26) * (MU.seen ? 1.6 : 1)); }
    if ((MU.hb -= dt) <= 0) { MU.hb = ear ? .55 : 1.15 - .6 * c; muSnd(62, .17, .55, 0, 'sine'); setTimeout(() => muSnd(54, .17, .4, 0, 'sine'), 120); }
    { const v = $('muv'), k = 34 * c; v.style.opacity = Math.min(1, (ear ? .45 : .12) + .6 * c); v.style.setProperty('--x', 50 + Math.sin(da) * k + '%'); v.style.setProperty('--y', 52 - Math.cos(da) * k * .8 + '%'); }   // ムーのいる側のふちが暗くなる
    const go = muGoal(), gl = muLeft(p), ar = $('arr'); if ((MU.qa = (MU.qa || 0) - dt) <= 0) { MU.qa = .4; const D = MU.D || (MU.D = TAG.D[0].slice()); const gg = muGate(), T1 = gg ? [gg.x + Math.sin(gg.a) * 1.5, gg.z + Math.cos(gg.a) * 1.5] : go; tagFlood(D, tagFree(T1[0], T1[1]), tagFree(p.x, p.z), 0, 60000); const n = tagStep(D, tagFree(p.x, p.z), 9); MU.aa = Math.atan2(tagX(n) - p.x, tagZ(n) - p.z); } { const g = muGate(), n = g ? Math.hypot(g.x - p.x, g.z - p.z) : 99; ar.style.opacity = MU.gr > 1.2 || n < 9 ? 0 : ear ? .2 : .9; } ar.classList.remove('bad'); ar.firstElementChild.style.transform = `rotate(${-(MU.aa - G.yaw) * 57.3}deg)`; ar.firstElementChild.style.opacity = 1; ar.lastElementChild.textContent = `そこの公園　${Math.ceil(gl)}m`;   // 矢印は、通れる道の向き
    MU.hx = Math.max(0, (MU.hx || 0) - dt); muGateDraw(dt); muSign(MU.hx && !/za|ear/.test(MU.ph) ? MU.msg : ph === 'rd' ? ['rd', String(Math.ceil(MU.pl - MU.pt)), 'もうすぐ、走れる'] : za ? ['za', 'ザワザワ……', '止まれ！'] : ear ? MU.seen ? ['bad', '見つかった！', '動くな！'] : ['ear', '動くな！', 'ムーが、聞いている'] : ['go', '今だ、走れ！', '']); muHud(gl);
    if (gl <= 0) muFinish(1); else if (MU.v && MU.t >= MV.LEN) muFinish(0); else if (hit) muCatch();
  } else if (MU.s === 3) { mt = 1; MU.ct += dt; p.vx = p.vz = p.sp = 0; if (MU.ct > 2.6) { $('mub').className = ''; if (!MU.v && MU.life <= 0) muFinish(0); else { muBackTo(p); MU.s = 2; muSpawn(p); if (MU.v) netSend({t: 'me', i: MU.v.i, k: 'r'}); say('少し、もどされた', MU.v ? 'ザワザワしたら、すぐに止まる。' : `ザワザワしたら、すぐに止まる。つかまれるのは、あと${MU.life - 1}回。`, 2.8); } } } else { MU.et += dt; p.vx = p.vz = p.sp = 0; }
  if (MU.s < 2 || MU.s === 4) { const v = $('muv'), o = +v.style.opacity || 0; if (o) v.style.opacity = Math.max(0, o - dt * .7); }
  MU.m += (mt - MU.m) * (1 - Math.exp(-dt * (mt > MU.m ? 2.2 : 1.6))); if (MU.m < .004) MU.m = 0; U.x = MU.m; U.w += (shake - U.w) * Math.min(1, dt * 5); ST.muSw = MU.s === 2 || MU.s === 3 ? 1 : MU.m; if (hum || wind || MU.h) muHum(hum, wind);
  $('mu').hidden = MU.s !== 1; if (KEY.KeyE) { KEY.KeyE = 0; if (MU.s === 1) muHello(); }
}
function muSign(a) { const e = $('muS'), k = a.join(); e.hidden = false; e.style.top = MU.v && cam.aspect < 1 && a[0] !== 'rd' ? '25%' : ''; if (k !== MU.sk) { MU.sk = k; e.className = a[0]; e.innerHTML = `<b>${a[1]}</b>${a[2] ? `<small>${a[2]}</small>` : ''}<i><u></u></i>`; } const u = e.lastElementChild; u.style.visibility = a[0] === 'ear' || a[0] === 'bad' ? '' : 'hidden'; u.firstElementChild.style.width = Math.max(0, 1 - MU.pt / MU.pl) * 100 + '%'; }   // ふつうは、あとどのくらいで動けるかも見せる
function muHud(gl) {   // 下の道の図：ムー、自分、公園
  const v = MU.v, D = MU.D0 || 1, u = Math.max(0, Math.min(1, 1 - gl / D)), m = u - .12 - .22 * Math.max(0, MU.gap - MU.CATCH) / 10, t = v ? Math.max(0, Math.ceil(MV.LEN - MU.t)) : Math.floor(MU.t); $('clk').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('clk').classList.toggle('hot', !!v && t <= 10); $('muY').style.left = 34 + u * 58 + '%'; $('muX').style.left = 34 + m * 58 / .72 + '%'; $('muY').textContent = KID[v && v.muu ? 1 - G.me : G.me].n; $('mug').className = MU.gap < 5 ? 'hot' : ''; $('muH').innerHTML = (v ? `<span>つかまえた ${MU.c}回</span>` : '♥'.repeat(Math.max(0, MU.life)) + '♡'.repeat(3 - Math.max(0, MU.life))) + (v ? `<small>はずれ ${'×'.repeat(Math.min(3, MU.near || 0))}${'・'.repeat(Math.max(0, 3 - (MU.near || 0)))}</small>` : '');
}

// ================= ムーがくるぞ・2人対戦 =================
// 1人が帰る人、もう1人がムー。交代して、早く「そこの公園」に着いたほうの勝ち（90秒で時間ぎれ）。先にムーになるのは、たかひろ。
// 決まりは1人用と同じで、合図を出すのがムーの人（だるまさんがころんだのオニ）。「聞き耳」＝ザワザワのあと、動いたらつかまえに行く。「おどかす」＝ザワザワだけのうそ。
// ムーの人には、帰る人の後ろ姿が見える。つかまったか・着いたかは、帰る人の端末で決める。v: i＝何回め muu＝自分がムー T＝2人のタイム C＝つかまった回数 ai＝相手がコンピューター
const MV = {LEN: 90, ZA: .85, EAR: 1.9, GO: 1.3, GAP: 9, CH: 20, CR: 3}, muRunner = i => i ? 0 : 1;
function muVs(ai) {
  G.mode = 'walk'; start(G.me); clearTimeout(start.t); $('look').className = ''; $('memo').hidden = $('bh').hidden = $('vs').hidden = $('res').hidden = $('mgBack').hidden = $('title').hidden = true; NET.on = false; MU.only = 1;
  MU.v = {i: 0, T: [0, 0], C: [0, 0], ai: ai ? 1 : 0, at: G.t}; $('vsb').hidden = false; muVsTurn();
}
function muVsHud() { [0, 1].forEach(k => { const e = $('vk' + k), t = MU.v.T[k]; e.querySelector('b').textContent = t ? t >= MV.LEN ? '時間ぎれ' : t.toFixed(1) + '秒' : '－'; e.classList.remove('oni'); }); }
function muVsTurn() {
  const v = MU.v, r = muRunner(v.i), p = P[r], m = P[1 - r]; Object.assign(v, {muu: G.me !== r, rp: null, snd: 0, at: G.t}); G.cheer = 0; $('mub').className = ''; muPlace(p); MU.x = MU.z = undefined; muTrail(p); Object.assign(MU, {s: 2, t: 0, c: 0, wait: 0, hb: 0, nth: 0, hi: 1, life: 99, seen: 0, fk: 0, hx: 0}); MU.D0 = muLeft(p); muGates(p); muSpawn(p); Object.assign(m, {x: MU.x, z: MU.z, y: stGr(MU.x, MU.z), vx: 0, vz: 0, vy: 0, air: 0, sk: 0, cl: 0, sp: 0, a: p.a});
  G.bw = -1; $('mug').hidden = false; document.body.classList.add('muon'); muBtn(); muVsHud(); muSnd(300, .5, .5, 0); for (const f of [55, 58.3]) muSnd(f, 2.6, .5, 0, 'sine');
  if (v.muu) say('あなたが、ムー', `「聞き耳」のあとに${KID[r].n}が動いたら、つかまえに行く。「おどかす」は、うその合図。`, 3.4); else { say('「おい、ムーが追いかけてくるぞ！！」', `ムーは${v.ai ? 'コンピューター' : KID[1 - r].n}。公園まで走れ。ザワザワしたら、止まる！`, 3); muVox('kuruzo'); }
}
function muVsEnd(win) {   // 帰る人の端末（または、コンピューターが帰る人の時）で決まる
  const v = MU.v, r = muRunner(v.i), t = win ? Math.max(.1, Math.round(MU.t * 10) / 10) : MV.LEN; netSend({t: 'me', i: v.i, k: 'f', v: t, n: MU.c}); muVsNext(t, MU.c);
}
function muVsNext(t, c) {
  const v = MU.v, r = muRunner(v.i), ok = t < MV.LEN; v.T[r] = t; v.C[r] = c; muVsHud(); muHum(0, 0); ok ? AU.get() : AU.chime(); $('arr').style.opacity = 0; $('mug').hidden = true; $('mub').className = ''; MU.s = 5; MU.et = 0; $('muP').hidden = true; MU.pz = ''; muGateHide(); $('muS').hidden = true; $('bj').style.opacity = ''; v.last = `${KID[r].n}は ${ok ? t.toFixed(1) + '秒で帰った' : '時間ぎれ'}`;
  say(v.last, `つかまった回数：${c}${v.i ? '' : '。つぎは、役を交代。'}`, 3.6);
}
const muVsWins = k => { let w = {}; try { w = JSON.parse(localStorage.getItem('shin_wins')) || {}; } catch (e) {} const a = w.muv || [0, 0]; if (k >= 0) { a[k]++; w.muv = a; try { localStorage.setItem('shin_wins', JSON.stringify(w)); } catch (e) {} } return a; };
function muVsResult() {
  const v = MU.v, [a, b] = v.T, w = a !== b ? a < b ? 0 : 1 : v.C[0] !== v.C[1] ? v.C[0] < v.C[1] ? 0 : 1 : -1, n = muVsWins(w), f = t => t >= MV.LEN ? '時間ぎれ' : t.toFixed(1) + '秒'; MU.s = 4; MU.et = 0; kids.forEach(o => { o.visible = true; }); $('cap').className = '';
  $('rh').textContent = w < 0 ? '引き分け' : w === G.me ? 'あなたの勝ち！' : `${KID[w].n}の勝ち！`; $('rn').textContent = w < 0 ? f(a) : f(v.T[w]); $('rt').textContent = `たかひろ ${f(a)}（つかまった回数 ${v.C[0]}）\nひでき ${f(b)}（つかまった回数 ${v.C[1]}）\nこれまでの勝ち数\nたかひろ ${n[0]}　ひでき ${n[1]}`;
  const g = NET.c && !NET.host; $('again').hidden = !!g; if (g) $('rt').textContent += '\nもう一度やるときは、相手が押すのを待ってね。'; $('mgBack').hidden = false; $('mgBack').textContent = HUB.on ? backT() : 'タイトルへ'; $('res').hidden = false;
}
// ---- 通信 ----
function muVsGot(o) {
  const v = MU.v; if (!v) return; v.at = G.t; if (o.i !== v.i) return;
  if (o.t === 'mp') { if (o.r && v.muu) { o.at = G.t; if (v.rp && o.ph !== v.rp.ph && o.ph !== MU.ph) muPhase(o.ph, o.pl); v.rp = o; } }
  else if (o.t === 'me' && v.muu && MU.s < 4) { if (o.k === 'c') { MU.c = o.n; muGotcha(); } else if (o.k === 'r') { MU.s = 2; $('mub').className = ''; muPhase('rd', MU.CD); } else if (o.k === 'h') { MU.hx = 2.2; MU.msg = MU.HM; } else if (o.k === 'g') { const g = MU.gt[o.n]; if (g) { g.o = o.o; g.c = o.c; MU.gi = o.n + 1; MU.gr = 3.2; MU.near = o.v; muTell(o.o[o.c]); } } else if (o.k === 'f') { MU.c = o.n; muVsNext(o.v, o.n); } }
  else if (o.t === 'me' && !v.muu && o.k === 'b') muBait(o.n, o.c);
  else if (o.t === 'me' && !v.muu && MU.s === 2 && (o.k === 'z' || o.k === 'x') && MU.ph === 'go') { MU.fk = o.k === 'x'; muPhase('za'); }
}
function muGotcha() { MU.s = 3; MU.ct = 0; $('muS').hidden = true; $('mub').className = 'on'; $('mub').textContent = 'つかまえた！'; muVoice(); }
function muBaitUi() {   // 次の「？」の、はずれの場所をえらぶ
  const e = $('muP'), g = MU.s === 2 && muGate(), z = g ? MU.gi + ',' + g.bt : '-'; if (z === MU.pz) return; MU.pz = z; e.hidden = !g; if (g) e.innerHTML = '<p>次の「？」の、はずれは？</p>' + MUG.N.map((n, i) => `<button data-c="${i}"${g.bt === i ? ' class="sel"' : ''}>${n}</button>`).join('');
}
function muBaitTap(k) { const v = MU.v; if (!v || !v.muu || !muGate()) return; muBait(MU.gi, k); if (!v.ai) netSend({t: 'me', i: v.i, k: 'b', n: MU.gi, c: k}); }
function muPress(fake) {   // ムーの人のボタン
  const v = MU.v; if (MU.ph !== 'go' || MU.pt < MV.GO) return; MU.fk = fake; if (v.ai) { muPhase('za', MV.ZA); return; } netSend({t: 'me', i: v.i, k: fake ? 'x' : 'z'}); muPhase('za');
}
function muVsLost() { const v = MU.v; NET.c = null; if (v.ai || MU.s === 4) return; v.ai = 1; NET.ai = 1; if (MU.s === 2) { const q = P[muRunner(v.i)]; if (v.muu) { muTrail(q); muFollow(q); } if (MU.ph === 'go') muPhase('go', v.muu ? 1e9 : undefined); } if (v.muu && MU.s === 3) MU.ct = 0; say('相手との接続が切れました', 'コンピューターが、かわりに続けます。', 4); }
function muSend(p) { const q = n => Math.round(n * 100) / 100; netSend({t: 'mp', i: MU.v.i, r: 1, x: q(p.x), y: q(p.y), z: q(p.z), a: q(p.a), sp: q(p.sp || 0), vx: q(p.vx), vz: q(p.vz), air: p.air, cl: p.cl || 0, mx: q(MU.x), mz: q(MU.z), g: q(MU.gap), sn: MU.seen, ph: MU.ph, pl: Math.min(99, q(MU.pl)), tt: q(MU.t)}); }
// ---- 1コマ。1を返したら、1人用の処理はしない（ムーの側、合間） ----
function muVsTick(dt, p) {
  const v = MU.v; if (NET.c && G.t - v.at > 7) { netSend({t: 'bye'}); muVsLost(); }
  if ((v.snd -= dt) <= 0) { v.snd = .06; if (MU.s === 2 && !v.muu) muSend(p); else netSend({t: 'mp', i: -1}); }
  const U = ST.U.uMu.value, fade = m => { MU.m += (m - MU.m) * (1 - Math.exp(-dt * 2)); U.x = MU.m; U.w += (0 - U.w) * Math.min(1, dt * 5); const e = $('muv'), o = +e.style.opacity || 0; if (o) e.style.opacity = Math.max(0, o - dt * .7); };
  if (MU.s === 5) { fade(0); p.vx = p.vz = p.sp = 0; if ((MU.et += dt) > 3.6) { if (v.i) muVsResult(); else { v.i = 1; muVsTurn(); } } return 1; } if (MU.s === 4) { fade(0); p.vx = p.vz = p.sp = 0; return 1; } if (!v.muu) return 0;
  // ここから、ムーの側：後ろから見ていて、合図を出す
  const q = P[1 - G.me]; if (MU.s === 3) { p.vx = p.vz = p.sp = 0; if (v.ai && (MU.ct += dt) > 2.6) { $('mub').className = ''; MU.s = 2; muBackTo(q); muSpawn(q); } return 1; }
  let hit = 0; if (v.ai) { hit = muCore(q, dt); if (MU.ph === 'go') MU.pl = 1e9; muRunAi(q, dt); } else { MU.t += dt; MU.pt += dt; const o = v.rp; if (o) { const e = Math.min(.25, G.t - o.at), f = 1 - Math.exp(-dt * 13), tx = o.x + o.vx * e, tz = o.z + o.vz * e; if (Math.hypot(tx - q.x, tz - q.z) > 8) { q.x = tx; q.z = tz; MU.x = o.mx; MU.z = o.mz; } q.x += (tx - q.x) * f; q.z += (tz - q.z) * f; q.y += (o.y - q.y) * f; const d = o.a - q.a; q.a += Math.atan2(Math.sin(d), Math.cos(d)) * f; q.sp = o.sp; q.air = o.air; q.cl = o.cl; MU.x += (o.mx - MU.x) * f; MU.z += (o.mz - MU.z) * f; MU.gap = o.g; MU.seen = o.sn; MU.t += Math.max(-.5, Math.min(.5, o.tt + e - MU.t)) * Math.min(1, dt * 4); } }
  const a = Math.atan2(q.x - MU.x, q.z - MU.z), da = a - G.yaw, x0 = p.x, z0 = p.z; Object.assign(p, {x: q.x, z: q.z, y: q.y, a,   // 景色は、帰る人のすぐ後ろから
     vx: 0, vz: 0, sp: 0, air: 0}); G.yaw += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 5); G.pitch = .2; G.cam = 1; MU.st = (MU.st || 0) + Math.min(1, Math.hypot(p.x - x0, p.z - z0)); if (MU.st > .72) { MU.st = 0; muStep(MU.x, floorAt(MU.x, MU.z, stGr(MU.x, MU.z) + .3)[0], MU.z, a, 0, .3); }
  const ph = MU.ph, za = ph === 'za', ear = ph === 'ear', w = MV.GO - MU.pt, gl = muLeft(q); muHum(.07, za ? .5 : .02); MU.m += ((ear ? .8 : .42) - MU.m) * (1 - Math.exp(-dt * 3)); U.x = MU.m; U.y = za ? q.x : p.x; U.z = za ? q.z : p.z; U.w += ((za ? 1 : 0) - U.w) * Math.min(1, dt * 5); ST.muSw = 1; { const e = $('muv'); e.style.opacity = .3; e.style.setProperty('--x', '50%'); e.style.setProperty('--y', '52%'); }
  MU.hx = Math.max(0, (MU.hx || 0) - dt); muGateDraw(dt); muBaitUi(); muSign(MU.hx && !/za|ear/.test(MU.ph) ? MU.msg : ph === 'rd' ? ['rd', String(Math.max(1, Math.ceil(MU.pl - MU.pt))), 'もうすぐ、始まる'] : za ? ['za', 'ザワザワ……', MU.fk ? 'うその合図' : '動くかな……'] : ear ? MU.seen ? ['bad', '動いた！', 'つかまえろ！'] : ['ear', '聞いている……', '動いたら、つかまえる'] : w > 0 ? ['rd', '……', '少し待つ'] : ['go', '合図を出せる', '「聞き耳」か「おどかす」']); muHud(gl); $('arr').style.opacity = 0; $('bj').style.opacity = $('bd').style.opacity = ph === 'go' && w <= 0 ? '' : .45;
  if (v.ai) { if (gl <= 0) muVsEnd(1); else if (MU.t >= MV.LEN) muVsEnd(0); else if (hit) { MU.c++; muGotcha(); } } return 1;
}
function muRunAi(q, dt) {   // コンピューターが帰る人：合図から少しおくれて止まる。たまに、止まるのがおそい
  const v = MU.v, g = muGoal(), l = TAG.lv, k = MU.K3 || (MU.K3 = Object.create(KID[1 - G.me])); Object.setPrototypeOf(k, KID[1 - G.me]); if (MU.ph !== v.pp) { v.pp = MU.ph; if (MU.ph === 'za') { v.rt = .3 + Math.random() * .5; if (Math.random() < [.38, .28, .18][l]) v.rt = MV.ZA + .5 + Math.random() * .6; } else if (MU.ph === 'go') v.rt = .15 + Math.random() * .4; } const run = MU.ph === 'go' ? MU.pt > v.rt : MU.ph === 'za' ? MU.pt < v.rt : MU.ph === 'ear' && MU.pt < v.rt - MV.ZA;
  if (MU.ph === 'rd') return; if (MU.hi && MU.seen && MU.gap < 5) { MU.hi = 0; MU.gap = MU.GAP; MU.hx = 2.2; MU.msg = MU.HM; muPhase('go', 1e9); return; }
  const gn = muGate(); if (gn && gn.ai === undefined) { gn.ai = Math.floor(Math.random() * 3); v.qt = 0; } if ((v.qt = (v.qt || 0) - dt) <= 0) { v.qt = .4; const gw = gn ? [gn.q[gn.ai][0] + Math.sin(gn.a), gn.q[gn.ai][1] + Math.cos(gn.a)] : g; tagFlood(TAG.D[0], tagFree(gw[0], gw[1]), tagFree(q.x, q.z), 0, 60000); } const c = tagStep(TAG.D[0], tagFree(q.x, q.z), 3), ge = muGate(); let dx = tagX(c) - q.x, dz = tagZ(c) - q.z; if (ge && ge.ai >= 0) { const w = ge.q[ge.ai], ex = w[0] + Math.sin(ge.a) * .8 - q.x, ez = w[1] + Math.cos(ge.a) * .8 - q.z; if (Math.hypot(ex, ez) < 6 && tagClear(q.x, q.z, q.x + ex, q.z + ez)) { dx = ex; dz = ez; } } const D = Math.hypot(dx, dz) || 1; k.run = k.dash = MU.RUN; walk(k, q, run ? dx / D : 0, run ? dz / D : 0, 0, run && q.sp < .3 && MU.pt > 1 && G.t % 1 < .1, dt);
}
function muVsKids() {   // 帰る人にムーは見えない。ムーの人には、帰る人の後ろ姿が見える
  const v = MU.v, me = G.me, hide = i => { ST.U.uCars.value[i].set(0, -999, 0, 0); }; if (MU.s === 4) return; kids[me].visible = !v.muu; if (v.muu) hide(me); kids[1 - me].visible = !!v.muu; if (!v.muu) hide(1 - me);
}
