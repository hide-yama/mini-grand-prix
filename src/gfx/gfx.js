// ================= ✨ 映像ハイ（海沿いシーサイドラインの試作） =================
// 夕空・海・路面・地面・木を専用シェーダーで描き、HDR＋光のにじみ・光の筋・スピードのブレで仕上げる。
// 車には走っている景色をそのまま映す（キューブ1面ずつ更新）。ほかのコースの絵は変えない。
// index.html の <script id="gfx"> に src/gfx/inject.py で差しこむ（こちらが元）。
(() => {
'use strict';
// HDR の下描きに描くときは露出を負の値にして、材質ごとの色調変換をとばす（仕上げでまとめて変換する）
T.ShaderChunk.tonemapping_fragment = '#if defined( TONE_MAPPING )\n if ( toneMappingExposure < 0.0 ) gl_FragColor.rgb *= - toneMappingExposure; else gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n#endif';
const SUN = SCN.sun;   // 夕日の向き（はじめは Blender の焼きこみと同じ。周が進むとしずみ、夜は月になる＝scene.js）
const U = {   // どのシェーダーも同じ値を見る
  uSun: {value: SUN}, uTime: {value: 0}, uNoise: {value: null}, uAsph: {value: null}, uWatN: {value: null}, uCube: {value: null}, uCarSun: {value: 1},
  uLand: {value: null}, uLandR: {value: new T.Vector4()}, uWet: {value: new T.Vector4()}, uTrees: {value: null}, uCar: {value: new T.Vector3()}
};
Object.assign(U, SCN.U); const SKEYS = Object.keys(SCN.U).filter(k => !/^uFw/.test(k));   // 情景（夕方〜夜）の値
const GFX = window.GFX = {on: false, want: true, ok: !!renderer.capabilities.isWebGL2, scale: 1, undo: [], U};
try { GFX.want = localStorage.getItem('mgp_gfx') !== '0'; } catch (e) {}

// ---------------- 共通の GLSL ----------------
const SKY_GL = SCN.GL + `
uniform vec3 uSun; uniform float uTime; uniform sampler2D uNoise;
vec3 gxSky(vec3 d){
  if (uTk > .5) { float h0 = max(d.y, 0.), g0 = max(dot(d, uSun), 0.); vec3 c0 = mix(mix(uTh, uTm, smoothstep(0., .20, h0)), uTz, smoothstep(.10, .72, h0)); float a0 = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5; return c0 + uTs * (pow(g0, 7.) * .10 + pow(g0, 60.) * .30) + uEv * a0 * a0 * a0 * exp(-h0 * 5.5); }
  float h = max(d.y, 0.); vec2 dh = normalize(d.xz + 1e-5), sh = normalize(uSun.xz);
  float a = dot(dh, sh) * .5 + .5, a2 = a * a;
  vec3 zen = gx3(mix(vec3(.045,.150,.40), vec3(.075,.185,.42), a), mix(vec3(.018,.035,.15), vec3(.035,.055,.20), a), vec3(.004,.008,.026));
  vec3 mid = gx3(mix(vec3(.36,.335,.52), vec3(.76,.36,.26), a2), mix(vec3(.10,.10,.26), vec3(.36,.15,.30), a2), vec3(.010,.020,.055));
  vec3 hor = gx3(mix(vec3(.86,.48,.40), vec3(1.32,.49,.15), a2 * a), mix(vec3(.27,.18,.34), vec3(1.25,.36,.12), a2 * a), mix(vec3(.026,.042,.092), vec3(.060,.052,.10), a2 * a));
  vec3 c = mix(hor, mid, smoothstep(0., .17, h)); c = mix(c, zen, smoothstep(.10, .60, h));
  float g = max(dot(d, uSun), 0.);
  return c + (vec3(1.5,.70,.26) * pow(g, 18.) * .16 + vec3(2.4,1.1,.40) * pow(g, 160.) * .7) * uGlow;
}
vec4 gxCloud(vec3 d){   // rgb=明るさ, a=濃さ
  float h = d.y; if (h < .015) return vec4(0.);
  vec2 p = d.xz / (h + .16); vec2 w = vec2(uTime * .0016, uTime * .0007);
  float big = texture2D(uNoise, p * .045 + w).r;
  float a = big * .55 + texture2D(uNoise, p * vec2(.12,.16) + w * 1.6).g * .33 + texture2D(uNoise, p * vec2(.42,.5) + w * 2.).r * .16;
  vec2 q = p + normalize(uSun.xz) * .55;
  float b = texture2D(uNoise, q * .045 + w).r * .55 + texture2D(uNoise, q * vec2(.12,.16) + w * 1.6).g * .33 + texture2D(uNoise, q * vec2(.42,.5) + w * 2.).r * .16;
  float den = smoothstep(.47 - uTx.x, .66 - uTx.x, a) * smoothstep(.015, .10, h);
  float lit = clamp(.55 + (a - b) * 4.2, 0., 1.);
  float g = max(dot(d, uSun), 0.);
  vec3 dark = gx3(mix(vec3(.30,.26,.40), vec3(.55,.30,.30), g), vec3(.085,.07,.16), vec3(.007,.011,.026)), lite = gx3(mix(vec3(1.15,.64,.50), vec3(2.3,.95,.38), g * g), mix(vec3(.42,.20,.30), vec3(1.7,.42,.24), g * g), mix(vec3(.030,.042,.080), vec3(.20,.25,.36), g * g * g));
  if (uTk > .5) return vec4(mix(uTd, uTl, lit) + uTs * pow(g, 24.) * (1. - den) * .5 + uEv * pow(g, 3.) * lit * .8, den * .94);
  vec3 c = mix(dark, lite, lit) + vec3(2.2,1.2,.5) * pow(g, 24.) * (1. - den) * .9 * uGlow;
  return vec4(c, den * .92);
}
vec3 gxFull(vec3 d){ vec3 c = gxSky(d); vec4 k = gxCloud(d); return mix(c, k.rgb, k.a); }
`;
const FOG_GL = `
vec3 gxFog(vec3 c, vec3 w){
  vec3 d = w - cameraPosition; float L = length(d); vec3 v = d / max(L, .001);
  float g = max(dot(v, uSun), 0.), a = dot(normalize(v.xz + 1e-5), normalize(uSun.xz)) * .5 + .5;
  vec3 hz = gx3(mix(vec3(.46,.38,.52), vec3(.92,.40,.24), a * a), mix(vec3(.17,.14,.30), vec3(.58,.22,.24), a * a), vec3(.018,.030,.068)) + vec3(1.1,.52,.18) * pow(g, 10.) * .35 * uGlow;
  if (uTk > .5) hz = uTf.rgb + uTs * pow(g, 8.) * .16 + uEv * a * a * a * .55;
  float f = 1. - exp(-pow(L * .00082 * uTf.w, 1.3) * exp(-max(w.y, 0.) * .006));
  return mix(c, hz, clamp(f, 0., .90));
}
`;
const OUT_GL = `
#include <tonemapping_fragment>
#include <encodings_fragment>
`;
const share = (own, keys) => { const o = own || {}; for (const k of keys || Object.keys(U)) o[k] = U[k]; if (!keys || keys.includes('uSun')) for (const k of SKEYS) o[k] = U[k]; return o; };

// ---------------- 素材の模様（くり返せるノイズ・アスファルト・波・葉っぱ）をその場で作る ----------------
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function tileNoise(n, f0, oct, seed, gain) {   // 上下左右がつながるノイズ（0〜1）
  const out = new Float32Array(n * n); let amp = 1;
  for (let o = 0; o < oct; o++) {
    const f = f0 << o; if (f > n / 2) break; const R = rng(seed + o * 131), g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R();
    const xi = new Int32Array(n), xj = new Int32Array(n), xf = new Float32Array(n);
    for (let x = 0; x < n; x++) { const u = x / n * f, i = Math.floor(u), t = u - i; xi[x] = i % f; xj[x] = (i + 1) % f; xf[x] = t * t * t * (t * (t * 6 - 15) + 10); }
    for (let y = 0; y < n; y++) { const a = xi[y] * f, b = xj[y] * f, v = xf[y]; for (let x = 0; x < n; x++) { const i = xi[x], j = xj[x], u = xf[x]; out[y * n + x] += amp * ((g[a + i] * (1 - u) + g[a + j] * u) * (1 - v) + (g[b + i] * (1 - u) + g[b + j] * u) * v); } }
    amp *= gain || .5;
  }
  let lo = 1e9, hi = -1e9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
function dataTex(n, fill) {
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) fill(d, i * 4, i % n, Math.floor(i / n));
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
function normalTex(H, n, k, extra) { return dataTex(n, (d, o, x, y) => {
  const at = (a, b) => H[((b + n) % n) * n + (a + n) % n], dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, L = 127 / Math.hypot(dx, dy, 1);
  d[o] = 128 - dx * L; d[o + 1] = 128 - dy * L; d[o + 2] = extra ? extra(x, y) * 255 : 128 + L; d[o + 3] = at(x, y) * 255; }); }
function makeTextures() {
  if (U.uNoise.value) return;
  const a = tileNoise(512, 4, 7, 11, .55), b = tileNoise(512, 8, 6, 77, .6), c = tileNoise(512, 32, 4, 401, .7);
  U.uNoise.value = dataTex(512, (d, o, x, y) => { const i = y * 512 + x; d[o] = a[i] * 255; d[o + 1] = b[i] * 255; d[o + 2] = c[i] * 255; d[o + 3] = 255; });
  // アスファルト：石つぶ（粒の丸み）＋すき間
  const n = 512, H = new Float32Array(n * n), R = rng(5), tone = new Float32Array(n * n).fill(.5);
  for (let k = 0; k < 15000; k++) { const cx = R() * n, cy = R() * n, r = 1.6 + R() * R() * 4.2, h = .45 + R() * .55, tn = R();
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const q = 1 - ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (q <= 0) continue; const i = ((y + n) % n) * n + (x + n) % n, v = h * Math.sqrt(q); if (v > H[i]) { H[i] = v; tone[i] = tn; } } }
  U.uAsph.value = normalTex(H, n, 1.5, (x, y) => tone[y * n + x]);
  const w1 = tileNoise(512, 6, 5, 901, .52), w2 = tileNoise(512, 10, 5, 333, .55), W = new Float32Array(n * n);
  for (let i = 0; i < W.length; i++) { const p = 1 - Math.abs(w1[i] * 2 - 1), q = 1 - Math.abs(w2[i] * 2 - 1); W[i] = p * p * .6 + q * .4; }   // とがった波がしら
  U.uWatN.value = normalTex(W, n, 9);
  U.uTrees.value = leafAtlas();
}
function leafAtlas() {   // 1024×1024：左上=ヤシの葉、右上=松の葉のかたまり、左下=糸杉、右下左=草、右下右=幹
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), R = rng(42);
  const col = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  g.lineCap = 'round';
  g.save(); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();   // ヤシ：横向きに長い葉（左=根もと）
  for (let sd = -1; sd <= 1; sd += 2) for (let k = 0; k < 62; k++) { const t = k / 62, x = 18 + t * 440, L = 215 * Math.pow(Math.sin(Math.PI * Math.min(1, .10 + t * .86)), .62), le = .95 + t * .45;
    g.strokeStyle = col(74 + R() * 22, 38 + R() * 16, 23 + R() * 15 + t * 6); g.lineWidth = 7.5 - t * 3; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + L * .28 / le, 256 + sd * L * .62, x + L * (.52 + R() * .1), 256 + sd * L); g.stroke(); }
  g.strokeStyle = '#a3924e'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 256); g.lineTo(480, 256); g.stroke(); g.restore();
  const clump = (ox, oy, n, spread, len, hue, sat, lum, up) => { g.save(); g.beginPath(); g.rect(ox, oy, 512, 512); g.clip();
    for (let k = 0; k < n; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * spread, x = ox + 256 + Math.cos(a) * r, y = oy + 256 + Math.sin(a) * r * .86, dep = k / n;
      for (let j = 0; j < 9; j++) { const b = up ? -1.57 + (R() - .5) * 1.1 : R() * 6.283, L = len * (.5 + R() * .7); g.strokeStyle = col(hue + (R() - .5) * 22, sat + R() * 14, lum * (.5 + dep * .75) + R() * 7); g.lineWidth = 3.4 + R() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); } } g.restore(); };
  clump(512, 0, 420, 185, 46, 88, 30, 27, false);
  clump(0, 512, 420, 190, 58, 100, 26, 22, true);
  g.save(); g.beginPath(); g.rect(512, 512, 256, 512); g.clip();   // 草むら
  for (let k = 0; k < 90; k++) { const x = 640 + (R() - .5) * 150, L = 170 + R() * 300, b = (x - 640) * .9 + (R() - .5) * 90; g.strokeStyle = col(58 + R() * 34, 40 + R() * 18, 26 + R() * 24); g.lineWidth = 4 + R() * 5; g.beginPath(); g.moveTo(x, 1030); g.quadraticCurveTo(x + b * .2, 1024 - L * .6, Math.max(520, Math.min(760, x + b)), 1024 - L); g.stroke(); } g.restore();
  g.fillStyle = '#7a6046'; g.fillRect(768, 512, 256, 512); for (let y = 512; y < 1024; y += 22) { g.fillStyle = 'rgba(40,26,14,.55)'; g.fillRect(768, y + R() * 5, 256, 5 + R() * 4); g.fillStyle = 'rgba(200,170,130,.25)'; g.fillRect(768, y + 9, 256, 5); } for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${R() > .5 ? '30,20,12' : '190,160,120'},.18)`; g.fillRect(768 + R() * 256, 512 + R() * 512, 3 + R() * 4, 14 + R() * 26); }
  // 透明な所の色を葉の色で埋める（ふちが黒くならないように）
  const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 62; d[i + 1] = 72; d[i + 2] = 30; d[i + 3] = 0; }
  const t = new T.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S, T.RGBAFormat); t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;   // v=0 が上
}

function leafAtlas2() {   // ほかのコースの木（白黒で描いて、木ごとの色をかける）：左上=広葉樹の葉、右上=杉の枝（下が根もと）、右下右=幹（茶色）
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), R = rng(77), gr = l => `rgb(${l | 0},${l | 0},${l | 0})`;
  g.save(); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();
  for (let k = 0; k < 760; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * 212, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, dep = k / 760; g.save(); g.translate(x, y); g.rotate(R() * 6.28); const L = 15 + R() * 13, l = 78 + dep * 118 + R() * 40; g.fillStyle = gr(l); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * .62, L, 0); g.quadraticCurveTo(0, L * .62, -L, 0); g.fill(); g.strokeStyle = gr(l * .78); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); } g.restore();
  g.save(); g.beginPath(); g.rect(512, 0, 512, 512); g.clip(); g.lineCap = 'round';
  for (let ps = 0; ps < 2; ps++) for (let k = 0; k < 30; k++) { const t = k / 30, y = 500 - t * 440, W = 215 * Math.pow(1 - t, .7) * (t < .06 ? .6 : 1) + 22; for (const sd of [-1, 1]) { const x1 = 768 + sd * W, y1 = y - W * .42; for (let j = 0; j < 26; j++) { const u = j / 25, x = 768 + (x1 - 768) * u, yy = y + (y1 - y) * u, l = 70 + u * 70 + ps * 44 + R() * 44, L = 22 * (1 - u * .4) + 6; g.strokeStyle = gr(l); g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + sd * L * .55 + (R() - .5) * 8, yy + (R() < .5 ? 1 : -1) * L * .8); g.stroke(); } } } g.restore();
  g.fillStyle = '#7a5636'; g.fillRect(768, 512, 256, 512); for (let k = 0; k < 260; k++) { g.fillStyle = R() > .5 ? 'rgba(46,28,14,.4)' : 'rgba(170,128,86,.3)'; g.fillRect(768 + R() * 256, 512 + R() * 512, 3 + R() * 5, 30 + R() * 90); }
  const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = d[i + 1] = d[i + 2] = 120; d[i + 3] = 0; }
  const t = new T.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S, T.RGBAFormat); t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------------- 空 ----------------
const skyVS = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }';
function skyMesh(disc) {
  const m = new T.ShaderMaterial({uniforms: share({}, ['uSun', 'uTime', 'uNoise']), side: T.BackSide, depthWrite: false, depthTest: disc, fog: false,
    vertexShader: skyVS, fragmentShader: SKY_GL + `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c;
      ${disc ? `float g = dot(d, uSun); vec4 k = gxCloud(d); c = gxSky(d); vec3 sg = mix(vec3(1.), uGlow, .6) * step(.02, uGlow.r) * (1. - uDN.y); c += (vec3(22.,13.,6.) * smoothstep(.99885,.99925, g) + vec3(4.,1.9,.7) * pow(max(g,0.), 700.)) * sg * smoothstep(-.012, .006, d.y);
        if (uDN.y > .01) { float cv = (1. - k.a) * uDN.y; vec2 q = d.xz / (1. + max(d.y, 0.)) * 78., ce = floor(q); vec3 r = fract(sin(vec3(dot(ce, vec2(12.99,78.23)), dot(ce, vec2(39.35,11.13)), dot(ce, vec2(73.16,52.24)))) * 43758.5); float px = max(fwidth(q.x), fwidth(q.y)), sr = max(.035 + .05 * r.z * r.z, px * .8);
          c += mix(vec3(1.,.82,.66), vec3(.72,.84,1.), r.y) * smoothstep(sr, sr * .3, length(fract(q) - .2 - .6 * r.yz)) * step(.80, r.x) * (.25 + 2.2 * r.z * r.z) * (.75 + .25 * sin(uTime * (2. + 3. * r.y) + r.z * 40.)) * smoothstep(.0, .14, d.y) * cv;
          float mo = smoothstep(.99955, .99968, g); vec2 mq = (d.xz - uSun.xz) * 26.; vec3 mc = vec3(3.0,2.85,2.45) * (.62 + .55 * texture2D(uNoise, mq * .16 + .3).g); c = mix(c, mc, mo * uDN.y) + vec3(.30,.36,.46) * pow(max(g, 0.), 900.) * uDN.y; }
        c = mix(c, k.rgb, k.a * (1. - .75 * smoothstep(.998,.9998,g)));
        if (d.y < 0.) c = mix(c, uTk > .5 ? uTf.rgb : vec3(.55,.40,.42) * uAmb * .8, smoothstep(0., -.25, d.y));` : `c = gxFull(d); if (d.y < 0.) c = mix(c * .55, uTk > .5 ? uTf.rgb * .22 : vec3(.10,.085,.085) * uAmb, smoothstep(0., -.22, d.y));`}
      gl_FragColor = vec4(c, 1.); ${OUT_GL} }`});
  const s = new T.Mesh(new T.SphereGeometry(10, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

// ---------------- 地面・道・建物（焼きこんだ光＋細かい模様＋影＋照り返し） ----------------
const SURF_VS = `
varying vec3 vC, vW, vN; varying vec2 vUv;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
  #include <begin_vertex>
  vec3 objectNormal = vec3(normal); vec3 transformedNormal = normalMatrix * objectNormal;
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.);
  vC = color.rgb; vW = worldPosition.xyz; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef ROAD
    vUv = uv;
  #endif
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #include <shadowmap_vertex>
}`;
const SURF_FS = `
varying vec3 vC, vW, vN; varying vec2 vUv;
uniform sampler2D uAsph, uMap; uniform vec4 uWet; uniform samplerCube uCube;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${SKY_GL}${FOG_GL}
void main(){
  vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
  #ifdef SMOOTHN
    vec3 N = dot(vN, vN) > 1e-6 ? normalize(vN) : vec3(0., 1., 0.);
  #else
    vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  #endif
  if (dot(N, V) < 0.) N = -N;
  float sh = getShadowMask(), lum = dot(vC, vec3(.3,.59,.11));
  vec3 col = vC, spec = vec3(0.), emi = vec3(0.); float night = clamp(uDN.x, 0., 1.), near = exp(-dist * .022), mid = exp(-dist * .006);
  float ndl = max(dot(N, uSun), 0.), shK = .62;
#if defined(DAY)   // ほかのコース：焼きこんだ色を生かして、細かい模様・でこぼこ・空のうつりこみ・車と木の影を足す
  float lit = smoothstep(.06, .24, lum), F = pow(clamp(1. - dot(N, V), 0., 1.), 5.); vec3 Rf = reflect(-V, N);
  #if defined(ROAD)
    vec3 mp = texture2D(uMap, vUv).rgb;
    #ifdef SRGBMAP
      mp = pow(mp, vec3(2.2));
    #endif
    float lat = (vUv.x - .5) * 16., s = vUv.y * 24.; vec2 q = vec2(lat, s);
    vec4 as = texture2D(uAsph, q * .95), as2 = texture2D(uAsph, q * 2.3 + .37); vec3 n1 = texture2D(uNoise, q * vec2(.031,.011)).rgb, n2 = texture2D(uNoise, q * vec2(.17,.05)).rgb;
    float tone = mix(.5, as.b * .6 + as2.b * .4, mid), ml = max(mp.r, max(mp.g, mp.b)), mk = smoothstep(.16, .40, ml), wear = mix(1., smoothstep(.16,.50, n2.b * .5 + as.a * .55 + n1.g * .3), .55 * mid);
    float cav = mix(1., smoothstep(.05, .5, as.a), near);
    vec3 alb = mp * (.62 + .62 * tone) * (.78 + .44 * n1.r) * (.72 + .28 * cav); alb *= 1. - .07 * exp(-pow(abs(abs(lat - (lat > 0. ? 4. : -4.)) - .85) * 1.5, 2.));
    float crk = smoothstep(.492,.5, n2.r) * smoothstep(.508,.5, n2.r) * smoothstep(.45,.7, n1.g); alb *= 1. - .22 * crk * near; alb = mix(alb, mix(vec3(.10), mp, .35 + .65 * wear) * (.86 + .2 * tone), mk);
    float pud = uTx.z * smoothstep(.44,.60, n1.r * .55 + n1.g * .35 + n2.r * .22), damp = max(uTx.z * .7, .25 * smoothstep(.5,.72, n1.b)); alb *= 1. - .30 * max(pud, damp * .6);
    vec3 tn = vec3((as.rg * 2. - 1.) * near * .6 + (as2.rg * 2. - 1.) * near * .45, 0.); vec3 Nd = normalize(N + vec3(tn.x, 0., tn.y) * mix(.8, .03, pud));
    lit = smoothstep(.22, .62, vC.g); col = alb * vC * uTx.y * (1. + .5 * near * (dot(Nd, uSun) - dot(N, uSun)) * lit);
    F = pow(clamp(1. - dot(N, V), 0., 1.), 5.); Rf = reflect(-V, normalize(mix(Nd, N, .55))); Rf.y = abs(Rf.y);
    vec3 sk = gxSky(normalize(Rf + vec3(0.,.10,0.))); if (uTx.w > .5) sk = mix(sk, textureCubeLodEXT(uCube, normalize(Rf + vec3(tn.x, 0., tn.y) * .10), mix(4.2, 1.2, pud)).rgb, exp(-dist * .012));
    spec = sk * (F * mix(.16, .85, pud) + (.012 + .05 * pud) * (1. + uTx.z)) * mix(.5, 1., lit); float nh = max(dot(Nd, normalize(V + uSun)), 0.);
    spec += uTs * lit * mix(sh, 1., .12) * pow(nh, mix(34., 500., pud)) * mix(.05, 1.6, pud);
  #elif defined(TERRAIN)
    float sum = vC.r + vC.g + vC.b + .001; vec3 hue = vC / sum; float grs = smoothstep(.36,.43, hue.g), wht = smoothstep(.29,.325, min(hue.r, hue.b)) * smoothstep(.10, .3, lum) * (1. - grs), steep = smoothstep(.84,.64, N.y) * (1. - wht);
    vec3 a = texture2D(uNoise, vW.xz * .21).rgb, b = texture2D(uNoise, vW.xz * .037).rgb, c3 = texture2D(uNoise, vW.xz * .0071).rgb; float fine = mix(.5, a.b * .5 + a.r * .5, mid);
    vec3 g1 = vC * mix(vec3(.86,1.0,.80), vec3(1.26,1.08,.84), smoothstep(.3,.75, b.r * .6 + c3.g * .5)) * (.44 + 1.12 * fine) * (.78 + .44 * b.g), s1 = vC * (.82 + .36 * fine) * (.92 + .16 * b.r), w1 = vC * (.93 + .14 * fine) * mix(vec3(.94,.97,1.05), vec3(1.03), b.r);
    float rk = texture2D(uNoise, vec2(dot(vW.xz, vec2(.7,.7)) * .035, vW.y * .11)).r, rk2 = texture2D(uNoise, vec2(dot(vW.xz, vec2(-.7,.7)) * .13, vW.y * .31)).g;
    col = mix(mix(mix(s1, g1, grs), w1, wht), mix(vC, vec3(lum) * vec3(1.25,1.12,1.), .6) * (.50 + .55 * rk + .45 * rk2), steep) * uTx.y;
    col *= 1. - (texture2D(uNoise, vW.xz * .21 + uSun.xz * .012).r - a.r) * near * 2.4 * lit; spec = uTs * .10 * pow(F, .6) * max(dot(-V, uSun), 0.) * grs * lit; spec += uTs * wht * near * lit * step(.93, a.b * .6 + texture2D(uNoise, vW.xz * 1.9).b * .5) * .8;
  #else
    vec3 an = abs(N); vec2 p = an.y > .75 ? vW.xz : an.x > an.z ? vW.zy : vW.xy; vec3 a = texture2D(uNoise, p * .23).rgb, b = texture2D(uNoise, p * vec2(.045,.02)).rgb;
    col *= (.82 + .20 * a.b + .14 * a.r) * mix(1., .80, smoothstep(.55,.8, b.r) * step(an.y, .5) * .7) * uTx.y; col = min(col, vec3(6.));
    spec = gxSky(normalize(vec3(Rf.x, abs(Rf.y) + .02, Rf.z))) * F * .14 * mix(.4, 1., lit) + uTs * .06 * pow(max(dot(N, normalize(V + uSun)), 0.), 24.) * lit * sh;
  #endif
  col *= mix(vec3(1.), mix(uTx.w > .5 ? vec3(.50,.50,.55) : vec3(.42,.50,.68), vec3(1.), sh), lit * .85 * mix(1., uDN.z, uDN.x));
  if (uDN.x > .001 || uDa.g > .001) {   // 周が進んで時間が変わったとき：焼きこんだ日なたを平らにならし、空の色と街灯で照らしなおす（海沿いと同じやり方）
    float l2 = dot(col, vec3(.3,.59,.11)); vec3 ab = col / (l2 + .10) * .30;
    #if defined(ROAD)
      ab = alb * 1.7;
    #endif
    col *= mix(vec3(1.), uAmb * .34 / (l2 + .20), uDN.x); col += ab * gxLamp(vW) * (.55 + .45 * abs(N.y)) + ab * uDa * (.6 + .4 * N.y);
    #if defined(ROAD)
      if (uDN.w > .01) { vec3 rl = vW + vec3(Rf.x, 0., Rf.z) * min(5.5 / max(Rf.y, .12), 26.); spec += gxLm(vec3(rl.x, vW.y, rl.z), .1) * uDN.w * (.03 + F * .5) * (.4 + pud * 1.6); }
    #elif defined(WIN)
      vec3 hc = floor(vW * vec3(.31,.30,.31) + .5); float hw = fract(sin(dot(hc, vec3(12.98,78.23,37.7))) * 4375.5); emi = mix(vec3(1.5,.74,.24), vec3(.75,.95,1.15), step(.86, hw)) * smoothstep(WIN, WIN * 2.6, vC.b - vC.r) * step(an.y, .5) * step(.28, hw) * uWi * (.5 + .5 * a.r);
    #endif
  }
#else
  #if defined(ROAD)
    float lat = (vUv.x - .5) * 16., s = vUv.y * 24.; float light = vC.g;
    vec2 q = vec2(lat, s);
    vec4 as = texture2D(uAsph, q * .95); vec4 as2 = texture2D(uAsph, q * 2.3 + .37);
    vec3 n1 = texture2D(uNoise, q * vec2(.031,.011)).rgb, n2 = texture2D(uNoise, q * vec2(.17,.05)).rgb;
    float tone = mix(.5, as.b * .6 + as2.b * .4, mid);
    vec3 alb = vec3(.118,.112,.112) * (.78 + .36 * tone) * (.80 + .42 * n1.r);
    float cav = mix(1., smoothstep(.05, .5, as.a), near); alb *= .72 + .28 * cav;
    float wheel = exp(-pow(abs(abs(lat - (lat > 0. ? 4. : -4.)) - .85) * 1.7, 2.)); alb *= 1. - .17 * wheel; // 車が通るわだち
    float crk = smoothstep(.492,.5, n2.r) * smoothstep(.508,.5, n2.r) * smoothstep(.45,.7, n1.g); alb *= 1. - .16 * crk * near;
    float aa = fwidth(lat) * .9 + .008, wear = smoothstep(.20,.52, n2.b * .5 + as.a * .55 + n1.g * .3);
    float ln = 1. - smoothstep(.09 - aa, .09 + aa, abs(abs(lat) - 7.1));
    float dash = smoothstep(0.,.12, mod(s, 12.)) * (1. - smoothstep(6., 6.12, mod(s, 12.)));
    ln = max(ln, dash * (1. - smoothstep(.075 - aa, .075 + aa, abs(lat))));
    ln *= mix(.85, wear, mid); alb = mix(alb, vec3(.72,.70,.65), ln * .92);
    // 端にたまった砂
    float sand = smoothstep(6.4, 8., abs(lat) + (n2.g - .5) * 2.4) * .55; alb = mix(alb, vec3(.30,.25,.19), sand * (1. - ln));
    // 濡れた路面（大波がかぶる所は水たまり、ほかも少しだけしっとり）
    float wz = smoothstep(uWet.x - 40., uWet.x + 25., s) * (1. - smoothstep(uWet.y - 25., uWet.y + 40., s));
    float pud = wz * smoothstep(.40,.56, n1.r * .55 + n1.g * .35 + n2.r * .22 + lat * uWet.z * .016), damp = max(wz * .75, .10 + .22 * smoothstep(.5,.72, n1.b));
    alb *= 1. - .42 * max(pud, damp * .8);
    vec3 tn = vec3((as.rg * 2. - 1.) * near * .6 + (as2.rg * 2. - 1.) * near * .45, 0.);
    vec3 S1 = normalize(cross(N, dFdx(vW) * dFdy(vUv.x) - dFdy(vW) * dFdx(vUv.x)) + 1e-6);
    float sm = max(pud, damp * .5); vec3 Nd = normalize(N + (vec3(tn.x, 0., tn.y)) * mix(.85, .02, pud));
    float lit = smoothstep(.22,.55, light); float F = pow(1. - max(dot(N, V), 0.), 5.);
    col = alb * light * vec3(1.06,.98,.90) * 2.35 * (1. + .55 * near * (dot(Nd, uSun) - dot(N, uSun)) / .28 * lit);
    vec3 Rf = reflect(-V, normalize(mix(Nd, N, .55))); Rf.y = abs(Rf.y);
    vec3 sky = mix(gxSky(normalize(Rf + vec3(0.,.12,0.))), gxFull(Rf), pud);
    spec = sky * (F * mix(.20,.92, pud) * mix(1., 1.35, damp) + .035 * pud) * mix(.35, 1., smoothstep(.1,.45, light));
    vec3 Hh = normalize(V + uSun); float nh = max(dot(Nd, Hh), 0.);
    spec += uGlow * vec3(3.4,1.9,.9) * lit * mix(sh, 1., .12) * (pow(nh, mix(38., 900., pud)) * mix(.30, 5., pud) * (.12 + F * 2.2));
    shK = .70 * lit;
  #elif defined(TERRAIN)
    float sum = vC.r + vC.g + vC.b + .001; vec3 hue = vC / sum;
    float grs = smoothstep(.36,.43, hue.g), snd = smoothstep(.40,.46, hue.r) * (1. - grs);
    vec3 a = texture2D(uNoise, vW.xz * .21).rgb, b = texture2D(uNoise, vW.xz * .037).rgb, c3 = texture2D(uNoise, vW.xz * .0071).rgb;
    float steep = smoothstep(.86,.66, N.y);
    vec3 rk = texture2D(uNoise, vec2(dot(vW.xz, vec2(.7,.7)) * .035, vW.y * .11)).rgb; vec3 rk2 = texture2D(uNoise, vec2(dot(vW.xz, vec2(-.7,.7)) * .13, vW.y * .31)).rgb;
    float fine = mix(.5, a.b * .5 + a.r * .5, mid);
    vec3 gt = mix(vec3(.80,.80,.62), vec3(1.42,1.08,.66), smoothstep(.3,.75, b.r * .6 + c3.g * .5));
    float amb = .055 + .05 * N.y; vec3 lift = mix(vec3(.55,.52,.60), vec3(.50,.52,.27), grs) * amb;
    vec3 g1 = (vC * 1.55 + lift * .8) * gt * (.42 + 1.12 * fine) * (.75 + .5 * b.g);
    vec3 s1 = (vC * 1.25 + lift * .5) * (.80 + .4 * fine) * (.9 + .2 * b.r);
    vec3 r1 = (vec3(lum) * vec3(1.65,1.36,1.14) + lift * .6) * (.45 + .7 * rk.r + .45 * rk2.g);
    col = mix(mix(s1, g1, grs), r1, steep);
    float dn = (texture2D(uNoise, vW.xz * .21 + uSun.xz * .012).r - a.r) * near * 3.; col *= 1. - dn;
    float lit = smoothstep(.08,.24, lum);
    float rim = pow(1. - max(dot(N, V), 0.), 3.) * max(dot(-V, uSun), 0.); spec = uGlow * vec3(1.4,.9,.35) * rim * grs * lit * .35;   // 逆光で草の先が光る
    if (vW.y < .9) col *= mix(.55, 1., smoothstep(.05,.9, vW.y));   // 波うちぎわは濡れて暗い
    shK = .66 * lit;
  #else
    vec3 an = abs(N); vec2 p = an.y > .75 ? vW.xz : an.x > an.z ? vW.zy : vW.xy;
    vec3 a = texture2D(uNoise, p * .23).rgb, b = texture2D(uNoise, p * vec2(.045,.02)).rgb;
    float gain = 1.45, sp = .12, gl = 24.; vec3 lift = vec3(.05,.05,.065) * (.6 + .4 * N.y);
    #if defined(WINDOW)
      vec3 hc = floor(vW * vec3(.45,.36,.45) + .5); float hw = fract(sin(dot(hc, vec3(12.98,78.23,37.7))) * 4375.5); col *= .8; emi = vec3(2.3,1.15,.38) * step(mix(.52, .30, uDN.x), hw) * (.55 + .45 * a.r) * mix(1.09, 1.5, uDN.x);   // あかりのついた窓
    #elif defined(ROOF)
      vec2 dn = N.y < .97 ? normalize(N.xz + 1e-5) : vec2(1., 0.); float al = dot(vW.xz, dn), ac = dot(vW.xz, vec2(-dn.y, dn.x));
      float row = fract(al * 1.9), cc = sin(ac * 15.7); float k = near * 1.3; k = min(k, 1.);
      col *= mix(1., (.55 + .5 * smoothstep(0.,.22, row)) * (.82 + .3 * cc), k) * (.75 + .5 * a.r); sp = .25; 
    #elif defined(METAL)
      sp = .8; gl = 60.; col *= .9 + .25 * a.g; gain = 1.6;
    #elif defined(ROCK)
      vec3 r2 = texture2D(uNoise, vec2(dot(vW.xz, vec2(.7,.7)) * .16, vW.y * .33)).rgb;
      float st = texture2D(uNoise, vec2(vW.x * .02 + vW.z * .02, vW.y * .42 + b.r * .25)).g; col = (vec3(lum) * vec3(1.40,1.04,.80) + vec3(.030,.025,.028)) * (.22 + .55 * a.r + .5 * r2.g + .75 * smoothstep(.3,.7, st)); gain = 1.45;
    #else
      col *= (.80 + .22 * a.b + .16 * a.r) * mix(1., .72, smoothstep(.55,.8, b.r) * step(an.y, .5) * .7);   // しっくいのムラ・雨だれ
    #endif
    col = col * gain + lift * (col / (lum + .08)) * .9;
    float F = pow(1. - max(dot(N, V), 0.), 5.); float lit = smoothstep(.05,.25, ndl) * smoothstep(.06,.2, lum);
    spec = gxSky(normalize(reflect(-V, N) * vec3(1.,0.,1.) + vec3(0., abs(reflect(-V, N).y) + .02, 0.))) * F * sp;
    spec += uGlow * vec3(3.,1.8,.9) * pow(max(dot(N, normalize(V + uSun)), 0.), gl) * sp * .5 * lit * sh;
    shK = .6 * lit;
  #endif
  shK *= uDN.z; col *= mix(vec3(1.), mix(vec3(.62,.70,.95), vec3(1.), sh), shK) * mix(1., mix(.55, 1., sh), shK);
  if (uDN.x > .001) {   // 日がしずむと焼きこんだ日なたを平らにならし、街灯とヘッドライトで照らす
    float l2 = dot(col, vec3(.3,.59,.11)); vec3 ab = col / (l2 + .10) * .30;
    #if defined(ROAD)
      ab = alb * 1.7; 
    #endif
    col *= mix(vec3(1.), uAmb * .34 / (l2 + .20), uDN.x); col += ab * gxLamp(vW) * (.55 + .45 * abs(N.y));
    #if defined(ROAD)   // ぬれた所に街灯がうつる
      vec3 rl = vW + vec3(Rf.x, 0., Rf.z) * min(5.5 / max(Rf.y, .12), 26.); spec += gxLm(vec3(rl.x, vW.y, rl.z), .1) * uDN.w * (.03 + F * .5) * (.4 + pud * 1.6);
    #endif
  }
#endif
  col += emi;
  col = gxFog(col + spec, vW);
  gl_FragColor = vec4(col, 1.);
  ${OUT_GL}
}`;
const surfCache = {};
function surf(kind, side, map) {
  const k = kind + (side || 0) + (map ? map.uuid : ''); if (surfCache[k]) return surfCache[k];
  const defs = {}; for (const d of kind.split(' ')) if (d) { const [a, b] = d.split('='); defs[a] = b || 1; }
  const own = T.UniformsUtils.clone(T.UniformsLib.lights); own.uMap = {value: map || null}; if (map && map.encoding === T.sRGBEncoding) defs.SRGBMAP = 1;
  return surfCache[k] = new T.ShaderMaterial({uniforms: share(own, ['uSun', 'uTime', 'uNoise', 'uAsph', 'uWet', 'uCube']), defines: defs, lights: true, vertexColors: true, side: side || T.FrontSide, extensions: {derivatives: true, shaderTextureLOD: true}, vertexShader: SURF_VS, fragmentShader: SURF_FS});
}

// ---------------- 地形を地図に写しとる（高さ・色）：海の深さ、木と草の足もとに使う ----------------
let LAND = null;
function rasterLand(mesh) {
  if (LAND && LAND.geo === mesh.geometry) return LAND;
  const g = mesh.geometry, p = g.attributes.position, c = g.attributes.color, ix = g.index, m = mesh.matrixWorld, v = new T.Vector3(), n = p.count;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); X[i] = v.x; Y[i] = v.y; Z[i] = v.z; if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z; }
  const D = 1.5, W = Math.ceil((x1 - x0) / D) + 1, H = Math.ceil((z1 - z0) / D) + 1, h = new Float32Array(W * H).fill(-30), col = new Float32Array(W * H * 3);
  const norm = c.normalized ? (c.array.BYTES_PER_ELEMENT === 1 ? 255 : 65535) : 1, cs = c.itemSize, ca = c.array, isI = c.isInterleavedBufferAttribute;
  const cc = (i, k) => isI ? (k === 0 ? c.getX(i) : k === 1 ? c.getY(i) : c.getZ(i)) / norm : ca[i * cs + k] / norm;
  const cnt = ix ? ix.count : n;
  for (let t = 0; t < cnt; t += 3) {
    const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, d = ix ? ix.getX(t + 2) : t + 2;
    const ax = (X[a] - x0) / D, az = (Z[a] - z0) / D, bx = (X[b] - x0) / D, bz = (Z[b] - z0) / D, dx = (X[d] - x0) / D, dz = (Z[d] - z0) / D, det = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(det) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))), i1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx))), j0 = Math.max(0, Math.ceil(Math.min(az, bz, dz))), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, dz)));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = ((bz - dz) * (i - dx) + (dx - bx) * (j - dz)) / det, w = ((dz - az) * (i - dx) + (ax - dx) * (j - dz)) / det, q = 1 - u - w; if (u < -.001 || w < -.001 || q < -.001) continue;
      const o = j * W + i, y = u * Y[a] + w * Y[b] + q * Y[d]; if (y > h[o]) { h[o] = y; for (let k = 0; k < 3; k++) col[o * 3 + k] = u * cc(a, k) + w * cc(b, k) + q * cc(d, k); } }
  }
  const dt = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { dt[i * 4] = dt[i * 4 + 1] = dt[i * 4 + 2] = Math.max(0, Math.min(255, (h[i] + 6) / 8 * 255)); dt[i * 4 + 3] = 255; }
  const tex = new T.DataTexture(dt, W, H, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  U.uLand.value = tex; U.uLandR.value.set(x0, z0, 1 / (W * D), 1 / (H * D));
  LAND = {geo: g, h, col, W, H, D, x0, z0,
    at(x, z) { const u = (x - x0) / D, w = (z - z0) / D, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return -30; const a = u - i, b = w - j, o = j * W + i; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + W] * (1 - a) + h[o + W + 1] * a) * b; },
    rgb(x, z) { const i = Math.max(0, Math.min(W - 1, Math.round((x - x0) / D))), j = Math.max(0, Math.min(H - 1, Math.round((z - z0) / D))), o = (j * W + i) * 3; return [col[o], col[o + 1], col[o + 2]]; }};
  return LAND;
}

// ---------------- 海 ----------------
function seaMesh() {
  const m = new T.ShaderMaterial({uniforms: share({}, ['uSun', 'uTime', 'uNoise', 'uWatN', 'uLand', 'uLandR', 'uFwP', 'uFwC']), transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: SKY_GL + FOG_GL + `varying vec3 vW; uniform sampler2D uWatN, uLand; uniform vec4 uLandR; uniform vec4 uFwP[6]; uniform vec3 uFwC[6];
    void main(){
      vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; float t = uTime;
      vec2 luv = (p - uLandR.xy) * uLandR.zw; float inside = step(0., luv.x) * step(luv.x, 1.) * step(0., luv.y) * step(luv.y, 1.);
      float bed = mix(-6., texture2D(uLand, luv).r * 8. - 6., inside); float dep = clamp(-bed, 0., 6.);
      vec4 a = texture2D(uWatN, p * .055 + t * vec2(.011,.006)), b = texture2D(uWatN, p * .017 - t * vec2(.004,.006)), c = texture2D(uWatN, p * .21 + t * vec2(-.03,.022)), e = texture2D(uWatN, p * .0042 + t * vec2(.0012,.0005));
      vec2 n = (a.rg - .5) * exp(-dist * .0045) * 1.0 + (b.rg - .5) * .95 * exp(-dist * .0012) + (c.rg - .5) * .8 * exp(-dist * .02) + (e.rg - .5) * .5;
      vec3 N = normalize(vec3(n.x * .66, 1., n.y * .66));
      float nv = max(dot(N, V), 0.), F = .02 + .98 * pow(1. - nv, 5.); F = min(F, .74);
      vec3 R = reflect(-V, N); R.y = abs(R.y) + .10; R = normalize(R);
      vec3 sky = gxSky(R); vec4 k = gxCloud(R); sky = mix(sky, k.rgb, k.a * .7);
      vec3 deep = vec3(.010,.105,.185), shal = vec3(.045,.38,.38), body = mix(shal, deep, smoothstep(.2, 4.6, dep)) * uAmb * mix(1., .75, uDN.y);
      body += uGlow * vec3(.05,.20,.16) * pow(max(dot(-V, uSun), 0.), 3.) * smoothstep(.45,.8, a.a);   // 波の先を光が抜ける
      vec3 col = mix(body, sky, F);
      float rs = max(dot(R, uSun), 0.), far = smoothstep(60., 900., dist);
      float gl = pow(rs, mix(420., 130., far)) * mix(16., 5., far), tw = pow(texture2D(uNoise, p * .35 + t * .05).b, 6.) * 9. * exp(-dist * .006);
      col += uGlow * mix(1., .38, uDN.y) * vec3(2.4,1.15,.42) * mix(vec3(1.), vec3(.8,1.4,2.6), uDN.y) * (gl + pow(rs, 26.) * .34 + pow(rs, 90.) * tw);
      if (uDN.w > .01) {   // 港や橋の灯り・花火が水にゆれてうつる
        vec2 rd = normalize(R.xz + 1e-5); vec3 lg = vec3(0.); for (int i = 0; i < 5; i++) { float q = 5. + float(i * i) * 5.; lg += gxLm(vec3(p.x + rd.x * q + n.x * 7., 2., p.y + rd.y * q + n.y * 7.), .035); } col += lg * uDN.w * (F * .55 + .05) * (.35 + 1.3 * a.a);
        for (int i = 0; i < 6; i++) { vec3 fd = uFwP[i].xyz - vW; float fl = length(fd); float fs = max(dot(R, fd / fl), 0.); col += uFwC[i] * (pow(fs, 40.) * .55 + pow(fs, 7.) * .035) * (.3 + 1.2 * a.a); } }
      float ns = texture2D(uNoise, p * .11 + t * .012).g, ns2 = texture2D(uNoise, p * .5 - t * .02).b;
      float w1 = sin(dep * 6. - t * 1.15 + ns * 5.) * .5 + .5;
      float foam = smoothstep(.75, 0., dep) * .9 + smoothstep(2.1, .3, dep) * pow(w1, 5.) * .8; foam *= smoothstep(.28,.62, ns * .55 + ns2 * .6); foam *= inside;
      foam += smoothstep(.80,.92, a.a * .5 + b.a * .5) * smoothstep(.45,.7, ns2) * .28 * exp(-dist * .004);
      col = mix(col, vec3(1.02,.86,.76) * mix(vec3(1.), uAmb * .8, uDN.x) + gxLm(vW, .12) * .2 * uDN.w, clamp(foam, 0., .92));
      float al = mix(.35, 1., smoothstep(.0, 1.5, dep)); al = max(al, max(clamp(foam, 0., 1.), F));
      col = mix(col, gxFog(col, vW), .72); gl_FragColor = vec4(col, al); ${OUT_GL} }`});
  const s = new T.Mesh(new T.PlaneGeometry(9000, 9000), m); s.rotation.x = -Math.PI / 2; s.position.set(100, -.05, -200); s.renderOrder = 1; return s;
}

function lakeMat(night) {   // ほかのコースの湖・川・夜の海：さざ波に空とまわりの景色がうつる
  return new T.ShaderMaterial({uniforms: Object.assign(share({}, ['uSun', 'uTime', 'uNoise', 'uWatN', 'uCube', 'uFwP', 'uFwC']), {uBody: {value: night ? new T.Vector3(.003, .008, .020) : new T.Vector3(.020, .120, .135)}}), side: T.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: SKY_GL + FOG_GL + `varying vec3 vW; uniform sampler2D uWatN; uniform samplerCube uCube; uniform vec3 uBody; uniform vec4 uFwP[6]; uniform vec3 uFwC[6];
    void main(){
      vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; float t = uTime;
      vec4 a = texture2D(uWatN, p * .070 + t * vec2(.012,.007)), b = texture2D(uWatN, p * .021 - t * vec2(.005,.007)), c = texture2D(uWatN, p * .23 + t * vec2(-.03,.022));
      vec2 n = (a.rg - .5) * exp(-dist * .006) + (b.rg - .5) * .7 * exp(-dist * .0016) + (c.rg - .5) * .8 * exp(-dist * .025);
      vec3 N = normalize(vec3(n.x * .42, 1., n.y * .42)), R = reflect(-V, N); R.y = abs(R.y) + .03; R = normalize(R);
      float F = min(.03 + .97 * pow(1. - max(dot(N, V), 0.), 5.), .80);
      vec3 sky = gxSky(R); vec4 k = gxCloud(R); sky = mix(sky, k.rgb, k.a * .8);
      if (uTk > .5) sky = mix(sky, min(textureCubeLodEXT(uCube, R, 2.5).rgb, vec3(4.)), exp(-dist * .006) * .75);
      vec3 col = mix(uBody * (.75 + .5 * b.a) * mix(vec3(1.), uAmb, uDN.x), sky, F); float rs = max(dot(R, uSun), 0.);
      col += uTs * (pow(rs, 380.) * 5. + pow(rs, 40.) * .12) * (.4 + a.a);
      if (uTx.w > .5) { vec2 g = p * .045; float cw = pow(texture2D(uNoise, vec2(g.x * .9, g.y * .12) + n * .35).g, 3.) * 2.2; col += mix(vec3(1.,.62,.28), vec3(.45,.65,1.), step(.5, texture2D(uNoise, p * .004).r)) * cw * F * .38 * exp(-dist * .002); }   // 街の灯りが水にのびる
      if (uDN.y > .5) for (int i = 0; i < 6; i++) { vec3 fd = uFwP[i].xyz - vW; float fs = max(dot(R, fd / length(fd)), 0.); col += uFwC[i] * (pow(fs, 40.) * .55 + pow(fs, 7.) * .035) * (.3 + 1.2 * a.a); }   // 花火がうつる
      col = mix(col, gxFog(col, vW), .85); gl_FragColor = vec4(col, 1.); ${OUT_GL} }`});
}

// ---------------- 木と草 ----------------
const FOL_GL = `
vec3 gxLeaf(vec3 alb, vec3 N, vec3 w, float lit, float ao){
  vec3 V = normalize(cameraPosition - w); float d = dot(N, uSun), tr = pow(max(dot(-V, uSun), 0.), 4.);
  vec3 L = uLf.x * uGlow * vec3(3.1,1.95,1.05) * lit * (max(d * .75 + .25, 0.) + tr * .95 * vec3(.95,1.1,.45)) + mix(vec3(.17,.15,.17), vec3(.34,.37,.56), N.y * .5 + .5) * 1.1 * uLf.y * uAmb * mix(1., 1.3, uDN.y) + gxLamp(w) * .8 + uDa;
  return alb * L * ao;
}`;
function quadStrip(P0, out) { out.push(P0); }
function treeGeo(kind) {   // 近くの木：葉の1枚1枚が分かる形（法線は丸くふくらんだ向き＝やわらかい陰）
  const pos = [], nor = [], uv = [], ao = [], idx = [], R = rng(17 + kind * 7);
  const vert = (p, n, u, v, a) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); ao.push(a); return pos.length / 3 - 1; };
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const trunk = (pts, r0, r1, sd) => { const base = pos.length / 3; pts.forEach((p, k) => { const t = k / (pts.length - 1), r = r0 + (r1 - r0) * t; for (let j = 0; j <= sd; j++) { const a = j / sd * 6.283, n = V3(Math.cos(a), 0, Math.sin(a)); vert(p.clone().addScaledVector(n, r), n, .76 + .23 * j / sd, .51 + .48 * ((t * 2) % 1.0001), .7 + .3 * t); } });
    for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < sd; j++) { const a = base + k * (sd + 1) + j, b = a + sd + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  const card = (c, right, up, n, u0, v0, u1, v1, a) => { const b = pos.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { const q = c.clone().addScaledVector(right, x).addScaledVector(up, y); vert(q, n(q), x < 0 ? u0 : u1, y < 0 ? v1 : v0, a); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  if (kind === 0) {   // ヤシ
    const pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push(V3(Math.pow(t, 1.7) * 1.7, t * 8.7, Math.sin(t * 2) * .15)); }
    trunk(pts, .30, .15, 7); const top = pts[7];
    for (let k = 0; k < 17; k++) { const ring = k < 7 ? 0 : 1, a = k * 2.399 + R() * .3, el = ring ? .15 - R() * .45 : .95 - R() * .35, L = 3.7 + R() * .8, dir = V3(Math.cos(a), 0, Math.sin(a)), sdv = V3(-dir.z, 0, dir.x), S = 6; let p = top.clone(), an = el; const base = pos.length / 3;
      for (let s = 0; s <= S; s++) { const t = s / S, w = .95 * (.45 + .55 * Math.sin(Math.PI * Math.min(1, t * .85 + .2))), up = V3(-dir.x * Math.sin(an), Math.cos(an), -dir.z * Math.sin(an)), n = up.clone().multiplyScalar(.75).addScaledVector(dir, .3).normalize(), dr = .30 + t * .35;
        vert(p.clone().addScaledVector(sdv, -w).addScaledVector(up, -w * dr), n.clone().addScaledVector(sdv, -.45).normalize(), .02 + t * .46, .02, .55 + .45 * t); vert(p, n, .02 + t * .46, .25, .55 + .45 * t); vert(p.clone().addScaledVector(sdv, w).addScaledVector(up, -w * dr), n.clone().addScaledVector(sdv, .45).normalize(), .02 + t * .46, .48, .55 + .45 * t);
        p = p.clone().addScaledVector(dir, Math.cos(an) * L / S).add(V3(0, Math.sin(an) * L / S, 0)); an -= .16 + t * .20; }
      for (let s = 0; s < S; s++) { const b = base + s * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); } }
  } else if (kind === 1) {   // かさ松
    trunk([V3(0, 0, 0), V3(.12, 1.8, 0), V3(.05, 3.6, .1), V3(0, 5.2, 0)], .32, .2, 7);
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + .4; trunk([V3(0, 4.0 + k * .16, 0), V3(Math.cos(a) * 1.1, 5.0, Math.sin(a) * 1.1), V3(Math.cos(a) * 2.3, 5.9, Math.sin(a) * 2.3)], .12, .05, 4); }
    const ctr = V3(0, 5.1, 0), nf = q => q.clone().sub(ctr).multiply(V3(.6, 1.5, .6)).normalize();
    for (let k = 0; k < 46; k++) { const a = k * 2.399, r = Math.sqrt((k + .5) / 46) * 3.1, y = 6.0 + (1 - (r / 3.3) ** 2) * 1.15 + (R() - .5) * .35, s = .98 + R() * .35, b = R() * 6.283, c = V3(Math.cos(a) * r, y, Math.sin(a) * r), flat = k % 3;
      const right = V3(Math.cos(b), (R() - .5) * .5, Math.sin(b)).multiplyScalar(s), up = flat ? V3(-Math.sin(b) * .8, .45, Math.cos(b) * .8).multiplyScalar(s) : V3((R() - .5) * .4, .85, (R() - .5) * .4).multiplyScalar(s * .75); card(c, right, up, nf, .51, .01, .99, .49, .62 + .38 * Math.min(1, (y - 5.8) / 1.1)); }
  } else if (kind === 3) {   // 広葉樹（もくもくした葉のかたまり）
    trunk([V3(0, 0, 0), V3(.06, 1.6, .03), V3(0, 3.6, 0)], .27, .15, 6); for (let k = 0; k < 4; k++) { const q = k * 1.7 + .5; trunk([V3(0, 2.6 + k * .25, 0), V3(Math.cos(q) * .8, 3.6, Math.sin(q) * .8), V3(Math.cos(q) * 1.5, 4.4, Math.sin(q) * 1.5)], .1, .04, 4); }
    const B = [[0, 4.75, 0, 2.15, 26], [1.45, 4.0, .6, 1.5, 13], [-1.25, 4.15, -.8, 1.5, 13], [.1, 3.95, 1.5, 1.25, 9], [.2, 5.9, -.2, 1.3, 10]], ctr = V3(0, 4.2, 0), nf = q => q.clone().sub(ctr).multiply(V3(1, 1.15, 1)).normalize();
    for (const [bx, by, bz, br, n] of B) for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), q = k * 2.4 + bx, d = V3(Math.cos(q) * r, y, Math.sin(q) * r), c = V3(bx, by, bz).addScaledVector(d, br * .72), s = .82 + R() * .34, ro = R() * 6.28;
      const t1 = V3(-d.z, .0, d.x).normalize(), t2 = V3().crossVectors(d, t1).normalize(); if (t1.lengthSq() < .1) t1.set(1, 0, 0); const rt = t1.clone().multiplyScalar(Math.cos(ro)).addScaledVector(t2, Math.sin(ro)).addScaledVector(d, .35 * (R() - .5)).multiplyScalar(s), u = t2.clone().multiplyScalar(Math.cos(ro)).addScaledVector(t1, -Math.sin(ro)).addScaledVector(d, .35 * (R() - .5)).multiplyScalar(s);
      card(c, rt, u, nf, .01, .01, .49, .49, .55 + .45 * Math.max(0, Math.min(1, (c.y - 2.6) / 3.6))); }
  } else if (kind === 4) {   // 杉・モミ（枝が段々に広がる）
    trunk([V3(0, 0, 0), V3(0, 3, 0), V3(0, 10.4, 0)], .24, .05, 6); let q = 0;
    for (let lv = 0; lv < 13; lv++) { const t = lv / 12, y = 1.7 + t * 8.9, rr = 2.45 * Math.pow(1 - t, .85) + .28, n = lv < 8 ? 7 : 5; q += .45;
      for (let k = 0; k < n; k++) { const a = q + k / n * 6.283 + R() * .25, d = V3(Math.cos(a), 0, Math.sin(a)), L = rr * (.85 + R() * .3), dr = -.34 + t * .75, out = V3(d.x, dr, d.z).normalize(), sdv = V3(-d.z, 0, d.x), nf = p => V3(p.x * .55, .75, p.z * .55).add(d.clone().multiplyScalar(.35)).normalize();
        card(V3(0, y, 0).addScaledVector(out, L * .5), sdv.clone().multiplyScalar(L * .46).add(V3(0, (R() - .5) * .3, 0)), out.clone().multiplyScalar(L * .56), nf, .51, .01, .99, .49, .5 + .5 * t); } }
    card(V3(0, 10.9, 0), V3(.4, 0, 0), V3(0, .9, 0), () => V3(0, 1, 0), .51, .01, .99, .49, 1); card(V3(0, 10.9, 0), V3(0, 0, .4), V3(0, .9, 0), () => V3(0, 1, 0), .51, .01, .99, .49, 1);
  } else {   // 糸杉
    trunk([V3(0, 0, 0), V3(0, 1.6, 0)], .2, .16, 6); const nf = q => V3(q.x, .25, q.z).normalize();
    for (let k = 0; k < 40; k++) { const t = k / 40, y = .9 + t * 7.8, r = (.78 * Math.sin(Math.PI * Math.min(1, .16 + t * .84)) + .05) * .55, a = k * 2.399, s = .85 - t * .38, c = V3(Math.cos(a) * r, y, Math.sin(a) * r); card(c, V3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(s), V3(-Math.cos(a) * .12, 1.05, -Math.sin(a) * .12).multiplyScalar(s * 1.25), nf, .01, .51, .49, .99, .6 + .4 * t); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aAo', new T.Float32BufferAttribute(ao, 1)); g.setIndex(idx); g.computeBoundingBox(); return g;
}
const LEAF_VS = `attribute float aAo; attribute vec3 aTint;
#ifdef TINT
attribute vec3 aCol; varying vec3 vK;
#endif
#ifdef GRASS
uniform vec2 uFar;
#endif
varying vec2 vUv; varying vec3 vW, vN, vT; varying float vA; uniform float uTime; uniform float uBend;
void main(){
#ifdef TINT
 vK = aCol;
#endif
 vUv = uv; vA = aAo; vT = aTint; vec3 q = position;
#ifdef GRASS
 vT.x = abs(aTint.x); float R = aTint.x < 0. ? uFar.y : uFar.x; q *= smoothstep(0., 1., (R - distance(cameraPosition.xz, instanceMatrix[3].xz)) / (R * .5));   // 遠くでは地面に埋もれ、近づくほど伸びる（急に現れない）
#endif
 vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  float h = max(position.y, 0.) * uBend; float ph = w.x * .11 + w.z * .07; w.x += (sin(uTime * 1.3 + ph) * .5 + sin(uTime * 3.7 + ph * 5. + position.x) * .14) * h * h; w.z += cos(uTime * 1.1 + ph * 1.3 + position.z * .4) * .4 * h * h;
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TINT_GL = 'vec3 gxTint(vec3 t, vec3 k, vec3 n, float snow){ vec3 a = mix(k * t.g * t.g * 2.3, t * t * vec3(.42,.46,.50), smoothstep(.05, .12, t.r - t.b)); return mix(a, vec3(.80,.84,.90) * (.55 + .5 * t.g), snow * smoothstep(.10, .62, n.y)); }';
const leafMat = (bend, grass, K) => new T.ShaderMaterial({defines: grass ? {GRASS: 1} : K ? {TINT: 1} : {}, uniforms: Object.assign(share({}, ['uSun', 'uTime', 'uNoise', 'uTrees']), {uFar: {value: new T.Vector2(GR_FAR, GR_THIN)}, uBend: {value: bend}, uSnow: {value: K ? K.snow || 0 : 0}}, K ? {uTrees: ATL2} : {}), side: T.DoubleSide, vertexShader: LEAF_VS, alphaToCoverage: true,
  fragmentShader: SKY_GL + FOG_GL + FOL_GL + TINT_GL + `varying vec2 vUv; varying vec3 vW, vN, vT; varying float vA; uniform sampler2D uTrees; uniform float uSnow;
#ifdef TINT
varying vec3 vK;
#endif
  void main(){ vec4 t = texture2D(uTrees, vUv); float a = clamp((t.a - .42) / max(fwidth(t.a), .08) + .5, 0., 1.); if (a < .2) discard; vec3 alb = t.rgb * t.rgb;
#ifdef TINT
 alb = gxTint(t.rgb, vK, normalize(vN), uSnow);
#endif
    ${grass ? 'alb = mix(alb * 1.25, vec3(.13,.17,.06), .5) * (.7 + .8 * vA); if (uTk > .5) alb = vT * vec3(.62,.70,.50) * (.30 + 1.1 * t.g) * (.45 + .7 * vA); float ao = .45 + .55 * vA;' : 'float ao = vA;'}
    vec3 c = gxLeaf(alb, normalize(vN), vW, ${grass ? 'smoothstep(.03, .22, vT.g) * (.45 + .55 * vA)' : 'vT.x'}, ao); gl_FragColor = vec4(gxFog(c, vW), a); ${OUT_GL} }`});
// 遠くの木：近くの木を写真にとって1枚の板にはる（陰はその場で計算）
const ATL2 = {value: null};
function shootTree(geo, tex) {
  const bb = geo.boundingBox, w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.04, h = (bb.max.y - bb.min.y) * 1.02, cx = (bb.max.x + bb.min.x) / 2;
  const cam = new T.OrthographicCamera(-w / 2, w / 2, h, 0, .1, 60); cam.position.set(cx, bb.min.y, 30); cam.updateMatrixWorld();
  const sc = new T.Scene(), out = [], old = renderer.getRenderTarget(), ca = renderer.getClearAlpha(), cc = renderer.getClearColor(new T.Color());
  for (const nrm of [0, 1]) { const rt = new T.WebGLRenderTarget(256, 512, {minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true});
    const m = new T.ShaderMaterial({uniforms: {uTrees: tex || U.uTrees}, side: T.DoubleSide, vertexShader: 'attribute float aAo; varying vec2 vUv; varying vec3 vN; varying float vA; void main(){ vUv = uv; vA = aAo; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; varying vec3 vN; varying float vA; uniform sampler2D uTrees; void main(){ vec4 t = texture2D(uTrees, vUv); if (t.a < .4) discard; gl_FragColor = vec4(${nrm ? 'normalize(vN) * .5 + .5' : 't.rgb * sqrt(vA)'}, 1.); }`});
    const me = new T.Mesh(geo, m); sc.add(me); renderer.setRenderTarget(rt); renderer.setClearColor(nrm ? 0x80c080 : 0x3a4420, 0); renderer.clear(); renderer.render(sc, cam); sc.remove(me); out.push(rt.texture); }
  renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); return {map: out[0], nrm: out[1], w, h, cx, y0: bb.min.y};
}
function farTrees(shot, list, K) {
  const n = list.length, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4), l = new Float32Array(n); list.forEach((t, k) => { a.set([t.x, t.y, t.z, t.s], k * 4); l[k] = t.lit * (t.r % 1 > .5 ? 1 : -1); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aL', new T.InstancedBufferAttribute(l, 1)); g.instanceCount = n; if (K) { const q = new Float32Array(n * 3); list.forEach((t, k) => q.set(t.c, k * 3)); g.setAttribute('aCol', new T.InstancedBufferAttribute(q, 3)); }
  const m = new T.ShaderMaterial({defines: K ? {TINT: 1} : {}, uniforms: Object.assign(share({}, ['uSun', 'uTime', 'uNoise']), {uSnow: {value: K ? K.snow || 0 : 0}, uM: {value: shot.map}, uNm: {value: shot.nrm}, uD: {value: new T.Vector3(shot.w, shot.h, shot.y0)}, uNear: {value: NEAR}}), side: T.DoubleSide, alphaToCoverage: true,
    vertexShader: `attribute vec4 aP; attribute float aL;
#ifdef TINT
attribute vec3 aCol; varying vec3 vK;
#endif
 uniform vec3 uD; uniform float uNear; varying vec2 vUv; varying vec3 vW, vR, vF; varying float vL; uniform float uTime;
      void main(){
#ifdef TINT
 vK = aCol;
#endif
 vec3 f = cameraPosition - aP.xyz; f.y = 0.; float d = length(f); f /= max(d, .01); vec3 r = vec3(f.z, 0., -f.x); vF = f; vL = abs(aL); float fl = sign(aL); vR = r * fl; vUv = vec2(position.x + .5, position.y);
        vec3 w = aP.xyz + r * position.x * fl * uD.x * aP.w + vec3(0., (position.y * uD.y + uD.z) * aP.w, 0.); w.x += sin(uTime * 1.2 + aP.x) * .12 * position.y * position.y; if (d < uNear) w = vec3(0., -999., 0.); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: SKY_GL + FOG_GL + FOL_GL + TINT_GL + `varying vec2 vUv; varying vec3 vW, vR, vF; varying float vL; uniform sampler2D uM, uNm; uniform float uSnow;
#ifdef TINT
varying vec3 vK;
#endif
      void main(){ vec4 t = texture2D(uM, vUv); float a = clamp((t.a - .38) / max(fwidth(t.a), .1) + .5, 0., 1.); if (a < .2) discard; vec3 n = texture2D(uNm, vUv).rgb * 2. - 1.; vec3 N = normalize(vR * n.x + vec3(0., n.y, 0.) + vF * abs(n.z));
        vec3 al = t.rgb * t.rgb;
#ifdef TINT
 al = gxTint(t.rgb, vK, N, uSnow);
#endif
 gl_FragColor = vec4(gxFog(gxLeaf(al, N, vW, vL, 1.), vW), a); ${OUT_GL} }`});
  const me = new T.Mesh(g, m); me.frustumCulled = false; return me;
}
const NEAR = 85; const CAP = 320, GR_FAR = 92, GR_THIN = 62, GR_PAD = 7;   // 草：92m先から伸びはじめ、うち3割は62mから（PAD＝次に選び直すまでに進む分）
let WOOD = null;
const litAt = (x, z) => { const c = LAND.rgb(x, z), l = c[0] * .3 + c[1] * .59 + c[2] * .11; return Math.max(.18, Math.min(1, (l - .035) / .11)); };
function buildWood(add, ex, TK) {   // TK＝ほかのコースの木（種類ごとの形・色・大きさ）
  const all = [[], [], []]; for (const t of ex.trees || []) { const o = t.length > 6 ? 1 : 0, kd = o ? t[0] : t[5], K = TK && TK[kd]; if (TK && !K) continue; const q = {x: t[o], y: t[1 + o], z: t[2 + o], s: t[3 + o], r: t[4 + o], lit: litAt(t[o], t[2 + o])}; if (K) { const v = .82 + ((q.x * 7.3 + q.z * 3.1) % 1 + 1) % 1 * .36, w = .9 + ((q.x * 3.7 - q.z * 5.9) % 1 + 1) % 1 * .2; let c = K.col; if (o && !K.keep) { _tc.setHex(t[6]); c = [_tc.r, _tc.g, _tc.b]; if (K.lin) c = c.map(x => Math.pow(x, 2.2) * K.lin); } q.c = [c[0] * v * w, c[1] * v, c[2] * v]; q.r += .001; } all[kd].push(q); }
  WOOD = {kinds: [], t: 9, grass: null};
  const dep = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: U.uTrees.value, alphaTest: .4, side: T.DoubleSide});
  if (TK && !ATL2.value) ATL2.value = leafAtlas2(); const dep2 = TK && new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: ATL2.value, alphaTest: .4, side: T.DoubleSide});
  for (let k = 0; k < 3; k++) { const K = TK && TK[k]; if (TK && (!K || !all[k].length)) continue; const geo = treeGeo(K ? K.g : k); if (K) { geo.scale(K.w, K.h, K.w); geo.computeBoundingBox(); } const shot = shootTree(geo, K && ATL2); add(farTrees(shot, all[k], K));
    const im = new T.InstancedMesh(geo, leafMat(K ? .035 : [.085, .03, .05][k], false, K), CAP); im.frustumCulled = false; im.castShadow = true; im.customDepthMaterial = K ? dep2 : dep; im.count = 0; if (K) geo.setAttribute('aCol', new T.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(T.DynamicDrawUsage)); im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('aTint', new T.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(T.DynamicDrawUsage)); add(im); WOOD.kinds.push({im, list: all[k]}); }
  // 道ばたの草（道にそって約2万株の置き場所を決めておき、カメラの近くだけ描く）
  const R = rng(99), tuft = []; for (let i = 0; i < N; i++) { tuft.push([]); for (let k = 0; k < 24; k++) { const sd = R() < .5 ? -1 : 1, o = HALF + .9 + Math.pow(R(), 1.6) * 17, p = P[i], x = p.x + SIDE[i].x * sd * o + (R() - .5) * 2, z = p.z + SIDE[i].z * sd * o + (R() - .5) * 2, y = LAND.at(x, z); if (y < (TK ? -20 : .8) || Math.abs(y - p.y) > 9) continue;
      const c = LAND.rgb(x, z), sum = c[0] + c[1] + c[2] + 1e-4; if (c[1] / sum < .405 || (TK && c[1] < .075)) continue; let near = false; for (let q = 0; q < N; q += 5) { const dx = P[q].x - x, dz = P[q].z - z; if (dx * dx + dz * dz < 64 && Math.abs(P[q].y - y) < 5) { near = true; break; } } if (near) continue;
      tuft[i].push({x, y: y - .04, z, s: .5 + R() * .75, r: R() * 6.28, lit: litAt(x, z), c}); } }
  const pos = [], nor = [], uv = [], ao = [], idx = []; for (let k = 0; k < 3; k++) { const a = k * 1.047, c = Math.cos(a) * .55, s = Math.sin(a) * .55, b = pos.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x * c, y * .85, x * s); nor.push(0, 1, 0); uv.push(x < 0 ? .502 : .748, y ? .505 : .995); ao.push(y); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aAo', new T.Float32BufferAttribute(ao, 1)); g.setIndex(idx);
  const M = 4200; g.setAttribute('aTint', new T.InstancedBufferAttribute(new Float32Array(M * 3), 3).setUsage(T.DynamicDrawUsage));
  const gm = new T.InstancedMesh(g, leafMat(.35, true), M); gm.frustumCulled = false; gm.count = 0; gm.instanceMatrix.setUsage(T.DynamicDrawUsage); add(gm); WOOD.grass = {im: gm, tuft, M};
}
const _tc = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _up = new T.Vector3(0, 1, 0), _p = new T.Vector3(), _s = new T.Vector3();
function put(im, k, t, a, b, c) { _m.compose(_p.set(t.x, t.y, t.z), _q.setFromAxisAngle(_up, t.r), _s.set(t.s, t.s, t.s)); im.setMatrixAt(k, _m); im.geometry.attributes.aTint.setXYZ(k, a, b, c); const q = im.geometry.attributes.aCol; if (q) q.setXYZ(k, t.c[0], t.c[1], t.c[2]); }
function tickWood(dt) {
  if (!WOOD) return; WOOD.t += dt; if (WOOD.t < .12 && !WOOD.force) return; WOOD.t = 0; WOOD.force = false; const cp = camera.position;
  for (const K of WOOD.kinds) { let n = 0; for (const t of K.list) { const dx = t.x - cp.x, dz = t.z - cp.z; if (dx * dx + dz * dz < (NEAR + 7) ** 2 && n < CAP) put(K.im, n++, t, t.lit, 0, 0); } K.im.count = n; K.im.instanceMatrix.needsUpdate = true; K.im.geometry.attributes.aTint.needsUpdate = true; if (K.im.geometry.attributes.aCol) K.im.geometry.attributes.aCol.needsUpdate = true; }
  const G = WOOD.grass, f = camera.getWorldDirection(_p), fl = Math.hypot(f.x, f.z) || 1, fx = f.x / fl, fz = f.z / fl, R2 = (GR_FAR + GR_PAD) ** 2, r2 = (GR_THIN + GR_PAD) ** 2; let n = 0;
  for (let i = 0; i < N && n < G.M; i++) { const a = P[i].x - cp.x, b = P[i].z - cp.z; if (a * a + b * b > (GR_FAR + GR_PAD + 24) ** 2) continue;
    for (const t of G.tuft[i]) { const dx = t.x - cp.x, dz = t.z - cp.z, d = dx * dx + dz * dz, thin = t.r < 2; if (d > (thin ? r2 : R2) || dx * fx + dz * fz < -9) continue; if (n >= G.M) break; put(G.im, n++, t, (t.c[0] * 1.9 + .02) * (thin ? -1 : 1), t.c[1] * 1.7 + .02, t.c[2] * 1.2); } }
  G.im.count = n; G.im.instanceMatrix.needsUpdate = true; G.im.geometry.attributes.aTint.needsUpdate = true;
}

// ---------------- 車：景色の映りこみ・影・サスペンション ----------------
let probe = null, probeFace = 0;
function makeProbe() {
  if (probe) return; const rt = new T.WebGLCubeRenderTarget(256, {format: T.RGBAFormat, type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter});
  probe = {rt, cam: new T.CubeCamera(.6, 900, rt)}; U.uCube.value = rt.texture;
}
function shootProbe(n) {   // 1回に1面ずつ（6回で1周）
  const hid = []; for (const c of cars) if (c.g.visible) { c.g.visible = false; hid.push(c.g); }
  for (const o of GFX.noProbe) if (o.visible) { o.visible = false; hid.push(o); }
  probe.cam.position.set(player.pos.x, player.pos.y + .95, player.pos.z); probe.cam.updateMatrixWorld(true);
  const ex = renderer.toneMappingExposure, sh = renderer.shadowMap.autoUpdate; renderer.toneMappingExposure = -1; renderer.shadowMap.autoUpdate = false; const old = renderer.getRenderTarget(), kw = U.uTx.value.w; U.uCube.value = null; U.uTx.value.w = 0;   // 描いている途中の面を道が読まないように
  for (let k = 0; k < n; k++) { probe.rt.texture.generateMipmaps = probeFace === 5 || k === n - 1; renderer.setRenderTarget(probe.rt, probeFace); renderer.render(scene, probe.cam.children[probeFace]); probeFace = (probeFace + 1) % 6; }
  renderer.setRenderTarget(old); U.uCube.value = probe.rt.texture; U.uTx.value.w = kw; renderer.toneMappingExposure = ex; renderer.shadowMap.autoUpdate = sh; for (const o of hid) o.visible = true;
}
const VARY_V = ['#include <project_vertex>', '#include <project_vertex>\n{ vec4 gw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n gw = instanceMatrix * gw;\n#endif\n vGxW = (modelMatrix * gw).xyz; }'];
function patch(m, kind, env) {   // three.js の材質に、かすみ（car なら映りこみも）を足す
  if (m.userData.gx || m.userData.glow) return; m.userData.gx = 1; const ob = m.onBeforeCompile, ck = m.customProgramCacheKey, keep = {e: m.envMapIntensity, cc: m.clearcoat, r: m.roughness};
  if (env !== undefined && m.envMapIntensity !== undefined) { m.envMapIntensity = env; GFX.undo.push(() => { m.envMapIntensity = keep.e; }); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, share({}, ['uSun', 'uTime', 'uNoise', 'uCube', 'uCarSun', 'uAsph']));
    s.vertexShader = 'varying vec3 vGxW;\n' + s.vertexShader.replace(...VARY_V);
    let f = 'varying vec3 vGxW;\n' + s.fragmentShader;
    f = f.replace('void main() {', SKY_GL + FOG_GL + 'uniform samplerCube uCube; uniform float uCarSun;\nvoid main() {').replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = gxFog(gl_FragColor.rgb, vGxW);\n#include <tonemapping_fragment>');
    f = f.replace('#include <lightmap_fragment>', '#include <lightmap_fragment>\n reflectedLight.indirectDiffuse *= uAmb; reflectedLight.directDiffuse += diffuseColor.rgb * (gxLm(vGxW, .17) * uDN.w * .4 + uDa);');   // Lambert
    if (m.isMeshBasicMaterial) f = f.replace('gl_FragColor.rgb = gxFog(', 'gl_FragColor.rgb *= mix(vec3(1.), min(uAmb * 1.5, vec3(1.)) + gxLamp(vGxW) * .5, uDN.x) + uDa;\ngl_FragColor.rgb = gxFog(');
    if (kind === 'ground') f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a = texture2D(uNoise, vGxW.xz * .21).rgb, b = texture2D(uNoise, vGxW.xz * .037).rgb; float md = exp(-length(cameraPosition - vGxW) * .006), fi = mix(.5, a.b * .5 + a.r * .5, md); diffuseColor.rgb *= (.42 + 1.16 * fi) * mix(vec3(.80,.92,.70), vec3(1.22,1.06,.90), smoothstep(.3,.75, b.r)); }`);
    if (kind === 'road') f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { float nr = exp(-length(cameraPosition - vGxW) * .02); vec4 a = texture2D(uAsph, vGxW.xz * .95), a2 = texture2D(uAsph, vGxW.xz * 2.3); vec3 b = texture2D(uNoise, vGxW.xz * .03).rgb; diffuseColor.rgb *= mix(1., (.55 + .5 * a.b + .4 * a2.b) * (.72 + .28 * smoothstep(.05,.5,a.a)), nr) * (.74 + .46 * b.r); }`).replace('uniform samplerCube uCube;', 'uniform samplerCube uCube; uniform sampler2D uAsph;');
    if (kind !== 'car') f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= uAmb; reflectedLight.indirectSpecular *= uAmb; reflectedLight.directDiffuse += diffuseColor.rgb * (gxLamp(vGxW) * .7 + uDa);');
    if (kind === 'std' && m.map && m.isMeshStandardMaterial) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uWi > .01) { vec3 hc = floor(vGxW * vec3(.31,.30,.31) + .5); float hw = fract(sin(dot(hc, vec3(12.98,78.23,37.7))) * 4375.5); vec3 tx = texture2D(map, vUv).rgb; totalEmissiveRadiance += mix(vec3(1.35,.66,.21), vec3(.62,.80,1.0), step(.86, hw)) * (.45 + .75 * fract(hw * 7.3)) * smoothstep(.03, .10, tx.b - tx.r) * step(.42, hw) * uWi; }   // 窓の明かり`);
    if (kind === 'car') f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 gV = normalize(vGxW - cameraPosition), gN = inverseTransformDirection(normal, viewMatrix), gR = reflect(gV, gN);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uTk * uTx.w * (.20 + .16 * gN.y);   // 夜のコース：車の色が沈まないように街の灯りを足す
        float ro = roughnessFactor, f0 = pow(1. - max(dot(-gV, gN), 0.), 5.);
        #ifdef CLEARCOAT
          ro = mix(ro, material.clearcoatRoughness, step(.01, clearcoat));
        #endif
        vec3 e = textureCubeLodEXT(uCube, gR, ro * 6.5).rgb; vec3 sc = mix(vec3(GXF), diffuseColor.rgb, metalnessFactor);
        vec3 F = sc + (max(vec3(1. - ro), sc) - sc) * f0;
        reflectedLight.indirectSpecular = e * F * GXK * smoothstep(-.35, .15, gN.y + .25);
        reflectedLight.directDiffuse *= uCarSun * GXS; reflectedLight.directSpecular *= uCarSun; reflectedLight.indirectDiffuse *= mix(vec3(1.), uAmb * 1.25, uDN.x);
        if (uDN.w > .01) { vec3 lm = gxLm(vGxW, .17) * uDN.w; reflectedLight.directDiffuse += diffuseColor.rgb * lm * (.25 + .5 * max(gN.y, 0.)); reflectedLight.directSpecular += lm * F * pow(max(gR.y, 0.), 6.) * 2.5; } }`.replace('GXS', /^Paint/.test(m.name) ? '.52' : '.8').replace('GXF', /^Paint/.test(m.name) ? '.13' : '.05').replace('GXK', (m.name || '').startsWith('Glass') || /Gloss|Lens/.test(m.name) ? '2.2' : /^Paint/.test(m.name) ? '1.35' : '1.0'));
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'gx' + kind + (m.isMeshBasicMaterial ? 'b' : '') + (kind === 'car' ? (/^Glass|Gloss|Lens/.test(m.name) ? 'g' : /^Paint/.test(m.name) ? 'p' : 'o') : '');
  if (kind === 'car') { m.envMapIntensity = .75; if (/^Lens/.test(m.name)) { keep.col = m.color.clone(); m.color.multiplyScalar(.3); keep.op = [m.transparent, m.opacity, m.depthWrite]; m.transparent = true; m.opacity = .22; m.depthWrite = false; }
    if (/^(LED|Tail_Line|Tail_Red)/.test(m.name)) { keep.em = m.emissive.clone(); keep.ei = m.emissiveIntensity; if (m.name === 'LED') m.emissiveIntensity = 5; else { m.emissive.setRGB(1, .035, .02); m.emissiveIntensity = m.name === 'Tail_Line' ? 2.2 : .25; } } if (/^Paint/.test(m.name) && m.clearcoat !== undefined) { m.clearcoat = 1; m.clearcoatRoughness = .03; m.roughness = Math.max(.5, m.roughness); if (!/White|Roof/.test(m.name)) { keep.col = m.color.clone(); m.color.r *= .80; m.color.g *= .55; m.color.b *= .6; } } }
  m.dispose(); m.needsUpdate = true;   // 前に作ったプログラムを捨てる（使い回すと映りこみの画像が渡らない）
  GFX.undo.push(() => { m.onBeforeCompile = ob; m.customProgramCacheKey = ck; delete m.userData.gx; if (kind === 'car') { m.envMapIntensity = keep.e; m.roughness = keep.r; if (keep.cc !== undefined) m.clearcoat = keep.cc; if (keep.col) m.color.copy(keep.col); if (keep.op) [m.transparent, m.opacity, m.depthWrite] = keep.op; if (keep.em) { m.emissive.copy(keep.em); m.emissiveIntensity = keep.ei; } } m.dispose(); m.needsUpdate = true; });
}
function dressCar(c) {
  if (c.gx) return; c.gx = 1; c.model.traverse(o => { if (o.isMesh) { for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.isMeshStandardMaterial) patch(m, 'car'); o.receiveShadow = true; } });
  GFX.undo.push(() => { c.gx = 0; c.model.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); if (c.gxB) { c.gxB.rotation.set(0, 0, 0); c.gxB.position.y = 0; } });
  if (!c.bike && !c.gxB) { const b = new T.Group(); b.name = 'gxBody'; for (const o of [...c.model.children]) if (!/^Wheel_/.test(o.name)) b.add(o); c.model.add(b); c.gxB = b; c.gxS = {p: 0, r: 0, h: 0, vp: 0, vr: 0, vh: 0, v: c.v}; }   // 車体だけをバネで動かす（タイヤは地面のまま）
}
function suspension(c, dt) {
  const S = c.gxS; if (!S || dt <= 0) return; const acc = Math.max(-14, Math.min(9, (c.v - S.v) / dt)); S.v = c.v; const lat = c.steerVis * Math.min(1, Math.abs(c.v) / 24), t = performance.now() / 1000, bump = c.air ? 0 : Math.min(1, Math.abs(c.v) / 30);
  const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n;
  for (let k = 0; k < n; k++) { S.vp += ((acc * .0032 - S.p) * 130 - S.vp * 11) * h; S.p += S.vp * h; S.vr += ((lat * .052 + (c.slip || 0) * .06 - S.r) * 110 - S.vr * 10) * h; S.r += S.vr * h; S.vh += (((c.air ? .05 : 0) - S.h) * 160 - S.vh * 11) * h; S.h += S.vh * h; }
  if (S.air && !c.air) S.vh = -1.1; S.air = c.air;
  c.gxK = (c.gxK || 0) + ((acc < -5 ? 1 : 0) - (c.gxK || 0)) * Math.min(1, dt * 12); if (c.mats.Tail_Line) c.mats.Tail_Line.emissiveIntensity = 2.2 + c.gxK * 6; if (c.mats.Tail_Red) c.mats.Tail_Red.emissiveIntensity = .25 + c.gxK * 2.2;   // ブレーキランプ
  const nz = (Math.sin(t * 31 + c.i) * .6 + Math.sin(t * 47 + c.i * 2) * .4) * bump;
  c.gxB.rotation.set(Math.max(-.07, Math.min(.07, S.r)), 0, Math.max(-.05, Math.min(.05, S.p + nz * .0012))); c.gxB.position.y = Math.max(-.07, Math.min(.08, S.h)) + nz * .004;
}

// ---------------- けむり・砂ぼこり・波しぶき ----------------
const PUFF = {n: 420, head: 0, list: [], pts: null};
function buildPuff(add) {
  const n = PUFF.n, g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['aC', 4], ['aS', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage));
  PUFF.list = Array.from({length: n}, () => ({life: 0, max: 1})); PUFF.H = {value: 400};
  const m = new T.ShaderMaterial({uniforms: Object.assign(share({}, ['uSun', 'uTime', 'uNoise']), {uH: PUFF.H}), transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aC; attribute vec2 aS; varying vec4 vC; varying float vR; varying vec3 vW; uniform float uH; void main(){ vC = aC; vR = aS.y; vW = position; vec4 p = viewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = min(aS.x * uH / max(-p.z, .3), 420.); if (aC.a <= 0.) gl_Position = vec4(2.,2.,2.,1.); }',
    fragmentShader: SKY_GL + FOG_GL + `varying vec4 vC; varying float vR; varying vec3 vW; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float cs = cos(vR), sn = sin(vR); vec2 u = mat2(cs, sn, -sn, cs) * q; float n = texture2D(uNoise, u * .16 + vR).r * .7 + texture2D(uNoise, u * .42 + vR * 2.).g * .4;
      float a = smoothstep(1., .1, r) * smoothstep(.42, .95, n + (1. - r) * .30) * vC.a * smoothstep(1.5, 7., length(vW - cameraPosition)); vec3 V = normalize(vW - cameraPosition); float g = pow(max(dot(V, uSun), 0.), 5.);
      vec3 c = vC.rgb * (vec3(.42,.40,.52) * uAmb + gxLamp(vW) * .35 + uGlow * vec3(1.5,.95,.55) * (.45 + .55 * clamp(-q.y * .6 + .5, 0., 1.)) * (.6 + n * .5) + uGlow * vec3(2.4,1.3,.6) * g * (1. - a * .5)); gl_FragColor = vec4(gxFog(c, vW), a); ${OUT_GL} }`});
  PUFF.pts = new T.Points(g, m); PUFF.pts.frustumCulled = false; PUFF.pts.renderOrder = 5; add(PUFF.pts); GFX.noProbe.push(PUFF.pts);
}
function puff(x, y, z, vx, vy, vz, life, size, grow, col, a, grav) { const p = PUFF.list[PUFF.head]; PUFF.head = (PUFF.head + 1) % PUFF.n; Object.assign(p, {x, y, z, vx, vy, vz, life, max: life, size, grow, col, a, grav: grav || 0, r: Math.random() * 6.3}); }
function tickPuff(dt) {
  const g = PUFF.pts.geometry.attributes, A = g.position.array, C = g.aC.array, S = g.aS.array;
  PUFF.list.forEach((p, i) => { if (p.life > 0) { p.life -= dt; const d = Math.exp(-dt * 1.6); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.grav ? 1 : d) - p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * .5; p.size += p.grow * dt; }
    const on = p.life > 0, t = on ? p.life / p.max : 0; if (on) { A[i * 3] = p.x; A[i * 3 + 1] = p.y; A[i * 3 + 2] = p.z; C[i * 4] = p.col[0]; C[i * 4 + 1] = p.col[1]; C[i * 4 + 2] = p.col[2]; S[i * 2] = p.size; S[i * 2 + 1] = p.r; } C[i * 4 + 3] = on ? p.a * Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 8) : 0; });
  g.position.needsUpdate = g.aC.needsUpdate = g.aS.needsUpdate = true;
}
const WHITE = [1, .97, .94], DUST = [.72, .58, .42], SMK = [.86, .84, .86];
function carPuffs(c, dt) {
  if (state !== 'race' || c.pos.distanceToSquared(player.pos) > 4900 || c.air || COURSE.washer) return;
  const f = _p.set(-Math.sin(c.h), 0, -Math.cos(c.h)).clone(), sx = -f.z, sz = f.x, lat = tmpV.subVectors(c.pos, P[c.idx]).dot(SIDE[c.idx]), v = Math.abs(c.v), inWet = COURSE.coast && COAST && GFX.wet && c.idx > GFX.wet[0] && c.idx < GFX.wet[1];
  const rate = (r) => Math.random() < r * dt * 60;
  for (const s of [-1, 1]) { const x = c.pos.x - f.x * 1.35 + sx * s * .75, z = c.pos.z - f.z * 1.35 + sz * s * .75, y = c.pos.y + .12, r = () => Math.random() - .5;
    if (c.drifting && v > 8) { const L = driftLv(c.driftCharge), q = FEEL.COL[L];   // けむりはうすく、たまりの色の光をタイヤの下に
      if (rate(L ? .34 : .5)) puff(x, y + .15, z, f.x * v * .25 + r() * 1.6 + sx * s, .8 + Math.random(), f.z * v * .25 + r() * 1.6 + sz * s, 1.0 + Math.random() * .5, .45, 1.8, L ? SMK.map((m, i) => m * .55 + q[i] * .5) : SMK, L ? .24 : .32);
      if (L) for (let n = 0; n < 2; n++) puff(x + r() * .25, y + .12, z + r() * .25, f.x * v * .72 + r() * 2.5 + sx * s, .5 + Math.random() * 1.8, f.z * v * .72 + r() * 2.5 + sz * s, .16 + Math.random() * .12, .34, .5, q.map(m => m * 4.5), .9); }
    else if (Math.abs(lat) > HALF - .4 && v > 7 && rate(.6)) puff(x, y, z, f.x * v * .3 + r() * 1.5, .9 + Math.random(), f.z * v * .3 + r() * 1.5, 1 + Math.random() * .6, .5, 2., DUST, .36);
    else if (inWet && v > 10 && rate(.55)) puff(x, y, z, f.x * v * .35 + sx * s * 1.4 + r(), 1.6 + Math.random() * 1.4, f.z * v * .35 + sz * s * 1.4 + r(), .55, .25, 1.5, WHITE, .26, 5); }
}
function wavePuffs() { if (!COAST || !COURSE.coast || state === 'title') return; for (const w of COAST.waves) { w.m.visible = false; if (w.on && !w.gx && w.m.position.distanceToSquared(player.pos) < 22500) { const p = w.m.position, s = SIDE[w.i]; for (let k = 0; k < 60; k++) { const u = (Math.random() - .5) * 9, t = TAN[w.i]; puff(p.x + t.x * u, p.y + .3, p.z + t.z * u, -s.x * w.sd * (1 + Math.random() * 5) + t.x * u * .4, 5 + Math.random() * 7, -s.z * w.sd * (1 + Math.random() * 5) + t.z * u * .4, 1.3 + Math.random() * .7, .45 + Math.random() * .8, 1.6, WHITE, .6, 10.5); } } w.gx = w.on; } }

// ---------------- 船（なめらかな船体と白い帆） ----------------
function hullGeo(L, B, D) {
  const S = 14, K = 8, pos = [], idx = []; for (let i = 0; i <= S; i++) { const t = i / S, z = (t - .5) * L, w = B * Math.pow(Math.sin(Math.PI * Math.min(1, .28 + t * .72)), .75) * (t > .98 ? .03 : 1), sheer = .22 * Math.pow(t * 2 - 1, 2) * D; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI; pos.push(-Math.cos(a) * w * .5, sheer + D * .55 - Math.pow(Math.sin(a), .7) * D * (1 - .35 * t * t), z); } }
  for (let i = 0; i < S; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } for (let i = 0; i < S; i++) { const a = i * (K + 1), b = a + K + 1; idx.push(a, b, a + K, a + K, b, b + K); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function sailGeo(h, w, dir) { const pos = [], idx = [], S = 8; for (let i = 0; i <= S; i++) for (let j = 0; j <= S; j++) { const t = i / S, u = j / S, ww = w * (1 - t); pos.push(Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) * w * .16, t * h, dir * u * ww); } for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function yacht(L, hex, sail) {
  const g = new T.Group(), M = (c, o) => { const m = new T.MeshStandardMaterial(Object.assign({color: new T.Color(c).convertSRGBToLinear(), roughness: .35}, o)); return m; };
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(hullGeo(L, L * .3, L * .16), M(hex, {side: T.DoubleSide}), 0, 0, 0); add(new T.BoxGeometry(L * .17, L * .07, L * .34), M(0xf4f0e8), 0, L * .11, -L * .02); add(new T.BoxGeometry(L * .175, L * .025, L * .26), M(0x10161c, {roughness: .08}), 0, L * .125, -L * .02);
  add(new T.CylinderGeometry(.035, .06, L * 1.25, 6), M(0xd8d8d8, {metalness: .6}), 0, L * .7, L * .06);
  if (sail) { const sm = M(0xfff4e4, {side: T.DoubleSide, roughness: .9, emissive: new T.Color(.36, .22, .12)}); add(sailGeo(L * 1.1, L * .5, -1), sm, 0, L * .18, L * .04); add(sailGeo(L * .95, L * .42, 1), sm, 0, L * .14, L * .1); }
  g.traverse(o => { if (o.isMesh) patch(o.material, 'std'); }); return g;
}

// ---------------- 仕上げ（光のにじみ・光の筋・スピードのブレ・色） ----------------
let RT = null; const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new T.Scene(), fsMesh = new T.Mesh(tri); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const fsMat = (u, f, o) => new T.ShaderMaterial(Object.assign({uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;' + f}, o || {}));
const PM = {
  down: fsMat({t: {value: null}, px: {value: new T.Vector2()}, th: {value: 0}}, `uniform sampler2D t; uniform vec2 px; uniform float th; vec3 g(vec2 o){ return min(texture2D(t, v + o * px).rgb, vec3(24.)); }
    void main(){ vec3 c = g(vec2(-1.,-1.)) + g(vec2(1.,-1.)) + g(vec2(-1.,1.)) + g(vec2(1.,1.)); c = c * .17 + g(vec2(0.)) * .32; if (th > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(th, th * 2.4, l); } gl_FragColor = vec4(c, 1.); }`),
  up: fsMat({t: {value: null}, px: {value: new T.Vector2()}, k: {value: 1}}, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0.); c += texture2D(t, v).rgb * 4.; for (int i = -1; i <= 1; i += 2) { float f = float(i); c += (texture2D(t, v + vec2(f,0.) * px).rgb + texture2D(t, v + vec2(0.,f) * px).rgb) * 2.; c += texture2D(t, v + vec2(f,f) * px).rgb + texture2D(t, v + vec2(f,-f) * px).rgb; } gl_FragColor = vec4(c / 16. * k, 1.); }`, {blending: T.AdditiveBlending, transparent: true}),
  rays: fsMat({t: {value: null}, s: {value: new T.Vector3()}}, `uniform sampler2D t; uniform vec3 s; void main(){ vec2 d = (s.xy - v) / 28. * .85; vec2 p = v + d * fract(sin(dot(gl_FragCoord.xy, vec2(12.9,78.2))) * 43758.5); vec3 c = vec3(0.); float w = 1.; for (int i = 0; i < 28; i++) { c += min(texture2D(t, p).rgb, vec3(6.)) * w; w *= .945; p += d; } gl_FragColor = vec4(c / 28. * s.z, 1.); }`),
  fin: fsMat({t: {value: null}, b: {value: null}, r: {value: null}, sun: {value: new T.Vector4()}, sp: {value: 0}, ctr: {value: new T.Vector2(.5, .5)}, ex: {value: 1}, asp: {value: 1}, tm: {value: 0}}, `uniform sampler2D t, b, r; uniform vec4 sun; uniform vec2 ctr; uniform float sp, ex, asp, tm;
    vec3 aces(vec3 x){ x *= .82; return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){ vec2 q = v - ctr; vec2 e = q * vec2(asp, 1.); float m = sp * smoothstep(.20, .85, length(e * vec2(.8, 1.15))); vec3 c;
      if (m > .002) { c = vec3(0.); float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453); for (int i = 0; i < 9; i++) { float k = (float(i) + j) / 9.; c += min(texture2D(t, v - q * m * .13 * k).rgb, vec3(16.)); } c /= 9.; } else c = texture2D(t, v).rgb;
      c += texture2D(b, v).rgb * .050 + texture2D(r, v).rgb * .26;
      if (sun.z > .01) { float vis = clamp(dot(texture2D(b, sun.xy).rgb, vec3(.33)) * .16, 0., 1.) * sun.z; vec2 a = vec2(asp, 1.); vec3 fl = vec3(0.); vec2 ax = vec2(.5) - sun.xy;
        for (int i = 0; i < 5; i++) { float k = .55 + float(i) * .42, rd = .035 + .03 * mod(float(i) * 1.7, 2.); float d = length((v - sun.xy - ax * k * 1.1) * a); fl += mix(vec3(.9,.45,.16), vec3(.25,.5,.42), fract(float(i) * .37)) * (smoothstep(rd, rd * .82, d) * .022 + smoothstep(rd * .16, 0., abs(d - rd)) * .014); }
        vec2 ds = (v - sun.xy) * a; fl += vec3(1.,.55,.25) * exp(-abs(ds.y) * 210.) * exp(-abs(ds.x) * 2.6) * .32; c += fl * vis; }
      c = aces(c * ex); c = pow(c, vec3(1. / 2.2)); float l = dot(c, vec3(.3,.59,.11));
      c = mix(vec3(l), c, 1.14); c += mix(vec3(-.010,.0,.020), vec3(.016,.004,-.016), smoothstep(.2,.8, l)); c = mix(c, c * c * (3. - 2. * c), .28);
      vec2 w = (v - .5) * vec2(1.05, 1.15); c *= 1. - .55 * pow(dot(w, w) * 1.7, 1.6); c += (fract(sin(dot(gl_FragCoord.xy + tm, vec2(12.9898,78.233))) * 43758.5453) - .5) * .012; gl_FragColor = vec4(c, 1.); }`)
};
function pass(mat, target, clear) { fsMesh.material = mat; renderer.setRenderTarget(target); const ac = renderer.autoClear; renderer.autoClear = !!clear; renderer.render(fsScene, fsCam); renderer.autoClear = ac; }
function sizeRT() {
  const r = Math.min(devicePixelRatio || 1, 2) * GFX.scale, w = Math.max(64, Math.round(innerWidth * r)), h = Math.max(64, Math.round(innerHeight * r)); if (RT && RT.w === w && RT.h === h) return;
  if (RT) { RT.main.dispose(); RT.mip.forEach(m => m.dispose()); RT.ray.dispose(); } const o = {type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: true}, s = Object.assign({}, o, {depthBuffer: false, stencilBuffer: false});
  RT = {w, h, main: GFX.noMsaa ? new T.WebGLRenderTarget(w, h, o) : new T.WebGLMultisampleRenderTarget(w, h, o), mip: [], ray: new T.WebGLRenderTarget(Math.max(8, w >> 2), Math.max(8, h >> 2), s)};
  for (let k = 1; k <= 6; k++) RT.mip.push(new T.WebGLRenderTarget(Math.max(4, w >> k), Math.max(4, h >> k), s));
  const gl = renderer.getContext(); renderer.setRenderTarget(RT.main); const bad = gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE; renderer.setRenderTarget(null);
  if (bad) { if (!GFX.noMsaa) { GFX.noMsaa = true; RT.w = 0; sizeRT(); } else throw new Error('HDR target not supported'); }
}
const _v = new T.Vector3(); let spS = 0, slow = 0, fast = 0;
function placeSun() {   // 影をくっきりさせる：車の少し前を中心に、せまい範囲だけ写す
  const c = player.pos, f = _v.set(-Math.sin(player.h), 0, -Math.cos(player.h)), t = sun.target.position.copy(c).addScaledVector(f, 13); const cam = sun.shadow.camera, st = (cam.right - cam.left) / sun.shadow.mapSize.x;
  const rx = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), SCN.shadow).normalize(), uy = new T.Vector3().crossVectors(SCN.shadow, rx), a = t.dot(rx), b = t.dot(uy); t.addScaledVector(rx, Math.round(a / st) * st - a).addScaledVector(uy, Math.round(b / st) * st - b); sun.position.copy(t).addScaledVector(SCN.shadow, 110); sun.target.updateMatrixWorld();
}
GFX.target = () => { sizeRT(); renderer.setRenderTarget(RT.main); };   // 読みこみ画面で先に描く準備をするとき（src/load）
GFX.wood = () => WOOD;
GFX.rtH = () => RT ? RT.h : renderer.domElement.height;
GFX.render = dt => {
  try { sizeRT(); } catch (e) { console.error(e); GFX.ok = false; GFX.disable(); renderer.render(scene, camera); return; }
  U.uTime.value += dt; for (const c of cars) { if (!c.g.visible && !c.gx) continue; dressCar(c); suspension(c, dt); carPuffs(c, dt); } wavePuffs(); tickPuff(dt); tickWood(dt); tickBirds(dt); placeSun();
  const rl = STAGE.ex && STAGE.ex.roadlight; if (rl) { const L = (rl[player.idx * 9 + 4] ?? 150) / 255, g = L * L * 4, tg = Math.max(.12, Math.min(1, (g - .24) / .22)); GFX.dbgL = g; U.uCarSun.value += (tg - U.uCarSun.value) * Math.min(1, dt * 6); }
  if (GFX.fresh && WOOD) { WOOD.force = true; tickWood(0); }
  GFX.odd = !GFX.odd; if (GFX.fresh || GFX.odd) shootProbe(GFX.fresh ? 6 : 1); GFX.fresh = false;
  const ex = renderer.toneMappingExposure, near = camera.near; camera.near = .3; camera.updateProjectionMatrix(); renderer.toneMappingExposure = -1; PUFF.H.value = RT.h / (2 * Math.tan(camera.fov * Math.PI / 360));
  renderer.setRenderTarget(RT.main); renderer.render(scene, camera);
  let src = RT.main.texture, sw = RT.w, sh = RT.h; RT.mip.forEach((m, k) => { PM.down.uniforms.t.value = src; PM.down.uniforms.px.value.set(1 / sw, 1 / sh); PM.down.uniforms.th.value = k ? 0 : .9; pass(PM.down, m, true); src = m.texture; sw = m.width; sh = m.height; });
  const s = _v.copy(camera.position).addScaledVector(SUN, 500).project(camera), front = SUN.dot(camera.getWorldDirection(new T.Vector3())) > .1, sx = s.x * .5 + .5, sy = s.y * .5 + .5, off = Math.max(Math.abs(s.x), Math.abs(s.y)), ray = front ? Math.max(0, 1 - Math.max(0, off - .9) * 1.6) * (1 - U.uDN.value.y) * Math.min(1, U.uGlow.value.x) : 0;
  PM.rays.uniforms.t.value = RT.mip[1].texture; PM.rays.uniforms.s.value.set(sx, sy, ray); pass(PM.rays, RT.ray, true);
  for (let k = RT.mip.length - 1; k > 0; k--) { PM.up.uniforms.t.value = RT.mip[k].texture; PM.up.uniforms.px.value.set(1 / RT.mip[k].width, 1 / RT.mip[k].height); PM.up.uniforms.k.value = .9; pass(PM.up, RT.mip[k - 1], false); }
  const rp = REPLAY.on, v = player && !rp && (state === 'race') ? Math.abs(player.v) : 0, tg = Math.max(0, Math.min(1, (v - 17) / 20)) * .75 + (player && !rp && player.boost > 0 ? .5 : 0);   // リプレイは止まったカメラなので流さない spS += (tg - spS) * Math.min(1, dt * 5);
  const F = PM.fin.uniforms; F.t.value = RT.main.texture; F.b.value = RT.mip[0].texture; F.r.value = RT.ray.texture; F.sun.value.set(sx, sy, front && off < 1.05 && SUN.y > -.02 ? (1 - U.uDN.value.y) * Math.min(1, U.uGlow.value.x) : 0, 0); F.sp.value = GFX.still ? 0 : spS; F.asp.value = RT.w / RT.h; F.ex.value = 1 + .25 * U.uDN.value.y; F.tm.value = (F.tm.value + 7.13) % 97;
  _v.copy(player.pos).setY(player.pos.y + .8).project(camera); F.ctr.value.set(Math.max(.3, Math.min(.7, _v.x * .5 + .5)), Math.max(.3, Math.min(.65, _v.y * .5 + .56)));
  pass(PM.fin, null, true); camera.near = near; camera.updateProjectionMatrix(); renderer.toneMappingExposure = ex;
  // 重いときは細かさを自動で下げる
  if (dt > 0 && state === 'race' && !GFX.still) { if (dt > .0245) { slow += dt; fast = 0; } else { slow = Math.max(0, slow - dt * .5); if (dt < .0178) fast += dt; } if (slow > 1.6 && GFX.scale > .66) { GFX.scale = Math.max(.66, GFX.scale - .12); slow = 0; } else if (fast > 14 && GFX.scale < 1 && !GFX.capped) { GFX.scale = Math.min(1, GFX.scale + .1); fast = 0; if (++GFX.ups > 2) GFX.capped = true; } }
};
GFX.ups = 0;

// ---------------- カモメ ----------------
let BIRDS = null;
function buildBirds(add) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .28, 0, 0, -.32, -.55, .05, -.02, -1.15, 0, -.16, .55, .05, -.02, 1.15, 0, -.16, 0, .03, 0], 3)); g.setAttribute('aW', new T.Float32BufferAttribute([0, 0, .5, 1, .5, 1, 0], 1)); g.setIndex([0, 2, 1, 2, 3, 1, 0, 1, 4, 4, 1, 5]);
  const m = new T.ShaderMaterial({uniforms: share({}, ['uSun', 'uTime', 'uNoise']), side: T.DoubleSide, vertexShader: 'attribute float aW; varying vec3 vW; uniform float uTime; void main(){ vec3 p = position; float ph = instanceMatrix[3].x; p.y += sin(uTime * 7. + ph) * aW * aW * .5 * (.35 + .65 * step(0., sin(uTime * .6 + ph))); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: SKY_GL + FOG_GL + `varying vec3 vW; void main(){ vec3 V = normalize(vW - cameraPosition); gl_FragColor = vec4(gxFog(mix(vec3(.8,.66,.6), vec3(.18,.13,.15), pow(max(dot(V, uSun), 0.), 2.)) * uAmb, vW), 1.); ${OUT_GL} }`});
  BIRDS = new T.InstancedMesh(g, m, 26); BIRDS.frustumCulled = false; add(BIRDS); }
function tickBirds() { if (!BIRDS) return; BIRDS.visible = U.uDN.value.y < .3; if (!BIRDS.visible) return; const t = U.uTime.value; for (let k = 0; k < 26; k++) { const C = [[60, 16, -120], [255, 50, -500], [330, 34, -330], [40, 18, 40]][k % 4], r = 14 + (k * 7) % 26, a = t * (.22 + (k % 5) * .03) + k * 1.9; _m.compose(_p.set(C[0] + Math.cos(a) * r, C[1] + (k % 6) * 1.6 + Math.sin(t * .7 + k), C[2] + Math.sin(a) * r), _q.setFromAxisAngle(_up, -a), _s.set(1, 1, 1)); BIRDS.setMatrixAt(k, _m); } BIRDS.instanceMatrix.needsUpdate = true; }

// ---------------- 入れる・もどす ----------------
let envTex = null;
GFX.enable = def => {
  if (!GFX.on && GFX.ok && GFX.want && def && !def.coast && (THEMES[def.id] || def.look)) return enableTheme(def);
  if (GFX.on || !GFX.ok || !GFX.want || !def || !def.coast || !STAGE.ex || !COAST) return;
  try {
    makeTextures(); makeProbe(); GFX.noProbe = []; const un = GFX.undo = [], root = new T.Group(); root.name = 'gfx'; world.add(root); un.push(() => world.remove(root));
    const add = o => { root.add(o); return o; }, hide = o => { if (o.visible) { o.visible = false; un.push(() => { o.visible = true; }); } }, swap = (o, m) => { const k = o.material; o.material = m; un.push(() => { o.material = k; }); };
    if (!envTex) { const s = new T.Scene(); s.add(skyMesh(false)); envTex = pmrem.fromScene(s, 0, .1, 100).texture; }
    const keep = {env: scene.environment, fog: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far, sc: sun.color.clone(), si: sun.intensity, hc: hemiL.color.clone(), hg: hemiL.groundColor.clone(), hi: hemiL.intensity, cam: Object.assign({}, {l: sun.shadow.camera.left, r: sun.shadow.camera.right, t: sun.shadow.camera.top, b: sun.shadow.camera.bottom, f: sun.shadow.camera.far}), nb: sun.shadow.normalBias, bi: sun.shadow.bias};
    scene.environment = envTex; scene.fog.color.setRGB(.95, .58, .42); scene.fog.near = 260; scene.fog.far = 2200; sun.color.setRGB(1, .70, .44); sun.intensity = 3.0; hemiL.color.setRGB(.42, .45, .68); hemiL.groundColor.setRGB(.30, .22, .18); hemiL.intensity = .55;
    Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, far: 240}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
    un.push(() => { scene.environment = keep.env; scene.fog.color.copy(keep.fog); scene.fog.near = keep.n; scene.fog.far = keep.f; sun.color.copy(keep.sc); sun.intensity = keep.si; hemiL.color.copy(keep.hc); hemiL.groundColor.copy(keep.hg); hemiL.intensity = keep.hi; const c = sun.shadow.camera, k = keep.cam; c.left = k.l; c.right = k.r; c.top = k.t; c.bottom = k.b; c.far = k.f; c.updateProjectionMatrix(); sun.shadow.normalBias = keep.nb; sun.shadow.bias = keep.bi; });
    world.updateMatrixWorld(true); let land = null; const meshes = []; world.traverse(o => { if ((o.isMesh || o.isSprite) && o !== root) meshes.push(o); });
    for (const o of meshes) if (/^Terrain/.test(o.name)) land = o; rasterLand(land); if (!land.geometry.userData.gxN) { land.geometry.computeVertexNormals(); land.geometry.userData.gxN = 1; }
    const CO = COAST, SW = STAGE.ex.seawall; if (SW) { U.uWet.value.set(DIST[SW[0]], DIST[SW[1]], SW[2], 0); GFX.wet = SW; }
    for (const o of meshes) {
      if (o.isSprite) { if (o.scale.x >= 200) hide(o); continue; }
      if (CO.beam && o.parent === CO.beam) { hide(o); continue; }
      const m = o.material, n = o.name || '', D = T.DoubleSide; let inBoat = false; for (let p = o.parent; p; p = p.parent) if (p.userData.gxBoat) inBoat = true; if (inBoat) continue;
      if (o === land) swap(o, surf('TERRAIN SMOOTHN'));
      else if (m === CO.seaM || (m.isMeshPhongMaterial && m.map === CO.sea)) hide(o);
      else if (m.map && m.map === coastRoadTex) { swap(o, surf('ROAD SMOOTHN', D)); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.receiveShadow = true; }
      else if (o.isInstancedMesh && m.isMeshLambertMaterial && m.vertexColors) hide(o);   // 今までの木
      else if (m.isMeshBasicMaterial && m.vertexColors && o.geometry.attributes.color && !o.isInstancedMesh) { const mn = o.userData.mn || '';
        swap(o, surf(/^Rail|^BrRail|^Cable|^Crane|^BrLamp|^Draw/.test(n) ? 'METAL' : /^RockArch/.test(n) ? 'ROCK' : mn === 'Shut' ? 'WINDOW' : /^R[0-9a-f]{6}$|^Red$|^Awning/.test(mn) ? 'ROOF' : 'WALL', D)); }
      else if (/^FarMtn/.test(n)) { const f = m.clone(); f.color.setRGB(.20, .27, .24); patch(f, 'std'); swap(o, f); }
      else if (!Array.isArray(m) && (m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshStandardMaterial) && !m.transparent) patch(m, 'std');
      if (o.material.isShaderMaterial) o.receiveShadow = true;
    }
    const sky = add(skyMesh(true)); sky.renderOrder = -10; add(seaMesh()); buildWood(add, STAGE.ex); buildPuff(add); buildBirds(add); GFX.noProbe.push(WOOD.grass.im);
    CO.boats.forEach((b, k) => { b.g.children.forEach(hide); const y = yacht(9 + (k % 3) * 2, [0xf6f2ea, 0x16345e, 0xa8241c][k % 3], k % 2 === 0); b.g.add(y); un.push(() => b.g.remove(y)); });
    [[330, -90, 13, 2.2], [420, -250, 16, .5], [260, 60, 12, 1.1], [470, -420, 15, 2.6], [120, 40, 11, .3], [380, 120, 18, 1.9]].forEach(([x, z, L, r], k) => { const y = yacht(L, [0xf6f2ea, 0x16345e, 0x7a1c18][k % 3], true); y.position.set(x, 0, z); y.rotation.y = r; add(y); });
    for (const s of [sparks, smoke, spray]) if (s.pts) s.pts.visible = true;
    GFX.on = true; GFX.fresh = true; if (WOOD) WOOD.force = true; document.body.classList.add('gfxOn');
  } catch (e) { console.error(e); GFX.ok = false; GFX.on = true; GFX.disable(); }
};
// ---------------- ほかのコース（昼・夕方・雪・夜） ----------------
// sun＝Blender で焼きこんだ太陽の [X傾き, Z向き]。z/m/h＝空の上・中・下の色、cl/cd＝雲の日なた・日かげ、s＝日の光、f＝かすみ [色, 濃さ]、cv＝雲の量、g＝焼きこみの明るさ、wet＝路面のしめり
const GREEN = [.105, .185, .045], SUGI = [.038, .088, .042], DAY = {z: [.085, .235, .62], m: [.27, .50, .90], h: [.74, .88, 1.02], cl: [1.75, 1.72, 1.66], cd: [.62, .70, .84], s: [2.6, 2.3, 1.8], f: [.60, .76, .95, .75], cv: -.015, g: 1.75, wet: 0, sc: [1, .95, .86], si: 2.7, hc: [.70, .80, 1], hg: [.40, .40, .30], hi: .80, leaf: [.62, 1.7], glow: [1, 1.52, 2.55]};
const NIGHT_T = {z: [.004, .007, .024], m: [.012, .018, .055], h: [.050, .052, .120], cl: [.055, .06, .10], cd: [.010, .012, .03], s: [.10, .13, .22], f: [.022, .028, .070, 1.1], cv: -.02, g: 1.7, wet: .55, night: 1, sc: [.62, .72, 1], si: .55, hc: [.30, .36, .70], hg: [.10, .09, .14], hi: .55, leaf: [.05, .42], glow: [.4, .7, 1.6]};
const T3 = (a, b, c) => [{g: 4, col: SUGI, w: .98, h: 1.03}, {g: 3, col: a || GREEN, w: 1, h: 1}, {g: 3, col: b || [.62, .27, .36], w: 1, h: 1}];
const THEMES = {
  forest: Object.assign({}, DAY, {sun: [50, 210], trees: T3([.10, .20, .042], [.15, .22, .05])}),
  town: Object.assign({}, DAY, {sun: [50, 200], trees: T3(), cv: -.03}),
  air: Object.assign({}, DAY, {sun: [50, 220], trees: T3(), cv: .0, z: [.065, .21, .60]}),
  onsen: Object.assign({}, DAY, {sun: [50, 215], trees: T3([.10, .17, .05], [.42, .12, .035]), f: [.66, .76, .88, 1.05], h: [.86, .90, .96]}),
  dam: Object.assign({}, DAY, {sun: [48, 200], trees: T3([.115, .20, .05], [.38, .28, .03]), z: [.06, .20, .58], cv: .01}),
  pass: Object.assign({}, DAY, {dir: [-.39, .62, .30], std: 1, lin: 1, z: [.10, .23, .55], m: [.36, .50, .78], h: [1.02, .82, .62], cl: [1.9, 1.62, 1.30], cd: [.66, .60, .68], s: [3.0, 2.1, 1.2], f: [.80, .72, .64, .9], sc: [1, .86, .66], si: 2.9, glow: [1.05, 1.38, 1.9], leaf: [.72, 1.6],
    trees: [{g: 3, lin: 1, w: 1, h: 1}, {g: 4, col: SUGI, keep: 1, w: 1, h: 1}, {g: 3, lin: 1, w: 1, h: 1}]}),
  snow: Object.assign({}, DAY, {sun: [52, -140], z: [.20, .34, .60], m: [.46, .60, .82], h: [.90, .96, 1.04], cl: [1.45, 1.46, 1.5], cd: [.74, .80, .90], s: [2.0, 1.85, 1.6], f: [.78, .86, .97, 1.7], cv: .05, g: 1.62, sc: [1, .95, .88], si: 2.2, hc: [.66, .78, 1], hg: [.60, .66, .76], hi: .95, leaf: [.52, 1.7], trees: [{g: 4, col: SUGI, snow: .95, w: 1.0, h: .80}, {g: 4, col: SUGI, snow: .95, w: .72, h: .84}, {g: 4, col: SUGI, snow: .95, w: .9, h: .67}]}),
  factory: Object.assign({}, DAY, {sun: [58, 235], trees: T3([.115, .20, .05]), z: [.075, .22, .58], g: 1.9, cv: .0}),
  night: Object.assign({}, NIGHT_T, {sun: [58, 235]}),
  park: Object.assign({}, NIGHT_T, {sun: [55, -35], z: [.010, .006, .040], m: [.030, .016, .095], h: [.115, .055, .19], f: [.045, .028, .11, 1.0], wet: .35, hc: [.42, .34, .80], leaf: [.05, .62],
    trees: [{g: 3, col: [.05, .12, .06], keep: 1, w: 1, h: 1}, {g: 4, col: [.03, .09, .06], keep: 1, w: 1, h: .82}, {g: 3, col: [.06, .13, .05], keep: 1, w: .85, h: 1.15}]})
};
const envT = {};
function enableTheme(def) {
  // def.look に bare: true を入れると、地形・木・水・空は差しかえず、仕上げ・車のうつりこみ・影・けむりだけを使う（look で変えた値だけ昼の空港から上書き）
  const K = THEMES[def.id] || (def.look && Object.assign({}, THEMES.air, {trees: null}, def.look)), src = K && XT[stageKey(def)]; if (!K || (!src && !K.bare) || !def._built) return; const ex = K.bare ? {} : STAGE.ex && STAGE.ex.trees ? STAGE.ex : Object.assign({}, src.userData, STAGE.ex || {});
  try {
    makeTextures(); makeProbe(); GFX.noProbe = []; const un = GFX.undo = [], root = new T.Group(); root.name = 'gfx'; world.add(root); un.push(() => world.remove(root)); GFX.exp0 = renderer.toneMappingExposure;
    const add = o => { root.add(o); return o; }, hide = o => { if (o.visible) { o.visible = false; un.push(() => { o.visible = true; }); } }, swap = (o, m) => { const k = o.material; o.material = m; un.push(() => { o.material = k; }); };
    const set = (k, v) => U[k].value.set(...v), rad = Math.PI / 180; if (K.dir) SCN.sun.set(...K.dir); else SCN.sun.set(Math.sin(K.sun[0] * rad) * Math.sin(K.sun[1] * rad), Math.cos(K.sun[0] * rad), Math.sin(K.sun[0] * rad) * Math.cos(K.sun[1] * rad)); SCN.sun.normalize(); SCN.shadow.copy(SCN.sun);
    U.uTk.value = 1; set('uTz', K.z); set('uTm', K.m); set('uTh', K.h); set('uTl', K.cl); set('uTd', K.cd); set('uTs', K.s); set('uTf', K.f); set('uTx', [K.cv, K.g, K.wet, K.night ? 1 : 0]); set('uLf', K.leaf); set('uGlow', K.glow); set('uAmb', [1, 1, 1]); set('uDN', [0, K.night ? 1 : 0, K.night ? .4 : 1, 0]);
    un.push(() => { U.uTk.value = 0; U.uTf.value.w = 1; U.uTx.value.set(0, 1.75, 0, 0); U.uLf.value.set(1, 1); set('uGlow', [1, 1, 1]); set('uDN', [0, 0, 1, 0]); });
    if (!envT[def.id]) { const s = new T.Scene(); s.add(skyMesh(false)); envT[def.id] = pmrem.fromScene(s, 0, .1, 100).texture; }
    const sc = sun.shadow.camera, keep = {env: scene.environment, bg: scene.background, fog: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far, sc: sun.color.clone(), si: sun.intensity, hc: hemiL.color.clone(), hg: hemiL.groundColor.clone(), hi: hemiL.intensity, l: sc.left, r: sc.right, t: sc.top, b: sc.bottom, fr: sc.far, nb: sun.shadow.normalBias, bi: sun.shadow.bias};
    scene.environment = envT[def.id]; scene.fog.color.setRGB(...K.f.slice(0, 3)); scene.fog.near = 260; scene.fog.far = 2200; sun.color.setRGB(...K.sc); sun.intensity = K.si; hemiL.color.setRGB(...K.hc); hemiL.groundColor.setRGB(...K.hg); hemiL.intensity = K.hi;
    Object.assign(sc, {left: -34, right: 34, top: 34, bottom: -34, far: 240}); sc.updateProjectionMatrix(); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
    un.push(() => { scene.environment = keep.env; scene.background = keep.bg; scene.fog.color.copy(keep.fog); scene.fog.near = keep.n; scene.fog.far = keep.f; sun.color.copy(keep.sc); sun.intensity = keep.si; hemiL.color.copy(keep.hc); hemiL.groundColor.copy(keep.hg); hemiL.intensity = keep.hi; Object.assign(sc, {left: keep.l, right: keep.r, top: keep.t, bottom: keep.b, far: keep.fr}); sc.updateProjectionMatrix(); sun.shadow.normalBias = keep.nb; sun.shadow.bias = keep.bi; });
    world.updateMatrixWorld(true); let land = null; const meshes = []; world.traverse(o => { if ((o.isMesh || o.isSprite) && o !== root) meshes.push(o); }); for (const o of meshes) if (/^Terrain/.test(o.name)) land = o;
    if (land) { rasterLand(land); if (!K.std && !land.geometry.userData.gxN) { land.geometry.computeVertexNormals(); land.geometry.userData.gxN = 1; } }
    const TK = land && K.trees, cnt = new Set(); if (TK) { const c = [0, 0, 0]; for (const t of ex.trees || []) c[t.length > 6 ? t[0] : t[5]]++; c.forEach(v => { if (v > 12) cnt.add(v); }); }
    const D = T.DoubleSide; let lakes = null;
    if (!K.bare) for (const o of meshes) {
      if (o.isSprite) { if (o.scale.x >= 200) hide(o); continue; }
      const m = o.material, n = o.name || ''; if (Array.isArray(m)) { m.forEach(q => { if (!q.transparent && !q.isShaderMaterial) patch(q, 'std'); }); continue; }
      if (o.isInstancedMesh && cnt.has(o.count)) { hide(o); continue; }
      if (m.isShaderMaterial) continue;
      if (/^(Lake|LakeDam|River|Sea|Water)$/.test(n)) { swap(o, lakes = lakes || lakeMat(K.night)); GFX.noProbe.push(o); continue; }
      if (!K.std && o === land) swap(o, surf('TERRAIN SMOOTHN DAY'));
      else if (m.isMeshBasicMaterial && m.vertexColors && m.map && o.geometry.attributes.uv && o.geometry.attributes.color && !m.transparent) { swap(o, surf('ROAD SMOOTHN DAY', D, m.map)); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }
      else if (m.isMeshBasicMaterial && m.vertexColors && o.geometry.attributes.color && !m.map && !o.isInstancedMesh && !m.transparent) swap(o, surf(!K.night && /Win|Office|HxCore|Station|Ryokan|Lodge|House|Pit|Obs/.test(n) && !/Roof/.test(n) ? 'DAY WIN=.02' : 'DAY', D));
      else if (!m.transparent && (m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshStandardMaterial)) patch(m, K.std && o === land ? 'ground' : K.std && m.map && o.receiveShadow && o.geometry.attributes.position.count > 1000 ? 'road' : 'std', .5);
      if (o.material.isShaderMaterial) o.receiveShadow = true;
    }
    if (COIN.im) { const c = COIN.im.material, e = c.emissive.clone(); c.emissive.setRGB(...(K.night ? [.50, .24, .02] : [.34, .17, .01])); un.push(() => c.emissive.copy(e)); }
    if (!K.bare) { const sky = add(skyMesh(true)); sky.renderOrder = -10; } if (land && !K.bare) buildWood(add, TK ? ex : {}, TK || []); buildPuff(add); if (WOOD) GFX.noProbe.push(WOOD.grass.im);
    GFX.on = true; GFX.fresh = true; if (WOOD) WOOD.force = true; document.body.classList.add('gfxOn');
  } catch (e) { console.error(e); GFX.ok = false; GFX.on = true; GFX.disable(); }
}
GFX.disable = () => { if (!GFX.on) return; GFX.on = false; for (const f of GFX.undo.splice(0).reverse()) { try { f(); } catch (e) {} } WOOD = null; BIRDS = null; renderer.setRenderTarget(null); renderer.toneMappingExposure = GFX.exp0 || 1; GFX.exp0 = 0; if (COAST) for (const w of COAST.waves) w.m.visible = true; document.body.classList.remove('gfxOn'); };
GFX.set = v => { GFX.want = v; try { localStorage.setItem('mgp_gfx', v ? '1' : '0'); } catch (e) {} if (v) GFX.enable(COURSE); else GFX.disable(); GFX.label(); };
Object.assign(GFX, {THEMES, U, noProbe: [], surf, lakeMat, patch});   // ほかの src（そうめんなど）から使う口：GFX.THEMES[コースid] = {…} を足すと映像ハイの対象になる
GFX.label = () => { const b = $('gfxBtn'); if (!b) return; b.hidden = !GFX.ok || !COURSE || !(COURSE.coast || THEMES[COURSE.id] || COURSE.look); b.textContent = '✨ 映像：' + (GFX.want ? 'ハイ（新しい絵）' : 'ふつう（今までの絵）'); };
if ($('gfxBtn')) $('gfxBtn').onclick = () => GFX.set(!GFX.want);
if (COURSE) GFX.enable(COURSE);
})();
