// ---------------- 光・空気・素材 ----------------
WM.sun = new T.Vector3(-.62, .60, .25).normalize();
const WM_WIN = {x: -262, y0: 385, y1: 735, z0: -110, z1: 262};   // 左の壁の窓
WM.GL = () => SM.GL + `
uniform float uZone; uniform vec3 uCarN[8]; uniform float uSpin;
float wmWinP(vec2 q, float b){ vec2 c = vec2(${((WM_WIN.z0 + WM_WIN.z1) / 2).toFixed(1)}, ${((WM_WIN.y0 + WM_WIN.y1) / 2).toFixed(1)}), h = vec2(${((WM_WIN.z1 - WM_WIN.z0) / 2).toFixed(1)}, ${((WM_WIN.y1 - WM_WIN.y0) / 2).toFixed(1)}); vec2 e = h - abs(q - c); float k = smoothstep(-b, b, e.x) * smoothstep(-b, b, e.y);
  vec2 m = abs(abs(q - c) - vec2(h.x * .0, h.y * .28)); return k * smoothstep(4. - b, 4. + b, m.x) * smoothstep(2.6 - b, 2.6 + b, m.y); }
float wmSunAt(vec3 w){   // 日なたか：部屋は窓の形、庭は影の地図
  if (w.x > 703.) return smShadow(w, .0022);
  if (w.y < -1.) return 0.; float r = length(w.xz); if (r < 103.5 && w.y < 299.) return 0.; if (w.y < 296. && abs(w.x) < 164. && w.z > -214. && w.z < 174.) return 0.;
  float t = (w.x + 262.) / .62; vec2 q = vec2(w.z + .25 * t, w.y + .60 * t); float s = wmWinP(q, 2. + t * .010);
  if (w.y < 299.) { vec3 p = w + uSun * ((299. - w.y) / uSun.y); vec2 b = abs(p.xz - vec2(0., -20.)) - vec2(165., 195.); s *= smoothstep(-3., 3., max(b.x, b.y)); }   // 洗濯機の影
  return s; }
vec3 wmAmb(vec3 w, vec3 n){
  if (w.x > 703.) return mix(vec3(.34,.40,.24), vec3(.52,.70,.92), n.y * .5 + .5);
  if (w.y < -1.) return vec3(.13,.14,.16) + vec3(.9,.95,1.) * exp(-(703. - w.x) * .020);
  float r = length(w.xz); if (r < 103.5 && w.y < 300.) { float k = smoothstep(40., 300., w.y); return mix(vec3(.18,.25,.31), vec3(.90,.92,.95), k * k) * (.62 + .38 * n.y) + vec3(.10,.30,.36) * smoothstep(230., 150., w.y) * (.6 - .4 * n.y); }
  float co = min(min(w.y, 760. - w.y), min(w.z + 232., min(w.x + 262., 703. - w.x))); return mix(vec3(.40,.33,.26), vec3(.62,.67,.74), n.y * .5 + .5) * (.62 + .38 * smoothstep(0., 190., co)) * (.80 + .30 * smoothstep(-260., 300., w.x)); }
vec3 wmEnv(vec3 d, vec3 w){   // うつりこみ
  if (w.x > 703.) { vec3 c = smSky(normalize(vec3(d.x, abs(d.y) + .02, d.z))); return mix(vec3(.16,.28,.08), c, smoothstep(-.08, .06, d.y)); }
  if (w.y < -1.) return vec3(.16,.17,.19) + vec3(1.6,1.7,1.8) * smoothstep(.6, 1., d.x) * exp(-(703. - w.x) * .012);
  if (length(w.xz) < 103.5 && w.y < 299.) { float t = (300. - w.y) / max(d.y, .02); vec2 q = w.xz + d.xz * t; float o = smoothstep(108., 88., length(q)) * step(.02, d.y); vec3 s = vec3(.30,.34,.38) + .16 * sin(atan(d.z, d.x) * 9. + uSpin * 2.) * vec3(1.); return mix(s, vec3(2.2,2.35,2.5), o); }
  vec3 c = mix(vec3(.38,.28,.19), vec3(.86,.87,.86), smoothstep(-.25, .25, d.y)); if (d.x < -.02) { float t = (w.x + 262.) / -d.x; vec2 q = vec2(w.z + d.z * t, w.y + d.y * t); c = mix(c, vec3(3.4,3.7,4.2), wmWinP(q, 6.)); }
  float l = smoothstep(.93, .97, d.y); return c + vec3(1.4,1.3,1.15) * l; }
float wmCar(vec3 w){ float k = 1.; for (int i = 0; i < 8; i++) { vec3 d = w - uCars[i].xyz; float q = dot(d, d); if (q > 40.) continue; float h = dot(d, uCarN[i]); q = (q - h * h) * .42 + h * h * 2.; k *= 1. - .62 * exp(-q * .55); } return k; }
vec3 wmFog(vec3 c, vec3 w){ float L = length(w - cameraPosition); if (w.x > 703. && cameraPosition.x > 690.) { vec3 v = (w - cameraPosition) / max(L, .01); float g = max(dot(v, uSun), 0.); return mix(c, mix(vec3(.62,.82,.98), vec3(1.2,1.0,.72), pow(g, 6.) * .6), clamp(1. - exp(-pow(L * .00042, 1.5)), 0., .85)); }
  return mix(c, vec3(.84,.86,.86), (1. - exp(-L * .00009)) * step(0., w.y)); }
float wmHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;
WM.head = () => '#define SHR ' + SM.shr + '\nvarying vec3 vW, vN; varying vec4 vA;\n' + WM.GL();
// code の中で alb（色）・gl（つや）・rough・em（光る色）・al（すける）・N（向き）・tr（裏からの光）を書きかえる
WM.m = (code, o) => { o = o || {}; const p = Object.assign({}, o); delete p.vs; delete p.un; delete p.pre; return new T.ShaderMaterial(Object.assign({uniforms: Object.assign({}, WM.Un, o.un || {}), vertexShader: o.vs || SM.VS, fragmentShader: WM.head() + (o.pre || '') + `
void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float back = 1.; if (dot(N, V) < 0.) { N = -N; back = -1.; } vec3 alb = vec3(.8), em = vec3(0.); float gl = .3, rough = .35, al = 1., tr = 0.;
{ ${code} }
float sh = wmSunAt(vW + normalize(vN) * back * .6), ao = wmCar(vW), d = dot(N, uSun); vec3 c = alb * (SUNC * (max(d, 0.) * .85 + tr * max(-d, 0.)) * sh + wmAmb(vW, N)) * ao; float F = pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N);
c += wmEnv(R, vW) * (.045 + F * .75) * gl * ao; c += SUNC * sh * pow(max(dot(N, normalize(V + uSun)), 0.), mix(600., 20., rough)) * mix(3., .15, rough) * gl; c += em; gl_FragColor = vec4(wmFog(c, vW), al);` + SM.OUT, extensions: {derivatives: true}}, p)); };
// ---------------- 形をつくる道具 ----------------
function wmAA(g) { g.setAttribute("aA", new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }
function wmGeo(pos, aa, idx, nor) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(aa, 4)); g.setIndex(idx); if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; }
function wmSweep(u0, u1, du, prof, ex) {   // prof = [s, h] のならび（関数でもよい）。vA = [横, 道のり, 面の角度, ex]
  const pos = [], aa = [], tt = [], idx = [], o = {}, n = Math.max(1, Math.ceil((u1 - u0) / du)); let m = 0; for (let r = 0; r <= n; r++) { const u = u0 + (u1 - u0) * r / n, L = typeof prof === 'function' ? prof(u) : prof; m = L.length; for (const [s, h] of L) { wmPt(u, s, h, o); pos.push(o.x, o.y, o.z); aa.push(s, u * SEG, o.f, ex || 0); tt.push(o.tx, o.ty, o.tz); } if (r) for (let j = 0; j < m - 1; j++) { const a = (r - 1) * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } }
  const g = wmGeo(pos, aa, idx); g.setAttribute('aT', new T.Float32BufferAttribute(tt, 3)); return g; }
WM.VT = () => SM.VS.replace('attribute vec4 aA;', 'attribute vec4 aA; attribute vec3 aT; varying vec3 vT;').replace('vA = aA;', 'vA = aA; vT = aT;');   // 進む向きもわたす
const wmSpan = (a, b, n, h) => Array.from({length: n + 1}, (_, k) => [a + (b - a) * k / n, h || 0]);
const wmTubeP = (n, h) => u => { const i = Math.max(0, Math.min(N - 1, Math.round(u))), k = WM.KP[i], w = Math.min(Math.PI / Math.max(k, 1e-6), 40); return wmSpan(-w, w, n, h); };
function wmRope(pts, r, nc, ex) {   // 点をつなぐ管。r は数か関数
  const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), K = Math.max(2, pts.length * 5), pos = [], aa = [], idx = [], q = wmV(), t = wmV(), a = wmV(), b = wmV(); let up = new T.Vector3(.01, 1, .02).normalize(); for (let k = 0; k <= K; k++) { const u = k / K; cv.getPoint(u, q); cv.getTangent(u, t); if (Math.abs(t.dot(up)) > .97) up.set(1, .1, 0).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(a, t); up.copy(b); const R = typeof r === 'function' ? r(u) : r; for (let j = 0; j <= nc; j++) { const g = j / nc * 6.28319, c = Math.cos(g) * (R[0] || R), s = Math.sin(g) * (R[1] || R); pos.push(q.x + a.x * c + b.x * s, q.y + a.y * c + b.y * s, q.z + a.z * c + b.z * s); aa.push(j / nc, u, g, ex || 0); } if (k) for (let j = 0; j < nc; j++) { const e = (k - 1) * (nc + 1) + j; idx.push(e, e + nc + 1, e + 1, e + 1, e + nc + 1, e + nc + 2); } } return wmGeo(pos, aa, idx); }
function wmLathe(pr, n, ex, cx, cy, cz) { const pos = [], aa = [], idx = [], m = pr.length; let L = 0; pr.forEach(([r, y], k) => { if (k) L += Math.hypot(r - pr[k - 1][0], y - pr[k - 1][1]); for (let j = 0; j <= n; j++) { const a = j / n * 6.28319; pos.push((cx || 0) + Math.cos(a) * r, (cy || 0) + y, (cz || 0) + Math.sin(a) * r); aa.push(a, L, r, ex || 0); } if (k) for (let j = 0; j < n; j++) { const e = (k - 1) * (n + 1) + j; idx.push(e, e + n + 1, e + 1, e + 1, e + n + 1, e + n + 2); } }); return wmGeo(pos, aa, idx); }
function wmBox(x0, x1, y0, y1, z0, z1, r, ex) {   // 角の丸い箱
  const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 8, 8, 8), p = g.attributes.position, h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], v = wmV(), c = wmV(), nn = g.attributes.normal; r = Math.min(r || 0, ...h); const sn = (t, H) => { const a = Math.round((t / H + 1) * 4), k = [-1, -1 + .25 * r / H, -1 + .7 * r / H, -1 + r / H, 0, 1 - r / H, 1 - .7 * r / H, 1 - .25 * r / H, 1]; return k[a] * H; };
  for (let i = 0; i < p.count; i++) { v.set(sn(p.getX(i), h[0]), sn(p.getY(i), h[1]), sn(p.getZ(i), h[2])); if (r) { c.set(...[v.x, v.y, v.z].map((a, k) => Math.max(-h[k] + r, Math.min(h[k] - r, a)))); const d = v.clone().sub(c); if (d.lengthSq() > 1e-6) { d.normalize(); nn.setXYZ(i, d.x, d.y, d.z); v.copy(c).addScaledVector(d, r); } } p.setXYZ(i, v.x + (x0 + x1) / 2, v.y + (y0 + y1) / 2, v.z + (z0 + z1) / 2); }
  const a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) a[i * 4 + 3] = ex || 0; g.setAttribute('aA', new T.BufferAttribute(a, 4)); return g; }
function wmTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; WM.dispose.push(t); return t; }
const WM_FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Yu Gothic",sans-serif';
// 布の形（vA.xy = 0..1、vA.z = 0 タオル / 1 Tシャツ / 2 くつした / 3 ズボン、vA.w = 色の番号）
WM.CLOTH = `
float wmMask(vec2 q, float k){ if (k < .5) return 1.; vec2 p = vec2(abs(q.x - .5), q.y);
  if (k < 1.5) { float b = step(p.x, .30), sl = step(p.y, 1.) * step(.62 - (p.x - .3) * .5, p.y) * step(p.y, 1.02 - (p.x - .12) * .42) * step(p.x, .5); float neck = step(.13, length(vec2(p.x, (p.y - 1.02) * 1.3))); return max(b * step(p.y, 1.02 - max(p.x - .12, 0.) * .42), sl) * neck; }
  if (k < 2.5) { float leg = step(abs(q.x - .36), .20) * step(.30, q.y), ft = step(length((q - vec2(.56, .20)) * vec2(1., 1.25)) , .30) * step(q.y, .42); float hl = step(length(q - vec2(.36, .28)), .21); return max(leg, max(ft * step(.30, q.x), hl)); }
  return max(step(.60, q.y) * step(p.x, .40), step(.05, p.x) * step(p.x, .40 - .06 * (.6 - q.y)) * step(q.y, .62)); }
vec3 wmDye(float w, vec2 q, vec2 m){ float c = floor(w), s = fract(w); vec3 a = c < .5 ? vec3(.82,.83,.84) : c < 1.5 ? vec3(.07,.20,.55) : c < 2.5 ? vec3(.80,.10,.07) : c < 3.5 ? vec3(.90,.58,.06) : c < 4.5 ? vec3(.10,.46,.36) : c < 5.5 ? vec3(.86,.42,.48) : c < 6.5 ? vec3(.06,.08,.16) : vec3(.42,.62,.82);
  if (s > .1 && s < .4) a = mix(a, vec3(.86), step(.5, fract(q.y * 7.))); else if (s > .4 && s < .7) a = mix(a, vec3(.90,.88,.82), step(length(fract(q * vec2(7., 8.) + vec2(0., .5) * step(1., mod(q.x * 7., 2.))) - .5), .22)); else if (s > .7) a = mix(a, vec3(.88,.86,.80), step(.86, q.y) + step(q.y, .10)); return a; }`;
