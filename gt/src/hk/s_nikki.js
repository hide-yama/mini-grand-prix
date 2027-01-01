// ================= 絵日記：その日の本当の場面を、クレヨンの絵にして、ひとことを3つから選ぶ =================
const NK = {ph: 0, sel: 0, c: [], pg: null, tm: 0};
// ---- クレヨンの絵：形をまとめる → 紙のざらざらと、ななめの塗りあと → えんぴつの線 ----
function nkCrayon(src, seed) {
  const w = 360, h = 240, a = document.createElement('canvas'); a.width = w; a.height = h; const x = a.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); const S = x.getImageData(0, 0, w, h).data, F = new Float32Array(w * h * 3), L = new Float32Array(w * h), r = 3;
  for (let i = 0; i < w * h; i++) L[i] = S[i * 4] * .3 + S[i * 4 + 1] * .59 + S[i * 4 + 2] * .11;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let bv = 1e9, b = null; for (let q = 0; q < 4; q++) { const x0 = q & 1 ? 0 : -r, y0 = q & 2 ? 0 : -r; let n = 0, s = 0, s2 = 0, R = 0, G0 = 0, B = 0; for (let v = 0; v <= r; v++) { const y = j + y0 + v; if (y < 0 || y >= h) continue; for (let u = 0; u <= r; u++) { const X = i + x0 + u; if (X < 0 || X >= w) continue; const k = y * w + X, l = L[k]; n++; s += l; s2 += l * l; R += S[k * 4]; G0 += S[k * 4 + 1]; B += S[k * 4 + 2]; } } const V = s2 / n - s * s / n / n; if (V < bv) { bv = V; b = [R / n, G0 / n, B / n]; } } F.set(b, (j * w + i) * 3); }
  const W = 720, H = 480, o = document.createElement('canvas'); o.width = W; o.height = H; const y = o.getContext('2d'), D = y.createImageData(W, H), O = D.data, R = stR(seed || 7), N = 256, nz = new Float32Array(N * N); for (let i = 0; i < N * N; i++) nz[i] = R();
  const no = (u, v) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => nz[((b & 255) << 8) + (a & 255)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; }, at = (i, j, c) => F[(Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))) * 3 + c], lu = (i, j) => at(i, j, 0) * .3 + at(i, j, 1) * .59 + at(i, j, 2) * .11, ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const wx = (no(i * .035, j * .035) - .5) * 5, wy = (no(i * .035 + 90, j * .035 + 40) - .5) * 5, u = Math.round((i + wx) / 2), v = Math.round((j + wy) / 2), k = (j * W + i) * 4; let c = [at(u, v, 0), at(u, v, 1), at(u, v, 2)]; const l = c[0] * .3 + c[1] * .59 + c[2] * .11, st = 1.45, lift = 1.12; c = c.map(q => { q = (l + (q - l) * st) * lift + 14; return Math.max(0, Math.min(255, Math.round(q / 17) * 17)); });   // 色数をへらして、あざやかに
    const an = .62 + .5 * (no(i * .008, j * .008) - .5), p = i * Math.cos(an) + j * Math.sin(an), q = -i * Math.sin(an) + j * Math.cos(an), hat = no(p * .045, q * .42), gr = no(i * .72, j * .72) * .6 + no(i * 1.7 + 30, j * 1.7) * .4, cov = ss(.18, .42, hat * .45 + gr * .72 + (1 - l / 255) * .22), edge = Math.min(1, ss(4, 22, i + (no(j * .06, 3) - .5) * 26) * ss(4, 22, W - i + (no(j * .06, 9) - .5) * 26) * ss(4, 20, j + (no(i * .06, 5) - .5) * 24) * ss(4, 20, H - j + (no(i * .06, 7) - .5) * 24)), al = cov * edge, tn = .90 + .18 * hat;
    let e = 0; { const gx = lu(u + 1, v) - lu(u - 1, v), gy = lu(u, v + 1) - lu(u, v - 1); e = ss(26, 70, Math.hypot(gx, gy)) * ss(.16, .5, gr * .8 + hat * .3) * edge * .72; }
    const pap = 1 - .035 * no(i * .5, j * .5); [252, 247, 234].forEach((P0, m) => { let z = P0 * pap; z += (Math.min(255, c[m] * tn) - z) * al * .94; z += ([62, 46, 40][m] - z) * e; O[k + m] = z; }); O[k + 3] = 255;
  }
  y.putImageData(D, 0, 0); return o;
}
function nkShade(cv, seed) {   // 3日目：1日目の絵に、かいたおぼえのない、うすい人かげ
  const x = cv.getContext('2d'), c = document.createElement('canvas'); c.width = 160; c.height = 260; const g = c.getContext('2d'), R = stR(seed || 31); g.strokeStyle = '#5b6f8c'; g.lineCap = 'round'; const S = new Path2D(); S.arc(80, 58, 32, 0, 7); S.moveTo(58, 92); S.lineTo(102, 92); S.lineTo(110, 170); S.lineTo(102, 172); S.lineTo(100, 246); S.lineTo(84, 246); S.lineTo(80, 184); S.lineTo(76, 246); S.lineTo(60, 246); S.lineTo(58, 172); S.lineTo(50, 170); S.closePath(); const A = new Path2D(); A.moveTo(60, 100); A.lineTo(36, 150); A.moveTo(100, 100); A.lineTo(132, 66); g.lineWidth = 15; g.globalAlpha = .55; g.stroke(A); g.save(); g.clip(S); g.lineWidth = 3.4; for (let i = 0; i < 150; i++) { const v = -120 + i * 2.7 + R() * 2; g.globalAlpha = .45 + R() * .4; g.beginPath(); g.moveTo(-10, v + 120); g.lineTo(170, v + R() * 6); g.stroke(); } g.restore(); g.globalAlpha = .8; g.lineWidth = 2.4; g.stroke(S); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; for (let i = 0; i < 700; i++) g.fillRect(R() * 160, R() * 260, 1.6, 1.6);
  x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .78; x.drawImage(c, 720 * .10, 480 * .40, 132, 215); x.restore(); return cv;
}
// ---- 文：その日に本当にあったことだけを書く。k＝書く人（1 ひでき、0 たかひろ） ----
const NKT = {   // [勝ち, 負け, 引き分け]。{o}＝相手 {a}{b}＝点
  gat: [['ガッタンで {o}に かった。{a}たい{b}。手が まだ じんじんする。', 'ガッタンで {o}に まけた。{a}たい{b}。もっと 高く こげば よかった。', '{o}と ガッタン。{a}たい{b}で おなじ点だった。'], ['ガッタンで{o}に勝った。{a}対{b}。箱ブランコが、こわれるかと思った。', 'ガッタンで{o}に負けた。{a}対{b}。はなすのが、少し早かった。', '{o}とガッタンをした。{a}対{b}。引き分けは、すっきりしない。']],
  mato: [['いたの 赤いしみに ボールを 当てた。{a}たい{b}で ぼくの かち。', 'まと当ては {a}たい{b}で {o}の かち。ボールが いうことを きかない。', 'まと当ては {a}たい{b}で ひきわけ。しみが また こくなった。'], ['まと当ては{a}対{b}で勝ち。最後の1球がきいた。', 'まと当ては{a}対{b}で負け。最後の1球で、手に力が入った。', 'まと当ては{a}対{b}。板のしみが、また少しこくなった。']],
  bat: [['{o}と やきゅう。{a}たい{b}で かった。カーンって いった。', '{o}と やきゅう。{a}たい{b}で まけた。カーブは ずるい。', '{o}と やきゅう。{a}たい{b}。まっ赤な 空に ボールが 見えなくなった。'], ['{o}と野球の勝負。{a}対{b}で勝った。いい音がした。', '{o}と野球の勝負。{a}対{b}で負けた。まさか打たれるとは。', '{o}と野球の勝負。{a}対{b}。つづきは、また明日。']],
  soc: [['サッカーで まとを ねらった。{a}たい{b}で かち。くつが とぶかと 思った。', 'サッカーは {a}たい{b}で まけ。ボールが 上に 行っちゃう。', 'サッカーは {a}たい{b}で ひきわけ。'], ['サッカーの的あては{a}対{b}で勝ち。右足が絶好調だった。', 'サッカーの的あては{a}対{b}で負け。明日は左足でける。', 'サッカーの的あては{a}対{b}で引き分け。']],
  pk: [['PKで {o}に かった。{a}たい{b}。よこに とんだら 手に 当たった。', 'PKで {o}に まけた。{a}たい{b}。とんだ ほうと ぎゃくだった。', 'PKは {a}たい{b}で ひきわけ。'], ['PKは{a}対{b}で勝ち。{o}の目を見て、けった。', 'PKは{a}対{b}で負け。完全に読まれていた。', 'PKは{a}対{b}で引き分け。']],
  sag: [['学校で おとしものを さがした。{a}たい{b}で かち。ぼくの 上ばきも あった。', '学校で おとしものさがし。{a}たい{b}で まけ。{o}は 目が いい。', 'おとしものさがしは {a}たい{b}で ひきわけ。'], ['学校で落とし物をさがした。{a}対{b}で勝ち。落とし主は、あらわれない。', '学校で落とし物をさがした。{a}対{b}で負け。かくれている物がむずかしい。', '落とし物さがしは{a}対{b}で引き分け。']],
  otag: [['おにごっこで {o}に かった。{a}たい{b}。校ていを ぜんぶ 走った。', 'おにごっこは {a}たい{b}で まけ。{o}は 足が はやすぎる。', 'おにごっこは {a}たい{b}で ひきわけ。足が ぼうだ。'], ['鬼ごっこは{a}対{b}で勝ち。校庭のはしまで逃げた。', '鬼ごっこは{a}対{b}で負け。{o}は、すぐ曲がるからつかまらない。', '鬼ごっこは{a}対{b}で引き分け。']],
  oji: [['モトハシの お兄さんを おいかけた。{a}かい タッチして かった。お兄さんは わらっていた。', 'モトハシの お兄さんを おいかけた。{o}の ほうが たくさん タッチした。', 'モトハシの お兄さんは はやい。{o}と おなじ {a}かいだった。'], ['モトハシのお兄さんを追いかけた。{a}回タッチして勝った。お兄さんは、息も切れていない。', 'モトハシのお兄さんを追いかけた。先回りは{o}のほうがうまい。', 'モトハシのお兄さんを追いかけた。{o}と同じ{a}回だった。']],
  muu: [['ムーが おいかけてきた。ザワザワしたら とまって、にげきった。うしろは 見ていない。', 'ムーに つかまった。耳の そばで 声が した。', ''], ['ムーから逃げきった。あれは作り話のはずなのに。', 'ムーにつかまった。だれにも言わないことにする。', '']],
  mizu: [['水たまりに とびこんだ。くつの 中が ぐちょぐちょに なった。'], ['水たまりにとびこんだ。6年生でも、これはやめられない。']],
  climb: [['こうえんの 木から、ベランダに 上がった。まちが ぜんぶ 見えた。'], ['公園の木からベランダにとびうつった。おとなにはないしょだ。']],
  skate: [['三本みちで スケボーに のった。じめんが ゴーッて いう。'], ['三本道でスケボー。コンクリートの継ぎ目で、ガタンと鳴る。']],
  bike: [['じてんしゃで まちを はしった。さかみちは、足を はなして おりた。'], ['自転車で町を走った。ひできが、立ちこぎでついてくる。']],
  picc: [['ピカピカの 赤い車に のった。だれの車か、わからない。'], ['見たことのない赤い車に乗った。この時代の車じゃない気がする。']],
  bero: [['べろばぁさんに 会って、足が おもくなった。ほんとうだよ。'], ['べろばぁさんに会った。足が重くなったのは、たぶん気のせいだ。']],
  guest: [['しらない子が いっしょに あそぼうと 言った。名まえを きくのを わすれた。'], ['知らない子と遊んだ。どこの棟の子だろう。名前を聞くのを忘れた。']]};
const NK2 = [['きょうも たくさん 走った。どこかの うちから カレーの においが した。', '5じの チャイムは、いつも いいところで なる。', '{o}と いっしょに 帰った。あしたも あそぶ。'], ['夕やけの中を走って帰った。団地に、カレーのにおいがしていた。', '5時のチャイムは、いつもいいところで鳴る。', '{o}と帰った。明日は何をしようか。']];
const nkText = (e, k) => { const o = e.who ? k ? 'しらない子' : '知らない子' : k ? 'おにいちゃん' : 'ひでき', t = NKT[e.g][k ? 0 : 1]; return (e.side ? t[0] : t[e.w > 0 ? 0 : e.w < 0 ? 1 : 2]).replace(/{o}/g, o).replace('{a}', e.a).replace('{b}', e.b); };
function nkPick() {   // ちがう場面を3つまで。たりない分は、いい場面の絵に、ふつうの文
  const k = G.me, v = e => e.p + (e.w > 0 ? 1 : 0) + (e.best ? 2 : 0) + (e.side ? .5 : 0) + (e.who ? 3 : 0) + ({guest: 3, mizu: 2}[e.g] || 0), E = DAY.ev.filter(e => e.img).sort((a, b) => v(b) - v(a)), L = []; for (const e of E) if (L.length < 3 && !L.some(q => q.e.g === e.g)) L.push({e, t: nkText(e, k)}); const R = [...NK2[k ? 0 : 1]]; while (L.length < 3 && R.length) L.push({e: (L[L.length - 1] || {e: null}).e && E[Math.min(L.length, E.length - 1)] || E[0] || null, t: R.splice(Math.floor(Math.random() * R.length), 1)[0].replace(/{o}/g, k ? 'おにいちゃん' : 'ひでき')}); return L;
}
// ---- 画面 ----
const nkS = (i, v) => { $(i).style.display = v ? 'block' : 'none'; }, nkTx = t => { $('nkT').innerHTML = t.replace(/\d+|[A-Z]+/g, m => m.length > 3 || /[A-Z]/.test(m) ? `<i class="up">${m}</i>` : `<i>${m}</i>`); };
const nkImg = e => { if (!e || !e.img) return null; if (!e.cr) e.cr = nkCrayon(e.img, 7 + DAY.d * 13); return e.cr; };
function nkFace(cv, d, t, n) { const q = $('nkP'), x = q.getContext('2d'); x.fillStyle = '#fcf7ea'; x.fillRect(0, 0, 720, 480); if (cv) x.drawImage(cv, 0, 0, 720, 480); $('nkD').textContent = `${d}日目`; $('nkW').textContent = `天気　${DAY.W[d - 1]}`; $('nkN').textContent = KID[n === undefined ? G.me : n].n; nkTx(t); }
function nkOpen() {
  NK.c = nkPick(); NK.sel = 0; NK.ph = 1; $('nik').hidden = false; $('nik').className = ''; $('nkH').textContent = 'きょうのことを、ひとつ えらぶ'; $('nkS').innerHTML = ''; nkS('nkE', 0); NK.c.forEach((c, i) => { const b = document.createElement('button'); b.textContent = c.t; b.onclick = () => { if (NK.ph === 1) { if (NK.sel !== i) AU.hiss(2400, .12, .12, .8); nkSel(i); } }; $('nkS').append(b); }); { const b = document.createElement('button'); b.className = 'go'; b.textContent = 'これを、絵日記にかく'; b.onclick = nkWrite; $('nkS').append(b); } nkSel(0);
}
function nkSel(i) { NK.sel = i; [...$('nkS').children].forEach((b, j) => b.classList.toggle('sel', j === i)); const c = NK.c[i]; nkFace(nkImg(c.e), DAY.d, ''); nkTx(c.t); $('nkT').className = 'pre'; }
function nkWrite() {
  if (NK.ph !== 1) return; NK.ph = 2; const c = NK.c[NK.sel], t = c.t, d = DAY.d, cv = nkImg(c.e); $('nkS').innerHTML = ''; $('nkH').textContent = ''; $('nkT').textContent = ''; $('nkT').className = ''; const s = dayLoad(G.me); s.pages = s.pages.filter(p => p.d < d); s.pages.push({d, t, i: cv ? cv.toDataURL('image/jpeg', .72) : ''}); s.next = d < 3 ? d + 1 : 4; NK.pages = s.pages; if (!lsSet(dayKey(G.me), s)) { s.pages = s.pages.map(p => ({...p, i: ''})); lsSet(dayKey(G.me), s); }
  let n = 0; const tk = () => { if (NK.ph !== 2) return; n++; nkTx(t.slice(0, n)); if (t[n - 1] !== ' ') AU.hiss(3200 + Math.random() * 900, .05, .05, 1.2); if (n < t.length) setTimeout(tk, 52); else setTimeout(() => { if (NK.ph !== 2) return; NK.ph = 3; nkS('nkE', 1); AU.hiss(300, .12, .5, .8); AU.tone(784, .1, .3, .08); setTimeout(() => nkAfter(d), 1100); }, 350); }; setTimeout(tk, 250);
}
function nkBtns(L) { const S = $('nkS'); S.innerHTML = ''; for (const [t, f, c] of L) { const b = document.createElement('button'); b.textContent = t; b.className = c || 'go'; b.onclick = f; S.append(b); } if (PADM.used) padFocus(S.firstChild); }
function nkAfter(d) { if (d < 3) nkBtns([['つぎの日へ', () => dayStart(G.me, d + 1)], ['きょうは、ここまで', dayQuit, 'sub']]); else { $('nkH').textContent = '……あれ？'; nkBtns([['1日目のページを、見てみる', nkOdd]]); } }
function nkOdd() {   // 3日目の手がかり：前のページに、かいていない人かげ
  const p = (NK.pages || []).find(q => q.d === 1); NK.ph = 4; $('nkS').innerHTML = ''; nkS('nkE', 1); $('nik').className = 'turn'; AU.hiss(1200, .3, .25, .6); if (!p || !p.i) { nkEnd(); return; } const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 720; c.height = 480; c.getContext('2d').drawImage(im, 0, 0, 720, 480); nkFace(c, 1, p.t); setTimeout(() => { nkShade(c); nkFace(c, 1, p.t); p.i = c.toDataURL('image/jpeg', .72); const s = dayLoad(G.me); s.pages = s.pages.map(q => q.d === 1 ? p : q); lsSet(dayKey(G.me), s); muSnd(196, 1.6, .12, 0, 'sine'); muSnd(1900, .5, .3, .6); $('nkH').textContent = 'こんな子、かいたかな。'; setTimeout(() => nkBtns([['絵日記を、とじる', nkEnd]]), 1500); }, 1200); }; im.src = p.i;
}
function nkEnd() { NK.ph = 5; nkBook(G.me, 1); }
function nkBook(k, end) {   // 3日分をならべて見る
  const s = dayLoad(k), L = end ? NK.pages : s.pages; $('nik').hidden = false; $('nik').className = 'book'; $('nkH').textContent = end ? `${KID[k].n}の、3日間` : `${KID[k].n}の絵日記`; const B = $('nkB'); B.innerHTML = ''; for (const p of L) { const e = document.createElement('div'), i = document.createElement('img'), b = document.createElement('b'), t = document.createElement('p'); if (p.i) i.src = p.i; i.alt = ''; b.textContent = `${p.d}日目　${DAY.W[p.d - 1]}`; t.textContent = p.t; e.append(b, i, t); B.append(e); } nkBtns(end ? [['タイトルへ', dayQuit]] : [['とじる', () => { $('nik').hidden = true; }]]);
}
// ---- タイトル：3日間の物語か、自由に歩くか ----
const dayMode = () => lsGet('shin_mode', 1);
function dayTitle() {
  const m = dayMode(); document.querySelectorAll('[data-dm]').forEach(b => { b.classList.toggle('sel', +b.dataset.dm === m); b.onclick = () => { lsSet('shin_mode', +b.dataset.dm); dayTitle(); }; }); $('rule').textContent = m ? '1日に4つ遊べる。5時のチャイムが鳴ったら、うちへ帰って絵日記をかく。' : '時計は気にせず、すきなだけ歩いて遊ぶ。白い輪に入ると始まる。';
  [0, 1].forEach(k => { const s = dayLoad(k), e = $('dn' + k); e.hidden = !m || !s.pages.length; e.textContent = s.next > 3 ? '3日間おわり。もう一度、1日目から' : `つづき：${s.next}日目から`; }); const L = [1, 0].filter(k => dayLoad(k).pages.length); $('toNk').hidden = !L.length; $('toNk').onclick = () => { NK.k = L[NK.k === L[0] && L[1] !== undefined ? 1 : 0]; nkBook(NK.k); };
}
function dayGo(k) { const s = dayLoad(k); dayStart(k, s.next > 3 ? 1 : s.next); }
