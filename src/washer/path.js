// 洗濯機コースの線を作る：node src/washer/path.js → course.txt（index.html の COURSES に入る行）
// 縮尺：車4m＝1cm。洗濯槽の半径100（直径50cm）、天面の高さ300（75cm）。x右・z手前・y上、単位m。線は輪にしない（はじめ＝助走、おわり＝ゴールの先）
const fs = require('fs'), path = require('path');
const L = [], mk = {}, put = (x, z, y) => L.push([+x.toFixed(1), +z.toFixed(1), +y.toFixed(1)]), D = Math.PI / 180, mark = n => { mk[n] = L.length - 1; };
const arc = (cx, cz, r, a0, a1, y0, y1, n) => { for (let k = 1; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * D; put(cx + r * Math.cos(a), cz + r * Math.sin(a), y0 + (y1 - y0) * k / n); } };
const line = (x, z, y, step) => { const [a, b, c] = L[L.length - 1], n = Math.max(1, Math.round(Math.hypot(x - a, z - b) / step)); for (let k = 1; k <= n; k++) put(a + (x - a) * k / n, b + (z - b) * k / n, c + (y - c) * k / n); };
// 1 天面：左の手前からスタートして、うしろ（操作パネルの前）を通り、右から槽へ
const TOP = 300, W = 132; put(-W, 152, TOP); line(-W, 44, TOP, 22); mark('start'); line(-W, -92, TOP, 22); arc(-W + 44, -92, 44, 180, 270, TOP, TOP, 5); line(82, -136, TOP, 24); arc(82, -92, 44, -90, -2, TOP, TOP, 5);
const R1 = 96, th = -4, rx = 108 * Math.cos(th * D), rz = 108 * Math.sin(th * D); line(rx, rz, TOP, 22); mark('rim');
// 2 ふたの中へジャンプ → 槽の壁（横だおしの道）
const a0 = 25; put(R1 * Math.cos((a0 - 14) * D) + 3, R1 * Math.sin((a0 - 14) * D), 290); put(R1 * Math.cos(a0 * D), R1 * Math.sin(a0 * D), 276); mark('wall0');
let a = a0; { const A = 400, n = 26; for (let k = 1; k <= n; k++) { const u = k / n, q = (a + A * u) * D; put(R1 * Math.cos(q), R1 * Math.sin(q), 276 - 74 * u); } a += A; } mark('wall1');
// 3 うずまき：外から中心へ
const fun = r => 184 - 413 * (Math.pow(r, -.47) - Math.pow(96, -.47));
{ const A = 455, n = 36; for (let k = 1; k <= n; k++) { const u = k / n, r = R1 + (32 - R1) * u, q = (a + A * u) * D, b = Math.min(1, u / .16), e = b * b * (3 - 2 * b); put(r * Math.cos(q), r * Math.sin(q), (202 - 30 * u) * (1 - e) + fun(r) * e); } a += A; } mark('fun1');
// 4 排水口からホースへ：らせんで下りて、洗濯機の右へ出る
{ const y0 = fun(32), end = Math.ceil((a - 270) / 360) * 360 + 270, A = end - a < 160 ? end + 360 - a : end - a, n = Math.round(A / 20), y1 = y0 - A * D * 32 * .27; for (let k = 1; k <= n; k++) { const u = k / n, q = (a + A * u) * D; put(32 * Math.cos(q), 32 * Math.sin(q), y0 + (y1 - y0) * u); } mark('helix1'); }
{ const y = L[L.length - 1][2]; line(100, -32, y - 16, 24); line(175, -32, y - 24, 25); mark('body'); }
// 5 脱衣所のホース：ひとまわりして自分の上をまたぐ
{ const y = L[L.length - 1][2]; line(232, -31, y - 12, 25); put(272, -26, y - 19); const h = L[L.length - 1][2]; arc(290, 46, 70, -72, 60, h, 20, 8); arc(290, 46, 70, 60, 250, 20, 46, 11); arc(290, 46, 70, 250, 312, 46, 58, 4); }
put(378, 22, 57); put(414, 52, 51); put(446, 84, 42); put(478, 112, 31); put(508, 136, 20); put(536, 160, 11); mark('drain');
// 6 床の排水口 → 塩ビの管 → 外の壁から飛び出す
put(562, 184, 0); put(588, 208, -16); arc(562, 238, 42, -47, 90, -24, -46, 6); arc(562, 238, 42, 90, 262, -46, -72, 8); put(584, 192, -78); put(616, 190, -84); put(660, 190, -88); put(700, 190, -90); put(728, 190, -90); mark('spout');
// 7 干したシーツ
put(764, 190, -98); put(800, 190, -114); mark('sheet0'); [[850, 190, -117], [900, 193, -120], [950, 199, -123], [1000, 204, -126], [1050, 204, -129], [1100, 199, -132], [1150, 193, -135], [1200, 190, -138]].forEach(p => put(...p)); mark('goal'); put(1250, 190, -140); put(1300, 190, -141); put(1345, 190, -141); mark('end');
fs.writeFileSync(path.join(__dirname, 'course.txt'), `  {id: 'washer', name: '洗濯機', live: true, jumpAssist: true, oneway: .93, boxAt: [.095, .30, .52, .80], desc: '洗濯機の天面から庭まで、水といっしょに走る一本道。メジャーの道から回る洗濯槽へ飛びこみ、横だおしの壁を走って、うずの中心へ。排水ホースの中は壁も天井も走れる。外へ飛び出したら、干した白いシーツの上でゴール', autumn: 0, washer: true, stage: 'washer', baked: true, sigs: [],
   look: {bare: true, dir: [-.62, .60, .25], sc: [1, .92, .78], si: 2.3, hc: [.74, .80, .88], hg: [.46, .42, .36], hi: .95, f: [.78, .84, .88, .0004]},
   mk: ${JSON.stringify(mk)},
   ctrl: ${JSON.stringify(L)}},\n`); console.log(mk, L.length);
