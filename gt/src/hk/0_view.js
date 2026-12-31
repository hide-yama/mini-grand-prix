// ---------------- 空・光・映像 ----------------
const VW = {r: null, sky: null, p: -1, day: .15, cam: null, dl: 0,
  // 5月の新所沢、午後3時15分（高さ42度・西南西）から5時（高さ19度・西）まで
  at(p) { return {el: 42 - 23 * p, az: 153 + 27 * p, cov: this.cov ?? .20, high: .5, mie: 1.5 + .9 * p, n: 0}; },
  async boot(cv, base) { const r = this.r = new GRenderer(cv), R = r.R; await loadArrays(base, R); flatTerrain(R); GU.uCloudShAmt.value = .25; GU.uAmbT.value.set(1.20, 1.02, .80); GU.uAmb.value = 1.25; GU.uFogD.value.set(.00016, 0, 40, 0); GU.uCasc.value.set(14, 62, 330);
    const s = this.sky = new GSky(R); s.prep(p => this.at(p), 20); s.flow(.15, 1, {update() {}}); this.sp = .15;
    Object.assign(r.o, {mb: .5, sat: 1.04, con: 1.0, vig: .22, grain: .010, ev: .05, bloom: .05, flare: .8, exmin: .02, exmax: .9, shaft: .0006}); return r; },
  // 光は、時計（G.clock）か、散歩の時間に合わせて、ゆっくり夕方へ
  light(p, all) { const R = this.r; if (all || Math.abs(p - this.sp) > .06) { this.sp = p; this.sky.flow(p, 1, {update() {}}); R.cut = true; } else { this.sp = p; this.sky.flow(p, 0, {update() {}}); } const c = GU.uSunCol.value; c.x *= 1.05; c.z *= .90; const s = GU.uSunDir.value; uUi.value = (c.y * s.y / Math.PI + .25 * c.y / Math.PI) * .95; },
  size(W, H, k) { const dp = devicePixelRatio || 1, e = v => Math.round(v / 2) * 2, r = this.r; if (QT.mobile) { const o = Math.min(dp, 2) * Math.min(1, 1500 / (Math.max(W, H) * Math.min(dp, 2))), i = .58 * k; r.size(e(W * o * i), e(H * o * i), e(W * o), e(H * o)); } else { const o = Math.min(dp, 2) * k * Math.min(1, 2100 / (Math.max(W, H) * Math.min(dp, 2))); r.size(e(W * o), e(H * o)); } },
  draw(scene, cam, dt) { const c = this.lp || (this.lp = new THREE.Vector3(1e9)), d = c.distanceTo(cam.position); if (d > 3.5) this.r.cut = true; c.copy(cam.position); GU.uTime.value = G.t; if (scene.children.length !== this.nc) { this.nc = scene.children.length; this.r.casters = []; } kids.forEach((k, i) => { k.updateMatrixWorld(); this.r.idM[i + 1].copy(k.matrixWorld); }); if (GUEST.o) { GUEST.o.updateMatrixWorld(); this.r.idM[3].copy(GUEST.o.matrixWorld); } this.r.render(scene, cam, Math.max(dt, .001)); }};
