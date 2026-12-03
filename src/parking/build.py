import sys
race=sys.argv[1] if len(sys.argv)>1 else 'index.html'; out=sys.argv[2] if len(sys.argv)>2 else 'parking.html'
s=open('shell.html').read()
s=s.replace('__STAMP__','2026-12-03 10:00 JST（Ver.22）').replace('__STAMP_JA__','2026年12月3日 10:00（Ver.22）').replace('__RACE__',race)
s=s.replace('__CORE__',open('park_core.js').read()).replace('__SOL__',open('solutions.json').read()).replace('__P3D__',open('park_3d.js').read()).replace('__UI__',open('park_ui.js').read())
open(out,'w').write(s); print(out,len(s))
