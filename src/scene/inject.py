# src/scene/scene.js を index.html の <script id="scene"> に差しこむ（gfx の前）：python3 src/scene/inject.py
import re, pathlib
r = pathlib.Path(__file__).resolve().parents[2]; p = r / 'index.html'; s = p.read_text(encoding='utf8'); js = (r / 'src/scene/scene.js').read_text(encoding='utf8')
b = '<script id="scene">\n' + js + '</script>\n'
s = re.sub(r'<script id="scene">.*?</script>\n', lambda m: b, s, flags=re.S) if '<script id="scene">' in s else s.replace('<script id="gfx">', b + '<script id="gfx">', 1)
p.write_text(s, encoding='utf8'); print(len(s))
