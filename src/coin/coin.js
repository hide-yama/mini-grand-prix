// ===== コインと、しぼったアイテム（2個持ち・前後の投げ分け）。feelOn() のコースだけ =====
// 直すときは src/coin/coin.js を直して python3 src/coin/inject.py（index.html の COIN-BEGIN〜END に入る）
var COIN = {n: 0, all: 0, list: [], im: null, spun: false, co: null, pop: 0,
  MAX: 10,       // 速さに効くのは10枚まで
  UP: .006,      // 1枚で最高速が何倍のびるか（10枚で +6%）
  LOSE: 3,       // スピン・落下で落とす枚数
  YEN: 300,      // ゴールしたときの1枚の賞金（むずかしさの倍率がかかる）
  BACK: 14};     // 取ったコインがもどるまでの秒数
function coinOn() { return feelOn() && mode !== 'ta' && mode !== 'vs'; }
// ---- 置き場所：曲がりの内側・道のはし・ジャンプの先・近道。5枚ずつのまとまり ----
function coinSpots() {
  const L = [], put = (i, lat, up) => { i = (i + N) % N; const p = P[i]; L.push({x: p.x + SIDE[i].x * lat, y: p.y + (RAMP[i] || 0) + (up || 1) + (pipeIn(i) ? pipeY(lat) : 0), z: p.z + SIDE[i].z * lat, t: 0}); };
  if (WASH && COURSE.washer) { wmCoins(put); return L; }
  const m = d => Math.round(d / SEG), DB = COURSE.coast && COAST && COAST.DB, bridge = i => DB && i > DB[0] - m(12) && i < DB[1] + m(26), step = m(4.2);
  const ramps = []; for (let i = 0; i < N; i++) if (RAMP[i] > 0 && !RAMP[(i + 1) % N] && !bridge(i)) ramps.push(i);
  const nearRamp = i => ramps.some(r => { const d = ((i - r + N * 1.5) % N) - N / 2; return d > -m(26) && d < m(60); });
  const boxI = boxes.map(b => nearestTrack(b.m.position.x, b.m.position.z, 1)), nearBox = i => boxI.some(b => Math.abs(((i - b + N * 1.5) % N) - N / 2) < m(6));
  for (const r of ramps) for (let k = 0; k < 6; k++) put(r + m(7 + k * 4), 0, 2.5 + Math.sin((k + .8) / 6.4 * Math.PI) * 1.0);   // ジャンプの弧
  let sd = 1; for (let i = m(70); i < (FIN || N) - m(40); i += m(82)) {
    const e = i + step * 4; let bad = false; for (let k = i; k <= e; k++) if (bridge(k) || (FALLM[k % N] & 4) || (TOLL && Math.abs(((k - TOLL.fi + N * 1.5) % N) - N / 2) < m(45)) || nearRamp(k) || nearBox(k)) bad = true; if (bad) continue;
    const t = duelTurn(i, 30); sd = -sd;
    for (let k = 0; k < 5; k++) { const q = i + step * k, lat = Math.abs(t) > .28 ? -Math.sign(t) * 5.6 : Math.round(i / m(82)) % 3 === 0 ? -5 + k * 2.5 : sd * 5.9; put(q, lat); } }   // 曲がりは内側、直線はななめか、はし
  if (SC) for (let k = 0; k < 6; k++) { const q = SC.p[Math.round((k + 1.5) / 8 * (SC.p.length - 1))]; L.push({x: q.x, y: q.y + 1, z: q.z, t: 0}); }
  return L;
}
function coinGeo() {   // ふちの高いコイン（立てた形）
  const out = {p: [], n: []}, add = g => { const q = g.index ? g.toNonIndexed() : g; out.p.push(...q.attributes.position.array); out.n.push(...q.attributes.normal.array); };
  add(new T.CylinderGeometry(.5, .5, .10, 22).rotateX(Math.PI / 2)); add(new T.TorusGeometry(.5, .085, 6, 22)); add(new T.CylinderGeometry(.2, .2, .17, 4).rotateX(Math.PI / 2));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(out.n, 3)); return g;
}
function coinBuild() {   // コースを作り終わったあと
  COIN.im = null; COIN.list = []; COIN.co = COURSE; if (!feelOn()) return;
  COIN.list = coinSpots(); if (!COIN.list.length) return;
  const m = new T.MeshStandardMaterial({color: new T.Color(1, .56, .08), metalness: .45, roughness: .28, emissive: COURSE.coast ? new T.Color(.50, .24, .02) : new T.Color(.85, .46, .03)});
  const im = COIN.im = new T.InstancedMesh(coinGeo(), m, COIN.list.length); im.name = 'Coins'; im.frustumCulled = false; world.add(im); coinPose();
}
function coinReset() { Object.assign(COIN, {n: 0, all: 0, spun: false, pop: 0}); for (const q of COIN.list) q.t = 0; document.body.classList.toggle('coinOn', feelOn()); coinHud(); }
const _cm = new T.Matrix4(), _cq = new T.Quaternion(), _cu = new T.Vector3(0, 1, 0), _cp = new T.Vector3(), _cs = new T.Vector3();
function coinPose() {
  const im = COIN.im; if (!im) return; im.visible = coinOn(); if (!im.visible) return; const t = performance.now() / 1000;
  COIN.list.forEach((q, k) => { const s = q.t > 0 ? 0 : 1; _cm.compose(_cp.set(q.x, q.y + Math.sin(t * 2.4 + k * .5) * .08, q.z), _cq.setFromAxisAngle(_cu, t * 3 + k * .35), _cs.set(s, s, s)); im.setMatrixAt(k, _cm); }); im.instanceMatrix.needsUpdate = true;
}
function coinTick(dt) {
  if (COIN.co !== COURSE || !COIN.im) return; coinPose(); if (state !== 'race' || !coinOn() || !player) return; const c = player;
  for (const q of COIN.list) { if (q.t > 0) { q.t -= dt; continue; } if (c.done) continue; const dx = q.x - c.pos.x, dz = q.z - c.pos.z, dy = q.y - (c.pos.y + .8);
    if (dx * dx + dz * dz < 3.6 && Math.abs(dy) < 2.4) { q.t = COIN.BACK; COIN.all++; COIN.n = Math.min(COIN.MAX, COIN.n + 1); COIN.pop = .25;
      audio.beep(988, .05, 'square', .05); setTimeout(() => audio.beep(1319, .12, 'square', .05), 45); for (let k = 0; k < 5; k++) sparks.emit(q.x, q.y, q.z, (Math.random() - .5) * 4, 2 + Math.random() * 2, (Math.random() - .5) * 4, .4, 1, .75, .15); if (COIN.all === 1) toast('🪙 集めると最高速アップ！'); } }
  const hurt = c.spin > .4 || c.fall > 0; if (hurt && !COIN.spun && COIN.n > 0) { const k = Math.min(COIN.n, COIN.LOSE); COIN.n -= k; for (let q = 0; q < k * 7; q++) sparks.emit(c.pos.x, c.pos.y + 1, c.pos.z, (Math.random() - .5) * 9, 3 + Math.random() * 4, (Math.random() - .5) * 9, .8, 1, .72, .12); } COIN.spun = hurt;
  if (COIN.pop > 0) COIN.pop -= dt; coinHud();
}
function coinHud() {
  const e = $('coinHud'), on = coinOn(); if (!e) return; e.hidden = !on; if (on) { const s = '🪙 ' + COIN.n + (COIN.n >= COIN.MAX ? ' MAX' : ''); if (e.textContent !== s) e.textContent = s; e.classList.toggle('pop', COIN.pop > 0); e.classList.toggle('max', COIN.n >= COIN.MAX); }
  const b = $('item2'); if (b) { const it = player && player.item2; b.hidden = !it; if (it && b.textContent !== ITEMS[it]) b.textContent = ITEMS[it]; }
}
function coinPrize() { return coinOn() && player.done && COIN.all ? prizeLine('コイン ' + COIN.all + '枚', COIN.all * COIN.YEN * PRIZE_X[diff]) : ''; }

// ---- アイテムは11種類＋その車だけの1種類 ----
const ITEM12 = ['turbo', 'surf', 'magnet', 'shield', 'oil', 'cones', 'crab', 'foam', 'wave', 'wind', 'fireworks'];
function pickFew(c, pos) {
  const t = c.spec.trait === 'items' ? {oil: 4, cones: 3, crab: 2, shield: 1, foam: 2, wind: 2}
    : pos <= 2 ? {shield: 3, oil: 2.4, cones: 2.4, crab: 2.4, turbo: 1.3, surf: .8, wind: .6}
    : pos <= 4 ? {turbo: 2.4, surf: 2, magnet: 1.4, shield: 1.2, oil: 1, cones: 1, crab: 1.2, foam: 2.4, wave: 2.4, wind: 1.4, fireworks: .8}
    : {turbo: 3, surf: 2.8, magnet: 2.4, shield: .6, foam: 2, wave: 2.4, wind: 1.2, fireworks: 1.8};
  if (!c.spec.player) for (const a of ['foam', 'wave', 'wind', 'fireworks']) if (t[a]) t[a] *= [0, .5, 1, 1.2][diff];
  if (!COURSE.coast) { delete t.wave; delete t.surf; delete t.crab; }
  const ci = CAR_ITEM[c.modelId || (c.spec && c.spec.model)]; if (ci) t[ci] = pos <= 1 ? 1.4 : 2.6;
  if (c === player && c.item) delete t[c.item];   // 2個めは別の物
  let s = 0; for (const k in t) s += t[k]; let r = Math.random() * s; for (const k in t) if ((r -= t[k]) <= 0) return k; return 'turbo';
}
// 使う向き：0＝いつもの向き、1＝前へ、-1＝後ろへ
let ITEM_DIR = 0; const ITEM_TAP = {on: false, dir: 0};
function useItem(c, dir) {
  if (!c.item || c.roll > 0) return; dir = feelOn() ? dir || 0 : 0; const it = c.item, a = oils.length, b = shots.length; ITEM_DIR = c.remote ? 0 : dir;
  try { useItemNow(c, dir); } finally { ITEM_DIR = 0; }
  if (dir === 1) for (const o of oils.slice(a)) {   // 置く物を30m先に投げる
    const lat = tmpV.subVectors(o.m.position, c.pos).dot(SIDE[c.idx]), i = (c.idx + Math.round(30 / SEG)) % N, h = o.m.position.y - c.gy, l0 = latOf(c); o.m.position.copy(P[i]).addScaledVector(SIDE[i], Math.max(-7, Math.min(7, l0 + lat))); o.m.position.y = P[i].y + (RAMP[i] || 0) + h; }
  if (dir === -1) for (const s of shots.slice(b)) if (s.f && s.kind === 'foam') { s.f.negate(); s.m.position.copy(c.pos).addScaledVector(s.f, 3).setY(c.pos.y + 1.1); }
  if (c === player && c.item2) { c.item = c.item2; c.item2 = null; }
}
function nearestBehind(c, maxD) { let t = null, bd = maxD; for (const o of cars) if (o !== c && !o.done && progress(o) < progress(c)) { const d = o.pos.distanceTo(c.pos); if (d < bd) { bd = d; t = o; } } return t; }
// ---- お知らせをへらす：同じ文は1レースに1回（よく出る物）か2回まで ----
const HUSH = /^(ジャンプ！|💨 スリップ|アイテム：|ターボ！|オイルを置いた|パイロンを置いた|空中で|跳ね橋ジャンプ|マグネット|つむじ風！|🦀 カニの行列を放した|バンパーガード！|🏄|あわあわ洗車、発射)/;
function hush(t) { if (state !== 'race' || !feelOn()) return false; const S = toast.seen || (toast.seen = {}); S[t] = (S[t] || 0) + 1; return S[t] > (HUSH.test(t) ? 1 : 2); }
