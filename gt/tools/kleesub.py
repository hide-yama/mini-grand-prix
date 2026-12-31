# 絵日記の手書き風フォント（Klee One 600、OFL）。文を足したら作り直す：npm pack @fontsource/klee-one を /tmp/klee に広げてから
import glob
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
txt=set(open('/root/gt/src/hk/s_nikki.js').read()+open('/root/gt/src/hk/r_days.js').read()+'0123456789日目天気たかひろひできPK')
need={ord(c) for c in txt}|set(range(0x3041,0x30ff))|set(range(32,127));parts=[];done=set()
D='/tmp/klee/package/files/'
for f in sorted(glob.glob(D+'klee-one-latin-600-normal.woff2'))+sorted(glob.glob(D+'klee-one-japanese-600-normal-*.woff2')):
    t=TTFont(f);h=(set(t.getBestCmap())&need)-done
    if not h:continue
    done|=h;o=subset.Options();o.layout_features=['vert','vrt2'];o.name_IDs=[];o.drop_tables+=['VORG','BASE','GPOS','GDEF','STAT'];s=subset.Subsetter(o);s.populate(unicodes=h);s.subset(t);t.flavor=None;p='/tmp/klee/p%d.ttf'%len(parts);t.save(p);parts.append(p)
m=Merger().merge(parts);m.flavor='woff2';m.save('/root/gt/public/assets/ui/klee.bin');print(len(done),''.join(chr(c) for c in need-done if c>0x2fff))
