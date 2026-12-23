// ================= 🌀 洗濯機（天面→回る槽の壁→うず→排水ホース→庭の干したシーツ。景色はすべてここで組み立てる） =================
// 直すときは src/washer/*.js を直して python3 src/washer/inject.py（index.html の WASHER-BEGIN〜END に入る）
// しくみ：ゲームの計算（走り・ぶつかり・アイテム・ライバル・リプレイ）は、ゆるく曲がるだけの平らな道 P の上でする。
//         本当の道 WM.W は壁やホースの内側を通っていて、描く直前にだけ「平らな道の位置 → 本当の位置」へ移す（wmOn／wmOff）。
//         平らな道の横の位置 s が、壁ならば上下、ホースならば内側をぐるっと回る長さになる。
var WASH = null;
const WM = {W: null, T3: null, S: null, U: null, F0: null, KP: null, HL: null, i: {}, NB: 0, R: 12.6, dt: .016, sv: [], raw: false};
const wmV = () => new T.Vector3(), wmLerp = (a, b, t) => a + (b - a) * t, wmSS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function wmUnroll(def) {   // buildCourse の中で、P・TAN・SIDE を平らな道に入れかえる
  const cv = new T.CatmullRomCurve3(def.ctrl.map(p => new T.Vector3(p[0], p[2], p[1])), false, 'centripetal'); cv.arcLengthDivisions = 6000;
  const LG = cv.getLengths(), len = LG[6000], n = def.ctrl.length - 1, at = k => LG[Math.round(k / n * 6000)], s0 = at(def.mk.start);
  TRACK_LEN = len; SEG = len / N; const M = WM.i = {}; for (const k in def.mk) M[k] = (at(def.mk[k]) - s0) / SEG; const NB = WM.NB = Math.ceil((len - s0) / SEG);   // NB から先はスタートの手前の助走
  const W = WM.W = [], T3 = WM.T3 = [], S = WM.S = [], U = WM.U = []; for (let i = 0; i < N; i++) { const u = Math.min(1, (((s0 + i * SEG) % len) + (i >= NB && s0 + i * SEG < len ? len : 0)) / len); W.push(cv.getPointAt(u)); const t = cv.getTangentAt(u); T3.push(t); const s = new T.Vector3(-t.z, 0, t.x).normalize(); S.push(s); U.push(new T.Vector3().crossVectors(s, t).normalize()); }
  // 断面：F0＝まん中の傾き、KP＝丸まり（1/半径）
  const F0 = WM.F0 = new Float32Array(N), KP = WM.KP = new Float32Array(N), m = d => d / SEG, rad = i => Math.hypot(W[i].x, W[i].z);
  for (let i = 0; i < NB; i++) {
    const wall = -76 * Math.PI / 180, r = rad(i), fun = -Math.atan(413 * .47 * Math.pow(Math.max(30, r), -1.47)); let f = 0;
    if (i > M.rim && i < M.fun1 + m(60)) { f = wall * wmSS(M.rim + m(4), M.wall0 + m(4), i); f = wmLerp(f, fun, wmSS(M.wall1 - m(10), M.wall1 + m(110), i)); f *= 1 - wmSS(M.fun1 - m(34), M.fun1 + m(26), i); }
    F0[i] = f; KP[i] = wmSS(M.fun1 - m(30), M.fun1 + m(30), i) * (1 - wmSS(M.spout, M.sheet0 - m(8), i)) / WM.R; }
  WM.t0 = Math.round(M.fun1 + m(12)); WM.t1 = Math.floor(M.spout);   // ホースの中（まわれる所）
  // 平らな道：向きの変わり方を区間ごとに弱める
  const hx = i => Math.atan2(T3[i].x, -T3[i].z), g = i => i <= M.rim ? 1 : i < M.wall1 ? .16 : i < M.fun1 ? .12 : i < M.helix1 ? -.10 : i < M.drain ? .16 : i < M.spout ? -.14 : 1;
  const HL = WM.HL = new Float32Array(N), TH = new Float32Array(N), dA = a => Math.atan2(Math.sin(a), Math.cos(a)); TH[0] = hx(0);
  for (let i = 1; i < NB; i++) TH[i] = TH[i - 1] + dA(hx(i) - hx(i - 1)) * g(i); for (let i = N - 1; i >= NB; i--) { const j = (i + 1) % N; TH[i] = TH[j] - dA(hx(j) - hx(i)); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, dy = i === NB - 1 ? 0 : W[j].y - W[i].y; HL[i] = Math.sqrt(Math.max(.04, 1 - (dy / SEG) ** 2)) * SEG; }
  P = new Array(N); TAN = new Array(N); SIDE = new Array(N); DIST = new Array(N); const dir = i => { const j = i === NB - 1 ? i : (i + 1) % N, a = TH[i] + dA(TH[j] - TH[i]) / 2; return new T.Vector3(Math.sin(a), 0, -Math.cos(a)); };
  for (let i = 0; i < N; i++) { TAN[i] = dir(i); SIDE[i] = new T.Vector3(-TAN[i].z, 0, TAN[i].x); DIST[i] = i * SEG; }
  P[0] = W[0].clone(); for (let i = 1; i < NB; i++) { P[i] = P[i - 1].clone().addScaledVector(TAN[i - 1], HL[i - 1]); P[i].y = W[i].y; } for (let i = N - 1; i >= NB; i--) { P[i] = P[(i + 1) % N].clone().addScaledVector(TAN[i], -HL[i]); P[i].y = W[i].y; }
  FIN = Math.round(M.goal);
}
// ---------------- 平らな道 → 本当の場所 ----------------
function wmPt(u, s, h, o) {   // u＝道の番号（小数）、s＝横（面にそった長さ）、h＝面からの高さ
  let i = Math.floor(u), t = u - i; i = (i + N) % N; let j = (i + 1) % N; if (i === WM.NB - 1) { j = i; t = 0; } const A = WM.W[i], B = WM.W[j], a = WM.T3[i], b = WM.T3[j], t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
  o = o || {}; const cx = h0 * A.x + h2 * B.x + SEG * (h1 * a.x + h3 * b.x), cy = h0 * A.y + h2 * B.y + SEG * (h1 * a.y + h3 * b.y), cz = h0 * A.z + h2 * B.z + SEG * (h1 * a.z + h3 * b.z);
  let tx = wmLerp(a.x, b.x, t), ty = wmLerp(a.y, b.y, t), tz = wmLerp(a.z, b.z, t), l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; l = Math.hypot(tx, tz) || 1; const sx = -tz / l, sz = tx / l, ux = -sz * ty, uy = sz * tx - sx * tz, uz = sx * ty;   // u＝s×t
  const f0 = wmLerp(WM.F0[i], WM.F0[j], t), k = wmLerp(WM.KP[i], WM.KP[j], t), f = f0 + k * s; let x, y; if (Math.abs(k) < 1e-4) { x = s * Math.cos(f0); y = s * Math.sin(f0); } else { x = (Math.sin(f) - Math.sin(f0)) / k; y = (Math.cos(f0) - Math.cos(f)) / k; }
  const c = Math.cos(f), q = Math.sin(f); x -= q * h; y += c * h;
  o.x = cx + sx * x + ux * y; o.y = cy + uy * y; o.z = cz + sz * x + uz * y; o.nx = -q * sx + c * ux; o.ny = c * uy; o.nz = -q * sz + c * uz; o.rx = c * sx + q * ux; o.ry = q * uy; o.rz = c * sz + q * uz; o.tx = tx; o.ty = ty; o.tz = tz; o.f = f; return o;
}
function wmFind(x, z, i0, r) { let bd = 1e18, b = i0; for (let k = -r; k <= r; k++) { const i = (i0 + k + N) % N, p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } WM.bd = bd; return b; }
const _wa = {}, _wm = new T.Matrix4(), _wq = new T.Quaternion(), _wq2 = new T.Quaternion(), _w1 = wmV(), _w2 = wmV(), _w3 = wmV();
function wmUS(x, y, z, i, o) {   // 平らな道の座標 → [u, s, h]
  let p = P[i], t = TAN[i], a = ((x - p.x) * t.x + (z - p.z) * t.z) / WM.HL[i]; if (a < 0 && i !== WM.NB) { i = (i + N - 1) % N; p = P[i]; t = TAN[i]; a = ((x - p.x) * t.x + (z - p.z) * t.z) / WM.HL[i]; }
  a = Math.max(-3, Math.min(1.5, a)); const j = i === WM.NB - 1 ? i : (i + 1) % N, q = P[j], s0 = SIDE[i], s1 = SIDE[j], sx = wmLerp(s0.x, s1.x, a), sz = wmLerp(s0.z, s1.z, a), l = Math.hypot(sx, sz) || 1;
  o.u = i + a; o.s = ((x - wmLerp(p.x, q.x, a)) * sx + (z - wmLerp(p.z, q.z, a)) * sz) / l; o.h = y - wmLerp(p.y, q.y, a); o.bx = sx / l; o.bz = sz / l; o.i = i; return o;
}
function wmWarp(x, y, z, i, o) { o = o || {}; wmUS(x, y, z, i, o); if (o.u < 0) o.u += N; return wmPt(o.u, o.s, o.h, o); }
function wmQuat(o, q) {   // 平らな道での向き → 本当の向きへ回す四元数
  const i = o.i, sy = (P[(i + 1) % N].y - P[i].y) / SEG, y = i === WM.NB - 1 ? 0 : sy, c = Math.sqrt(1 - y * y), fx = o.bz * c, fz = -o.bx * c;   // 平らな道の前 = (bz, y, -bx)
  _wm.makeBasis(_w1.set(o.bx, 0, o.bz), _w2.set(-fx * y / c, c, -fz * y / c), _w3.set(-fx, -y, -fz)); _wq.setFromRotationMatrix(_wm).invert();
  _wm.makeBasis(_w1.set(o.rx, o.ry, o.rz), _w2.set(o.nx, o.ny, o.nz), _w3.set(-o.tx, -o.ty, -o.tz)); return q.setFromRotationMatrix(_wm).multiply(_wq);
}
function wmMove(m, i) { const o = wmWarp(m.position.x, m.position.y, m.position.z, i, _wa); WM.sv.push([m, m.position.clone(), m.quaternion.clone()]); m.position.set(o.x, o.y, o.z); m.quaternion.premultiply(wmQuat(o, _wq2)); return o; }
function wmCam(cam, i, roll) {   // カメラも同じように移す。上の向きは、その場所の面の向き
  const p = cam.position, d = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), j = wmFind(p.x, p.z, i, 40), a = wmWarp(p.x, p.y, p.z, j, {}), lx = p.x + d.x * 9, ly = p.y + d.y * 9, lz = p.z + d.z * 9, b = wmWarp(lx, ly, lz, wmFind(lx, lz, j, 12), {});
  cam.position.set(a.x, a.y, a.z); cam.up.set(a.nx, a.ny, a.nz); cam.lookAt(b.x, b.y, b.z); cam.up.set(0, 1, 0); if (roll) cam.rotateZ(roll); cam.updateMatrixWorld(true);
}
function wmOn() {   // 描く直前
  if (!WASH || !COURSE.washer || WM.sv.length || !player) return; const sv = WM.sv; sv.push([camera, camera.position.clone(), camera.quaternion.clone()]); WM.pp = player.pos.clone(); wmZone(); if (REPLAY.on && !paused) { const n = performance.now(); WM.Un.uTime.value += Math.min(.05, (n - (WM.rl || n)) / 1000); WM.rl = n; }
  wmCam(camera, player.idx, typeof FEEL !== 'undefined' && feelOn() && state === 'race' && !REPLAY.on ? FEEL.roll : 0);
  const done = new Set([world, sun, sun.target, camera]);
  for (const c of cars) { done.add(c.g); wmMove(c.g, c.idx); const o = wmWarp(c.pos.x, c.pos.y, c.pos.z, c.idx, _wa); sv.push([c, c.pos.clone()]); c.pos.set(o.x, o.y, o.z); }
  const mv = m => { if (!m.visible) return; const u = m.userData; if (u.wmX !== m.position.x || u.wmZ !== m.position.z) { u.wmI = u.wmI === undefined ? nearestTrack(m.position.x, m.position.z, 1) : wmFind(m.position.x, m.position.z, u.wmI, 25); if (WM.bd > 900) u.wmI = nearestTrack(m.position.x, m.position.z, 1); u.wmX = m.position.x; u.wmZ = m.position.z; } wmMove(m, u.wmI); };
  for (const b of boxes) mv(b.m); for (const o of SNOWOBS) wmMove(o.m, o.i);
  for (const o of scene.children) if (!done.has(o) && !o.isLight && !o.isPoints && !o.isCamera && !o.userData.wmSkip && o.position.lengthSq() > .01) mv(o);
  if (COIN.im && COIN.im.visible) { const t = performance.now() / 1000; COIN.list.forEach((q, k) => { if (!q.wm) { q.wm = wmWarp(q.x, q.y, q.z, nearestTrack(q.x, q.z, 1), {}); q.wq = wmQuat(q.wm, new T.Quaternion()); } const s = q.t > 0 ? 0 : 1; _cm.compose(_cp.set(q.wm.x, q.wm.y, q.wm.z), _cq.setFromAxisAngle(_cu, t * 3 + k * .35).premultiply(q.wq), _cs.set(s, s, s)); COIN.im.setMatrixAt(k, _cm); }); COIN.im.instanceMatrix.needsUpdate = true; }
  sun.position.copy(player.pos).addScaledVector(WM.sun, 80); sun.target.position.copy(player.pos); wmCars();
}
function wmOff() { for (const [o, p, q] of WM.sv) { (o.isObject3D ? o.position : o.pos).copy(p); if (q) o.quaternion.copy(q); } WM.sv.length = 0; }
function wmView(cam, c) { const f = _w1.set(-Math.sin(c.h), 0, -Math.cos(c.h)).clone(), p = WM.pp; cam.position.copy(p).addScaledVector(f, 4.6); cam.position.y = p.y + 1.45; cam.lookAt(p.x - f.x * 6, p.y + .75, p.z - f.z * 6); wmCam(cam, c.idx, 0); }   // ビューの小窓
function wmMini(draw) { const k = [P, TAN, SIDE], s = cars.map(c => c.pos.clone()), h = cars.map(c => c.h); cars.forEach(c => { const o = wmWarp(c.pos.x, c.pos.y, c.pos.z, c.idx, _wa), r = c.h - hdg(c.idx); c.pos.set(o.x, o.y, o.z); c.h = Math.atan2(-o.tx, -o.tz) + r; }); P = WM.W; TAN = WM.T3; SIDE = WM.S; WM.mini = true; try { draw(); } finally { WM.mini = false; [P, TAN, SIDE] = k; cars.forEach((c, i) => { c.pos.copy(s[i]); c.h = h[i]; }); } }
WM.emitFix = pool => { if (pool.wmF) return; pool.wmF = 1; const e = pool.emit; pool.emit = (x, y, z, vx, vy, vz, life, r, g, b) => {   // 火花・しぶき・けむりも本当の場所へ
  if (!WASH || !COURSE.washer || WM.raw || !player || WM.sv.length) return e(x, y, z, vx, vy, vz, life, r, g, b); const i = wmFind(x, z, player.idx, 45); if (WM.bd > 3600) return; const o = wmWarp(x, y, z, i, _wa), a = vx * o.bx + vz * o.bz, f = vx * o.bz - vz * o.bx;
  e(o.x, o.y, o.z, o.rx * a + o.nx * vy + o.tx * f, o.ry * a + o.ny * vy + o.ty * f, o.rz * a + o.nz * vy + o.tz * f, life, r, g, b); }; };

// ---------------- 走り：水の流れ・遠心力・ホースの中の重力 ----------------
function wmFree(i) { return !!WASH && i > WM.i.rim && i < WM.NB; }   // 白い天面のほかは、はみ出しても遅くならない
function wmTube(i) { return !!WASH && i >= WM.t0 && i <= WM.t1; }
function wmFlow(c) {
  const M = WM.i, i = c.idx, dt = WM.dt; if (i > WM.NB || i < M.wall0 - 2) { c.wv = 0; return null; }
  if (i < M.wall1) return [5, -Math.max(-2.4, Math.min(2.4, (c.v - 28) * .17)), 0, null];   // 速いほど遠心力で上へ
  if (i < WM.t0) return [8, .9 + Math.sin(raceT * .8 + i * .05) * 1.1, 0, null];
  if (i <= WM.t1) { const k = WM.KP[i], s = latOf(c), f = WM.F0[i] + k * s; c.wv = ((c.wv || 0) - 8 * Math.sin(f) * dt) * Math.pow(.33, dt); return [9, c.wv, 0, null]; }
  return [3, 0, 0, null];
}
function wmSteps(dt) {   // 毎コマ、車ごと
  const M = WM.i, C = 2 * Math.PI * WM.R, m = d => d / SEG;
  for (const c of cars) {
    if (c.remote || c.fall > 0) continue; const i = c.idx;
    if (c.done && i > M.end - m(26)) { c.v = 0; continue; }   // たたんだタオルの山で止まる
    if (wmFree(i) && i < M.sheet0 && !c.air) wmHold(c, dt, wmTube(i) ? .95 : .55);
    if (wmTube(i)) { let s = latOf(c); const ds = c.ws === undefined ? 0 : s - c.ws; c.wt = (c.wt || 0) + (Math.abs(ds) < 8 ? ds : 0);
      if (Math.abs(c.wt) > C) { c.wt -= Math.sign(c.wt) * C; c.boost = Math.max(c.boost, 1.6); if (c === player) { feelPop('ぐるっと1回転！', '#7fe8ff'); audio.beep(660, .12, 'triangle', .12); setTimeout(() => audio.beep(990, .18, 'triangle', .12), 80); gpVibrate(.4, 90); } }
      if (Math.abs(s) > C / 2) { const d = -Math.sign(s) * C, v = SIDE[i]; c.pos.addScaledVector(v, d); s += d; if (c === player) { camPos.addScaledVector(v, d); camLook.addScaledVector(v, d); } }
      if (i > WM.t1 - m(75)) { const e = wmSS(WM.t1 - m(75), WM.t1 - m(20), i), p = -s * Math.min(1, dt * 5 * e); if (Math.abs(s) > 2) { c.pos.addScaledVector(SIDE[i], p); s += p; } wmAlign(c, dt, .12, 6 * e); }   // 出口の手前：水がまん中へ集める
      c.ws = s; } else { c.ws = undefined; c.wt = 0; if (i > WM.t1 && i < M.sheet0) wmAlign(c, dt, .12, 6); if (i > M.rim - m(26) && i < M.wall0) wmAlign(c, dt, .10, 6); }
    // すき間の手前は必ず飛べる速さに。飛んでいる間は落とさない
    const g = [[M.rim, 27], [M.spout, 30]]; for (const [q, v] of g) if (i > q - m(34) && i <= q + 2 && !c.air && c.lap >= 1 && c.v < v) c.v = Math.min(v, Math.max(c.v, 8) + 55 * dt);
    if (c.air) { c.jv = c.jv || c.v; if (FALLM[i] & 4) c.v = Math.max(c.v, Math.min(c.jv, 46)); const l = latOf(c); if ((FALLM[i] & 4) && Math.abs(l) > 5) c.pos.addScaledVector(SIDE[i], -Math.sign(l) * (Math.abs(l) - 5) * 3 * dt); } else c.jv = 0;
    // ダッシュ板・トランポリンの泡
    if (!c.air) for (const d of WASH.pads) { const k = (i - d.i) * SEG; if (k < -1 || k > d.len) continue; let e = latOf(c) - d.s; if (wmTube(i)) e -= Math.round(e / C) * C; if (Math.abs(e) > d.w || raceT < (c.padT || 0)) continue; c.padT = raceT + .7;
      if (d.k === 'awa') { c.air = true; c.airT = 0; c.vy = 13; c.pos.y += .1; d.sq = 1; if (c === player) { feelPop('ポヨーン！', '#e8f8ff'); audio.beep(280, .22, 'sine', .16); setTimeout(() => audio.beep(520, .16, 'sine', .12), 60); gpVibrate(.4, 80); } }
      else { c.boost = Math.max(c.boost, 1.1); if (c === player) { audio.beep(420, .22, 'sawtooth', .09); shake = Math.max(shake, .12); } } }
  }
}
function wmAlign(c, dt, mx, k) { const h0 = hdg(c.idx), r = Math.atan2(Math.sin(c.h - h0), Math.cos(c.h - h0)); if (Math.abs(r) < 1.7) c.h -= (r - Math.max(-mx, Math.min(mx, r))) * Math.min(1, dt * k); }
function wmHold(c, dt, mx) {   // 壁やホースの中：ハンドルを切り続けても後ろを向かず、ななめに回り続ける。はなすと前へ向く
  const h0 = hdg(c.idx), r = Math.atan2(Math.sin(c.h - h0), Math.cos(c.h - h0)), a = Math.abs(r); if (a > 2.4) return; const st = Math.abs(c.steerVis || 0);
  if (a > mx * .7) { c.h -= Math.sign(r) * Math.max(0, a - mx) + r * Math.min(1, dt * 1.6 * (a / mx - .7) / .3); if (st > .3 && c.v > 8 && c.v < 27) c.v += 14 * dt; } if (st < .2) c.h -= r * Math.min(1, dt * 1.5);
}
function wmCoins(put) {   // コイン：ホースの中は、らせんに並べる
  const M = WM.i, m = d => Math.round(d / SEG), n = Math.max(1, m(5)); let k = 0; for (let i = WM.t0 + m(60); i < WM.t1 - m(120); i += m(165), k++) for (let q = 0; q < 9; q++) { let s = (k % 2 ? -1 : 1) * q * 6.2; const C = 2 * Math.PI * WM.R; if (Math.abs(s) > C / 2) s -= Math.sign(s) * C; put(i + q * n, s); }
  const row = (i, f) => { for (let q = 0; q < 6; q++) put(Math.round(i) + q * n, f(q)); }; row(m(70), () => 5.4); row(m(190), q => -5 + q * 2); row(m(300), () => -5.6);
  row(M.wall0 + m(70), () => -7); row(M.wall0 + m(230), q => -6 + q * 2.2); row(M.wall0 + m(420), () => -7); row(M.wall1 + m(120), () => 5.5); row(M.wall1 + m(250), q => 5 - q * 2); row(M.wall1 + m(360), () => 5.6);
  row(M.sheet0 + m(70), () => -9); row(M.sheet0 + m(170), () => 9); row(M.sheet0 + m(270), () => -9);
}
