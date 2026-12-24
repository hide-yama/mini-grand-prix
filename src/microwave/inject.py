# src/microwave/*.js を index.html に差しこむ：python3 src/microwave/inject.py（最新の index.html に何度かけてもよい。ドミノ倒し・ピンボールの部品を使うので、その2つがかかっていること）
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / 'index.html'; H = pathlib.Path(__file__).parent
s = P.read_text(encoding='utf-8'); js = '\n'.join((H / f).read_text(encoding='utf-8').strip() for f in ('a_light.js', 'b_kitchen.js', 'c_oven.js', 'd_road.js', 'e_game.js')); A, B = '// MICROWAVE-BEGIN', '// MICROWAVE-END'
assert '// PINBALL-END' in s and 'var STG = STG ||' in s
if A not in s: s = s.replace('// PINBALL-END\n', '// PINBALL-END\n' + A + '\n' + B + '\n', 1)
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
d = (H / 'course.txt').read_text(encoding='utf-8').rstrip().rstrip(','); a = s.index("  {id: 'microwave',"); m = re.compile(r'\]\]\}(,?)\n').search(s, a); s = s[:a] + d + m.group(1) + '\n' + s[m.end():]
s = s.replace("stg_microwave: 'microwave_stage.json', ", '', 1).replace(' microwave: 4.4,', '', 1)   # 前の焼きこみデータはもう読まない
s = re.sub(r'"microwave":\[\[[\d,\[\]]*?\]\],', '', s)   # 前の道のためのカメラ・路肩の表
if 'microwave:' not in s[s.index('const COURSE_PAR'):][:500]: s = re.sub(r"(const COURSE_PAR = \{[^}]*)\}", r"\1, microwave: 150}", s, count=1)
if "microwave: 'race_" not in s: s = s.replace("RACE: {pinball: 'race_night',", "RACE: {pinball: 'race_night', microwave: 'race_magic',", 1)
s = re.sub(r"(\{id: 'bikkuri'.*?courses: \[)([\d, ]+)\]\},.*", lambda m: m.group(1) + m.group(2) + (', 13' if '13' not in m.group(2) else '') + ']},   // ふつうはコースにならない場所', s, count=1)
P.write_text(s, encoding='utf-8'); print('ok', len(s))
