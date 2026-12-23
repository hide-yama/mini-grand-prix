# src/washer/*.js を index.html に差しこむ：python3 src/washer/inject.py（何度でもよい）
# はじめの1回だけ、前の洗濯機を取りのぞいて、つなぎ目（index.html と src/coin・src/replay・src/gfx）を直す
import re, pathlib, subprocess
R = pathlib.Path(__file__).resolve().parents[2]; D = R / 'src/washer'; P = R / 'index.html'
s = P.read_text(encoding='utf-8'); js = '\n'.join((D / f).read_text(encoding='utf-8').strip() for f in ['engine.js', 'look.js', 'scene.js', 'world.js', 'stage.js'])
A, B = '// WASHER-BEGIN', '// WASHER-END'
def sub(old, new, src=None):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
    if src:
        f = R / src; t = f.read_text(encoding='utf-8')
        if new not in t: assert t.count(old) == 1, (src, old[:90]); f.write_text(t.replace(old, new), encoding='utf-8')
def cutfn(name):
    global s
    i = s.index('\nfunction ' + name + '(') + 1; j = s.index('\n}\n', i) + 3; s = s[:i] + s[j:]
if A not in s:
    i = s.index('// ================= 🧺 洗濯機（Blender'); j = s.index('var WASH = null;\n', i) + len('var WASH = null;\n'); s = s[:i] + A + '\n' + B + '\n' + s[j:]
    cutfn('buildWasherStage'); cutfn('updateWasher')
    sub("TAN[i].dot(TAN[(i + 12) % N]))));\n", "TAN[i].dot(TAN[(i + 12) % N]))));\n  if (def.washer) CURV = CURV.map(v => v * .4);   // 角がゆるく見える広い道なので、ライバルは落としすぎない\n")
    sub("  CURV = P.map((_, i) =>", "  if (def.washer) wmUnroll(def);   // 洗濯機：計算用の平らな道に入れかえる\n  CURV = P.map((_, i) =>")
    sub("Math.abs(lat) > HALF + 1.4 && !pipeIn(c.idx);", "Math.abs(lat) > HALF + 1.4 && !pipeIn(c.idx) && !wmFree(c.idx);")
    i = s.index("  if (WASH && i >= WASH.IT[0]"); j = s.index("  return null;\n", i); s = s[:i] + "  if (WASH) return wmFlow(c);\n" + s[j:]
    i = s.index("  if (WASH && FIN) { say("); j = s.index("\n}\n", i); s = s[:i] + "  if (WASH) washerSection(L, say);" + s[j:]
    sub("  else { if (window.GFX && GFX.on) GFX.render(paused ? 0 : dt); else renderer.render(scene, camera); renderView(); }", "  else { wmOn(); try { if (window.GFX && GFX.on) GFX.render(paused ? 0 : dt); else renderer.render(scene, camera); renderView(); } finally { wmOff(); } }   // wmOn：洗濯機だけ、描く間は本当の場所へ")
    sub("  renderer.render(scene, viewCam);", "  if (WASH && COURSE.washer) wmView(viewCam, c);\n  renderer.render(scene, viewCam);")
    sub("  if (COURSE.live) return 0;", "  if (COURSE.live) return COURSE.washer ? -9999 : 0;")
    sub("function drawMini() {\n", "function drawMini() {\n  if (WASH && COURSE.washer && !WM.mini) return wmMini(drawMini);\n")
    sub("    else if (o.kind === 'pin') {", "    else if (o.kind === 'toy') { c.v *= o.mul; c.bounce = .28; c.spin = Math.max(c.spin, .4); if (c === player) { toast(o.msg); shake = .25; audio.beep(260, .14, 'triangle', .12); } }   // 洗濯機\n    else if (o.kind === 'pin') {")
    sub("  const m = d => Math.round(d / SEG), DB = COURSE.coast", "  if (WASH && COURSE.washer) { wmCoins(put); return L; }\n  const m = d => Math.round(d / SEG), DB = COURSE.coast", 'src/coin/coin.js')
    sub("if (Math.abs(l) > m) cp.addScaledVector(SIDE[b]", "if (Math.abs(l) > m && !wmFree(b)) cp.addScaledVector(SIDE[b]", 'src/replay/replay.js')
    sub("  if (state !== 'race' || c.pos.distanceToSquared(player.pos) > 4900 || c.air) return;", "  if (state !== 'race' || c.pos.distanceToSquared(player.pos) > 4900 || c.air || COURSE.washer) return;", 'src/gfx/gfx.js')
    sub("somen: 160", "somen: 160, washer: 150")
    s = re.sub(r',?"washer":\[(\[[^"]*?\])?\](?=[,}])', '', s)
    sub("stg_washer: 'washer_stage.json', ", ''); sub(", washer: 8.2};", "};", None)
a = s.index("  {id: 'washer',"); b = s.index('\n];', a); e = s.index("]},", s.index('   ctrl:', a)) if '   ctrl:' in s[a:b] else None
nx = s.find("\n  {id: '", a + 5); end = min([k for k in (nx + 1 if nx > 0 else 10**9, b + 1)]); s = s[:a] + (D / 'course.txt').read_text(encoding='utf-8') + s[end:]
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
P.write_text(s, encoding='utf-8'); print('ok', len(s))
