// MINI・グランプリ 駐車チャレンジ — physics core (shared by the page and the offline solver)
// units: metres, radians. pose = rear-axle centre (x, y) + heading th (0 = +x, CCW positive)
(function (G) {
const CARS = {
  // 寸法はメーカー公表値（2026-11-29に確認）。最小回転半径が公表されていないものは推定値
  // 軽バン: スズキ エブリイ DA17V（全長3,395 全幅1,475 WB2,430 最小回転半径4.1m）
  van:   {id: 'van',   name: 'スズキ エブリイ', L: 3.395, W: 1.475, WB: 2.43, fo: .55, R: 4.1, lock: 3.4, body: '#e4dcc4', roof: '#e4dcc4'},
  // ピカデリー = MINI クーパー 5ドア F55 後期（全長4,023 全幅1,727 WB2,567 回転直径11.1m→半径約5.5m）
  picc:  {id: 'picc',  name: 'MINI ピカデリー', L: 4.023, W: 1.727, WB: 2.567, fo: .81, R: 5.5, lock: 2.5, body: '#b81a16', roof: '#f0f0ec'},
  // ローバーMINI クーパー1.3i（全長3,075 全幅1,440 WB2,035。最小回転半径は日本カタログ未公表→推定4.3m）
  rover: {id: 'rover', name: 'ローバーMINI',   L: 3.075, W: 1.44, WB: 2.035, fo: .55, R: 4.3, lock: 2.3, body: '#0b3a24', roof: '#efefea'},
  // セダン: トヨタ クラウン 220系 2WD（全長4,910 全幅1,800 WB2,920 最小回転半径5.3m）
  sedan: {id: 'sedan', name: 'トヨタ クラウン', L: 4.91, W: 1.80, WB: 2.92, fo: .97, R: 5.3, lock: 2.8, body: '#eeeee8', roof: '#eeeee8'},
  // ミニバン: トヨタ ヴェルファイア 40系（全長4,995 全幅1,850 WB3,000 最小回転半径5.9m。フロントオーバーハングは推定）
  vell:  {id: 'vell',  name: 'トヨタ ヴェルファイア', L: 4.995, W: 1.85, WB: 3.0, fo: 1.0, R: 5.9, lock: 3.0, body: '#efeee9', roof: '#efeee9'},
  // 路線バス: いすゞ エルガ N尺（全長10,430 全幅2,485 WB5,300。最小回転半径は推定8.3m）
  bus:   {id: 'bus',   name: 'いすゞ エルガ（路線バス）', L: 10.43, W: 2.485, WB: 5.3, fo: 2.4, R: 8.3, lock: 5.5, body: '#e9eef0', roof: '#2f7d4f', big: true},
};
for (const k in CARS) {
  const c = CARS[k]; c.ro = c.L - c.WB - c.fo; c.track = c.W - .2;
  const rr = Math.sqrt(c.R * c.R - c.WB * c.WB) - c.track / 2;   // turning radius of the rear-axle centre at full lock
  c.dmax = Math.atan(c.WB / rr); c.Rmin = rr;
  c.notches = Math.round(c.lock / 2 * 4);   // 1/4-turn notches from centre to full lock
}
function delta(car, notch) { return car.dmax * notch / car.notches; }
// move along an arc by ds (signed) with steering angle d
function move(car, p, d, ds) {
  if (Math.abs(d) < 1e-6) return {x: p.x + Math.cos(p.th) * ds, y: p.y + Math.sin(p.th) * ds, th: p.th};
  const k = Math.tan(d) / car.WB, th2 = p.th + k * ds;
  return {x: p.x + (Math.sin(th2) - Math.sin(p.th)) / k, y: p.y - (Math.cos(th2) - Math.cos(p.th)) / k, th: th2};
}
function corners(car, p, m = 0) {
  const c = Math.cos(p.th), s = Math.sin(p.th), f = car.WB + car.fo + m, r = -car.ro - m, h = car.W / 2 + m;
  return [[f, h], [f, -h], [r, -h], [r, h]].map(([a, b]) => [p.x + a * c - b * s, p.y + a * s + b * c]);
}
function rectPts(o) {
  const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), hw = o.w / 2, hh = o.h / 2;
  return [[hw, hh], [-hw, hh], [-hw, -hh], [hw, -hh]].map(([a, b]) => [o.x + a * c - b * s, o.y + a * s + b * c]);
}
function sat(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4], nx = y1 - y2, ny = x2 - x1;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, y] of A) { const v = x * nx + y * ny; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const [x, y] of B) { const v = x * nx + y * ny; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
function circRect(o, R) {
  // circle o {x,y,r} vs convex quad R
  let inside = true, best = 1e9;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = R[i], [x2, y2] = R[(i + 1) % 4];
    const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((o.x - x1) * dx + (o.y - y1) * dy) / (dx * dx + dy * dy)));
    const ex = x1 + dx * t - o.x, ey = y1 + dy * t - o.y; best = Math.min(best, Math.hypot(ex, ey));
    if ((dx * (o.y - y1) - dy * (o.x - x1)) < 0) inside = false;
  }
  return inside || best < o.r;
}
function hits(car, p, obs, m = 0) {
  const C = corners(car, p, m);
  for (const o of obs) {
    if (o.r) { if (circRect(o, C) || circRect(o, C.slice().reverse())) return o; }
    else if (sat(C, o.pts || (o.pts = rectPts(o)))) return o;
  }
  return null;
}
function inRect(pt, o) {
  const c = Math.cos(-(o.a || 0)), s = Math.sin(-(o.a || 0)), dx = pt[0] - o.x, dy = pt[1] - o.y;
  const u = dx * c - dy * s, v = dx * s + dy * c; return Math.abs(u) <= o.w / 2 && Math.abs(v) <= o.h / 2;
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function inGoal(car, p, st) {
  const g = st.goal; if (!corners(car, p).every(pt => inRect(pt, g))) return false;
  return Math.abs(angDiff(p.th, g.th)) < (g.tol || 6) * Math.PI / 180;
}

// ---------------- stages (built per car, metres) ----------------
const parked = (x, y, a, L = 4.2, W = 1.75, col) => ({x, y, w: L, h: W, a, kind: 'car', col});
const wall = (x, y, w, h, kind = 'wall') => ({x, y, w, h, a: 0, kind});
function STAGES(car) {
  if (car.big) return BUS_STAGES(car);
  const S = [];
  // the world scales with the car: kei-sized lot for the van, roomier one for the sedan (picc = 1)
  const k = car.L / 4.023, ka = 1 + (k - 1) * .35, kw = car.W / 1.727, nb = (x, y, a) => parked(x, y, a, car.L * 1.05, car.W * 1.0);
  // ① straight back into a bay (rear wheels lead; small corrections)
  {
    const bw = 2.6 * kw, bd = 5.2 * k;
    S.push({id: 1, name: 'まっすぐバック', sub: '後ろから入れる基本',
      lesson: 'バックでは後輪が軸になって、前が大きく振られます。ハンドルは少しだけ、ゆっくり下がりましょう。',
      view: {x0: -6 * kw, y0: -1, x1: 6 * kw, y1: 14 * k},
      obs: [wall(0, -.6, 12 * kw, 1.2), nb(-bw, bd / 2 + .3, Math.PI / 2), nb(bw, bd / 2 + .3, Math.PI / 2), wall(-6.3 * kw, 7 * k, .6, 16 * k), wall(6.3 * kw, 7 * k, .6, 16 * k)],
      lines: [[-bw / 2, 0, -bw / 2, bd], [bw / 2, 0, bw / 2, bd]],
      start: {x: .7 * kw, y: bd + 3.4 * k, th: Math.PI / 2 + .12},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ② bay parking with one 切り返し: aisle → swing out forward → reverse in
  {
    const bw = 2.5 * kw, bd = 5.0 * k, aisle = 6.0 * k;
    const obs = [wall(0, -.6, 24 * k, 1.2), wall(0, bd + aisle + .6, 24 * k, 1.2)];
    for (const j of [-3, -2, -1, 1, 2, 3]) obs.push(nb(j * bw, bd / 2 + .2, Math.PI / 2));
    const lines = []; for (let k = -3.5; k <= 3.5; k++) lines.push([k * bw, 0, k * bw, bd]);
    S.push({id: 2, name: '切り返し1回の車庫入れ', sub: '前に振ってからバック',
      lesson: '通路でいったん前に斜め（約45度）に出て、反対にハンドルを切ってバック。入口の角を後輪がかすめないように。',
      view: {x0: -10 * k, y0: -1, x1: 10 * k, y1: bd + aisle + 1.2},
      obs, lines, start: {x: -5.5 * k, y: bd + aisle / 2 - .4 * k, th: 0},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ③ parallel parking: gap of ~1.5x the car length along a kerb
  {
    const gap = Math.max(car.L * 1.45, car.L + 1.6), lane = 3.2 * kw, gh = Math.max(2.0, car.W + .4);
    const y = 1.1, fx = gap / 2 + car.L * .55, rx = -gap / 2 - car.L * .55;
    S.push({id: 3, name: '縦列駐車', sub: '車の長さの約1.5倍のすき間',
      lesson: '前の車と並んで止まり、まっすぐ下がって、ハンドルいっぱいでバック。斜めになったら戻して下がり、反対いっぱいで平行に。',
      view: {x0: -11 * k, y0: -1.2, x1: 11 * k, y1: 2.2 + lane * 2},
      obs: [wall(0, -.5, 30 * k, 1.0, 'kerb'), nb(fx, y, 0), nb(rx, y, 0), wall(0, 2.2 + lane * 2 + .4, 30 * k, .8)],
      lines: [[-gap / 2, 2.2, gap / 2, 2.2]],
      start: {x: fx - 1.2, y: 2.2 + lane / 2 + .5, th: 0},
      goal: {x: 0, y: .1 + gh / 2, w: gap, h: gh, a: 0, th: 0, tol: 5}});
  }
  // ④ getting out of a tight bay: neighbours both sides, wall across a narrow aisle
  {
    const bw = 2.3 * kw, bd = 5.0 * k, aisle = 3.9 * ka;
    const obs = [wall(0, -.6, 24 * k, 1.2), wall(0, bd + aisle + .6, 24 * k, 1.2), wall(-9.3 * k, 5 * k, .6, 14 * k)];
    for (const j of [-2, -1, 1, 2]) obs.push(nb(j * bw, bd / 2 + .2, Math.PI / 2));
    const lines = []; for (let k = -2.5; k <= 2.5; k++) lines.push([k * bw, 0, k * bw, bd]);
    S.push({id: 4, name: '狭い駐車場から出る', sub: '両どなりに車、前は壁',
      lesson: '前輪より先に後輪が内側を通ります（内輪差）。となりの車の角を越えるまでまっすぐ出て、それから切りましょう。',
      view: {x0: -9.6 * k, y0: -1, x1: 9.6 * k, y1: bd + aisle + 1.2},
      obs, lines, start: {x: 0, y: car.ro + .5, th: Math.PI / 2},
      goal: {x: 7.4 * k, y: bd + aisle / 2, w: 4.4 * k, h: aisle, a: 0, th: 0, tol: 12}});
  }
  // ⑤ three-point turn on a narrow road
  {
    const road = Math.max(car.Rmin + 2.2, 5.6) + Math.max(0, car.L - 3.875) * .5;
    S.push({id: 5, name: '狭い道でUターン', sub: '切り返して向きを変える',
      lesson: '前に出るときは右いっぱい、下がるときは左いっぱい。端に近づいたら止まって、止まったままハンドルを切り替えます。',
      view: {x0: -9 * k, y0: -1, x1: 9 * k, y1: road + 1},
      obs: [wall(0, -.5, 20 * k, 1.0, 'kerb'), wall(0, road + .5, 20 * k, 1.0, 'kerb')],
      lines: [[-9 * k, road / 2, 9 * k, road / 2]],
      start: {x: -2.5 * k, y: 1.2, th: 0},
      goal: {x: 0, y: road * .72, w: 8 * k, h: road * .52, a: 0, th: Math.PI, tol: 10}});
  }
  // ⑥ home garage off a narrow lane, with a utility pole at the corner
  {
    const lane = 4.2 * kw, gw = 2.7 * kw, gd = 5.4 * k;
    const obs = [wall(-(gw / 2 + 3.9), -gd / 2, 7.8, gd + .1), wall(gw / 2 + 3.9, -gd / 2, 7.8, gd + .1), wall(0, -gd - .3, gw + .4, .6),
      wall(0, lane + .4, 24 * k, .8), {x: gw / 2 + .55, y: .45, r: .2, kind: 'pole'}];
    S.push({id: 6, name: '電柱のある自宅車庫', sub: '狭い道から一発…は無理',
      lesson: '電柱の横を前の角が通るときがいちばん危ない。何度切り返してもOK。まずバックで入れられる角度を作りましょう。',
      view: {x0: -9 * k, y0: -gd - .8, x1: 9 * k, y1: lane + 1},
      obs, lines: [], start: {x: -6.2 * k, y: lane / 2, th: 0},
      goal: {x: 0, y: -gd / 2 + .1, w: gw - .1, h: gd - .2, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ⑦ convenience store: drive in forwards, nose to the shop
  {
    const bw = 2.5 * kw, bd = 5.0 * k, aisle = 6.2 * ka;
    const obs = [wall(0, -.6, 26 * k, 1.2, 'shop'), wall(0, bd + aisle + .6, 26 * k, 1.2)];
    for (const j of [-3, -2, -1, 1, 2, 3]) obs.push(nb(j * bw, bd / 2 + .2, -Math.PI / 2));
    const lines = []; for (let j = -3.5; j <= 3.5; j++) lines.push([j * bw, 0, j * bw, bd]);
    S.push({id: 7, name: 'コンビニに前向き駐車', sub: 'お店に向かって前から入れる',
      lesson: '前から入れると、後輪が前輪より内側を通ります（内輪差）。となりの車の角に後輪が寄るので、通路の反対側までふくらんでから切りましょう。',
      view: {x0: -11 * k, y0: -1.2, x1: 11 * k, y1: bd + aisle + 1.2},
      obs, lines, start: {x: -7.5 * k, y: bd + aisle * .62, th: 0},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: -Math.PI / 2, tol: 5}});
  }
  // ⑧ angled bays (60 degrees), reverse in
  {
    const A = Math.PI / 3, bw = 2.6 * kw, bd = 5.2 * k, dx = bw / Math.sin(A), aisle = 5.0 * ka, top = Math.sin(A) * bd;
    const ca = Math.cos(A), sa = Math.sin(A), ctr = j => [j * dx + ca * bd / 2, sa * bd / 2];
    const obs = [wall(0, -1.3, 30 * k, 1.2), wall(0, top + aisle + .6, 30 * k, 1.2)];
    for (const j of [-3, -2, -1, 1, 2]) { const [x, y] = ctr(j); obs.push(nb(x, y + .05, A)); }
    const lines = []; for (let j = -3.5; j <= 2.5; j++) lines.push([j * dx, 0, j * dx + ca * bd, sa * bd]);
    const [gx, gy] = ctr(0);
    S.push({id: 8, name: '斜めの駐車場', sub: '60度のななめ枠にバック',
      lesson: 'ななめ枠は、枠の向きに合わせて車を斜めに置いてから下がると楽。枠の線と車がまっすぐ重なってからバックしましょう。',
      view: {x0: -11 * k, y0: -1.8, x1: 11 * k, y1: top + aisle + 1.2},
      obs, lines, start: {x: -8 * k, y: top + aisle * .55, th: 0},
      goal: {x: gx, y: gy, w: bd, h: bw - .1, a: A, th: A, tol: 6}});
  }
  // ⑨ multi-storey car park: concrete pillars at the front of the bays
  {
    const bw = 2.6 * kw, bd = 5.0 * k, aisle = 5.6 * ka;
    const obs = [wall(0, -.6, 26 * k, 1.2), wall(0, bd + aisle + .6, 26 * k, 1.2)];
    for (const j of [-3, -2, -1, 1, 2, 3]) obs.push(nb(j * bw, bd / 2 + .1, Math.PI / 2));
    for (const j of [-.5, .5, -2.5, 2.5]) obs.push(wall(j * bw, bd - .4, .55, .55, 'pillar'));
    const lines = []; for (let j = -3.5; j <= 3.5; j++) lines.push([j * bw, 0, j * bw, bd]);
    S.push({id: 9, name: '柱のある立体駐車場', sub: '枠の入口に太い柱',
      lesson: '柱は動かない分、となりの車よりやっかい。バックで入るときは、柱の横を「後輪」ではなく「前の角」が通るときに気をつけて。',
      view: {x0: -11 * k, y0: -1.2, x1: 11 * k, y1: bd + aisle + 1.2},
      obs, lines, start: {x: -6.5 * k, y: bd + aisle / 2, th: 0},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ⑩ driving-school crank: left then right through a narrow right-angle course
  {
    const w = car.R > 5.6 ? 4.3 : 3.7, Y = 7, X2 = 15;   // big minivans get a wider course; otherwise the course is the same size for every car: small cars have it easier
    const obs = [wall((w - 17 * k) / 2, -1, w + 17 * k, 2), wall(X2 / 2 + w, Y / 2 - 1, X2, Y + 2),
      wall(-8 * k, (w + Y + w + 2) / 2, 16 * k, Y + 2), wall(X2 / 2, Y + w + 1, X2 + 2, 2)];
    S.push({id: 10, name: 'クランク', sub: '教習所のカクカク道',
      lesson: '角で曲がり始めるのが早いと後輪が内側の縁に乗ります。前輪が角を過ぎるまで待ってから大きく。外側の前の角もはみ出しやすいので注意。',
      view: {x0: -12 * k, y0: -1.2, x1: X2 + 1, y1: Y + w + 1.4},
      obs, lines: [], start: {x: -9 * k, y: w / 2, th: 0},
      goal: {x: X2 - 2.6 * k, y: Y + w / 2, w: 5.2 * k, h: w, a: 0, th: 0, tol: 10}});
  }
  // ⑪ tight parallel parking: gap only ~1.2 m longer than the car
  {
    const gap = car.L * 1.33, lane = 3.0 * kw, gh = Math.max(2.0, car.W + .4);
    const y = 1.1, fx = gap / 2 + car.L * .55, rx = -gap / 2 - car.L * .55;
    S.push({id: 11, name: 'ぎりぎりの縦列駐車', sub: 'すき間は車の長さの1.3倍だけ',
      lesson: '一度で入れようとせず、前後に小さく何度も切り返して、少しずつ縁石に寄せます。止まってからハンドルを切るのがコツ。',
      view: {x0: -10 * k, y0: -1.2, x1: 10 * k, y1: 2.2 + lane * 2},
      obs: [wall(0, -.5, 30 * k, 1.0, 'kerb'), nb(fx, y, 0), nb(rx, y, 0), wall(0, 2.2 + lane * 2 + .4, 30 * k, .8)],
      lines: [[-gap / 2, 2.2, gap / 2, 2.2]],
      start: {x: fx - car.L * .3, y: 2.2 + lane / 2 + .3, th: 0},
      goal: {x: 0, y: .1 + gh / 2, w: gap, h: gh, a: 0, th: 0, tol: 5}});
  }
  // ⑫ dead end: use a side driveway to turn round
  {
    const rw = 4.0 * ka, dw = 3.2 * kw, dd = 5.5 * k, D = 3 * k, E = D + dw + 2.5 * k;
    const obs = [wall(-14 * k, -.5, 2 * (D + 14 * k), 1.0, 'kerb'), wall(D + dw + (E - D - dw) / 2 + .1, -.5, E - D - dw + .2, 1.0, 'kerb'),
      wall(D - .5, -dd / 2, 1.0, dd, 'wall'), wall(D + dw + .5, -dd / 2, 1.0, dd, 'wall'), wall(D + dw / 2, -dd - .3, dw + 2, .6),
      wall(E + .5, rw / 2, 1.0, rw + 2), wall((E - 14 * k) / 2, rw + .5, E + 14 * k, 1.0, 'kerb')];
    S.push({id: 12, name: '行き止まりで方向転換', sub: '横の車庫を借りて向きを変える',
      lesson: '細い道でのUターンは無理。わき道や車庫の入口にいったんバックで入れて、前に出ながら反対へ曲がるのが早道です。',
      view: {x0: -12 * k, y0: -dd - .8, x1: E + 1.2, y1: rw + 1.2},
      obs, lines: [[-12 * k, rw / 2, E, rw / 2]], start: {x: -4 * k, y: rw * .45, th: 0},
      goal: {x: -6.5 * k, y: rw / 2, w: 9 * k, h: rw, a: 0, th: Math.PI, tol: 12}});
  }
  // ⑬ petrol station: stop with the fuel-lid side close to the pump island
  {
    const isl = 6.5 * k, gy = .6 + .1 + (car.W + .5) / 2, glen = car.L + 1.2, isl2 = gy + (car.W + .5) / 2 + 3.4 * ka;
    const obs = [wall(0, 0, isl, 1.2, 'pump'), wall(0, isl2, isl, 1.2, 'pump'),
      nb(glen / 2 + car.L * .55 + .4, gy, 0), nb(-3 * k, isl2 + .6 + .2 + car.W / 2, 0), Object.assign(wall(0, isl2 + car.W + 2.2, 30 * k, 1.0, 'shop'), {label: 'スタンドの事務所'})];
    S.push({id: 13, name: 'ガソリンスタンド', sub: '給油機に右側をぴったり寄せる',
      lesson: '給油口側（右）を給油機から50cm以内に。前には給油中の車。早めに寄せ始めて、まっすぐに戻してから止まりましょう。',
      view: {x0: -11 * k, y0: -1.5, x1: 11 * k, y1: isl2 + car.W + 2.8},
      obs, lines: [], start: {x: -9 * k, y: gy + 1.9 * ka, th: 0},
      goal: {x: 0, y: gy, w: glen, h: car.W + .5, a: 0, th: 0, tol: 4}});
  }
  // ⑭ drive-through: turn right round the building and stop with the driver's window at the counter
  {
    const lw = 4.0 * ka, B = 8 * k;
    const obs = [Object.assign(wall(B / 2, -B / 2, B, B, 'shop'), {label: 'お店'}), wall(-lw - .5, -B / 2 + lw / 2, 1.0, B + lw + 2), wall(B / 2 - lw / 2, lw + .5, B + lw + 2, 1.0)];
    S.push({id: 14, name: 'ドライブスルー', sub: '角を曲がって窓口にぴったり',
      lesson: '右に曲がるとき、右の後輪がお店の角に寄ります（内輪差）。角を前輪がすぎてから切り始め、窓口では右側をお店に50cmまで寄せます。',
      view: {x0: -lw - 1.2, y0: -B - .5, x1: B + .5, y1: lw + 1.2},
      obs, lines: [[B * .55 + car.L * .05 - .5, .08, B * .55 + car.L * .05 + .5, .08]], start: {x: -lw / 2, y: -B + car.ro + .3, th: Math.PI / 2},
      goal: {x: B * .55, y: .25 + (car.W + .5) / 2, w: car.L + 1.4, h: car.W + .5, a: 0, th: 0, tol: 5}});
  }
  // ⑮ passing place on a narrow lane: pull into the lay-by to let an oncoming car through
  {
    const rw = 3.4 * ka, pl = car.L * 1.8, pd = car.W + .9;
    const obs = [wall(pl / 2, -.5, 60, 1.0, 'kerb'), wall(-15, rw + .5, 30, 1.0, 'kerb'), wall(pl + 15, rw + .5, 30, 1.0, 'kerb'),
      wall(pl / 2, rw + pd + .5, pl + 2, 1.0), wall(-.5, rw + pd / 2, 1.0, pd + 1), wall(pl + .5, rw + pd / 2, 1.0, pd + 1), nb(pl + 3.2 * k, rw / 2, Math.PI)];
    S.push({id: 15, name: '狭い道のすれ違い', sub: '待避所に入って道をゆずる',
      lesson: '左の待避所（くぼみ）に入って、対向車を通します。左の後輪が待避所の手前の角に寄るので、前を少し先まで出してから切りましょう。',
      view: {x0: -11 * k, y0: -1.2, x1: pl + 7 * k, y1: rw + pd + 1.2},
      obs, lines: [], start: {x: -8 * k, y: rw / 2, th: 0},
      goal: {x: pl / 2, y: rw + pd / 2, w: pl, h: pd, a: 0, th: 0, tol: 10}});
  }
  // ⑯ mechanical car park pallet: very narrow, straight, reverse in precisely
  {
    const pw = car.W + .45, pd = car.L + .6, road = 5.2 * ka;
    const obs = [wall(-pw / 2 - 1.5, -pd / 2, 3, pd + .2), wall(pw / 2 + 1.5, -pd / 2, 3, pd + .2), wall(0, -pd - .3, pw + 6, .6),
      wall(0, road + .5, 24 * k, 1.0), wall(-pw / 2 - 6 * k, -.6, 12 * k - 3, 1.2), wall(pw / 2 + 6 * k, -.6, 12 * k - 3, 1.2)];
    S.push({id: 16, name: '機械式駐車場', sub: '幅＋45cmのパレットにバック',
      lesson: '左右の余裕は片側20cmほど。まっすぐに入らないと入口で当たります。道で車をパレットとまっすぐにそろえてから、ゆっくり下がりましょう。',
      view: {x0: -10 * k, y0: -pd - .8, x1: 10 * k, y1: road + 1.2},
      obs, lines: [[-pw / 2 + .25, -pd, -pw / 2 + .25, 0], [pw / 2 - .25, -pd, pw / 2 - .25, 0]], start: {x: -6 * k, y: road / 2, th: 0},
      goal: {x: 0, y: -pd / 2 + .1, w: pw - .05, h: pd - .1, a: 0, th: Math.PI / 2, tol: 2.5}});
  }
  // ⑰ monthly car park: the last bay at the end of a narrow dead-end aisle
  {
    const bw = 2.5 * kw, bd = 5.0 * k, aisle = 4.6 * ka, n = 5, end = (n - .5) * bw + .2;
    const obs = [wall(end / 2 - 6, -.6, end + 12, 1.2), wall(end / 2 - 6, bd * 2 + aisle + .6, end + 12, 1.2), wall(end + .5, bd + aisle / 2, 1.0, bd * 2 + aisle + 2)];
    for (let j = 0; j < n; j++) { if (j < n - 1) obs.push(nb(j * bw, bd / 2 + .15, Math.PI / 2)); obs.push(nb(j * bw, bd + aisle + bd / 2 - .15, -Math.PI / 2)); }
    const lines = []; for (let j = -.5; j <= n - .5; j++) { lines.push([j * bw, 0, j * bw, bd]); lines.push([j * bw, bd + aisle, j * bw, bd * 2 + aisle]); }
    S.push({id: 17, name: '月極駐車場のいちばん奥', sub: '行き止まりの手前の枠',
      lesson: '奥は壁で前に振れません。通路で少しずつ角度をつけて、何回かに分けて入れましょう。前の角が向かいの車に近づきます。',
      view: {x0: -8 * k, y0: -1.2, x1: end + 1.2, y1: bd * 2 + aisle + 1.2},
      obs, lines, start: {x: -5 * k, y: bd + aisle / 2, th: 0},
      goal: {x: (n - 1) * bw, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ⑱ alley with telephone poles on alternate sides
  {
    const rw = 3.0, len = 26 * k;   // same alley for every car: a small car slips straight through
    const obs = [wall(len / 2, -.5, len + 20, 1.0, 'kerb'), wall(len / 2, rw + .5, len + 20, 1.0, 'kerb')];
    [[4, 0], [9, 1], [14, 0], [19, 1]].forEach(([x, side]) => obs.push({x: x * k, y: side ? rw - .5 : .5, r: .2, kind: 'pole'}));
    S.push({id: 18, name: '電柱の路地を抜ける', sub: '左右交互に電柱',
      lesson: '電柱をよけるときは前の角だけでなく、後輪の通り道（内輪差）も見て。切ったらすぐ戻す、の繰り返しです。',
      view: {x0: -4 * k, y0: -1.2, x1: len + 1, y1: rw + 1.2},
      obs, lines: [], start: {x: -2 * k + car.ro, y: rw / 2, th: 0},
      goal: {x: len - 2.5 * k, y: rw / 2, w: 5 * k, h: rw, a: 0, th: 0, tol: 10}});
  }
  // ⑲⑳ ひでさんの駐車場（航空写真から読み取ったおおよその寸法。車によらず同じ大きさ）
  // 奥行き6m・幅約3.1m の区画を道路に直角に。右は建物、左はすぐ隣に隣の家の車（屋根の下）。前の道は幅4m、向かいは塀
  {
    const D = 6.0, RW = 4.0, Y = D + RW / 2;
    const home = () => [
      wall(0, -.3, 30, .6),                                   // 奥（植え込み）
      wall(1.85, D / 2, .5, D),                               // 右の建物の壁
      Object.assign(wall(8.1, D / 2, 12, D, 'shop'), {label: 'となりのアパート', col: '#7d766e', edge: '#4e4842'}),
      Object.assign(wall(-9.1, D / 2, 11, D, 'shop'), {label: 'となりの家', col: '#7d766e', edge: '#4e4842'}),
      parked(-2.4, D - .3 - 2.2, Math.PI / 2, 4.4, 1.75, '#9aa3ad'),   // 隣の家の車（屋根の下）
      // 道の向かい：塀の切れ目に車庫。車が止まっていても手前に約1mのすき間があり、車の頭を少し入れられる（ひでさん談）
      wall(-8.15, D + RW + .3, 13.7, .6), wall(10.5, D + RW + .3, 13, .6),
      wall(1.35, D + RW + 2.8 + .3, 6.5, .6), wall(-1.6, D + RW + 1.4, .6, 2.8), wall(4.3, D + RW + 1.4, .6, 2.8),
      parked(1.35, D + RW + 1.0 + .85, 0, 4.4, 1.7, '#e8e6df'),   // 向かいの車庫の車
    ];
    const lines = [[-1.55, 0, -1.55, D], [1.6, 0, 1.6, D]];
    S.push({id: 19, name: '自宅の車庫入れ', sub: 'すぐ隣に隣の家の車、前の道は幅4m',
      lesson: '道を通りすぎてから、向かいの塀ぎりぎりまで前に斜めに出て、バックで入れます。左後ろの隣の車の角と、前の右の壁に気をつけて。',
      view: {x0: -9, y0: -1, x1: 9, y1: D + RW + 3.4}, home: true,
      obs: home(), lines, start: {x: 7, y: Y, th: Math.PI},
      goal: {x: .02, y: D / 2, w: 3.1, h: D, a: 0, th: Math.PI / 2, tol: 6}});
    S.push({id: 20, name: '自宅の車庫だし', sub: '右に出る：向かいの車庫のすき間も使える',
      lesson: '右の壁の角を後輪が過ぎるまでまっすぐ出て、それから右へ。曲がりきれなければ、向かいの車庫の手前のすき間に頭を少し入れて切り返しましょう。',
      view: {x0: -9, y0: -1, x1: 9, y1: D + RW + 3.4}, home: true,
      obs: home(), lines, start: {x: 0, y: car.ro + .4, th: Math.PI / 2},
      goal: {x: 6.5, y: Y, w: 5 + car.L * .4, h: RW, a: 0, th: 0, tol: 12}});
  }
  return S;
}
// ---------------- bus stages (same ideas, bus-sized world) ----------------
function BUS_STAGES(car) {
  const S = [], bus = (x, y, a) => parked(x, y, a, 10.4, 2.5, '#d8dde0');
  // ① straight back into a depot bay
  {
    const bw = 3.6, bd = 12;
    S.push({id: 1, name: '営業所の車庫にバック', sub: '長い車体でまっすぐ下がる',
      lesson: 'バスは後輪から後ろが長いので、ハンドルを少し切るだけで前が大きく振られます。小さく、ゆっくり直しましょう。',
      view: {x0: -11, y0: -1, x1: 11, y1: 27},
      obs: [wall(0, -.6, 22, 1.2), bus(-bw, bd / 2 + .3, Math.PI / 2), bus(bw, bd / 2 + .3, Math.PI / 2), wall(-11.3, 13, .6, 28), wall(11.3, 13, .6, 28)],
      lines: [[-bw / 2, 0, -bw / 2, bd], [bw / 2, 0, bw / 2, bd]],
      start: {x: 1.0, y: 18.5, th: Math.PI / 2 + .08},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ② depot bay from the aisle with a 切り返し
  {
    const bw = 3.6, bd = 12, aisle = 13;
    const obs = [wall(0, -.6, 44, 1.2), wall(0, bd + aisle + .6, 44, 1.2)];
    for (const k of [-3, -2, -1, 1, 2, 3]) obs.push(bus(k * bw, bd / 2 + .2, Math.PI / 2));
    const lines = []; for (let k = -3.5; k <= 3.5; k++) lines.push([k * bw, 0, k * bw, bd]);
    S.push({id: 2, name: '切り返して車庫入れ', sub: '通路から長いバスを入れる',
      lesson: '前に出てハンドルを切ると、バスのお尻は反対側に振り出します（オーバーハング）。後ろの壁と、となりのバスの角に注意。',
      view: {x0: -20, y0: -1, x1: 20, y1: bd + aisle + 1.2},
      obs, lines, start: {x: -12, y: bd + aisle / 2 - .5, th: 0},
      goal: {x: 0, y: bd / 2 + .05, w: bw - .1, h: bd, a: 0, th: Math.PI / 2, tol: 5}});
  }
  // ③ pull in to a bus stop between parked cars, parallel to the kerb
  {
    const gap = 22, lane = 3.5, y = 1.4;
    S.push({id: 3, name: 'バス停にぴったり寄せる', sub: '路上駐車の車のあいだ（約22m）',
      lesson: 'バスは前から寄せます。左に切るとお尻が右へ振り出すので、反対車線側にも注意。戻すのが遅いと前が縁石に当たります。',
      view: {x0: -24, y0: -1.2, x1: 18, y1: 2.8 + lane * 2 + 1},
      obs: [wall(0, -.5, 50, 1.0, 'kerb'), parked(gap / 2 + 2.1, 1.1, 0), parked(-gap / 2 - 2.1, 1.1, 0), wall(0, 2.8 + lane * 2 + 1.4, 50, .8)],
      lines: [[-gap / 2, 2.8, gap / 2, 2.8]],
      start: {x: -16, y: 2.8 + lane * .5 + .4, th: 0},
      goal: {x: 0, y: y, w: gap, h: 2.9, a: 0, th: 0, tol: 5}});
  }
  // ④ out of a tight depot: buses both sides, wall across the aisle
  {
    const bw = 3.5, bd = 12, aisle = 9.5;
    const obs = [wall(0, -.6, 44, 1.2), wall(0, bd + aisle + .6, 44, 1.2), wall(-20.3, 12, .6, 26)];
    for (const k of [-2, -1, 1, 2]) obs.push(bus(k * bw, bd / 2 + .2, Math.PI / 2));
    const lines = []; for (let k = -2.5; k <= 2.5; k++) lines.push([k * bw, 0, k * bw, bd]);
    S.push({id: 4, name: '狭い営業所から出る', sub: '両どなりにバス、前は壁',
      lesson: '後輪が車体の真ん中より後ろにあるので、内輪差がとても大きい。後輪がとなりのバスの角を越えるまで、がまんしてまっすぐ。',
      view: {x0: -20.6, y0: -1, x1: 20.6, y1: bd + aisle + 1.2},
      obs, lines, start: {x: 0, y: car.ro + .4, th: Math.PI / 2},
      goal: {x: 15, y: bd + aisle / 2, w: 11, h: aisle, a: 0, th: 0, tol: 12}});
  }
  // ⑤ turn round on a road
  {
    const road = 13;
    S.push({id: 5, name: '道路で折り返す', sub: '何回切り返せる？',
      lesson: '前に出るときは右いっぱい、下がるときは左いっぱい。前だけでなく、振り出すお尻も道の端に近づきます。',
      view: {x0: -20, y0: -1, x1: 20, y1: road + 1},
      obs: [wall(0, -.5, 38, 1.0, 'kerb'), wall(0, road + .5, 38, 1.0, 'kerb')],
      lines: [[-18, road / 2, 18, road / 2]],
      start: {x: -5, y: 2.4, th: 0},
      goal: {x: 0, y: road / 2, w: 18, h: road, a: 0, th: Math.PI, tol: 10}});
  }
  // ⑥ left turn at a narrow crossroads with a utility pole on the corner (keep left: main road y 0..w1, side street goes up)
  {
    const w1 = 7, w2 = 6.5;
    const obs = [wall(0, -.5, 60, 1.0, 'kerb'), wall(-15, w1 + 9, 30, 18), wall(w2 + 9, w1 + 9, 18, 18),
      {x: .35, y: w1 - .35, r: .25, kind: 'pole'}];
    S.push({id: 6, name: '電柱のある交差点を左折', sub: '狭い道から狭い道へ',
      lesson: 'すぐ切ると左後輪が電柱に寄っていきます（内輪差）。前輪が角を十分すぎてから大きく切りましょう。',
      view: {x0: -25, y0: -1, x1: 14, y1: w1 + 17},
      obs, lines: [[-25, w1 / 2, 0, w1 / 2]], start: {x: -20, y: w1 - 1.7, th: 0},
      goal: {x: w2 / 2, y: w1 + 9, w: w2 - .1, h: 12, a: 0, th: Math.PI / 2, tol: 12}});
  }
  return S;
}
G.PARK = {CARS, STAGES, delta, move, corners, hits, inGoal, angDiff, rectPts};
})(typeof window !== 'undefined' ? window : globalThis);
