# src/laps/laps.js を index.html の <script id="laps"> に差しこむ（gfx の後ろ）：python3 src/laps/inject.py
import re, pathlib
r = pathlib.Path(__file__).resolve().parents[2]; p = r / 'index.html'; s = p.read_text(encoding='utf8'); js = (r / 'src/laps/laps.js').read_text(encoding='utf8')
b = '<script id="laps">\n' + js + '</script>\n'
if '<script id="laps">' in s: s = re.sub(r'<script id="laps">.*?</script>\n', lambda m: b, s, flags=re.S)
else:
    i = s.index('</script>\n', s.index('<script id="gfx">')) + len('</script>\n'); s = s[:i] + b + s[i:]
b = '<script id="sets">\n' + (r / 'src/laps/sets.js').read_text(encoding='utf8') + '</script>\n'
if '<script id="sets">' in s: s = re.sub(r'<script id="sets">.*?</script>\n', lambda m: b, s, flags=re.S)
else: s = s.replace('<script id="laps">', b + '<script id="laps">', 1)
p.write_text(s, encoding='utf8'); print(len(s))
