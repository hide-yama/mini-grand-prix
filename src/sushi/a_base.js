// ================= 🍣 回転寿司（厨房のまきす → お店のレーン → 特急レーン → テーブル → 寿司桶でゴール。景色はすべてここで組み立てる） =================
// 直すときは src/sushi/*.js を直して python3 src/sushi/inject.py（index.html の SUSHI-BEGIN〜END に入る）
// 縮尺：車 4m ＝ 3cm のミニカー。1cm ＝ 1.33m。お店の天井まで約 345m。
var SUSHI = null;
const SU = {sun: new T.Vector3(.30, .87, .39).normalize(), U: null, CEIL: 345, WALLZ: 46, ROOM: [-430, 430, -610, 430], OKE: [252, -313, 84, 100], KC: [2.55, 2.5, 2.35], TB: 95.7};
// ---------------- 共通の光（天井の照明・映りこみ・影） ----------------
SU.GL = `
uniform vec3 uSun; uniform float uTime, uBelt; uniform sampler2D uNz, uSh, uPool; uniform mat4 uShM; uniform vec4 uCars[8]; uniform vec4 uDsh[10];
float suUn(vec4 c){ return dot(c, vec4(1., 1./255., 1./65025., 1./16581375.)); }
float suH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float suShadow(vec3 w, float bias){
  vec3 q = (uShM * vec4(w, 1.)).xyz * .5 + .5; if (q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998) return 1.;
  float a = suH(gl_FragCoord.xy) * 6.283, s = 0.; vec2 d = vec2(cos(a), sin(a)) * SHR;
  s += step(q.z - bias, suUn(texture2D(uSh, q.xy + d))); s += step(q.z - bias, suUn(texture2D(uSh, q.xy - d)));
  d = vec2(-d.y, d.x) * .55; s += step(q.z - bias, suUn(texture2D(uSh, q.xy + d))); s += step(q.z - bias, suUn(texture2D(uSh, q.xy - d)));
  return s * .25;
}
float suCar(vec3 w){   // 車とお皿の影
  float k = 1.; for (int i = 0; i < 8; i++) { vec4 c = uCars[i]; vec3 d = w - c.xyz; if (dot(d, d) > 60.) continue; float up = max(-d.y + .6, 0.) / uSun.y; vec2 g = d.xz + uSun.xz * up;
    float cs = cos(c.w), sn = sin(c.w); vec2 l = vec2(g.x * cs - g.y * sn, g.x * sn + g.y * cs); vec2 e = abs(l) - vec2(.62, 1.55); float r = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    k *= mix(.28, 1., smoothstep(-.35, .55, r)); } return k;
}
float suDish(vec3 w){ float k = 1.; for (int i = 0; i < 10; i++) { vec4 c = uDsh[i]; vec2 d = w.xz - c.xz + uSun.xz * 1.1; if (abs(w.y - c.y) > 3.) continue; k *= mix(.30, 1., smoothstep(c.w * .62, c.w * 1.10, length(d))); } return k; }
float suKit(vec3 w){ return smoothstep(40., 52., w.z); }   // 厨房は白い光、お店はあたたかい光
vec3 suKey(vec3 w){ float p = texture2D(uPool, (w.xz - vec2(-430., -610.)) / vec2(860., 1040.)).r * 2.; return mix(vec3(2.75, 2.22, 1.58) * p, vec3(1.72, 1.68, 1.56), suKit(w)); }
vec3 suAmb(vec3 n, vec3 w){ float h = n.y * .5 + .5; return mix(mix(vec3(.30,.175,.092), vec3(.50,.40,.30), h), mix(vec3(.20,.18,.15), vec3(.36,.40,.44), h), suKit(w)); }
vec3 suCeil(vec2 p, float e, float kit){   // 天井：格子と、四角い照明
  vec2 c = vec2(120., 104.), q = (fract(p / c + .5) - .5) * c; vec2 a = abs(q) - vec2(30., 15.); float pan = 1. - smoothstep(-e, e, max(a.x, a.y));
  vec2 b = abs(fract(p / vec2(20., 104.)) - .5); float bar = smoothstep(.36, .40, b.x); vec3 wd = mix(vec3(.070,.042,.024), vec3(.155,.095,.052), bar) * (.8 + .4 * texture2D(uNz, p * .004).g);
  wd = mix(wd, vec3(.27,.29,.31), kit); return wd + pan * mix(vec3(5.4, 4.3, 2.9), vec3(5.0, 5.1, 5.1), kit);
}
vec3 suPan(vec2 p, float e, float kit){   // 映りこみ用：やわらかい大きな照明だけ
  vec2 c = vec2(250., 220.), q = (fract(p / c + .5) - .5) * c; vec2 a = abs(q) - vec2(56., 34.); float pan = 1. - smoothstep(-e, e, max(a.x, a.y)); return mix(vec3(.13,.080,.045), vec3(.27,.29,.31), kit) + pan * mix(vec3(3.6, 2.8, 1.9), vec3(2.6, 2.7, 2.7), kit); }
vec3 suEnv(vec3 R, vec3 w, float e){   // 映りこみ：実際の天井の照明の場所に合わせる
  float kit = suKit(w); vec3 wall = mix(vec3(.36,.22,.12), vec3(.44,.47,.49), kit) * (.75 + .5 * smoothstep(-.1, .5, R.y)); wall += mix(vec3(1.5,.55,.18), vec3(.3), kit) * smoothstep(.09, .0, abs(R.y - .20)) * smoothstep(.55, .9, sin(atan(R.z, R.x) * 22.)) ;
  vec3 dn = mix(vec3(.20,.115,.060), vec3(.34,.32,.28), kit); if (R.y < .02) return mix(wall, dn, smoothstep(.02, -.25, R.y));
  vec2 p = w.xz + R.xz * (${SU.CEIL.toFixed(1)} - w.y) / max(R.y, .03); e += min(length(fwidth(p)), 60.); return mix(wall, suPan(p, e, kit), smoothstep(.22, .72, R.y));
}
vec3 suFog(vec3 c, vec3 w){ float L = length(w - cameraPosition), k = suKit(cameraPosition); float f = 1. - exp(-pow(L * .00080, 1.5)); return mix(c, mix(vec3(.46,.29,.165), vec3(.42,.45,.46), k), clamp(f, 0., .85)); }
// alb 色、N 向き、F0 映りこみの強さ、gl つや（0〜1）、sh 影
vec3 suLit(vec3 alb, vec3 N, vec3 V, vec3 w, float F0, float gl, float sh){
  float d = max(dot(N, uSun), 0.); vec3 K = suKey(w); vec3 c = alb * (K * d * sh * .62 + suAmb(N, w)); float F = F0 + (1. - F0) * pow(1. - max(dot(N, V), 0.), 5.) * gl; vec3 R = reflect(-V, N);
  c += suEnv(R, w, mix(44., 9., gl)) * F * mix(.35, 1., gl) * (.45 + .55 * sh); vec3 H = normalize(V + uSun); c += K * pow(max(dot(N, H), 0.), mix(14., 260., gl * gl)) * mix(.03, 1.1, gl * gl) * sh * step(.02, F0); return c;
}
`;
SU.OUT = `
gl_FragColor.rgb *= .86;
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
SU.VS = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vW, vN; varying vec4 vA, vI;
attribute vec4 aA;
#ifdef INSTA
attribute vec4 aI;
#endif
void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_SKINNING
    mat4 bX = getBoneMatrix(skinIndex.x), bY = getBoneMatrix(skinIndex.y), bZ = getBoneMatrix(skinIndex.z), bW = getBoneMatrix(skinIndex.w); mat4 sm = bindMatrixInverse * (skinWeight.x * bX + skinWeight.y * bY + skinWeight.z * bZ + skinWeight.w * bW) * bindMatrix; p = sm * p; n = mat3(sm) * n;
  #endif
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; mat3 im = mat3(instanceMatrix); n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));
  #endif
  vI = vec4(0.);
  #ifdef INSTA
    vI = aI;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vA = aA; gl_Position = projectionMatrix * viewMatrix * w; }`;
SU.FH = 'varying vec3 vW, vN; varying vec4 vA, vI;\n';
SU.mat = (body, o, un) => { o = o || {}; const def = o.inst ? {INSTA: 1} : {}; const q = Object.assign({}, o); delete q.inst; return new T.ShaderMaterial(Object.assign({defines: def, uniforms: un ? Object.assign({}, SU.U, un) : SU.U, vertexShader: o.vs || SU.VS, fragmentShader: '#define SHR ' + SU.shr + '\n' + SU.FH + SU.GL + (o.pre || '') + 'void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); ' + (o.side === T.DoubleSide ? 'if (dot(N, V) < 0.) N = -N; ' : '') + body + SU.OUT, extensions: {derivatives: true}}, (delete q.vs, delete q.pre, q))); };
// ふつうの物：色・つや・色の足し算（s に GLSL を足せる）
SU.lam = (col, gl, s, o, un) => SU.mat(`vec3 alb = vec3(${col}); float gl = ${(+gl).toFixed(2)}, F0 = .04; ${s || ''} float sh = suShadow(vW + N * 1.3, .0016); vec3 c = suLit(alb, N, V, vW, F0, gl, sh); gl_FragColor = vec4(suFog(c, vW), 1.);`, o, un);
SU.aA = (g, uv) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), u = g.attributes.uv; if (u) for (let i = 0; i < n; i++) { a[i * 4] = u.getX(i); a[i * 4 + 1] = u.getY(i); } g.setAttribute('aA', new T.BufferAttribute(a, 4)); return g; };
SU.woodF = (dir, plank, lo, hi, gl, sc) => SU.mat(`vec3 nn = abs(N); vec2 q = nn.y > .6 ? vW.xz : nn.x > nn.z ? vW.zy : vW.xy; ${dir ? 'q = q.yx;' : ''} q *= ${(sc || 1).toFixed(2)}; float pl = ${plank ? 'floor(q.y / ' + plank.toFixed(1) + ')' : '0.'}, r = suH(vec2(pl, 3.)); q.x += r * 311.; float g1 = texture2D(uNz, vec2(q.x * .0016 + r * 7., q.y * .022)).r, g2 = texture2D(uNz, vec2(q.x * .010 + r * 3., q.y * .31)).b, ring = .5 + .5 * sin((g1 * 11. + q.y * .05) * 6.283); vec3 alb = mix(vec3(${lo}), vec3(${hi}), g1 * .35 + ring * .30 + r * .30) * (.74 + .46 * g2); ${plank ? 'float gp = smoothstep(0., .02, abs(fract(q.y / ' + plank.toFixed(1) + ' + .5) - .5)); alb *= mix(.25, 1., gp);' : ''} float gl = ${gl.toFixed(2)};
  float sh = suShadow(vW + N * 1.4, .0016) * (N.y > .7 ? suCar(vW) * suDish(vW) : 1.); N = normalize(N + (vec3(g2, .5, texture2D(uNz, q * .05).g) - .5) * .05); vec3 c = suLit(alb, N, V, vW, .04, gl, sh); gl_FragColor = vec4(suFog(c, vW), 1.);`, {side: T.DoubleSide});
SU.canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; SU.dispose.push(t); return t; };
SU.tex = (t, s, o) => SU.mat(`vec4 tx = texture2D(uTx, vA.xy); vec3 alb = tx.rgb; ${s || ''} float sh = suShadow(vW + N * 1.3, .0016); vec3 c = suLit(alb, N, V, vW, .03, .15, mix(sh, 1., .3)); gl_FragColor = vec4(suFog(c, vW), 1.);`, Object.assign({pre: 'uniform sampler2D uTx; '}, o || {}), {uTx: {value: t}});
SU.JP = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'; SU.JG = '"Hiragino Sans","Noto Sans CJK JP",sans-serif';
SU.glow = (col, k, o) => SU.mat(`float r = max(dot(N, V), 0.); vec3 c = vec3(${col}) * ${k.toFixed(2)} * (.55 + .45 * r); gl_FragColor = vec4(suFog(c, vW), 1.);`, o);

function suPool(lamps) {   // 上から見た明るさの地図（つり下げ照明の明るい輪）
  const w = 172, h = 208, d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = -430 + (i + .5) / w * 860, z = -610 + (j + .5) / h * 1040; let s = .46; for (const [lx, lz, r, k] of lamps) { const q = ((x - lx) ** 2 + (z - lz) ** 2) / (r * r); s += k * Math.exp(-q * 1.6); } d[(j * w + i) * 4] = Math.min(255, Math.max(0, s / 2 * 255 * .9)); d[(j * w + i) * 4 + 3] = 255; }
  const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
// 道にそって断面を押し出す。y0(d) があれば高さを足す
function suSweep(prof, d0, d1, step, vary, yf) { const rows = []; for (let d = d0; d < d1 - .01; d += step) rows.push(d); rows.push(d1); const pos = [], nor = [], aa = [], idx = [], m = prof.length, o = {}; rows.forEach((d, r) => { smAt(d, o); for (const [l, y, nx, ny, s] of prof) { pos.push(o.x + o.sx * l, yf ? yf(o.y + y, l, d) : o.y + y, o.z + o.sz * l); nor.push(o.sx * nx, ny, o.sz * nx); aa.push(s === undefined ? l : s, d, vary || 0, y); } if (r) for (let j = 0; j < m - 1; j++) { const a = (r - 1) * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } }); return smGeo(pos, nor, aa, idx); }
function suBoxGeo(w, h, d, r) {   // 角の丸い箱
  r = Math.min(r, w / 2, h / 2, d / 2); const n = 4, g = new T.BoxGeometry(1, 1, 1, n + 1, n + 1, n + 1), p = g.attributes.position, nn = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(); const mp = (t, L) => { const k = Math.round((t + .5) * (n + 1)); if (k === 0) return -L / 2; if (k === n + 1) return L / 2; const m = (n + 1) / 2; return k < m ? -L / 2 + r * (k / Math.floor(m)) * 1 : L / 2 - r * ((n + 1 - k) / Math.floor(m)); };
  for (let i = 0; i < p.count; i++) { v.set(mp(p.getX(i), w), mp(p.getY(i), h), mp(p.getZ(i), d)); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); v.sub(c); if (v.lengthSq() > 1e-9) { v.normalize(); nn.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); } else v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return SU.aA(g);
}
function suMerge(list) { const pos = [], nor = [], aa = [], idx = [], v = new T.Vector3(), nm = new T.Matrix3(); for (const [g, m] of list) { const p = g.attributes.position, n = g.attributes.normal, a = g.attributes.aA, b = pos.length / 3; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); aa.push(a ? a.getX(i) : 0, a ? a.getY(i) : 0, a ? a.getZ(i) : 0, a ? a.getW(i) : 0); } if (g.index) for (const q of g.index.array) idx.push(q + b); else for (let i = 0; i < p.count; i++) idx.push(i + b); } return smGeo(pos, nor, aa, idx); }
const suM = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
