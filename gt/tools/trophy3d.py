# the trophy as real geometry (drawn live by src/trophy.js): python3 trophy3d.py <font.ttf> <out.bin.gz>
import bpy,math,sys,json,gzip,struct,numpy as np
from mathutils import Vector
FONT,OUT=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
MAT=['gold','satin','black','enamel'];M={n:bpy.data.materials.new(n) for n in MAT}
font=bpy.data.fonts.load(FONT);PARTS=[]   # (object, digit) digit 0 = always shown
def add(me,m,dg=0,smooth=True):
    o=bpy.data.objects.new('o',me) if not isinstance(me,bpy.types.Object) else me
    if o.name not in sc.collection.objects:sc.collection.objects.link(o)
    o.data.materials.clear();o.data.materials.append(M[m]);PARTS.append((o,dg,smooth));return o
def lathe(pts,m,n=128,fl=None):
    v=[];f=[]
    for k,(r,z) in enumerate(pts):
        for i in range(n):
            a=i/n*math.tau;rr=r*(1+(fl(k/(len(pts)-1),a) if fl else 0));v.append((rr*math.cos(a),rr*math.sin(a),z))
    for j in range(len(pts)-1):
        for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    me=bpy.data.meshes.new('l');me.from_pydata(v,[],f);me.update();return add(me,m)
def spl(P,k=8):
    out=[]
    for i in range(len(P)-1):
        p0=P[max(i-1,0)];p1=P[i];p2=P[i+1];p3=P[min(i+2,len(P)-1)]
        for j in range(k):
            t=j/k;out.append(tuple(.5*((2*p1[a])+(-p0[a]+p2[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(-p0[a]+3*p1[a]-3*p2[a]+p3[a])*t**3) for a in range(len(p1))))
    return out+[P[-1]]
def ring(r,z,t,m='gold',n=128):   # round moulding
    return lathe([(r+t*math.cos(a),z+t*math.sin(a)) for a in [-math.pi/2+math.pi*i/8 for i in range(9)]],m,n)
def beads(r,z,s,c):
    v=[];f=[];U,W=8,5
    for q in range(c):
        a=q/c*math.tau;b=len(v)
        for j in range(W+1):
            for i in range(U):
                p=j/W*math.pi;h=i/U*math.tau;v.append((r*math.cos(a)+s*math.sin(p)*math.cos(h),r*math.sin(a)+s*math.sin(p)*math.sin(h),z+s*math.cos(p)))
        for j in range(W):
            for i in range(U):f.append((b+j*U+i,b+(j+1)*U+i,b+(j+1)*U+(i+1)%U,b+j*U+(i+1)%U))
    me=bpy.data.meshes.new('b');me.from_pydata(v,[],f);me.update();add(me,'gold')
# ---- base: two black steps, gold mouldings
lathe([(0,0),(.62,0),(.635,.012),(.635,.075),(.625,.09),(.585,.095),(.575,.11),(.572,.325),(.582,.34),(.60,.345),(.605,.36),(.60,.385),(.585,.395),(0,.395)],'black')
ring(.632,.098,.014);ring(.574,.128,.010);ring(.574,.322,.010)
lathe([(.0,.395),(.50,.395),(.505,.40),(.505,.415),(.49,.425),(.47,.43)],'gold')
beads(.485,.436,.0145,84)
lathe(spl([(.465,.425),(.455,.452),(.40,.475),(.29,.50),(.20,.535),(.135,.60),(.098,.68),(.085,.735)],7),'gold')
ring(.098,.75,.022);ring(.085,.785,.014)
lathe(spl([(.085,.79),(.135,.825),(.158,.868),(.135,.912),(.085,.945)],6),'gold',160,lambda t,a:.05*math.sin(t*math.pi)*math.cos(a*16))
ring(.085,.952,.014);ring(.10,.982,.018)
lathe(spl([(.088,.995),(.115,1.02),(.20,1.055)],6),'gold')
# ---- bowl: lobed below, satin band above
def lobe(t,a):
    e=math.sin(min(1,t*1.25)*math.pi/2)*min(1,(1-t)*7);return .034*e*(abs(math.cos(a*12))**.7*2-1)
lathe(spl([(.20,1.05),(.33,1.09),(.445,1.19),(.525,1.35),(.560,1.60)],8),'gold',288,lobe)
ring(.566,1.612,.013);beads(.578,1.640,.0165,96);ring(.566,1.668,.013)
lathe(spl([(.556,1.675),(.560,1.80),(.578,1.95),(.612,2.08),(.655,2.165)],7),'satin',128)
lathe([(.652,2.150),(.672,2.158),(.684,2.172),(.686,2.186),(.678,2.198),(.662,2.203),(.646,2.198),(.636,2.18)]+spl([(.632,2.165),(.585,2.04),(.545,1.85),(.52,1.6),(.44,1.32),(.28,1.15),(0,1.10)],5),'gold')
# ---- handles: tapering scrolls
def tube(P,R,m='gold',U=14):
    v=[];f=[];n=len(P)
    for i,p in enumerate(P):
        a=P[max(0,i-1)];b=P[min(n-1,i+1)];dx,dz=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dz) or 1;nx,nz=-dz/l,dx/l
        for k in range(U):
            h=k/U*math.tau;c,s=math.cos(h)*R(i/(n-1)),math.sin(h)*R(i/(n-1))*1.15;v.append((p[0]+nx*c,s,p[1]+nz*c))
    for i in range(n-1):
        for k in range(U):f.append((i*U+k,(i+1)*U+k,(i+1)*U+(k+1)%U,i*U+(k+1)%U))
    v+=[(P[0][0],0,P[0][1]),(P[-1][0],0,P[-1][1])]
    for k in range(U):f+=[(len(v)-2,k,(k+1)%U),(len(v)-1,(n-1)*U+(k+1)%U,(n-1)*U+k)]
    return v,f
for s in(1,-1):
    curl=[(.80+(.085-.0105*i)*math.cos(i*.62+2.4),2.135+(.085-.0105*i)*math.sin(i*.62+2.4)) for i in range(7,-1,-1)]
    P1=spl([(.535,1.985),(.60,2.035),(.70,2.115),(.86,2.165),(1.00,2.09),(1.045,1.91),(.985,1.70),(.86,1.53),(.72,1.41),(.59,1.345),(.46,1.33)],9)
    P2=spl([(.995,1.72),(1.055,1.66),(1.085,1.585),(1.055,1.525),(1.00,1.525),(.98,1.57),(1.01,1.60)],8)
    for P,R in((P1,lambda t:.042+.019*math.sin(math.pi*min(1,t))**.8),(P2,lambda t:.030*(1-t)**.6+.011)):
        v,f=tube([(s*x,z) for x,z in P],R);
        if s<0:f=[q[::-1] for q in f]
        me=bpy.data.meshes.new('h');me.from_pydata(v,[],f);me.update();add(me,'gold')
# ---- lettering
def text(t,sz,m,dg=0,ex=.012,bv=.004,sx=1):
    cu=bpy.data.curves.new('t','FONT');cu.body=t;cu.font=font;cu.size=sz;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=ex;cu.bevel_depth=bv;cu.bevel_resolution=2;cu.resolution_u=6
    o=bpy.data.objects.new('t',cu);sc.collection.objects.link(o);bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);return add(me,m,dg)
def place(o,a,r,z):   # stand on the outside of a cylinder, facing out; a=0 is the front
    o.rotation_euler=(math.pi/2,0,a);o.location=(math.sin(a)*r,-math.cos(a)*r,z)
def width(ch,sz):
    if ch==' ':return sz*.28
    cu=bpy.data.curves.new('w','FONT');cu.body=ch;cu.font=font;cu.size=sz;o=bpy.data.objects.new('w',cu);sc.collection.objects.link(o);bpy.context.view_layer.update();w=o.dimensions.x;bpy.data.objects.remove(o);return w+sz*.10
T='MINI GRAND PRIX';SZ=.185;W=[width(q,SZ) for q in T]
for back in(0,math.pi):
    x=-sum(W)/2
    for q,w in zip(T,W):
        if q!=' ':place(text(q,SZ,'gold',0,.008,.004),(x+w/2)/.575+back,.575,.225)
        x+=w
    # medallion with the place number, laurel on both sides
    zc=1.905;R0=.575
    def disc(pts,m,dg=0):
        o=lathe(pts,m,72);o.rotation_euler=(math.pi/2,0,back);o.location=(math.sin(back)*.52,-math.cos(back)*.55,zc);return o
    disc([(.150,.072),(.0,.072)],'enamel');disc([(.184,0),(.184,.05),(.180,.080),(.170,.092),(.158,.092),(.150,.082),(.148,.068)],'gold')
    for d in(1,2,3):
        o=text(str(d),.27,'gold',d,.014,.006);o.rotation_euler=(math.pi/2,0,back);o.location=(math.sin(back)*.632,-math.cos(back)*.632,zc)
    for s in(1,-1):
        v=[];f=[]
        def leaf(cx,cz,an,L,B):   # pointed leaf with a raised rib, wrapped on the bowl
            b=len(v);n=8
            for i in range(n+1):
                t=i/n;wd=B*math.sin(math.pi*t**.8)*(1-.25*t);
                for j,(k,h) in enumerate(((-1,.0),(-.5,.017),(0,.026),(.5,.017),(1,.0))):
                    lx=t*L;ly=k*wd;X=cx+lx*math.cos(an)-ly*math.sin(an);Z=cz+lx*math.sin(an)+ly*math.cos(an)
                    zz=zc+Z;rs=np.interp(zz,[1.675,1.80,1.95,2.08,2.165],[.556,.560,.578,.612,.655])+.002+h*(math.sin(math.pi*min(1,t*1.1+.05))*.8+.2)+.010*math.sin(math.pi*t)
                    aa=X/R0+back;v.append((math.sin(aa)*rs,-math.cos(aa)*rs,zz))
            for i in range(n):
                for j in range(4):
                    q=(b+i*5+j,b+(i+1)*5+j,b+(i+1)*5+j+1,b+i*5+j+1);A,B_,C_=(Vector(v[k]) for k in q[:3]);nn=(B_-A).cross(C_-A);f.append(q if nn.x*A.x+nn.y*A.y>0 else q[::-1])
        for i in range(8):
            t=i/7;th=-math.pi/2+.42+t*2.15;r=.235;cx=r*math.cos(th);cz=r*math.sin(th);tg=th+math.pi/2;L=.125-.035*t
            leaf(s*cx,cz,(tg-.50) if s>0 else math.pi-(tg-.50),L,.026);leaf(s*(r-.012)*math.cos(th),(r-.012)*math.sin(th),(tg+.42) if s>0 else math.pi-(tg+.42),L*.72,.020)
        me=bpy.data.meshes.new('lf');me.from_pydata(v,[],f);me.update();o=add(me,'gold')
# ---- outward normals, smooth with hard edges, ambient occlusion baked into vertices
bpy.context.view_layer.update();import bmesh
P=[];N=[];C=[];groups=[];base=0
objs=[]
for o,dg,sm in PARTS:
    me=o.data;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    if me.name[0] in 'hb' and me.name[:2]!='lf':bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=.62);me.color_attributes.new('ao','FLOAT_COLOR','CORNER');me.color_attributes.active_color_index=0;o['dg']=dg;objs.append(o)
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.device='CPU';w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.8
for o in objs:o.hide_render=o['dg']>1   # digits: bake with the 1 in place
for o in bpy.data.objects:o.select_set(False)
for o in objs:
    if o['dg']<2:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO')
key={}
for o in objs:
    me=o.data;mw=np.array(o.matrix_world);co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@mw[:3,:3].T+mw[:3,3]
    nl=np.empty(len(me.loops)*3,'f');me.corner_normals.foreach_get('vector',nl);nl=nl.reshape(-1,3)@mw[:3,:3].T
    vi=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',vi);c=np.empty(len(me.loops)*4,'f');me.color_attributes['ao'].data.foreach_get('color',c);c=c.reshape(-1,4)[:,0]
    if o['dg']>1:c[:]=1
    else:   # average corners of one vertex
        s=np.bincount(vi,c,len(co));k=np.bincount(vi,None,len(co));c=(s/np.maximum(k,1))[vi]
    m=MAT.index(me.materials[0].name);key.setdefault((m,o['dg']),[]).append(np.hstack([co[vi],nl,c[:,None]]))
V=[];I=[];off=0
for (m,dg),a in sorted(key.items()):
    a=np.vstack(a);q=np.hstack([np.round(a[:,:3]*12000),np.round(a[:,3:6]*127),np.round(np.clip(a[:,6:],0,1)*255)]).astype('i4')
    u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.ravel();groups.append([m,dg,off,len(inv)]);I.append(inv+sum(map(len,V)));V.append(u);off+=len(inv)
V=np.vstack(V);I=np.concatenate(I)
# order vertices by first use (compresses well)
_,f=np.unique(I,return_index=True);od=I[np.sort(f)];mp=np.empty(len(V),'i8');mp[od]=np.arange(len(od));V=V[od];I=mp[I]
h=json.dumps({'v':len(V),'i':len(I),'g':groups,'s':12000,'mat':MAT}).encode();h+=b' '*(-(len(h)+4)%4)
d=np.diff(I,prepend=0).astype('<i4')
b=struct.pack('<I',len(h))+h+d.tobytes()+V[:,:3].T.astype('<i2').tobytes()+V[:,3:6].T.astype('i1').tobytes()+V[:,6].astype('u1').tobytes()
open(OUT,'wb').write(gzip.compress(b,9));print('verts',len(V),'tris',len(I)//3,'bytes',len(gzip.compress(b,9)),groups)
