# src/pinball/pinball.js を index.html に差しこむ：python3 src/pinball/inject.py（最新の index.html に何度かけてもよい。ドミノ倒しの部品とつなぎ目 STG を使うので、先に src/domino/inject.py がかかっていること）
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / 'index.html'; H = pathlib.Path(__file__).parent
s = P.read_text(encoding='utf-8'); js = (H / 'pinball.js').read_text(encoding='utf-8').strip(); A, B = '// PINBALL-BEGIN', '// PINBALL-END'
assert '// DOMINO-END' in s and 'var STG = STG ||' in s
if A not in s: s = s.replace('// DOMINO-END\n', '// DOMINO-END\n' + A + '\n' + B + '\n', 1)
a = s.index(A); b = s.index(B); s = s[:a] + A + '\n' + js + '\n' + s[b:]
d = (H / 'course.txt').read_text(encoding='utf-8').rstrip().rstrip(',')
if "  {id: 'pinball'," in s: a = s.index("  {id: 'pinball',"); m = re.compile(r'\]\]\}(,?)\n').search(s, a); s = s[:a] + d + m.group(1) + '\n' + s[m.end():]
else: a = s.index('\n];\n', s.index('const COURSES = [')); s = s[:a] + ('' if s[a - 1] == ',' else ',') + '\n' + d + s[a:]
if 'pinball:' not in s[s.index('const COURSE_PAR'):][:500]: s = re.sub(r"(const COURSE_PAR = \{[^}]*)\}", r"\1, pinball: 150}", s, count=1)
if "pinball: 'race_" not in s: s = s.replace("RACE: {forest: 'race_forest',", "RACE: {pinball: 'race_night', forest: 'race_forest',", 1)
ids = re.findall(r"^  \{id: '(\w+)'", s[s.index('const COURSES = ['):s.index('\n];\n', s.index('const COURSES = ['))], re.M); k = ids.index('pinball'); i = s.index("{id: 'bikkuri'"); j = s.index(']', i)
if not re.search(r'\b%d\b' % k, s[s.index('courses: [', i):j]): s = s[:j] + ', %d' % k + s[j:]
P.write_text(s, encoding='utf-8'); print('ok', len(s), 'コース番号', k, '全', len(ids))
