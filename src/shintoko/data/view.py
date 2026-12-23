import json,sys
from PIL import Image,ImageDraw,ImageFont
F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s)
a=json.load(open('osm_raw.json'));b=json.load(open('osm_west.json'))
x0,x1,z0,z1=map(float,sys.argv[1:5]);K=float(sys.argv[5])
im=Image.new('RGB',(int((x1-x0)*K),int((z1-z0)*K)),'#f4f1ea');d=ImageDraw.Draw(im)
T=lambda p:[((p[i]-x0)*K,(p[i+1]-z0)*K) for i in range(0,len(p),2)]
for p in b['b']: 
    if len(p)>=6:d.polygon(T(p),fill='#cfc6b8')
for t,p in a['w']+b['w']:
    if len(p)<4:continue
    if t.get('building') and len(p)>=6:d.polygon(T(p),fill='#b8a890')
    elif t.get('leisure')=='park' and len(p)>=6:d.polygon(T(p),fill='#b9dca0')
for t,p in a['w']+b['w']:
    if len(p)<4:continue
    h=t.get('highway')
    if h: d.line(T(p),fill={'primary':'#d33','trunk':'#d33','tertiary':'#e80','unclassified':'#c0a000','residential':'#777'}.get(h,'#bbb'),width=5 if h in('tertiary','primary','trunk') else 3 if h in('unclassified','residential') else 1)
    if t.get('waterway'): d.line(T(p),fill='#28f',width=5)
    if t.get('railway'): d.line(T(p),fill='#000',width=2)
for x in range(int(x0//50*50),int(x1),50):d.line([((x-x0)*K,0),((x-x0)*K,im.height)],fill='#8888ff');d.text(((x-x0)*K,0),str(x),font=F(13),fill='#00c')
for z in range(int(z0//50*50),int(z1),50):d.line([(0,(z-z0)*K),(im.width,(z-z0)*K)],fill='#8888ff');d.text((0,(z-z0)*K),str(z),font=F(13),fill='#00c')
if len(sys.argv)>7:
    r=json.load(open('route.json'));q=[(((x/1.2)-x0)*K,((z/1.2)-z0)*K) for x,z,y in r['ctrl']];d.line(q+q[:1],fill='#e0007a',width=6)
im.save(sys.argv[6])
