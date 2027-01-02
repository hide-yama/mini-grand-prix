import re,glob,os
G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # gt/
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
D='/tmp/font/node_modules/@fontsource/noto-sans-jp/files/'  # npm i @fontsource/noto-sans-jp@6.0.1 in /tmp/font
txt=set(''.join(open(f).read() for f in glob.glob(G+'/src/*.js')+[G+'/public/index.html',G+'/../touring/index.html',G+'/public/ui.css']))
txt|={chr(c) for c in range(0x3041,0x30ff)}|{chr(c) for c in range(32,127)}
need={ord(c) for c in txt if ord(c)<0x20 or 1}
parts=[];done=set()
for f in sorted(glob.glob(D+'noto-sans-jp-*-900-normal.woff2'))+sorted(glob.glob(D+'noto-sans-jp-japanese-900-normal-*.woff2')):
    t=TTFont(f);cm=set(t.getBestCmap());h=(cm&need)-done
    if not h or 'japanese-900-normal.woff2' in f:continue
    done|=h;o=subset.Options();o.layout_features=[];o.name_IDs=[];o.notdef_outline=False;o.drop_tables+=['vhea','vmtx','VORG','BASE','GPOS','GSUB','GDEF','STAT'];s=subset.Subsetter(o);s.populate(unicodes=h);s.subset(t);p='/tmp/font/p%d.ttf'%len(parts);t.flavor=None;t.save(p);parts.append(p)
m=Merger().merge(parts);m.flavor='woff2';m.save(G+'/public/assets/ui/jp.bin')
miss=[chr(c) for c in need-done if c>0x2fff];print(len(done),len(parts),'missing',''.join(miss))
