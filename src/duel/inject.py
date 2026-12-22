import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
s = (R / 'index.html').read_text(encoding='utf-8'); m = (R / 'src/duel/duel.js').read_text(encoding='utf-8').strip()
a, b = '// DUEL-BEGIN', '// DUEL-END'
i, j = s.index(a), s.index(b)
(R / 'index.html').write_text(s[:i] + a + '\n' + m + '\n' + s[j:], encoding='utf-8')
print('ok')
