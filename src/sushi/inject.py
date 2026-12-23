# src/sushi/*.js を index.html に差しこむ：python3 src/sushi/inject.py
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / 'index.html'; D = R / 'src/sushi'
s = P.read_text(encoding='utf-8'); js = '\n'.join((D / f).read_text(encoding='utf-8').strip() for f in ['a_base.js', 'b_sushi.js', 'c_road.js', 'd_room.js', 'e_game.js'])
A, B = '// SUSHI-BEGIN', '// SUSHI-END'
if A not in s:   # はじめの1回だけ：前の回転寿司を取りのぞき、つなぎ目を直す
    def sub(old, new, cnt=1):
        global s
        assert s.count(old) == cnt, (s.count(old), old[:90]); s = s.replace(old, new)
    i = s.index('// ================= 🍣 回転寿司（Blender'); j = s.index('// ================= 🧺 洗濯機', i)
    s = s[:i] + A + '\n' + B + '\n' + s[j:]
    a = s.index("  {id: 'sushi',"); b = s.index("  {id: 'microwave',", a); s = s[:a] + (D / 'course.txt').read_text(encoding='utf-8').rstrip() + '\n' + s[b:]
    sub('somen: 160};', 'somen: 160, sushi: 178};')
    sub("  if (SUSHI && i >= SUSHI.be[0] && i <= SUSHI.be[1]) return [L >= 2 ? 5.5 : 3.5, 0, 0, '🍣 レーンに運ばれる！'];", "  if (SUSHI && i >= SUSHI.be[0] && i <= SUSHI.be[1] && !(FALLM[i] & 4)) return [SUSHI.sp, 0, 0, '🍣 レーンに運ばれる！'];")
    a = s.index("  if (SUSHI) { say(L === 2"); b = s.index("  if (MWAVE) { say(L === 2", a); s = s[:a] + "  if (SUSHI) { if (reset) sushiReset(); sushiSection(L, say); }\n" + s[b:]
    sub("    else if (o.kind === 'ice') { c.v *= .6;", "    else if (o.kind === 'ikura') { c.v *= .88; o.pop = 5; for (let q = 0; q < 40; q++) sparks.emit(o.m.position.x, o.m.position.y, o.m.position.z, (Math.random() - .5) * 13, 2 + Math.random() * 7, (Math.random() - .5) * 13, .7, 1, .36, .06); if (c === player) { feelPop('🟠 ぷちっ！', '#ffb070'); shake = .15; audio.beep(520, .06, 'sine', .16); setTimeout(() => audio.beep(260, .09, 'sine', .14), 45); } }\n    else if (o.kind === 'yunomi') { c.v *= .62; c.spin = Math.max(c.spin, .4); c.bounce = .25; o.wob = .7; if (c === player) { toast('🍵 湯呑みにぶつかった！ あちち'); shake = .3; audio.beep(980, .12, 'triangle', .13); } }\n    else if (o.kind === 'wasabi') { c.v *= .66; c.spin = Math.max(c.spin, .5); if (c === player) { toast('🟢 わさびがツーン！'); shake = .3; audio.beep(1500, .22, 'sawtooth', .06); } }\n    else if (o.kind === 'ice') { c.v *= .6;")
    sub("CURV[(c.idx + Math.round(c.v * .9 / (TRACK_LEN / N)) + k) % N]);\n  let vmax", "CURV[(c.idx + Math.round(c.v * .9 / (TRACK_LEN / N)) + k) % N]); if (COURSE.sushi) curv *= .45;   // 寿司の道は大きなカーブがつづくので、ライバルもゆるめない\n  let vmax")
    sub("if (!def.sushi) SUSHI = null;", "if (!def.sushi) { if (SUSHI) suOff(); SUSHI = null; }")
    s = re.sub(r'"sushi":\[\[[^"]*?\]\],(?=")', '', s); s = re.sub(r',"sushi":\[\[[^"]*?\]\](?=\})', '', s)   # 前の形のカメラ・路肩の表
    s = re.sub(r"stg_sushi: 'sushi_stage.json', ", '', s); s = s.replace('snow: 7.1, sushi: 6.2, ', 'snow: 7.1, ')
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
P.write_text(s, encoding='utf-8'); print('ok', len(s), '"sushi":[[' in s, 'sushi_stage' in s)
