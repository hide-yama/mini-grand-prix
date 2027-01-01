(function () {
const {CARS, STAGES, delta, move, corners, hits, inGoal} = PARK;
const $ = id => document.getElementById(id);
const SOL = window.PARK_SOL || {};
let flip = false; try { flip = localStorage.getItem('mgp_park_flip') === '1'; } catch (e) {}
// 左右反転: mirror the whole stage about the vertical axis (x -> -x, heading th -> PI - th, steering left <-> right)
const swapLR = t => t.replace(/[左右]/g, c => c === '左' ? '右' : '左');
const mirA = a => Math.PI - (a || 0);
function mirrorStage(S0) {
  const S = Object.assign({}, S0, {flipped: true, lesson: swapLR(S0.lesson), sub: swapLR(S0.sub)});
  S.view = {x0: -S0.view.x1, x1: -S0.view.x0, y0: S0.view.y0, y1: S0.view.y1};
  S.obs = S0.obs.map(o => { const m = Object.assign({}, o, {x: -o.x}); delete m.pts; if (!o.r) m.a = o.kind === 'car' ? mirA(o.a) : -(o.a || 0); return m; });
  S.lines = S0.lines.map(([a, b, c, d]) => [-a, b, -c, d]);
  S.start = {x: -S0.start.x, y: S0.start.y, th: mirA(S0.start.th)};
  S.goal = Object.assign({}, S0.goal, {x: -S0.goal.x, a: -(S0.goal.a || 0), th: mirA(S0.goal.th)});
  return S;
}
const getStages = () => flip ? STAGES(car).map(mirrorStage) : STAGES(car);
const BONUS = new URLSearchParams(location.search).has('bonus'), BONUS_VS = new URLSearchParams(location.search).has('vs') ? {} : null;
const LOOK = BONUS ? new URLSearchParams(location.search).get('look') || '' : '';
let car = CARS.picc, stages = getStages(), st = null;
let hard = false; try { hard = localStorage.getItem('mgp_park_hard') === '1'; } catch (e) {}
const bk = id => (hard ? 'H:' : '') + (flip ? 'F:' : '') + car.id + ':' + id;
let best = {}; try { best = JSON.parse(localStorage.getItem('mgp_park') || '{}'); } catch (e) {}
try { const c = localStorage.getItem('mgp_park_car'); if (CARS[c]) { car = CARS[c]; stages = getStages(); } } catch (e) {}
// ---------------- state ----------------
let view3d = false, tm = 0, started = false, run = null;
const FIVE = {normal: [2, 3, 6, 13, 17], bus: [1, 2, 3, 5, 6]};
let runBest = {}; try { runBest = JSON.parse(localStorage.getItem('mgp_park_run') || '{}'); } catch (e) {}
const rk = kind => 'R:' + kind + ':' + (hard ? 'H' : '') + (flip ? 'F' : '') + car.id;
let bestScore = {}; try { bestScore = JSON.parse(localStorage.getItem('mgp_park_score') || '{}'); } catch (e) {}
// ---- prize money: the same wallet as the race (localStorage 'mgp_money') ----
// 初クリア＝点数×50円、ベスト更新＝のびた点数×50円＋点数×5円、それ以外＝点数×5円。上級は2倍。通しを完走すると合計点×10円
const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
function getMoney() { try { return Math.max(0, +localStorage.getItem('mgp_money') || 0); } catch (e) { return 0; } }
function addMoney(n) { const m = getMoney() + Math.round(n); try { localStorage.setItem('mgp_money', String(m)); } catch (e) {} return m; }
try { if (localStorage.getItem('mgp_gift_park') === null) { let g = 0; for (const k in bestScore) g += Math.max(0, bestScore[k]) * 20; localStorage.setItem('mgp_gift_park', String(g)); addMoney(g); } } catch (e) {}
function setView3d(on) { view3d = on && !!window.PARK3D; $('zoom').hidden = view3d; $('cv3').hidden = !view3d; $('cam3').classList.toggle('sel', view3d); $('cam3').textContent = view3d ? '🗺 真上' : '🚗 運転席'; $('guide').hidden = view3d || hard; document.querySelector('.legend').hidden = view3d || hard; if (view3d) say('運転席モード：前の窓とルームミラー、左右のドアミラーだけで入れてみましょう', 4); }
let pose, notch, sw, lastDir, contact, trail, hist, v = 0, moving = 0, done = false, guide = true, demo = null, flash = 0, msgT = 0;
function reset() {
  // やり直しても、そのステージを入れ終わるまでは接触の記録を消さない（通し・駐車ボーナスはタイムも続き）
  const same = !reset.fresh && !done && reset.sid === st.id; reset.fresh = false; reset.sid = st.id;
  const keep = (run && run.sid === st.id) || (same && BONUS) ? {tm, contact} : same ? {tm: 0, contact} : null;
  pose = {...st.start}; notch = 0; sw = 0; lastDir = 0; contact = 0; trail = []; hist = []; v = 0; moving = 0; done = false; demo = null; tm = 0; started = false;
  if (keep) { tm = keep.tm; contact = keep.contact; started = tm > 0; if (contact) say('やり直し（接触' + contact + '回の記録はそのまま）', 3); }
  if (run) run.sid = st.id;
  $('demo').hidden = !!run || BONUS;
  $('clear').hidden = true; if (!(keep && contact)) say(st.lesson, 6); hud();
}
function snapshot() { hist.push({pose: {...pose}, notch, sw, lastDir, trail: trail.length, contact}); if (hist.length > 60) hist.shift(); }
function undo() {
  const h = hist.pop(); if (!h || demo) return;
  pose = h.pose; notch = h.notch; sw = h.sw; lastDir = h.lastDir; trail.length = h.trail; v = 0; moving = 0; done = false; $('clear').hidden = true; hud();
}
function say(t, s = 3) { $('say').textContent = t; $('say').hidden = !t; msgT = s; }
const FR = ['', '1/4', '1/2', '3/4'];
function wheelText(n) {
  if (n === 0) return 'まっすぐ';
  const a = Math.abs(n), w = Math.floor(a / 4), f = a % 4;
  const t = (w ? w + (f ? 'と' + FR[f] : '') : FR[f]) + '回転';
  return (n > 0 ? '左に' : '右に') + t + (a === car.notches ? '（いっぱい）' : '');
}
function hud() {
  $('sw').textContent = sw; $('par').textContent = SOL[car.id] && SOL[car.id][st.id] ? SOL[car.id][st.id].sw : '–';
  $('contact').textContent = contact ? '接触 ' + contact + '回' : '';
  $('tm').textContent = '⏱ ' + tm.toFixed(2) + '秒';
  $('wtxt').textContent = wheelText(notch);
  const deg = Math.round(delta(car, notch) * 180 / Math.PI);
  $('ttxt').textContent = 'タイヤ ' + (deg === 0 ? '0°' : (deg > 0 ? '左 ' : '右 ') + Math.abs(deg) + '°');
  const bar = $('notches'); let h = '';
  for (let k = car.notches; k >= -car.notches; k--) h += `<i class="${k === notch ? 'on' : ''}${k === 0 ? ' z' : ''}"></i>`;
  bar.innerHTML = h;
  $('wheel').style.transform = `rotate(${-notch * 90}deg)`;
}
function steer(dn) {
  if (done || demo) return;
  const n = Math.max(-car.notches, Math.min(car.notches, notch + dn)); if (n === notch) { say(n ? 'これ以上は切れません（いっぱい）' : ''); return; }
  if (!moving) snapshot();
  notch = n; hud(); tick();
}
function drive(dir) {
  if (done || demo) return;
  if (dir && !moving) {
    snapshot();
    if (lastDir && dir !== lastDir) { sw++; hud(); }
    lastDir = dir;
  }
  moving = dir;
}
// ---------------- 景色の車（3Dで枠の外まで並べた車）も、通りぬけずにぶつかるようにする ----------------
const EXTRA = {st: null, src: null, all: null, st3: null};
function allObs() { return EXTRA.st === st && EXTRA.all ? EXTRA.all : st.obs; }
function takeExtra() {
  const x = PARKGL.extra && PARKGL.extra(); if (!x || (EXTRA.st === st && EXTRA.src === x)) return;
  const ok = x.filter(o => !hits(car, pose, [o], .05) && !hits(car, st.start, [o], .05));
  EXTRA.st = st; EXTRA.src = x; EXTRA.all = ok.length ? st.obs.concat(ok) : null; EXTRA.st3 = {...st, obs: EXTRA.all || st.obs};
}
// ---------------- 駐車センサー：近いほど速く「ピピピ」、すぐそばで「ピー」 ----------------
// 進む側のバンパーは1.5m手前から。横とうしろ（進む反対側）の角は、近づいているときだけ50cm手前から（となりの車と平行なだけでは鳴らない）
const SONAR = {on: true, now: null, idle: 9, next: 0, ac: null};
try { SONAR.on = localStorage.getItem('mgp_park_sonar') !== '0' && localStorage.getItem('mgp_snd') !== '0'; } catch (e) {}
function sonarGap(p, o, side) {   // 車の1辺と障害物のいちばん近い所（車から見た向き：f=前、l=左）
  const F = car.WB + car.fo, B = -car.ro, H = car.W / 2, c = Math.cos(p.th), s = Math.sin(p.th);
  const [ax, ay, bx, by] = side === 'F' ? [F, H, F, -H] : side === 'B' ? [B, H, B, -H] : side === 'L' ? [B, H, F, H] : [B, -H, F, -H];
  const loc = (x, y) => { const dx = x - p.x, dy = y - p.y; return [dx * c + dy * s, dy * c - dx * s]; };
  const ex = bx - ax, ey = by - ay, LL = ex * ex + ey * ey;
  const onSide = (x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / LL)); return [ax + ex * t, ay + ey * t]; };
  let best = null; const put = (q, x, y, r) => { const dx = x - q[0], dy = y - q[1], h = Math.hypot(dx, dy), d = h - r; if (!best || d < best.d) best = {d: Math.max(0, d), at: q, f: h ? dx / h : side === 'F' ? 1 : side === 'B' ? -1 : 0, l: dy / (h || 1)}; };
  if (o.r) { const [x, y] = loc(o.x, o.y); put(onSide(x, y), x, y, o.r); return best; }
  const P = (o.pts || corners0(o)).map(a => loc(a[0], a[1]));
  for (const a of P) put(onSide(a[0], a[1]), a[0], a[1], 0);
  for (const q of [[ax, ay], [bx, by]]) for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ux + (q[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
    put(q, a[0] + ux * t, a[1] + uy * t, 0);
  }
  return best;
}
function corners0(o) { const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), w = o.w / 2, h = o.h / 2; return [[w, h], [-w, h], [-w, -h], [w, -h]].map(([a, b]) => [o.x + a * c - b * s, o.y + a * s + b * c]); }
function sonar(p, d, dir) {   // いちばん急ぐ1か所を返す（k：0＝ちょうど範囲に入った 〜 1＝すぐそば）
  if (!dir) return null;
  let top = null, p2 = null;
  for (const o of allObs()) for (const side of 'FBLR') {
    const main = side === (dir > 0 ? 'F' : 'B'), g0 = sonarGap(p, o, side); let R = main ? 1.5 : .5;
    if (g0.d >= R) continue;
    const ahead = main && g0.f * dir > .35;
    if (!ahead) { if (g0.d >= .5) continue; R = .5; p2 = p2 || move(car, p, d, dir * .05); if (g0.d - sonarGap(p2, o, side).d < .006) continue; }
    const stop = ahead ? .25 : .14, k = Math.min(1, (R - g0.d) / (R - stop));
    if (!top || k > top.k) top = {k, d: g0.d, side, at: g0.at, f: g0.f, l: g0.l};
  }
  return top;
}
function sonarAudio() {   // 音は指やキーの操作のあとでないと出せないので、操作のたびに起こす
  if (!SONAR.on) return;
  try {
    if (!SONAR.ac) {
      const A = new (window.AudioContext || window.webkitAudioContext)(), g1 = A.createGain(), lp = A.createBiquadFilter(), pan = A.createStereoPanner ? A.createStereoPanner() : null;
      const o = A.createOscillator(); o.type = 'square'; o.frequency.value = 1500; lp.type = 'lowpass'; lp.frequency.value = 2600; g1.gain.value = 0;
      o.connect(lp); lp.connect(g1); if (pan) { g1.connect(pan); pan.connect(A.destination); } else g1.connect(A.destination); o.start();
      Object.assign(SONAR, {ac: A, g: g1, osc: o, pan});
    }
    if (SONAR.ac.state !== 'running' && !document.hidden) SONAR.ac.resume().catch(() => {});
  } catch (e) {}
}
for (const ev of ['touchend', 'pointerup', 'pointerdown', 'click', 'keydown']) addEventListener(ev, sonarAudio, {capture: true, passive: true});
document.addEventListener('visibilitychange', () => { if (SONAR.ac && document.hidden) SONAR.ac.suspend().catch(() => {}); });
function sonarQuiet() { SONAR.now = null; SONAR.idle = 9; SONAR.next = 0; if (SONAR.hot) { SONAR.hot = false; const t = SONAR.ac.currentTime; SONAR.g.gain.cancelScheduledValues(t); SONAR.g.gain.setTargetAtTime(0, t, .008); } }
function sonarStep(dt) {
  const dir = demo ? demo.last : lastDir, go = demo ? dir : moving || Math.abs(v) > .01;
  if (done || !dir) return sonarQuiet();
  const n = SONAR.now = sonar(pose, delta(car, notch), dir);
  SONAR.idle = go ? 0 : SONAR.idle + dt;
  if (!n || !SONAR.on || SONAR.idle > 1.5) { const k = SONAR.now; sonarQuiet(); SONAR.now = k; SONAR.idle = go ? 0 : 9; return; }   // 止まって1.5秒たったら静かに
  if (!SONAR.ac || SONAR.ac.state !== 'running') return;
  const t = SONAR.ac.currentTime, G = SONAR.g.gain, V = .11, solid = n.k >= 1;
  SONAR.osc.frequency.setValueAtTime(n.at[0] > car.WB / 2 ? 1760 : 1320, t);   // 前は高い音、うしろは低い音
  if (SONAR.pan) SONAR.pan.pan.setTargetAtTime(Math.max(-.6, Math.min(.6, -n.at[1] / (car.W / 2) * .6)), t, .02);
  if (solid) { G.cancelScheduledValues(t); G.setTargetAtTime(V, t, .004); G.setTargetAtTime(0, t + .3, .01); SONAR.hot = true; SONAR.next = 0; }   // つづけて呼ばれる間だけ鳴る
  else if (t >= SONAR.next + .36 - .25 * n.k) {   // 0.36秒おき 〜 0.11秒おき
    const len = .07 - .015 * n.k;
    G.cancelScheduledValues(t); G.setTargetAtTime(V, t, .003); G.setTargetAtTime(0, t + len, .006); SONAR.next = t; SONAR.hot = true; SONAR.beeps = (SONAR.beeps || 0) + 1;
  }
}
function drawSonar() {   // 近い所に、電波のような印（上級では出さない）
  const n = SONAR.now; if (!n || !SONAR.on || hard || done) return;
  const u = Math.min(2, devicePixelRatio || 1), c = Math.cos(pose.th), s = Math.sin(pose.th), x = X(pose.x + n.at[0] * c - n.at[1] * s), y = Y(pose.y + n.at[0] * s + n.at[1] * c);
  const a = Math.atan2(-(n.f * s + n.l * c), n.f * c - n.l * s), m = n.k >= 1 ? 3 : n.k > .5 ? 2 : 1, col = ['', '255,220,70', '255,150,40', '255,60,50'][m];
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const r = (7 + i * 6) * u; for (const [w, k] of [[5.2, `rgba(10,12,16,${i < m ? .45 : .2})`], [3, `rgba(${i < m ? col : '255,255,255'},${i < m ? 1 : .35})`]]) { g.strokeStyle = k; g.lineWidth = w * u; g.beginPath(); g.arc(x, y, r, a - .8, a + .8); g.stroke(); } }
  g.restore();
}
// ---------------- physics loop ----------------
let lastT = performance.now(), paused = false;
function pause(on) {
  paused = on; moving = 0; $('pause').hidden = !on;
  if (on) { $('pinfo').textContent = st.id + '. ' + st.name + (started ? '\n⏱ ' + tm.toFixed(2) + '秒で止まっています' : ''); $('pmenu').textContent = run ? '通しをやめてメニューへ' : 'ステージ選択へ'; $('pretry').hidden = done; }
}
function frame(t) {
  const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
  try { gpPoll(dt); } catch (e) {}
  if (!st || $('game').hidden || paused) { sonarQuiet(); requestAnimationFrame(frame); return; }
  if (demo) stepDemo(dt);
  else {
    if (moving) started = true;
    if (started && !done) { tm += dt; const e = $('tm'), t = '⏱ ' + tm.toFixed(2) + '秒'; if (e.textContent !== t) e.textContent = t; }
    const target = moving * (moving > 0 ? 1.3 : 1.0);
    v += Math.sign(target - v) * Math.min(Math.abs(target - v), dt * 3);
    if (Math.abs(v) > 1e-3) {
      const ds = v * dt, n = Math.max(1, Math.ceil(Math.abs(ds) / .02));
      for (let i = 0; i < n; i++) {
        const p = move(car, pose, delta(car, notch), ds / n);
        const o = hits(car, p, allObs());
        if (o) { v = 0; moving = 0; contact++; flash = .5; hud(); say(o.kind === 'pole' ? '電柱にぶつかりました！「1手戻す」でやり直せます' : o.kind === 'car' ? 'となりの車に当たりました！前の角の振り出しに注意' : o.kind === 'pump' ? '給油機にぶつかりました！「1手戻す」でやり直せます' : o.kind === 'pillar' ? '柱にぶつかりました！「1手戻す」でやり直せます' : 'ぶつかりました！「1手戻す」でやり直せます', 3.5); try { navigator.vibrate && navigator.vibrate(80); } catch (e) {} break; }
        pose = p;
        const c = Math.cos(pose.th), s = Math.sin(pose.th), hw = car.track / 2;
        if (!trail.length || Math.hypot(trail[trail.length - 1][0] - pose.x, trail[trail.length - 1][1] - pose.y) > .12)
          trail.push([pose.x - s * hw, pose.y + c * hw, pose.x + s * hw, pose.y - c * hw]);
      }
    }
    if (!moving && Math.abs(v) < .01 && !done && inGoal(car, pose, st)) {
      if (notch !== 0) { if (msgT <= 0) say('枠に入りました。最後にハンドルをまっすぐに戻しましょう', 2); }
      else finish();
    }
  }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('say').hidden = true; }
  if (flash > 0) flash -= dt;
  sonarStep(dt); zoomStep(dt);
  if (view3d && window.PARK3D) { try { PARK3D.render({car, st: allObs() === st.obs ? st : EXTRA.st3, pose, notch}); } catch (e) { console.error(e); view3d = false; setView3d(false); say('運転席モードを表示できませんでした'); } } else draw();
  requestAnimationFrame(frame);
}
function tick() { draw(); }
function parTime() {   // a fair target time from the model answer: driving at the game's speeds + stops to switch direction / turn the wheel
  const s = SOL[car.id] && SOL[car.id][st.id]; if (!s) return 40;
  let t = 3, ln = s.path[0][4];
  for (let i = 1; i < s.path.length; i++) { const [x, y, , d, n] = s.path[i], q = s.path[i - 1]; t += Math.hypot(x - q[0], y - q[1]) / (d > 0 ? 1.3 : 1.0) + Math.abs(n - ln) * .35; ln = n; }
  return t + s.sw * 2.5;
}
function finish() {
  done = true; const par = SOL[car.id] && SOL[car.id][st.id] ? SOL[car.id][st.id].sw : sw;
  const stars = contact === 0 && sw <= par ? 3 : contact <= 1 && sw <= par + 2 ? 2 : 1;
  const k = bk(st.id); best[k] = Math.max(best[k] || 0, stars); try { localStorage.setItem('mgp_park', JSON.stringify(best)); } catch (e) {}
  $('cstars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  // ---- score, weighted like real parking: never touch anything >> a tidy, straight finish > few moves ≈ not dawdling ----
  const pt = parTime(), parN = SOL[car.id] && SOL[car.id][st.id] ? SOL[car.id][st.id].sw : sw;
  const pBump = -1000 * contact;                                                   // one touch wipes out the base score
  const pSw = sw < parN ? 200 * (parN - sw) : -100 * (sw - parN);                  // an extra 切り返し is a safe choice, so only a small cost
  const g = st.goal, off = (car.WB + car.fo - car.ro) / 2, cx = pose.x + Math.cos(pose.th) * off, cy = pose.y + Math.sin(pose.th) * off;
  const lat = Math.abs(-(cx - g.x) * Math.sin(g.th) + (cy - g.y) * Math.cos(g.th));   // sideways distance from the middle of the space
  const angDeg = Math.abs(PARK.angDiff(pose.th, g.th)) * 180 / Math.PI;
  const pFit = Math.round(150 * Math.max(0, 1 - lat / .6) + 150 * Math.max(0, 1 - angDeg / 5));
  const pTime = Math.round(300 * pt / Math.max(tm, pt * .6));                     // target time = 300, faster gives a little more (max 500)
  const score = 1000 + pBump + pSw + pFit + pTime, prev = k in bestScore ? bestScore[k] : null, isBest = prev === null || score > prev;   // can go below zero
  if (isBest) { bestScore[k] = score; try { localStorage.setItem('mgp_park_score', JSON.stringify(bestScore)); } catch (e) {} }
  const pos = Math.max(0, score), hx = hard ? 2 : 1;
  const prize = (prev === null ? pos * 50 : isBest ? (score - Math.max(0, prev)) * 50 + pos * 5 : pos * 5) * hx;
  const prizeWhy = prev === null ? '初クリア' : isBest ? 'ベスト更新' : 'クリア';
  let money = BONUS ? getMoney() : addMoney(prize);
  const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  $('cinfo').innerHTML = `<div class="score">${score}<small>点</small>${isBest ? '<span class="nb">ベスト更新！</span>' : `<span class="pb">ベスト ${prev}点</span>`}</div>` +
    `<table class="sc"><tr><td>基本点</td><td>1000</td></tr><tr><td>切り返し ${sw}回（目標 ${par}回）</td><td>${sg(pSw)}</td></tr><tr><td>接触 ${contact}回</td><td>${sg(pBump)}</td></tr><tr><td>仕上がり（中央から${Math.round(lat * 100)}cm・傾き${angDeg.toFixed(1)}°）</td><td>${sg(pFit)}</td></tr><tr><td>タイム ${tm.toFixed(2)}秒（目安 ${pt.toFixed(1)}秒＝300点）</td><td>${sg(pTime)}</td></tr></table>` +
    (sw < par && !contact ? '目標より少ない回数！大きくプラスです。' : stars === 3 ? 'おみごと！目標どおりです。' : sw > par ? `あと${sw - par}回少なくできます。「模範解答」で動きを見てみましょう。` : '次はぶつからずに入れてみましょう。') +
    `<div class="prize">💴 ${prizeWhy}の賞金 <b>+${yen(prize)}</b>${hard ? '（上級×2）' : ''}<br><small>所持金 ${yen(money)}（レースで車が買えます）</small></div>`;
  $('cdemo').hidden = $('cretry').hidden = !!run; $('cmenu').textContent = run ? 'やめる' : 'ステージ選択へ'; $('cnext').textContent = '次のステージへ';
  if (run) {
    run.total += score; run.time += tm; run.bumps += contact; run.idx++; run.sid = null;
    const n = run.list.length, last = run.idx >= n;
    let h = `<div class="runbar">${run.title} ${run.idx}/${n}　合計 <b>${run.total}点</b>　⏱ ${run.time.toFixed(1)}秒</div>`;
    if (last) {
      const key = rk(run.kind), pb = runBest[key], nb = !pb || run.total > pb.score;
      if (nb) { runBest[key] = {score: run.total, time: +run.time.toFixed(1)}; try { localStorage.setItem('mgp_park_run', JSON.stringify(runBest)); } catch (e) {} }
      const rp = Math.max(0, run.total) * 10 * (hard ? 2 : 1); money = addMoney(rp);
      h += `<div class="runend">🏁 ${run.title} 完走！<div class="score">${run.total}<small>点</small></div>⏱ ${run.time.toFixed(1)}秒　接触 ${run.bumps}回<br>${nb ? '<span class="nb">記録更新！</span>' : `記録 ${pb.score}点（${pb.time}秒）`}<br>💴 完走ボーナス +${yen(rp)}　所持金 ${yen(money)}</div>`;
      $('cmenu').textContent = 'メニューへ';
    } else $('cnext').textContent = `次へ（${run.idx + 1}/${n}）`;
    $('cinfo').innerHTML = h + $('cinfo').innerHTML;
    $('cnext').hidden = last;
  } else $('cnext').hidden = st.id >= stages.length;
  $('clear').hidden = false;
  if (BONUS) bonusClear(score, {par: parN, lat, ang: angDeg, pt});
}
// ---------------- demo (model answer) ----------------
function startDemo() {
  let s = SOL[car.id] && SOL[car.id][st.id]; if (!s) { say('このステージの模範解答はまだありません'); return; }
  if (st.flipped) s = {sw: s.sw, step: s.step, path: s.path.map(([x, y, th, d, n]) => [-x, y, Math.PI - th, d, -n])};
  reset(); $('clear').hidden = true;
  demo = {path: s.path, step: s.step || .5, i: 0, p: {x: s.path[0][0], y: s.path[0][1], th: s.path[0][2]}, rem: 0, sw: 0, last: 0};
  pose = {...demo.p}; say('模範解答を再生中…', 2);
}
function stepDemo(dt) {
  const D = demo; if (D.i >= D.path.length - 1) { demo = null; say('模範解答はここまで。やってみましょう！', 3); reset(); return; }
  const nx = D.path[D.i + 1], dir = nx[3], n = nx[4];
  if (notch !== n) { notch += Math.sign(n - notch); hud(); D.wait = .18; }
  if (D.wait > 0) { D.wait -= dt; return; }
  if (D.last && dir !== D.last) { sw++; hud(); D.last = dir; D.wait = .5; return; }
  D.last = dir;
  if (!D.rem) D.rem = D.step;
  const ds = Math.min(D.rem, dt * 1.6); D.rem -= ds;
  pose = move(car, pose, delta(car, notch), dir * ds);
  const c = Math.cos(pose.th), s = Math.sin(pose.th), hw = car.track / 2;
  trail.push([pose.x - s * hw, pose.y + c * hw, pose.x + s * hw, pose.y - c * hw]);
  if (D.rem <= 1e-6) { D.rem = 0; D.i++; pose = {x: D.path[D.i][0], y: D.path[D.i][1], th: D.path[D.i][2]}; }
}
// ---------------- drawing ----------------
const cv = $('cv'), g = cv.getContext('2d');
let S = 20, OX = 0, OY = 0;
// ---------------- ズーム：＋－ボタン・2本指・ホイール。車を追いかけ、大きくするほど「いちばん近い所」へ寄る ----------------
const ZM = {z: 1, to: 1, max: 4, px: 0, py: 0, fx: 0, fy: 0, full: null};
function zoomTo(k) { ZM.to = Math.max(1, Math.min(ZM.max, k)); if (ZM.to < 1.12) ZM.to = 1; if (ZM.to === 1) ZM.px = ZM.py = 0; $('zOut').disabled = ZM.to <= 1; $('zIn').disabled = ZM.to >= ZM.max - .01; }
function zoomReset() { ZM.z = ZM.to = 1; ZM.px = ZM.py = ZM.fx = ZM.fy = 0; zoomTo(1); }
function zoomView() {
  const F = ZM.full; if (!F || !pose) return;
  S = F.S * ZM.z; const w = cv.width / 2, h = cv.height / 2, c = (car.WB + car.fo - car.ro) / 2;
  const mid = (v, a, b, r) => b - a <= 2 * r ? (a + b) / 2 : Math.max(a + r, Math.min(b - r, v));
  const cx = mid(pose.x + Math.cos(pose.th) * c + ZM.fx + ZM.px, -F.OX / F.S, (cv.width - F.OX) / F.S, w / S), cy = mid(pose.y + Math.sin(pose.th) * c + ZM.fy + ZM.py, (F.OY - cv.height) / F.S, F.OY / F.S, h / S);
  OX = w - cx * S; OY = h + cy * S;
}
function zoomStep(dt) {
  ZM.z += (ZM.to - ZM.z) * (1 - Math.exp(-dt * 10)); if (Math.abs(ZM.to - ZM.z) < .002) ZM.z = ZM.to;
  const go = moving || demo, k = Math.exp(-dt * 3); if (go) { ZM.px *= k; ZM.py *= k; }
  // 車が画面に入りきらない大きさでは、いちばん近い所（なければ進む側の端）を見せる
  const big = Math.max(0, Math.min(1, (car.L * S / Math.min(cv.width, cv.height) - .55) / .35)); let tx = 0, ty = 0;
  if (big > 0) { const n = SONAR.now, d = demo ? demo.last : lastDir, c = (car.WB + car.fo - car.ro) / 2, a = n ? n.at[0] - c : d * car.L * .32, b = n ? n.at[1] : 0, co = Math.cos(pose.th), s = Math.sin(pose.th); tx = (a * co - b * s) * big * .8; ty = (a * s + b * co) * big * .8; }
  const q = 1 - Math.exp(-dt * 3.5); ZM.fx += (tx - ZM.fx) * q; ZM.fy += (ty - ZM.fy) * q;
  zoomView();
}
function drawGaps() {   // 大きくしたとき：当たる線と、残りのcm（上級では出さない）
  if (ZM.z < 1.25 || hard || done) return;
  const u = Math.min(2, devicePixelRatio || 1), mx = cv.width / 2, my = cv.height / 2, k = gl3 ? 62 / 61.3 : 1, M = ([x, y]) => [mx + (X(x) - mx) * k, my + (Y(y) - my) * k];
  const A = Math.min(1, (ZM.z - 1.25) / .3), c = Math.cos(pose.th), s = Math.sin(pose.th), W = (a, b) => M([pose.x + a * c - b * s, pose.y + a * s + b * c]), L = [];
  g.save(); g.globalAlpha = A; g.lineJoin = 'round';
  const edge = (P, col) => { g.beginPath(); path2(P); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3.4 * u; g.stroke(); g.strokeStyle = col; g.lineWidth = 1.5 * u; g.stroke(); };
  for (const o of allObs()) {
    let b = null; for (const side of 'FBLR') { const q = sonarGap(pose, o, side); if (!b || q.d < b.d) b = q; }
    if (b.d > 1.3) continue; L.push(b);
    edge(o.r ? Array.from({length: 24}, (_, i) => M([o.x + Math.cos(i * Math.PI / 12) * o.r, o.y + Math.sin(i * Math.PI / 12) * o.r])) : (o.pts || corners0(o)).map(M), 'rgba(255,120,95,.95)');
  }
  edge(corners(car, pose).map(M), 'rgba(255,255,255,.95)');
  L.sort((a, b) => a.d - b.d);
  for (const n of L.slice(0, 2)) {
    const p = W(n.at[0], n.at[1]), q = W(n.at[0] + n.f * n.d, n.at[1] + n.l * n.d), col = n.d < .15 ? '#ff4a3a' : n.d < .4 ? '#ffb03a' : '#8dffb4';
    g.lineCap = 'round'; for (const [w, cl] of [[5, 'rgba(0,0,0,.55)'], [2.6, col]]) { g.strokeStyle = cl; g.lineWidth = w * u; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
    const t = Math.floor(n.d * 100) + 'cm', f = Math.round(14 * u); g.font = `800 ${f}px system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif`; const w = g.measureText(t).width + f, h = f * 1.55, dx = q[0] - p[0], dy = q[1] - p[1], e = Math.hypot(dx, dy) || 1;
    const nx = e > 1 ? dx / e : n.f * c - n.l * s, ny = e > 1 ? dy / e : -(n.f * s + n.l * c);   // 近い向きの先に数字を置く（印と重ねない）
    const lx = Math.max(w / 2 + 4, Math.min(cv.width - w / 2 - 4, q[0] + nx * (w / 2 + 24 * u))), ly = Math.max(h / 2 + 4, Math.min(cv.height - h / 2 - 4, q[1] + ny * (h / 2 + 24 * u)));
    g.fillStyle = 'rgba(12,16,22,.82)'; g.beginPath(); if (g.roundRect) g.roundRect(lx - w / 2, ly - h / 2, w, h, h / 2); else g.rect(lx - w / 2, ly - h / 2, w, h); g.fill(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, lx, ly + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  g.restore();
}
$('zIn').onclick = () => zoomTo(ZM.to * 1.7); $('zOut').onclick = () => zoomTo(ZM.to / 1.7);
{   // 2本指で大きく・小さく、大きいときは1本指でずらす（車を動かすと車にもどる）
  const T = new Map; let d0 = 0, z0 = 1; const D = () => { const [a, b] = [...T.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 2) { d0 = D(); z0 = ZM.z; } });
  cv.addEventListener('pointermove', e => {
    const o = T.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; T.set(e.pointerId, [e.clientX, e.clientY]);
    if (T.size === 2) { zoomTo(z0 * D() / d0); ZM.z = ZM.to; }
    else if (T.size === 1 && ZM.z > 1.05) { const k = cv.width / cv.getBoundingClientRect().width / S, m = 6; ZM.px = Math.max(-m, Math.min(m, ZM.px - dx * k)); ZM.py = Math.max(-m, Math.min(m, ZM.py + dy * k)); }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, e => T.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomTo(ZM.to * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006)); }, {passive: false});
}
function fit() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  { const p = $('game').getBoundingClientRect(), c = $('cvG').style; c.left = r.left - p.left + 'px'; c.top = r.top - p.top + 'px'; c.width = r.width + 'px'; c.height = r.height + 'px'; }
  const vw = st.view.x1 - st.view.x0, vh = st.view.y1 - st.view.y0;
  S = Math.min(cv.width / vw, cv.height / vh) * .96;
  OX = (cv.width - vw * S) / 2 - st.view.x0 * S; OY = (cv.height + vh * S) / 2 + st.view.y0 * S;
  ZM.full = {S, OX, OY}; ZM.max = Math.max(2, Math.min(7, 1.25 * Math.min(cv.width, cv.height) / (car.L * S))); zoomTo(ZM.to); ZM.z = Math.min(ZM.z, ZM.max);
  { const p = $('game').getBoundingClientRect(), z = $('zoom').style; z.right = p.right - r.right + 8 + 'px'; z.bottom = p.bottom - r.bottom + 8 + 'px'; }
  zoomView();
}
const X = x => OX + x * S, Y = y => OY - y * S;
function poly(P) { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); }
function rrect(o, rad, fill, stroke) {
  g.save(); g.translate(X(o.x), Y(o.y)); g.rotate(-(o.a || 0));
  const w = o.w * S, h = o.h * S, r = rad * S;
  g.beginPath(); g.moveTo(-w / 2 + r, -h / 2); g.arcTo(w / 2, -h / 2, w / 2, h / 2, r); g.arcTo(w / 2, h / 2, -w / 2, h / 2, r); g.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r); g.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
  g.restore();
}
const PCOL = ['#5b6b7a', '#c9c3b5', '#2e4b8a', '#7a2a2a', '#3c3c3c', '#8aa0a8', '#6b5b3a'];
function drawParked(o, i) {
  rrect(o, .35, o.col || PCOL[i % PCOL.length], 'rgba(0,0,0,.35)');
  g.save(); g.translate(X(o.x), Y(o.y)); g.rotate(-(o.a || 0));
  g.fillStyle = 'rgba(20,30,40,.55)'; g.fillRect(-o.w * .08 * S, -o.h * .38 * S, o.w * .38 * S, o.h * .76 * S);
  g.restore();
}
function drawCar(p, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(X(p.x), Y(p.y)); g.rotate(-p.th);
  const L = car.L * S, W = car.W * S, r0 = -car.ro * S, wb = car.WB * S, tw = car.track / 2 * S, wr = (car.big ? .5 : .29) * S, ww = (car.big ? .28 : .18) * S;
  const wheel = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = '#111'; g.fillRect(-wr, -ww / 2, wr * 2, ww); g.restore(); };
  wheel(0, tw, 0); wheel(0, -tw, 0); const d = delta(car, notch); wheel(wb, -tw, d); wheel(wb, tw, d);
  g.beginPath(); const rr = .4 * S; g.moveTo(r0 + rr, -W / 2); g.arcTo(r0 + L, -W / 2, r0 + L, W / 2, rr); g.arcTo(r0 + L, W / 2, r0, W / 2, rr); g.arcTo(r0, W / 2, r0, -W / 2, rr * .7); g.arcTo(r0, -W / 2, r0 + L, -W / 2, rr * .7); g.closePath();
  g.fillStyle = car.body; g.fill(); g.strokeStyle = flash > 0 ? '#ff2a2a' : 'rgba(0,0,0,.5)'; g.lineWidth = flash > 0 ? 4 : 1.5; g.stroke();
  // windscreen, roof, rear window
  if (car.big) {   // bus seen from above: big front glass, white roof with a green band, roof-top air-con units
    g.fillStyle = '#1d2a33'; g.fillRect(r0 + L - .45 * S, -W * .44, .38 * S, W * .88);
    g.fillStyle = car.roof; g.fillRect(r0 + .15 * S, -W * .5, L - .6 * S, W * .12); g.fillRect(r0 + .15 * S, W * .38, L - .6 * S, W * .12);
    g.fillStyle = '#c9cfd3'; g.fillRect(r0 + L * .45, -W * .3, L * .22, W * .6); g.fillRect(r0 + L * .12, -W * .22, L * .12, W * .44);
  } else {
  g.fillStyle = '#1d2a33'; g.fillRect(r0 + L * .62, -W * .4, L * .13, W * .8); g.fillRect(r0 + L * .1, -W * .38, L * .09, W * .76);
  g.fillStyle = car.roof; g.fillRect(r0 + L * .19, -W * .42, L * .43, W * .84);
  }
  // headlights
  g.fillStyle = '#fff6c8'; g.fillRect(r0 + L - .1 * S, W * .28, .1 * S, W * .14); g.fillRect(r0 + L - .1 * S, -W * .42, .1 * S, W * .14);
  g.fillStyle = '#c21818'; g.fillRect(r0, W * .3, .08 * S, W * .12); g.fillRect(r0, -W * .42, .08 * S, W * .12);
  // rear axle marker (pivot)
  g.fillStyle = 'rgba(255,214,0,.9)'; g.beginPath(); g.arc(0, 0, .12 * S, 0, 7); g.fill();
  g.restore();
}
function predict(dir) {
  // paths of the rear inner wheel and the front outer corner for 3.5 m
  const d = delta(car, notch), out = [[], [], []]; let p = {...pose};
  const side = notch >= 0 ? 1 : -1;
  for (let s = 0; s <= 3.5; s += .1) {
    const c = Math.cos(p.th), sn = Math.sin(p.th), hw = car.track / 2, f = car.WB + car.fo, h = car.W / 2;
    out[0].push([p.x - sn * hw * side, p.y + c * hw * side]);                 // inner rear wheel
    out[1].push([p.x + c * f + sn * h * side, p.y + sn * f - c * h * side]);  // outer front corner
    out[2].push([p.x + sn * hw * side, p.y - c * hw * side]);                 // outer rear wheel
    p = move(car, p, d, dir * .1);
  }
  return out;
}
function line(P, col, w, dash) { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }
function draw() {
  if (!st) return;
  if (drawGL()) return;
  g.fillStyle = '#5d6166'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#6b7075'; g.fillRect(X(st.view.x0), Y(st.view.y1), (st.view.x1 - st.view.x0) * S, (st.view.y1 - st.view.y0) * S);
  // 1 m grid
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
  for (let x = Math.ceil(st.view.x0); x <= st.view.x1; x++) { g.beginPath(); g.moveTo(X(x), Y(st.view.y0)); g.lineTo(X(x), Y(st.view.y1)); g.stroke(); }
  for (let y = Math.ceil(st.view.y0); y <= st.view.y1; y++) { g.beginPath(); g.moveTo(X(st.view.x0), Y(y)); g.lineTo(X(st.view.x1), Y(y)); g.stroke(); }
  // goal
  const gl = st.goal; rrect(gl, .1, 'rgba(80,220,120,.18)');
  g.save(); g.setLineDash([8, 6]); rrect(gl, .1, null, 'rgba(120,255,160,.9)'); g.restore();
  // arrow showing the goal direction (front of the car)
  g.save(); g.translate(X(gl.x), Y(gl.y)); g.rotate(-gl.th); g.fillStyle = 'rgba(120,255,160,.6)';
  g.beginPath(); g.moveTo(.9 * S, 0); g.lineTo(.2 * S, .45 * S); g.lineTo(.2 * S, -.45 * S); g.fill(); g.restore();
  // painted lines
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(2, .12 * S);
  for (const [a, b, c, d] of st.lines) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); }
  // trail
  g.fillStyle = 'rgba(20,20,20,.35)';
  for (const [a, b, c, d] of trail) { g.fillRect(X(a) - 1.5, Y(b) - 1.5, 3, 3); g.fillRect(X(c) - 1.5, Y(d) - 1.5, 3, 3); }
  // obstacles
  st.obs.forEach((o, i) => {
    if (o.r) { g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(X(o.x), Y(o.y), o.r * S, 0, 7); g.fill(); g.strokeStyle = '#333'; g.stroke(); g.fillStyle = '#fff'; g.font = `${Math.max(10, .35 * S)}px sans-serif`; g.fillText('電柱', X(o.x) + o.r * S + 3, Y(o.y) + 4); }
    else if (o.kind === 'car') drawParked(o, i);
    else if (o.kind === 'kerb') rrect(o, 0, '#a7a49a', '#7c796f');
    else if (o.kind === 'pump') { rrect(o, 0, '#d9d4c8', '#6a655a'); g.fillStyle = '#d8261e'; for (const dx of [-.28, .28]) g.fillRect(X(o.x + dx * o.w) - .35 * S, Y(o.y) - .3 * S, .7 * S, .6 * S); g.fillStyle = '#fff'; g.font = `bold ${Math.max(10, .32 * S)}px sans-serif`; g.textAlign = 'center'; g.fillText('給油機', X(o.x), Y(o.y) + .12 * S); g.textAlign = 'left'; }
    else if (o.kind === 'pillar') rrect(o, 0, '#c9c4b6', '#4a463e');
    else if (o.kind === 'shop') { rrect(o, 0, o.col || '#3d6fb0', o.edge || '#22406a'); g.fillStyle = '#fff'; g.font = `bold ${Math.max(11, .5 * S)}px sans-serif`; g.textAlign = 'center'; g.fillText(o.label || 'コンビニ', X(o.x), Y(o.y) + .2 * S); if (o.label === 'お店') { g.fillStyle = '#ffcf3a'; g.fillText('窓口', X(o.x + o.w * .05), Y(o.y + o.h / 2) + .7 * S); } g.textAlign = 'left'; }
    else rrect(o, 0, '#8d8a80', '#5f5c54');
  });
  // prediction
  if (guide && !demo && !done) {
    const F = predict(1), B = predict(-1);
    line(F[0], 'rgba(90,170,255,.8)', 2.5); line(F[1], 'rgba(90,170,255,.9)', 2.5, [6, 5]);
    line(B[0], 'rgba(255,170,60,.85)', 2.5); line(B[1], 'rgba(255,170,60,.95)', 2.5, [6, 5]);
  }
  drawCar(pose); drawGaps(); drawSonar();
  // scale bar
  g.fillStyle = '#fff'; g.fillRect(12, cv.height - 16, S, 4); g.font = `${12 * Math.min(2, devicePixelRatio || 1)}px sans-serif`; g.fillText('1m', 14 + S, cv.height - 10);
}
// ---------------- 本物の3D（touring/park.js）の上に重ねる案内：枠・通り道・名前 ----------------
let gl3 = false; const FPS = /[?&]fps/.test(location.search) ? {n: 0, t: 0, s: ''} : null;   // ?fps で速さを表示
function carClip(grow) {   // 自分の車の形（案内の線は車の下にかくす）
  const off = (car.WB + car.fo - car.ro) / 2, c = Math.cos(pose.th), s = Math.sin(pose.th), k = 62 / 61.3, mx = cv.width / 2, my = cv.height / 2;
  const L = car.L / 2 + grow, W = car.W / 2 + grow, r = Math.min(.5, W * .6), P = [];
  for (const [u, v, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const t = (a + i / 4) * Math.PI / 2, x = u * (L - r) + Math.cos(t) * r, y = v * (W - r) + Math.sin(t) * r; P.push([pose.x + c * (off + x) - s * y, pose.y + s * (off + x) + c * y]); }
  return P.map(([x, y]) => [mx + (X(x) - mx) * k, my + (Y(y) - my) * k]);
}
function path2(P) { P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function way(P, col, w, dash) {   // 先へ行くほどうすくなる線
  const a = P[0], b = P[P.length - 1], gr = g.createLinearGradient(X(a[0]), Y(a[1]), X(b[0]), Y(b[1])); gr.addColorStop(0, `rgba(${col},.95)`); gr.addColorStop(.6, `rgba(${col},.85)`); gr.addColorStop(1, `rgba(${col},.25)`);
  g.lineCap = dash ? 'butt' : 'round'; g.lineJoin = 'round'; line(P, 'rgba(8,14,22,.30)', w + 2.4, dash); line(P, gr, w, dash);
}
function label(t, x, y) {
  const f = Math.round(11 * Math.min(2, devicePixelRatio || 1)); g.font = `700 ${f}px system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif`; const w = g.measureText(t).width + f, h = f * 1.7;
  x = Math.max(4, Math.min(cv.width - w - 4, x)); y = Math.max(h / 2 + 4, Math.min(cv.height - h / 2 - 4, y)); g.fillStyle = 'rgba(12,16,22,.72)'; g.beginPath(); if (g.roundRect) g.roundRect(x, y - h / 2, w, h, h / 2); else g.rect(x, y - h / 2, w, h); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, x + f / 2, y + 1); g.textBaseline = 'alphabetic';
}
function drawOver() {
  const u = Math.min(2, devicePixelRatio || 1), gl = st.goal; g.clearRect(0, 0, cv.width, cv.height);
  g.save(); g.beginPath(); g.rect(0, 0, cv.width, cv.height); path2(carClip(.02)); g.clip('evenodd');
  // タイヤの通ったあと
  if (trail.length > 1) for (const k of [0, 2]) { g.beginPath(); trail.forEach((t, i) => i && Math.hypot(t[0] - trail[i - 1][0], t[1] - trail[i - 1][1]) < 1.2 ? g.lineTo(X(t[k]), Y(t[k + 1])) : g.moveTo(X(t[k]), Y(t[k + 1]))); g.strokeStyle = 'rgba(12,12,14,.26)'; g.lineWidth = (car.big ? .26 : .16) * S; g.lineCap = 'butt'; g.lineJoin = 'round'; g.stroke(); }
  // 入れる枠と、車の前の向き
  rrect(gl, .16, 'rgba(70,235,130,.15)'); g.save(); g.lineCap = 'round'; g.setLineDash([.34 * S, .26 * S]); g.translate(X(gl.x), Y(gl.y)); g.rotate(-(gl.a || 0)); g.beginPath(); const gw = gl.w * S, gh = gl.h * S; if (g.roundRect) g.roundRect(-gw / 2, -gh / 2, gw, gh, .16 * S); else g.rect(-gw / 2, -gh / 2, gw, gh); g.strokeStyle = 'rgba(6,30,16,.35)'; g.lineWidth = 2.2 * u + 2; g.stroke(); g.strokeStyle = 'rgba(126,255,170,.95)'; g.lineWidth = 2.2 * u; g.stroke(); g.restore();
  g.save(); g.translate(X(gl.x), Y(gl.y)); g.rotate(-gl.th); g.lineCap = g.lineJoin = 'round'; g.setLineDash([]); for (const [w, c] of [[.26, 'rgba(6,30,16,.30)'], [.16, 'rgba(150,255,185,.92)']]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); for (const x of [.15, .75]) { g.moveTo((x - .1) * S, -.42 * S); g.lineTo((x + .32) * S, 0); g.lineTo((x - .1) * S, .42 * S); } g.stroke(); } g.restore();
  if (guide && !demo && !done) {
    const F = predict(1), B = predict(-1), w = 2 * u;
    way(B[0], '255,170,60', w); way(B[1], '255,170,60', w, [5 * u, 4 * u]); way(F[0], '96,178,255', w); way(F[1], '96,178,255', w, [5 * u, 4 * u]);
  }
  g.restore();
  for (const o of st.obs) { if (o.r) label('電柱', X(o.x) + (o.r + .15) * S, Y(o.y) - .55 * S); else if (o.kind === 'pump') label('給油機', X(o.x) + .55 * S, Y(o.y) - .1 * S); else if (o.kind === 'shop' && o.label === 'お店') label('窓口', X(o.x + o.w * .05) - 14 * u, Y(o.y + o.h / 2) - .9 * S); }
  // 後輪の軸（車はここを中心に回る）
  if (guide && !demo && !done) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X(pose.x), Y(pose.y), .10 * S + 1.4 * u, 0, 7); g.fill(); g.fillStyle = '#ffd600'; g.beginPath(); g.arc(X(pose.x), Y(pose.y), .10 * S, 0, 7); g.fill(); }
  drawGaps(); drawSonar();
  if (flash > 0) { g.beginPath(); path2(carClip(.06)); g.fillStyle = `rgba(255,30,30,${.35 * Math.min(1, flash * 2)})`; g.fill(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 3 * u; g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(11, cv.height - 17, S + 2, 6); g.fillStyle = '#fff'; g.fillRect(12, cv.height - 16, S, 4); g.font = `${12 * u}px sans-serif`; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 4; g.fillText('1m', 16 + S, cv.height - 10); g.shadowBlur = 0;
}
// 3Dで描けたら true。準備中は暗い画面、使えない端末ではこれまでの絵（false）
function drawGL() {
  if (!window.PARKGL || view3d) return false;
  const c = $('cvG'); if (!drawGL.on) { if (drawGL.on === 0) return false; const r = cv.getBoundingClientRect(); if (r.width < 10) return false; if (!PARKGL.init(c)) { drawGL.on = 0; return false; } drawGL.on = 1; }
  if (st.flipped && drawGL.rk !== car.id + st.id) { drawGL.rk = car.id + st.id; drawGL.raw = STAGES(car).find(s => s.id === st.id); }
  const q = PARKGL.render({car, st, raw: drawGL.raw, pose, delta: delta(car, notch), moving: demo ? 0 : moving, look: LOOK, view: {S, OX, OY, w: cv.width, h: cv.height, full: ZM.full}});
  if (q === null) { g.fillStyle = '#23272c'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.75)'; const f = 14 * Math.min(2, devicePixelRatio || 1); g.font = `600 ${f}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText('景色を準備しています…', cv.width / 2, cv.height / 2); g.textAlign = 'left'; return true; }
  const on = q === true; if (gl3 !== on) { gl3 = on; $('game').classList.toggle('gl', on); }
  if (on) { takeExtra(); drawOver(); }
  if (on && FPS) { const t = performance.now(); FPS.n++; if (t - FPS.t > 1000) { FPS.s = Math.round(FPS.n * 1000 / (t - FPS.t)) + 'コマ/秒'; FPS.n = 0; FPS.t = t; } if (FPS.s) label(FPS.s, cv.width, 30); }
  return on;
}
// ---------------- screens ----------------
const IMG = 'touring/assets/park/';
let scr = 'home';
function menuTo(s) {
  scr = s; $('menu').dataset.s = s; document.querySelectorAll('#menu .scr').forEach(e => { e.hidden = e.dataset.p !== s; });
  $('raceLink').hidden = s !== 'home'; $('mback').hidden = s === 'home'; $('mttl').textContent = {home: '', stages: 'ステージ', cars: '車をえらぶ', help: '操作のしかた'}[s]; $('wallet').hidden = s === 'cars' || s === 'help'; $('menu').scrollTop = menuTo.y && s === 'stages' ? menuTo.y : 0;
}
$('mback').onclick = () => menuTo('home'); $('goStages').onclick = () => { menuTo.y = 0; menuTo('stages'); }; $('goCars').onclick = () => menuTo('cars'); $('goHelp').onclick = () => menuTo('help'); $('carok').onclick = () => menuTo('home');
$('modesel').onclick = () => { hard = !hard; try { localStorage.setItem('mgp_park_hard', hard ? '1' : '0'); } catch (e) {} drawMenu(); };
$('flipsel').onclick = () => { flip = !flip; stages = getStages(); try { localStorage.setItem('mgp_park_flip', flip ? '1' : '0'); } catch (e) {} drawMenu(); };
function drawMenu() {
  $('wallet').innerHTML = `所持金<b>${yen(getMoney())}</b>`;
  $('carsel').innerHTML = Object.values(CARS).map(c => `<button class="cc${c === car ? ' sel' : ''}" data-c="${c.id}"><img src="${IMG}c_${c.id}.webp" alt=""><b>${c.name}</b><small>長さ ${c.L.toFixed(2)}m<br>小回り ${c.R}m</small></button>`).join('');
  document.querySelectorAll('#carsel .cc').forEach(b => b.onclick = () => { car = CARS[b.dataset.c]; stages = getStages(); try { localStorage.setItem('mgp_park_car', car.id); } catch (e) {} const y = $('menu').scrollTop; drawMenu(); $('menu').scrollTop = y; });
  $('carnm').textContent = car.name; $('carim').src = IMG + 'c_' + car.id + '.webp';
  const op = (id, on, b, u) => { const e = $(id); e.classList.toggle('hot', on); e.querySelector('b').textContent = b; e.querySelector('u').textContent = u; };
  op('modesel', hard, hard ? '上級' : 'ふつう', hard ? '線の案内なし' : '線の案内あり'); op('flipsel', flip, flip ? 'する' : 'しない', flip ? '鏡に映した道' : 'いつもの道');
  const got = stages.reduce((n, s) => n + (best[bk(s.id)] || 0), 0);
  $('stsum').textContent = `${stages.length}ステージ　★ ${got} / ${stages.length * 3}`;
  const tag = `${car.name}${hard ? '・上級' : ''}${flip ? '・左右反転' : ''}`;
  $('lblst').textContent = `${tag} の記録　★ ${got} / ${stages.length * 3}`; $('stlist').classList.toggle('flipd', flip);
  $('stlist').innerHTML = stages.map(s => {
    const sc = bestScore[bk(s.id)], b = best[bk(s.id)] || 0, par = SOL[car.id] && SOL[car.id][s.id] ? SOL[car.id][s.id].sw : '–';
    return `<button class="sc2${b === 3 ? ' clr' : ''}" data-s="${s.id}"><img src="${IMG}${car.big ? 'b' : 's'}${s.id}.webp" alt="" loading="lazy"><i>${s.id}</i><span class="in"><b>${s.name}</b><small>目標の切り返し ${par}回</small><em>${'★'.repeat(b)}${'☆'.repeat(3 - b)}${sc != null ? `<s>${sc}点</s>` : ''}</em></span></button>`;
  }).join('');
  document.querySelectorAll('.sc2').forEach(b => b.onclick = () => { run = null; menuTo.y = $('menu').scrollTop; play(+b.dataset.s); });
  const rec = kind => { const r = runBest[rk(kind)]; return r ? `<small class="rc">記録 ${r.score}点・${r.time}秒</small>` : ''; };
  $('runs').innerHTML = `<button class="mb run" data-r="five"><span class="tx"><b>選ばれし5ステージ</b><small>5つ続けて、合計点で勝負</small>${rec('five')}</span></button>` +
    `<button class="mb run" data-r="all"><span class="tx"><b>全ステージ通し</b><small>${stages.length}ステージ続けて、合計点で勝負</small>${rec('all')}</span></button>`;
  document.querySelectorAll('.mb.run').forEach(b => b.onclick = () => startRun(b.dataset.r));
}
function play(id) {
  st = stages.find(s => s.id === id); $('menu').hidden = true; $('game').hidden = false;
  $('stname').innerHTML = st.id + '. ' + st.name + (hard ? '<span class="hardtag">上級</span>' : '') + (flip ? '<span class="hardtag" style="background:#3a6fc0">反転</span>' : ''); zoomReset(); pose = {...st.start}; fit(); reset.fresh = true; reset();
  guide = !hard; $('guide').classList.toggle('sel', guide); if (window.PARK3D) PARK3D.reset(); setView3d(view3d);
}
function toMenu() { if (run) toMenu.to = 'home'; run = null; $('demo').hidden = false; $('game').hidden = true; $('menu').hidden = false; $('clear').hidden = true; $('cv3').hidden = true; demo = null; drawMenu(); menuTo(toMenu.to || 'stages'); toMenu.to = null; }
// ---------------- input ----------------
const hold = (el, on, off) => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); on(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { el.classList.remove('on'); off && off(); });
};
hold($('bL'), () => steer(1)); hold($('bR'), () => steer(-1));
// drag the big steering wheel with a thumb: every 90 degrees of rotation = one 1/4-turn notch
{
  const W = $('wheel'); let a0 = null, acc = 0, pid = null;
  const ang = e => { const r = W.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  W.addEventListener('pointerdown', e => { e.preventDefault(); W.setPointerCapture(e.pointerId); pid = e.pointerId; a0 = ang(e); acc = 0; W.classList.add('drag'); });
  W.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || a0 === null) return;
    const a = ang(e); let d = a - a0; if (d > 180) d -= 360; if (d < -180) d += 360; a0 = a; acc += d;
    while (acc >= 55) { const n0 = notch; steer(-1); acc -= 90; if (notch === n0) { acc = Math.min(acc, 20); break; } try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
    while (acc <= -55) { const n0 = notch; steer(1); acc += 90; if (notch === n0) { acc = Math.max(acc, -20); break; } try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
    W.style.transform = `rotate(${-notch * 90 + acc}deg)`;
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; a0 = null; acc = 0; W.classList.remove('drag'); W.style.transform = `rotate(${-notch * 90}deg)`; };
  W.addEventListener('pointerup', end); W.addEventListener('pointercancel', end); W.addEventListener('lostpointercapture', end);
}
hold($('bF'), () => drive(1), () => { moving = 0; }); hold($('bB'), () => drive(-1), () => { moving = 0; });
$('undo').onclick = undo; $('retry').onclick = reset; $('demo').onclick = startDemo; $('cdemo').onclick = startDemo;
$('cam3').onclick = () => setView3d(!view3d);
$('guide').onclick = () => { guide = !guide; $('guide').classList.toggle('sel', guide); };
const sonarBtn = () => { $('psonar').textContent = '🔊 近づくとピピピ：' + (SONAR.on ? 'オン' : 'オフ'); };
$('psonar').onclick = () => { SONAR.on = !SONAR.on; try { localStorage.setItem('mgp_park_sonar', SONAR.on ? '1' : '0'); } catch (e) {} sonarBtn(); sonarAudio(); }; sonarBtn();
$('tip').onclick = () => say(st.lesson, 7);
$('back').onclick = () => { if (!$('clear').hidden) return clearBack(); pause(true); };
// クリア画面で「もどる」：駐車ボーナスのときは駐車のメニューへ行かず、レースにもどる（直前の押しっぱなしは無視）
function clearBack() { if (BONUS) { if (Date.now() - (bonusClear.t || 0) > 1200) $('cmenu').click(); return; } toMenu(); }
$('presume').onclick = () => pause(false); $('pretry').onclick = () => { pause(false); reset(); }; $('pmenu').onclick = () => { pause(false); toMenu(); }; $('cmenu').onclick = toMenu; $('cretry').onclick = reset;
$('cnext').onclick = () => run ? play(run.list[run.idx]) : play(st.id + 1);
function startRun(kind) {
  const list = kind === 'all' ? stages.map(s => s.id) : FIVE[car.big ? 'bus' : 'normal'];
  run = {kind, list, idx: 0, total: 0, time: 0, bumps: 0, sid: null, title: kind === 'all' ? '全ステージ通し' : '選ばれし5ステージ'};
  play(list[0]);
}
const K = {};
addEventListener('keydown', e => {
  if (!$('menu').hidden && scr !== 'home' && (e.code === 'Escape' || e.code === 'Backspace')) { menuTo('home'); e.preventDefault(); return; }
  if ($('game').hidden || K[e.code]) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if ($('clear').hidden) pause(!paused); e.preventDefault(); return; }
  if (paused) return; K[e.code] = 1;
  if (e.code === 'ArrowLeft') steer(1); else if (e.code === 'ArrowRight') steer(-1);
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') drive(1); else if (e.code === 'ArrowDown' || e.code === 'KeyS') drive(-1);
  else if (['+', ';', '='].includes(e.key)) zoomTo(ZM.to * 1.7); else if (e.key === '-' || e.key === '_') zoomTo(ZM.to / 1.7);
  else if (e.code === 'KeyZ') undo(); else if (e.code === 'KeyR') reset(); else return;
  e.preventDefault();
});
addEventListener('keyup', e => { K[e.code] = 0; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) moving = 0; });
// 地図の枠の大きさが変わったら（ハンドルの文字で枠が縮む・画面の回転など）、絵の大きさを合わせ直してすぐ描く。しないと車が細長く・ひし形に歪む
const refit = () => { if (!st || !pose || $('game').hidden) return; fit(); if (!view3d) draw(); };
addEventListener('resize', refit);
if (window.ResizeObserver) new ResizeObserver(refit).observe(cv);
document.addEventListener('contextmenu', e => { if (!$('game').hidden) e.preventDefault(); });
document.addEventListener('selectstart', e => { if (!$('game').hidden) e.preventDefault(); });
// ---------------- game controller (Switch Pro コントローラー / Joy-Con / PS / Xbox) ----------------
// 右手の4つのボタンは、レースで合わせた位置（mgp_face）を使う：下＝前進（アクセル）、左＝ブレーキ、上＝バック、右＝予想線
// ZR＝前進、ZL＝バック、L＝1手戻す、−＝やり直し、R＝運転席の視点、＋＝一時停止。
// ハンドル：十字キー／スティックの左右を押すと1/4回転、押しっぱなしで連続、ぐるぐる回すと回した分だけ回る（90°で1/4回転）
// メニューはスティックで選んで右のボタンで決定、下のボタンでもどる
let FACE = {R: 1, D: 0, L: 2, U: 3};
try { const f = JSON.parse(localStorage.getItem('mgp_face') || 'null'); if (f && [f.R, f.D, f.L, f.U].every(n => Number.isInteger(n))) FACE = f; } catch (e) {}
const gp = {prev: [], sx: 0, rep: 0, repFirst: true, focus: null, idx: 0, drive: 0, a0: null, acc: 0, dir0: null, holdT: 0};
addEventListener('gamepadconnected', () => say('🎮 コントローラーをつなぎました', 2));
function gpTargets() {
  const root = !$('pause').hidden ? $('pause') : !$('clear').hidden ? $('clear') : !$('menu').hidden ? $('menu') : null;
  if (!root) return [];
  return [...root.querySelectorAll('button, a')].filter(b => b.offsetParent !== null && !b.disabled);
}
function gpFocus(b) {
  if (gp.focus) gp.focus.classList.remove('gpfocus');
  gp.focus = b; if (b) { b.classList.add('gpfocus'); b.scrollIntoView({block: 'nearest'}); gp.idx = Math.max(0, gpTargets().indexOf(b)); }
}
// ハンドル操作：方向（十字キー or スティック）の角度の変化を積み上げる
function gpWheel(dx, dy, dt) {
  const on = Math.hypot(dx, dy) > .6;
  if (!on) { gp.a0 = null; gp.acc = 0; gp.dir0 = null; gp.holdT = 0; return; }
  const a = Math.atan2(dy, dx) * 180 / Math.PI;   // 画面の向き：時計回りで増える
  const horiz = Math.abs(dx) > .6 && Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
  if (gp.a0 === null) {   // 押した瞬間：左右なら1/4回転
    gp.a0 = a; gp.acc = 0; gp.dir0 = horiz; gp.holdT = 0;
    if (horiz) steer(-horiz);
    return;
  }
  let d = a - gp.a0; if (d > 180) d -= 360; if (d < -180) d += 360; gp.a0 = a;
  if (Math.abs(d) > .5) { gp.acc += d; gp.holdT = 0; }
  while (gp.acc >= 80) { steer(-1); gp.acc -= 90; }   // 時計回り＝右へ
  while (gp.acc <= -80) { steer(1); gp.acc += 90; }
  // 左右に押しっぱなし：少し待ってから、ぐるぐる連続で回す
  if (horiz && horiz === gp.dir0 && Math.abs(gp.acc) < 30) {
    gp.holdT += dt;
    if (gp.holdT > .35) { steer(-horiz); gp.holdT = .35 - .11; }
  } else if (!horiz) gp.holdT = 0;
}
function gpPoll(dt) {
  const list = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  if (!list.length) return;
  const B = [], ax = [0, 0];
  for (const g of list) {
    g.buttons.forEach((b, i) => { B[i] = B[i] || b.pressed || b.value > .5; });
    if (Math.abs(g.axes[0] || 0) > Math.abs(ax[0])) ax[0] = g.axes[0] || 0;
    if (Math.abs(g.axes[1] || 0) > Math.abs(ax[1])) ax[1] = g.axes[1] || 0;
  }
  const hit = i => B[i] && !gp.prev[i];
  const px = (B[15] ? 1 : 0) - (B[14] ? 1 : 0), py = (B[13] ? 1 : 0) - (B[12] ? 1 : 0);
  const useStick = !px && !py, wx = useStick ? ax[0] : px, wy = useStick ? ax[1] : py;
  const sx = (Math.abs(ax[0]) > .6 ? Math.sign(ax[0]) : 0) || px;
  const sy = (Math.abs(ax[1]) > .6 ? Math.sign(ax[1]) : 0) || py;
  const playing = !$('game').hidden && $('clear').hidden && !paused;
  if (playing) {
    gpFocus(null);
    gpWheel(wx, wy, dt);
    gp.sx = sx;
    const brake = B[FACE.L];
    const d = brake ? 0 : B[FACE.D] || B[7] ? 1 : B[FACE.U] || B[6] ? -1 : 0;
    if (d && d !== gp.drive) drive(d);
    if (!d && gp.drive) moving = 0;
    gp.drive = d;
    if (hit(4)) undo(); if (hit(8)) reset(); if (hit(5)) setView3d(!view3d); if (hit(FACE.R)) $('guide').click(); if (hit(10) || hit(11)) zoomTo(ZM.to >= ZM.max - .01 ? 1 : ZM.to * 1.7);   // スティックの押しこみ＝ズーム
    if (hit(9)) pause(true);
    gp.prev = B; return;
  }
  gp.a0 = null;
  if (gp.drive) { moving = 0; gp.drive = 0; }
  gp.sx = sx;
  if (hit(9) && paused) { pause(false); gp.prev = B; return; }
  const dir = sy || sx;
  if (dir) { gp.rep -= dt; if (gp.rep <= 0) { const t = gpTargets(); if (t.length) { let i = t.indexOf(gp.focus); i = i < 0 ? (dir > 0 ? 0 : t.length - 1) : Math.max(0, Math.min(t.length - 1, i + dir)); gpFocus(t[i]); } gp.rep = gp.repFirst ? .32 : .16; gp.repFirst = false; } }
  else { gp.rep = 0; gp.repFirst = true; }
  if (hit(FACE.R)) { const t = gpTargets(); if (!t.includes(gp.focus)) gpFocus(t.find(b => /^(cnext|presume)$/.test(b.id) && !b.hidden) || t[0]); else gp.focus.click(); }
  if (hit(FACE.D)) { if (!$('menu').hidden) { if (scr !== 'home') menuTo('home'); } else if (paused) pause(false); else if (!$('clear').hidden) clearBack(); }
  if (gp.focus && !gpTargets().includes(gp.focus)) { const t = gpTargets(); gpFocus(!gp.focus.isConnected && t.length ? t[Math.min(gp.idx, t.length - 1)] : null); }
  gp.prev = B;
}
drawMenu(); requestAnimationFrame(frame);
// ---- レースのゴール後に呼ばれる「駐車ボーナス」（parking.html?bonus=1&car=…）：ランダムで1ステージ ----
if (BONUS) {
  const Q = new URLSearchParams(location.search), qc = Q.get('car'); if (CARS[qc]) car = CARS[qc];
  flip = Q.has('flip') ? Q.get('flip') === '1' : Math.random() < .5; hard = false; stages = getStages();
  const pool = stages.filter(s => s.id <= 18 || car.big), want = +Q.get('stage');
  run = null; play((stages.find(s => s.id === want && (s.id <= 18 || car.big)) || pool[Math.floor(Math.random() * pool.length)]).id);
  if (BONUS_VS) {   // 対戦：90秒以内に入れる
    const tag = document.createElement('div'); tag.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);background:#c0392b;color:#fff;font-weight:900;padding:4px 12px;border-radius:12px;z-index:50;font-size:15px';
    document.body.appendChild(tag); const t0 = Date.now();
    BONUS_VS.iv = setInterval(() => {
      const left = Math.max(0, 90 - (Date.now() - t0) / 1000); tag.textContent = '🅿️ 対戦の駐車　のこり ' + Math.ceil(left) + '秒';
      if (left <= 0 && !done) { clearInterval(BONUS_VS.iv); say('時間切れ！', 3); parent.postMessage({type: 'mgp_park_bonus', ok: false, timeout: true, close: true}, '*'); }
    }, 250);
  }
  $('prace').hidden = true; $('pmenu').textContent = '駐車をとばす（レースにもどる）';
  $('pmenu').onclick = () => { pause(false); parent.postMessage({type: 'mgp_park_bonus', ok: false, skip: true, close: true}, '*'); };
  say('🅿️ 駐車ボーナス！ ' + st.name + '。うまく入れるほど賞金アップ', 5);
  try { window.focus(); } catch (e) {}
}
function bonusClear(score, ex) {
  if (BONUS_VS) clearInterval(BONUS_VS.iv);
  bonusClear.t = Date.now();
  const money = Math.max(0, score) * 30;
  const pz = document.querySelector('#cinfo .prize'); if (pz) pz.innerHTML = `💴 駐車ボーナス <b>+¥${money.toLocaleString('ja-JP')}</b><br><small>レースの賞金に加算されます</small>`;
  $('cnext').hidden = $('cdemo').hidden = $('cretry').hidden = true; $('cmenu').textContent = 'レースにもどる';
  const msg = Object.assign({type: 'mgp_park_bonus', ok: true, score, money, stage: st.name, sw, contact, tm}, ex || {});
  if (BONUS_VS) { if (pz) pz.innerHTML = '🅿️ 駐車完了！ レースの点と合わせて順位が決まります'; parent.postMessage(msg, '*'); $('cmenu').textContent = '結果を見る'; }
  $('cmenu').onclick = () => parent.postMessage(Object.assign({}, msg, {close: true}), '*');
}

window.__park = {ZM, zoomTo, allObs, SONAR, sonar, get pose() { return pose; }, get notch() { return notch; }, get moving() { return moving; }, get sw() { return sw; }, play, steer, drive, get done() { return done; }, startDemo, get demo() { return demo; }, _setPose(p) { pose = p; }, get tm() { return tm; }};
})();
