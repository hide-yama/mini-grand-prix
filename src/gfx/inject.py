# src/gfx/gfx.js を index.html の <script id="gfx"> に差しこむ：python3 src/gfx/inject.py
import re, pathlib
r = pathlib.Path(__file__).resolve().parents[2]; p = r / 'index.html'; s = p.read_text(encoding='utf8'); js = (r / 'src/gfx/gfx.js').read_text(encoding='utf8')
b = '<script id="gfx">\n' + js + '</script>\n'
s = re.sub(r'<script id="gfx">.*?</script>\n', lambda m: b, s, flags=re.S) if '<script id="gfx">' in s else s.replace('</body>', b + '</body>')
p.write_text(s, encoding='utf8'); print(len(s))
