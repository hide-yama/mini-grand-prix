// ================= 町のどこでも乗れるもの：スケボーと自転車（1/1 ひでさん「新所沢でスケボーと自転車が乗れるようにして」） =================
// 乗り方は三本道のスケボーと同じ：近くでジャンプ＝乗る、止まってジャンプ＝おりる。走っている時のジャンプは、スケボーは跳ねる、自転車はベル。
// 鬼ごっこなど対戦の遊びの中（NET.on）では、いままでどおり三本道のスケボー2枚だけ。
// boards の並び：0,1＝三本道のスケボー 2,3＝家の前のスケボー 4＝たかひろのマウンテンバイク 5＝ひできの小さい自転車 6＝（新しいゲームだけ）x_picc.js。p.sk＝番号＋1
const RDV = {
  s: {top: 10.6, ac: 7.5, br: 13, w0: 4.2, w1: 2.5, off: .62, slow: 4, pts: [[0, .24]]},
  b: {top: 11.4, ac: 5.2, br: 12, w0: 3.0, w1: 2.1, off: .86, slow: 1.8, pts: [[.52, .2], [-.25, .24]], y: 1.1},
  c: {top: 16, ac: 6.5, br: 15, w0: 0, w1: 1.5, off: .8, slow: 1, pts: [[1.28, .86], [.43, .86], [-.43, .86], [-1.28, .86]], y: 1.7}};
const rdEv = (...a) => { if (typeof dayEv === 'function') dayEv(...a); }, rdSc = () => typeof DAY !== 'undefined' && DAY.sc;
const rdB = p => p.sk ? boards[p.sk - 1] : null, rdK = p => { const b = rdB(p); return b ? b.k : ''; }, rdDa = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function rdBoot() {   // skBoot の最後に呼ぶ。板は三本道と同じ作り方、自転車は n_bike.js の部品を動くように組む
  [['#3f8f55', '#f3e9cf'], ['#e0a21f', '#e8e4da']].forEach(c => skMake(c)); boards.forEach((b, i) => { b.k = 's'; });
  [['mtb', 0], ['kid', 1]].forEach(([kind, who]) => {
    const o = {}; for (const n of ['fr', 'st', 'w0', 'w1', 'cr', 'p0', 'p1', 'sd']) o[n] = new StS(); stBicycle(kind, 0, 0, 0, o); const q = o.g, L = [], M = n => { const m = new T.Mesh(o[n].geo(), ST.kmat); L.push(m); return m; }, piv = (par, x, y, ...n) => { const g = new T.Group(); g.position.set(x, y, 0); for (const e of n) { const m = M(e); m.position.set(-x, -y, 0); g.add(m); } par.add(g); return g; };
    const g = new T.Group(); g.rotation.order = 'YXZ'; g.add(M('fr')); const sd = M('sd'); g.add(sd); const w0 = piv(g, -q.wb / 2, q.r, 'w0'), cr = piv(g, q.cx, q.bb, 'cr'), pd = [[-1, 'p0'], [1, 'p1']].map(([s, n]) => piv(g, q.cx + Math.cos(q.ca) * q.cr * s, q.bb - Math.sin(q.ca) * q.cr * s, n)), st = piv(g, q.ax[0], q.ax[1], 'st'), w1 = piv(st, 0, 0, 'w1');
    { const m = w1.children[0]; m.position.set(-q.wb / 2, -q.r, 0); w1.position.set(q.wb / 2 - q.ax[0], q.r - q.ax[1], 0); }
    scene.add(g); boards.push({g, k: 'b', who, q, p: {w0, w1, cr, pd, st, sd, ax: new T.Vector3(q.ay[0], q.ay[1], 0).normalize()}, L, kd: kind, x: 0, y: 0, z: 0, a: 0, v: 0, on: -1, own: -1, i: boards.length, ph: 0, sp: 0, de: 0, ln: 1}); });
  Object.assign(AU, {bell() { for (const t of [0, .09, .2, .29]) { this.tone(2637, t, .5, .07, 'sine'); this.tone(3951, t, .3, .04, 'sine'); } }, horn() { for (const f of [415, 523]) { this.tone(f, 0, .32, .09, 'square'); } }});
  rdCarBoot();
}
function rdHome() {   // 家の前へもどす
  P.forEach(p => { p.ri = 0; }); const U = ST.uchi; [['s1', 2], ['s2', 3], ['mtb', 4], ['kid', 5]].forEach(([k, i]) => { const b = boards[i]; if (!b || !U || !U[k]) return; const [x, z, a] = U[k]; Object.assign(b, {x, z, y: stGr(x, z), a, v: 0, on: -1, own: -1, pt: 0}); }); rdCarHome();
}
const rdSave = () => boards.map(b => [b.x, b.y, b.z, b.a, b.own]), rdLoad = s => boards.forEach((b, i) => { if (s[i]) { [b.x, b.y, b.z, b.a] = s[i]; b.on = -1; b.v = 0; } });
function rdNear(p) {
  if (p.sk || p.cl || p.air || G.mg) return null; const i = P.indexOf(p); let b = null, d = 1; for (const o of boards) { if (o.on >= 0 || o.k === 'b' && o.who !== i || o.k === 'c' && !o.m) continue; if (Math.abs(o.y - p.y) > .9) continue; const dx = p.x - o.x, dz = p.z - o.z, s = Math.sin(o.a), c = Math.cos(o.a), u = Math.abs(dx * s + dz * c), v = Math.abs(dx * c - dz * s), l = o.k === 'c' ? u < 2.3 && v < 1.95 ? .5 : 9 : Math.hypot(dx, dz) / (o.k === 'b' ? 1.45 : 1.25); if (l < d) { d = l; b = o; } } return b;
}
function rdGet(p, b) {
  const i = P.indexOf(p), me = i === G.me; if (b.k === 'c' && !rdOpen(p)) return; b.on = b.own = i; p.sk = b.i + 1; p.skt = 0; p.x = b.x; p.z = b.z; p.vx = p.vz = p.vy = 0; p.air = 0; p.pu = 0; p.cl = 0; p.pt = 0; p.rv = 0; p.sv = b.k === 's' ? Math.max(1.6, Math.min(p.sp || 0, 7)) : 0;
  { const u = ST.uchi && ST.uchi[['', '', 's1', 's2', 'mtb', 'kid'][b.i]]; if (u && Math.hypot(u[0] - b.x, u[1] - b.z) < .5) { const [f, lx, d] = ST.home, h = hubHome(); [p.x, p.z] = stL(f, lx + .8, -d / 2 - 3.3); p.a = b.a = h[2]; p.y = stGr(p.x, p.z); if (me) G.yaw = h[2]; } }   // 家の前に止めてある物は、通路に出してから乗る（すぐ前が生けがきなので）
  if (b.k !== 's') { const X = p.x, Z = p.z; let a = b.a; const r = b.k === 'c' ? 3.4 : 1.3, f = s => stHit(X + Math.sin(a) * r * s, Z + Math.cos(a) * r * s, .35); if (b.k === 'b' && f(1) && !f(-1)) a += Math.PI; p.a = a; if (me && b.k === 'c') G.yaw = a; }
  if (!me) return; IN.jump = 0; if (b.k === 's') { if (skOn(p.x, p.z)) rdEv('skate', 2, 1.6); AU.hiss(900, .10, .22, .8); if (!G.ss) { G.ss = 1; say('スケボーに乗った！', 'ジャンプで跳ねる。止まってジャンプすると、おりる。', 4); } }
  else if (b.k === 'b') { rdEv('bike', 2, 2.2); AU.bell(); if (!G.sbk) { G.sbk = 1; say('自転車に乗った！', '走っている時のジャンプは、ベル。止まってジャンプすると、おりる。', 4.5); } } else rdCarOn(p, b);
}
function rdOff(p, v) {   // おりる。自転車と車は、あいている側へ
  const b = rdB(p); p.sk = 0; p.pt = 0; if (!b) return; b.on = -1; b.v = b.k === 's' ? v || 0 : 0; b.a = p.a; p.sv = 0; p.vx = p.vz = 0; if (b.k === 's') return; const r = b.k === 'c' ? 1.35 : .58; if (b.k === 'c' && P.indexOf(p) === G.me) rdCarOff(b);
  for (const [s, u] of [[b.k === 'c' ? -1 : 1, 0], [b.k === 'c' ? 1 : -1, 0], [0, -1], [0, 1]]) { const k = u ? (b.k === 'c' ? 2.5 : 1.1) : r, x = b.x + Math.cos(b.a) * s * r + Math.sin(b.a) * u * k, z = b.z - Math.sin(b.a) * s * r + Math.cos(b.a) * u * k; if (!stHit(x, z, .26) && Math.abs(floorAt(x, z, b.y)[0] - b.y) < .6) { p.x = x; p.z = z; p.y = floorAt(x, z, b.y)[0]; break; } }
}
// 道・舗装・床の上なら 1、土や芝の上は遅くなる
function rdGrip(x, z, off) { if (stRoad(x, z)[0] < .25 || ST.sanbonAt && skRoad(x, z)[3] < 2.5) return 1; const g = stGm(x, z); return g[2] > .5 ? 1 : floorAt(x, z, stGr(x, z) + .3)[1] ? 1 : off; }
const rdKid = {id: '', H: 1.3}, rdPt = {x: 0, y: 0, z: 0};
function rdMove(k, p, mx, mz, jump, dt) {   // 乗っていれば動かして 1 を返す
  const i = P.indexOf(p), me = i === G.me; if (!p.sk) { const b = jump ? rdNear(p) : null; if (!b) return 0; rdGet(p, b); if (me) IN.jump = 0; return p.sk ? 1 : 0; }
  const b = rdB(p), V = RDV[b.k], car = b.k === 'c'; p.skt = (p.skt || 0) + dt; let v = p.sv || 0, on = 0; const L = Math.min(1, Math.hypot(mx, mz)); p.grt = (p.grt || 0) - dt; if (p.grt <= 0) { p.grt = .15; p.grp = rdGrip(p.x, p.z, V.off); } const slow = beroSlow(p), T1 = V.top * (b.k === 'b' ? (i ? .94 : 1) * (me && G.rd ? 1.2 : 1) : 1) * (p.grp || 1) * slow; b.br = 0;
  if (L > .15) { let d = rdDa(Math.atan2(mx, mz), p.a);
    if (car && (p.rv ? Math.abs(d) > 1.5 : Math.abs(d) > 2.2 && v < .8)) {   // 車は、うしろへたおすとバック
      p.rv = 1; d = rdDa(d, Math.PI); v = Math.max(-4.5 * L, v - 5 * dt); p.tn = Math.max(-1, Math.min(1, -d * 1.6)); const w = Math.min(V.w1, Math.abs(v) / 4.4) * dt; if (!p.air) p.a += Math.max(-w, Math.min(w, d)); }
    else if (Math.abs(d) > 2.1) { v = Math.max(0, v - V.br * dt); b.br = 1; if (v < .6 && !car) p.a += Math.sign(d) * Math.min(Math.abs(d), (b.k === 's' ? 7 : 3.6) * dt); p.tn = 0; p.rv = 0; }
    else { if (p.rv) { p.rv = 0; } const w = car ? Math.min(V.w1, Math.abs(v) / 4.4) : v < 2 ? V.w0 : V.w1 + (V.w0 - V.w1) * Math.max(0, 1 - v / 7), q = Math.max(-w * dt, Math.min(w * dt, d * Math.min(1, dt * 7))); if (!p.air) p.a += q; p.tn = Math.max(-1, Math.min(1, d * (car ? 1.6 : 1.3))); if (!p.air) { const t = T1 * L * (1 - (car ? .35 : .18) * Math.min(1, Math.abs(d))); if (v < t) { v = Math.min(t, v + (v < 0 ? V.br : V.ac * (1 - .72 * v / V.top)) * dt); on = 1; } else v -= (car ? 3.5 : 1.8) * dt; } }
  } else { p.rv = 0; const f = (b.k === 's' ? .55 + v * .1 : car ? 1.6 + Math.abs(v) * .16 : 1.5 + v * .2) * dt; v = Math.abs(v) < f ? 0 : v - Math.sign(v) * f; p.tn = 0; }
  p.pu = on && L > .3 && (b.k !== 's' || v < V.top * .93) ? 1 : 0;
  if (jump && !p.air && p.skt > .25) { if (Math.abs(v) < 1.1) { if (me) { IN.jump = 0; AU.bag(); } rdOff(p, 0); p.sp = 0; return 1; } if (b.k === 's') { p.air = 1; p.vy = 3.7; p.y += .02; if (me) { IN.jump = 0; AU.hiss(1900, .06, .4, 1); AU.tone(190, 0, .07, .2, 'square'); } } else if (me) { IN.jump = 0; if (car) AU.horn(); else AU.bell(); } }
  // 進む。前・うしろの点をそれぞれ、かべから押し出す
  const X = p.x, Z = p.z, n = Math.ceil(Math.abs(v) * dt / .12) || 1, S = STD.box, dy = car ? -.17 : 0; let hit = 0;
  for (let j = 0; j < n; j++) { const x0 = p.x, z0 = p.z, a0 = p.a; p.x += Math.sin(p.a) * v * dt / n; p.z += Math.cos(p.a) * v * dt / n; const sn = Math.sin(p.a), cs = Math.cos(p.a); for (const [o, r] of V.pts) { const x = rdPt.x = p.x + sn * o, z = rdPt.z = p.z + cs * o; rdPt.y = p.y + dy; if (push(b.k === 's' ? k : rdKid, rdPt, r) | (car ? 0 : rdBump(rdPt))) { hit = 1; const ex = rdPt.x - x, ez = rdPt.z - z; p.x += ex; p.z += ez; if (o) p.a += Math.max(-.05, Math.min(.05, (ex * cs - ez * sn) / o * .45)); } }
    if (b.k !== 's' || !p.air) { const e = V.pts[0][0] * Math.sign(v || 1), f = Math.min(floorAt(p.x + sn * e, p.z + cs * e, p.y)[0], floorAt(p.x, p.z, p.y)[0]); if (p.y - f > 1.25) { p.x = x0; p.z = z0; p.a = a0; v = 0; hit = 1; break; } } }   // 堀や高い所のふちでは止まる
  p.x = Math.max(S[0] + 14, Math.min(48, p.x)); p.z = Math.max(-541, Math.min(S[3] - 10, p.z)); if (hit && dt > 0) { const g = Math.hypot(p.x - X, p.z - Z) / dt; if (car && me && Math.abs(v) - g > 3 && !(p.bm > 0)) { AU.hiss(300, .18, .5, .7); G.shk = .2; p.bm = .6; } v = Math.sign(v) * Math.min(Math.abs(v), g); } p.bm = Math.max(0, (p.bm || 0) - dt);
  const F = floorAt(p.x, p.z, p.y + dy)[0]; if (p.air) { p.vy -= 13.5 * dt; p.y += p.vy * dt; if (p.y <= F && p.vy <= 0) { p.y = F; p.vy = 0; p.air = 0; p.land = .5; if (me) { AU.hiss(700, .10, .5, .8); AU.tone(130, 0, .08, .2, 'square'); } } }
  else if (p.y - F > .42) { p.air = 1; p.vy = 0; } else { const up = F - (p.fl === undefined ? F : p.fl); if (up > .07 && dt > 0) { v *= 1 - Math.min(.6, up * V.slow); if (me) AU.hiss(500, .07, .3, .8); } p.y += (F - p.y) * Math.min(1, dt * (car ? 14 : 22));
    const s = (stGr0(p.x + Math.sin(p.a) * 1.5, p.z + Math.cos(p.a) * 1.5) - stGr0(p.x - Math.sin(p.a) * 1.5, p.z - Math.cos(p.a) * 1.5)) / 3; if (Math.abs(v) > .4) v -= Math.max(-.2, Math.min(.2, s)) * 5.5 * dt; }   // 坂：下りは楽、上りは少しきつい
  p.fl = F; v = Math.min(v, V.top * 1.2); { const e = b.k === 'c' ? 1.28 : .5, h = o => floorAt(p.x + Math.sin(p.a) * o, p.z + Math.cos(p.a) * o, p.y + dy)[0]; const s = p.air ? p.pt || 0 : Math.max(-.35, Math.min(.35, Math.atan2(h(e) - h(-e), e * 2))); p.pt = (p.pt || 0) + (s - (p.pt || 0)) * (1 - Math.exp(-dt * 10)); }
  p.sv = v; p.vx = Math.sin(p.a) * v; p.vz = Math.cos(p.a) * v; p.sp = Math.abs(v);
  if (me) { if (b.k !== 's' && G.cam <= 0 && v > 1.2 && !p.rv) G.yaw += rdDa(p.a, G.yaw) * (1 - Math.exp(-dt * (car ? 1.7 : .9) * Math.min(1, v / 5)));
    if (!p.air && p.sp > .5) { p.rl = (p.rl || 0) - dt; if (b.k === 's') { if (p.rl <= 0) { p.rl = .07; AU.hiss(260 + v * 34, .13, .035 + v * .016, .6); } p.jt = (p.jt || 0) + v * dt; if (p.jt > 4 && skOn(p.x, p.z)) { p.jt = 0; AU.hiss(1300, .04, .22, 1.2); } } else if (b.k === 'b' && p.rl <= 0) { if (p.pu) { p.rl = .12; AU.hiss(420 + v * 20, .1, .02 + v * .004, .7); } else { p.rl = Math.max(.035, .42 / (v + 1)); AU.hiss(4200, .012, .07, 4); } } } }   // 自転車：こぐのをやめると、チチチチ
  return 1;
}
function rdTick(dt) {   // 堀に落ちた時・遊びが始まった時は、おりる
  if (NET.on || G.mg || MU.s >= 2 || rdSc()) P.forEach(p => { p.ri = 0; });
  P.forEach((p, i) => { const b = rdB(p); if (!b || NET.on) return; if (i === G.me && G.wet > 0) { rdOff(p, 0); p.x = b.x; p.z = b.z; if (G.safe) { [b.x, b.z, b.y] = G.safe; } } else if (G.mg || rdSc() || MU.s >= 2) { rdOff(p, 0); } else if (i === G.me) MU.ok = Math.max(MU.ok || 0, G.t + .5); });
}
function rdPose(b, dt) {   // 自転車の見た目。b.x,y,z,a は skTick で決まっている
  const p = b.on >= 0 ? P[b.on] : null, Q = b.p, r = b.q.r, v = p ? (p.sv !== undefined && b.on === G.me ? p.sv : p.sp || 0) : 0, t = p ? Math.max(-1, Math.min(1, p.tn || 0)) : 0; const e = 1 - Math.exp(-dt * 9); b.sp += v * dt / r; if (p && (p.pu || b.on !== G.me && v > 1)) b.ph += Math.min(v, 9) * dt / r / 2.1; const park = p ? 0 : 1; b.de += ((p ? t * .5 / (1 + v * .16) : .22) - b.de) * e; b.ft = (b.ft || 0) + ((p && Math.abs(v) < .5 ? 1 : 0) - (b.ft || 0)) * e;
  b.ln += ((park ? BKC[b.kd].lean : -t * .24 * Math.min(1, v / 6) - b.ft * .09) - b.ln) * e; Q.sd.visible = !!park; Q.w0.rotation.z = Q.w1.rotation.z = -b.sp; Q.cr.rotation.z = -b.ph; Q.pd.forEach((g, j) => { const s = j ? 1 : -1, h = b.q.ca + b.ph; g.position.set(b.q.cx + Math.cos(h) * b.q.cr * s, b.q.bb - Math.sin(h) * b.q.cr * s, 0); }); Q.st.quaternion.setFromAxisAngle(Q.ax, b.de); b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(b.ln, b.a - Math.PI / 2, p ? p.pt || 0 : b.pt || 0); if (p) b.pt = p.pt;
  const m = p ? rdMat(b.on) : ST.kmat; if (b.L[0].material !== m) for (const q of b.L) q.material = m;
}
const rdMat = i => { let m = null; kids[i].traverse(o => { if (!m && o.isMesh) m = o.material; }); return m || ST.kmat; };
// 2つの関節で手足を目あての点へのばす。D＝付け根から見た目あて（下がマイナス y）、s＝1 ひざ（前へ出る）・−1 ひじ
function rdLimb(u, l, A, B, x, y, z, s) {
  const d = Math.min(Math.hypot(x, y, z), (A + B) * .995), c = Math.max(-1, Math.min(1, (d * d - A * A - B * B) / (2 * A * B))), q = Math.acos(c) * s, ly = A + B * c, lz = -B * Math.sin(q), zt = Math.asin(Math.max(-.95, Math.min(.95, x / (ly || .01)))), y1 = -ly * Math.cos(zt), th = Math.atan2(z, y) - Math.atan2(lz, y1); u.rotation.set(Math.atan2(Math.sin(th), Math.cos(th)), 0, zt); l.rotation.set(q, 0, 0); return u.rotation.x + q;
}
function rdArms(u, hy, hz, tau, grip) {   // grip＝[x（左がプラス）, y, z（前）] を左・右。体を前へ tau たおす
  const k = u.k, A = k.tor * .5, B = A * .9 + .046 * k.H / 1.4, c = Math.cos(tau), s = Math.sin(tau), sx = k.sh * 1.62 * .5 + .032; [[u.aL, 1], [u.aR, -1]].forEach(([a, q], j) => { const g = grip[j], y = g[1] - hy - u.tor.position.y, z = g[2] - hz; rdLimb(a[0], a[1], A, B, g[0] - q * sx, y * c + z * s - k.tor * .9, -y * s + z * c, -1); });
}
const rdLean = (u, hy, hz, g, t0) => { const k = u.k, R = (k.tor * .95 + .046 * k.H / 1.4) * .9, sx = k.sh * 1.62 * .5 + .032; for (let t = t0; t < 1.15; t += .05) { const y = hy + u.tor.position.y + Math.cos(t) * k.tor * .9, z = hz + Math.sin(t) * k.tor * .9; if (Math.hypot(Math.abs(g[0]) - sx, g[1] - y, g[2] - z) < R) return t; } return 1.15; };
function rdKids(o, dt, p, i) {   // stPose・stSkate のあとに上書き
  const u = o.userData, b = p.sk ? boards[p.sk - 1] : p.ri ? boards.find(b => b.k === 'c') : null, kd = b ? b.k : ''; if (kd !== 'b' && kd !== 'c') { if (u.rd) { u.rd = 0; u.hip.position.z = 0; u.bag.visible = u.fuk.visible = true; u.hip.rotation.set(0, 0, 0); u.tor.rotation.set(0, 0, 0); for (const l of [u.lL, u.lR, u.aL, u.aR]) for (const g of l) g.rotation.set(0, 0, 0); } return; }
  const k = u.k, Lt = k.leg * .48, Ls = k.leg * .52 - .05, tw = k.sh * 1.62; u.rd = 1; u.tor.rotation.y = u.tor.rotation.z = 0; u.hip.rotation.set(0, 0, 0); if (kd === 'c') { rdSeat(o, u, p, b, i); return; }
  const q = b.q, f = b.ft || 0, hy = q.seat[1] + .02 + k.tor * .21 - .012 - f * (k.worn ? .15 : .09), hz = q.seat[0] + f * .15, d = b.de, c = Math.cos(d), s = Math.sin(d), x0 = q.ax[0] + (q.grip[1] - q.ax[1]) * q.ay[0] / q.ay[1], gr = m => { const gx = q.grip[0] - x0, gz = q.grip[2] * m; return [-(-gx * s + gz * c), q.grip[1], x0 + gx * c + gz * s]; }, G2 = [gr(-1), gr(1)], tau = u.tau = (u.tau || .4) + (Math.max(rdLean(u, hy, hz, G2[0], .2), rdLean(u, hy, hz, G2[1], .2)) - (u.tau || .4)) * Math.min(1, dt * 8);
  o.rotation.set(-(p.pt || 0), p.a, -b.ln * 1); u.hip.position.set(0, hy, hz); u.tor.rotation.x = tau; u.head.rotation.set(-tau * .85, p.tn * .25, 0); u.bag.position.y = 0; u.bag.rotation.x = 0; u.fuk.rotation.set(-tau * .8, 0, 0);
  for (const [l, m] of [[u.lL, -1], [u.lR, 1]]) { const h = q.ca + b.ph; let x = -m * .112, y = q.bb - Math.sin(h) * q.cr * m + .062, z = q.cx + Math.cos(h) * q.cr * m - .045; if (m < 0 && f > .01) { x += (.24 - x) * f; y += (.07 - y) * f; z += (hz + .05 - z) * f; } const t = rdLimb(l[0], l[1], Lt, Ls, x - -m * tw * .27, y - hy + .02, z - hz, 1); l[2].rotation.set(-t + .08, 0, 0); }
  rdArms(u, hy, hz, tau, G2);
}
// 車は x_picc.js（新しいゲームだけ）が上書きする
let rdCarBoot = () => {}, rdCarHome = () => {}, rdOpen = () => 0, rdCarOn = () => {}, rdCarOff = () => {}, rdSeat = () => {}, rdCarTick = () => {}, rdUse = () => 0, rdBump = () => 0;
