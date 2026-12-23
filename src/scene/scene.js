// ================= 🌇 周ごとに変わる情景（海沿い：1周目 夕方 → 2周目 日暮れ → 最終周 夜と花火） =================
// SCN.n = 0（夕方）〜 .5（日がしずんだ所）〜 1（夜）。自分の走った距離で決まり、空・海・道・車のシェーダー（gfx.js）が同じ値を見る。
// 直すときは src/scene/scene.js を直して python3 src/scene/inject.py（index.html の gfx の前に入る）。gfx.js より先に読む。
(() => {
'use strict';
const V3 = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const key = (K, x) => { let k = 0; while (k < K.length - 2 && x > K[k + 1][0]) k++; const [a, p] = K[k], [b, q] = K[k + 1], t = clamp((x - a) / (b - a), 0, 1); return Array.isArray(p) ? p.map((v, i) => mix(v, q[i], t)) : mix(p, q, t); };
const NB = 6;   // 同時に開く花火の数
const U = {
  uAmb: {value: V3(1, 1, 1)}, uGlow: {value: V3(1, 1, 1)}, uDN: {value: new T.Vector4(0, 0, 1, 0)},   // まわりの明るさ・太陽（月）の色・[日暮れ, 夜, 影の濃さ, 街灯]
  uLm: {value: null}, uLmR: {value: new T.Vector4(0, 0, 1, 1)}, uHead: {value: new T.Vector4(0, 0, 0, 0)}, uHeadD: {value: V3(0, 0, -1)},   // 街灯の明かりの地図・自分のヘッドライト
  // ほかのコースの空と光（gfx.js の THEMES が入れる。uTk＝0 なら海沿いの夕方〜夜）
  uTk: {value: 0}, uTz: {value: V3(0, 0, 0)}, uTm: {value: V3(0, 0, 0)}, uTh: {value: V3(0, 0, 0)}, uTl: {value: V3(0, 0, 0)}, uTd: {value: V3(0, 0, 0)}, uTs: {value: V3(0, 0, 0)}, uTf: {value: new T.Vector4(0, 0, 0, 1)}, uTx: {value: new T.Vector4(0, 1.75, 0, 0)}, uLf: {value: new T.Vector2(1, 1)},
  uDa: {value: V3(0, 0, 0)}, uEv: {value: V3(0, 0, 0)}, uLc: {value: V3(2.5, 1.42, .62)}, uWi: {value: 0},   // 夜明けの空の光・夕日のまわりの色・街灯の色・窓の明かり（src/laps/laps.js が使う）
  uFwP: {value: Array.from({length: NB}, () => new T.Vector4(0, -999, 0, 0))}, uFwC: {value: Array.from({length: NB}, () => V3(0, 0, 0))}
};
const GL = `
uniform vec3 uAmb, uGlow, uHeadD, uDa, uEv, uLc; uniform float uWi; uniform vec3 uTz, uTm, uTh, uTl, uTd, uTs; uniform float uTk; uniform vec2 uLf; uniform vec4 uDN, uLmR, uHead, uTf, uTx; uniform sampler2D uLm;   // uTx＝[雲の量, 焼きこみの明るさ, 路面のしめり, 車のまわりの映りこみを道に使う]
vec3 gx3(vec3 a, vec3 b, vec3 c){ return mix(mix(a, b, uDN.x), c, uDN.y); }
vec3 gxLm(vec3 w, float soft){ vec4 t = texture2D(uLm, (w.xz - uLmR.xy) * uLmR.zw); float dy = max(abs(w.y - (t.g * 80. - 4.)) - 2., 0.) * soft; return uLc * t.r * t.r * exp(-dy * dy); }
vec3 gxLamp(vec3 w){   // 街灯＋自分のヘッドライト（あたる光の量）
  if (uDN.w < .01) return vec3(0.);
  vec3 d = w - uHead.xyz; float L = length(d); d /= max(L, .1);
  float c = dot(d, uHeadD), h = uHead.w * (smoothstep(.86, .985, c) * .75 + smoothstep(.93, .995, c) * .9) * smoothstep(.8, 4., L) / (1. + L * L * .0022);
  return gxLm(w, .17) * uDN.w + vec3(2.1,1.9,1.55) * h;
}
`;
const SCN = window.SCN = {n: 0, p: 0, U, GL, co: null, sun: V3(.598, .276, .752).normalize(), shadow: V3(.598, .276, .752).normalize(), off: false};
const EVE = V3(.598, .276, .752).normalize(), MOON = V3(.70, .37, .62).normalize();

// ---- 時間の進み方（周 → 情景） ----
const TIME = [[0, 0], [.35, .06], [.9, .33], [1.15, .5], [1.6, .6], [1.92, .82], [2.04, 1], [9, 1]];
const AMB = [[0, [1, 1, 1]], [.3, [.80, .68, .74]], [.5, [.46, .41, .62]], [.7, [.25, .28, .50]], [1, [.125, .165, .33]]];
const GLOW = [[0, [1, 1, 1]], [.3, [1.02, .60, .46]], [.48, [.60, .22, .18]], [.6, [0, 0, 0]], [.72, [.01, .015, .03]], [1, [.11, .15, .23]]];
const SUNI = [[0, 1], [.3, .60], [.48, .12], [.56, 0], [.7, 0], [1, .20]];
const SUNC = [[0, [1, .70, .44]], [.45, [1, .46, .30]], [.6, [.55, .68, 1]], [1, [.55, .68, 1]]];

// ---- 街灯・家の明かりの場所をきめて、上から見た「明かりの地図」にする ----
const C = {}; let S = null;
function lampSpots() {
  const L = [], ex = STAGE.ex || {}, br = ex.bridge || [-9, -9], DB = COAST.DB, step = Math.max(8, Math.round(33 / SEG)); let sd = 1;
  for (let i = 6; i < N - 4; i += step) {
    if (i > br[0] - 6 && i < br[1] + 4) continue; if (i > DB[0] - 5 && i < DB[1] + 5) continue; sd = -sd;
    let s = sd; const sw = ex.seawall; if (sw && i > sw[0] - 4 && i < sw[1] + 4) s = -sw[2];   // 大波の来る側には立てない
    if (SC && (Math.abs(i - SC.si) < 16 || Math.abs(i - SC.ei) < 16)) s = -(Math.sign(tmpV.subVectors(SC.p[6], P[SC.si]).dot(SIDE[SC.si])) || 1);
    const p = P[i].clone().addScaledVector(SIDE[i], s * (HALF + 1.5)); let ok = true;
    for (let q = 0; q < N; q += 2) if (Math.abs(((q - i + N * 1.5) % N) - N / 2) > 14 && Math.hypot(P[q].x - p.x, P[q].z - p.z) < HALF + 2 && Math.abs(P[q].y - p.y) < 14) { ok = false; break; }
    if (ok) L.push({x: p.x, y: P[i].y, z: p.z, dx: -SIDE[i].x * s, dz: -SIDE[i].z * s, post: true});
  }
  for (const [x, y, z] of ex.brlamps || []) { const i = nearestTrack(x, z, 1), p = P[i], d = Math.hypot(p.x - x, p.z - z) || 1; L.push({x, y: y - 6, z, dx: (p.x - x) / d, dz: (p.z - z) / d, post: false, top: y}); }
  return L;
}
function lightMap(L, more) {   // more＝ほかのコース用：[x, y, z, 半径, 強さ] の明かり
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } x0 -= 80; x1 += 80; z0 -= 80; z1 += 80;
  const D = 1.6, W = Math.ceil((x1 - x0) / D), H = Math.ceil((z1 - z0) / D), v = new Float32Array(W * H), h = new Float32Array(W * H), top = new Float32Array(W * H);
  const spot = (x, y, z, r, k) => { const R = r * 2, i0 = Math.max(0, Math.floor((x - R - x0) / D)), i1 = Math.min(W - 1, Math.ceil((x + R - x0) / D)), j0 = Math.max(0, Math.floor((z - R - z0) / D)), j1 = Math.min(H - 1, Math.ceil((z + R - z0) / D));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + (i + .5) * D - x, dz = z0 + (j + .5) * D - z, q = 1 - (dx * dx + dz * dz) / (R * R); if (q <= 0) continue; const a = k * q * q * q / (1 + (dx * dx + dz * dz) / (r * r)), o = j * W + i;
      if (Math.abs(h[o] - y) > 7 && v[o] > 0) { if (a > top[o]) { v[o] = a; h[o] = y; top[o] = a; } } else { v[o] += a; if (a > top[o]) { top[o] = a; h[o] = y; } } } };
  for (const l of L) spot(l.x + l.dx * 2.2, l.y, l.z + l.dz * 2.2, 8.5, 1);
  if (more) for (const q of more) spot(...q); else {
  const ex = STAGE.ex; for (const [x, y, z] of ex.houses || []) spot(x, y, z, 7, .42);
  const pd = ex.pads || {}; if (pd.warehouse) for (let k = 0; k < 5; k++) spot(pd.warehouse[0] + (k - 2) * 15, 2, pd.warehouse[1] + 12, 9, .8); if (pd.church) spot(pd.church[0], pd.church[2], pd.church[1], 16, 1); if (pd.lighthouse) spot(pd.lighthouse[0], pd.lighthouse[2], pd.lighthouse[1], 13, .9); }
  const d = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { d[i * 4] = Math.min(255, Math.sqrt(v[i]) * 210); d[i * 4 + 1] = clamp((h[i] + 4) / 80 * 255, 0, 255); d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  if (U.uLm.value) U.uLm.value.dispose(); U.uLm.value = t; U.uLmR.value.set(x0, z0, 1 / (W * D), 1 / (H * D));
}
function box(out, cx, cy, cz, sx, sy, sz, yaw) {   // かんたんな箱（まとめて1つの形にする）
  const c = Math.cos(yaw), s = Math.sin(yaw), g = C.box || (C.box = (b => b.index ? b.toNonIndexed() : b)(new T.BoxGeometry(1, 1, 1))), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * sx, y = p.getY(i) * sy, z = p.getZ(i) * sz, a = n.getX(i), b = n.getZ(i); out.p.push(cx + x * c + z * s, cy + y, cz - x * s + z * c); out.n.push(a * c + b * s, n.getY(i), -a * s + b * c); }
}
const geoOf = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); return g; };

SCN.build = def => {
  SCN.reset(); SCN.co = null; S = null; FW.pts = null; FW.ok = null; U.uDa.value.set(0, 0, 0); U.uEv.value.set(0, 0, 0); U.uLc.value.set(2.5, 1.42, .62); U.uWi.value = 0; U.uHead.value.w = 0; if (!def || !def.coast || !COAST || !STAGE.ex) return;
  try {
    const L = lampSpots(); lightMap(L); const post = {p: [], n: []}, bulb = {p: [], n: []}, glow = [], pool = [], puv = [], pidx = [];
    for (const l of L) { const yaw = Math.atan2(l.dx, l.dz), hy = l.post ? l.y + 6.1 : l.top, ax = l.post ? 2 : 0;
      if (l.post) { box(post, l.x, l.y + 2.2, l.z, .16, 8, .16, yaw); box(post, l.x, l.y + .1, l.z, .36, 1, .36, yaw); box(post, l.x + l.dx, hy + .12, l.z + l.dz, .1, .1, 2.2, yaw); box(post, l.x + l.dx * 2, hy + .1, l.z + l.dz * 2, .42, .12, .8, yaw); box(bulb, l.x + l.dx * 2, hy, l.z + l.dz * 2, .34, .1, .66, yaw); }
      else box(bulb, l.x, hy, l.z, .5, .3, .5, yaw);
      glow.push(l.x + l.dx * ax, hy - .1, l.z + l.dz * ax);
      const b = pool.length / 3, px = l.x + l.dx * 3.4, pz = l.z + l.dz * 3.4; for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pool.push(px + u * 8, l.y + .07, pz + w * 8); puv.push(u * .5 + .5, w * .5 + .5); } pidx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    const add = o => { world.add(o); return o; };
    S = {add, tint: [], glowM: [], L: L.length};
    add(new T.Mesh(geoOf(post), new T.MeshStandardMaterial({color: 0x15191c, roughness: .55, metalness: .3}))).name = 'LampPost';
    S.bulbM = new T.MeshBasicMaterial({color: 0x404040}); S.bulbM.userData.glow = 1; add(new T.Mesh(geoOf(bulb), S.bulbM)).name = 'LampBulb';
    const pts = (pos, size, col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const m = new T.PointsMaterial({size, map: glowTex, color: col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false}), q = new T.Points(g, m); q.visible = false; q.renderOrder = 4; add(q); return q; };
    S.glow = pts(glow, 3.2, new T.Color(1, .62, .26));
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pool, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(puv, 2)); g.setIndex(pidx); S.pool = add(new T.Mesh(g, new T.MeshBasicMaterial({map: poolTex, color: new T.Color(1, .6, .26), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide}))); S.pool.visible = false; }   // 「ふつう」の映像のときだけ使う光だまり
    buildBeam(add); buildDome(add); buildFw(add);
    world.traverse(o => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && m.isMeshBasicMaterial && m.vertexColors && !m.transparent && !S.tint.includes(m)) S.tint.push(m); });
    S.bn = {bg: scene.background.isColor ? scene.background.clone() : null, fog: scene.fog.color.clone(), sc: sun.color.clone(), si: sun.intensity, hc: hemiL.color.clone(), hi: hemiL.intensity};
    SCN.co = COAST; SCN.apply();
  } catch (e) { console.error(e); S = null; SCN.co = null; }
};

// ---- 灯台の光（2方向にのびて回る） ----
function buildBeam(add) {
  const lh = STAGE.ex.lighthouse; if (!lh) return; const g = new T.Group(); g.position.set(lh[0], lh[1], lh[2]);
  const m = S.beamM = new T.ShaderMaterial({uniforms: {k: {value: 0}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vN, vV; varying float vT; void main(){ vT = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vN, vV; varying float vT; uniform float k; void main(){ float t = vT; float a = pow(abs(dot(normalize(vN), normalize(vV))), 2.4) * pow(t, 2.2) * k; gl_FragColor = vec4(vec3(1.,.90,.66) * a, 1.);\n#include <tonemapping_fragment>\n}'});
  for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(.9, 15, 300, 28, 1, true), m); c.rotation.z = s * Math.PI / 2; c.position.x = s * 150; c.frustumCulled = false; c.renderOrder = 6; g.add(c); }
  g.visible = false; S.beam = add(g);
  const e = S.eye = glowSprite(0xfff0c8, 16, 0); e.position.copy(g.position); add(e);
}
// ---- 「ふつう」の映像のときの夜空（ハイのときは gfx.js の空がかわる） ----
function buildDome(add) {
  const m = new T.ShaderMaterial({uniforms: {uDN: U.uDN, k: {value: 0}}, side: T.BackSide, transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec4 uDN; uniform float k; void main(){ vec3 v = normalize(d); float h = max(v.y, 0.), a = dot(normalize(v.xz + 1e-5), vec2(.622,.783)) * .5 + .5;
      vec3 e = mix(mix(vec3(.45,.24,.34), vec3(1.,.36,.16), a * a), vec3(.05,.06,.20), smoothstep(0., .5, h)), n = mix(vec3(.03,.045,.10), vec3(.006,.010,.03), smoothstep(0., .5, h));
      vec2 q = v.xz / (1. + h) * 70.; vec2 c = floor(q); float r = fract(sin(dot(c, vec2(12.99,78.23))) * 43758.5); vec2 o = fract(vec2(r * 91.7, r * 37.3)) * .6 + .2; n += smoothstep(.12, .03, length(fract(q) - o)) * step(.86, r) * vec3(.8,.85,1.) * step(.02, v.y);
      gl_FragColor = vec4(mix(e, n, uDN.y), k);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}`});
  const s = S.dome = new T.Mesh(new T.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = -9; s.visible = false; add(s);
}

// ---- 花火：1発ぶんの点の動きはすべてシェーダーで計算（重くならない） ----
const FW = SCN.fw = {next: 0, list: [], k: 0, show: 0}, NS = 120, NT = 7;   // 星の数 × 尾の長さ
const FCOL = [[1, .12, .07], [1, .45, .06], [.10, 1, .22], [.10, .30, 1], [.85, .12, .9], [1, .70, .30], [.10, .75, 1]];
function buildFw(add) {
  const pos = [], a = [], n = NB * NS * NT; for (let b = 0; b < NB; b++) for (let s = 0; s < NS; s++) { const y = 1 - 2 * (s + .5) / NS, r = Math.sqrt(1 - y * y), ph = s * 2.39996; for (let t = 0; t < NT; t++) { pos.push(Math.cos(ph) * r, y, Math.sin(ph) * r); a.push(b, t / NT, (s * .6180339) % 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(a, 3));
  FW.sh = {value: Array.from({length: NB}, () => new T.Vector4(-1, 0, 0, 0))}; FW.c1 = {value: Array.from({length: NB}, () => V3(1, 1, 1))}; FW.c2 = {value: Array.from({length: NB}, () => V3(1, 1, 1))}; FW.H = {value: 400};
  const m = new T.ShaderMaterial({uniforms: {uFwP: U.uFwP, sh: FW.sh, c1: FW.c1, c2: FW.c2, uH: FW.H}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 aB; uniform vec4 uFwP[${NB}]; uniform vec4 sh[${NB}]; uniform vec3 c1[${NB}], c2[${NB}]; uniform float uH; varying vec3 vC;
    void main(){ int b = int(aB.x + .5); vec4 P = uFwP[b], S = sh[b]; float t = S.x - aB.y * .30, j = aB.z; vec3 d = position, p = P.xyz; vC = vec3(0.); float sz = 0.;
      if (S.x < 0.) { float q = clamp(1. + S.x / 1.3 - aB.y * .10 - j * .03, 0., 1.); if (S.x > -1.3 && j < .10) { p.y = mix(0., P.y, 1. - (1. - q) * (1. - q)); p.x += sin(q * 18. + j * 40.) * .5; vC = vec3(2.2,1.3,.5) * (1. - aB.y) * smoothstep(0.,.1,q); sz = 1.6; } }   // のぼっていく光
      else if (t > 0.) { float R = P.w * (.86 + .28 * j); if (S.y > .5 && S.y < 1.5) { d = normalize(vec3(d.x, d.y * .16, d.z)); R *= 1.1; } if (S.y > 1.5) R *= .92;
        float dr = S.y > 1.5 ? 1.15 : 1.9; p += d * R * (1. - exp(-t * dr)); p.y -= t * t * (S.y > 1.5 ? 4.2 : 3.0);
        float life = S.z * (.8 + .35 * j), f = 1. - smoothstep(life * .55, life, t); f *= mix(1., .55 + .45 * step(.4, fract(j * 7. + t * 9.)), smoothstep(life * .45, life * .7, t));
        vC = mix(c1[b], c2[b], S.y > 1.5 ? 0. : step(.55, abs(position.y) < .45 ? 1. - j * .2 : j * .6) * smoothstep(.2,.9,t)) * f * pow(1. - aB.y, 1.5) * 3.4 + vec3(5.) * exp(-t * 7.) * f; sz = mix(1.7, .8, aB.y); }
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(sz * uH / max(-v.z, 1.), 1.6); if (sz <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(vC * (1. - r) , 1.);\n#include <tonemapping_fragment>\n}'});
  FW.pts = new T.Points(g, m); FW.pts.frustumCulled = false; FW.pts.renderOrder = 7; FW.pts.visible = false; add(FW.pts); FW.list = Array.from({length: NB}, () => null);
}
const overSea = (x, z) => { const h = STAGE.ex.hf, i = Math.round((x - h.x0) / h.d), j = Math.round((z - h.z0) / h.d); return i < 0 || j < 0 || i >= h.nx || j >= h.nz || stageH(x, z) < -.4; };
function boom(d, k) { try { if (!audio.ctx || !audio.on || !audio.noiseBuf || typeof PB !== 'undefined' && PB.on) return; const c = audio.ctx, t = c.currentTime + Math.min(1.1, d / 340), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noiseBuf; s.playbackRate.value = .5; f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(60, t + .7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 * k, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .9); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + 1); } catch (e) {} }
function launch(big) {
  const b = FW.k++ % NB, c = player, i1 = (c.idx + Math.round(70 / SEG)) % N, f = Math.atan2(P[i1].x - c.pos.x, P[i1].z - c.pos.z); let x = 0, z = 0, ok = false, D = 0;   // 道の先のほう、海の上だけ
  for (let q = 0; q < 14 && !ok; q++) { const w = q < 9 ? .55 : 1.2, a = f + (Math.random() * 2 - 1) * w; D = 210 + Math.random() * 170; x = c.pos.x + Math.sin(a) * D; z = c.pos.z + Math.cos(a) * D; ok = (FW.ok || overSea)(x, z); }
  if (!ok) return; const kind = big ? 2 : [0, 0, 0, 1, 2][Math.floor(Math.random() * 5)], y = Math.max(c.pos.y * .7, 0) + 62 + Math.random() * 42, A = FCOL[kind === 2 ? 5 : Math.floor(Math.random() * FCOL.length)], B = FCOL[Math.floor(Math.random() * FCOL.length)];
  U.uFwP.value[b].set(x, y, z, big ? 74 : 38 + Math.random() * 20); FW.sh.value[b].set(-1.3, kind, kind === 2 ? 3.6 : 2.5, 0); FW.c1.value[b].set(...A); FW.c2.value[b].set(...B); FW.list[b] = {D, big, col: A, done: false};
}
function tickFw(dt, on) {
  if (!FW.pts) return; FW.pts.visible = on || FW.list.some(Boolean); if (!FW.pts.visible) return; FW.next -= dt;
  if (on && FW.next < 0 && dt > 0) { FW.show++; const fin = FW.show % 9 === 0; launch(fin); if (fin || Math.random() < .35) launch(false); FW.next = fin ? 1.5 : .55 + Math.random() * .8; }
  let R = 0, G = 0, B = 0; const col = U.uFwC.value;
  for (let b = 0; b < NB; b++) { const q = FW.list[b]; col[b].set(0, 0, 0); if (!q) continue; const s = FW.sh.value[b]; s.x += dt; if (s.x < 0) continue; if (!q.done) { q.done = true; boom(q.D, q.big ? 1.3 : 1); }
    const e = Math.exp(-s.x * 5) * 1.6 + Math.max(0, 1 - s.x / s.z) * .55; col[b].set(q.col[0] * e, q.col[1] * e, q.col[2] * e); const f = e * 90 / q.D * .35; R += q.col[0] * f; G += q.col[1] * f; B += q.col[2] * f; if (s.x > s.z * 1.2) { FW.list[b] = null; s.x = -9; col[b].set(0, 0, 0); } }
  SCN.flash = [R, G, B];
}

// ---- 毎コマ ----
SCN.reset = () => { SCN.n = SCN.p = 0; SCN.flash = [0, 0, 0]; FW.next = .4; FW.show = 0; for (let b = 0; b < NB; b++) { FW.list[b] = null; if (FW.sh) FW.sh.value[b].x = -9; U.uFwC.value[b].set(0, 0, 0); } if (S) SCN.apply(); };
SCN.tick = dt => {
  if (!S || SCN.co !== COAST) return; const c = player;
  if (state === 'title' && SCN.p > 0) SCN.reset();
  if (state === 'race' && c && c.lap >= 1) SCN.p = Math.max(SCN.p, Math.min(3, c.done ? 3 : c.lap - 1 + c.idx / N));
  const t = key(TIME, SCN.p); SCN.n += clamp(t - SCN.n, -dt * .11, dt * .11); if (SCN.force !== undefined) SCN.n = SCN.force;
  tickFw(dt, SCN.n > .93 && (state === 'race' || state === 'result')); SCN.apply();
};
const _c = new T.Color(), _d = V3(0, 0, 0);
SCN.apply = () => {
  if (!S) return; const n = SCN.n, hi = !!(window.GFX && GFX.on), dusk = ss(0, .5, n), night = ss(.52, 1, n), lamp = ss(.34, .47, n), F = SCN.flash || [0, 0, 0];
  const A = key(AMB, n), G = key(GLOW, n); U.uAmb.value.set(A[0] + F[0] * .10, A[1] + F[1] * .10, A[2] + F[2] * .10); U.uGlow.value.set(G[0], G[1], G[2]); U.uDN.value.set(dusk, night, n < .5 ? 1 - ss(.2, .5, n) : ss(.62, 1, n) * .6, lamp);
  if (n < .6) { SCN.sun.copy(EVE); SCN.sun.y = mix(EVE.y, -.045, ss(0, .56, n)); SCN.sun.normalize(); } else SCN.sun.copy(MOON);
  SCN.shadow.copy(SCN.sun); if (SCN.shadow.y < .14) { SCN.shadow.y = .14; SCN.shadow.normalize(); }
  // 街灯・灯台・車のライト
  S.bulbM.color.setRGB(mix(.12, hi ? 7 : 1.4, lamp), mix(.12, hi ? 4.3 : 1, lamp), mix(.12, hi ? 1.9 : .5, lamp)); S.glow.visible = lamp > .01; S.glow.material.opacity = lamp * (hi ? .42 : .8);
  S.pool.visible = !hi && lamp > .01; S.pool.material.opacity = lamp * .75;
  if (S.beam) { S.beam.visible = lamp > .01; S.beam.rotation.y = performance.now() / 1000 * .55; S.beamM.uniforms.k.value = lamp * mix(.26, .20, night); S.eye.material.opacity = lamp; }
  for (const c of cars) { if (lamp > .3 && !c.nightL) { c.nightL = carLights(c.g, 4.3, 1.8); c.nightL.userData.scn = 1; if (c.bike) c.nightL.scale.setScalar(.5); } if (c.nightL) { c.nightL.visible = lamp > .3; const p = c.nightL.children[4]; if (p) p.visible = !(hi && c === player); if (c.nightL.userData.scn) c.nightL.children.forEach((q, k) => { q.material.opacity = k === 4 ? (hi ? .2 : .32) : k % 2 ? (hi ? .30 : .9) : (hi ? .55 : .95); }); } }
  if (player) { _d.set(-Math.sin(player.h), -.13, -Math.cos(player.h)).normalize(); const p = player.pos; U.uHead.value.set(p.x + _d.x * 1.9, p.y + .75, p.z + _d.z * 1.9, lamp); if (player.g.rotation.x) _d.y += Math.sin(player.g.rotation.x) * .8; U.uHeadD.value.copy(_d).normalize(); }
  FW.H && (FW.H.value = (hi && GFX.rtH ? GFX.rtH() : renderer.domElement.height) / (2 * Math.tan(camera.fov * Math.PI / 360)));
  // three.js のライト（車など）
  const si = key(SUNI, n), sc = key(SUNC, n), B = S.bn;
  if (hi) { sun.intensity = 3 * si; sun.color.setRGB(...sc); S.dome.visible = false; }
  else { const k = (A[0] + A[1] + A[2]) / 3; sun.intensity = B.si * si; _c.setRGB(...sc); sun.color.copy(B.sc).lerp(_c, dusk); hemiL.intensity = B.hi * mix(1, .30, 1 - k); hemiL.color.copy(B.hc).lerp(_c.setRGB(.42, .5, .9), dusk);
    const q = key([[0, [1, 1, 1]], [.5, [.60, .50, .66]], [1, [.30, .36, .56]]], n); _c.setRGB(...q); for (const m of S.tint) m.color.copy(_c);
    const fg = key([[.5, [.30, .20, .30]], [1, [.022, .032, .07]]], n); _c.setRGB(...fg); scene.fog.color.copy(B.fog).lerp(_c, dusk); if (B.bg && scene.background.isColor) scene.background.copy(B.bg).lerp(_c, dusk); S.dome.visible = dusk > 0; S.dome.material.uniforms.k.value = dusk; }
};
SCN.kit = {V3, mix, clamp, ss, key, box, geoOf, lightMap, buildFw, tickFw, FW, boom};   // src/laps/laps.js と共用
if (typeof COURSE !== 'undefined' && COURSE && COURSE.coast) SCN.build(COURSE);
})();
