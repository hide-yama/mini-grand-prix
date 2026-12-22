// ===== 競り合い（ライバルの速さの調整・ドリフト・最終周の宿敵）。COURSE_PAR にあるコースだけ =====
// 直すときは src/duel/duel.js を直して python3 src/duel/inject.py（index.html の DUEL-BEGIN〜END に入る）
const DUEL = {
  PAR: [276, 246, 218, 196],        // むずかしさごとの「目安の3周タイム」（秒、海沿いの場合。ほかのコースは COURSE_PAR の比で変わる）。これより速く走ると前に出られ、遅いと追いかける側になる
  RANGE: [[.8, 1.1], [.82, 1.12], [.84, 1.12], [.86, 1.12]],   // ライバルが合わせられる幅（目安の速さの何倍まで）。これより速い人は引き離せる
  HUNT: [1.12, 1.25, 1.3, 1.35],
  FAIR: [.955, .985, 1.0, 1.012],   // 最後の直線勝負で、宿敵が出す速さ（自分のそのレースの平均の何倍か）
  SLOT: [24, 9, -7, -19, -34, -52], // 自分から見た持ち場（m、＋＝前）
  c: null, st: 0, cd: 0, res: null, r: 1, HD: null, HDN: 0, t0: 0};
function duelOn() { return feelOn() && !!player && mode !== 'ta' && mode !== 'vs' && cars.length > 2; }
function duelPace0() { return N * SEG * LAPS / (DUEL.PAR[diff] * COURSE.par / 208); }   // 目安の速さ（m/秒）。COURSE.par＝そのコースを全開だけで3周したタイム
function duelGap(c) { return (progress(c) - progress(player)) * SEG; }   // ＋＝自分より前（m）
function duelTurn(idx, m) {   // この先 m メートルでどれだけ曲がるか（＋＝左）
  if (DUEL.HDN !== N || !DUEL.HD) { DUEL.HDN = N; DUEL.HD = new Float32Array(N); for (let i = 0; i < N; i++) { const a = TAN[i], b = TAN[(i + 1) % N]; let d = Math.atan2(-b.x, -b.z) - Math.atan2(-a.x, -a.z); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; DUEL.HD[i] = d; } }
  let s = 0; for (let k = 0, n = Math.round(m / SEG); k < n; k++) s += DUEL.HD[(idx + k) % N]; return s;
}
function duelStart() {
  Object.assign(DUEL, {c: null, st: 0, cd: 6, res: null, r: 1, t0: 0, HD: null}); duelTag(null); duelHud();
  const e = $('duelCut'); if (e) e.classList.remove('go');
  if (!duelOn()) return;
  const rv = cars.filter(c => c !== player).sort((a, b) => b.skill - a.skill);
  rv.forEach((c, k) => { c.duSlot = DUEL.SLOT[k % 6]; c.duPh = Math.random() * 6.28; c.duW = .22 + Math.random() * .12; c.duBold = c.spec.trait === 'corner' ? .95 : c.spec.trait === 'steady' ? .85 : .6; c.duCor = 0; c.duMove = 0; });
}
// 速さ：自分の近くの「持ち場」へ、無理のない速さの範囲で寄っていく
function duelPace(c, vmax, curv) {
  if (c === player || c.duSlot === undefined) return vmax;   // 自動運転のときの自分
  if (c.done || player.done) return Math.min(vmax, 33);
  const D = DUEL, vp = duelPace0(), gap = duelGap(c), R = D.RANGE[diff];
  let want = c.duSlot + Math.sin(raceT * c.duW + c.duPh) * 11 + (D.r < 1 ? (1 - D.r) * 330 : (1 - D.r) * 260);   // 自分が目安より速いほど、みんな後ろへ
  want = Math.max(-75, Math.min(70, want));
  let hi = R[1], base = Math.max(24, player.vAvg || vp);
  if (c === D.c) {
    want = Math.max(want, -26); hi *= Math.max(1.12, D.HUNT[diff]);
    if (D.st === 1) want = 7 + Math.sin(raceT * .5 + c.duPh) * 11;                 // 前後を入れかわりながら競る
    if (D.st >= 2) return Math.max(vp * .8, Math.min(vp * hi, vp * D.r * D.FAIR[diff] + Math.max(-1.6, Math.min(1.6, -gap * .07)))) * (1.06 - Math.min(.1, curv * .35));   // ここからは真剣勝負（ほぼ自分の平均どおりの速さ）
  } else if (D.st >= 1 && Math.abs(want) < 16) want = want > 0 ? 22 : -20;          // 宿敵との勝負の間、ほかの車は少しはなれる
  if (c.duSlot === D.SLOT[0]) { hi *= D.HUNT[diff]; want = Math.max(want, -26); }   // いちばん速い1台は、うまい人にも最後まで食らいつく
  else if (c.duSlot > 0 && c !== D.c) hi *= 1.1;
  c.duWant = want;
  let v = base + (want - gap) * .17; const lo = vp * R[0];
  return Math.max(lo, Math.min(Math.max(vp * hi, 31), v)) * (1.03 - Math.min(.09, curv * .3));
}
// ハンドルとドリフト：きついカーブはドリフトで曲がってダッシュ。追いついたら横に出て抜く
function duelInput(c, inp) {
  if (!duelOn() || c === player || c.done || c.spin > 0 || c.air || c.onSC || c.blind > 0) return inp;
  const gap = duelGap(c), late = c.duWant !== undefined && gap > c.duWant + 14 && !(c === DUEL.c && DUEL.st >= 2);
  const lat = latOf(c);
  if (gap < -2.5 && gap > -22 && !player.done) {   // 自分のすぐ後ろ
    const pl = latOf(player); if (gap > -11 && c.v > player.v - 1) { c.lane = pl > 0 ? pl - 4.2 : pl + 4.2; c.laneT = .5; } else if (c.duWant > gap) { c.lane = pl; c.laneT = .3; }   // 真後ろで風をよけて、近づいたら横へ
  }
  if (!c.drifting) {
    const t = duelTurn(c.idx, 34), i = Math.floor(c.idx / 24);
    if (Math.abs(t) > .5 && c.duCor !== i && c.duNo !== i) { if (Math.random() < c.duBold) c.duCor = i; else c.duNo = i; }
    if (c.duCor === i && !late && Math.abs(t) > .5 && Math.abs(inp.steer) > .3 && Math.sign(inp.steer) === Math.sign(t) && Math.abs(lat) < 6 && c.v > 16) inp.drift = 1;
    return inp;
  }
  inp.drift = c.driftDir * duelTurn(c.idx, 16) > .08 && Math.abs(lat) < 7.2 ? 1 : 0;
  inp.steer = Math.max(-1, Math.min(1, (inp.steer * 1.14 * c.driftDir - .98) / .7)) * c.driftDir;
  if (!inp.drift && late) c.driftCharge = Math.min(c.driftCharge, 1);   // 前に出すぎているときはダッシュしない
  return inp;
}
// ライバルからの妨害が重ならないように、間をあける
const DUEL_SELF = ['turbo', 'fuel', 'shield', 'mirror', 'ghost', 'surf', 'manju', 'gokart', 'tea', 'tank', 'crown', 'jinba', 'beat', 'sale', 'nitro', 'ev', 'mizo', 'winch', 'magnet'];
function duelHold(c) { return duelOn() && c !== player && c.item && !DUEL_SELF.includes(c.item) && (DUEL.cd > 0 || (DUEL.st === 2 && c !== DUEL.c)); }
function duelUsed(it) { if (!DUEL_SELF.includes(it)) DUEL.cd = [16, 12, 9, 7][diff]; }
const DUEL_SAY = {
  steady: ['ここまで来たら、ゆずりません。', '参りました。いい走りでした。', '最後まで落ち着いていきました。'],
  starter: ['最後の1周、全開でいく！', 'くーっ、あと少しだったのに！', '見たか、このダッシュ！'],
  blocker: ['前は、ゆずらないよ。', 'すき間、見つけられちゃったか。', 'ほらね、通さなかったでしょ。'],
  items: ['さあ、奥の手を出そうか。', '小細工なしで負けたよ。', '最後に笑うのは作戦だよ。'],
  corner: ['次のカーブで勝負よ！', 'カーブで負けるなんて…！', 'コーナーは、わたしのもの！'],
  chaser: ['待ってたぜ、この1周を！', 'やるな…次は負けねえ！', 'な、最後に笑うのはオレだろ？']};
function duelLine(k) { return (DUEL_SAY[DUEL.c.spec.trait] || DUEL_SAY.steady)[k]; }
function duelTick(dt) {   // step の中で毎回（レース中）
  if (!duelOn()) return; const D = DUEL, vp = duelPace0();
  if (D.cd > 0) D.cd -= dt;
  if (!player.done) {
    const dist = Math.max(0, (player.lap - 1) * N + player.idx) * SEG; D.r = (dist + 25 * vp) / ((raceT + 25) * vp);
    player.vAvg = (player.vAvg || vp) + (Math.max(0, player.v) - (player.vAvg || vp)) * Math.min(1, dt / 2.2);
    if (!D.st && LAPS > 1 && player.lap === LAPS && player.idx < N * .4) {   // 最終周：近くの1台が宿敵になる（グランプリでは、点数を争っている車を優先）
      const rv = cars.filter(c => c !== player && !c.done && !c.remote && Math.abs(duelGap(c)) < 160);   // 遠すぎる車とは勝負にならない
      const val = c => Math.abs(duelGap(c)) + (GP.on ? Math.min(6, Math.abs(gpPts(c) - gpPts(player))) * 6 : 0);
      if (rv.length) { D.c = rv.sort((a, b) => val(a) - val(b))[0]; D.st = 1; D.t0 = raceT; D.cut = 2.9; duelTag(D.c); }
    }
    if (D.cut > 0) { D.cut -= dt; if (D.cut <= 0) duelCut('最終周の宿敵', D.c.spec.name, duelLine(0)); }
    if (D.st === 1 && player.idx > N * .3 && !D.hit && Math.abs(duelGap(D.c)) < 40) {   // 中盤：1回だけ仕掛けてくる
      D.hit = true; D.c.boost = Math.max(D.c.boost, duelGap(D.c) > 4 ? .7 : 1.5); feelPop('宿敵が仕掛けてきた！', '#ff6a4d'); audio.beep(300, .3, 'sawtooth', .1); gpVibrate(.5, 120); }
    if (D.st === 1 && player.idx > N * .62) { D.st = 2; D.hit = false; feelPop('ここからが勝負！', '#ffd84a'); audio.beep(784, .12, 'square', .11); setTimeout(() => audio.beep(1047, .22, 'square', .11), 130); }
  } else if (D.c && !D.res) {
    const win = !D.c.done || D.c.finishT > player.finishT;
    D.res = {win, d: D.c.done ? Math.abs(D.c.finishT - player.finishT) : Math.max(.01, -((D.c.lap * N + D.c.idx) - (LAPS + 1) * N) * SEG / Math.max(15, D.c.v))};
    feelPop(win ? '宿敵に勝った！' : '宿敵に負けた…', win ? '#ffd84a' : '#9fc4ff'); say(D.c, duelLine(win ? 1 : 2));
    if (win) [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => audio.beep(f, .18, 'square', .12), i * 110));
  }
  duelHud();
}
function duelView() {   // カメラのすぐ前に来たライバルで画面がふさがらないように、その間だけ車体を消す（影は残る）
  const on = duelOn() && state === 'race'; for (const c of cars) { if (c === player) continue; const dx = c.pos.x - camera.position.x, dz = c.pos.z - camera.position.z, fx = player.pos.x - camera.position.x, fz = player.pos.z - camera.position.z, L = Math.hypot(fx, fz) || 1, a = (dx * fx + dz * fz) / L, b = Math.abs(dx * fz - dz * fx) / L, m = c.duHide ? .5 : 0;
    const h = on && a > -3 - m && a < L - 1.2 + m && a < 5 + m && b < 1.9 + m; if (h !== !!c.duHide) { c.duHide = h; c.model.visible = !h; } }
}
function duelCut(a, b, l) { const e = $('duelCut'); if (!e) return; e.innerHTML = '<div><small></small><b></b><span></span></div>'; const q = e.firstChild.children; q[0].textContent = a; q[1].textContent = b; q[2].textContent = '「' + l + '」'; e.style.setProperty('--c', '#' + DUEL.c.spec.body.toString(16).padStart(6, '0')); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(duelCut.h); duelCut.h = setTimeout(() => e.classList.remove('go'), 2300); audio.beep(180, .35, 'sawtooth', .13); gpVibrate(.6, 180); }
function duelTag(c) {   // 宿敵の名札を赤くして、遠くからでも見えるようにする
  if (DUEL.old) { const o = DUEL.old; if (o.c.tag) { o.c.tag.material.map = o.map; o.c.tag.scale.set(5.1, .85, 1); } o.tex.dispose(); DUEL.old = null; }
  if (!c || !c.tag) return;
  const tex = canvasTex(384, 64, (x, w, h) => { x.fillStyle = 'rgba(200,24,20,.94)'; x.beginPath(); x.roundRect ? x.roundRect(4, 6, w - 8, h - 12, 22) : x.rect(4, 6, w - 8, h - 12); x.fill(); x.strokeStyle = '#ffd84a'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#ffd84a'; x.font = '900 28px "Hiragino Sans","Noto Sans JP",sans-serif'; x.textBaseline = 'middle'; x.fillText('宿敵', 22, h / 2 + 1); x.fillStyle = '#fff'; x.fillText(c.spec.name, 92, h / 2 + 1, w - 110); });
  DUEL.old = {c, map: c.tag.material.map, tex}; c.tag.material.map = tex; c.tag.scale.set(6.2, 1.03, 1);
}
function duelHud() {
  const e = $('duelBar'), D = DUEL; if (!e) return; const show = D.st > 0 && !!D.c && !D.res && state === 'race' && !player.done;
  if (e.hidden === show) e.hidden = !show; if (!show) return;
  const g = duelGap(D.c), a = Math.round(Math.abs(g)), t = a < 2 ? 'ならんだ！' : g > 0 ? 'あと ' + a + 'm' : a + 'm リード'; if (e.lastT !== t) { e.lastT = t; e.children[1].textContent = t; e.children[1].className = g > 0 ? 'be' : 'ah'; }
  const n = '宿敵 ' + D.c.spec.name; if (e.lastN !== n) { e.lastN = n; e.children[0].textContent = n; }
}
function duelPrize() {   // 結果画面：宿敵に勝つと賞金
  const D = DUEL; if (!D.res || !D.c) return ''; const s = D.res.d < 60 ? D.res.d.toFixed(2) + '秒差' : '大差', n = D.c.spec.name;
  return D.res.win ? prizeLine('宿敵 ' + n + ' に ' + s + 'で勝った！', 30000 * PRIZE_X[diff]) : `<p class="newcar">宿敵 ${n} に ${s}で負けた。勝てば賞金 ${yen(30000 * PRIZE_X[diff])}</p>`;
}
