// ===== 自動リプレイ：レース中ずっと動きを記録して、ゴールのあとに見どころを映画みたいなカメラで流す（対戦ではなし） =====
// 直すときは src/replay/replay.js を直して python3 src/replay/inject.py（index.html の REPLAY-BEGIN〜END に入る）
const REPLAY = {on: false, shown: false, F: [], ev: [], acc: 0, clips: [], ci: 0, t: 0, W: 18, HZ: 20, MAX: 20 * 60 * 9,
  want: (() => { try { return localStorage.getItem('mgp_replay') !== '0'; } catch (e) { return true; } })()};
const RP_TR = [null, 'back', 'rollL', 'rollR', 'spin'];
function rpReset() {
  if (REPLAY.on) rpClose();
  $('rpAgain').hidden = true;
  Object.assign(REPLAY, {on: false, shown: false, F: [], ev: [], acc: 0, rk: 0, rkT: 0, dr: 0, tr: null, sp: [], save: null});
}
// ---------------- 記録 ----------------
function rpRec(dt) {
  if (state !== 'race' || mode === 'vs' || REPLAY.on || REPLAY.F.length >= REPLAY.MAX || (player.done && raceT > player.finishT + 1.5)) return;
  REPLAY.acc += dt; if (REPLAY.acc < 1 / REPLAY.HZ - 1e-4) return; REPLAY.acc = 0;
  const W = REPLAY.W, n = cars.length, a = new Float32Array(n * W + TRAFFIC.length * 4);
  cars.forEach((c, k) => {
    const o = k * W, K = c.trick;
    a[o] = c.pos.x; a[o + 1] = c.pos.y; a[o + 2] = c.pos.z; a[o + 3] = c.h; a[o + 4] = c.slip; a[o + 5] = c.pitch; a[o + 6] = c.bank || 0; a[o + 7] = c.v; a[o + 8] = c.steerVis; a[o + 9] = c.wheelRot;
    a[o + 10] = c.driftCharge || 0; a[o + 11] = c.gy; a[o + 12] = c.idx; a[o + 13] = c.boost; a[o + 14] = c.hop || 0;
    a[o + 15] = (c.drifting ? 1 : 0) | (c.air ? 2 : 0) | (c.spin > 0 ? 4 : 0) | (c.g.visible ? 8 : 0) | (c.shield > 0 ? 16 : 0);
    a[o + 16] = K ? RP_TR.indexOf(K.k) : 0; a[o + 17] = K ? Math.min(1, K.t / K.dur) : 0;
  });
  TRAFFIC.forEach((t, k) => { const o = n * W + k * 4, p = t.g.position; a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = t.g.rotation.y; });
  REPLAY.F.push({t: raceT, n: window.LAPV && LAPV.on ? LAPV.p : window.SCN ? SCN.n : 0, a});
  rpWatch();
}
function rpWatch() {   // 見どころを見つけて点数をつける
  if (player.done) return;
  const t = raceT, R = REPLAY, c = player, add = (k, at, sc, tx, who) => R.ev.push({k, t: at, sc, tx, who: who ?? cars.indexOf(player)}), lastLap = FIN ? sectionOf(c) >= 3 : c.lap >= LAPS;
  const r = rank(c);
  if (!R.rk || t < 6) R.rk = r;
  else if (r === R.rk) R.rkT = 0;
  else if (!R.rkT) R.rkT = t;
  else if (t - R.rkT > .9) { if (r < R.rk) add('pass', R.rkT, 5 + 2 * (R.rk - r) + (lastLap ? 2 : 0) + (r === 1 ? 2 : 0), R.rk - r > 1 ? `${R.rk - r}台抜き！ ${R.rk}位から${r}位へ` : r === 1 ? 'トップに立った！' : `${R.rk}位から${r}位へ`); R.rk = r; R.rkT = 0; }
  if (c.trick && c.trick !== R.tr) add('trick', t + .3, 5 + (c.trCount || 1), TRICKS[c.trick.k] + '！');
  R.tr = c.trick;
  const lv = c.drifting ? driftLv(c.driftCharge) : 0;
  if (!lv && R.dr >= 2 && c.boost > 0) add('drift', t - .5, R.dr === 3 ? 6 : 4, R.dr === 3 ? '紫のドリフトからダッシュ！' : 'ドリフトからダッシュ！');
  R.dr = lv;
  cars.forEach((q, k) => { if (q !== c) { const s = q.spin > 0; if (s && !R.sp[k] && q.pos.distanceToSquared(c.pos) < 3600) add('spin', t, 4, q.spec.name + 'がスピン！', k); R.sp[k] = s; } });
}
// ---------------- 見どころ選びとカメラ割り ----------------
function rpPick() {
  const F = REPLAY.F, end = F[F.length - 1].t, fin = Math.min(end, player.finishT || end), got = [], same = {};
  const pool = REPLAY.ev.filter(e => e.t > 2 && e.t < fin - 6);
  while (got.length < 3 && pool.length) {
    let b = null, bs = -1; for (const e of pool) { if (got.some(g => Math.abs(g.t - e.t) < 6)) continue; const s = e.sc - 3 * (same[e.k] || 0) + e.t / fin; if (s > bs) { bs = s; b = e; } }
    if (!b) break; got.push(b); same[b.k] = (same[b.k] || 0) + 1; pool.splice(pool.indexOf(b), 1);
  }
  if (got.length < 2 && fin > 14) got.push({k: 'start', t: 1.7, tx: 'スタート！', who: cars.indexOf(player)});
  got.sort((a, b) => a.t - b.t);
  const pr = finishOrder.indexOf(player) + 1, CUT = {pass: ['front', 'side'], trick: ['road', 'side'], drift: ['side', 'low'], spin: ['front', 'road'], start: ['road', 'front'], fin: ['front', 'road']};
  const cut = (e, j, t) => { const q = CUT[e.k][j]; return q === 'front' && (COURSE.night || F[rpAt(t)].n > .4) ? 'low' : q; };   // 夜はヘッドライトがまぶしいので前から写さない
  got.push({k: 'fin', t: fin, tx: mode === 'ta' ? 'ゴール！ ' + fmt(player.finishT) : pr === 1 ? 'トップでゴール！' : pr + '位でゴール！', who: cars.indexOf(player)});
  return got.map(e => {
    const a = Math.max(F[0].t, e.t - (e.k === 'fin' ? 3.3 : e.k === 'trick' ? .8 : 1.7)), b = Math.min(end, e.t + (e.k === 'fin' ? .8 : 1.9)), m = e.k === 'fin' ? e.t - 1.5 : e.k === 'trick' ? e.t + .35 : (a + b) / 2;
    return {k: e.k, t: e.t, tx: e.tx, who: cars[e.who] ? e.who : cars.indexOf(player), a, b, shots: [rpShot(cut(e, 0, a), a, m, e), rpShot(cut(e, 1, a), m, b, e)]};
  });
}
function rpAt(t) { const F = REPLAY.F; let a = 0, b = F.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (F[m].t <= t) a = m; else b = m; } return a; }
function rpShot(kind, a, b, e) {
  const S = {kind, a, b}, f = REPLAY.F[rpAt(e.k === 'fin' ? e.t : a + (b - a) * .62)], o = e.who * REPLAY.W, i = (f.a[o + 12] + (kind === 'road' ? e.k === 'trick' ? 9 : 5 : 0)) % N;
  const lat = (f.a[o] - P[i].x) * SIDE[i].x + (f.a[o + 2] - P[i].z) * SIDE[i].z; S.s = lat > 0 ? -1 : 1;
  if (kind === 'road') { S.p = P[i].clone().addScaledVector(SIDE[i], S.s * (HALF - 1.5)); S.p.y = Math.max(P[i].y + (e.k === 'trick' ? .55 : .95), terrainH(S.p.x, S.p.z) + .5); }
  return S;
}
const _rf = new T.Vector3(), _rl = new T.Vector3(), _rc = new T.Vector3();
function rpCam(S, u, c, cut) {
  const f = _rf.set(-Math.sin(c.h), 0, -Math.cos(c.h)), sd = SIDE[c.idx], cp = _rc, asp = camera.aspect, tall = asp < 1 ? 1.45 : 1; let fov = asp < 1 ? 66 : 46;
  _rl.copy(c.pos); _rl.y += .75;
  if (S.kind === 'road') {   // 道ばたに置いたカメラ：近づくまで望遠、目の前を走りぬける
    cp.copy(S.p); const d = Math.max(3, cp.distanceTo(_rl)); fov = Math.max(asp < 1 ? 30 : 14, Math.min(asp < 1 ? 84 : 62, 2 * Math.atan(Math.max(6.2, 7.5 / asp) / 2 / d) * 180 / Math.PI));
  } else if (S.kind === 'front') { cp.copy(c.pos).addScaledVector(f, (7.4 - u * 1.8) * tall).addScaledVector(sd, S.s * (2.6 - u * 1.2)); cp.y += 1.05; _rl.addScaledVector(f, -1.6); }
  else if (S.kind === 'side') { const a = -.55 + u * 1.0; cp.copy(c.pos).addScaledVector(sd, S.s * Math.cos(a) * 5.2 * tall).addScaledVector(f, Math.sin(a) * 5.6 * tall); cp.y += .95; }
  else { cp.copy(c.pos).addScaledVector(f, -5.4 * tall).addScaledVector(sd, S.s * (2.2 - u * 3.4)); cp.y += .85; }
  if (S.kind !== 'road') { let b = c.idx, bd = 1e9; for (let k = -12; k <= 12; k++) { const j = (c.idx + k + N) % N, dx = P[j].x - cp.x, dz = P[j].z - cp.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = j; } }
    const l = (cp.x - P[b].x) * SIDE[b].x + (cp.z - P[b].z) * SIDE[b].z, m = HALF - .4; if (Math.abs(l) > m && !wmFree(b)) cp.addScaledVector(SIDE[b], Math.sign(l) * m - l);   // かべの外へ出ない
    cp.y = Math.max(cp.y, P[b].y + (RAMP[b] || 0) + .55, Math.abs(l) > m - 1 ? terrainH(cp.x, cp.z) + .4 : -1e9); }
  if (cut) { camera.position.copy(cp); camLook.copy(_rl); camera.fov = fov; } else { camera.position.lerp(cp, S.kind === 'road' ? 1 : .35); camLook.lerp(_rl, S.kind === 'road' ? .55 : .6); camera.fov += (fov - camera.fov) * .3; }
  camera.lookAt(camLook); camera.updateProjectionMatrix(); camPos.copy(camera.position);
  sun.position.copy(c.pos).addScaledVector(SUN_DIR, 80); sun.target.position.copy(c.pos);
}
// ---------------- 再生 ----------------
const rpLerpA = (a, b, u) => { let d = (b - a) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return a + d * u; };
function rpPose(t) {
  const F = REPLAY.F, i = rpAt(t), A = F[i], B = F[Math.min(F.length - 1, i + 1)], u = B.t > A.t ? Math.max(0, Math.min(1, (t - A.t) / (B.t - A.t))) : 0, W = REPLAY.W, a = A.a, b = B.a;
  cars.forEach((c, k) => {
    const o = k * W, L = q => a[o + q] + (b[o + q] - a[o + q]) * u, fl = a[o + 15];
    if (Math.abs(b[o] - a[o]) + Math.abs(b[o + 2] - a[o + 2]) > 25) c.pos.set(a[o], a[o + 1], a[o + 2]); else c.pos.set(L(0), L(1), L(2));   // 落ちて復活した所はつながない
    c.h = rpLerpA(a[o + 3], b[o + 3], u); c.slip = rpLerpA(a[o + 4], b[o + 4], u); c.pitch = L(5); c.bank = c.bankT = L(6); c.v = L(7); c.steerVis = L(8); c.wheelRot = L(9); c.driftCharge = a[o + 10]; c.gy = L(11); c.idx = a[o + 12]; c.boost = a[o + 13]; c.hop = L(14);
    c.drifting = !!(fl & 1); c.air = !!(fl & 2); c.spin = fl & 4 ? .5 : 0; c.shield = fl & 16 ? 2 : 0; c.respawned = false; c.bounce = 0; c.g.visible = !!(fl & 8);
    const k1 = a[o + 16], v1 = b[o + 16] === k1 ? L(17) : a[o + 17] + (1 - a[o + 17]) * u; c.trick = k1 ? {k: RP_TR[k1], t: v1, dur: 1} : null;
  });
  TRAFFIC.forEach((q, k) => { const o = cars.length * W + k * 4; if (o + 3 >= a.length) return; const far = Math.abs(b[o] - a[o]) + Math.abs(b[o + 2] - a[o + 2]) > 25 ? 0 : u; q.g.position.set(a[o] + (b[o] - a[o]) * far, a[o + 1] + (b[o + 1] - a[o + 1]) * far, a[o + 2] + (b[o + 2] - a[o + 2]) * far); q.g.rotation.y = rpLerpA(a[o + 3], b[o + 3], far); });
  if (window.SCN && COURSE.coast) SCN.force = A.n + (B.n - A.n) * u; else if (window.LAPV) LAPV.force = A.n + (B.n - A.n) * u;
}
function rpStart() {
  if (REPLAY.on || mode === 'vs' || REPLAY.F.length < 60 || !cars.length) return false;
  const R = REPLAY; R.clips = rpPick(); if (!R.clips.length) return false;
  R.save = {state, msg: $('msg').textContent, intro: document.body.classList.contains('introOn'), result: $('result').hidden, scn: window.SCN ? [SCN.n, SCN.force] : null, cars: cars.map(c => { const s = {}; for (const k in c) { const v = c[k]; if (v === null || typeof v !== 'object' && typeof v !== 'function') s[k] = v; } return {s, trick: c.trick, pos: c.pos.clone(), vis: c.g.visible, tag: c.tag ? c.tag.visible : false}; })};
  for (const c of cars) { if (c.tag) c.tag.visible = false; if (c.duHide) { c.duHide = false; c.model.visible = true; } }
  R.hid = [...boxes, ...oils, ...shots, ...decos].map(q => q.m).concat(COIN.im || [], TRUCK.on ? TRUCK.on.g || TRUCK.on.m || [] : []).filter(m => m && m.visible); for (const m of R.hid) m.visible = false;   // いまのコースに残っている物は写さない
  R.on = true; R.shown = true; R.ci = -1; state = 'race'; $('msg').textContent = ''; $('result').hidden = true; document.body.classList.add('introOn'); for (const k in key) key[k] = 0; setGasLock(false);
  let e = $('rpHud');
  if (!e) { e = document.createElement('div'); e.id = 'rpHud'; e.innerHTML = '<i class="rpb a"></i><i class="rpb b"></i><small>REPLAY</small><b></b><em>タップでとばす</em>'; document.body.appendChild(e);
    addEventListener('pointerdown', ev => { if (REPLAY.on && REPLAY.run > .5 && !paused) { ev.preventDefault(); rpEnd(); } }, true);
    addEventListener('keydown', ev => { if (REPLAY.on && REPLAY.run > .5 && !paused && /^(Enter|Space|KeyX|KeyC)$/.test(ev.code)) { ev.preventDefault(); rpEnd(); } }, true); }
  e.className = 'on'; R.run = 0; rpNext(); return true;
}
function rpNext() {
  const R = REPLAY, C = R.clips[++R.ci]; if (!C) { rpEnd(); return; }
  R.t = C.a; R.si = -1; const b = $('rpHud').querySelector('b'); b.textContent = C.tx; b.className = ''; void b.offsetWidth; b.className = 'in';
  if (window.GFX && GFX.on) GFX.fresh = true;
}
function rpTick(dt) {
  const R = REPLAY; if (state !== 'race') { rpClose(); return; }   // 途中でメニューへ出た
  if (gp.item && R.run > .5) { rpEnd(); return; }
  R.run += dt; const C = R.clips[R.ci], slow = C.k === 'fin' ? R.t > C.t - .45 : C.k === 'trick' ? Math.abs(R.t - C.t - .1) < .45 : C.k === 'spin' ? Math.abs(R.t - C.t - .2) < .4 : false, d = dt * (slow ? .4 : 1);
  R.t += d; if (R.t >= C.b) { rpNext(); if (!R.on) return; }
  const D = R.clips[R.ci]; rpPose(R.t);
  for (const c of cars) { syncCar(c, d); if (c.g.visible) carFx(c, d); }
  sparks.update(d); smoke.update(d, true); spray.update(d); updateNight(d); if (COURSE.coast && window.SCN) SCN.tick(d); else if (window.LAPV) LAPV.tick(d); if (COURSE.sea) updateSea(d); if (STG[COURSE.stage] && STG[COURSE.stage].replay) STG[COURSE.stage].replay(R.t, d);
  const si = R.t < D.shots[0].b ? 0 : 1, S = D.shots[si], cut = si !== R.si; R.si = si; rpCam(S, Math.max(0, Math.min(1, (R.t - S.a) / (S.b - S.a))), cars[D.who], cut);
  const cp = camera.position, who = cars[D.who];   // カメラにかぶった車は、その間だけ消す
  for (const c of cars) if (c !== who && c.g.visible && c.pos.distanceTo(cp) < (c.duo || carSize(c.spec) > 1.2 ? 6 : 3.9)) c.g.visible = false;
  for (const q of TRAFFIC) q.g.visible = q.g.position.distanceTo(cp) > q.len / 2 + 1.9;
  drawSpeedLines(0); fxg.clearRect(0, 0, fx.width, fx.height); $('viewbox').hidden = true;
  audio.drift(player.drifting); audio.engine(Math.abs(player.v), player.boost > 0, true, d);
}
function rpClose() {   // 画面の後しまつだけ
  const R = REPLAY; R.on = false; const e = $('rpHud'); if (e) e.className = ''; document.body.classList.remove('introOn'); if (window.SCN) SCN.force = undefined; if (window.LAPV) LAPV.force = undefined; audio.drift(false);
  for (const q of TRAFFIC) q.g.visible = true;
  for (const m of R.hid || []) m.visible = true; R.hid = null;
  if (R.save) cars.forEach((c, k) => { const q = R.save.cars[k]; if (q && c.tag) c.tag.visible = q.tag; });
}
function rpEnd() {
  const R = REPLAY, q = R.save; if (!R.on) return; rpClose();
  cars.forEach((c, k) => { const o = q.cars[k]; if (!o) return; Object.assign(c, o.s); c.trick = o.trick; c.pos.copy(o.pos); c.g.visible = o.vis; });
  state = q.state; if (q.scn) { SCN.n = q.scn[0]; SCN.force = q.scn[1]; } if (state === 'race') updateTraffic(0);
  $('msg').textContent = q.msg; $('result').hidden = q.result; if (q.intro) document.body.classList.add('introOn'); R.save = null;
  cars.forEach(c => syncCar(c, 0)); updateCamera(0, true); camera.fov = innerWidth < innerHeight ? 78 : 62; camera.updateProjectionMatrix(); if (window.GFX && GFX.on) GFX.fresh = true;
}
function rpAuto() { return REPLAY.want && !REPLAY.shown && !AUTO.on && rpStart(); }
function rpLabel() { const b = $('rpBtn'); if (b) b.textContent = '🎬 ゴール後のリプレイ：' + (REPLAY.want ? '自動で流す' : '流さない'); }
$('rpBtn').onclick = () => { REPLAY.want = !REPLAY.want; try { localStorage.setItem('mgp_replay', REPLAY.want ? '1' : '0'); } catch (e) {} rpLabel(); };
$('rpAgain').onclick = () => rpStart(); rpLabel();
