# src/domino/domino.js を index.html に差しこむ：python3 src/domino/inject.py（最新の index.html に何度かけてもよい）
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / 'index.html'; H = pathlib.Path(__file__).parent
s = P.read_text(encoding='utf-8'); js = (H / 'domino.js').read_text(encoding='utf-8').strip(); A, B = '// DOMINO-BEGIN', '// DOMINO-END'
def sub(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
if 'var STG = STG ||' not in s:   # 共通のつなぎ目：STG[コースの stage] = {build, tick, flow, section, hit, replay}
    sub("var STAGE = STAGE || {hf: null, leaves: null};", "var STAGE = STAGE || {hf: null, leaves: null};\nvar STG = STG || {};   // 新しいコースのつなぎ口：STG[def.stage] = {build(def), tick(dt), flow(c), section(区間, say), hit(c, dt), replay(t, dt)}（src/domino など）")
    sub("else if (def.stage === 'somen') { try { buildSomenStage(def);", "else if (typeof STG !== 'undefined' && STG && STG[def.stage]) { try { STG[def.stage].build(def); } catch (e) { console.error(e); } } else if (def.stage === 'somen') { try { buildSomenStage(def);")
    sub("if (COURSE.somen) updateSomen(dt);", "if (COURSE.somen) updateSomen(dt); if (STG[COURSE.stage]) STG[COURSE.stage].tick(dt);")
    sub("  const i = c.idx, t = raceT, L = LAPN;\n", "  const i = c.idx, t = raceT, L = LAPN; if (STG[COURSE.stage]) return STG[COURSE.stage].flow ? STG[COURSE.stage].flow(c) : null;\n")
    sub("  if (SOMEN) somenSection(L, say);\n", "  if (SOMEN) somenSection(L, say);\n  if (STG[COURSE.stage] && STG[COURSE.stage].section) STG[COURSE.stage].section(L, say);\n")
    sub("  if (SNOWOBS.length) snowObsHit(c);\n", "  if (SNOWOBS.length) snowObsHit(c);\n  if (STG[COURSE.stage] && STG[COURSE.stage].hit) STG[COURSE.stage].hit(c, dt);\n")
    sub("  if (SNOWOBS.length) snowObsAvoid(c);\n", "  if (SNOWOBS.length) snowObsAvoid(c);\n  if (STG[COURSE.stage] && STG[COURSE.stage].avoid) STG[COURSE.stage].avoid(c);\n")
    sub("COURSE.washer) { COURSE_SIGS = []; return; }", "COURSE.washer || COURSE.live) { COURSE_SIGS = []; return; }")
    sub("!def.microwave && !def.washer) SNOWOBS = [];", "!def.microwave && !def.washer && !def.live) SNOWOBS = [];")
    sub("COURSE.microwave || COURSE.washer)); }", "COURSE.microwave || COURSE.washer || COURSE.live)); }")
    t = (R / 'src/replay/replay.js').read_text(encoding='utf-8'); o = "if (COURSE.sea) updateSea(d);\n"; n = "if (COURSE.sea) updateSea(d); if (STG[COURSE.stage] && STG[COURSE.stage].replay) STG[COURSE.stage].replay(R.t, d);\n"
    sub(o, n)
    if o in t: (R / 'src/replay/replay.js').write_text(t.replace(o, n), encoding='utf-8')
if "o.kind === 'marble'" not in s:
    sub("    else if (o.kind === 'agv') {", "    else if (o.kind === 'marble') { c.v *= .6; c.spin = Math.max(c.spin, .5); c.bounce = .3; if (c === player) { toast('🔮 ビー玉にはじかれた！'); shake = .35; audio.beep(1500, .1, 'triangle', .12); } }\n    else if (o.kind === 'agv') {")
if 'STG[k].leave' not in s: sub("  PIPE = null; FALLM = new Uint8Array(N);", "  for (const k in STG) if (STG[k].leave) STG[k].leave();   // 前のコースの表示をかたづける\n  PIPE = null; FALLM = new Uint8Array(N);")
if A not in s: s = s.replace('// SOMEN-END\n', '// SOMEN-END\n' + A + '\n' + B + '\n', 1)
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
d = (H / 'course.txt').read_text(encoding='utf-8').rstrip() + '\n'
if "  {id: 'domino'," in s: a = s.index("  {id: 'domino',"); m = re.compile(r'\]\]\}(,?)\n').search(s, a); s = s[:a] + d.rstrip().rstrip(',') + m.group(1) + '\n' + s[m.end():]
else: a = s.index('\n];\n', s.index('const COURSES = [')); q = s[a - 1]; s = s[:a] + ('' if q == ',' else ',') + '\n' + d.rstrip().rstrip(',') + s[a:]
if 'domino:' not in s[s.index('const COURSE_PAR'):][:400]: s = re.sub(r"(const COURSE_PAR = \{[^}]*)\}", r"\1, domino: 150}", s, count=1)
i = s.index("{id: 'bikkuri'"); j = s.index(']', i); n = len(re.findall(r"^  \{id: '", s[s.index('const COURSES = ['):s.index('\n];\n', s.index('const COURSES = ['))], re.M)); k = [m for m in re.findall(r"^  \{id: '(\w+)'", s[s.index('const COURSES = ['):s.index('\n];\n', s.index('const COURSES = ['))], re.M)].index('domino')
if not re.search(r'\b%d\b' % k, s[s.index('courses: [', i):j]): s = s[:j] + ', %d' % k + s[j:]
P.write_text(s, encoding='utf-8'); print('ok', len(s), 'コース番号', k, '全', n)
