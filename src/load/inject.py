# src/load/load.js を index.html の <script id="load"> に差しこむ：python3 src/load/inject.py
import pathlib, re
r = pathlib.Path(__file__).resolve().parents[2]; p = r / 'index.html'; s = p.read_text(encoding='utf8'); js = (r / 'src/load/load.js').read_text(encoding='utf8')
b = '<script id="load">\n' + js.strip() + '\n</script>\n'
if '<script id="load">' in s: s = re.sub(r'<script id="load">.*?</script>\n', lambda m: b, s, count=1, flags=re.S)
else: i = s.index('<script id="gfx">'); s = s[:i] + b + s[i:]
p.write_text(s, encoding='utf8')
