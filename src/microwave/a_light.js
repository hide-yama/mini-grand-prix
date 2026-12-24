// ================= 🍕 電子レンジ（夜のキッチン。調理台→前に開くドア→まわる皿とピザ→のびるチーズの橋→食パン→フライパンのポップコーン→食卓。景色はすべてここで組み立てる） =================
// 直すときは src/microwave/ の a_light・b_kitchen・c_oven・d_road・e_game .js を直して python3 src/microwave/inject.py（index.html の MICROWAVE-BEGIN〜END に入る）。道の形は path.py → course.txt
// 縮尺：車 4m ＝ 0.75cm の豆つぶカー。1m ＝ 約533。調理台の上が y＝0、食卓が y＝-40。並べる部品（dmInst・dmBoxGeo・dmLathe）はドミノ倒しと同じ物
// しくみ：ドア・皿の回転・チーズののびは、すべて「先頭の車が入った時刻 tIn」「チンの時刻 tOut」から計算する（リプレイでも同じ動きになる）
var MK = {K: new T.Vector3(.26, .84, .48).normalize(), CZ: -98, TY: -40, OM: .16, PX: -600, PZ: 0};
MK.on = () => !!(COURSE && COURSE.stage === 'microwave' && MK.U);
// ---------------- 共通の光：天井の明かり＋影、棚の下の明かり、食卓のペンダント、レンジの中の明かり、ガスの火 ----------------
MK.GL = `
uniform vec3 uK; uniform float uTime, uHeat, uDoor, uFlash; uniform sampler2D uNz, uSh, uTx; uniform mat4 uShM; uniform vec4 uCars[6];
const vec3 KC = vec3(1.42, 1.17, .86), AMB = vec3(1.70, .96, .36);
float kUn(vec4 c){ return dot(c, vec4(1., 1./255., 1./65025., 1./16581375.)); }
float cavOf(vec3 w){ return step(abs(w.x), 107.) * step(18.9, w.y) * step(w.y, 148.) * smoothstep(16., 6., w.z); }
float kSh(vec3 w, vec3 n){
  vec3 q = (uShM * vec4(w + n * 1.3, 1.)).xyz * .5 + .5; vec2 o = min(q.xy, 1. - q.xy); if (min(o.x, o.y) < .002) return 1.; float s = 0., z = q.z - .0009, p = 1. / SHR;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec2 t = (q.xy + (vec2(float(i), float(j)) * 1.3 - .65) * p) * SHR - .5, f = fract(t); t = (floor(t) + .5) * p; f = smoothstep(0., 1., f); s += mix(mix(step(z, kUn(texture2D(uSh, t))), step(z, kUn(texture2D(uSh, t + vec2(p, 0.)))), f.x), mix(step(z, kUn(texture2D(uSh, t + vec2(0., p)))), step(z, kUn(texture2D(uSh, t + p))), f.x), f.y); }
  return s * .25;
}
float kCar(vec3 w){ float k = 1.; for (int i = 0; i < 6; i++) { vec4 c = uCars[i]; vec3 d = w - c.xyz; if (dot(d, d) > 60.) continue; float cs = cos(c.w), sn = sin(c.w); vec2 g = d.xz + uK.xz * max(.5 - d.y, 0.) * .7; vec2 l = vec2(g.x * cs - g.y * sn, g.x * sn + g.y * cs); vec2 e = abs(l) - vec2(.60, 1.5); k = min(k, mix(.25, 1., smoothstep(-.30, .55, length(max(e, 0.)) + abs(d.y) * .22))); } return k; }
vec3 kAmb(vec3 w, vec3 n){   // 直接の光いがい全部
  float cv = cavOf(w); vec3 c = mix(vec3(.21,.15,.105), vec3(.26,.255,.285), n.y * .5 + .5);
  { vec3 d = vec3(w.x, 205., -165.) - w; float r = length(d.yz) + 1.; c += vec3(.72,.62,.47) * max(dot(n, vec3(0., d.y, d.z) / r) * .8 + .2, 0.) * 62. / (r + 30.) * smoothstep(205., 190., w.y); }              // 棚の下の明かり
  { vec3 d = vec3(-190., 190., 510.) - w; float r = length(d) + 1.; c += vec3(1.45,.92,.42) * max(dot(n, d / r) * .85 + .15, 0.) * min(1., 26000. / (r * r)) * smoothstep(190., 170., w.y); }                  // 食卓のペンダント
  { vec3 d = vec3(clamp(w.x, -80., 80.), 60., 8.) - w; float r = length(d) + 1.; c += AMB * uHeat * (1. - uDoor * .72) * max(dot(n, d / r) * .75 + .25, 0.) * smoothstep(4., 30., w.z) * 1500. / (r * r + 1700.); }   // 開いたドアからもれる光
  { vec3 d = w - vec3(-600., 6., 0.); float r = length(d); c += vec3(.10,.30,1.1) * smoothstep(19., 12., w.y) * smoothstep(170., 60., r) * (.9 + .1 * sin(uTime * 23.)) * step(-1., w.y); }                  // ガスの火
  if (cv > 0.) { vec3 L = normalize(vec3(70., 138., -110.) - w); float up = clamp((w.y - 20.) / 60., 0., 1.); vec3 e = smoothstep(vec3(0.), vec3(16., 14., 16.), vec3(107. - abs(w.x), min(w.y - 19., 148. - w.y) + 8., w.z + 207.)); float ao = .45 + .55 * e.x * e.y * e.z; c = mix(c, AMB * uHeat * (.42 + .50 * max(dot(n, L), 0.) + .12 * n.y) * ao * mix(.92, 1.05, up), cv); }
  return c + vec3(1.6,1.3,.8) * uFlash * cv;
}
vec3 kEnv(vec3 w, vec3 d){   // つやに映る物
  if (cavOf(w) > .5) { vec3 b = mix(vec3(-107., 19., -207.), vec3(107., 148., 14.), step(0., d)), t = abs(b - w) / (abs(d) + 1e-4); float k = min(t.x, min(t.y, t.z)); vec3 q = w + d * k; vec3 c = vec3(.80,.52,.24) * mix(.55, 1.1, clamp(q.y / 148., 0., 1.)); if (k == t.y && d.y > 0.) c += vec3(3.2,2.1,1.0) * smoothstep(36., 10., length(q.xz - vec2(70., -110.))); if (k == t.x && d.x > 0.) c += vec3(.9,.55,.2) * smoothstep(38., 30., max(abs(q.z + 98.), abs(q.y - 80.))); if (k == t.z && d.z > 0.) c = mix(vec3(.35,.30,.28), vec3(.10,.07,.05), uDoor); return c * uHeat; }
  float h = d.y; vec3 c = mix(vec3(.30,.22,.16), vec3(.52,.46,.40), smoothstep(-.3, .5, h)); if (d.z < 0.) c = mix(c, vec3(.78,.72,.62), smoothstep(0., -.4, d.z) * smoothstep(-.1, .05, h) * smoothstep(.55, .25, h));
  c += vec3(3.4,2.9,2.2) * smoothstep(.952, .972, dot(d, uK)); vec2 p = d.xz / max(h, .05); c += vec3(1.5,1.3,1.0) * smoothstep(.10, .06, abs(p.y + .9)) * smoothstep(.12, .3, h) * step(d.z, 0.); return c + vec3(.05,.07,.13) * smoothstep(.2, .9, d.z);
}
vec3 kFog(vec3 c, vec3 w){ float L = length(w - cameraPosition); return mix(c, vec3(.20,.150,.115), min(.8, 1. - exp(-pow(L * .00046, 1.5)))); }
vec3 kBump(vec3 N, vec3 w, float h, float k){ k *= smoothstep(150., 25., length(w - cameraPosition)); vec3 dx = dFdx(w), dy = dFdy(w); float a = dFdx(h), b = dFdy(h); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); return normalize(abs(det) * N - k * sign(det) * (a * r1 + b * r2)); }
vec3 kLit(vec3 alb, vec3 N, vec3 w, float gl, float sh){   // gl＝つや 0〜1
  vec3 V = normalize(cameraPosition - w), R = reflect(-V, N); float d = max(dot(N, uK), 0.); vec3 c = alb * (KC * d * sh + kAmb(w, N)); float F = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.); c += kEnv(w, R) * F * gl; c += KC * sh * pow(max(dot(R, uK), 0.), mix(12., 260., gl)) * mix(.02, 1.4, gl * gl) * (1. - cavOf(w)); return c;
}
`;
MK.OUT = '\ngl_FragColor.rgb *= .70;\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
MK.sm = (vs, fs, o) => new T.ShaderMaterial(Object.assign({uniforms: MK.U, vertexShader: vs, fragmentShader: '#define SHR ' + MK.shr + '\n' + MK.GL + fs + MK.OUT, extensions: {derivatives: true}}, o || {}));
MK.depth = vs => new T.ShaderMaterial({side: T.DoubleSide, vertexShader: 'varying float vZ;\n' + vs.replace(/\}\s*$/, ' vZ = gl_Position.z * .5 + .5; }'), fragmentShader: DM.DFS});
MK.FLAT = 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
MK.VS = 'attribute vec4 aA; varying vec3 vW, vN; varying vec4 vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vA = aA; gl_Position = projectionMatrix * viewMatrix * w; }';
MK.H = 'varying vec3 vW, vN; varying vec4 vA;\n';
MK.mat = (fs, o) => MK.sm(MK.VS, MK.H + 'void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN); ' + (o && o.side === T.DoubleSide ? 'if (dot(N, V) < 0.) N = -N; ' : '') + fs, o);
MK.fin = (c, a) => ` gl_FragColor = vec4(kFog(${c}, vW), ${a || '1.'});`;
MK.uni = o => Object.assign({}, MK.U, o);
MK.a4 = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), p = g.attributes.position; for (let k = 0; k < n; k++) a.set(f ? f(p.getX(k), p.getY(k), p.getZ(k), k) : [p.getX(k), p.getY(k), p.getZ(k), 0], k * 4); g.setAttribute('aA', new T.BufferAttribute(a, 4)); return g; };
MK.tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; MK.dispose.push(t); return t; };
const MK_F = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif';
// ---------------- まとめて並べる部品。aS＝半分の大きさ aC＝色と種類 aE＝絵の番号・ばらつき ----------------
MK.PV = kind => `attribute vec3 aS; attribute vec4 aC; attribute float aE; varying vec3 vW, vN, vL, vF, vH; varying vec4 vC; varying float vE;
  void main(){ vec3 h = aS; ${kind === 'box' ? 'float r = min(aC.w > 1.5 && aC.w < 2.5 ? 5. : .8, min(h.x, min(h.y, h.z)) * .45); vec3 l = position * (h - r) + normal * r; vec3 n = normal;' : 'vec3 l = position * h; vec3 n = normalize(normal / h);'}
  vL = l; vF = normal; vH = h; vC = aC; vE = aE; vec4 w = modelMatrix * instanceMatrix * vec4(l, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
MK.PF = `varying vec3 vW, vN, vL, vF, vH; varying vec4 vC; varying float vE;
  void main(){ vec3 N = normalize(vN), F = normalize(vF), V = normalize(cameraPosition - vW), alb = vC.rgb, em = vec3(0.); float k = vC.w, gl = .85;
    if (k < .5) {}                                                                                         // 0 つやのあるプラスチック・ホーロー
    else if (k < 1.5) { vec3 R = reflect(-V, N); float br = texture2D(uNz, vec2(vL.y * .4, vL.x * .01 + vL.z * .01)).b; vec3 c = (kEnv(vW, normalize(R + (br - .5) * .06)) * (.75 + .25 * br) + kAmb(vW, N) * .22) * vC.rgb; c += KC * pow(max(dot(R, uK), 0.), 60.) * .8 * (1. - cavOf(vW)); gl_FragColor = vec4(kFog(c, vW), 1.); gl_FragColor.rgb *= .70; ${'\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n'} return; }   // 1 ステンレス
    else if (k < 2.5) { vec3 w = texture2D(uNz, vL.xy * .16 + vL.z * .13).rgb; alb *= .78 + .4 * w.b; float r = 1. - max(dot(N, V), 0.); alb += alb * r * r * .5; gl = 0.; }   // 2 布・ゴム
    else if (k < 3.5) { vec3 g = vH.x > vH.y && vH.x > vH.z ? vec3(vL.x, vL.y + vL.z, 0.) : vH.y > vH.z ? vec3(vL.y, vL.x + vL.z, 0.) : vec3(vL.z, vL.x + vL.y, 0.); vec2 q = vec2(g.x * .006 + vE * 7.1, g.y * .07 + vE * 3.7); float w = texture2D(uNz, q * .5).r, f = texture2D(uNz, vec2(g.x * .012, g.y * .6) + vE).b; alb *= (.72 + .28 * (.5 + .5 * sin(g.y * .5 + w * 12. + vE * 40.))) * (.80 + .36 * f); gl = .35; }   // 3 木
    else if (k < 4.5) { em = vC.rgb; alb *= .1; }                                                          // 4 光る物
    else if (k < 5.5) { gl = 1.; }                                                                         // 5 陶器
    else if (k < 6.5) {   // 6 ラベルつきの缶・びん・箱
      vec2 u = abs(F.y) > .6 ? vec2(-1.) : abs(vH.x - vH.z) < .01 && abs(F.x * F.z) > .0001 || vE > 99.5 ? vec2(fract(atan(vL.x, vL.z) / 6.2832 * 2. + .5), vL.y / vH.y * .5 + .5) : abs(F.x) > .5 ? vec2(-vL.z * sign(-F.x) / vH.z * .5 + .5, vL.y / vH.y * .5 + .5) : vec2(vL.x * sign(F.z) / vH.x * .5 + .5, vL.y / vH.y * .5 + .5);
      if (u.x >= 0.) { float e = floor(mod(vE + .5, 100.)); vec2 c = vec2(mod(e, 4.), 3. - floor(e / 4. + .01)); alb = texture2D(uTx, (c + clamp(u, .01, .99)) * .25).rgb; } }
    else if (k < 7.5) { float n = texture2D(uNz, vL.xz * .05 + vL.y * .04 + vE).r; alb *= .82 + .32 * n; float f = 1. - max(dot(N, V), 0.); em = alb * f * f * .35; gl = .9; }   // 7 みずみずしい食べ物
    else if (k < 8.5) { alb *= .96 + .06 * texture2D(uNz, vW.xy * .004 + vW.z * .003).g; gl = .03; }       // 8 壁
    else if (k < 9.5) { gl = 1.; em = kEnv(vW, refract(-V, N, .75)) * alb * .5; alb *= .35; }              // 9 色のついたガラス
    else if (k < 10.5) { vec2 q = vec2(vW.x, vW.y - 2.) / vec2(80., 40.); q.x += mod(floor(q.y), 2.) * .5; vec2 f = abs(fract(q) - .5) * vec2(80., 40.); float g = min(40. - f.x, 20. - f.y), j = smoothstep(.5, 1.3, g); float r = fract(sin(dot(floor(q), vec2(12.98, 78.2))) * 43758.5); alb = mix(vec3(.42,.38,.34), vec3(.80,.77,.70) * (.93 + .09 * r), j); N = kBump(N, vW, smoothstep(.4, 3., g), .8); gl = j * .95; }   // 10 タイル
    else if (k < 11.5) { vec3 n = texture2D(uNz, vL.xz * .0016).rgb; float v = abs(n.r - .5 + (n.g - .5) * .5); vec3 s = texture2D(uNz, vL.xz * .09).rgb; alb = mix(vec3(.40,.375,.35), vec3(.62,.59,.54), smoothstep(0., .07, v)) * (.93 + .12 * s.b); alb = mix(alb, vec3(.38,.36,.34), smoothstep(.80, .86, texture2D(uNz, vL.xz * .31).b) * .35); gl = .75; }   // 11 人工大理石
    else if (k < 12.5) { vec2 q = vL.xz / 26., f = fract(q); float a = step(.5, f.x), b = step(.5, f.y); vec3 red = vec3(.62,.035,.03), wh = vec3(.86,.82,.74); alb = mix(wh, red, (a + b) * .5); vec2 t = abs(fract(vL.xz * 1.1) - .5); float L = length(cameraPosition - vW), nr = smoothstep(70., 12., L); alb *= 1. - .30 * nr * smoothstep(.30, .5, max(t.x, t.y)); alb *= .86 + .2 * texture2D(uNz, vL.xz * .006).r; gl = .0; }   // 12 赤いチェックのクロス
    else if (k < 13.5) { float p = floor(vL.z / 70.); vec2 q = vec2(vL.x * .004 + p * .37, vL.z * .03); float w = texture2D(uNz, q).r; alb = vec3(.30,.17,.085) * (.7 + .3 * fract(p * .618)) * (.75 + .5 * w) * mix(.4, 1., smoothstep(0., 1.6, abs(fract(vL.z / 70.) - .5) * -70. + 35.)); gl = .4; }   // 13 床
    else { float u = vL.y / vH.y; alb = mix(vC.rgb, vec3(.95,.93,.88), step(.45, u)); }                       // 14 2色
    float sh = dot(N, uK) > 0. ? kSh(vW, N) : 0.; if (N.y > .5) sh *= kCar(vW); vec3 c = kLit(alb, N, vW, gl, sh) + em; gl_FragColor = vec4(kFog(c, vW), 1.);`;
MK.box = (x, y, z, w, h, d, c, k, o) => { const q = Object.assign({p: [x, y, z], s: [w / 2, h / 2, d / 2], c, k}, o); (MK.P.box).push(q); return q; };   // 真ん中の位置と大きさ
MK.cyl = (x, y, z, r, h, c, k, o) => { const q = Object.assign({p: [x, y, z], s: [r, h / 2, r], c, k}, o); MK.P[r < 2.5 ? 'rod' : 'cyl'].push(q); return q; };
MK.sph = (x, y, z, r, c, k, o) => { const q = Object.assign({p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], c, k}, o); MK.P.sph.push(q); return q; };
MK.lat = (kind, x, y, z, r, h, c, k, o) => { const q = Object.assign({p: [x, y + h / 2, z], s: [r, h / 2, r], c, k}, o); MK.P[kind].push(q); return q; };   // y＝底
MK.newP = () => { MK.P = {box: [], cyl: [], rod: [], sph: [], bottle: [], cap: [], bowl: [], ring: [], cone: []}; };
function mkProps(add, cast) {
  const q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v1 = new T.Vector3(1, 1, 1), p = new T.Vector3(), R = smR(77);
  const G = MK.geo || (MK.geo = {box: () => dmBoxGeo(), cyl: () => dmLathe([[0, -1], [.95, -1], [1, -.96], [1, .96], [.95, 1], [0, 1]], 32), rod: () => dmLathe([[0, -1], [1, -1], [1, 1], [0, 1]], 10), sph: () => new T.SphereGeometry(1, 20, 14), bottle: () => dmLathe([[0, -1], [.92, -1], [1, -.95], [1, .25], [.94, .42], [.62, .62], [.42, .74], [.40, .98], [.36, 1], [0, 1]], 32), cap: () => dmLathe([[0, -1], [1, -1], [1, .1], [.7, .3], [.28, .92], [.2, 1], [0, 1]], 24), bowl: () => dmLathe([[0, -1], [.5, -1], [.56, -.9], [.8, -.3], [.98, .8], [1, 1], [.965, 1], [.93, .8], [.75, -.2], [.5, -.75], [0, -.82]], 48), ring: () => new T.TorusGeometry(1, .16, 7, 30).rotateX(Math.PI / 2), cone: () => dmLathe([[1, -1], [.6, 0], [.25, .6], [0, 1]], 10)});
  for (const kind in G) { const L = MK.P[kind]; if (!L || !L.length) continue; const o = dmInst(G[kind](), MK.sm(MK.PV(kind === 'box' ? 'box' : 'l'), MK.PF), MK.depth(MK.PV(kind === 'box' ? 'box' : 'l')), L, {aS: 3, aC: 4, aE: 1}, (l, j, m, A) => { e.set(l.rx || 0, l.ry || 0, l.rz || 0); q.setFromEuler(e); m.compose(p.set(...l.p), q, v1); A.aS.set(l.s, j * 3); A.aC.set([...l.c, l.k || 0], j * 4); A.aE[j] = l.e ?? R(); }); o.name = 'Mk_' + kind; add(o); if (cast) cast(o); }
  MK.newP();
}
MK.LB = [['#c8101a', 'コーラ', '#ffffff'], ['#d8261c', 'トマト', '#ffe9b0'], ['#f4f1ea', 'しお', '#1d56b8'], ['#2a2420', 'こしょう', '#f3e2b8'], ['#b9241a', '七味', '#ffd54a'], ['#c4141c', 'ケチャップ', '#ffffff'], ['#fbe9a8', 'マヨネーズ', '#c81a1a'], ['#ffffff', '牛乳', '#1f6fd0'], ['#e9d6ae', '小麦粉', '#7a3f16'], ['#f6c21c', 'ポップコーン', '#c4141c'], ['#e79a17', 'はちみつ', '#4a2405'], ['#2f7d3a', 'お茶', '#ffffff'], ['#c9781a', 'カレー粉', '#3d1a05'], ['#586b1c', 'オリーブオイル', '#fff3c0'], ['#f7f3ff', 'さとう', '#c23a86'], ['#5a1210', 'しょうゆ', '#ffe7c0']];
MK.labels = () => MK.tex(1024, 1024, g => { MK.LB.forEach(([bg, t, fg], k) => { const x = k % 4 * 256, y = (k >> 2) * 256; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 256, 256); g.fillStyle = fg; g.globalAlpha = .9; g.fillRect(x, y + 34, 256, 7); g.fillRect(x, y + 214, 256, 7); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = t.length; g.font = '900 ' + Math.min(96, 236 / n) + 'px ' + MK_F; g.save(); g.translate(x + 128, y + 126); g.scale(1, n > 4 ? 1.7 : 1.15); g.fillText(t, 0, 0); g.restore(); if (k === 0) { g.strokeStyle = fg; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y + 196); g.bezierCurveTo(x + 80, y + 160, x + 170, y + 226, x + 256, y + 180); g.stroke(); } if (k === 9) { g.fillStyle = '#c4141c'; for (let j = 0; j < 8; j += 2) g.fillRect(x + j * 32, y + 41, 32, 38); } g.restore(); }); });
