// 運転席モード: the same stage and the same physics, seen from the driver's seat with a rear-view mirror and two door mirrors
(function () {
const T = window.THREE; if (!T) return;
let R = null, scene = null, built = null, carG = null, main, mR, mL, mRt;
const PAL = [0x2f4f8f, 0x8a2a2a, 0x3a3a3a, 0x9aaab4, 0x7a5a32, 0x5b6c7c, 0xd8d4c8, 0x2d6a4a];
function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({color: c, side: T.DoubleSide}, o || {})); }
function box(w, h, d, m) { return new T.Mesh(new T.BoxGeometry(w, h, d), m); }
// game (x, y) -> world (x, -y); heading th -> rotation.y = th
function place(o, x, y, a) { o.position.x = x; o.position.z = -y; o.rotation.y = a || 0; return o; }
function eyeOf(car) {
  const bus = !!car.big;
  return {x: bus ? car.WB + car.fo - 1.0 : car.WB * .42, y: -(car.W / 2 - (bus ? .55 : .42)), z: bus ? 2.35 : car.id === 'vell' ? 1.45 : car.id === 'van' ? 1.3 : car.id === 'rover' ? 1.02 : 1.15};
}
function build(car, st) {
  scene = new T.Scene(); scene.background = new T.Color(0xa9c8e8);
  scene.add(new T.HemisphereLight(0xffffff, 0x777766, .85)); const d = new T.DirectionalLight(0xffffff, .55); d.position.set(10, 20, 6); scene.add(d);
  const v = st.view, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, sz = Math.max(v.x1 - v.x0, v.y1 - v.y0) + 60;
  const gnd = new T.Mesh(new T.PlaneGeometry(sz, sz), mat(0x5d6166)); gnd.rotation.x = -Math.PI / 2; place(gnd, cx, cy); gnd.rotation.x = -Math.PI / 2; scene.add(gnd);
  // painted lines and the goal
  for (const [a, b, c, e] of st.lines) {
    const L = Math.hypot(c - a, e - b), m = box(L, .01, .12, mat(0xf2f2f2)); place(m, (a + c) / 2, (b + e) / 2, Math.atan2(e - b, c - a)); m.position.y = .006; scene.add(m);
  }
  const gl = st.goal, gm = box(gl.w, .01, gl.h, mat(0x50dc78, {transparent: true, opacity: .35})); place(gm, gl.x, gl.y, gl.a); gm.position.y = .008; scene.add(gm);
  // obstacles
  st.obs.forEach((o, i) => {
    let m;
    if (o.r) { m = new T.Mesh(new T.CylinderGeometry(o.r, o.r * 1.1, 8, 14), mat(0x9a9a9a)); place(m, o.x, o.y); m.position.y = 4; scene.add(m); return; }
    if (o.kind === 'car') {
      const g = new T.Group(), col = PAL[i % PAL.length], big = o.w > 8;
      const lo = box(o.w, big ? 2.6 : .75, o.h, mat(big ? 0xd8dde0 : col)); lo.position.y = big ? 1.65 : .55; g.add(lo);
      if (!big) { const up = box(o.w * .5, .55, o.h * .86, mat(0x22282e)); up.position.set(-o.w * .05, 1.2, 0); g.add(up); }
      place(g, o.x, o.y, o.a); scene.add(g); return;
    }
    const H = {kerb: .16, shop: 3.2, pump: 1.5, pillar: 2.8, wall: 1.1}[o.kind] ?? 1.1;
    const C = o.col ? new T.Color(o.col) : {kerb: 0xb9b5aa, shop: 0x3d6fb0, pump: 0xe4e0d6, pillar: 0xcfcabc, wall: 0x9b978c}[o.kind] ?? 0x9b978c;
    m = box(o.w, H, o.h, mat(C)); place(m, o.x, o.y, o.a); m.position.y = H / 2; scene.add(m);
    if (o.kind === 'pump') for (const dx of [-.28, .28]) { const p = box(.6, 1.9, .5, mat(0xd8261e)); place(p, o.x + dx * o.w, o.y); p.position.y = .95; scene.add(p); }
  });
  // the player's car: body (only the mirror cameras see it, layer 1) + hood and dashboard (the driver sees them)
  carG = new T.Group(); const bodyC = new T.Color(car.body);
  const len = car.L, cxl = (car.WB + car.fo - car.ro) / 2, hb = car.big ? 2.9 : car.id === 'vell' ? 1.6 : 1.05;
  const body = box(len, hb, car.W, mat(bodyC)); body.position.set(cxl, hb / 2 + .2, 0); body.layers.set(1); carG.add(body);
  const E = eyeOf(car);
  if (!car.big) {
    const hoodL = car.WB + car.fo - (E.x + .75), hood = box(hoodL, .12, car.W - .08, mat(bodyC));
    hood.position.set(E.x + .75 + hoodL / 2, E.z - .42, 0); carG.add(hood);
    if (car.id === 'picc') { for (const s of [-.16, .16]) { const st2 = box(hoodL, .125, .05, mat(0xffffff)); st2.position.set(E.x + .75 + hoodL / 2, E.z - .415, s); carG.add(st2); } }
  }
  const dash = box(.5, .35, car.W - .1, mat(0x1b1d20)); dash.position.set(E.x + .62, E.z - .5, 0); carG.add(dash);
  const pil = mat(0x1b1d20); for (const s of [1, -1]) { const p = box(.08, .9, .08, pil); p.position.set(E.x + .78, E.z + .05, s * (car.W / 2 - .06)); p.rotation.z = .55; carG.add(p); }
  scene.add(carG);
  built = {car, st, E};
}
function setFlip(cam) { cam.updateProjectionMatrix(); cam.projectionMatrix.elements[0] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
function camAt(cam, p, local, dirLocal, pitch) {
  const c = Math.cos(p.th), s = Math.sin(p.th);
  const wx = p.x + local.x * c - local.y * s, wy = p.y + local.x * s + local.y * c;
  const dx = dirLocal[0] * c - dirLocal[1] * s, dy = dirLocal[0] * s + dirLocal[1] * c;
  cam.position.set(wx, local.z, -wy); cam.lookAt(wx + dx, local.z + pitch, -(wy + dy));
}
function render(S) {
  const cv = document.getElementById('cv3'), base = document.getElementById('cv');
  if (!R) {
    R = new T.WebGLRenderer({canvas: cv, antialias: true}); R.autoClear = false;
    main = new T.PerspectiveCamera(72, 1, .05, 400);
    mR = new T.PerspectiveCamera(24, 3.4, .05, 400); mL = new T.PerspectiveCamera(30, 1.35, .05, 400); mRt = new T.PerspectiveCamera(30, 1.35, .05, 400);
    for (const c of [mL, mRt]) c.layers.enable(1);   // door mirrors show the car's own flank; the rear-view mirror looks through the rear window
  }
  const r = base.getBoundingClientRect(); cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width), H = Math.round(r.height);
  if (cv.width !== W * dpr || cv.height !== H * dpr) { R.setPixelRatio(dpr); R.setSize(W, H, false); }
  if (!built || built.st !== S.st || built.car !== S.car) build(S.car, S.st);
  const car = S.car, p = S.pose, E = built.E;
  place(carG, p.x, p.y, p.th);
  const vp = (x, y, w, h) => { R.setViewport(x, H - y - h, w, h); R.setScissor(x, H - y - h, w, h); R.setScissorTest(true); };
  // windscreen view
  main.aspect = W / H; main.fov = W / H > 1.2 ? 62 : 82; main.updateProjectionMatrix();
  camAt(main, p, E, [1, 0], -.16);
  R.setClearColor(0x000000); vp(0, 0, W, H); R.clear(); R.render(scene, main);
  // rear-view mirror (top centre)
  const rw = Math.min(W * .36, 300), rh = rw / 3.4, rx = (W - rw) / 2 - W * .04, ry = 8;
  vp(rx - 4, ry - 4, rw + 8, rh + 8); R.setClearColor(0x111111); R.clear();
  vp(rx, ry, rw, rh); R.clear(); mR.aspect = rw / rh; camAt(mR, p, {x: E.x + .5, y: 0, z: E.z + .12}, [-1, 0], -.02); setFlip(mR);
  R.render(scene, mR);
  // door mirrors (left and right)
  const dw = Math.min(W * .22, 190), dh = dw / 1.35, dy = H * .42;
  const mz = car.big ? 2.0 : car.id === 'vell' ? 1.2 : car.id === 'van' ? 1.12 : .95, mx = car.big ? car.WB + car.fo - .3 : E.x + .55;
  [[mL, 6, car.W / 2 + .12, .22], [mRt, W - dw - 6, -(car.W / 2 + .12), -.22]].forEach(([cam, x, ly, out]) => {
    vp(x - 4, dy - 4, dw + 8, dh + 8); R.setClearColor(0x111111); R.clear();
    vp(x, dy, dw, dh); R.clear(); cam.aspect = dw / dh;
    camAt(cam, p, {x: mx, y: ly, z: mz}, [-1, out], -.16); setFlip(cam); R.render(scene, cam);
  });
  R.setScissorTest(false);
}
window.PARK3D = {render, reset() { built = null; }};
})();
