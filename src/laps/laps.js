// ================= 🌇 周ごとに変わる情景（海沿いのほかの、ふつうのコース） =================
// 1周ごとに空・光・天気がかわる：昼→夕焼け→ナイトレース、晴れ→夕立→虹、昼→吹雪→ナイター、夜→雨→夜明け など。
// コースごとの予定は PLAN、見た目の値は LOOK。自分の走った距離 LAPV.p（0〜3周）で決まり、gfx.js と同じ値（SCN.U）を書きかえる。
// 直すときは src/laps/laps.js を直して python3 src/laps/inject.py（index.html の gfx の後ろに入る）。確かめるときは LAPV.force = 0〜3。
(() => {
'use strict';
const {V3, mix, ss, clamp, box, geoOf, lightMap, buildFw, tickFw, FW, boom} = SCN.kit, U = SCN.U;
// ---- 見た目の値：z/m/h＝空の上・中・下、ev＝夕日のまわり、cl/cd＝雲、s＝日の光、f＝かすみ[色,濃さ]、cv＝雲の量、amb＝焼きこみの明るさ、dusk/night/shad/lamp＝0〜1、el＝太陽の高さ、rain/snow/stars/bow＝0〜1、day＝夜のコースに足す空の光 ----
const LOOK = {
  eve: {z: [.055, .105, .32], m: [.40, .24, .36], h: [.98, .42, .20], ev: [1.15, .42, .10], cl: [1.9, .78, .40], cd: [.40, .25, .34], cv: .02, s: [3.0, 1.35, .48], f: [.62, .37, .32, .9], glow: [1.45, .85, .50], amb: [1.12, .74, .60], dusk: .55, night: 0, shad: .7, lamp: .25, win: .5, sc: [1, .62, .34], si: 2.3, hc: [.66, .52, .70], hi: .62, leaf: [.85, 1.25], el: .16},
  blue: {z: [.010, .022, .10], m: [.055, .065, .20], h: [.27, .14, .22], ev: [.42, .13, .07], cl: [.20, .13, .21], cd: [.045, .045, .11], cv: .0, s: [0, 0, 0], f: [.085, .075, .16, 1], glow: [0, 0, 0], amb: [.42, .40, .66], dusk: 1, night: .12, shad: 0, lamp: 1, win: 1, sc: [.6, .7, 1], si: 0, hc: [.40, .42, .80], hi: .46, leaf: [.5, 1.2], el: -.05},
  night: {z: [.003, .006, .022], m: [.010, .018, .052], h: [.030, .042, .092], ev: [0, 0, 0], cl: [.045, .055, .10], cd: [.008, .012, .028], cv: -.02, s: [.10, .13, .20], f: [.018, .027, .060, .95], glow: [.11, .15, .23], amb: [.17, .22, .42], dusk: 1, night: 1, shad: .6, lamp: 1, win: 1, sc: [.55, .68, 1], si: .24, hc: [.34, .42, .85], hi: .30, leaf: [1, 1.1], el: .42, moon: 1},
  storm: {z: [.075, .105, .145], m: [.14, .18, .22], h: [.25, .30, .33], ev: [0, 0, 0], cl: [.34, .39, .44], cd: [.10, .13, .17], cv: .20, s: [0, 0, 0], f: [.20, .245, .28, 2.3], glow: [.05, .06, .07], amb: [.62, .72, .84], dusk: .85, night: 0, shad: 0, lamp: .7, win: 1, sc: [.8, .9, 1], si: .25, hc: [.60, .72, .90], hi: .75, leaf: [.3, 1.1], rain: 1, wet: 1},
  bow: {z: [.07, .20, .56], m: [.30, .46, .80], h: [.96, .84, .70], ev: [.42, .24, .07], cl: [1.9, 1.6, 1.25], cd: [.50, .54, .68], cv: .03, s: [3.0, 2.2, 1.3], f: [.70, .70, .72, .8], glow: [1.25, 1.35, 1.7], amb: [1, 1, 1], dusk: 0, night: 0, shad: 1, lamp: 0, win: 0, sc: [1, .88, .68], si: 2.8, hi: .8, wet: .75, bow: 1},
  bliz: {z: [.34, .39, .47], m: [.46, .52, .60], h: [.58, .64, .72], ev: [0, 0, 0], cl: [.72, .77, .84], cd: [.38, .43, .51], cv: .24, s: [0, 0, 0], f: [.50, .56, .64, 5.2], glow: [.1, .1, .12], amb: [1.05, 1.16, 1.34], dusk: .75, night: 0, shad: 0, lamp: .6, win: 1, sc: [.9, .95, 1], si: .5, hc: [.72, .82, 1], hi: .9, leaf: [.4, 1.3], snow: 1},
  aurora: {},
  // もともと夜のコース（焼きこみが夜）
  rainN: {cv: .16, cl: [.075, .085, .13], cd: [.022, .026, .05], h: [.075, .080, .16], f: [.040, .046, .095, 1.9], rain: 1, wet: 1.25, night: .25},
  dawn: {z: [.035, .075, .26], m: [.30, .22, .38], h: [1.05, .50, .26], ev: [1.25, .52, .16], cl: [1.5, .66, .42], cd: [.20, .15, .28], cv: .03, s: [2.2, 1.0, .40], f: [.42, .27, .30, .95], glow: [1.1, .72, .52], night: 0, day: [.34, .27, .36], sc: [1, .66, .42], si: 1.6, hc: [.66, .56, .82], hi: .8, el: .05, wet: .7, low: 1},
  magic: {z: [.016, .010, .075], m: [.075, .030, .19], h: [.27, .10, .36], ev: [0, 0, 0], cl: [.24, .10, .30], cd: [.035, .018, .08], f: [.075, .040, .17, 1.0], day: [.030, .020, .055], twk: 1, night: 1},
  parade: {z: [.006, .008, .045], m: [.030, .030, .13], h: [.16, .10, .27], f: [.050, .038, .13, .95], day: [.02, .018, .045], twk: .5, night: 1}
};
LOOK.aurora = Object.assign({}, LOOK.night, {amb: [.24, .32, .50], z: [.004, .012, .030], m: [.010, .030, .058], h: [.030, .060, .098], cv: -.12, aur: 1, f: [.030, .050, .090, .9], snow: .16});
// ---- 予定 [周, 見た目]。0＝1周目のスタート、3＝ゴール。lamps＝街灯の形、fw＝最終周の花火 ----
const GO = [[0, 0], [.55, 0], [.98, 'eve'], [1.42, 'eve'], [1.86, 'blue'], [2.08, 'night'], [3, 'night']];
const WARM = [2.5, 1.42, .62], COOL = [1.9, 2.05, 2.3], SODIUM = [2.7, 1.25, .38];
const PLAN = {
  forest: {t: GO, lamps: {kind: 'flood', step: 44, col: [2.3, 2.2, 1.95], r: 13, k: 1.15}, fw: 1, say: ['', '🌇 2周目：夕焼けの森', '🎆 ファイナル：ナイトレース！']},
  pass: {t: GO, lamps: {kind: 'up', step: 26, col: [2.9, 1.45, .50], r: 13, k: 1.4, g: 2.6}, say: ['', '🌇 2周目：夕日のもみじ', '🍁 ファイナル：もみじのライトアップ']},
  town: {t: GO, lamps: {kind: 'chochin', step: 30, col: WARM, r: 9.5, k: 1}, fw: 1, say: ['', '🌇 2周目：帰り道の夕焼け', '🏮 ファイナル：夏まつりの夜']},
  air: {t: GO, lamps: {kind: 'post', step: 36, col: COOL, r: 9.5, k: .9}, say: ['', '🌇 2周目：夕焼けの滑走路', '🌃 ファイナル：夜の便']},
  onsen: {t: [[0, 0], [.5, 0], [.95, 'eve'], [1.3, 'eve'], [1.7, 'blue'], [2.05, Object.assign({}, LOOK.night, {snow: .35, amb: [.20, .24, .44]})], [3, Object.assign({}, LOOK.night, {snow: .45, amb: [.20, .24, .44]})]], lamps: {kind: 'andon', step: 26, col: [2.8, 1.35, .48], r: 8.5, k: 1.1}, say: ['', '🌇 2周目：日がくれてきた', '❄ ファイナル：雪のちらつく夜の温泉街']},
  dam: {t: [[0, 0], [.62, 0], [.95, 'storm'], [1.72, 'storm'], [2.06, 'bow'], [3, 'bow']], lamps: {kind: 'post', step: 40, col: WARM, r: 9, k: .8}, thunder: 1, say: ['', '⛈ 2周目：夕立だ！', '🌈 ファイナル：雨あがりの虹']},
  snow: {t: [[0, 0], [.6, 0], [.96, 'bliz'], [1.62, 'bliz'], [2.04, 'aurora'], [3, 'aurora']], lamps: {kind: 'flood', step: 40, col: COOL, r: 13, k: 1}, say: ['', '🌨 2周目：吹雪！', '🌌 ファイナル：オーロラのナイター']},
  factory: {t: GO, lamps: {kind: 'post', step: 34, col: SODIUM, r: 9.5, k: 1}, say: ['', '🌇 2周目：夕方のシフト', '🏭 ファイナル：工場夜景']},
  night: {t: [[0, 0], [.7, 0], [.98, 'rainN'], [1.75, 'rainN'], [2.1, {night: .8, wet: .9, day: [.02, .025, .06], h: [.13, .09, .17], f: [.045, .043, .10, 1.1]}], [2.75, 'dawn'], [3, 'dawn']], say: ['', '🌧 2周目：雨のハイウェイ', '🌅 ファイナル：夜明けまで走れ！']},
  park: {t: [[0, 0], [.7, 0], [1.0, 'magic'], [1.75, 'magic'], [2.05, 'parade'], [3, 'parade']], fw: 2, say: ['', '✨ 2周目：魔法の粉がふってきた', '🎆 ファイナル：花火のパレード！']}
};
const LAPV = window.LAPV = {p: 0, on: false, plan: null, PLAN, LOOK};
let S = null;

// ---- 1周目の見た目＝gfx.js の THEMES の値 ----
function baseLook(def) {
  const K = GFX.THEMES[def.id], n = !!K.night; return {z: K.z, m: K.m, h: K.h, ev: [0, 0, 0], cl: K.cl, cd: K.cd, cv: K.cv, s: K.s, f: K.f, glow: K.glow, amb: [1, 1, 1], dusk: 0, night: n ? 1 : 0, shad: n ? .4 : 1, lamp: 0, win: 0, sc: K.sc, si: K.si, hc: K.hc, hi: K.hi, leaf: K.leaf, wet: K.wet, rain: 0, snow: 0, bow: 0, aur: 0, twk: 0, low: 0, day: [0, 0, 0], el: null, moon: n ? 1 : 0};
}
const lerpLook = (a, b, t) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], t)) : typeof a[k] === 'number' && typeof b[k] === 'number' ? mix(a[k], b[k], t) : t < .5 ? a[k] : b[k]; return o; };

// ---- 街灯の場所：道ぞいに左右こうたい。ほかの道・トンネル・屋根の下はよける ----
function covered(def) {   // 屋根のある区間（雨や雪を降らせない・街灯を立てない）
  const ex = STAGE.ex || {}, L = []; if (def.tunnel) L.push([def.tunnel[0] * N, def.tunnel[1] * N]); if (ex.shed) L.push(ex.shed); return L.map(([a, b]) => [Math.floor(a), Math.ceil(b)]);
}
function spots(def, W) {
  const L = [], step = Math.max(6, Math.round(W.step / SEG)), cov = S.cov; let sd = 1; const hall = STAGE.ex && STAGE.ex.hall;
  for (let i = 8; i < N - 5; i += step) {
    if (cov.some(([a, b]) => i > a - 5 && i < b + 5)) continue; sd = -sd; if (hall && P[i].x > hall[0] - 3 && P[i].x < hall[1] + 3 && P[i].z > hall[2] - 4 && P[i].z < hall[3] + 4) continue;
    for (const s of [sd, -sd]) { const rw = RUNW[i * 2 + (s < 0 ? 0 : 1)], fl = FALLM[i] & (s < 0 ? 1 : 2), off = HALF + (rw && !fl ? Math.min(rw, 8) + .6 : 1.5), p = P[i].clone().addScaledVector(SIDE[i], s * off); let ok = true;
      for (let q = 0; q < N && ok; q += 2) if (Math.abs(((q - i + N * 1.5) % N) - N / 2) > 10 && Math.hypot(P[q].x - p.x, P[q].z - p.z) < HALF + 2.4 && Math.abs(P[q].y - p.y) < 12) ok = false;
      if (ok && SC) for (const q of SC.p) if (Math.hypot(q.x - p.x, q.z - p.z) < 7.5) { ok = false; break; }
      if (ok) { L.push({x: p.x, y: P[i].y, z: p.z, dx: -SIDE[i].x * s, dz: -SIDE[i].z * s, off, i, s}); break; } }
  }
  return L;
}
function buildLamps(def, W, add) {
  const L = spots(def, W), more = [], post = {p: [], n: []}, bulb = {p: [], n: []}, glow = [], pool = [], puv = [], pidx = [], paper = {p: [], n: []};
  for (const l of L) { const yaw = Math.atan2(l.dx, l.dz), K = W.kind; let hy = l.y + 6.1, ax = 2, reach = 2.6;
    if (K === 'flood') { hy = l.y + 9.4; ax = .9; reach = 5; box(post, l.x, l.y + 3.6, l.z, .20, 11.4, .20, yaw); box(post, l.x + l.dx * .4, hy, l.z + l.dz * .4, 2.5, .16, .16, yaw); for (const k of [-.85, 0, .85]) { const cx = l.x + l.dx * .55 + l.dz * k, cz = l.z + l.dz * .55 - l.dx * k; box(post, cx, hy + .1, cz, .74, .62, .30, yaw); box(bulb, cx + l.dx * .17, hy + .08, cz + l.dz * .17, .62, .50, .04, yaw); } }
    else if (K === 'up') { hy = l.y + .55; ax = 0; reach = 1.2; box(post, l.x, l.y + .15, l.z, .42, .5, .34, yaw); box(bulb, l.x, hy - .1, l.z, .34, .10, .26, yaw); }   // 足もとからの照明
    else if (K === 'andon') { hy = l.y + .75; ax = 0; reach = 1.6; box(post, l.x, l.y - .1, l.z, .5, .7, .5, yaw); box(post, l.x, l.y + 1.28, l.z, .62, .10, .62, yaw); box(bulb, l.x, l.y + .74, l.z, .42, .95, .42, yaw); }   // 行灯
    else { box(post, l.x, l.y + 2.2, l.z, .16, 8, .16, yaw); box(post, l.x, l.y + .1, l.z, .36, 1, .36, yaw); box(post, l.x + l.dx, hy + .12, l.z + l.dz, .1, .1, 2.2, yaw); box(post, l.x + l.dx * 2, hy + .1, l.z + l.dz * 2, .42, .12, .8, yaw); box(bulb, l.x + l.dx * 2, hy, l.z + l.dz * 2, .34, .1, .66, yaw); }
    glow.push(l.x + l.dx * ax, hy - .1, l.z + l.dz * ax); more.push([l.x + l.dx * reach, l.y, l.z + l.dz * reach, W.r, W.k]);
    const b = pool.length / 3, px = l.x + l.dx * 3.4, pz = l.z + l.dz * 3.4; for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pool.push(px + u * 8, l.y + .07, pz + w * 8); puv.push(u * .5 + .5, w * .5 + .5); } pidx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  for (const [a, b] of S.cov) for (let i = a; i <= b; i += Math.max(2, Math.round(12 / SEG))) { const p = P[i % N]; more.push([p.x, p.y, p.z, 9, .9]); }   // トンネルの中は明るく
  const ex = STAGE.ex || {}; for (const q of ex.lanterns || []) more.push([q[0], Math.max(0, q[1] - 2.4), q[2], 4.2, .5]); if (ex.hall) for (const q of ex.hall_lamps || []) more.push([q[0], 0, q[2], 10, .55]);
  lightMap([], more); U.uLc.value.set(...W.col.map(v => v * (W.g || 1.6)));
  add(new T.Mesh(geoOf(post), new T.MeshStandardMaterial({color: W.kind === 'flood' ? 0x7d8388 : W.kind === 'andon' ? 0x3a2416 : 0x15191c, roughness: .55, metalness: .3}))).name = 'LapPost';
  S.bulbM = new T.MeshBasicMaterial({color: 0x404040}); S.bulbM.userData.glow = 1; add(new T.Mesh(geoOf(bulb), S.bulbM)).name = 'LapBulb'; const m = Math.max(...W.col); S.bc = W.col.map(v => v / m);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(glow, 3)); const gm = new T.PointsMaterial({size: W.kind === 'flood' ? 5.5 : 3.2, map: glowTex, color: new T.Color(...S.bc), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false}); S.glow = add(new T.Points(g, gm)); S.glow.visible = false; S.glow.renderOrder = 4;
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pool, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(puv, 2)); pg.setIndex(pidx); S.pool = add(new T.Mesh(pg, new T.MeshBasicMaterial({map: poolTex, color: new T.Color(...S.bc), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide}))); S.pool.visible = false;
  if (W.kind === 'chochin') lanterns(L, add);
}
// 道の上にわたした提灯（夏まつり）：昼は紙の色、夜は中から光る
function lanterns(L, add) {
  const im = [], wire = [], n = Math.round(46 / SEG);
  for (let i = 10; i < N * .62; i += n) { if (S.cov.some(([a, b]) => i > a - 4 && i < b + 4) || CURV[i] > .3) continue; let clear = true; for (let q = 0; q < N; q += 2) if (Math.abs(((q - i + N * 1.5) % N) - N / 2) > 12 && Math.hypot(P[q].x - P[i].x, P[q].z - P[i].z) < 16) { clear = false; break; } if (!clear) continue;
    let pv = null; for (let k = -6; k <= 6; k++) { const o = k / 6 * (HALF + 1.6), y = P[i].y + 6.5 + (k / 6) ** 2 * 1.1, v = V3(P[i].x + SIDE[i].x * o, y, P[i].z + SIDE[i].z * o); if (pv) wire.push(pv, v); pv = v; if (Math.abs(k) < 6) im.push([v.x, v.y - .5, v.z, k]); }
    for (const s of [-1, 1]) { const a = V3(P[i].x + SIDE[i].x * s * (HALF + 1.6), P[i].y, P[i].z + SIDE[i].z * s * (HALF + 1.6)); for (const e of [-.05, .05]) wire.push(V3(a.x + e, a.y - .5, a.z), V3(a.x + e, a.y + 7.7, a.z)); } }
  if (!im.length) return; const g = new T.SphereGeometry(.42, 10, 8); g.scale(.92, 1.05, .92); const m = S.paper = new T.MeshBasicMaterial({color: 0xffffff}); m.userData.glow = 1; const o = new T.InstancedMesh(g, m, im.length), M = new T.Matrix4(), c = new T.Color(); im.forEach((q, k) => { M.makeTranslation(q[0], q[1], q[2]); o.setMatrixAt(k, M); o.setColorAt(k, c.setHex(q[3] % 2 ? 0xe23a22 : 0xfff0d8).convertSRGBToLinear()); }); o.name = 'Chochin'; add(o);
  add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wire), new T.LineBasicMaterial({color: 0x222222})));
}

// ---- 雨・雪・魔法の粉：カメラのまわりの箱の中を回す（動きはシェーダーだけ） ----
function buildFall(add) {
  const R = 1300, pos = [], e = []; for (let k = 0; k < R; k++) { const a = [Math.random(), Math.random(), Math.random()]; pos.push(...a, ...a); e.push(0, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
  const uni = {uC: {value: V3(0, 0, 0)}, uT: {value: 0}, uK: {value: 0}, uCol: {value: V3(1, 1, 1)}, uV: {value: V3(0, 0, 0)}, uH: {value: 400}, uTw: {value: 0}, uB: {value: V3(34, 16, 34)}};
  const common = 'uniform vec3 uC, uV, uB; uniform float uT, uK; '; S.fu = uni;
  const rm = new T.ShaderMaterial({uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float e; varying float a; ' + common + 'void main(){ vec3 v = vec3(1.6, -19., .9); vec3 p = mod(position * uB + v * uT - uC, uB) - uB * .5 + uC; p -= (v - uV) * .020 * e; float d = length(p - uC); a = (.25 + .75 * (1. - e)) * smoothstep(1.2, 4., d) * (1. - smoothstep(11., 17., d)); if (fract(position.x * 57.3) > uK) a = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying float a; uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol * a, 1.);\n#include <tonemapping_fragment>\n}'});
  S.rain = add(new T.LineSegments(g, rm)); S.rain.frustumCulled = false; S.rain.visible = false; S.rain.renderOrder = 8;
  const n = 1700, sp = []; for (let k = 0; k < n; k++) sp.push(Math.random(), Math.random(), Math.random()); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  const sm = new T.ShaderMaterial({uniforms: uni, transparent: true, depthWrite: false, vertexShader: 'varying float a; varying vec3 k; uniform float uH, uTw; ' + common + `void main(){ float r = fract(position.x * 91.7), q = fract(position.z * 37.1); vec3 v = mix(vec3(4.5 * uK, -2.2 - 2. * r - 2.5 * uK, 2.2 * uK), vec3(.3, -.7 - .5 * r, .2), uTw);
      vec3 w = position * uB + v * uT; w.x += sin(uT * (.8 + r) + q * 40.) * .6; vec3 p = mod(w - uC, uB) - uB * .5 + uC; float d = length(p - uC); a = smoothstep(.8, 2.6, d) * (1. - smoothstep(12., 17., d)); if (q > uK) a = 0.;
      k = mix(vec3(1.), mix(vec3(1.6,1.15,.45), vec3(.75,1.0,1.9), step(.5, r)) * (.35 + 1.4 * pow(.5 + .5 * sin(uT * (3. + 4. * r) + q * 60.), 3.)), uTw); vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; gl_PointSize = max(mix(.055 + .05 * r, .07, uTw) * uH / max(-e.z, .3), 1.5); }`,
    fragmentShader: 'varying float a; varying vec3 k; uniform vec3 uCol; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(uCol * k, a * (1. - r) * .85);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
  S.snow = add(new T.Points(sg, sm)); S.snow.frustumCulled = false; S.snow.visible = false; S.snow.renderOrder = 8;
}
// ---- 空に足すもの：虹・オーロラ、「ふつう」の映像のときの空の色 ----
function buildSky(add) {
  const vs = 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', out = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
  const m = S.arcM = new T.ShaderMaterial({uniforms: {uB: {value: 0}, uA: {value: 0}, uD: {value: V3(0, 0, 1)}, uT: {value: 0}, uNoise: {value: null}}, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: vs,
    fragmentShader: `varying vec3 d; uniform float uB, uA, uT; uniform vec3 uD;
    vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
    float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i * 127.1) * 43758.5), fract(sin((i + 1.) * 127.1) * 43758.5), f); }
    void main(){ vec3 v = normalize(d), c = vec3(0.); if (v.y < .0) discard;
      if (uB > .001) { float an = degrees(acos(clamp(dot(v, uD), -1., 1.))); float t = (an - 35.5) / 3.6, t2 = (an - 47.) / 4.5; c += hue(.76 - .76 * clamp(t, 0., 1.)) * smoothstep(0., .22, t) * smoothstep(1., .78, t) * .95 * uB + hue(.76 * clamp(t2, 0., 1.)) * smoothstep(0., .3, t2) * smoothstep(1., .7, t2) * .22 * uB; c += vec3(.05,.05,.045) * smoothstep(36., 30., an) * uB; c *= smoothstep(0., .06, v.y); }
      if (uA > .001) { float az = atan(v.x, v.z); for (int i = 0; i < 3; i++) { float k = float(i), b = .20 + .13 * k + .09 * sin(az * (2.1 + k) + uT * .10 + k * 2.) + .05 * sin(az * 5.3 - uT * .16 + k); float h = (v.y - b) / (.30 + .08 * k); float ray = .45 + .55 * n1(az * 34. + uT * .5 + k * 9.) * (.6 + .4 * n1(az * 9. - uT * .23)); float s = smoothstep(-.03, .05, h) * exp(-max(h, 0.) * 3.4) * ray * smoothstep(.1, .5, n1(az * 1.6 + k * 3.7 + uT * .03)); c += mix(vec3(.10,.95,.46), vec3(.46,.20,.95), smoothstep(.05, .75, h)) * s * .52 * uA; } }
      gl_FragColor = vec4(c, 1.);${out} }`});
  const s = S.arc = add(new T.Mesh(new T.SphereGeometry(10, 48, 32), m)); s.frustumCulled = false; s.renderOrder = -8; s.visible = false;
  const w = S.domeM = new T.ShaderMaterial({uniforms: {k: {value: 0}, z: U.uTz, m: U.uTm, h: U.uTh, ev: U.uEv, sd: {value: SCN.sun}, st: {value: 0}}, side: T.BackSide, transparent: true, depthWrite: false, vertexShader: vs,
    fragmentShader: `varying vec3 d; uniform vec3 z, m, h, ev, sd; uniform float k, st; void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), a = dot(normalize(v.xz + 1e-5), normalize(sd.xz)) * .5 + .5; vec3 c = mix(mix(h, m, smoothstep(0., .2, y)), z, smoothstep(.1, .72, y)) + ev * a * a * a * exp(-y * 5.5);
      vec2 q = v.xz / (1. + y) * 70., e = floor(q); float r = fract(sin(dot(e, vec2(12.99,78.23))) * 43758.5); c += smoothstep(.12, .03, length(fract(q) - fract(vec2(r * 91.7, r * 37.3)) * .6 - .2)) * step(.86, r) * step(.02, v.y) * st; gl_FragColor = vec4(c, k);${out} }`});
  const o = S.dome = add(new T.Mesh(new T.SphereGeometry(10, 32, 20), w)); o.frustumCulled = false; o.renderOrder = -9; o.visible = false;
}

LAPV.build = def => {
  LAPV.on = false; S = null; const pl = def && window.GFX && GFX.THEMES[def.id] && PLAN[def.id]; if (!pl || !def._built) return;
  try {
    S = {tint: [], cov: covered(def), flash: 0, next: 5, L: null, bulbM: null}; const add = o => { world.add(o); return o; }, b = baseLook(def);
    S.keys = []; let pv = b; for (const [p, k] of pl.t) { const o = k ? Object.assign({}, b, typeof k === 'string' ? LOOK[k] : k) : b; S.keys.push([p, o]); pv = o; }
    S.base = b; S.sun0 = null; S.night = !!b.night;
    if (pl.lamps) buildLamps(def, pl.lamps, add); if (pl.fw) { buildFw(add); FW.ok = (x, z) => distToTrack(x, z) > 60; }
    if (S.keys.some(q => q[1].rain || q[1].snow || q[1].twk)) buildFall(add); buildSky(add);
    world.traverse(o => { const m = o.material; if (!m || Array.isArray(m)) return; if (m.isMeshBasicMaterial && !m.transparent && !m.userData.glow) { if (/Lamp|Lantern|Bulb/.test(o.name)) { m.userData.glow = 1; return; } if (o.isMesh && (m.vertexColors || m.map) && !S.tint.some(q => q[0] === m)) S.tint.push([m, m.color.clone()]); } });
    S.bn = {bg: scene.background && scene.background.isColor ? scene.background.clone() : null, bg0: scene.background, fog: scene.fog.color.clone(), sc: sun.color.clone(), si: sun.intensity, hc: hemiL.color.clone(), hi: hemiL.intensity};
    LAPV.plan = pl; LAPV.on = true; LAPV.reset();
  } catch (e) { console.error(e); S = null; LAPV.on = false; }
};
LAPV.reset = () => { LAPV.p = 0; FW.next = .4; FW.show = 0; for (let k = 0; k < FW.list.length; k++) { FW.list[k] = null; if (FW.sh) FW.sh.value[k].x = -9; U.uFwC.value[k].set(0, 0, 0); } if (S) { S.flash = 0; S.next = 5; S.th = 0; S.wetK = 1; } };
LAPV.say = L => LAPV.on && LAPV.plan.say && LAPV.plan.say[L - 1] || '';
const _c = new T.Color(), _d = V3(0, 0, 0);
LAPV.tick = dt => {
  if (!S) return; const c = player; if (state === 'title' && LAPV.p > 0) LAPV.reset();
  if (state === 'race' && c && c.lap >= 1) { const q = Math.min(3, c.done ? 3 : c.lap - 1 + c.idx / N); LAPV.p = Math.max(LAPV.p, Math.min(q, LAPV.p + dt * .10)); }   // 近道でも急に変わらない
  if (LAPV.force !== undefined) LAPV.p = LAPV.force;
  const last = LAPV.p > 2.02 && (state === 'race' || state === 'result'); if (LAPV.plan.fw) { if (LAPV.plan.fw > 1 && last) FW.next -= dt * .7; tickFw(dt, last); }
  if (LAPV.plan.thunder) { S.flash = Math.max(0, S.flash - dt * 5); if (S.th > 0) { S.th -= dt; if (S.th <= 0) S.flash = .8; } if (S.look && S.look.rain > .7 && state === 'race' && dt > 0) { S.next -= dt; if (S.next < 0) { S.next = 6 + Math.random() * 7; S.flash = 1; S.th = .14; boom(330, 1.1); } } }
  LAPV.apply();
};
LAPV.apply = () => {
  if (!S || !player) return; const K = S.keys, p = LAPV.p; let k = 0; while (k < K.length - 2 && p > K[k + 1][0]) k++; const A = K[k], B = K[k + 1], t = ss(A[0], B[0], p), L = S.look = A[1] === B[1] ? A[1] : lerpLook(A[1], B[1], t), hi = GFX.on, set = (n, v) => U[n].value.set(...v), F = SCN.kit.FW.pts ? SCN.flash || [0, 0, 0] : [0, 0, 0], fl = S.flash;
  const amb = L.amb.map((v, i) => v + F[i] * .10 + fl * .9), cov = S.cov.some(([a, b]) => player.idx >= a - 2 && player.idx <= b + 1);
  // 太陽と月：しずむまでは焼きこみの向きのまま低くなり、夜は別の向きの月になる
  if (hi) { if (!S.sun0 || S.sunOf !== GFX.undo) { S.sun0 = SCN.sun.clone(); S.sunOf = GFX.undo; } const s0 = S.sun0; let el = s0.y; const e = (o) => o.el === null || o.el === undefined ? s0.y : o.el, mo = A[1].moon && B[1].moon; el = mix(e(A[1]), e(B[1]), t);
    if (L.moon && !S.night && (mo || t > .5)) SCN.sun.set(-s0.x * .4 + s0.z * .9, 0, -s0.z * .4 - s0.x * .9).normalize().multiplyScalar(.9).setY(.42); else SCN.sun.set(s0.x, 0, s0.z).normalize().multiplyScalar(Math.sqrt(Math.max(.05, 1 - el * el))).setY(el);
    SCN.sun.normalize(); SCN.shadow.copy(SCN.sun); if (SCN.shadow.y < .2) { SCN.shadow.y = .2; SCN.shadow.normalize(); } }
  const sf = fl * .5, Z = v => sf ? v.map(q => q + sf * .5) : v;
  set('uTz', Z(L.z)); set('uTm', Z(L.m)); set('uTh', Z(L.h)); set('uTl', Z(L.cl)); set('uTd', Z(L.cd)); set('uTs', L.s); set('uTf', L.f); set('uEv', L.ev); set('uGlow', L.glow); set('uAmb', amb); set('uLf', L.leaf); set('uDa', [L.day[0] + F[0] * .03, L.day[1] + F[1] * .03, L.day[2] + F[2] * .03]);
  if (hi) { const w = U.uTx.value; w.x = L.cv; w.z = cov ? 0 : L.wet; }
  U.uDN.value.set(S.night ? 0 : L.dusk, L.night, L.shad, L.lamp); U.uWi.value = L.win;
  if (S.bulbM) { const q = L.lamp, on = hi ? 7 : 1.3; S.bulbM.color.setRGB(mix(.30, S.bc[0] * on, q), mix(.30, S.bc[1] * on, q), mix(.30, S.bc[2] * on, q)); S.glow.visible = q > .01; S.glow.material.opacity = q * (hi ? .42 : .8); S.pool.visible = !hi && q > .01; S.pool.material.opacity = q * .7; if (S.paper) { const e = mix(.8, hi ? 3.4 : 1.2, q); S.paper.color.setRGB(e, e * mix(1, .82, q), e * mix(1, .6, q)); } }
  if (!S.night) for (const c of cars) { const on = L.lamp > .3; if (on && !c.nightL) { c.nightL = carLights(c.g, 4.3, 1.8); c.nightL.userData.scn = 1; if (c.bike) c.nightL.scale.setScalar(.5); } if (c.nightL) { c.nightL.visible = on; const q = c.nightL.children[4]; if (q) q.visible = !(hi && c === player); if (c.nightL.userData.scn) c.nightL.children.forEach((z, j) => { z.material.opacity = j === 4 ? (hi ? .2 : .32) : j % 2 ? (hi ? .30 : .9) : (hi ? .55 : .95); }); } }
  _d.set(-Math.sin(player.h), -.13, -Math.cos(player.h)).normalize(); const pp = player.pos; U.uHead.value.set(pp.x + _d.x * 1.9, pp.y + .75, pp.z + _d.z * 1.9, L.lamp); U.uHeadD.value.copy(_d);
  FW.H && (FW.H.value = (hi && GFX.rtH ? GFX.rtH() : renderer.domElement.height) / (2 * Math.tan(camera.fov * Math.PI / 360)));
  // 雨・雪・粉
  if (S.fu) { const f = S.fu, fall = S.rain, sn = S.snow, now = performance.now() / 1000; f.uT.value = now % 1000; f.uC.value.copy(camera.position); f.uV.value.set(-Math.sin(player.h) * player.v, 0, -Math.cos(player.h) * player.v); f.uH.value = FW.H && hi && GFX.rtH ? GFX.rtH() : renderer.domElement.height; const r = cov ? 0 : L.rain, s = cov ? 0 : Math.max(L.snow, L.twk); f.uK.value = Math.max(r, s); f.uTw.value = L.twk > 0 ? 1 : 0; fall.visible = r > .01; sn.visible = !fall.visible && s > .01;
    const b = L.twk ? 1.5 : S.night ? .30 : Math.min(1, (amb[0] + amb[1] + amb[2]) / 3 * (hi ? .95 : .9) + L.lamp * .12); f.uCol.value.set(b * (r ? .34 : 1), b * (r ? .38 : 1), b * (r ? .44 : 1)); }
  S.arc.visible = L.bow > .01 || L.aur > .01; if (S.arc.visible) { const q = S.arcM.uniforms; q.uB.value = L.bow; q.uA.value = L.aur; q.uT.value = performance.now() / 1000; const s = S.sun0 || SCN.sun; q.uD.value.set(-s.x, -.12, -s.z).normalize(); }
  // three.js のライト（車など）と「ふつう」の映像
  const g3 = (amb[0] + amb[1] + amb[2]) / 3;
  if (hi) { sun.intensity = L.si; sun.color.setRGB(...L.sc); hemiL.intensity = L.hi + fl; hemiL.color.setRGB(...L.hc); scene.fog.color.setRGB(...L.f.slice(0, 3)); S.dome.visible = false; }
  else { const B = S.bn, base = S.base, w = p <= S.keys[1][0] ? 0 : 1, kd = S.night ? 0 : L.dusk; sun.intensity = B.si * (L.si / base.si); _c.setRGB(...L.sc); sun.color.copy(B.sc).lerp(_c, kd); hemiL.intensity = B.hi * mix(1, .5 + .5 * Math.min(1, g3), kd) + L.day[1]; 
    const tm = kd * (1 - L.snow * .6), q = amb.map(v => mix(1, Math.min(1, v * 1.15 + .10), tm)); for (const [m, c0] of S.tint) m.color.setRGB(c0.r * q[0], c0.g * q[1], c0.b * q[2]);
    const same = L === base; S.dome.visible = !same && w > 0; S.domeM.uniforms.k.value = same ? 0 : Math.min(1, ss(S.keys[1][0], S.keys[2][0], p)); S.domeM.uniforms.st.value = L.night * .8 * (1 - L.rain); _c.setRGB(...L.f.slice(0, 3)); scene.fog.color.copy(B.fog).lerp(_c, S.domeM.uniforms.k.value); if (B.bg && scene.background && scene.background.isColor) scene.background.copy(B.bg).lerp(_c, S.domeM.uniforms.k.value); }
};
if (typeof COURSE !== 'undefined' && COURSE && !COURSE.coast) { LAPV.build(COURSE); }
})();
