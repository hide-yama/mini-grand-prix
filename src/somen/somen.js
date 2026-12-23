// ================= 🎋 流しそうめん（竹林の樋を下り、ガラスの大皿でゴール。景色はすべてここで組み立てる） =================
// 直すときは src/somen/somen.js を直して python3 src/somen/inject.py（index.html の SOMEN-BEGIN〜END に入る）
// 縮尺：車 4m ＝ 1.5cm のミニカー。竹の太さ約28m、竹の葉の長さ約27m になる。
var SOMEN = null, PIPE = null;
function pipeIn(i) { if (!PIPE) return false; for (const [a, b] of PIPE.rs) if (i >= a && i <= b) return true; return false; }
function pipeY(lat) { const R = PIPE.R, d = Math.min(R, Math.max(0, Math.abs(lat) - HALF)); return R - Math.sqrt(R * R - d * d); }
function pipeSlope(lat) { const R = PIPE.R, d = Math.min(R * .98, Math.max(0, Math.abs(lat) - HALF)); return Math.atan2(d, Math.sqrt(R * R - d * d)); }
// ふちを越えたら、ぶつからずに飛び上がって同じ側面へ戻る（スノーボードのハーフパイプ）。c.pj＝飛んでいる間の記録
const PJ = {G: 19, LAND: 3.4, MIN: 2.2, IN: .26};   // 重力・戻ってくる所（HALF から m）・飛ぶのに要る外向きの速さ・戻るときの内向きの角度
function pipeLip(c, lat, lim) {
  const sg = Math.sign(lat), th = hdg(c.idx), rel = Math.atan2(Math.sin(c.h - th), Math.cos(c.h - th)), out = -Math.sin(rel) * sg * c.v + (c.latV || 0) * sg;   // out＝外向きの速さ
  if (!c.remote && !c.air && out > PJ.MIN && c.v > 9 && !(c.spin > 0)) {
    const i0 = c.idx, base = P[i0].y + (P[(i0 + 1) % N].y - P[i0].y) * Math.max(0, Math.min(1, tmpV.subVectors(c.pos, P[i0]).dot(TAN[i0]) / SEG)), vy = Math.min(13.5, 8 + out * .42), y0 = Math.max(2.4, Math.min(pipeY(lim), c.pos.y - base)), T1 = pipeAirT(vy, y0 - pipeY(HALF + PJ.LAND)), fv = (flowAt(c) || [0])[0], n = Math.ceil((c.v + fv + 4) * (T1 + .35) / SEG); let ok = Math.abs(rel) < 2;
    for (let k = 0; k <= n && ok; k++) { const i = (c.idx + k) % N; if (!pipeIn(i) || (FALLM[i] & 4) || RAMP[i] > 0) ok = false; }   // すき間や樋の終わりの手前では飛ばない
    if (ok) {
      if (c.drifting) { const lv = driftLv(c.driftCharge); if (lv) c.boost = Math.max(c.boost, FEEL.DASH[lv - 1]); c.drifting = false; c.driftCharge = 0; }
      if (c.drPrev) c.trBuf = .25;   // ドリフトボタンを押したまま飛び出しても技になる
      c.pj = {sg, t: 0, T: T1, l0: lim, y0, vy, fv, top: vy * vy / (2 * PJ.G), h0: rel}; c.air = true; c.airT = 0; c.latV = 0; c.pos.y += .05;
      for (let q = 0; q < 22; q++) { const b = .75 + Math.random() * .25; spray.emit(c.pos.x, c.pos.y + .1, c.pos.z, SIDE[c.idx].x * sg * Math.random() * 3 + TAN[c.idx].x * c.v * .5 * Math.random(), 4 + Math.random() * vy * .8, SIDE[c.idx].z * sg * Math.random() * 3 + TAN[c.idx].z * c.v * .5 * Math.random(), .7, b * .92, b * .97, b); }
      if (c === player) { audio.beep(300, .16, 'sine', .12); gpVibrate(.25, 60); }
      return;
    }
  }
  // 勢いがないときは、ふちに沿ってすべり、向きだけゆっくり内へ
  c.pos.addScaledVector(SIDE[c.idx], sg * lim - lat); c.latV = Math.min(0, (c.latV || 0) * sg) * sg - sg * 1.2;
  if (Math.abs(rel) < 1.6) c.h += (sg * .10 - rel) * .16; else if (c.v < 6) c.pos.addScaledVector(SIDE[c.idx], -sg * .1);
}
function pipeAirT(vy, drop) { return (vy + Math.sqrt(vy * vy + 2 * PJ.G * drop)) / PJ.G; }
function pipeFly(c, lat, dt) {   // 飛んでいる間：道に沿って進みながら、少し外へふくらんで側面へ戻る。true＝着地した
  const J = c.pj, i = c.idx; J.t += dt; const u = Math.min(1, J.t / J.T), e = u * u * (3 - 2 * u), l = J.l0 + (HALF + PJ.LAND - J.l0) * e + Math.sin(Math.PI * u) ** 2 * 1.1;
  c.pos.addScaledVector(SIDE[i], J.sg * l - lat).addScaledVector(TAN[i], J.fv * dt); c.fv = J.fv;
  const th = hdg(i), rel = Math.atan2(Math.sin(c.h - th), Math.cos(c.h - th)); c.h += (J.sg * PJ.IN - rel) * Math.min(1, dt * (2.2 + 5 * u));   // 頂上あたりで、車の向きが下りへ変わる
  c.bankT = J.sg * (pipeSlope(HALF + PIPE.lim) * (1 - e) + pipeSlope(HALF + PJ.LAND) * e);
  const base = P[i].y + (P[(i + 1) % N].y - P[i].y) * Math.max(0, Math.min(1, tmpV.subVectors(c.pos, P[i]).dot(TAN[i]) / SEG)); c.vy = J.vy - PJ.G * J.t; c.pos.y = base + J.y0 + J.vy * J.t - PJ.G / 2 * J.t * J.t;
  c.gy = base + pipeY(l);
  if (u < 1 && (u < .6 || c.pos.y > c.gy)) return false;
  c.pos.y = c.gy; c.air = false; c.pj = null; c.vy = 0; c.latV = -J.sg * 2.5; c.v += 1.2;   // 斜面にそって下りるので、はずまない
  for (let q = 0; q < 26; q++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 4, b = .75 + Math.random() * .25; spray.emit(c.pos.x, c.pos.y + .3, c.pos.z, Math.cos(a) * r + TAN[i].x * c.v * .5, 2.5 + Math.random() * 4, Math.sin(a) * r + TAN[i].z * c.v * .5, .7, b * .92, b * .97, b); }
  if (c === player) { audio.beep(110, .12, 'sine', .12); gpVibrate(.4, 80); if (!c.trCount) feelPop('エア ' + J.top.toFixed(1) + 'm', '#bfeaff'); }
  return true;
}

const SM = {sun: new T.Vector3(.34, .66, -.67).normalize(), U: null, H: 400};
// ---------------- 共通の光（日ざし・空・竹の影・もや） ----------------
SM.GL = `
uniform vec3 uSun; uniform float uTime; uniform sampler2D uNz; uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uCars[8];
const vec3 SUNC = vec3(3.25, 2.85, 2.2);
float smUn(vec4 c){ return dot(c, vec4(1., 1./255., 1./65025., 1./16581375.)); }
float smH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float smShadow(vec3 w, float bias){   // 竹と葉の影（はじめに1回だけ作った地図を読む）
  vec3 q = (uShM * vec4(w, 1.)).xyz * .5 + .5; if (q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998) return 1.;
  float a = smH(gl_FragCoord.xy) * 6.283, s = 0.; vec2 d = vec2(cos(a), sin(a)) * SHR;
  s += step(q.z - bias, smUn(texture2D(uSh, q.xy + d))); s += step(q.z - bias, smUn(texture2D(uSh, q.xy - d)));
  d = vec2(-d.y, d.x) * .55; s += step(q.z - bias, smUn(texture2D(uSh, q.xy + d))); s += step(q.z - bias, smUn(texture2D(uSh, q.xy - d)));
  return s * .25;
}
float smCar(vec3 w){   // 車の影
  float k = 1.; for (int i = 0; i < 8; i++) { vec4 c = uCars[i]; vec3 d = w - c.xyz; if (dot(d, d) > 60.) continue; float up = max(-d.y + .6, 0.) / uSun.y; vec2 g = d.xz + uSun.xz * up;
    float cs = cos(c.w), sn = sin(c.w); vec2 l = vec2(g.x * cs - g.y * sn, g.x * sn + g.y * cs); vec2 e = abs(l) - vec2(.62, 1.55); float r = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    k *= mix(.30, 1., smoothstep(-.35, .55, r)); } return k;
}
vec3 smAmb(vec3 n){ return mix(vec3(.17,.20,.075), vec3(.40,.60,.82), n.y * .5 + .5); }
vec3 smSky(vec3 d){
  float h = max(d.y, 0.), g = max(dot(d, uSun), 0.);
  vec3 c = mix(vec3(.62,.86,1.02), vec3(.105,.32,.80), pow(smoothstep(0., .85, h), .62)); c += vec3(1.,.86,.55) * (pow(g, 9.) * .30 + pow(g, 90.) * .9);
  if (d.y > .02) {   // 入道雲
    vec2 a = vec2(atan(d.z, d.x) * 1.9, d.y * 3.4); float t = uTime * .0012; vec2 p = a + vec2(t, 0.);
    float n = texture2D(uNz, p * .16).r * .62 + texture2D(uNz, p * .47).g * .28 + texture2D(uNz, p * 1.5).b * .13;
    float top = .30 + .26 * texture2D(uNz, vec2(a.x * .11, .3)).g, den = smoothstep(.44, .56, n + (top - d.y) * .55 - .06) * smoothstep(.01, .06, d.y);
    vec2 q = p + vec2(0., .22); float n2 = texture2D(uNz, q * .16).r * .62 + texture2D(uNz, q * .47).g * .28 + texture2D(uNz, q * 1.5).b * .13;
    float lit = clamp(.62 + (n - n2) * 3.2 + d.y * .4, 0., 1.); c = mix(c, mix(vec3(.62,.72,.86), vec3(1.75,1.68,1.56), lit) + vec3(.8,.6,.3) * pow(g, 12.), den * .96); }
  return c;
}
vec3 smEnv(vec3 d){   // 水・竹・ガラスに映る景色：空と、頭の上の竹の葉
  vec3 c = smSky(normalize(vec3(d.x, abs(d.y) + .02, d.z))); vec2 p = d.xz / (abs(d.y) + .25);
  float l = smoothstep(.42, .60, texture2D(uNz, p * vec2(.31, .55)).r * .6 + texture2D(uNz, p * vec2(1.3, .8)).g * .45) * smoothstep(.98, .5, d.y);
  return mix(c, vec3(.22,.38,.11) + vec3(.35,.5,.08) * pow(max(dot(d, uSun), 0.), 3.), l * .72);
}
vec3 smFog(vec3 c, vec3 w){
  vec3 d = w - cameraPosition; float L = length(d); vec3 v = d / max(L, .01); float g = max(dot(v, uSun), 0.);
  vec3 hz = mix(vec3(.34,.54,.36), vec3(.56,.80,.98), smoothstep(-.25, .22, v.y)) + vec3(1.0,.80,.42) * pow(g, 5.) * .55;
  float f = 1. - exp(-pow(L * .00085, 1.4)); f = max(f, (1. - exp(-L * .0010)) * smoothstep(120., -20., w.y) * .55); return mix(c, hz, clamp(f, 0., .93));
}
`;
SM.OUT = `
gl_FragColor.rgb *= .80;
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
SM.VS = `
varying vec3 vW, vN; varying vec4 vA;
attribute vec4 aA;
void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vA = aA; gl_Position = projectionMatrix * viewMatrix * w; }`;
// 竹（樋の外がわ・竹林・脚）：vA = [まわりの位置, 長さ方向 m, 節までの距離 m, 色ちがい]
SM.BAMBOO = `
vec3 smBamboo(vec4 A, vec3 N, vec3 w, float sh){
  vec3 V = normalize(cameraPosition - w); vec2 q = vec2(A.x, A.y);
  float n1 = texture2D(uNz, vec2(q.x * .5, q.y * .0035) + A.w).r, fib = texture2D(uNz, vec2(q.x * 3.1, q.y * .009)).b, spot = texture2D(uNz, vec2(q.x * .9, q.y * .02) + A.w * 3.).g;
  vec3 alb = mix(vec3(.095,.235,.030), vec3(.27,.36,.055), smoothstep(.25, .8, n1 * .7 + A.w * .45)); alb *= .80 + .40 * fib;
  alb = mix(alb, vec3(.42,.36,.12), smoothstep(.62, .85, spot) * .5);
  float nd = A.z; alb = mix(alb, vec3(.50,.58,.42), smoothstep(-5.5, -.9, nd) * (1. - smoothstep(-.9, -.5, nd)) * .62);   // 節の下の白い粉
  alb = mix(alb, vec3(.10,.085,.03), (1. - smoothstep(.12, .42, abs(nd))) * .75);
  float d = max(dot(N, uSun), 0.), F = pow(1. - max(dot(N, V), 0.), 5.); vec3 H = normalize(V + uSun);
  vec3 c = alb * (SUNC * d * sh + smAmb(N) * .95); c += smEnv(reflect(-V, N)) * (.035 + F * .55) * (.6 + .4 * fib);
  c += SUNC * pow(max(dot(N, H), 0.), 70.) * .55 * sh * (.5 + fib * .8);
  return c; }`;
SM.mat = (fs, o) => new T.ShaderMaterial(Object.assign({uniforms: SM.U, vertexShader: SM.VS, fragmentShader: 'varying vec3 vW, vN; varying vec4 vA;\n#define SHR ' + SM.shr + '\n' + SM.GL + fs + SM.OUT, extensions: {derivatives: true}}, o || {}));
SM.vmat = (vs, fs, o) => new T.ShaderMaterial(Object.assign({uniforms: SM.U, vertexShader: vs, fragmentShader: '#define SHR ' + SM.shr + '\n' + SM.GL + fs + SM.OUT, extensions: {derivatives: true}}, o || {}));

function smNoise() {   // くり返せる模様 512
  const n = 512, mk = (f0, oct, seed, gain) => { const out = new Float32Array(n * n); let amp = 1, s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let o = 0; o < oct; o++) { const f = f0 << o; if (f > n / 2) break; const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R();
      for (let y = 0; y < n; y++) { const v = y / n * f, j = Math.floor(v), tv = v - j, b = tv * tv * (3 - 2 * tv), r0 = j % f * f, r1 = (j + 1) % f * f; for (let x = 0; x < n; x++) { const u = x / n * f, i = Math.floor(u), tu = u - i, a = tu * tu * (3 - 2 * tu), i1 = (i + 1) % f, i0 = i % f; out[y * n + x] += amp * ((g[r0 + i0] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i0] * (1 - a) + g[r1 + i1] * a) * b); } } amp *= gain; }
    let lo = 1e9, hi = -1e9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out; };
  const a = mk(4, 7, 11, .55), b = mk(8, 6, 77, .6), c = mk(32, 4, 401, .7), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const smR = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// 道のりの長さ d の場所（なめらかにつなぐ）
function smAt(d, o) { const f = d / SEG, q = Math.floor(f), t = f - q, i = (q + N) % N, k = (i + 1) % N, a = P[i], b = P[k], s = SIDE[i], u = SIDE[k]; o = o || {}; o.x = a.x + (b.x - a.x) * t; o.y = a.y + (b.y - a.y) * t; o.z = a.z + (b.z - a.z) * t; let sx = s.x + (u.x - s.x) * t, sz = s.z + (u.z - s.z) * t; const l = Math.hypot(sx, sz) || 1; o.sx = sx / l; o.sz = sz / l; o.gr = (b.y - a.y) / SEG; return o; }
function smGeo(pos, nor, aa, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(aa, 4)); g.setIndex(idx); return g; }
// 断面 prof = [横, 高さ, 法線横, 法線上, 断面の長さ] を道に沿って押し出す。rows = [道のり, ふくらみ, 節までの距離]
function smSweep(prof, rows, vary, up) { const pos = [], nor = [], aa = [], idx = [], m = prof.length, o = {}; rows.forEach(([d, puff, nd], r) => { smAt(d, o); for (const [l, y, nx, ny, s] of prof) { pos.push(o.x + o.sx * (l + nx * puff), o.y + y + ny * puff + (up || 0), o.z + o.sz * (l + nx * puff)); nor.push(o.sx * nx, ny, o.sz * nx); aa.push(s, d, nd, vary); } if (r) for (let j = 0; j < m - 1; j++) { const a = (r - 1) * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } }); return smGeo(pos, nor, aa, idx); }
const SM_NODE = 34;   // 節の間かく m
function smRows(d0, d1, step) {   // 節のところだけ細かく切る
  const S = new Set(); for (let d = d0; d < d1; d += step) S.add(+d.toFixed(2)); S.add(+d1.toFixed(2)); for (let k = Math.ceil((d0 - 8) / SM_NODE); k * SM_NODE < d1 + 2; k++) for (const e of [-2.2, -1.1, -.55, 0, .55, 1.1, 2.2]) { const d = k * SM_NODE + 8 + e; if (d > d0 && d < d1) S.add(+d.toFixed(2)); }
  return [...S].sort((a, b) => a - b).map(d => { const k = Math.round((d - 8) / SM_NODE), nd = d - 8 - k * SM_NODE; return [d, Math.exp(-nd * nd * 1.1) * .62, nd]; });
}

// ---------------- 樋（竹を半分に割ったもの）と、中を流れる水 ----------------
function smPipe(add, cast) {
  const R = PIPE.R, W = 1.15, A = 1.50, K = 12, inn = [], out = [], wat = [];
  for (let k = K; k >= 1; k--) { const a = k / K * A; inn.push([-(HALF + R * Math.sin(a)), R - R * Math.cos(a), Math.sin(a), Math.cos(a), -(HALF + R * a)]); }
  for (let j = 0; j <= 8; j++) { const l = -HALF + 2 * HALF * j / 8; inn.push([l, 0, 0, 1, l]); }
  for (let k = 1; k <= K; k++) { const a = k / K * A; inn.push([HALF + R * Math.sin(a), R - R * Math.cos(a), -Math.sin(a), Math.cos(a), HALF + R * a]); }
  for (let k = -16; k <= 16; k++) { const a = k / 16 * 1.62, w = HALF + R + W, h = R + W + .9; out.push([Math.sin(a) * w, R - Math.cos(a) * h, Math.sin(a) * .86, -Math.cos(a), a * 11]); }   // 外がわ：だ円
  for (const q of out) { const l = Math.hypot(q[2], q[3]); q[2] /= l; q[3] /= l; }
  for (const q of inn) if (q[1] < 1.6) wat.push([q[0] * .995, q[1], q[2] * .4, 1, q[4]]);
  const mo = SM.mat(SM.BAMBOO + `void main(){ vec3 N = normalize(vN); float sh = smShadow(vW + N * .9, .0016); vec3 c = smBamboo(vA * vec4(.11,1.,1.,1.), N, vW, sh); gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide});
  const mi = SM.mat(`void main(){
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float s = vA.x, d = vA.y, as = abs(s), near = exp(-length(cameraPosition - vW) * .012);
      vec3 a = texture2D(uNz, vec2(s * .085, d * .0045)).rgb, b = texture2D(uNz, vec2(s * .62, d * .011)).rgb, e = texture2D(uNz, vec2(s * .24, d * .06)).rgb;
      vec3 alb = mix(vec3(.60,.45,.20), vec3(.72,.61,.36), a.r * .6 + b.g * .45); alb *= .80 + .30 * b.b; alb = mix(alb, vec3(.62,.60,.27), smoothstep(.55,.8, a.g) * .5);   // 割った竹の肌：すじと青み
      float nd = vA.z; alb = mix(alb, vec3(.46,.33,.13), (1. - smoothstep(.25, .75, abs(nd) + (e.g - .5) * .5)) * .72); alb = mix(alb, vec3(.98,.92,.70), (1. - smoothstep(.0, 1.6, abs(nd - 1.5))) * .35);   // 節のあと
      float wl = 9.6 + (texture2D(uNz, vec2(d * .021 - uTime * .22, .2)).g - .5) * 2.6, wet = 1. - smoothstep(wl - .1, wl + 1.5, as); alb *= mix(vec3(1.), vec3(.70,.72,.60), wet);
      float sh = smShadow(vW + N * .5, .0012) * smCar(vW), dl = max(dot(N, uSun), 0.);
      vec2 q = vec2(s * .16, d * .10 - uTime * 1.05); float c1 = texture2D(uNz, q * .55 + vec2(uTime * .02, 0.)).g, c2 = texture2D(uNz, q * .47 + vec2(.37 - uTime * .025, uTime * .17)).g; float cau = pow(1. - min(abs(c1 - c2) * 4.6, 1.), 5.);   // 水底にゆれる光のあみ
      vec3 L = SUNC * dl * sh; L *= 1. + (cau * 2.1 - .28) * wet * (.35 + .65 * near);
      float ao = mix(1., .62 + .38 * smoothstep(0., 5.5, vW.y - vW.y + max(as - 8., 0.) * .9), .45);
      vec3 bounce = vec3(.62,.46,.20) * (.16 + .30 * smoothstep(8.,14., as)); vec3 c = alb * (L + (smAmb(N) * 1.55 + bounce) * ao);
      vec3 H = normalize(V + uSun); c += SUNC * sh * pow(max(dot(N, H), 0.), 90.) * wet * smoothstep(8.2, 9., as) * 1.2;
      gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide});
  const mw = SM.mat(`uniform float uFlow; void main(){
      vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW), s = vA.x, d = vA.y, as = abs(s), nr = exp(-dist * .018), md = exp(-dist * .005);
      float t = uTime, v = 7.5 * uFlow; float bend = (texture2D(uNz, vec2(s * .03, d * .006 - t * .06)).r - .5) * 5.;
      vec2 q1 = vec2((s + bend) * .115, (d - t * v) * .034), q2 = vec2((s - bend) * .26, (d - t * v * 1.35) * .062), q3 = vec2(s * .9, (d - t * v * 1.2) * .33);
      float e = .012; vec3 a = texture2D(uNz, q1).rgb, b = texture2D(uNz, q2).rgb, c3 = texture2D(uNz, q3).rgb;
      vec2 g = vec2(texture2D(uNz, q1 + vec2(e,0.)).g - a.g, texture2D(uNz, q1 + vec2(0.,e)).g - a.g) * 1.5 * mix(.35, 1., md) + vec2(texture2D(uNz, q2 + vec2(e,0.)).g - b.g, texture2D(uNz, q2 + vec2(0.,e)).g - b.g) * 1.3 * md * md + vec2(texture2D(uNz, q3 + vec2(e,0.)).r - c3.r, texture2D(uNz, q3 + vec2(0.,e)).r - c3.r) * .7 * nr;
      float nd = vA.z, st = sin(nd * 1.9 - .6) * exp(-nd * nd * .06) * smoothstep(-1.5, .5, nd + 1.) * .16; g.y += st;   // 節の下で水がもり上がる
      vec3 N0 = normalize(vN), S = normalize(vec3(-dFdy(vW).x, 0., -dFdy(vW).z)); vec3 X = normalize(dFdx(vW) * dFdy(d) - dFdy(vW) * dFdx(d) + 1e-6), Y = normalize(cross(N0, X)); vec3 N = normalize(N0 - X * g.x * 1.15 - Y * g.y * 1.15);
      if (dot(N, V) < .02) N = normalize(N + V * .1);
      float F = .02 + .50 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N); vec3 env = mix(smEnv(R), smSky(normalize(vec3(R.x, abs(R.y) + .15, R.z))), .55); float sh = smShadow(vW + vec3(0.,.6,0.), .0016) * smCar(vW);
      vec3 spec = SUNC * (pow(max(dot(R, uSun), 0.), 520.) * 26. + pow(max(dot(R, uSun), 0.), 60.) * .55) * sh;
      float lace = smoothstep(.66, .82, c3.r * .40 + b.g * .46 + a.r * .30), edge = smoothstep(7.4, 9.4, as) , crest = smoothstep(.55, .9, exp(-pow(nd - 1.3, 2.) * .55)) * .75, fast = smoothstep(.60, .72, b.r * .55 + a.g * .5);
      float foam = clamp(lace * (.10 + edge * .75 + crest) + fast * .15 * lace + edge * smoothstep(.48,.62, c3.r * .5 + b.g * .5) * .55 + crest * smoothstep(.4,.62, c3.g) * .5, 0., 1.);
      foam *= mix(.30, 1., md) * mix(.62, 1., sh); vec3 tint = vec3(.16,.62,.78) * (smAmb(vec3(0.,1.,0.)) + SUNC * .22 * sh);
      vec3 fc = vec3(.93,.97,1.) * (SUNC * .42 * (sh * .8 + .12) + smAmb(vec3(0.,1.,0.)) * .55); float body = .11 + .08 * smoothstep(.4,.7, a.g);
      float al = clamp(F + body, 0., 1.); vec3 c = (env * F + tint * body) / al; c = mix(c, fc, foam); al = mix(al, .93, foam); c += spec / max(al, .25); al *= 1. - smoothstep(9.3, 10.4, as + (b.g - .5) * 1.8) ; 
      gl_FragColor = vec4(smFog(c, vW), al);`, {transparent: true, depthWrite: false, side: T.DoubleSide});
  const mc = SM.mat(`void main(){ float sh = smShadow(vW + vec3(0.,.8,0.), .0014); vec3 N = normalize(vN); if (dot(N, cameraPosition - vW) < 0.) N = -N; vec3 a = texture2D(uNz, vec2(vA.x * .3, vA.y * .02)).rgb, b = texture2D(uNz, vW.xz * .9 + vW.y).rgb;
      vec3 alb = mix(vec3(.86,.78,.50), vec3(.66,.62,.30), a.g) * (.72 + .5 * b.b); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N)); gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide});
  SM.water = [];
  PIPE.rs.forEach(([i0, i1], k) => {
    const d0 = i0 * SEG, d1 = i1 * SEG, rows = smRows(d0, d1, SEG);
    const o = add(new T.Mesh(smSweep(out, rows, .15 + k * .5), mo)); cast(o); add(new T.Mesh(smSweep(inn, rows.map(r => [r[0], 0, r[2]]), 0), mi));
    const w = add(new T.Mesh(smSweep(wat, rows.map(r => [r[0], 0, r[2]]), 0, .16), mw)); w.renderOrder = 2; SM.water.push(w);
    for (const sg of [-1, 1]) { const p = sg < 0 ? inn[0] : inn[inn.length - 1], q = sg < 0 ? out[0] : out[out.length - 1]; add(new T.Mesh(smSweep([[p[0], p[1], 0, 1, 0], [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + .12, 0, 1, 1], [q[0], q[1], 0, 1, 2]], rows.map(r => [r[0], 0, r[2]]), 0), mc)); }   // ふち
    for (const [d, dir] of [[d0, -1], [d1, 1]]) { const f = smAt(d), pos = [], nor = [], aa = [], idx = [], M = 33; for (let j = 0; j < M; j++) { const u = j / (M - 1), t = u * (inn.length - 1), a = Math.floor(t), b = Math.min(inn.length - 1, a + 1), x = inn[a][0] + (inn[b][0] - inn[a][0]) * (t - a), y = inn[a][1] + (inn[b][1] - inn[a][1]) * (t - a); const q = out[Math.min(32, j)];   // 切り口
        for (const [l, h, e] of [[x, y, 0], [q[0], q[1], 3]]) { pos.push(f.x + f.sx * l, f.y + h, f.z + f.sz * l); nor.push(-f.sz * -dir, 0, f.sx * -dir); aa.push(e, j * 40, 0, 0); } if (j) { const a = j * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1); } } add(new T.Mesh(smGeo(pos, nor, aa, idx), mc)); }
  });
  // ジャンプ台：割り竹を並べた板
  for (const [a, b] of COURSE._ramps) { const prof = []; for (let k = 0; k < 16; k++) { const x0 = -HALF + .5 + k * (2 * HALF - 1) / 16, w = (2 * HALF - 1) / 16; for (let j = 0; j <= 4; j++) { const u = j / 4 * 2 - 1; prof.push([x0 + w * (j / 4), .22 * Math.sqrt(Math.max(0, 1 - u * u)) + .05, u * .8, 1, k * 7 + j]); } }
    const rows = []; for (let i = a; i <= b; i += .5) rows.push([i * SEG, 0, 9]); const g = smSweep(prof, rows, .3), p = g.attributes.position, m = prof.length; rows.forEach(([d], r) => { const f = d / SEG, i = Math.floor(f), h = RAMP[i] + ((RAMP[Math.min(i + 1, b)] || 0) - RAMP[i]) * (f - i); for (let j = 0; j < m; j++) p.setY(r * m + j, p.getY(r * m + j) + h); });
    const o = add(new T.Mesh(g, SM.mat(SM.BAMBOO + `void main(){ vec3 N = normalize(vN); float sh = smShadow(vW + N * .9, .0014) * smCar(vW); vec3 c = smBamboo(vec4(vA.x, vA.y * 3., 9., .5), N, vW, sh); float k = step(.5, fract((vA.y + abs(vA.x - 56.) * .06) * .16)); c = mix(c, vec3(.75,.05,.03) * (SUNC * max(N.y * uSun.y, 0.) * sh + smAmb(N)), k * .85); gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide}))); o.name = 'Ramp'; }
}

// ---------------- 竹林・葉・脚・地面 ----------------
function smCulm(r, h, node, seg, taper) {   // 1本の竹（まっすぐ上へ、節つき）
  const pos = [], nor = [], aa = [], idx = [], ys = []; for (let y = 0; y < h; y += node) for (const e of [0, .5, 1, 1.6, node * .5, node - 1]) if (y + e < h) ys.push(y + e); ys.push(h);
  ys.forEach((y, k) => { let nd = y - Math.round(y / node) * node; const rr = (r * (1 - taper * y / h)) + Math.exp(-nd * nd * 1.1) * r * .05; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.2832; pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); nor.push(Math.cos(a), 0, Math.sin(a)); aa.push(j / seg * 8, y, nd, 0); } if (k) for (let j = 0; j < seg; j++) { const a = (k - 1) * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } });
  return smGeo(pos, nor, aa, idx);
}
function smLeafGeo() { const pos = [], nor = [], aa = [], idx = [], S = 6; for (let i = 0; i <= S; i++) { const t = i / S, w = Math.pow(Math.sin(Math.PI * Math.min(1, .06 + t * .94)), .8) * (1 - t * .35) * .5, dr = -t * t * .30; for (const [x, up, ny] of [[-w, .06 * w * 4, .35], [0, 0, 0], [w, .06 * w * 4, -.35]]) { pos.push(x * .15, dr + up * .12, t); const l = Math.hypot(ny, 1, .3); nor.push(ny / l, 1 / l, .3 / l); aa.push(x / (w || 1), t, 0, 0); } } for (let i = 0; i < S; i++) { const b = i * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); } return smGeo(pos, nor, aa, idx); }
SM.LEAFV = `attribute vec4 aA; attribute vec3 aT; varying vec3 vW, vN, vT; varying vec4 vA; uniform float uTime;
void main(){ vec4 o = instanceMatrix * vec4(0.,0.,0.,1.); vec3 p = position; float ph = o.x * .13 + o.z * .17; p.y += sin(uTime * 1.3 + ph + p.z * 2.) * .05 * p.z; p.x += sin(uTime * .9 + ph * 1.7) * .04 * p.z; vec4 w = instanceMatrix * vec4(p, 1.); w.xyz += vec3(sin(uTime * .55 + o.x * .01), sin(uTime * .8 + ph) * .4, cos(uTime * .47 + o.z * .01)) * 1.1 * WIND;
  vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vA = aA; vT = aT; gl_Position = projectionMatrix * viewMatrix * w; }`;
SM.LEAFF = `varying vec3 vW, vN, vT; varying vec4 vA; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float f = 1.; if (dot(N, V) < 0.) { N = -N; f = -1.; }
  float x = vA.x, t = vA.y, vein = .84 + .16 * smoothstep(.2, .6, abs(fract(x * 5.) - .5) * 2.), mid = 1. - smoothstep(.02, .09, abs(x)); vec3 alb = vT * vein * (.85 + .3 * texture2D(uNz, vec2(x * .2, t * 1.5) + vW.xz * .002).g); alb = mix(alb, vT * 1.7 + .05, mid * .6); alb = mix(alb, vec3(.36,.26,.08), smoothstep(.86, 1., t) * .7 * DRY);
  float sh = smShadow(vW + uSun * 5., .0022), d = dot(N, uSun); vec3 c = alb * (SUNC * max(d, 0.) * sh + smAmb(N) * .9); c += alb * vec3(1.35,1.30,.42) * SUNC * max(-d, 0.) * sh * .95 * (1. - DRY * .7); float F = pow(1. - max(dot(N, V), 0.), 5.); c += smEnv(reflect(-V, N)) * (.03 + F * .30); c += SUNC * pow(max(dot(N, normalize(V + uSun)), 0.), 40.) * .25 * sh;
  gl_FragColor = vec4(smFog(c, vW), 1.);`;
function smLeaves(list, o, dry, wind) {   // list = [x,y,z, 向き, たれ, ひねり, 長さ, [色]]
  const g = o.geo.clone(), n = list.length, T3 = new Float32Array(n * 3), im = new T.InstancedMesh(g, SM.vmat(SM.LEAFV.replace('WIND', wind.toFixed(1)), SM.LEAFF.replace(/DRY/g, dry.toFixed(1)), {side: T.DoubleSide}), n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), p = new T.Vector3(), s = new T.Vector3();
  list.forEach((l, k) => { e.set(l[4], l[3], l[5]); q.setFromEuler(e); m.compose(p.set(l[0], l[1], l[2]), q, s.set(l[6], l[6], l[6])); im.setMatrixAt(k, m); T3.set(l[7], k * 3); }); g.setAttribute('aT', new T.InstancedBufferAttribute(T3, 3)); im.frustumCulled = false; return im;
}
function smGrove(add, cast) {
  const R = smR(4242), all = [], clear = (x, z, m) => { for (let i = -52; i < SM.end; i += 3) { const p = P[(i + N) % N]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < m * m) return false; } return true; }, stems = [[SM.HX[0], SM.HX[1], 17.5, .35]];
  // 樋のすぐ外に立つ竹を選んで、くぐり抜ける感じを出す
  for (let i = 12; i < SM.end * .80; i += 5) for (const sd of [-1, 1]) { if (R() < .66) continue; const o = HALF + 26 + R() * 34, p = P[i], x = p.x + SIDE[i].x * sd * o, z = p.z + SIDE[i].z * sd * o, r = 9.5 + R() * 5; if (z > -585 && clear(x, z, HALF + 9 + r) && stems.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r + 16)) stems.push([x, z, r, R()]); }
  for (let k = 0; k < 900 && stems.length < 118; k++) { const x = -620 + R() * 900, z = -600 + R() * 860, r = 9 + R() * 6; if (x > 85) continue; if (clear(x, z, HALF + 14 + r) && stems.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r + 34)) stems.push([x, z, r, R()]); }
  SM.stems = stems; { const h = stems.shift(); for (let k = stems.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [stems[k], stems[j]] = [stems[j], stems[k]]; } stems.unshift(h); } const g = smCulm(1, 520, 62, 14, .28), n = stems.length, va = new Float32Array(n); g.setAttribute('aV', new T.InstancedBufferAttribute(va, 1));
  const vs = SM.VS.replace('attribute vec4 aA;', 'attribute vec4 aA; attribute float aV;').replace('vA = aA;', 'vA = vec4(aA.x, aA.y, aA.z, aV); vN = normalize(vec3(n.x, 0., n.z));'), im = new T.InstancedMesh(g, SM.vmat(vs, 'varying vec3 vW, vN; varying vec4 vA;\n' + SM.BAMBOO + `void main(){ vec3 N = normalize(vN); float sh = smShadow(vW + N * 2.5, .0022); vec3 c = smBamboo(vA, N, vW, sh); c *= mix(.72, 1., smoothstep(0., 60., vW.y)); gl_FragColor = vec4(smFog(c, vW), 1.);`), n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3();
  stems.forEach(([x, z, r, v], k) => { va[k] = v; e.set((v - .5) * .05, v * 6, ((v * 7) % 1 - .5) * .05); q.setFromEuler(e); m.compose(p.set(x, -2, z), q, s.set(r, 1, r)); im.setMatrixAt(k, m); }); im.frustumCulled = false; add(im); im.userData.bake = .42; cast(im);
  // 枝と葉：節から出る枝の先に葉のたば
  const LG = {geo: smLeafGeo()}, leaves = [], br = [], col = () => { const t = R(); return [.10 + t * .13, .27 + t * .17, .022 + t * .03]; };
  const cluster = (x, y, z, dir, k) => { for (let j = 0; j < k; j++) leaves.push([x + (R() - .5) * 9, y + (R() - .5) * 7, z + (R() - .5) * 9, dir + (R() - .5) * 2.4, .15 + R() * .75, (R() - .5) * .9, 24 + R() * 12, col()]); };
  const okL = (x, y, z) => { for (let i = -52; i < SM.end; i += 2) { const p = P[(i + N) % N]; if (Math.abs(p.y + 9 - y) < 24 && (p.x - x) ** 2 + (p.z - z) ** 2 < 42 * 42) return false; } return true; };
  stems.forEach(([x, z, r], k) => { for (let nd = 1; nd < 9; nd++) { const y = nd * 62 - 1; if (nd < 5 && R() < .62) continue; for (let b = 0; b < (nd > 4 ? 3 : 1); b++) { const a = R() * 6.283, L = 34 + R() * 42, dy = 8 + R() * 22, dx = Math.sin(a), dz = Math.cos(a); let cl = [];
        for (const t of [.45, .75, 1]) { const px = x + dx * (r + L * t), py = y + dy * t - 10 * t * t, pz = z + dz * (r + L * t); if (okL(px, py, pz)) cl.push([px, py, pz]); } if (cl.length < 3) continue; br.push([[x + dx * r * .9, y, z + dz * r * .9], cl[2], 1.0]); for (const c of cl) cluster(c[0], c[1], c[2], a, SM.lite ? 4 : 6); } } });
  const lf = smLeaves(leaves, LG, 0, 1); add(lf); lf.userData.bake = .5; cast(lf); SM.nleaf = leaves.length;
  // 脚：細い竹を×に組んで、樋をのせる
  const legs = [], ties = []; for (const [i0, i1] of PIPE.rs) { const st = Math.max(8, Math.round(74 / SEG)); for (let i = Math.max(4, i0 + 4); i <= i1 - 3; i += st) { const p = P[i], s = SIDE[i]; if (p.y < 6) continue; let low = false; for (let j = 0; j < SM.end; j++) if (Math.abs(j - i) > 14 && P[j].y < p.y - 4 && Math.hypot(P[j].x - p.x, P[j].z - p.z) < HALF + 34) low = true; if (low || Math.hypot(p.x - SM.HX[0], p.z - SM.HX[1]) < 80) continue;
      const at = (l, y, f) => [p.x + s.x * l + TAN[i].x * (f || 0), y, p.z + s.z * l + TAN[i].z * (f || 0)], sp = 27 + p.y * .12, by = p.y - 3.6;   // 両がわの脚＋樋をのせる横木＋筋かい
      for (const sg of [-1, 1]) { legs.push([at(sg * sp, -1), at(sg * 18.2, p.y + 11), 1.9]); ties.push([...at(sg * (18.2 + (sp - 18.2) * 14.6 / (p.y + 12)), by, -1.2), Math.atan2(s.x, s.z)]); } legs.push([at(-25, by, -3.2), at(25, by, -3.2), 1.7]); if (p.y > 40) legs.push([at(-(18.2 + (sp - 18.2) * .45), p.y * .62, 2.6), at(18.2 + (sp - 18.2) * .1, by - 3, 2.6), 1.15]); } }
  const poles = (arr, vary) => { const lg = smCulm(1, 1, 9, 9, 0), G = (() => { const pos = [], nor = [], aa = [], idx = []; for (let k = 0; k <= 1; k++) for (let j = 0; j <= 9; j++) { const a = j / 9 * 6.2832; pos.push(Math.cos(a), k, Math.sin(a)); nor.push(Math.cos(a), 0, Math.sin(a)); aa.push(j / 9 * 3, k, 0, 0); } for (let j = 0; j < 9; j++) idx.push(j, j + 10, j + 1, j + 1, j + 10, j + 11); return smGeo(pos, nor, aa, idx); })(); lg.dispose();
    const im = new T.InstancedMesh(G, SM.vmat(SM.VS.replace('vA = aA;', 'float Ln = length(instanceMatrix[1].xyz); float yy = aA.y * Ln; vA = vec4(aA.x, yy, 0., Ln); vN = normalize(mat3(instanceMatrix) * vec3(normal.x / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 0., normal.z / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));'), 'varying vec3 vW, vN; varying vec4 vA;\n' + SM.BAMBOO + `void main(){ vec3 N = normalize(vN); float nd = mod(vA.y + 13., 26.) - 13.; float sh = smShadow(vW + N * 1.6, .0020); vec3 c = smBamboo(vec4(vA.x, vA.y, nd, ${vary}), N, vW, sh); gl_FragColor = vec4(smFog(c, vW), 1.);`), arr.length), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
    arr.forEach(([a, b, r], k) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); q.setFromUnitVectors(up, d.normalize()); m.compose(p.set(...a), q, s.set(r, L, r)); im.setMatrixAt(k, m); }); im.frustumCulled = false; return im; };
  SM.poles = poles; const li = poles(legs, '.85'); add(li); cast(li); const bi = poles(br, '.6'); add(bi); cast(bi);
  { const g = new T.TorusGeometry(2.7, .85, 7, 14), aa = new Float32Array(g.attributes.position.count * 4); g.setAttribute('aA', new T.BufferAttribute(aa, 4)); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { aa[i * 4] = uv.getX(i); aa[i * 4 + 1] = uv.getY(i); }   // 麻ひも
    const im = new T.InstancedMesh(g, SM.mat(`void main(){ vec3 N = normalize(vN); float r = fract(vA.x * 34. + vA.y * 2.), k = fract(vA.y * 5.); vec3 alb = vec3(.52,.36,.17) * (.45 + .55 * smoothstep(0.,.5, r) * smoothstep(1.,.5, r) * 1.6) * (.6 + .5 * smoothstep(0.,.3,k) * smoothstep(1.,.7,k)); float sh = smShadow(vW + N * 1.5, .0020); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N)); gl_FragColor = vec4(smFog(c, vW), 1.);`), ties.length * 2); ties.forEach(([x, y, z, a], k) => { for (const e of [0, 1]) { q.setFromEuler(new T.Euler(0, a + Math.PI / 2, e ? .75 : -.75, 'YXZ')); m.compose(p.set(x, y, z), q, s.set(1, 1, 1.5)); im.setMatrixAt(k * 2 + e, m); } }); im.frustumCulled = false; add(im); }
  // 地面：苔・落ち葉・丸い石
  const gm = SM.mat(`void main(){ vec2 p = vW.xz; float L = length(cameraPosition - vW), nr = exp(-L * .004); vec3 a = texture2D(uNz, p * .0016).rgb, b = texture2D(uNz, p * .0085).rgb, c1 = texture2D(uNz, p * .052).rgb, d = texture2D(uNz, p * .21).rgb; float e = .01; vec2 g = vec2(texture2D(uNz, p * .0085 + vec2(e,0.)).g - b.g, texture2D(uNz, p * .0085 + vec2(0.,e)).g - b.g) * 2.2 + (vec2(texture2D(uNz, p * .052 + vec2(e,0.)).g, texture2D(uNz, p * .052 + vec2(0.,e)).g) - c1.g) * 2.4 * nr;
      vec3 N = normalize(vec3(-g.x, 1., -g.y)); float ms = smoothstep(.36,.56, a.r * .6 + b.r * .45); vec3 moss = mix(vec3(.060,.135,.018), vec3(.20,.31,.045), c1.g * .5 + d.g * .5), soil = mix(vec3(.115,.075,.038), vec3(.22,.155,.085), c1.r * .5 + d.b * .5); vec3 alb = mix(soil, moss, ms); alb *= .7 + .6 * d.b;
      float sh = smShadow(vW + vec3(0.,1.5,0.), .0020); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N) * .85); gl_FragColor = vec4(smFog(c, vW), 1.);`);
  const gr = new T.PlaneGeometry(5200, 5200); gr.rotateX(-Math.PI / 2); gr.setAttribute('aA', new T.BufferAttribute(new Float32Array(16), 4)); const gd = add(new T.Mesh(gr, gm)); gd.position.set(0, 0, -200); gd.name = 'SmGround';
  const dead = [], onT = (x, z, r) => Math.hypot(x - SM.BOWL[0], z - SM.BOWL[1]) < SM.BOWL[2] * 1.5 + r; for (let k = 0; k < (SM.lite ? 500 : 1100); k++) { const t = R(); dead.push([-560 + R() * 1250, 1 + R() * 2.5, -620 + R() * 880, R() * 6.283, .02 + (R() - .5) * .3, (R() - .5) * .7, 22 + R() * 14, [.42 + t * .2, .30 + t * .12, .11 + t * .05]]); } add(smLeaves(dead, LG, 1, 0));
  { const g = new T.IcosahedronGeometry(1, 3), pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), f = 1 + .10 * Math.sin(x * 3 + z * 2) + .08 * Math.sin(y * 4 + x * 2.3); pp.setXYZ(i, x * f, y * f * .55, z * f); } g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < pp.count; i++) { const l = Math.hypot(pp.getX(i), pp.getY(i) * 3.3, pp.getZ(i)); nn.setXYZ(i, pp.getX(i) / l, pp.getY(i) * 3.3 / l, pp.getZ(i) / l); } g.setAttribute('aA', new T.BufferAttribute(new Float32Array(pp.count * 4), 4));
    const im = new T.InstancedMesh(g, SM.mat(`void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); vec3 a = texture2D(uNz, vW.xz * .02 + vW.y * .013).rgb, b = texture2D(uNz, vW.xz * .13 + vW.y * .1).rgb; vec3 alb = mix(vec3(.13,.135,.14), vec3(.34,.33,.31), a.g * .6 + b.b * .4); alb = mix(alb, vec3(.09,.19,.03), smoothstep(.45,.7, a.r + N.y * .25 - .1) * .85); float sh = smShadow(vW + N * 2., .0020); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N)); c += smEnv(reflect(-V, N)) * pow(1. - max(dot(N, V), 0.), 5.) * .25; gl_FragColor = vec4(smFog(c, vW), 1.);`), 190); for (let k = 0; k < 190; k++) { const r = 5 + R() * R() * 30; q.setFromEuler(new T.Euler(0, R() * 6, 0)); let x, z; do { x = -560 + R() * 1150; z = -610 + R() * 860; } while (onT(x, z, r)); m.compose(p.set(x, r * .1, z), q, s.set(r, r * (.7 + R() * .5), r * (.7 + R() * .5))); im.setMatrixAt(k, m); } im.frustumCulled = false; add(im); cast(im); }
  // もれてくる日の光のすじ
  { const n = SM.lite ? 14 : 26, g = new T.PlaneGeometry(1, 1), im = new T.InstancedMesh(g, SM.vmat(`varying vec3 vW; varying vec2 vU; varying float vK; uniform vec3 uSun; void main(){ vec3 c = instanceMatrix[3].xyz; float w = instanceMatrix[0].x, L = instanceMatrix[1].y; vec3 x = normalize(cross(uSun, normalize(cameraPosition - c))); vec3 p = c + x * position.x * w + uSun * position.y * L; vW = p; vU = uv; vK = fract(c.x * .137 + c.z * .071); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec3 vW; varying vec2 vU; varying float vK; void main(){ float x = vU.x * 2. - 1., e = exp(-x * x * 5.) - .0067; float s = .55 + .45 * texture2D(uNz, vec2(vU.x * .35 + vK, uTime * .006 + vK)).g * 2.; float L = length(cameraPosition - vW); float a = e * s * smoothstep(0.,.25, vU.y) * smoothstep(1.,.6, vU.y) * smoothstep(25., 120., L) * exp(-L * .0016); vec3 v = normalize(vW - cameraPosition); a *= .35 + .9 * pow(max(dot(v, uSun), 0.), 2.); gl_FragColor = vec4(vec3(1.,.93,.62) * a * .20, 1.);`, {transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide}), n);
    for (let k = 0; k < n; k++) { const i = Math.floor((k + R()) / n * SM.end * .74), o = (R() - .5) * 190; m.makeScale(14 + R() * 26, 330, 1); m.setPosition(P[i].x + SIDE[i].x * o, P[i].y + 40, P[i].z + SIDE[i].z * o); im.setMatrixAt(k, m); } im.frustumCulled = false; im.renderOrder = 4; add(im); SM.shafts = im; }
}

// ---------------- 流れてくるそうめん（動きは全部シェーダー。道の形を画像にして読む） ----------------
SM.PATHGL = `uniform highp sampler2D uPath; uniform vec4 uPI;   // uPI = [点の数, SEG, HALF, 半径]
void pathAt(float d, out vec3 p, out vec3 s){ float f = clamp(d / uPI.y, 0., uPI.x - 1.01), i = floor(f), t = f - i; vec2 a = vec2((i + .5) / uPI.x, .25), b = vec2((i + 1.5) / uPI.x, .25), u = vec2(0., .5); p = mix(texture2D(uPath, a).xyz, texture2D(uPath, b).xyz, t); s = normalize(mix(texture2D(uPath, a + u).xyz, texture2D(uPath, b + u).xyz, t)); }
float pY(float l){ float q = min(uPI.w * .97, max(abs(l) - uPI.z, 0.)); return uPI.w - sqrt(uPI.w * uPI.w - q * q); }
`;
SM.NOODF = `void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float sh = smShadow(vW + vec3(0.,.6,0.), .0016), d = dot(N, uSun); vec3 alb = vec3(.74,.71,.61) * (.94 + .06 * texture2D(uNz, vA.xy * vec2(.3, .04)).b); alb = mix(alb, vA.w < 1.5 ? vec3(.95,.42,.50) : vec3(.52,.78,.36), step(.5, vA.w) * .85);
  vec3 c = alb * (SUNC * (max(d, 0.) * .50 + .13 * max(d + .7, 0.)) * mix(.12, 1., sh) + smAmb(N) * 1.2 + vec3(.10,.09,.05)); float F = pow(1. - max(dot(N, V), 0.), 5.); c += smEnv(reflect(-V, N)) * (.05 + F * .5); c += SUNC * sh * pow(max(dot(N, normalize(V + uSun)), 0.), 120.) * .9; c *= mix(.42, .84, vA.z); gl_FragColor = vec4(smFog(c, vW), 1.);`;
function smNoodles(add, R) {
  const d = new Float32Array(N * 2 * 4); for (let i = 0; i < N; i++) { d.set([P[i].x, P[i].y, P[i].z, 1], i * 4); d.set([SIDE[i].x, 0, SIDE[i].z, 1], (N + i) * 4); }
  const tx = new T.DataTexture(d, N, 2, T.RGBAFormat, T.FloatType); tx.magFilter = tx.minFilter = T.NearestFilter; tx.needsUpdate = true;
  const NB = SM.NB = 8, NS = SM.lite ? 16 : 26, NP = 34, NC = 6, pos = [], aa = [], ab = [], idx = [];   // 束・本数・長さの分け・丸み
  for (let b = 0; b < NB; b++) for (let s = 0; s < NS; s++) { const lat = (R() + R() - 1) * 3.3, ph = R() * 6.28, up = R(), off = R() * 6, col = s === 0 ? 1 : s === 1 ? 2 : 0, o = pos.length / 3; for (let q = 0; q < NP; q++) for (let c = 0; c < NC; c++) { pos.push(q / (NP - 1), c / NC * 6.2832, lat); aa.push(ph, up, off, col); ab.push(b); if (q && c < NC) { const e = o + (q - 1) * NC + c, f = o + (q - 1) * NC + (c + 1) % NC; idx.push(e, f, e + NC, f, f + NC, e + NC); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(aa, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(ab, 1)); g.setIndex(idx);
  const U = Object.assign({}, SM.U, {uPath: {value: tx}, uPI: {value: new T.Vector4(N, SEG, HALF, PIPE.R)}, uB: {value: Array.from({length: NB}, () => new T.Vector4(0, 0, 0, 0))}});   // uB = [先頭の道のり, 横, 長さ, 見える]
  const m = SM.vmat(SM.PATHGL + `attribute vec4 aA; attribute float aB; uniform vec4 uB[${NB}]; uniform float uTime; varying vec3 vW, vN; varying vec4 vA;
    vec3 at(float t, vec4 B, out vec3 S){ vec3 p; pathAt(B.x - t * B.z - aA.z, p, S); float w = t * 5.5 + aA.x; float l = clamp(B.y + position.z * (.75 + .35 * sin(t * 7. + aA.x)) + sin(w - uTime * 1.7) * .75 + sin(w * 2.3 + uTime * 2.2) * .28, -12., 12.); p += S * l; p.y += pY(l) + .10 + aA.y * .62 * (1. - .4 * abs(position.z) / 3.3) + sin(w * 3. - uTime * 3.) * .07; return p; }
    void main(){ vec4 B = uB[int(aB + .5)]; vec3 S, S2; float t = position.x; vec3 p = at(t, B, S), q = at(t + .012, B, S2), D = normalize(q - p + 1e-5), X = normalize(cross(vec3(0.,1.,0.), D)), Y = cross(D, X); float r = .24 * smoothstep(0., .008, t) * smoothstep(1., .992, t); vec3 n = X * cos(position.y) + Y * sin(position.y); p += n * r; vW = p; vN = n; vA = vec4(aA.x, t * 60., smoothstep(-.6, .7, n.y) * .5 + .5 * aA.y, aA.w); gl_Position = B.w > .5 ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2.,2.,2.,1.); }`, 'varying vec3 vW, vN; varying vec4 vA;\n' + SM.NOODF, {uniforms: U});
  const o = add(new T.Mesh(g, m)); o.frustumCulled = false; o.renderOrder = 1; SM.nood = {o, uB: U.uB.value, tx}; return o;
}
function smTube(pts, r, nc, out, ao, col) { const o = out.p.length / 3, n = pts.length; for (let q = 0; q < n; q++) { const a = pts[Math.max(0, q - 1)], b = pts[Math.min(n - 1, q + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let xx = dz, xz = -dx; const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl; const yx = dy * xz, yy = dz * xx - dx * xz, yz = -dy * xx;
    for (let c = 0; c < nc; c++) { const t = c / nc * 6.2832, C = Math.cos(t), S = Math.sin(t), nx = xx * C + yx * S, ny = yy * S, nz = xz * C + yz * S; out.p.push(pts[q][0] + nx * r, pts[q][1] + ny * r, pts[q][2] + nz * r); out.n.push(nx, ny, nz); out.a.push(q, q * 3, ao * (.55 + .45 * Math.max(0, ny)), col || 0); if (q) { const e = o + (q - 1) * nc + c, f = o + (q - 1) * nc + (c + 1) % nc; out.i.push(e, f, e + nc, f, f + nc, e + nc); } } } }

// ---------------- ガラスの大皿（そうめん・氷・さくらんぼ・もみじ） ----------------
SM.GLASS = `vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float F = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N); vec3 e = smEnv(R); float sh = smShadow(vW + N * 1.5, .0020); vec3 sp = SUNC * (pow(max(dot(R, uSun), 0.), 380.) * 12. + pow(max(dot(R, uSun), 0.), 40.) * .12) * sh;`;
function smBowl(add, cast) {
  const [cx, cz, cr, y0] = SM.BOWL, R = smR(77), H = 30;   // cr=ふちの半径, y0=水面
  const prof = [[.30, -25], [.42, -25], [.44, -22], [.60, -20], [.80, -12], [.93, 0], [1.0, 13], [1.035, 14.5], [1.05, 13], [.99, -1], [.86, -15], [.66, -24], [.46, -27.5], [.45, -31], [.36, -31]].map(([r, y]) => new T.Vector2(r * cr, y)), g = new T.LatheGeometry(prof, 96); g.setAttribute('aA', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); { const uv = g.attributes.uv, a = g.attributes.aA; for (let i = 0; i < uv.count; i++) a.setXYZW(i, uv.getX(i), uv.getY(i), 0, 0); }
  const gm = o => SM.mat(`void main(){ vec3 q = vec3(vA.x * 48., vW.y * .16, 0.); vec2 f = abs(fract(vec2(q.x + q.y, q.x - q.y)) - .5); float cut = smoothstep(.10, .0, min(f.x, f.y)) * smoothstep(-22., -8., vW.y - ${y0.toFixed(1)}) * smoothstep(12., 4., vW.y - ${y0.toFixed(1)}); vec3 N0 = vN; ${SM.GLASS.replace('N = normalize(vN)', 'N = normalize(vN + vec3(sin(q.x * 6.28), sin(q.y * 6.28), cos(q.x * 6.28)) * cut * .55)')}
      float rim = smoothstep(8., 14., vW.y - ${y0.toFixed(1)}); vec3 tint = mix(vec3(.16,.44,.50), vec3(.05,.20,.62), rim * .85 + cut * .25) * (smAmb(N) + SUNC * .22 * sh); float al = clamp(.13 + F * .8 + cut * .30 + rim * .22, 0., .95); vec3 c = mix(tint, e * 1.1, clamp(F + .12 + cut * .25, 0., 1.)) + sp / al; gl_FragColor = vec4(smFog(c, vW), al);`, Object.assign({transparent: true, depthWrite: false}, o));
  const b1 = add(new T.Mesh(g, gm({side: T.BackSide}))), b2 = add(new T.Mesh(g, gm({side: T.FrontSide}))); for (const b of [b1, b2]) b.position.set(cx, y0, cz); b1.renderOrder = 0; b2.renderOrder = 6;
  // 水面
  { const w = new T.CircleGeometry(cr * .955, 96); w.rotateX(-Math.PI / 2); w.setAttribute('aA', new T.BufferAttribute(new Float32Array(w.attributes.position.count * 4), 4)); const m = SM.mat(`uniform vec4 uRing; void main(){ vec2 p = vW.xz; float L = length(cameraPosition - vW), t = uTime; vec2 rc = p - uRing.xy; float ang = atan(rc.y, rc.x), rr = length(rc); vec2 e = vec2(.012, 0.);
        vec2 q1 = vec2(ang * 3.5 - t * .16, rr * .03), q2 = p * .12 + t * vec2(.02, .013); vec3 a = texture2D(uNz, q1).rgb, b = texture2D(uNz, q2).rgb; vec2 g = (vec2(texture2D(uNz, q2 + e.xy).g, texture2D(uNz, q2 + e.yx).g) - b.g) * 1.9 * exp(-L * .008) + (vec2(texture2D(uNz, p * .031 + e.xy - t * .01).g, texture2D(uNz, p * .031 + e.yx - t * .01).g) - texture2D(uNz, p * .031 - t * .01).g) * 1.0;
        vec3 N = normalize(vec3(-g.x, 1., -g.y)), V = normalize(cameraPosition - vW); float F = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N); float sh = smShadow(vW + vec3(0.,.6,0.), .0016) * smCar(vW); vec3 sp = SUNC * (pow(max(dot(R, uSun), 0.), 500.) * 24. + pow(max(dot(R, uSun), 0.), 50.) * .10) * sh;
        float band = 1. - smoothstep(6.5, 10.5, abs(rr - uRing.z)); float foam = smoothstep(.60,.72, a.g * .55 + b.b * .5) * (band * .4 + smoothstep(${(cr * .90).toFixed(1)}, ${(cr * .955).toFixed(1)}, length(p - uRing.xy)) * .8);
        vec3 tint = mix(vec3(.05,.30,.36), vec3(.20,.52,.50), band) * (smAmb(vec3(0.,1.,0.)) + SUNC * .26 * sh); float body = mix(.42, .13, band), al = clamp(F + body, 0., 1.); vec3 c = (smEnv(R) * F + tint * body) / al; c = mix(c, vec3(.95,.98,1.) * (SUNC * .4 * sh + smAmb(vec3(0.,1.,0.)) * .55), foam); al = max(al, foam * .9); gl_FragColor = vec4(smFog(c + sp / max(al, .25), vW), al);`, {transparent: true, depthWrite: false}); const o = add(new T.Mesh(w, m)); o.position.set(cx, y0 + .16, cz); o.renderOrder = 3; SM.bowlWater = o; }
  // そうめん：道になるうず
  const o = {p: [], n: [], a: [], i: []}, rr = SM.RING[2], NS = SM.lite ? 190 : 270;
  for (let s = 0; s < NS; s++) { const w = (R() * 2 - 1), rad = rr + w * 9.2, a0 = R() * 6.283, L = 1.1 + R() * 1.6, ph = R() * 6, dy = -.28 - R() * .75 - Math.abs(w) * .5, pts = []; for (let q = 0; q <= 34; q++) { const a = a0 + q / 34 * L, rq = rad + Math.sin(q * .42 + ph) * 1.1 + Math.sin(q * .17 + ph * 2) * 1.6; pts.push([cx + Math.cos(a) * rq, y0 + dy + Math.sin(q * .5 + ph) * .13, cz + Math.sin(a) * rq]); } smTube(pts, .42, 5, o, .8 + dy * .45, s % 71 === 3 ? 1 : s % 71 === 40 ? 2 : 0); }
  for (let s = 0; s < 9; s++) { const a = s / 9 * 6.283 + .3, x = cx + Math.cos(a) * rr * .42, z = cz + Math.sin(a) * rr * .42; for (let l = 0; l < (SM.lite ? 12 : 22); l++) { const h = l / 22, r0 = (12.5 - h * 8) * (.75 + R() * .4), pts = [], tl = (R() - .5) * .5, ph = R() * 6.28; for (let q = 0; q <= 36; q++) { const b = ph + q / 36 * 7.2, rq = r0 * (1 + .08 * Math.sin(q + ph)); pts.push([x + Math.cos(b) * rq + (R() - .5) * .12, y0 - 1.2 + h * 9.5 + Math.sin(b + ph) * r0 * tl * .35, z + Math.sin(b) * rq]); } smTube(pts, .42, 5, o, .55 + h * .45, l === 9 && s % 3 === 0 ? 1 : 0); } }   // まるめた一口ぶん
  const nm = add(new T.Mesh(smGeo(o.p, o.n, o.a, o.i), SM.mat(SM.NOODF))); cast(nm); nm.frustumCulled = false;
  // 氷
  const ice = []; const ig = (() => { const g = new T.BoxGeometry(1, 1, 1, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new T.Vector3(p.getX(i), p.getY(i), p.getZ(i)), c = v.clone().clampScalar(-.36, .36), d = v.clone().sub(c).normalize(); if (v.clone().sub(c).lengthSq() > 1e-6) { v.copy(c).addScaledVector(d, .14); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, d.x, d.y, d.z); } } g.setAttribute('aA', new T.BufferAttribute(new Float32Array(p.count * 4), 4)); return g; })();
  const im = new T.InstancedMesh(ig, SM.mat(`void main(){ vec3 b = texture2D(uNz, vW.xz * .05 + vW.y * .04).rgb; ${SM.GLASS} N = normalize(N + (b - .5) * .35); vec3 rf = refract(-V, N, .76); vec3 inn = smEnv(rf) * vec3(.62,.80,.86) + vec3(.35,.45,.5) * smoothstep(.55,.8, b.g); float al = clamp(.42 + F * .7 + smoothstep(.6,.8, b.g) * .3, 0., .96); vec3 c = mix(inn * (.6 + .4 * sh), e, F) + sp / al; gl_FragColor = vec4(smFog(c, vW), al);`, {transparent: true}), 16); im.renderOrder = 4; im.frustumCulled = false; add(im); cast(im);
  for (let k = 0; k < 16; k++) { const out = k % 2, a = k / 16 * 6.283 + R() * .3, r = out ? cr * .83 : rr * (.70 + R() * .06), s = out ? 7 + R() * 3 : 9 + R() * 5; ice.push({x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, s, a: R() * 6, t: R() * .5, ph: R() * 6}); } SM.ice = {im, ice};
  // さくらんぼ・みかん・青もみじ
  const lam = (col, gl, extra) => SM.mat(`void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float sh = smShadow(vW + N * 1.2, .0020), d = dot(N, uSun); vec3 alb = vec3(${col}); ${extra || ''} vec3 c = alb * (SUNC * (max(d, 0.) * .85 + max(d + .5, 0.) * .12) * mix(.15,1.,sh) + smAmb(N)); float F = pow(1. - max(dot(N, V), 0.), 5.); c += smEnv(reflect(-V, N)) * (.04 + F * .7) * ${gl}; c += SUNC * sh * pow(max(dot(N, normalize(V + uSun)), 0.), 260.) * 3. * ${gl}; gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide}); SM.lam = lam;
  const aA = g => { g.setAttribute('aA', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }; SM.aA = aA;
  const ch = lam('.62,.012,.02', '1.', 'alb *= .8 + .5 * texture2D(uNz, vW.xz * .02).g;'), sg = aA(new T.SphereGeometry(1, 28, 20)); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, y - Math.exp(-r * r * 9) * (y > 0 ? .28 : 0)); } sg.computeVertexNormals(); }
  const stem = lam('.16,.25,.04', '.3'); for (const [a, r, s] of [[2.0, .20, 9.5], [2.75, .22, 8.8]]) { const x = cx + Math.cos(a) * rr * r, z = cz + Math.sin(a) * rr * r, b = add(new T.Mesh(sg, ch)); b.position.set(x, y0 + 9, z); b.scale.setScalar(s); cast(b); const so = {p: [], n: [], a: [], i: []}, pts = []; for (let q = 0; q <= 12; q++) { const t = q / 12; pts.push([x + (cx + 2 - x) * t * t, y0 + 9 + s * .72 + t * 24 - t * t * 5, z + (cz + 8 - z) * t * t]); } smTube(pts, .55, 7, so, 1); const st = add(new T.Mesh(smGeo(so.p, so.n, so.a, so.i), stem)); cast(st); }
  const mk = new T.Shape(); { const Lb = 7; let first = true; for (let k = 0; k < Lb; k++) { const c = -Math.PI * .80 + k / (Lb - 1) * Math.PI * 1.6, len = 1 - Math.abs(k - 3) * .13, w = .17; const A = (r, a) => [Math.sin(a) * r, Math.cos(a) * r]; const p0 = A(.26, c - .22), p1 = A(len * .62, c - w), p2 = A(len, c), p3 = A(len * .62, c + w), p4 = A(.26, c + .22); if (first) { mk.moveTo(...p0); first = false; } else mk.lineTo(...p0); mk.lineTo(...p1); mk.lineTo(...p2); mk.lineTo(...p3); mk.lineTo(...p4); } mk.closePath(); }
  const mg = aA(new T.ShapeGeometry(mk)); mg.rotateX(-Math.PI / 2); { const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, -.18 * r * r); } mg.computeVertexNormals(); } const mm = lam('.10,.30,.03', '.6', 'alb *= .75 + .6 * texture2D(uNz, vW.xz * .06).b; if (dot(N, V) < 0.) N = -N;');
  for (const [a, r, s, y, t] of [[.4, .55, 26, 2.6, .3], [3.6, .60, 22, 2.2, 1.4], [5.1, .80, 20, 1.2, 2.6]]) { const l = add(new T.Mesh(mg, mm)); l.position.set(cx + Math.cos(a) * rr * r, y0 + y + 2.5, cz + Math.sin(a) * rr * r); l.rotation.set(.08, t, .1); l.scale.setScalar(s); cast(l); }
  // お盆と、つゆの器・薬味
  const wood = SM.wood; const tr = add(new T.Mesh(aA(new T.CylinderGeometry(cr * 1.42, cr * 1.36, 7, 72)), wood)); tr.position.set(cx + 10, y0 - 34.5, cz); cast(tr); const tl = add(new T.Mesh(aA(new T.TorusGeometry(cr * 1.41, 4, 10, 90).rotateX(Math.PI / 2)), wood)); tl.position.set(cx + 10, y0 - 30, cz); cast(tl); { const tb = add(new T.Mesh(aA(new T.CylinderGeometry(cr * 1.72, cr * 1.72, 9, 80)), SM.mkWood(1, 1, .9))); tb.position.set(cx, y0 - 42.5, cz); cast(tb); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .6, l = add(new T.Mesh(aA(new T.CylinderGeometry(9, 7, y0 - 44, 14)), SM.mkWood(1, 0, .8))); l.position.set(cx + Math.cos(a) * cr * 1.35, (y0 - 46) / 2, cz + Math.sin(a) * cr * 1.35); cast(l); } }
}
SM.woodF = `void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); vec2 q = abs(N.y) > .6 ? vW.xz : abs(N.x) > abs(N.z) ? vW.zy : vW.xy; if (WDIR > .5) q = q.yx; float pl = floor(q.y / 26.), r = smH(vec2(pl, 3.)); float g1 = texture2D(uNz, vec2(q.x * .0026 + r * 7., q.y * .05)).r, g2 = texture2D(uNz, vec2(q.x * .008 + r * 3., q.y * .33)).b, ring = .5 + .5 * sin((g1 * 9. + q.y * .16) * 6.); vec3 alb = mix(vec3(.30,.175,.082), vec3(.56,.37,.20), g1 * .5 + ring * .25 + r * .25) * (.72 + .45 * g2); float gap = smoothstep(.0, .035, abs(fract(q.y / 26. + .5) - .5) * 1.) ; alb *= mix(.18, 1., PLANK > .5 ? gap : 1.);
  float sh = smShadow(vW + N * 1.8, .0022); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N) * SHADE); float F = pow(1. - max(dot(N, V), 0.), 5.); c += smEnv(reflect(-V, N)) * (.03 + F * .35) * (.5 + g2 * .5) * SHADE; gl_FragColor = vec4(smFog(c, vW), 1.);`;
SM.mkWood = (dir, plank, shade) => SM.mat(SM.woodF.replace(/WDIR/g, dir.toFixed(1)).replace(/PLANK/g, plank.toFixed(1)).replace(/SHADE/g, shade.toFixed(2)));

// ---------------- 縁側の家・ラムネ・風鈴・うちわ ----------------
function smHouse(add, cast) {
  const aA = SM.aA || (g => { g.setAttribute('aA', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }), box = (w, h, d, m, x, y, z, c) => { const o = add(new T.Mesh(aA(new T.BoxGeometry(w, h, d)), m)); o.position.set(x, y, z); if (c !== false) cast(o); return o; };
  const X0 = -560, X1 = 700, XM = (X0 + X1) / 2, W = X1 - X0, Z = -690, wd = SM.mkWood(0, 1, .9), wv = SM.mkWood(1, 0, .8), dk = SM.mkWood(0, 0, .45), lam = SM.lam;
  box(W, 12, 150, wd, XM, 84, Z - 75); box(W, 16, 8, wv, XM, 74, Z + 1); for (let x = X0 + 30; x < X1; x += 205) { box(20, 90, 20, wv, x, 33, Z - 18); box(19, 330, 19, wv, x, 250, Z - 26); box(56, 14, 56, lam('.30,.29,.27', '.1'), x, 3, Z - 18); }
  box(W, 26, 22, wv, XM, 402, Z - 26); const ro = box(W + 120, 14, 330, dk, XM, 470, Z - 70); ro.rotation.x = .30; for (let x = X0; x < X1; x += 41) { const r = box(9, 11, 330, wv, x, 458, Z - 66, false); r.rotation.x = .30; }
  // 障子と、奥の座敷
  const sho = SM.mat(`void main(){ vec3 N = normalize(vN); vec2 q = vec2(vW.x, vW.y); vec2 f = abs(fract(q / vec2(38., 33.)) - .5); float bar = smoothstep(.462, .47, max(f.x, f.y)); vec3 pa = vec3(.86,.82,.70) * (.90 + .12 * texture2D(uNz, q * .012).b); vec3 c = mix(pa, vec3(.17,.10,.05), bar) * (smAmb(vec3(0.,.4,1.)) * .75 + vec3(.55,.40,.22) * .45); gl_FragColor = vec4(smFog(c, vW), 1.);`);
  for (let k = 0; k * 205 + X0 + 30 < X1 - 200; k++) { const x = X0 + 30 + k * 205; if (k % 3 !== 1) { box(98, 300, 5, sho, x + 52, 240, Z - 148, false); box(98, 300, 5, sho, x + 152, 240, Z - 154, false); } else { box(98, 300, 5, sho, x + 40, 240, Z - 154, false); } }
  box(W, 330, 6, lam('.20,.155,.09', '0.'), XM, 240, Z - 420, false); box(W, 8, 280, lam('.36,.38,.16', '.1', 'alb *= .75 + .4 * step(.5, fract(vW.x * .11)) * .5 + .25 * texture2D(uNz, vW.xz * vec2(.2,.01)).b;'), XM, 88, Z - 290, false);
  // すだれ
  const sud = SM.mat(`void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float k = fract(vW.y / 4.2), r = smH(vec2(floor(vW.y / 4.2), 1.)), st = smoothstep(.47,.5, abs(fract(vW.x / 52.) - .5)); float gap = smoothstep(.78,.86, k); if (gap > .5 && st < .5) discard; vec3 alb = mix(vec3(.55,.42,.18), vec3(.78,.64,.32), r) * (.55 + .6 * sin(k * 3.6)) ; alb = mix(alb, vec3(.10,.22,.10), st); float sh = smShadow(vW - vec3(0.,0.,2.), .0022); vec3 c = alb * (SUNC * (max(uSun.z, 0.) + max(-uSun.z, 0.) * .32) * sh + smAmb(vec3(0.,.3,1.))); gl_FragColor = vec4(smFog(c, vW), 1.);`, {side: T.DoubleSide});
  for (const k of [0, 2, 3, 5]) { const x = X0 + 30 + k * 205 + 102; box(176, 150, 1.2, sud, x, 312, Z - 14); box(180, 7, 7, wv, x, 236, Z - 14, false); }
  // 風鈴
  SM.furin = []; const gl = SM.mat(`void main(){ ${SM.GLASS} float b = smoothstep(.62,.66, texture2D(uNz, vA.xy * 0. + vW.xy * .035).g) * step(vW.y, 9999.); vec3 c = mix(vec3(.55,.80,.92) * (smAmb(N) + SUNC * .2 * sh), e, clamp(F + .15, 0., 1.)) + sp; c = mix(c, vec3(.85,.05,.05) * (smAmb(N) + SUNC * .4 * sh), b); gl_FragColor = vec4(smFog(c, vW), clamp(.36 + F + b, 0., .96));`, {transparent: true, side: T.DoubleSide});
  for (const [k, col] of [[1, '.90,.10,.16'], [4, '.06,.30,.72']]) { const g = new T.Group(); g.position.set(X0 + 30 + k * 205 + 102, 392, Z - 8); add(g); const c = new T.Mesh(aA(new T.SphereGeometry(15, 26, 16, 0, 6.2832, 0, 2.1)), gl); c.position.y = -34; c.renderOrder = 5; g.add(c); const s = new T.Mesh(aA(new T.CylinderGeometry(.5, .5, 62, 5)), lam('.8,.75,.65', '0.')); s.position.y = -34; g.add(s); const pp = new T.Mesh(aA(new T.PlaneGeometry(15, 50)), lam(col, '.1', 'alb = mix(alb, vec3(.93), step(abs(length((vW.xy - floor(vW.xy / 24.) * 24. - 12.)) - 6.), 1.4));')); pp.position.y = -90; g.add(pp); SM.furin.push({g, pp, ph: k * 1.7}); }
  // ラムネのびん（縁側の上に2本）
  const rp = [[0, 0], [8.6, 0], [9.2, 1.5], [9.2, 27], [8.6, 31], [6.3, 34], [6.6, 37], [8.4, 40], [8.2, 44], [5.4, 50], [4.2, 55], [4.2, 58], [5.1, 58.5], [5.1, 61], [4.0, 61.2], [0, 61.2]].map(q => new T.Vector2(...q)), rg = aA(new T.LatheGeometry(rp, 40)); { const p = rg.attributes.position; rg.computeVertexNormals(); }
  const rm = s => SM.mat(`void main(){ ${SM.GLASS} float h = vW.y - 90.; float lq = smoothstep(152., 149., vW.y); vec3 body = mix(vec3(.10,.55,.58), vec3(.04,.42,.52), lq) * (smAmb(N) + SUNC * (.20 + .5 * pow(max(dot(-V, uSun), 0.), 3.)) * mix(.4,1.,sh)); vec2 bb = vW.xy * .16 + vec2(0., -uTime * .35); float bub = smoothstep(.70,.78, texture2D(uNz, bb).b) * lq; body += vec3(.5,.7,.7) * bub * .5; float al = clamp(.50 + F * .5, 0., .97); vec3 c = mix(body, e, clamp(F + .06, 0., 1.)) + sp / al; gl_FragColor = vec4(smFog(c, vW), al);`, {transparent: true, side: s, depthWrite: false});
  const lab = SM.mat(`void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float sh = smShadow(vW + N * 1.8, .0022); float w = sin(vA.x * 25.13 + sin(vA.y * 6.28) * .8); vec3 alb = mix(vec3(.90,.93,.95), vec3(.03,.22,.66), step(.15, w) * step(vA.y, .86) * step(.14, vA.y)); vec3 c = alb * (SUNC * max(dot(N, uSun), 0.) * sh + smAmb(N)); c += smEnv(reflect(-V, N)) * .06; gl_FragColor = vec4(smFog(c, vW), 1.);`);
  for (const [x, z, s] of [[-20, Z - 34, 2.0], [35, Z - 66, 2.0]]) { for (const [sd, ro] of [[T.BackSide, 5], [T.FrontSide, 6]]) { const b = add(new T.Mesh(rg, rm(sd))); b.position.set(x, 90, z); b.scale.setScalar(s); b.renderOrder = ro; if (sd === T.FrontSide) cast(b); } const lg = aA(new T.CylinderGeometry(9.35, 9.35, 15, 40, 1, true)); { const u = lg.attributes.uv, a = lg.attributes.aA; for (let i = 0; i < u.count; i++) a.setXYZW(i, u.getX(i), u.getY(i), 0, 0); } const l = add(new T.Mesh(lg, lab)); l.position.set(x, 90 + 15 * s, z); l.scale.setScalar(s); const mb = add(new T.Mesh(aA(new T.SphereGeometry(3.6 * s, 20, 14)), gl)); mb.position.set(x, 90 + 43 * s, z); mb.renderOrder = 5; const cp = add(new T.Mesh(aA(new T.CylinderGeometry(5.4 * s, 5.4 * s, 5 * s, 24)), lam('.05,.24,.70', '.6'))); cp.position.set(x, 90 + 61 * s, z); cast(cp); }
  // すいか
  { const sg = aA(new T.SphereGeometry(46, 40, 24, 0, Math.PI)); const m = lam('.03,.12,.02', '.7', 'float u = atan(N.x, N.y) * 6. + texture2D(uNz, vW.xy * .02).g * 1.6; alb = mix(vec3(.13,.32,.05), vec3(.012,.05,.012), smoothstep(-.2,.35, sin(u * 2.)));'); const h = add(new T.Mesh(sg, m)); h.position.set(130, 93, Z - 58); h.rotation.x = -Math.PI / 2; h.scale.y = 1; cast(h);
    const c = new T.CircleGeometry(46, 48), cm = lam('.70,.05,.04', '.5', 'vec2 r = vec2(vW.x - 130., vW.y - 93.); float R0 = length(vW - vec3(130., 93., -748.)); alb = mix(vec3(.78,.055,.05), vec3(.80,.16,.11), texture2D(uNz, vW.xz * .04).g); vec2 sd = fract(vec2(atan(vW.z + 748., vW.x - 130.) * 3.18, R0 * .09)) - .5; alb = mix(alb, vec3(.012), smoothstep(.13,.09, length(sd * vec2(R0 * .05, 1.))) * smoothstep(14.,18.,R0) * smoothstep(37.,33.,R0)); alb = mix(alb, vec3(.80,.84,.62), smoothstep(38.,41.,R0)); alb = mix(alb, vec3(.06,.20,.03), smoothstep(44.2,45.,R0));'); const f = add(new T.Mesh(aA(c.rotateX(-Math.PI / 2)), cm)); f.position.set(130, 93.2, Z - 58); f.visible = false; }
}

// ---------------- 門（スタート・ゴール）とのれん ----------------
function smGates(add, cast) {
  const noren = (txt, sub, w, h, bg) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'), H = c.height; g.fillStyle = bg; g.fillRect(0, 0, 1024, H); g.globalAlpha = .05; for (let k = 0; k < 700; k++) { g.fillStyle = k % 2 ? '#fff' : '#000'; g.fillRect(Math.random() * 1024, 0, 1, H); g.fillRect(0, Math.random() * H, 1024, 1); } g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; for (let k = 0; k < 14; k++) for (let j = 1; j < 4; j++) { g.beginPath(); g.arc(k * 80 - 8, H + 14, j * 12, Math.PI, 0); g.stroke(); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(H * .60)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif`; g.fillText(txt, 512, H * .46, 900); if (sub) { g.font = `700 ${Math.round(H * .13)}px sans-serif`; g.fillText(sub, 512, H * .14, 900); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const gate = (i, txt, sub, bg, chop) => { const p = P[i], s = SIDE[i], t = TAN[i], up = 15.5, lw = HALF + PIPE.R + 5, arr = []; for (const sg of [-1, 1]) { const x = p.x + s.x * sg * lw, z = p.z + s.z * sg * lw; arr.push([[x, p.y - (chop ? 26 : 12), z], [x - s.x * sg * (chop ? 3 : 0), p.y + up + (chop ? 34 : 6), z - s.z * sg * (chop ? 3 : 0)], chop ? 1.3 : 1.5]); } const b0 = [p.x - s.x * (lw + 5), p.y + up, p.z - s.z * (lw + 5)], b1 = [p.x + s.x * (lw + 5), p.y + up, p.z + s.z * (lw + 5)]; if (!chop) { arr.push([b0, b1, 1.2]); const g = SM.poles(arr, '.3'); add(g); cast(g); }
    else { for (const [a, b, r] of [...arr, [b0, b1, 1.0]]) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), m = add(new T.Mesh(SM.aA(new T.CylinderGeometry(r * 1.25, r * .75, L, 14)), SM.lam('.42,.015,.012', '1.', 'alb = mix(alb, vec3(.75,.52,.10), step(abs(vW.y - ' + (p.y + up + 24).toFixed(1) + '), 2.));'))); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); cast(m); } }
    const w = lw * 2 - 4, h = 5.6; const g = new T.PlaneGeometry(w, h, 40, 6), tx = noren(txt, sub, w, h, bg); SM.dispose.push(tx); g.setAttribute('aA', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); { const u = g.attributes.uv, a = g.attributes.aA; for (let k = 0; k < u.count; k++) a.setXYZW(k, u.getX(k), u.getY(k), 0, 0); }
    for (const f of [0, Math.PI]) { const m = SM.vmat(SM.VS.replace('attribute vec4 aA;', 'attribute vec4 aA; uniform float uTime;').replace('vec4 p = vec4(position, 1.);', 'vec4 p = vec4(position, 1.); float k = 1. - aA.y; p.z += (sin(p.x * .45 + uTime * 1.6) * .5 + sin(p.x * .21 - uTime * 1.1) * .6) * k;'), 'varying vec3 vW, vN; varying vec4 vA; uniform sampler2D uTx; void main(){ float sl = abs(fract(vA.x * 5. + .5) - .5); if (sl < .012 && vA.y < .80 && vA.x > .05 && vA.x < .95) discard; vec3 N = normalize(vN); vec4 t = texture2D(uTx, vA.xy); float d = dot(N, uSun), sh = smShadow(vW + N * 1.2, .0020); vec3 c = t.rgb * (SUNC * (max(d, 0.) * .8 + max(-d, 0.) * .55) * sh + smAmb(N)); gl_FragColor = vec4(smFog(c, vW), 1.);', {uniforms: Object.assign({}, SM.U, {uTx: {value: tx}}), side: T.FrontSide}); const o = add(new T.Mesh(g, m)); o.position.set(p.x, p.y + up - 1.2 - h / 2, p.z); o.rotation.y = Math.atan2(-t.x, -t.z) + f; o.frustumCulled = false; } };
  gate(2, '流しそうめん', '', '#12315c'); gate(FIN, 'ゴール', '', '#b0161c', true);
}

// ---------------- 組み立て ----------------
function buildSomenStage(def) {
  STAGE.hf = null; STAGE.ex = null; const J = def.gapsAt.map(([x, z, a, b]) => { const i = nearestTrack(x, z, 1); return [i + 1, i + Math.round(b / SEG)]; }), G0 = Math.round(135 / SEG);   // すき間 [はじめ, おわり]
  for (const [a, b] of J) for (let i = a; i <= b; i++) FALLM[i] |= 4;
  const land = J[1][1] + 1; SM.end = FIN + Math.round(60 / SEG); SM.BOWL = [def.bowl[0], def.bowl[1], def.bowl[2], def.bowl[3] - .02]; SM.RING = [def.bowl[0], def.bowl[1], def.bowl[4]]; SM.HX = def.pillar;
  for (let i = J[1][0] + 1; i <= FIN + 40; i++) { const d = Math.hypot(P[i].x - def.bowl[0], P[i].z - def.bowl[1]); if (i >= land || d < def.bowl[2]) P[i].y = Math.max(def.bowl[3], i >= land ? 0 : def.bowl[3]); }   // 大皿の中は水面の高さで平ら
  for (let i = land; i <= FIN + 40; i++) { FALLM[i] |= 11; FALLW[i] = 3; }
  PIPE = {rs: [[0, J[0][0] - 1], [J[0][1] + 1, J[1][0] - 1], [N - G0, N - 1]], R: 6, lim: 5.6};
  SM.lite = Math.min(screen.width, screen.height) < 600; const SZ = SM.lite ? 2048 : 3072; SM.shr = (1.5 / SZ).toFixed(6); if (!SM.nz) SM.nz = smNoise(); SM.dispose = [];
  SM.U = {uSun: {value: SM.sun}, uTime: {value: 0}, uNz: {value: SM.nz}, uSh: {value: null}, uShM: {value: new T.Matrix4()}, uCars: {value: Array.from({length: 8}, () => new T.Vector4(0, -9999, 0, 0))}, uFlow: {value: 1}, uRing: {value: new T.Vector4(...SM.RING, 0)}};
  const root = new T.Group(); root.name = 'SomenLive'; world.add(root); const casters = [], add = o => { root.add(o); return o; }, cast = (o, leaf) => { casters.push(o); };
  SM.wood = SM.mkWood(0, 1, .9);
  const rs = PIPE.rs; PIPE.rs = [[-G0, rs[0][1]], rs[1]]; smPipe(add, cast); smGrove(add, cast); const R = smR(99); smNoodles(add, R); smBowl(add, cast); smHouse(add, cast); smGates(add, cast); PIPE.rs = rs;
  // 樋の先から落ちる水
  { const mat = SM.water[0].material; for (const [a, b] of J) { const f = smAt((a - 1) * SEG), t = TAN[a - 1], drop = Math.max(6, P[a - 1].y - P[b + 1].y + 4), pos = [], nor = [], aa = [], idx = [], M = 9, K = 9; for (let k = 0; k <= K; k++) { const u = k / K, h = u * u * drop; for (let j = 0; j < M; j++) { const l = (j / (M - 1) * 2 - 1) * 8.6 * (1 - u * .12); pos.push(f.x + f.sx * l + t.x * u * 7.5, f.y + .16 - h, f.z + f.sz * l + t.z * u * 7.5); nor.push(t.x * u, 1 - u * .6, t.z * u); aa.push(l * .9 + (j === 0 ? -1.2 : j === M - 1 ? 1.2 : 0), (a - 1) * SEG + u * 10, 9 - u * 8, 0); } if (k) for (let j = 0; j < M - 1; j++) { const q = (k - 1) * M + j; idx.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); } } const w = add(new T.Mesh(smGeo(pos, nor, aa, idx), mat)); w.renderOrder = 2; }
    // スタートのうしろ：竹の筒から水が注ぐ
    const f = smAt(-G0 * SEG), t = TAN[N - G0], pos = [], nor = [], aa = [], idx = [], M = 13, K = 10; const g = SM.poles([[[f.x - t.x * 70, f.y + 33, f.z - t.z * 70], [f.x + t.x * 3, f.y + 26, f.z + t.z * 3], 7.5]], '.4'); add(g); cast(g);
    for (let k = 0; k <= K; k++) { const u = k / K; for (let j = 0; j < M; j++) { const a = j / (M - 1) * 6.2832, r = 5.6 - u * 1.4 + (u > .9 ? 2 : 0); pos.push(f.x + t.x * (3 + u * 9 + Math.sin(a) * r * (.35 + u * .5)) + f.sx * Math.cos(a) * r, f.y + 25 + Math.sin(a) * r * (1 - u) * .6 - u * u * 25, f.z + t.z * (3 + u * 9 + Math.sin(a) * r * (.35 + u * .5)) + f.sz * Math.cos(a) * r); nor.push(f.sx * Math.cos(a) + t.x * Math.sin(a), .25, f.sz * Math.cos(a) + t.z * Math.sin(a)); aa.push(Math.cos(a) * 7.8, u * 26, 9, 0); } if (k) for (let j = 0; j < M - 1; j++) { const q = (k - 1) * M + j; idx.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); } }
    const w = add(new T.Mesh(smGeo(pos, nor, aa, idx), mat)); w.renderOrder = 2; }
  // 空
  { const s = add(new T.Mesh(new T.SphereGeometry(10, 40, 24), SM.vmat('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = smSky(d); float g = dot(d, uSun); c += vec3(20.,17.,12.) * smoothstep(.9985, .9991, g); c = mix(c, vec3(.42,.62,.40), smoothstep(.02, -.10, d.y)); gl_FragColor = vec4(c, 1.);`, {side: T.BackSide, depthWrite: false, fog: false}))); s.frustumCulled = false; s.renderOrder = -10; SM.sky = s; let last = 0; s.onBeforeRender = () => { const n = performance.now(); if (REPLAY.on && !paused) SM.U.uTime.value += Math.min(.05, (n - last) / 1000); last = n; }; }   // リプレイの間も水を流す
  // じゃまもの：ミニトマトと氷
  SNOWOBS.forEach(o => world.remove(o.m)); SNOWOBS = []; const e0 = rs[0][1] * SEG, s1 = rs[1][0] * SEG, e1 = rs[1][1] * SEG;
  const tm = SM.lam('.74,.022,.012', '1.', 'alb *= .85 + .3 * texture2D(uNz, vW.xz * .1).g; alb += vec3(.10,.03,.0) * smoothstep(.3, 1., N.y);'), gm = SM.lam('.10,.28,.03', '.3', 'if (dot(N, V) < 0.) N = -N;'), tg = SM.aA(new T.SphereGeometry(3.0, 30, 22)), hg = SM.aA((() => { const pos = [], idx = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, b = pos.length / 3; for (const [r, w, y] of [[.2, .35, 3.05], [1.4, .5, 3.0], [2.7, .05, 2.75]]) for (const s of [-1, 1]) pos.push(Math.cos(a) * r - Math.sin(a) * w * s, y, Math.sin(a) * r + Math.cos(a) * w * s); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4, b + 4, b + 3, b + 5); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })()), im = SM.mat(`void main(){ ${SM.GLASS} vec3 b = texture2D(uNz, vW.xz * .12).rgb; vec3 c = mix(smEnv(refract(-V, N, .76)) * vec3(.62,.80,.86) + .22, e, F); float al = clamp(.50 + F * .6, 0., .97); gl_FragColor = vec4(smFog(c + sp / al, vW), al);`, {transparent: true});
  const obs = (kind, u, sp, extra) => { const g = new T.Group(); if (kind === 'tomato') { g.add(new T.Mesh(tg, tm), new T.Mesh(hg, gm)); } else { const q = new T.Mesh(SM.ice.im.geometry, im); q.scale.setScalar(5.4); q.renderOrder = 3; g.add(q); } g.visible = !extra; world.add(g); SNOWOBS.push({kind, extra, off: !!extra, flow: true, u, sp, ph: R() * 6, i: 0, lat: extra ? 99 : 0, r: 2.4, m: g, y0: kind === 'tomato' ? 2.5 : 1.3}); };
  obs('tomato', e0 * .45, 14); obs('tomato', e0 * .8, 15); obs('ice', s1 + (e1 - s1) * .12, 12); obs('ice', s1 + (e1 - s1) * .42, 13); obs('ice', s1 + (e1 - s1) * .7, 12); for (let k = 0; k < 5; k++) obs('tomato', s1 + (e1 - s1) * (.35 + k * .13), 13 + k, true);
  // 大皿のおはし
  const hashi = new T.Group(); world.add(hashi); hashi.visible = false; { const hm = SM.lam('.40,.014,.012', '1.', 'alb = mix(alb, vec3(.75,.52,.10), step(.8, fract(vW.y * .02)));'); for (const s of [-1, 1]) { const st = new T.Mesh(SM.aA(new T.CylinderGeometry(.9, 2.0, 95, 14)), hm); st.position.set(s * 2.2, 47, 0); st.rotation.z = -s * .045; hashi.add(st); } }
  const warn = new T.Mesh(new T.RingGeometry(3.6, 5.6, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xff2a20, transparent: true, opacity: .8, depthWrite: false})); warn.visible = false; warn.renderOrder = 7; world.add(warn);
  const bowlIdx = []; for (let i = land + Math.round(46 / SEG); i < FIN - Math.round(24 / SEG); i++) bowlIdx.push(i);
  const bundles = []; for (let b = 0; b < SM.NB; b++) bundles.push({seg: b < 3 ? 0 : 1, u: b < 3 ? e0 * (b + .8) / 3.4 : s1 + (e1 - s1) * (b - 2.5) / 5.4, lat: 0, ph: R() * 6});
  SOMEN = {live: true, e0, s1, e1, land, bowlIdx, bundles, LEN: 58, sp: 11, hashi, warn, hT: 3, hPh: 0, hI: 0, hLat: 0};
  smBake(casters); smLightRow();
}
function smBake(list) {   // 竹・葉・樋・家の影を1回だけ地図にする
  const S = SM.lite ? 2048 : 3072; if (!SM.rt) SM.rt = new T.WebGLRenderTarget(S, S, {minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RGBAFormat}); world.updateMatrixWorld(true);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 3000), c = new T.Vector3(120, 0, -220); cam.position.copy(c).addScaledVector(SM.sun, 1500); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true); const iv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), b = new T.Box3(), v = new T.Vector3();
  for (let i = 0; i <= FIN; i += 4) for (const y of [-20, 14]) b.expandByPoint(v.set(P[i].x, P[i].y + y, P[i].z).applyMatrix4(iv)); for (const q of [[-560, 0, 200], [620, 0, -760], [460, 0, 60], [-560, 0, -560]]) b.expandByPoint(v.set(...q).applyMatrix4(iv));
  cam.left = b.min.x - 40; cam.right = b.max.x + 40; cam.bottom = b.min.y - 40; cam.top = b.max.y + 40; cam.near = 200; cam.far = 1500 - b.min.z * 0 + 900; cam.updateProjectionMatrix();
  const dm = new T.ShaderMaterial({side: T.DoubleSide, vertexShader: 'varying float vZ; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; vZ = gl_Position.z * .5 + .5; }', fragmentShader: 'varying float vZ; void main(){ vec4 e = fract(vec4(1.,255.,65025.,16581375.) * min(vZ, .9999)); e -= e.yzww * vec4(1./255.,1./255.,1./255.,0.); gl_FragColor = e; }'});
  const old = renderer.getRenderTarget(), om = scene.overrideMaterial, bg = scene.background, en = scene.environment, cc = renderer.getClearColor(new T.Color()).clone(), ca = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear; const cnt = list.map(o => o.count); for (const o of list) { o.layers.enable(7); if (o.userData.bake) o.count = Math.floor(o.count * o.userData.bake); } cam.layers.set(7); scene.overrideMaterial = dm; scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(SM.rt); renderer.clear(); renderer.render(scene, cam);
  renderer.setRenderTarget(old); scene.overrideMaterial = om; scene.background = bg; scene.environment = en; renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac; list.forEach((o, k) => { o.layers.disable(7); if (o.userData.bake) o.count = cnt[k]; }); dm.dispose(); SM.U.uSh.value = SM.rt.texture; SM.U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); SM.cam = cam;
}
function smLightRow() {   // 車の明るさ：道の真ん中が日なたか、影か（影の地図を読む）
  const S = SM.rt.width, px = new Uint8Array(4), v = new T.Vector3(), L = new Uint8Array(N * 9).fill(150), old = renderer.getRenderTarget(); const buf = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(SM.rt, 0, 0, S, S, buf); renderer.setRenderTarget(old);
  for (let i = 0; i <= SM.end; i++) for (let j = 0; j < 9; j++) { let k = 0; for (const [ox, oz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) { v.set(P[i].x + SIDE[i].x * (j - 4) * 2 + ox, P[i].y + 1.2, P[i].z + SIDE[i].z * (j - 4) * 2 + oz).applyMatrix4(SM.U.uShM.value); const x = Math.floor((v.x * .5 + .5) * S), y = Math.floor((v.y * .5 + .5) * S), o = (y * S + x) * 4, d = buf[o] / 255 + buf[o + 1] / 65025 + buf[o + 2] / 16581375; k += v.z * .5 + .5 - .001 < d ? 1 : 0; } L[i * 9 + j] = 62 + 72 * k / 5; }
  STAGE.ex = {roadlight: L};
}

// ---------------- 毎コマ ----------------
function somenSection(L, say) {
  say(L === 2 ? '🧊 区間2：氷が流れてくる！ 流れも速くなった' : '🍅 ラスト：ミニトマトがどんどん流れてくる！ 大皿へ飛びこもう'); for (const o of SNOWOBS) if (o.extra) { o.off = L < 3; o.m.visible = L >= 3; if (o.off) o.lat = 99; }
  SOMEN.sp = [11, 13, 15][L - 1]; SM.U.uFlow.value = [1, 1.2, 1.4][L - 1];
}
function smSound(dt) {   // 水の音：ざあっという音を、速さと場所で大きさを変える
  try { const c = audio.ctx, S = SM.snd; if (!c || !audio.noiseBuf) return; if (!S) { const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1400; h.type = 'highpass'; h.frequency.value = 260; g.gain.value = 0; s.connect(f); f.connect(h); h.connect(g); g.connect(c.destination); s.start(); SM.snd = {g, f, t: 0}; return; }
    const on = audio.on && state === 'race' && !paused && COURSE.somen && player && !player.fall, v = on ? Math.min(1, Math.abs(player.v) / 30) : 0, k = !on ? 0 : pipeIn(player.idx) ? .030 + v * .045 : player.idx >= SOMEN.land ? .02 + v * .05 : .015; S.t += dt; S.g.gain.setTargetAtTime(k * (player && player.air ? .35 : 1) * (1 + .18 * Math.sin(S.t * 2.1)), c.currentTime, .12); S.f.frequency.setTargetAtTime(900 + v * 1700, c.currentTime, .15); } catch (e) {}
}
function smQuiet() { try { if (SM.snd) SM.snd.g.gain.setTargetAtTime(0, audio.ctx.currentTime, .05); } catch (e) {} }
function updateSomen(dt) {
  if (!SOMEN) return; const S = SOMEN, U = SM.U, t = U.uTime.value += dt; smSound(dt);
  { const near = player ? [...cars].sort((a, b) => a.pos.distanceToSquared(player.pos) - b.pos.distanceToSquared(player.pos)).slice(0, 8) : []; for (let k = 0; k < 8; k++) { const c = near[k]; if (c && !(c.fall > 0)) U.uCars.value[k].set(c.pos.x, c.pos.y, c.pos.z, c.h + c.slip); else U.uCars.value[k].set(0, -9999, 0, 0); } }
  for (const f of SM.furin) { f.g.rotation.z = Math.sin(t * 1.3 + f.ph) * .10; f.pp.rotation.y = Math.sin(t * 1.9 + f.ph) * .7; }
  { const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(); SM.ice.ice.forEach((c, k) => { e.set(Math.sin(t * .7 + c.ph) * .10 + c.t * .4, c.a + Math.sin(t * .2 + c.ph) * .3, Math.cos(t * .8 + c.ph) * .10); q.setFromEuler(e); m.compose(p.set(c.x, SM.BOWL[3] + c.s * .10 + Math.sin(t * .9 + c.ph) * .4, c.z), q, s.set(c.s, c.s, c.s)); SM.ice.im.setMatrixAt(k, m); }); SM.ice.im.instanceMatrix.needsUpdate = true; }
  // 水しぶき
  if (player) { const wet = i => pipeIn(i) || (i >= S.land && i <= SM.end), hi = window.GFX && GFX.on;
    for (const c of cars) { if (!wet(c.idx) || c.air || c.fall > 0 || c.pos.distanceToSquared(player.pos) > 4900 || Math.abs(c.v) < 4) continue; const fx = -Math.sin(c.h), fz = -Math.cos(c.h), sx = -fz, sz = fx, v = Math.min(1.4, Math.abs(c.v) / 22);
      for (const w of [-1, 1]) for (let q = 0; q < (c === player ? 3 : 1); q++) { const b = .55 + Math.random() * .35; spray.emit(c.pos.x - fx * 1.2 + sx * w * .95, c.pos.y + .2, c.pos.z - fz * 1.2 + sz * w * .95, (sx * w * (2 + Math.random() * 4) + fx * c.v * .35) * v, (1.6 + Math.random() * 2.6) * v, (sz * w * (2 + Math.random() * 4) + fz * c.v * .35) * v, .42, b * .9, b * .97, b); } }
    for (let q = 0; q < 6; q++) { const i = player.idx + 2 + Math.floor(Math.random() * 34); if (!pipeIn(i)) continue; const w = Math.random() < .5 ? -1 : 1, p = P[i], sd = SIDE[i], tn = TAN[i], b = .6 + Math.random() * .3, fw = 6 + Math.random() * 7; spray.emit(p.x + sd.x * w * (HALF + .6), p.y + .3, p.z + sd.z * w * (HALF + .6), -sd.x * w * 1.6 + tn.x * fw, 2 + Math.random() * 3, -sd.z * w * 1.6 + tn.z * fw, .5, b * .9, b * .97, b); }
    const c = player; if (c.air) S.air = c.vy; else if (S.air !== undefined) { const big = S.air < -9; S.air = undefined; if (wet(c.idx)) { for (let q = 0; q < (big ? 90 : 26); q++) { const a = Math.random() * 6.283, r = 3 + Math.random() * (big ? 9 : 5), b = .7 + Math.random() * .3; spray.emit(c.pos.x + Math.cos(a), c.pos.y + .3, c.pos.z + Math.sin(a), Math.cos(a) * r, (big ? 6 : 3) + Math.random() * (big ? 8 : 3), Math.sin(a) * r, .9, b, b, b); } if (big && c === player) { audio.beep(90, .35, 'sine', .2); if (c.idx >= S.land && !S.told) { S.told = 1; toast('💦 大皿にとうちゃく！ おはしに気をつけて'); } } } } }
  // そうめんの束
  S.bundles.forEach((B, b) => { const a = B.seg ? S.s1 : 4, z = B.seg ? S.e1 : S.e0; B.u += S.sp * dt; if (B.u - S.LEN > z) B.u = a; B.lat = Math.sin(t * .42 + B.ph) * (HALF - 3.6); const h = Math.min(B.u, z - .5); SM.nood.uB[b].set(h, B.lat, Math.max(.5, Math.min(S.LEN, h - a)), 1); });
  for (const c of cars) { if (c.fall || c.air || !pipeIn(c.idx)) continue; const cu = c.idx * SEG, cl = tmpV.subVectors(c.pos, P[c.idx]).dot(SIDE[c.idx]); for (const B of S.bundles) if (cu < B.u && cu > B.u - S.LEN - 8 && Math.abs(cl - B.lat) < 2.6) { if (c.v > 11) c.v -= c.v * .8 * dt; if (c === player && !(c.tangle > 0)) { toast('🍜 そうめんがからまる！'); c.tangle = 2.5; } } if (c.tangle > 0) c.tangle -= dt; }
  // すき間の手前は水のいきおいで必ず飛べる速さになり、飛んでいる間は速さが落ちない（とどかずに落ちないように）
  for (const c of cars) { if (c.remote || c.fall > 0 || c.lap < 1) continue;
    { let g = !!(FALLM[c.idx] & 4) && c.idx < S.land; if (!g && pipeIn(c.idx) && !c.pj) for (let k = 1; k <= 12; k++) if (FALLM[(c.idx + k) % N] & 4) g = true;   // すき間の手前と上：水が車を樋の口へ集める（ななめのまま飛んで落ちないように）
      if (g) { const h0 = hdg(c.idx), r = Math.atan2(Math.sin(c.h - h0), Math.cos(c.h - h0)), l = latOf(c); if (Math.abs(r) < 1.7) c.h -= (r - Math.max(-.16, Math.min(.16, r))) * Math.min(1, dt * 7); if (Math.abs(l) > 6) c.pos.addScaledVector(SIDE[c.idx], -Math.sign(l) * Math.min(9, (Math.abs(l) - 6) * 2.6) * dt); } }
    if (c.air) { if (!c.jv) c.jv = c.v; if ((FALLM[c.idx] & 4) || pipeIn(c.idx)) c.v = Math.max(c.v, Math.min(c.jv, 46)); continue; } c.jv = 0;
    if (c.v < 28 && pipeIn(c.idx) && !(FALLM[c.idx] & 4) && (FALLM[(c.idx + 10) % N] & 4)) c.v = Math.min(28, Math.max(c.v, 8) + 50 * dt); }
  // 流れるトマト・氷
  for (const o of SNOWOBS) { if (!o.flow || o.off) continue; o.u += o.sp * dt; if (o.u > S.e0 - 3 && o.u < S.s1) o.u = 30; if (o.u > S.e1 - 3) o.u = S.s1 + 4; smAt(o.u, S.tmp || (S.tmp = {})); o.i = Math.floor(o.u / SEG); o.lat = Math.sin(t * .5 + o.ph) * (HALF - 3); o.m.position.set(S.tmp.x + S.tmp.sx * o.lat, S.tmp.y + o.y0 + Math.sin(t * 2.2 + o.ph) * .25, S.tmp.z + S.tmp.sz * o.lat); if (o.kind === 'tomato') o.m.rotateOnWorldAxis(SIDE[o.i], -o.sp * dt / 3); else o.m.rotation.set(Math.sin(t + o.ph) * .2, t * .3 + o.ph, Math.cos(t * 1.2 + o.ph) * .2); }
  // 🥢 大皿のおはし：赤い輪が出て、1.7秒後につまみに来る
  if (!S.bowlIdx.length) return; S.hT -= dt;
  if (S.hPh === 0 && S.hT <= 0) { S.hPh = 1; S.hT = 1.7; const lead = cars.filter(c => !c.done && c.idx >= S.land && c.idx <= FIN), pick = lead.length && Math.random() < .75 ? lead[Math.floor(Math.random() * lead.length)] : null; S.hI = pick ? Math.min(S.bowlIdx[S.bowlIdx.length - 1], Math.max(S.bowlIdx[0], pick.idx + Math.round((20 + pick.v * 1.1) / SEG))) : S.bowlIdx[Math.floor(Math.random() * S.bowlIdx.length)]; S.hLat = (Math.random() - .5) * (HALF - 2) * 2;
    const p = P[S.hI]; S.warn.position.copy(p).addScaledVector(SIDE[S.hI], S.hLat); S.warn.position.y += .35; S.warn.visible = true; S.hashi.position.copy(S.warn.position); S.hashi.position.y += 90; S.hashi.rotation.y = hdg(S.hI); S.hashi.visible = true; }
  if (S.hPh === 1) { S.warn.material.opacity = .45 + .4 * Math.sin(t * 14); S.hashi.position.y = S.warn.position.y + 1 + 80 * Math.max(0, S.hT / 1.7) ** 2;
    if (S.hT <= 0) { S.hPh = 2; S.hT = 1.4; S.warn.visible = false; for (const c of cars) { if (c.done || c.ghost > 0) continue; if (c.pos.distanceTo(S.warn.position) < 5.6 && hitCar(c, null, '🥢 おはしにつままれた！', {v: .08, stall: 1.1, spin: .5})) { if (c === player) shake = .6; } }
      for (let q = 0; q < 40; q++) spray.emit(S.warn.position.x, S.warn.position.y + .5, S.warn.position.z, (Math.random() - .5) * 11, 4 + Math.random() * 7, (Math.random() - .5) * 11, .7, .8, .9, 1); if (player && player.pos.distanceTo(S.warn.position) < 90) audio.beep(200, .12, 'triangle', .14); } }
  else if (S.hPh === 2) { S.hashi.position.y += dt * 60; if (S.hT <= 0) { S.hPh = 0; S.hT = 2.6; S.hashi.visible = false; } }
}
