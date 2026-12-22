# src/somen/somen.js を index.html に差しこむ：python3 src/somen/inject.py
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / 'index.html'
s = P.read_text(encoding='utf-8'); js = (R / 'src/somen/somen.js').read_text(encoding='utf-8').strip()
A, B = '// SOMEN-BEGIN', '// SOMEN-END'
if A not in s:   # はじめの1回だけ：前のそうめんを取りのぞき、つなぎ目を直す
    def sub(old, new, cnt=1):
        global s
        assert s.count(old) == cnt, (s.count(old), old[:80]); s = s.replace(old, new)
    i = s.index('// ================= 🎋 流しそうめん（Blender'); j = s.index('\n}\n', s.index('function updateSomen(dt) {')) + 3
    s = s[:i] + A + '\n' + B + '\n' + s[j:]
    a = s.index("  {id: 'somen',"); b = s.index("  {id: 'sushi',", a); s = s[:a] + '/*SOMEN-DEF*/' + s[b:]
    sub('/*SOMEN-DEF*/', (R / 'src/somen/course.txt').read_text(encoding='utf-8').rstrip() + '\n')
    sub("function stageKey(def) { return def && def.stage ?", "function stageKey(def) { return def && def.stage && !def.live ?")
    sub("  if (COURSE.stage && STAGE.hf) return stageH(x, z);", "  if (COURSE.live) return 0;\n  if (COURSE.stage && STAGE.hf) return stageH(x, z);")
    sub("  for (const [a, b] of def._ramps) {\n    const idx = [];", "  if (!def.live) for (const [a, b] of def._ramps) {\n    const idx = [];")
    sub("g.visible = !def.city && !def.park;", "g.visible = !def.city && !def.park && !def.live;")
    sub("const g2 = g.clone(); g2.visible = true;", "const g2 = g.clone(); g2.visible = !def.live;")
    sub("for (const r of [0, Math.PI]) { const t = textPlane('🏁 GOAL'", "if (!def.live) for (const r of [0, Math.PI]) { const t = textPlane('🏁 GOAL'")
    a = s.index("  if (SOMEN && i >= SOMEN.fl[0]"); b = s.index("  if (SUSHI && i >= SUSHI.be[0]", a)
    s = s[:a] + "  if (SOMEN) {   // 樋の水：区間ごとに水が増える。大皿の中はゆるいうず\n    if (pipeIn(i)) return [[6, 8, 10][L - 1], Math.sin(t * .9 + i * .045) * [1.4, 2.2, 2.8][L - 1], 0, '💧 水に流される！'];\n    if (i >= SOMEN.land) return [3, 0, 0, null];\n  }\n" + s[b:]
    a = s.index("  if (SOMEN) { say(L === 2 ? '💧 2周目"); b = s.index("  if (SUSHI) { say(L === 2", a); s = s[:a] + "  if (SOMEN) somenSection(L, say);\n" + s[b:]
    sub("    else if (o.kind === 'tomato') {", "    else if (o.kind === 'ice') { c.v *= .6; c.spin = Math.max(c.spin, .45); c.bounce = .25; if (c === player) { toast('🧊 氷にぶつかった！'); shake = .3; audio.beep(1300, .12, 'triangle', .12); } }\n    else if (o.kind === 'tomato') {")
    sub("    const i = (N - 14 - row * 9 + N) % N;\n    const lat", "    const i = COURSE.live ? Math.round(N - (15 + row * 12) / SEG) : (N - 14 - row * 9 + N) % N;\n    const lat")   # 長いコースでも12mおきにならぶ
    sub("onsen: 137, dam: 160};", "onsen: 137, dam: 160, somen: 160};")   # 手ざわり・競り合い・コインを動かす
    sub("y: p.y + (RAMP[i] || 0) + (up || 1), z:", "y: p.y + (RAMP[i] || 0) + (up || 1) + (pipeIn(i) ? pipeY(lat) : 0), z:")   # src/coin/coin.js も同じ直し
    sub("for (let i = m(70); i < N - m(40); i += m(82))", "for (let i = m(70); i < (FIN || N) - m(40); i += m(82))")
    sub(": [.2, .47, .74];\n  for (const f of fr) {", ": def.boxAt || [.2, .47, .74];\n  for (const f of fr) {")
    sub("courses: [7, 3, 8, 9, 5]},   // 空港→", "courses: [7, 10, 3, 8, 9, 5]},   // 空港→工場→")
    sub("courses: [10, 11, 12, 13, 14]},   // ふつうはコースにならない場所（工場…これから増やす）", "courses: [11, 12, 14]},   // ふつうはコースにならない場所。電子レンジ（13）は作り直すまでカップに入れない（タイムアタックでは走れる）")
    s = re.sub(r'"somen":\[\[[^"]*?\]\],(?=")', '', s)   # 前の形のカメラ・路肩の表
    s = re.sub(r"stg_somen: 'somen_stage.json', ", '', s)
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
P.write_text(s, encoding='utf-8'); print('ok', len(s))
