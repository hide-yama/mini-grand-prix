# 源さん（src/shop/genzo.js）を index.html に差しこみ、店（SHOP）の動きをつなぐ。何度実行してもよい：python3 src/shop/inject.py
import pathlib, re
r = pathlib.Path(__file__).resolve().parents[2]; p = r / 'index.html'; s = p.read_text(encoding='utf8'); js = (r / 'src/shop/genzo.js').read_text(encoding='utf8').strip()
b = '// GENZO-BEGIN（正は src/shop/genzo.js）\n' + js + '\n// GENZO-END\n'
if '// GENZO-BEGIN' in s: s = re.sub(r'// GENZO-BEGIN.*?// GENZO-END\n', lambda m: b, s, count=1, flags=re.S)
else: i = s.index('var SHOP = (() => {'); s = s[:i] + b + s[i:]
def once(a, c, mark):
    global s
    if mark in s: return
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, c)
once("    if (XT.keeper) {   // Blender版の源さん（職人のおじいちゃん）\n", "    if (XT.keeper && XT.keeper.getObjectByName('Hips')) return makeGenzo(T, XT.keeper);   // 人の体の源さん（骨・表情つき）\n    if (XT.keeper) {   // 前のBlender版\n", 'return makeGenzo(T, XT.keeper)')
once("    el.classList.add('show'); let n = 0; sp.textContent = ''; lastTalk = txt;", "    talk.end = performance.now() + txt.length * 45 + 150;\n    el.classList.add('show'); let n = 0; sp.textContent = ''; lastTalk = txt;", 'talk.end = performance.now()')
once("    kd.torso.scale.y = 1 + Math.sin(sway * 2.2) * .012;\n", "    if (kd.genzo) kd.tick(dt, cam.position, {talk: performance.now() < (talk.end || 0), wave: phase === 'intro' && t > 4.0 && t < 6.1, tune: kind === 'tune'});\n    else kd.torso.scale.y = 1 + Math.sin(sway * 2.2) * .012;\n", 'if (kd.genzo) kd.tick(')
once("      kd.arms[1].rotation.z = t > TK", "      if (!kd.genzo) kd.arms[1].rotation.z = t > TK", 'if (!kd.genzo) kd.arms[1].rotation.z = t > TK')
once("document.body.classList.remove('shopAnim'); kd.arms[1].rotation.z = 0;", "document.body.classList.remove('shopAnim'); if (!kd.genzo) kd.arms[1].rotation.z = 0;", 'if (!kd.genzo) kd.arms[1].rotation.z = 0;')
once("      kd.arms[1].rotation.z *= .92;", "      if (!kd.genzo) kd.arms[1].rotation.z *= .92;", 'if (!kd.genzo) kd.arms[1].rotation.z *= .92;')
once("    if (phase !== 'out') { const hp = keeper", "    if (phase !== 'out' && !kd.genzo) { const hp = keeper", "phase !== 'out' && !kd.genzo")
once("return [[-4.0, 1.75, -2.8], [-5.4, 1.45, -5.45]];", "return [[-4.65, 1.62, -3.85], [-5.4, 1.53, -5.45]];", '[-4.65, 1.62, -3.85]')
# 「買う？いじる？」と聞かれている間は、源さんの前に立つ（自転車が台に出たら台のほうを見る）
once("  function browsePose() {\n", "  function browsePose() {\n    if (kind === 'shop' && !car && keeper && keeper.userData.genzo && !$('stAsk').hidden) return innerWidth > innerHeight ? [[-4.68, 1.6, -3.9], [-5.4, 1.42, -5.45]] : [[-4.62, 1.62, -3.75], [-5.4, 1.42, -5.45]];\n", "!$('stAsk').hidden) return innerWidth")
once("cam.position.lerp(v1, 1 - Math.pow(.05, dt)); cam.lookAt(v2);", "cam.position.lerp(v1, 1 - Math.pow(.05, dt)); if (!tick.lk) tick.lk = v2.clone(); tick.lk.lerp(v2, 1 - Math.pow(.02, dt)); cam.lookAt(tick.lk);", 'tick.lk.lerp(v2')
once("      cam.position.copy(v1); cam.lookAt(v2);\n    } else if (phase === 'browse')", "      cam.position.copy(v1); cam.lookAt(v2); (tick.lk = tick.lk || v2.clone()).copy(v2);\n    } else if (phase === 'browse')", '(tick.lk = tick.lk || v2.clone()).copy(v2)')
p.write_text(s, encoding='utf8'); print('ok')
