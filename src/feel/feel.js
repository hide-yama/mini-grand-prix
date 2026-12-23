// ===== 手ざわり（ジャンプ技・3段階ドリフト・速さのカメラ・ぶつかった手ごたえ）。COURSE_PAR にあるコースだけ =====
// 直すときは src/feel/feel.js を直して python3 src/feel/inject.py（index.html の FEEL-BEGIN〜END に入る）
const FEEL = {stop: 0, kick: 0, kv: 0, roll: 0, back: 0, told: 0, slow: 1,
  LV: [1.1, 2.2, 3.6],              // ドリフトのたまり：青・オレンジ・紫
  DASH: [.8, 1.4, 2.2],             // 放したときのダッシュの長さ（秒）
  COL: [[1, .9, .6], [.35, .7, 1], [1, .55, .12], [.78, .35, 1]], CSS: ['#9aa', '#4fb5ff', '#ff9f1c', '#b85cff']};
function feelOn() { return !!(COURSE && COURSE.par); }
function driftLv(q) { return q > FEEL.LV[2] && feelOn() ? 3 : q > FEEL.LV[1] ? 2 : q > FEEL.LV[0] ? 1 : 0; }
function feelStop(sec) { if (feelOn() && mode !== 'vs') FEEL.stop = Math.max(FEEL.stop, sec); }   // ほんの一瞬だけ時間を遅くして、当たった感じを出す（対戦ではずれるので使わない）
function feelDt(dt) { if (FEEL.stop > 0) { FEEL.stop -= dt; return dt * .12; } return dt; }
function feelPop(txt, col) {   // 画面の下寄りに出る短い文字（お知らせの列には並ばない）
  const e = $('feelPop'); if (!e) return; e.textContent = txt; e.style.color = col || '#fff'; e.classList.remove('fpgo'); void e.offsetWidth; e.classList.add('fpgo');
}
function airLeft(c) {   // あと何秒で着地するか
  if (c.pj) return Math.max(0, c.pj.T - c.pj.t);   // 樋のふちから飛んだとき
  for (let t = .05; t < 2; t += .05) { const i = (c.idx + Math.round(c.v * t / SEG)) % N; if (c.pos.y + c.vy * t - 14 * t * t <= P[i].y + (RAMP[i] || 0)) return t; }
  return 2;
}
const TRICKS = {back: '宙返り', rollL: '左ひねり', rollR: '右ひねり', spin: '一回転'};
function trickStart(c, steer) {
  const left = airLeft(c); if (left < .3) return false;
  const k = steer > .3 ? 'rollL' : steer < -.3 ? 'rollR' : (c.trN || 0) % 2 ? 'spin' : 'back';
  c.trN = (c.trN || 0) + 1; c.trick = {k, t: 0, dur: Math.min(.62, left - .04)}; c.trCount = (c.trCount || 0) + 1;
  if (c === player) { audio.beep(620, .09, 'triangle', .12); setTimeout(() => audio.beep(930, .12, 'triangle', .12), 70); gpVibrate(.3, 60); }
  return true;
}
function feelTick(c, inp, dt) {   // physics のはじめに毎回
  const press = !!inp.drift && !c.drPrev; c.drPrev = !!inp.drift;
  if (c.hop > 0) c.hop = Math.max(0, c.hop - dt);
  c.trBuf = press ? .2 : Math.max(0, (c.trBuf || 0) - dt);   // 飛ぶ直前に押しても技になる
  if (c.spin > 0) { c.trick = null; c.trCount = 0; }
  if (c.air) {
    c.airT = (c.airT || 0) + dt;
    if (!c.spec.player && !c.trCount && c.airT < .1 && Math.random() < dt * 5) trickStart(c, Math.random() * 2 - 1);   // ライバルもときどき技を決める
    if (c.spec.player && c.trBuf > 0 && !c.trick && !(c.spin > 0) && trickStart(c, inp.steer)) c.trBuf = 0;
    if (c.trick) { c.trick.t += dt; if (c.trick.t >= c.trick.dur) { c.trick = null; } }
  } else {
    if (c.airT > 0) {   // 着地
      if (c.trCount) {
        const n = c.trCount; c.boost = Math.max(c.boost, c.spec.player ? (n > 1 ? 1.7 : 1.1) : .6);
        for (let q = 0; q < 26; q++) { const a = q / 26 * 6.283; sparks.emit(c.pos.x, c.pos.y + .3, c.pos.z, Math.cos(a) * 7, 1.5 + Math.random() * 2, Math.sin(a) * 7, .45, 1, .8, .3); }
        if (c === player) { feelPop(n > 1 ? n + '連続トリック！' : TRICKS[c.trLast] + ' 成功！', '#ffd84a'); audio.beep(520, .35, 'sawtooth', .13); gpVibrate(.8, 140); feelStop(.05); }
      }
      if (c === player) FEEL.kv -= Math.min(5, 1.2 + c.airT * 3.5);
      c.airT = 0; c.trCount = 0; c.trick = null;
    }
    if (press && !c.drifting && c.v > 8 && !(c.spin > 0)) { c.hop = .24; if (c === player) audio.beep(190, .05, 'sine', .1); }
  }
  if (c.trick) c.trLast = c.trick.k;
  if (c === player) {   // ボタンを光らせて「いま押すと技」を教える
    const cue = c.air && !c.trick && c.airT < .5 && airLeft(c) > .3; if (cue !== FEEL.cue) { FEEL.cue = cue; const b = document.querySelector('.btn.Y'); if (b) { b.classList.toggle('cue', cue); b.innerHTML = cue ? '技！' : 'ドリ<br>フト'; } }
    if (cue && FEEL.told < 2 && c.airT < .06) { FEEL.told++; toast(isTouch ? '空中で「技！」を押そう' : '空中でドリフトボタン → 技、着地でダッシュ'); }
  }
}
function feelReset() {
  FEEL.stop = FEEL.kick = FEEL.kv = FEEL.roll = FEEL.back = 0; FEEL.cue = null; const b = document.querySelector('.btn.Y'); if (b) { b.classList.remove('cue'); b.innerHTML = 'ドリ<br>フト'; }
  for (const c of cars) { c.trick = null; c.trCount = 0; c.airT = 0; c.hop = 0; c.trBuf = 0; c.drPrev = false; c.lvPrev = 0; }
}
function driftLvUp(c) {   // たまりの段が上がった瞬間：色つきの火花・音・振動
  const L = driftLv(c.driftCharge); if (L > (c.lvPrev || 0) && c.drifting) {
    const k = FEEL.COL[L]; for (let q = 0; q < 14 + L * 6; q++) sparks.emit(c.pos.x, c.pos.y + .25, c.pos.z, (Math.random() - .5) * 9, 1.5 + Math.random() * 3.5, (Math.random() - .5) * 9, .4, k[0], k[1], k[2]);
    if (c === player) { audio.beep([0, 520, 700, 940][L], .14, 'triangle', .13); gpVibrate(.25 * L, 70); }
  }
  c.lvPrev = c.drifting ? L : 0;
}
let UNDER_MAT = null;
function underBody(c) {   // 技のときだけ見える車の裏側（床・マフラー・足まわり）
  const M = UNDER_MAT = UNDER_MAT || {fl: new T.MeshLambertMaterial({color: 0x3a3d42}), dk: new T.MeshLambertMaterial({color: 0x17181b}), ag: new T.MeshStandardMaterial({color: 0xc4c8cc, roughness: .35, metalness: .6}), ru: new T.MeshLambertMaterial({color: 0x6d5f54})};
  const q = c.g.quaternion.clone(), p0 = c.g.position.clone(); c.g.quaternion.identity(); c.g.position.set(0, 0, 0); c.g.updateMatrixWorld(true);
  const B = new T.Box3().setFromObject(c.model), W = Math.min(2.4, B.max.x - B.min.x), L = Math.min(11, B.max.z - B.min.z), zc = (B.max.z + B.min.z) / 2; c.g.quaternion.copy(q); c.g.position.copy(p0); c.g.updateMatrixWorld(true);
  const g = new T.Group(), y = .15, add = (geo, m, x, yy, z, rx, rz) => { const o = new T.Mesh(geo, m); o.position.set(x, yy, z); o.rotation.set(rx || 0, 0, rz || 0); g.add(o); };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, l) => new T.CylinderGeometry(r, r, l, 10), H = Math.PI / 2;
  add(box(W * .62, .05, L * .8), M.fl, 0, y, zc); add(box(W * .16, .05, L * .5), M.dk, 0, y - .03, zc);           // 床とセンタートンネル
  for (const s of [-1, 1]) { add(box(.07, .06, L * .46), M.dk, s * W * .29, y - .03, zc); add(box(W * .24, .06, .1), M.dk, s * W * .27, y - .05, zc - L * .31); add(box(W * .24, .06, .1), M.dk, s * W * .27, y - .05, zc + L * .31); }
  add(box(W * .5, .07, L * .15), M.dk, 0, y - .05, zc - L * .32); add(cyl(.09, .3), M.ag, W * .1, y - .07, zc - L * .3, 0, H);   // エンジンの下・オイルパン
  add(cyl(.035, L * .56), M.ag, W * .06, y - .07, zc + L * .03, H); add(cyl(.075, .42), M.ag, W * .06, y - .08, zc - L * .06, H);   // マフラーの管・触媒
  add(cyl(.1, W * .4), M.ag, -W * .02, y - .06, zc + L * .41, 0, H); add(cyl(.045, W * .56), M.dk, 0, y - .03, zc + L * .3, 0, H);   // 消音器・後ろの軸
  add(box(W * .42, .09, L * .12), M.ru, 0, y - .04, zc + L * .2);                                                  // 燃料タンク
  c.g.add(g); return g;
}
const _fq = new T.Quaternion(), _fv = new T.Vector3(), _fe = new T.Euler();
function feelPose(c) {   // 技の回転（車の中心を軸に回す）と、ドリフトの入りのぴょん
  if (c.hop > 0) c.g.position.y += Math.sin((1 - c.hop / .24) * Math.PI) * .34;
  const K = c.trick; c.blob.visible = !K; if (c.under) c.under.visible = !!K; if (!K) return;
  if (!c.under && !c.bike) c.under = underBody(c); if (c.under) c.under.visible = true;
  const u = Math.min(1, K.t / K.dur), e = u * u * (3 - 2 * u), a = e * Math.PI * 2;
  if (K.k === 'back') _fe.set(a, 0, 0); else if (K.k === 'spin') _fe.set(0, a, 0); else _fe.set(0, 0, K.k === 'rollL' ? a : -a);
  _fq.setFromEuler(_fe); c.g.quaternion.multiply(_fq);
  _fv.set(0, .7, 0).applyQuaternion(c.g.quaternion); c.g.position.x -= _fv.x; c.g.position.y += .7 - _fv.y; c.g.position.z -= _fv.z;
}
function feelCam(c, dt) {   // 速さで視界が広がる・曲がると傾く・着地で沈む
  const h = Math.min(.04, dt); FEEL.kv += (-FEEL.kick * 190 - FEEL.kv * 17) * h; FEEL.kick += FEEL.kv * h;
  const want = c.drifting ? c.driftDir * (.05 + .014 * driftLv(c.driftCharge)) : c.steerVis * Math.min(1, c.v / 30) * .022; FEEL.roll += (want - FEEL.roll) * Math.min(1, dt * 5);
  // 視界が広がるほど車が小さく見えるので、そのぶんカメラを寄せる。技の間はもっと寄って見せる
  FEEL.back += ((c.trick || (c.air && c.trCount) ? .26 : 0) - FEEL.back) * Math.min(1, dt * 7);
  const wide = innerWidth < innerHeight ? 78 : 62, k = Math.max(.6, Math.min(1, Math.tan(wide * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360) * 1.02) - FEEL.back);
  camera.position.x = c.pos.x + (camera.position.x - c.pos.x) * k; camera.position.z = c.pos.z + (camera.position.z - c.pos.z) * k; camera.position.y = c.pos.y + 1 + (camera.position.y - c.pos.y - 1) * (k * .7 + .3);
  camera.position.y += Math.max(-.55, FEEL.kick);
}
function feelFov(c) { return Math.max(0, Math.min(1, (Math.abs(c.v) - 12) / 24)) * 9 + (c.boost > 0 ? 9 : 0) - 3; }
