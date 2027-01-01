// ================= 🏘 新所沢「放課後」（駅の西口・旧パルコ・昔の新所沢団地・北小・砂川堀・向陽中。景色はすべてここで組み立てる） =================
// 直すときは src/shintoko/*.js を直して python3 src/shintoko/build.py（shintoko.html ができる）
// 道と建物の位置：© OpenStreetMap contributors。団地の棟の並び：国土地理院の1974〜78年の航空写真から読み取り。高さ：国土地理院の標高（2倍に強調）。
// 座標は実寸（1＝1m）。x=東、z=南。
const ST = {sun: GU.uSunDir.value, U: null};   // 太陽の向きは空（sky.js）が決める
ST.GL = `
` + GS.common + (QT.mobile ? 'uniform float uLb;\n#define texture(a,b) texture(a,b,uLb)\n' : '') + GS.atmos + GS.light + GND + `
#define uSun uSunDir
#define SUNC (uSunCol / PI)
uniform sampler2D uNz; uniform vec4 uMu;
float stH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 gN = vec3(0., 1., 0.); float gRo = .86, gF0 = .04, gTr = 0., gSh = 1.;
float stShadow(vec3 w, float b){ return sunShadow(w, gN); }
vec3 stAmb(vec3 n){ return envD(n); }
// 窓や水に映るもの：空と、低い所は向かいの家なみ
vec3 stRef(vec3 d, float ro){ vec3 c = envS(vec3(d.x, abs(d.y) + .02, d.z), ro); float az = atan(d.z, d.x + 1e-5), h = .10 + .16 * texture2D(uNz, vec2(az * .9, .3)).r + .05 * step(.5, fract(az * 9.)); return mix(c, envD(vec3(0., 1., 0.)) * vec3(.20,.19,.17), smoothstep(h + .02, h - .02, abs(d.y)) * .8); }
vec3 stSky(vec3 d){ return stRef(d, .06); }
uniform vec4 uCars[4]; float stCar(vec3 w){ float k = 1.; for (int i = 0; i < 4; i++) { vec3 d = w - uCars[i].xyz; if (dot(d, d) > 4.) continue; k *= mix(.62, 1., smoothstep(.06, .40, length(d.xz))); } return k; }
vec3 stFog(vec3 c, vec3 w){ c = atmos(c, w); float L = distance(w, cameraPosition); return uMu.x > 0. ? mix(c, envD(vec3(0., 1., 0.)) * vec3(.30,.36,.38), uMu.x * uMu.x * (1. - exp(-max(L - 5., 0.) * .040))) : c; }   // uMu.x＝ムーのこわさ：もやがせまる
// 向こう側の公園の木かげ：葉のすき間の空の光も減らして、うす暗くする（1＝ふつう）
float stDim(vec3 w){ vec2 q = vec2(w.x * .80210 - w.z * .59720, w.x * .59720 + w.z * .80210) - vec2(-277.9, -191.8), d = abs(q) - vec2(5.7, 18.2); return 1. - .50 * smoothstep(1.6, -2.4, max(d.x, d.y)) * smoothstep(9., 5., w.y - 9.8) - .22 * smoothstep(5., 1.5, length(q - vec2(3.2, 5.2))) * smoothstep(9., 5., w.y - 9.8); }
vec3 stLit(vec3 alb, vec3 N, vec3 w, float ao){ float dm = stDim(w); if (uWet > 0.) { float wt = uWet * smoothstep(.55, .9, N.y); alb *= 1. - .42 * wt; gRo = mix(gRo, min(gRo, .34), wt * .8); } Surf s; s.alb = alb; s.n = N; s.rough = gRo; s.f0 = vec3(gF0); s.ao = ao * dm; s.trans = gTr; s.ind = 0.; vec3 c = shade(s, w, normalize(cameraPosition - w), gSh); return c * (.7 + .3 * dm); }
// 写真の模様を「平均が1の濃淡」にして、ひでさんと決めた色の上に重ねる
const vec3 GA[7] = vec3[7](vec3(.078,.094,.009), vec3(.344,.22,.13), vec3(.223,.148,.089), vec3(.151,.145,.092), vec3(.646,.364,.173), vec3(.023,.023,.022), vec3(.216,.205,.184));
Gs gd(vec2 uv, float l){ Gs s = gs(uv, l, dFdx(uv), dFdy(uv)); vec3 r = s.a / GA[int(l + .5)]; s.a = mix(vec3(dot(r, vec3(.3,.6,.1))), r, .35); return s; }
// 面の向きを、写真の凹凸で傾ける（tx,ty＝面にそった2つの向き）
vec3 stBump(vec3 N, vec3 tx, vec3 ty, vec2 b){ return normalize(N + tx * b.x + ty * b.y); }
`;
ST.OUT = `
if (uMu.x > 0.) { float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb = mix(gl_FragColor.rgb, l * vec3(.74, 1.02, 1.10), .86 * uMu.x) * (1. - .66 * uMu.x); }
gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 4000.);
#ifdef MOVID
gl_FragColor.a = 1. - MOVID / 16.;
#endif
}`;
ST.vmat = (vs, fs, o) => { const {id, depth, ...q} = o || {}, m = new T.ShaderMaterial(Object.assign({uniforms: ST.U, vertexShader: vs, fragmentShader: ST.GL + fs + ST.OUT, defines: {PCFN: QT.tier >= 2 ? 9 : QT.tier === 1 ? 6 : 4, SOFT: '1.0', uTShc: 'uCloudShAmt', NOHL: 1, ...(id ? {MOVID: id.toFixed(1)} : {})}}, q)); if (depth !== 0 && !q.transparent) m.userData.depth = ST.dmat(vs, depth); return m; };
// 影を焼くときの材料。depth＝葉の絵の名前（すき間を抜く）
ST.dmat = (vs, lf) => new T.ShaderMaterial({uniforms: ST.U, side: T.DoubleSide, colorWrite: false, vertexShader: '#define DEPTH 1\n' + vs, fragmentShader: typeof lf === 'string' ? lf : 'void main(){ gl_FragColor = vec4(1.); }'});
ST.VS = `varying vec3 vW, vN; varying vec4 vA; attribute vec4 aA;
void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
 p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
 vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vA = aA; gl_Position = projectionMatrix * viewMatrix * w; }`;
ST.mat = (fs, o) => ST.vmat(ST.VS, 'varying vec3 vW, vN; varying vec4 vA;\n' + fs, o);
const stC = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, stMul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------------- 地面の高さ（25mおきの標高を、なめらかにつなぐ） ----------------
// 棟の玄関がわ：自転車を縦に置ける空き（自転車の長さ1.7mの約1.5倍＝2.55m、12/27 ひでさん）→通路1.5m→溝。p＝通路のまん中、e＝溝の外のふちまで（壁から）
const GK = {f: 2.55, p: 3.3, e: 4.82};
function stGr(x, z) { const s = stStepAt(x, z); return stGr0(x, z) + (s && s[0] > 0 ? s[1] : 0) + (ST.beds ? stBedAt(x, z) : 0) + (x < -512 && x > -536 && z > 192 && z < 216 ? stOkaAt(x, z) : 0); }   // 段差（縁石）の上もふくめた高さ
function stGr0(x, z) {
  const G = STD.dem, u = Math.max(1, Math.min(G[0].length - 3.001, (x + 1300) / 25)), v = Math.max(1, Math.min(G.length - 3.001, (z + 500) / 25)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const cr = (p, q, r, s, t) => q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); const row = k => cr(G[k][i - 1], G[k][i], G[k][i + 1], G[k][i + 2], a); return cr(row(j - 1), row(j), row(j + 1), row(j + 2), b);
}
function stSeg(L, x, z) { let b = 1e9, o = null; for (let k = 0; k < L.length - 1; k++) { const [ax, az] = L[k], dx = L[k + 1][0] - ax, dz = L[k + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < b) { b = d; o = [k, t]; } } return [b, o]; }
const stIn = (p, x, z) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
const stR = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// ---------------- 面をためて、1つにまとめる ----------------
class StB {
  constructor(n) { this.n = n || 1; this.m = new Map(); }
  g(x, z) { const k = Math.floor(x / 120) * 1000 + Math.floor(z / 120); let o = this.m.get(k); if (!o) this.m.set(k, o = {p: [], n: [], a: [], b: [], c: [], i: []}); return o; }
  // 四角：A,B,C,D（反時計回り）。a=[u,v]×4、st=種類
  q(A, B, C, D, n, uv, st, sd, W, H, F, c) { const o = this.g(A[0], A[2]), k = o.p.length / 3; for (const v of [A, B, C, D]) o.p.push(v[0], v[1], v[2]); for (let j = 0; j < 4; j++) { o.n.push(n[0], n[1], n[2]); o.a.push(uv[j * 2], uv[j * 2 + 1], st, sd); o.b.push(W, H, F, 0); o.c.push(c[0], c[1], c[2]); } o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  // 壁：地面の線 (ax,az)→(bx,bz) から上へ。外は進む向きの右がわ…ではなく n で決める
  w(ax, az, bx, bz, y0, y1, nx, nz, st, sd, c, o) { o = o || {}; const U = 1.15, L = Math.hypot(bx - ax, bz - az) * U, v0 = o.v0 || 0, u0 = o.u0 || 0; let A = [ax, y0, az], B = [bx, y0, bz], C = [bx, y1, bz], D = [ax, y1, az], h = (y1 - y0) * U, uv = [u0, v0, u0 + L, v0, u0 + L, v0 + h, u0, v0 + h]; const cr = (bz - az) * -nx + (bx - ax) * nz;   // 表が外を向くように
    if (cr < 0) { [A, B, C, D] = [B, A, D, C]; uv = [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]; } this.q(A, B, C, D, [nx, 0, nz], uv, st, sd, o.W || L, o.H || h, o.F || 3.3, c); }
  // 向きのついた箱。f=箱の置き方 {x,z,cos,sin}、中心(lx,lz)、大きさ(w,d)、高さ y0〜y1
  b(f, lx, lz, w, d, y0, y1, st, c, top, sd, tc) { if (st === 13 && w * d < 40) GR.slab.push([f, lx, lz, w, d]); if (st === 19) { GR.hd(f, lx, lz, w, d, y0, y1, c); y1 -= .03; w = Math.max(.02, w - .07); d = Math.max(.02, d - .07); c = stMul(c, .5); } const P0 = (x, z) => [f.x + x * f.c - z * f.s, f.z + x * f.s + z * f.c], a = P0(lx - w / 2, lz - d / 2), b = P0(lx + w / 2, lz - d / 2), e = P0(lx + w / 2, lz + d / 2), g = P0(lx - w / 2, lz + d / 2), s = sd || 0;
    const S = Array.isArray(st) ? st : [st, st, st, st]; if (S[0] >= 0) this.w(...a, ...b, y0, y1, f.s, -f.c, S[0], s, c); if (S[1] >= 0) this.w(...b, ...e, y0, y1, f.c, f.s, S[1], s, c); if (S[2] >= 0) this.w(...e, ...g, y0, y1, -f.s, f.c, S[2], s, c); if (S[3] >= 0) this.w(...g, ...a, y0, y1, -f.c, -f.s, S[3], s, c);
    if (top !== -1) this.q([a[0], y1, a[1]], [g[0], y1, g[1]], [e[0], y1, e[1]], [b[0], y1, b[1]], [0, 1, 0], [0, 0, 0, d, w, d, w, 0], top === undefined ? 0 : top, s, w, d, 1, tc || c); }
  un(f, lx, lz, w, d, y, c) { const P0 = (x, z) => [f.x + x * f.c - z * f.s, y, f.z + x * f.s + z * f.c]; this.q(P0(lx - w / 2, lz - d / 2), P0(lx + w / 2, lz - d / 2), P0(lx + w / 2, lz + d / 2), P0(lx - w / 2, lz + d / 2), [0, -1, 0], [0, 0, w, 0, w, d, 0, d], 0, 0, w, d, 1, c); }
  mk(mat, add, cast) { for (const o of this.m.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(o.a, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(o.b, 4)); g.setAttribute('aC', new T.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); const m = add(new T.Mesh(g, mat)); if (cast) cast(m); } }
}
const stF = (x, z, a) => ({x, z, c: Math.cos(a), s: Math.sin(a)}), stL = (f, x, z) => [f.x + x * f.c - z * f.s, f.z + x * f.s + z * f.c];

// ---------------- 建物の壁（種類ごとに窓・ベランダ・よごれを描く） ----------------
ST.FVS = `varying vec3 vW, vN, vC; varying vec4 vA, vB; attribute vec4 aA, aB; attribute vec3 aC; void main(){ vW = position; vN = normal; vA = aA; vB = aB; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
ST.FFS = `uniform sampler2D uLf; varying vec3 vW, vN, vC; uniform vec4 uKid; varying vec4 vA, vB; vec2 fw;
float bx(vec2 p, vec2 a, vec2 b){ vec2 s = smoothstep(a - fw, a + fw, p) * (1. - smoothstep(b - fw, b + fw, p)); return s.x * s.y; }
float ln(float x, float w, float f){ return 1. - smoothstep(w, w + f, abs(x)); }
vec3 V, N; 
vec3 glass(vec3 inn, float k){ vec2 w = texture2D(uNz, vA.xy * .22).rg - .5; vec3 M = normalize(N + (cross(N, vec3(0.,1.,0.)) * w.x + vec3(0.,1.,0.) * w.y) * .035); float F = .05 + .95 * pow(1. - max(dot(M, V), 0.), 5.); vec3 R = reflect(-V, M); return mix(inn, stRef(R, .03), clamp(F * k + .05, 0., 1.)); }
void main(){
  V = normalize(cameraPosition - vW); N = normalize(vN); float st = floor(vA.z + .5), sd = floor(vA.w * 1000. + .5) * .001, W = vB.x, H = vB.y, FH = vB.z; vec2 p = vA.xy; fw = max(fwidth(p), vec2(.004)) * .8; float far = clamp(1. - max(fw.x, fw.y) * 2.2, 0., 1.);
  Gs pl = gd(p * .62 + sd * 7., 6.); vec3 n1 = texture2D(uNz, p * .035 + sd).rgb, n2 = texture2D(uNz, p * .23 + sd * 3.).rgb; vec3 alb = vC; float ao = 1., gl = 0.; vec3 em = vec3(0.); vec3 inn = vec3(.03,.035,.045);
  float streak = texture2D(uNz, vec2(p.x * .55 + sd, p.y * .03)).g, age = 0.;
  #define WIN(a,b) bx(q, a, b)
  if (st == 1.) {   // 住宅の壁
    vec2 q = vec2(mod(p.x + sd * 7., 3.7), mod(p.y, 3.2)); float id = stH(floor(vec2((p.x + sd * 7.) / 3.7, p.y / 3.2)) + sd); alb *= 1. - .10 * ln(fract(p.y * 3.2) - .5, .06, fw.y * 3.2) * far; age = .25;
    float on = step(.28, id) * step(.4, p.x) * step(p.x, W - .4); float big = step(.66, id); vec2 a = vec2(.8, mix(1.05, .25, big)), b = vec2(mix(2.3, 2.7, big), 2.35); float fr = WIN(a - .09, b + .09) * on, g = WIN(a, b) * on; alb = mix(alb, vec3(.55,.54,.52), fr); alb = mix(alb, vec3(.5), g * ln(q.x - (a.x + b.x) * .5, .04, fw.x)); inn = mix(vec3(.05,.05,.055), vec3(.55,.50,.42), step(.5, fract(id * 7.)) * .8); gl = g * (1. - ln(q.x - (a.x + b.x) * .5, .04, fw.x)); ao *= 1. - .35 * bx(q, vec2(a.x - .15, b.y + .05), vec2(b.x + .15, b.y + .22)) * on; }
  else if (st == 2.) {   // マンションのベランダ側（奥まった窓と手すり）
    float f = floor(p.y / FH), y = p.y - f * FH, u = mod(p.x, 7.2), id = stH(vec2(floor(p.x / 7.2), f) + sd); vec2 q = vec2(u, y); float par = V.y / max(dot(N, V), .15); float rec = smoothstep(.0, .05, y - 1.32) * (1. - step(FH - .22, y)); vec3 wall = vC * .78; float gx = u; float w = bx(q, vec2(.7, 0.), vec2(3.2, 2.55)) + bx(q, vec2(3.9, 0.), vec2(6.3, 2.55));
    vec3 r = mix(wall, mix(vec3(.05,.055,.065), vec3(.52,.48,.42), step(.55, id) * .75), w); r = mix(r, wall * .5, ln(u - 1.95, .04, fw.x) + ln(u - 5.1, .04, fw.x)); if (id > .62) { float t = fract(u * .95 + id * 5.); float cl = bx(vec2(t, y), vec2(.12, 1.25), vec2(.86, 1.9 + .35 * stH(vec2(floor(u * .95 + id * 5.), f)))); r = mix(r, mix(vec3(.85,.85,.88), mix(vec3(.55,.68,.85), vec3(.85,.55,.55), step(.5, stH(vec2(floor(u*.95+id*5.), sd)))), .5) , cl * .9); }
    r *= .42 + .28 * (1. - y / FH); r = mix(r, wall * .85, ln(u - .0, .10, fw.x) + ln(u - 7.2, .10, fw.x)); alb = mix(alb, r, rec); ao = 1.; alb *= 1. - .3 * bx(vec2(u, y), vec2(-1., 0.), vec2(9., .10)); gl = 0.; age = .35 * (1. - rec); if (p.y > H - 1.) { alb = vC; } }
  else if (st == 3.) {   // マンションの廊下側・小窓
    float f = floor(p.y / FH), y = p.y - f * FH, u = mod(p.x + 1.3, 7.2); vec2 q = vec2(u, y); float id = stH(vec2(floor((p.x + 1.3) / 7.2), f) + sd); float g = bx(q, vec2(1.2, 1.1), vec2(2.4, 2.4)) + bx(q, vec2(5., 1.4), vec2(5.8, 2.3)); alb = mix(alb, vC * .6, bx(q, vec2(1.1, 1.), vec2(2.5, 2.5))); gl = g * step(p.y, H - .8); alb *= 1. - .16 * ln(y, .07, fw.y); age = .4; inn = vec3(.10,.10,.11) + step(.6, id) * .25; }
  else if (st == 4.) {   // 事務所・病院：横長の窓
    float f = floor(p.y / FH), y = p.y - f * FH; vec2 q = vec2(mod(p.x, 1.9), y); float g = bx(q, vec2(.05, .95), vec2(1.85, FH - .5)) * step(.5, p.x) * step(p.x, W - .5) * step(p.y, H - .9); gl = g; alb *= 1. - .12 * ln(y, .06, fw.y); inn = vec3(.05,.06,.075) + .22 * step(.7, stH(vec2(floor(p.x / 1.9), f) + sd)); age = .25; }
  else if (st == 5.) {   // お店の1階
    vec2 q = vec2(mod(p.x, 5.4), p.y); float id = stH(vec2(floor(p.x / 5.4), sd)); float sh = step(.82, id), g = bx(q, vec2(.25, .35), vec2(5.15, 2.85)); alb = mix(vC * .8, vec3(.45,.46,.47) * (1. - .25 * ln(fract(p.y * 5.) - .5, .2, .2)), g * sh); vec2 r = vec2(mod(q.x - .25, 1.63), p.y); float fr = ln(r.x, .045, fw.x) * g; float gg = g * (1. - fr) * (1. - sh); alb = mix(alb, vec3(.12), fr * (1. - sh));
      vec3 st0 = mix(vec3(.95,.80,.55), vec3(.75,.85,.95), fract(id * 9.)); float goods = texture2D(uNz, vec2(p.x * .14, p.y * .32 + id)).g; inn = mix(vec3(.10,.09,.08), st0 * .9, (.35 + .65 * smoothstep(2.9, 1.2, p.y)) * smoothstep(.25, .75, goods)); inn += st0 * .55 * bx(q, vec2(.3, 2.5), vec2(5.1, 2.72)); gl = gg; }
  else if (st == 6.) {   // 団地テラスハウスの南面（m＝メートル）：白い壁の板、1階は台所の小窓と掃き出し窓、2階は桟の入った引きちがい窓
    float UW = FH / 1.15, X = p.x / 1.15, y = p.y / 1.15, un = floor(X / UW), u = X - un * UW, id = stH(vec2(un, sd)), i2 = fract(id * 17.3), c1 = UW * .62; vec2 q = vec2(u, y); alb = mix(vC, vec3(.86,.83,.76), .45);
    vec2 w0 = vec2(.5, 1.12), w1 = vec2(1.32, 2.12), d0 = vec2(c1 - .92, .34), d1 = vec2(c1 + .92, 2.3), s0 = vec2(.85, 3.84), s1 = vec2(UW - .85, 5.12); float a = bx(q, w0, w1), b = bx(q, d0, d1), e = bx(q, s0, s1), sw = (s1.x - s0.x) / 4.;
    float fa = bx(q, w0 - .07, w1 + .07), fb = bx(q, d0 - .08, d1 + .08), fe = bx(q, s0 - .08, s1 + .08); vec3 wood = mix(vec3(.60,.56,.47), vec3(.20,.13,.075), step(.75, id));
    float ma = ln(mod(u - w0.x, .137) - .068, .011, fw.x), mb = max(max(ln(u - c1, .045, fw.x), ln(abs(u - c1) - .46, .014, fw.x)), max(max(ln(y - .98, .035, fw.y), ln(y - 1.95, .04, fw.y)), ln(y - 1.45, .012, fw.y))), me = max(max(ln(mod(u - s0.x + sw * .5, sw) - sw * .5, .035, fw.x), ln(mod(u - s0.x, sw) - sw * .5, .012, fw.x)), max(ln(y - 4.27, .013, fw.y), ln(y - 4.70, .013, fw.y)));
    float g = max(a, max(b, e)), fr = clamp(max(fa, max(fb, fe)) - g + a * ma + b * mb + e * me, 0., 1.); alb = mix(alb, wood, fr); gl = g * (1. - fr);
    float pn = floor((u - s0.x) / sw) + step(y, 3.) * 7., cu = step(.42, stH(vec2(pn, un + sd))), fold = .82 + .18 * sin(u * 46. + id * 9.); vec3 cl = mix(vec3(.80,.76,.66), mix(vec3(.72,.56,.42), vec3(.52,.62,.56), step(.5, i2)), step(.62, stH(vec2(un, sd + 4.)))); inn = mix(vec3(.030,.030,.032), cl * fold, cu * .85); inn = mix(inn, vec3(.62,.64,.62), .75 * max(b * step(y, .98), a) + .55 * e * step(y, 4.27)); inn *= 1. - .55 * smoothstep(.35, 0., (y > 3. ? s1.y : d1.y) - y);
    alb = mix(alb, vC * vec3(.80,.74,.64), .5 * smoothstep(.55, .75, streak) * step(y, 3.84) * step(3., y)); ao = 1. - .34 * smoothstep(2.0, 2.8, y) * step(y, 2.9) - .20 * smoothstep(4.9, 5.7, y) - .35 * bx(q, vec2(d0.x - .1, 2.2), vec2(d1.x + .1, 2.42)); age = 1.1; }
  else if (st == 7.) {   // 北面：玄関の扉・小さな窓
    float UW = FH / 1.15, X = p.x / 1.15, y = p.y / 1.15, un = floor(X / UW), u = X - un * UW, id = stH(vec2(un, sd)); vec2 q = vec2(u, y); alb = mix(vC, vec3(.86,.83,.76), .40);
    float d = bx(q, vec2(.82, .14), vec2(1.68, 2.14)), df = bx(q, vec2(.74, .14), vec2(1.76, 2.22)); vec3 dc = mix(vec3(.10,.24,.15), mix(vec3(.13,.22,.28), vec3(.30,.17,.09), step(.75, id)), step(.5, id)); alb = mix(alb, vec3(.58,.54,.46), df); alb = mix(alb, dc * (.85 + .3 * n2.b), d); alb = mix(alb, vec3(.55,.52,.42), bx(q, vec2(1.10, 1.05), vec2(1.40, 1.12))); alb = mix(alb, vec3(.75), ln(length(q - vec2(1.58, 1.0)) , .035, fw.x));
    vec2 a0 = vec2(2.35, 1.45), a1 = vec2(2.85, 2.1), b0 = vec2(3.3, 1.35), b1 = vec2(min(4.5, UW - .75), 2.1), e0 = vec2(.95, 3.95), e1 = vec2(2.75, 5.05), g0 = vec2(3.5, 4.25), g1 = vec2(4.2, 5.0); float g = bx(q, a0, a1) + bx(q, b0, b1) + bx(q, e0, e1) + bx(q, g0, g1), fr = bx(q, a0 - .06, a1 + .06) + bx(q, b0 - .06, b1 + .06) + bx(q, e0 - .06, e1 + .06) + bx(q, g0 - .06, g1 + .06) - g;
    fr = clamp(fr + g * max(max(ln(u - 1.85, .035, fw.x), ln(u - (b0.x + b1.x) * .5, .03, fw.x)), max(ln(y - 4.5, .012, fw.y), ln(u - 2.6, .014, fw.x))), 0., 1.); alb = mix(alb, mix(vec3(.60,.56,.47), vec3(.22,.15,.09), step(.75, id)), fr); gl = g * (1. - fr); inn = mix(vec3(.60,.62,.60), mix(vec3(.04), vec3(.62,.56,.46), step(.5, id)), step(3., y)) * (.75 + .25 * n2.r); alb = mix(alb, vec3(.35,.33,.29), bx(q, vec2(e0.x - .05, 3.98), vec2(e1.x + .05, 4.42)) * ln(mod(u, .15) - .075, .012, fw.x)); ao = 1. - .30 * smoothstep(2., 2.7, y) * step(y, 2.9); age = 1.2; }
  else if (st == 8.) { alb = mix(vC, vec3(.86,.83,.76), .45); alb *= 1. - .10 * ln(p.x - W * .5, .012, fw.x) * far; ao = 1. - .22 * smoothstep(5.6, 5.9, p.y) - .2 * smoothstep(2.65, 2.9, p.y) * step(p.y, 3.); age = 1.5; }   // 妻壁：白い板（帯と柱は形で作る）
  else if (st == 9.) {   // 学校
    float f = floor(p.y / FH), y = p.y - f * FH, u = mod(p.x, 10.8); vec2 q = vec2(u, y); float g = bx(q, vec2(.55, 1.05), vec2(10.25, FH - .55)) * step(p.y, H - .9) * step(.8, p.x) * step(p.x, W - .8); float m = clamp(ln(mod(q.x - .55 + .6, 1.21) - .6, .05, fw.x) + ln(q.y - 2.2, .05, fw.y), 0., 1.); gl = g * (1. - m); alb = mix(alb, vec3(.72,.73,.72), g * m); float id = stH(vec2(floor(p.x / 10.8), f) + sd); inn = mix(vec3(.05,.06,.07), vec3(.75,.74,.66), step(.55, fract(floor(q.x / 1.21) * .37 + id)) * .7); alb *= 1. - .15 * ln(y, .10, fw.y); alb = mix(alb, vC * vec3(.82,.76,.66), step(y, 1.) * step(p.y, FH) * .6); age = .6; }
  else if (st == 10.) { float r = fract(p.y * 1.9), c = fract(p.x * 1.7); alb *= .72 + .36 * smoothstep(0., .8, r) - .12 * ln(c - .5, .06, fw.x * 1.7) * far; alb *= .85 + .3 * n1.g; }   // かわら
  else if (st == 11.) { alb *= .80 + .34 * n1.r + .10 * n2.g; alb *= 1. - .22 * smoothstep(.60, .74, n1.g); alb *= 1. - .10 * (ln(fract(p.x * .16) - .5, .008, fw.x * .16) + ln(fract(p.y * .16) - .5, .008, fw.y * .16)) * far; }   // 平らな屋上
  else if (st == 12.) {   // パルコの外壁：白いタイル、縁のない半円アーチ（FH＝アーチの間かく）
    float u = mod(p.x, FH) - FH * .5, ra = FH * .385, th = min(5.1, ra * 1.12 + .9), d = length(vec2(u / ra, max(p.y - .7, 0.) / (th - .7))), e = max(fwidth(d), .004) * .8, a = 1. - smoothstep(1. - e, 1. + e, d), up = step(6.4, p.y); float par = V.y / max(dot(N, V), .2), d2 = length(vec2(u / ra, max(p.y + .45 - .7, 0.) / (th - .7))), ins = 1. - smoothstep(.99, 1.01, d2); a *= 1. - up;
    alb *= 1. - .07 * (ln(fract(p.x * 1.6) - .5, .03, fw.x * 1.6) + ln(fract(p.y * 1.6) - .5, .03, fw.y * 1.6)) * far; alb = mix(alb, vC * .50, a * (1. - ins)); float w = a * ins, lt = smoothstep(.35, .8, texture2D(uNz, vec2(p.x * .09, p.y * .14)).g); inn = mix(vec3(.05,.045,.04), vec3(.85,.62,.38), lt * .55) + vec3(1.,.9,.7) * .5 * ln(p.y - 3.1, .05, fw.y) * step(.5, fract(p.x * .5)); float m = clamp(ln(fract(p.x / 1.7) * 1.7 - .85, .035, fw.x) + ln(p.y - 2.5, .05, fw.y), 0., 1.); alb = mix(alb, vec3(.24,.28,.27), w * m); gl = w * (1. - m);
    float y2 = p.y - 19.; float v = mod(p.x, 3.6) - 1.8, s2 = (1. - smoothstep(1.15, 1.2, length(vec2(v, max(y2, 0.) * 1.1)))) * step(-1.1, y2) * step(y2, 1.3) * step(.35, fract(p.x / 28.)); gl += s2 * up * (1. - ln(v, .04, fw.x)); inn = mix(inn, vec3(.09,.11,.13), up); alb = mix(alb, vC * .8, ln(p.y - 6.6, .05, fw.y)); age = .22; }
  else if (st == 13.) { alb *= .82 + .30 * n1.r + .16 * n2.b; age = 1.3; alb *= 1. - .25 * ln(fract(p.x / 6.) - .5, .004, fw.x / 6.); }   // コンクリート
  else if (st == 14.) { vec2 q = vec2(mod(p.x, 1.8), mod(p.y, 3.)); float m = clamp(ln(q.x, .05, fw.x) + ln(q.y, .06, fw.y), 0., 1.); gl = 1. - m; alb = vC; inn = vec3(.10,.12,.13) + .2 * smoothstep(.4, .7, n2.g); }
  else if (st == 15.) {   // 西友：1階は店、上は細い窓のある白いパネル
    float y = p.y; vec2 q = vec2(mod(p.x, 4.8), y); float low = step(y, 13.2); float r1 = bx(vec2(1., mod(y - 4.6, 4.2)), vec2(0., 1.3), vec2(2., 3.1)) * step(4.6, y) * low; float g0 = bx(q, vec2(.2, .3), vec2(4.6, 3.1)); r1 *= step(.5, bx(vec2(mod(p.x + 3., 30.), 1.), vec2(4., 0.), vec2(12., 2.)) + bx(vec2(mod(p.x + 3., 30.), 1.), vec2(17.6, 0.), vec2(24., 2.))); gl = max(r1, g0) * (1. - ln(mod(p.x, 1.6) - .8, .045, fw.x)); inn = mix(vec3(.05,.09,.08), vec3(.95,.85,.68) * smoothstep(.3, .75, texture2D(uNz, p * vec2(.09, .16)).g), g0 * .8); alb *= 1. - .10 * (ln(q.x, .03, fw.x) + ln(mod(y, 2.4), .03, fw.y)) * step(4.9, y); float sl = bx(vec2(mod(p.x + 4.8 * mod(floor(y / 4.2), 2.), 9.6), mod(y, 4.2)), vec2(4.1, 1.4), vec2(4.7, 2.7)) * (1. - low); alb = mix(alb, vec3(.10,.11,.13), sl); alb = mix(alb, vec3(.42,.45,.48) * (.8 + .5 * smoothstep(.45, .6, texture2D(uNz, p * .06).r)), bx(vec2(1., y), vec2(0., 3.5), vec2(2., 4.9))); age = .2; }
  else if (st == 16.) { alb *= .75 + .4 * n2.g; alb *= 1. - .5 * ln(fract(p.x * 4.) - .5, .10, fw.x * 4.) * far; }   // 板塀
  else if (st == 17.) { alb *= 1. - .16 * ln(fract(p.x / 7.2), .01, fw.x / 7.2) - .10 * step(p.y, .10); age = .45; }   // ベランダの手すり壁
  else if (st == 18.) { alb = mix(vec3(.03), vec3(.95,.66,.02), step(.5, fract((p.x + p.y) * .7))); }
  else if (st == 19.) { if (uKid.w > 0.) { vec3 k = uKid.xyz - cameraPosition, q = vW - cameraPosition; float L = length(k), t = dot(q, k) / L; if (t > 0. && t < L + .3 && length(q - k / L * t) < .30 + .10 * t + .5 * ign(gl_FragCoord.xy + 5.588 * mod(uFrame, 16.))) discard; } vec2 hp = abs(N.y) > .5 ? vW.xz : vec2(p.x + sd * 9., p.y); vec4 lf = texture2D(uLf, hp * 1.15), lg = texture2D(uLf, hp * 1.9 + .37); float l = mix(lg.a * lg.r * .55, lf.r, lf.a), l2 = texture2D(uNz, hp * .31).g; l = mix(.6, l, far); alb = vC * (.55 + 1.0 * l) * (.8 + .45 * l2); ao = .7 + .3 * smoothstep(0., .9, p.y); }   // 生けがき
  else if (st == 20.) { alb = mix(vC, vC * .55, step(.5, fract(p.y * 1.4))); }
  else if (st == 21.) { em = vC * 1.4; }
  else if (st == 22.) { float y = p.y; float k = bx(vec2(1., y), vec2(0., 1.55), vec2(2., 2.7)); float wx = mod(p.x, 5.2); float g = k * bx(vec2(wx, y), vec2(1.7, 0.), vec2(4.9, 9.)); float dr = bx(vec2(wx, y), vec2(.15, .75), vec2(1.5, 3.)); alb = mix(alb, vec3(.62,.63,.64), dr); alb = mix(alb, vec3(.62,.63,.64), step(y, .8)); gl = g + dr * bx(vec2(wx, y), vec2(.35, 1.55), vec2(1.3, 2.6)); inn = vec3(.08,.09,.10); }   // 電車
  else if (st >= 23. && st < 25.) {   // ペンキを塗ったコンクリートの板。色あせ・はげ・よごれ。24＝吹きつけのザラザラ
    vec2 hp = abs(N.y) > .5 ? vW.xz : p + sd * 9.; vec3 a = texture2D(uNz, hp * .55).rgb, b = texture2D(uNz, hp * 2.3).rgb, d = texture2D(uNz, hp * 9.).rgb; float edge = min(min(p.x, W - p.x), H - p.y);
    alb = mix(vC, vec3(dot(vC, vec3(.33))) * 1.12, .30 * smoothstep(.35, .7, a.r)) * (.84 + .26 * a.g + .10 * b.r); float peel = smoothstep(.70, .76, b.g * .55 + a.b * .35 + .16 * smoothstep(.10, .0, edge) + .10 * smoothstep(.35, .0, p.y)); alb = mix(alb, vec3(.40,.38,.34) * (.8 + .4 * d.r), peel * .85);
    alb = mix(alb, vec3(.20,.18,.14), .50 * smoothstep(.55, .0, p.y + (a.g - .5) * .7)); alb *= 1. - .30 * smoothstep(.50, .75, texture2D(uNz, vec2(hp.x * 1.3, hp.y * .10)).g) * smoothstep(0., .5, p.y) * step(abs(N.y), .5);
    if (st < 23.5 && N.z < -.5) {   // ピンクの板の通路がわ：野球の球が当たりつづけてできた、逆しずく形のシミ
      vec2 q = vec2(p.x - W * .5 - .09, p.y - .71) + (vec2(b.g, b.b) - .5) * .10 + (vec2(d.g, d.b) - .5) * .012; float t = clamp(-q.y / .42, 0., 1.), rx = .165 * (1. - t * .80) , dd = length(vec2(q.x + .05 * t, q.y > 0. ? q.y : max(0., -q.y - .40) * 2.)) / rx;
      float core = smoothstep(1.35, .35, dd) * (.80 + .4 * a.g) * (.84 + .3 * d.r), halo = smoothstep(3.0, .6, length(q * vec2(1., .8) + vec2(0., .08)) / .16) * smoothstep(.42, .66, b.r * .6 + d.g * .4);
      alb = mix(alb, vec3(.52, .175, .195) * (.85 + .3 * b.g), clamp(core * .80 + halo * .22, 0., .82)); }
    if (st > 23.5) { vec2 e = vec2(.012, 0.); float s = 5.5, h0 = texture2D(uNz, hp * s).b, hx = texture2D(uNz, (hp + e.xy) * s).b, hy = texture2D(uNz, (hp + e.yx) * s).b, k = max(far, .25); vec3 tx = abs(N.y) > .5 ? vec3(1., 0., 0.) : normalize(vec3(N.z, 0., -N.x)), ty = abs(N.y) > .5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); N = normalize(N - (tx * (hx - h0) + ty * (hy - h0)) * 3.2 * k); alb *= mix(1., .62 + .76 * d.g, .75 * k); } }
  alb *= .95 + .10 * n1.b;
  // 窓はへこみ、枠はうき出る。壁は塗りのざらつき
  float solidW = st == 21. || st == 18. ? 0. : 1.; { float hg = -gl * .035; vec3 P1 = dFdx(vW), P2 = dFdy(vW); vec3 r1 = cross(P2, N), r2 = cross(N, P1); float dt = dot(P1, r1); vec3 g = sign(dt) * (dFdx(hg) * r1 + dFdy(hg) * r2); float kx = smoothstep(.5, .1, length(fwidth(p)) * 8.); N = normalize(mix(N, normalize(abs(dt) * N - g), .9 * kx)); }
  vec3 tU = abs(N.y) > .7 ? vec3(1.,0.,0.) : normalize(cross(vec3(0.,1.,0.), N)), tV = cross(N, tU); float rb = st == 13. || st == 23. || st == 24. ? .55 : st == 10. ? .3 : .16; if (gl < .5 && st != 19.) { N = normalize(N + (tU * pl.n.x + tV * pl.n.y) * rb); alb *= mix(vec3(1.), clamp(pl.a, .5, 1.6), solidW * (st == 13. ? .8 : .35)); }
  gRo = st == 10. ? .55 : st == 12. ? .42 : st == 22. || st == 0. ? .45 : .86; gN = N;
  if (age > 0. && abs(N.y) < .5) { float top = smoothstep(H - 2.2, H, p.y), dr = smoothstep(.50, .78, streak); alb *= 1. - age * dr * (.06 + .15 * top) * vec3(.8,.95,1.15); alb = mix(alb, alb * vec3(.90,.83,.70), age * .5 * smoothstep(.46, .72, n1.g)); alb = mix(alb, vec3(.24,.23,.18), age * .26 * smoothstep(1.1, 0., p.y + (n2.g - .5) * 1.1)); alb *= 1. - age * .16 * smoothstep(.992, 1., 1. - abs(n1.r - n2.r * .35 - .33) * 1.2) * far; }
  if (abs(N.y) < .5) ao *= .70 + .30 * smoothstep(-.5, 3.2, p.y);
  vec3 c = stLit(alb, N, vW, ao); if (gl > .001) { float sh = gSh; vec3 g = glass(inn * (stAmb(N) * .55 + SUNC * .20 * sh * max(dot(N, uSun), 0.)), 1.); float rs = pow(max(dot(reflect(-V, N), uSun), 0.), 900.); g += uSunCol * rs * sh * 1.2; if (st == 14.) g = g * vec3(.55,.78,.72); c = mix(c, g, clamp(gl, 0., 1.)); } c += em * envD(vec3(0.,1.,0.)) * 2.2;
  gl_FragColor = vec4(stFog(c, vW), 1.);`;
