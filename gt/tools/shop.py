# MOTOR WORKS, the car shop: python3 shop.py <view|bake|all> . Blender axes: x right, y into the shop, z up; front wall at y=0
import os,bpy,bmesh,sys,json,math,random,gzip,struct,time
import numpy as np
from mathutils import Vector as V,Matrix,Euler
MODE=sys.argv[1] if len(sys.argv)>1 else 'view';OUT='/tmp/shop/'
random.seed(7);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
AT=json.load(open(OUT+'atlas.json'));pi=math.pi
MATS={};ML=[]
# kinds: 0 plain 1 brick 2 wood(grain axis) 3 checker floor 4 plaster 5 metal 6 asphalt/concrete 7 paving 8 print 9 light 10 glass 11 leather 12 rubber 13 stripes
def m(n,k,c,r=.6,me=0,ax=0):MATS[n]=len(ML);ML.append(dict(n=n,k=k,c=c,r=r,m=me,ax=ax))
m('brick',1,(.33,.115,.070),.88);m('brickd',1,(.20,.085,.06),.9);m('brickw',1,(.62,.57,.49),.85)
m('oakx',2,(.30,.155,.070),.42,0,0);m('oaky',2,(.30,.155,.070),.42,0,1);m('oakz',2,(.30,.155,.070),.42,0,2)
m('dkx',2,(.085,.045,.025),.55,0,0);m('dky',2,(.085,.045,.025),.55,0,1);m('dkz',2,(.085,.045,.025),.55,0,2);m('maho',2,(.17,.055,.028),.28,0,0);m('mahoz',2,(.17,.055,.028),.28,0,2)
m('floor',3,(.5,.5,.5),.16);m('plaster',4,(.70,.64,.51),.85);m('ceil',2,(.13,.075,.042),.7,0,1)
m('green',0,(.018,.075,.045),.32);m('cream',0,(.74,.67,.52),.45);m('stone',6,(.45,.41,.34),.85);m('red',0,(.42,.022,.014),.25);m('redm',0,(.40,.020,.014),.35);m('black',0,(.016,.016,.017),.35);m('blue',0,(.02,.07,.20),.35);m('yellow',0,(.62,.36,.03),.35);m('grey',0,(.20,.21,.22),.45);m('white',0,(.80,.78,.72),.4)
m('steel',5,(.56,.57,.58),.28,1);m('dsteel',5,(.20,.205,.21),.42,1);m('brass',5,(.72,.47,.17),.22,1);m('chrome',5,(.80,.81,.82),.07,1);m('copper',5,(.72,.32,.18),.28,1)
m('asphalt',6,(.055,.055,.058),.9);m('conc',6,(.30,.29,.27),.8);m('pave',7,(.36,.33,.28),.85)
m('print',8,(.5,.45,.4),.45);m('printg',8,(.5,.4,.35),.16)
m('bulb',9,(1,.72,.42),14);m('tube',9,(.92,.96,1),7);m('win',9,(1,.62,.30),1.6);m('shade',9,(.10,.55,.26),1.2);m('neon',9,(1,.12,.06),9)
m('glass',10,(.6,.65,.65),.03);m('leather',11,(.115,.040,.022),.38);m('cloth',11,(.42,.38,.30),.95);m('rug',11,(.25,.03,.03),.98);m('rubber',12,(.018,.018,.019),.85);m('awn',13,(.018,.10,.055),.8,0,0);m('leaf',0,(.045,.13,.03),.5);m('soil',0,(.05,.03,.02),.95);m('terra',0,(.38,.13,.06),.8);m('paper',0,(.75,.71,.60),.85);m('skyc',9,(.55,.62,.75),1.0)
# ---- geometry goes in as (verts, faces, mat, uvs) per moving group
GR={}
CG='static'
def emit(bm,mat,g='static',uv=None,sm=35):
    if g=='static':g=CG
    G=GR.setdefault(g,dict(v=[],f=[],m=[],u=[],s=[]));o=len(G['v']);bm.normal_update();bm.verts.index_update()
    for v in bm.verts:G['v'].append(tuple(CUR@v.co))
    ul=bm.loops.layers.uv.active
    for f in bm.faces:
        G['f'].append([o+v.index for v in f.verts]);G['m'].append(MATS[mat]);G['s'].append(sm);G['u'].append([tuple(l[ul].uv) for l in f.loops] if ul else [(0,0)]*len(f.verts))
    bm.free()
CUR=Matrix.Identity(4);ST=[]
class at:
    def __init__(s,x=0,y=0,z=0,rz=0,rx=0,ry=0,k=1):s.M=Matrix.Translation((x,y,z))@Euler((rx,ry,rz)).to_matrix().to_4x4()@Matrix.Scale(k,4)
    def __enter__(s):
        global CUR;ST.append(CUR);CUR=CUR@s.M
    def __exit__(s,*a):
        global CUR;CUR=ST.pop()
def box(x,y,z,sx,sy,sz,mat,b=.008,g='static',seg=2):
    """centre x,y ; bottom z"""
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts);bmesh.ops.translate(bm,vec=(x,y,z+sz/2),verts=bm.verts)
    b=min(b,min(sx,sy,sz)*.45)
    if b>0:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=seg if b>.012 else 1,affect='EDGES',profile=.6)
    emit(bm,mat,g)
def lathe(P,mat,g='static',n=28,x=0,y=0,z=0):
    bm=bmesh.new();R=[]
    for r,h in P:R.append([bm.verts.new((x+r*math.cos(2*pi*k/n),y+r*math.sin(2*pi*k/n),z+h)) for k in range(n)] if r>1e-5 else [bm.verts.new((x,y,z+h))])
    for a,b in zip(R,R[1:]):
        for k in range(n):
            q=[a[k%len(a)],a[(k+1)%len(a)],b[(k+1)%len(b)],b[k%len(b)]];w=[]
            for v in q:
                if v not in w:w.append(v)
            if len(w)>2:bm.faces.new(w)
    emit(bm,mat,g)
def cyl(a,b,r,mat,g='static',n=16,r2=None,cap=True):
    a,b=V(a),V(b);d=b-a;L=d.length;q=d.to_track_quat('Z','Y').to_matrix().to_4x4();r2=r if r2 is None else r2;c=min(.006,r*.25)
    P=[(0,0),(r-c,0),(r,c),(r2,L-c),(r2-c,L),(0,L)] if cap else [(r,0),(r2,L)]
    global CUR;ST.append(CUR);CUR=CUR@Matrix.Translation(a)@q;lathe(P,mat,g,n);CUR=ST.pop()
def tube(P,r,mat,g='static',n=10,closed=False):
    P=[V(p) for p in P];bm=bmesh.new();R=[];N=len(P);up=None
    for i,p in enumerate(P):
        a=P[(i-1)%N] if closed or i else p;b=P[(i+1)%N] if closed or i<N-1 else p;t=(b-a).normalized()
        if up is None:up=t.orthogonal()
        up=(up-t*up.dot(t)).normalized();s=t.cross(up);R.append([bm.verts.new(p+up*r*math.cos(2*pi*k/n)+s*r*math.sin(2*pi*k/n)) for k in range(n)])
    for i in range(N if closed else N-1):
        A,B=R[i],R[(i+1)%N]
        for k in range(n):bm.faces.new([A[k],A[(k+1)%n],B[(k+1)%n],B[k]])
    if not closed:bm.faces.new(R[0][::-1]);bm.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);emit(bm,mat,g,sm=60)
def torus(x,y,z,R,r,mat,g='static',ax='z',n=36,k=12,sq=1):
    P=[]
    M={'z':Matrix.Identity(4),'x':Matrix.Rotation(pi/2,4,'Y'),'y':Matrix.Rotation(pi/2,4,'X')}[ax]
    global CUR;ST.append(CUR);CUR=CUR@Matrix.Translation((x,y,z))@M;prof=[(R+r*math.cos(2*pi*i/k),r*sq*math.sin(2*pi*i/k)) for i in range(k+1)];lathe(prof,mat,g,n);CUR=ST.pop()
def card(name,x,y,z,w,h,rz=0,rx=0,g='static',mat='print'):
    """printed face looking to -y at rz=0; centre x,y,z"""
    X,Y,W,H=AT[name];bm=bmesh.new();q=[bm.verts.new(p) for p in((-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2))];f=bm.faces.new(q);l=bm.loops.layers.uv.new('a');e=1.5
    for lp,(u,v) in zip(f.loops,((X+e,Y+H-e),(X+W-e,Y+H-e),(X+W-e,Y+e),(X+e,Y+e))):lp[l].uv=(u/2048,v/2048)
    with at(x,y,z,rz,rx):emit(bm,mat,g)
def cardc(name,x,y,z,r,h,g='static',n=20):  # label round a can
    X,Y,W,H=AT[name];bm=bmesh.new();l=bm.loops.layers.uv.new('a')
    for k in range(n):
        a,b=2*pi*k/n,2*pi*(k+1)/n;f=bm.faces.new([bm.verts.new((x+r*math.cos(t),y+r*math.sin(t),q)) for t,q in((a,z),(b,z),(b,z+h),(a,z+h))])
        for lp,(u,v) in zip(f.loops,((k/n*2%1,1),((k+1)/n*2%1 or 1,1),((k+1)/n*2%1 or 1,0),(k/n*2%1,0))):lp[l].uv=((X+2+u*(W-4))/2048,(Y+2+v*(H-4))/2048)
    emit(bm,'print',g,sm=60)
def shape(outer,holes,depth,mat,plane='xz',g='static',b=0):
    """flat shape with holes, extruded. xz: thickness runs +y"""
    cu=bpy.data.curves.new('s','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=depth/2;cu.bevel_depth=b;cu.bevel_resolution=1
    for L in[outer]+holes:
        s=cu.splines.new('POLY');s.points.add(len(L)-1);s.use_cyclic_u=True
        for p,(u,v) in zip(s.points,L):p.co=(u,v,0,1)
    o=bpy.data.objects.new('s',cu);sc.collection.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bm=bmesh.new();bm.from_mesh(me);bpy.data.objects.remove(o)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
    if plane=='xz':bmesh.ops.transform(bm,matrix=Matrix.Translation((0,depth/2,0))@Matrix.Rotation(pi/2,4,'X'),verts=bm.verts)
    else:bmesh.ops.translate(bm,vec=(0,0,depth/2),verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);emit(bm,mat,g)
def arch(cx,w,y0,y1,ry,n=24):return[(cx-w/2,y0),(cx+w/2,y0)]+[(cx+w/2*math.cos(pi*k/n),y1+ry*math.sin(pi*k/n)) for k in range(n+1)]
def ring(cx,w,y0,y1,ry,t,d,mat,y,g='static'):  # frame following an arch
    o=arch(cx,w,y0,y1,ry);i=arch(cx,w-2*t,y0+t,y1,ry-t)
    with at(0,y,0):shape(o,[i],d,mat,g=g)
XW,DP,HT=10,13,4.9
# ================= building
WIN=[(-5.75,5.6),(5.75,5.6)]
sh=[(-11.6,0),(11.6,0),(11.6,7.6),(-11.6,7.6)]
with at(0,0,0):shape(sh,[arch(c,w,.95,3.0,.95) for c,w in WIN]+[arch(0,3.5,.02,2.95,.75)],.42,'brick')
box(0,.34,0,0.02,.02,.02,'brick')
for x in(-11.3,-2.33,2.33,11.3):  # pilasters
    box(x,-.09,.0,.62,.30,.62,'stone',.02);box(x,-.07,.62,.50,.22,5.0,'brickd',.012);box(x,-.09,5.55,.66,.32,.16,'cream',.02)
for x,w in((-6.8,8.3),(6.8,8.3)):box(x,-.05,0,w,.14,.62,'stone',.015);box(x,-.07,.62,w,.2,.07,'cream',.012)
for c,w in WIN:
    box(c,-.10,.86,w+.3,.34,.10,'cream',.02)
    ring(c,w,.95,3.0,.95,.10,.14,'green',.10)
    for d in(-1.86,-.62,.62,1.86):box(c+d,.17,1.0,.055,.09,2.0+.92*math.sqrt(max(0,1-(d/(w/2))**2)),'green',.008)
    for z in(1.68,2.36,3.02):box(c,.17,z,w-.16,.07,.05,'green',.006)
    bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,.18,z)) for x,z in arch(c,w-.1,1.0,3.0,.9)]);bmesh.ops.triangulate(bm,faces=[f]);emit(bm,'glass','glass')
    # inner board with curtain rail, plants
# door
ring(0,3.5,0,2.95,.75,.14,.30,'green',.06);box(0,.2,2.86,3.3,.12,.12,'green',.012)
for k in range(1,6):
    a=pi*k/6;cyl((0,.2,2.98),(1.58*math.cos(a),.2,2.98+.60*math.sin(a)),.022,'green',n=8)
torus(0,.2,2.98,.3,.024,'green',ax='y',n=24,k=8)
bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,.21,z)) for x,z in arch(0,3.3,2.96,2.97,.60)]);bmesh.ops.triangulate(bm,faces=[f]);emit(bm,'glass','glass')
box(0,-.1,-.02,3.6,.75,.07,'stone',.02)
for s,g in((-1,'doorL'),(1,'doorR')):
    c=s*.795;w=1.56
    for x in(c-w/2+.07,c+w/2-.07):box(x,.2,.05,.14,.07,2.8,'green',.012,g)
    for z,h in((.05,.24),(.92,.14),(2.71,.14)):box(c,.2,z,w-.2,.07,h,'green',.012,g)
    box(c,.2,.29,w-.26,.035,.63,'green',.006,g);box(c,.2,.38,w-.5,.06,.45,'green',.02,g);box(c,.2,1.06,.03,.05,1.66,'green',.006,g);box(c,.2,1.85,w-.26,.05,.03,'green',.006,g)
    bm=bmesh.new();bm.faces.new([bm.verts.new(p) for p in((c-w/2+.1,.2,1.05),(c+w/2-.1,.2,1.05),(c+w/2-.1,.2,2.72),(c-w/2+.1,.2,2.72))]);emit(bm,'glass','glassL' if s<0 else 'glassR')
    x=s*.10;cyl((x,.13,.98),(x,.13,1.34),.017,'brass',g,10);cyl((x,.17,1.0),(x,.10,1.0),.012,'brass',g,8);cyl((x,.17,1.32),(x,.10,1.32),.012,'brass',g,8);box(c,.155,.08,w-.3,.012,.18,'brass',.003,g)
card('open',.795,.155,2.3,.42,.28,g='doorR');box(.795,.165,2.15,.45,.012,.31,'dkx',.003,'doorR')
# entablature and sign
box(0,-.14,5.62,23.2,.44,.14,'cream',.03);box(0,-.05,5.72,23.0,.22,1.22,'green',.02);box(0,-.16,6.92,23.3,.5,.12,'cream',.03);box(0,-.24,7.04,23.6,.72,.16,'cream',.05);box(0,.1,7.2,23.3,.5,.55,'brickd',.03);box(0,.08,7.72,23.6,.7,.12,'stone',.04)
for k in range(58):box(-11.4+k*.4,-.28,6.78,.13,.18,.14,'cream',.015)
box(0,-.19,5.76,8.2,.08,1.14,'dkx',.02);card('sign',0,-.235,6.33,7.9,1.157)
for x in(-7.6,7.6):card('enamel',x,-.17,6.33,3.1,.91);box(x,-.13,5.86,3.2,.06,.94,'dkx',.01)
# gooseneck lamps
def goose(x,y,z,g='static'):
    P=[(x,y,z)]+[(x,y-.42-.42*math.sin(a-pi/2)*1.0-.0,z+.32+.32*math.sin(a)) for a in[]]
    P=[(x,y,z),(x,y-.10,z+.16),(x,y-.30,z+.36),(x,y-.56,z+.42),(x,y-.78,z+.34),(x,y-.88,z+.16)]
    Q=[]
    for i in range(len(P)-1):
        for t in(0,.34,.67):Q.append(tuple(V(P[i]).lerp(V(P[i+1]),t)))
    tube(Q+[P[-1]],.018,'black',n=8);cyl((x,y+.02,z),(x,y-.02,z),.06,'black',n=16)
    with at(x,y-.90,z+.13,rx=-.5):lathe([(.035,.06),(.05,.03),(.06,-.02),(.17,-.10),(.21,-.16),(.215,-.17),(.20,-.165),(.15,-.10),(.04,-.02),(0,-.02)],'green');lathe([(0,-.05),(.045,-.075),(.055,-.11),(.035,-.15),(0,-.16)],'bulb',n=14)
for x in(-7.6,-2.7,0,2.7,7.6):goose(x,-.40,7.0)
# hanging round sign
tube([(2.33,-.18,5.2),(2.33,-1.35,5.2)],.022,'black',n=8);tube([(2.33,-.18,4.75),(2.33,-.6,4.86),(2.33,-1.1,5.17)],.015,'black',n=8)
for y in(-.5,-1.15):cyl((2.33,y,5.2),(2.33,y,5.03),.008,'black',n=6)
cyl((2.29,-.82,4.6),(2.37,-.82,4.6),.47,'black',n=48);card('round',2.283,-.82,4.6,.90,.90,rz=-pi/2);card('round',2.377,-.82,4.6,.90,.90,rz=pi/2)
# awnings
for c,w in WIN:
    n=1
    bm=bmesh.new();x0,x1=c-w/2-.25,c+w/2+.25
    pr=[(-.10,4.42),(-.55,4.22),(-1.15,3.72),(-1.16,3.70),(-1.16,3.44)]
    N=46
    for i in range(len(pr)-1):
        for k in range(N):
            a,b=x0+(x1-x0)*k/N,x0+(x1-x0)*(k+1)/N;zz=lambda x:0 if i<3 else .055*abs(math.sin((x-x0)/(x1-x0)*pi*11.5))
            bm.faces.new([bm.verts.new((a,pr[i][0],pr[i][1])),bm.verts.new((a,pr[i+1][0],pr[i+1][1]+zz(a))),bm.verts.new((b,pr[i+1][0],pr[i+1][1]+zz(b))),bm.verts.new((b,pr[i][0],pr[i][1]))])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);emit(bm,'awn')
    for x in(x0,x1):
        bm=bmesh.new();bm.faces.new([bm.verts.new((x,y,z)) for y,z in[(-.10,4.42),(-.55,4.22),(-1.15,3.72),(-.10,3.72)]]);emit(bm,'awn');cyl((x,-.10,3.4),(x,-1.12,3.72),.014,'black',n=8)
# street
def flat(x0,x1,y0,y1,z,mat,nx=1,ny=1):
    bm=bmesh.new();q=[[bm.verts.new((x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,z)) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny):
        for i in range(nx):bm.faces.new([q[j][i],q[j][i+1],q[j+1][i+1],q[j+1][i]])
    emit(bm,mat)
CG='far'
flat(-24,24,-3.6,.02,-.02,'pave',4,2);box(0,-3.72,-.16,48,.26,.15,'stone',.02);flat(-24,24,-15,-3.8,-.15,'asphalt',4,2);flat(-24,24,-19,-15,-.02,'pave',4,1)
for x in range(-22,23,4):flat(x-.9,x+.9,-9.5,-9.38,-.146,'white')
# neighbours and the other side of the street
for s in(-1,1):
    box(s*17.7,.35,-.1,12.2,.9,9.2,'brickw' if s<0 else 'brickd',0);box(s*17.7,-.12,0,12.2,.2,.7,'stone',.02)
    for fx in(13.4,16.2,19):
        for fz,h in((1.0,1.9),(4.6,1.9)):
            box(s*fx,-.12,fz-.08,1.7,.16,.09,'cream',.01);box(s*fx,-.10,fz+h,1.7,.12,.16,'cream',.01);box(s*fx,-.105,fz,1.42,.03,h,'win' if (fx+fz*3+s)%3<1.6 else 'black',0)
            for q in(-.35,0,.35):box(s*fx+q,-.13,fz,.05,.05,h,'cream',.005)
            box(s*fx,-.13,fz+h*.5,1.42,.05,.05,'cream',.005)
for k,(w,h,mt) in enumerate(((7,8,'brickw'),(6,10,'brickd'),(8,7.4,'plaster'),(7,9.6,'brick'),(9,8.4,'brickw'),(7,10.5,'brickd'))):
    x=-21+k*7.8;box(x,-20.5,0,w+.6,3,h,mt,0);box(x,-18.95,h-.2,w+.8,.4,.25,'cream',.02)
    for fx in np.arange(-w/2+1,w/2-.5,1.7):
        for fz in np.arange(1.2,h-1.8,2.6):box(x+fx,-18.98,fz,1.0,.06,1.6,'win' if random.random()<.55 else 'black',0)
CG='static'
# street furniture: lamp post, petrol pump, tubs, bench
def lamp(x,y):
    lathe([(.20,0),(.21,.06),(.15,.10),(.12,.5),(.13,.55),(.07,.62),(.055,2.9),(.08,2.95),(.05,3.0),(.05,3.15)],'green',x=x,y=y,n=20);tube([(x-.32,y,2.85),(x+.32,y,2.85)],.018,'green',n=8)
    lathe([(.10,3.15),(.19,3.55),(.24,3.58),(.10,3.78),(.03,3.84),(.03,3.92),(0,3.93)],'green',x=x,y=y,n=6);lathe([(0,3.18),(.09,3.2),(.16,3.52),(0,3.54)],'bulb',x=x,y=y,n=6)
lamp(-10.6,-2.9);lamp(10.6,-2.9)
def pump(x,y,rz=0):
    with at(x,y,0,rz):
        box(0,0,0,.72,.5,.16,'stone',.02);box(0,0,.16,.60,.40,.12,'cream',.03);box(0,0,.28,.56,.37,1.25,'redm',.06,seg=3);lathe([(.0,0),(.30,0),(.30,.06),(.27,.10),(0,.10)],'chrome',x=0,y=0,z=1.52,n=24)
        cyl((0,-.13,1.86),(0,.13,1.86),.25,'chrome',n=36);cyl((0,-.145,1.86),(0,.145,1.86),.225,'white',n=36);card('pump',0,-.147,1.86,.40,.40,mat='printg');cyl((0,-.2,1.12),(0,-.17,1.12),.19,'chrome',n=32);card('gauge',0,-.203,1.12,.27,.27,mat='printg');box(0,-.19,.60,.38,.02,.24,'cream',.01);box(0,-.205,.65,.26,.02,.12,'black',.004)
        tube([(.29,0,1.25),(.42,-.02,1.1),(.46,-.03,.75),(.44,-.03,.45),(.38,-.03,.42),(.345,-.03,.6),(.34,-.03,.95)],.018,'rubber',n=8);box(.33,-.03,.95,.05,.05,.22,'chrome',.01)
pump(-9.2,-1.25)
def tub(x,y,s=1,k=26):
    with at(x,y,0,k=s):
        lathe([(0,0),(.20,0),(.27,.40),(.30,.41),(.30,.47),(.26,.47),(.25,.42),(0,.42)],'terra',n=24)
        for i in range(k*3):
            a,b=random.random()*2*pi,random.random();r=.06+.30*b;h=.62+.42*(1-b)+random.random()*.12;bm=bmesh.new();c=V((r*math.cos(a),r*math.sin(a),h));q=Euler((random.random()*1.4-.7,random.random()*1.4-.7,a)).to_matrix();f=[bm.verts.new(c+q@V(p)*.9) for p in((-.055,0,0),(0,-.032,.012),(.06,0,0),(0,.032,.012))];bm.faces.new(f);emit(bm,'leaf')
        for i in range(7):a=i*.9;cyl((.03*math.cos(a),.03*math.sin(a),.40),(.16*math.cos(a),.16*math.sin(a),.95),.008,'dkz',n=5)
for x in(-1.98,1.98):tub(x,-.62)
with at(7.4,-.75):  # bench
    for k in range(4):box(0,-.18+k*.12,.44,1.7,.09,.035,'oakx',.008)
    for k in range(3):box(0,.27+k*.03,.58+k*.14,1.7,.03,.10,'oakx',.008)
    for x in(-.7,.7):tube([(x,-.24,0),(x,-.20,.42),(x,.22,.42),(x,.35,.98)],.02,'black',n=8);tube([(x,.22,.42),(x,.30,0)],.02,'black',n=8)
# ================= inside
flat(-XW,XW,.40,DP,.0,'floor',10,7)
sw=.3;H0=5.0
for s in(-1,1):
    box(s*(XW+sw/2),DP/2+.2,0,sw,DP-.0,H0+.6,'plaster',0);box(s*(XW-.025),DP/2+.2,.0,.05,DP-.4,1.18,'mahoz',.004);box(s*(XW-.05),DP/2+.2,1.18,.10,DP-.4,.07,'maho',.012);box(s*(XW-.045),DP/2+.2,0,.09,DP-.4,.16,'maho',.012)
    for k in range(17):box(s*(XW-.055),.62+k*.76,.16,.03,.07,1.02,'mahoz',.006)
# back wall with the garage door opening
with at(0,DP,0):shape([(-XW-sw,0),(XW+sw,0),(XW+sw,H0+.6),(-XW-sw,H0+.6)],[[(-2.35,0),(2.35,0),(2.35,3.05),(-2.35,3.05)]],.4,'brick')
for x in(-2.45,2.45):box(x,DP-.03,0,.22,.14,3.1,'dkz',.012)
box(0,DP-.03,3.05,5.12,.16,.26,'dkx',.015)
for k in range(30):box(0,DP+.10,.02+k*.103,4.75,.035,.10,'green',.014,'shut')
box(0,DP+.08,.0,4.75,.07,.07,'dsteel',.01,'shut');box(0,DP+.055,.75,.5,.02,.03,'brass',.006,'shut')
box(0,DP-.10,2.98,4.9,.24,.05,'dsteel',.01)
CG='far'
flat(-6,6,DP+.4,DP+14,-.01,'conc',2,2)
CG='static'
# front wall seen from inside
box(0,.46,0,.01,.01,.01,'plaster')
for x,w in((-10,.9),(-2.33,.9),(2.33,.9),(10,.9)):box(x,.47,0,w*.6,.12,H0,'brickd',.01)
# ceiling: boards, beams, trusses
flat(-XW,XW,.40,DP,H0+.45,'ceil',4,3)
for k in range(6):
    y=1.4+k*2.2;box(0,y,H0-.02,XW*2,.24,.34,'dkx',.02)
    for x in(-6.6,-2.2,2.2,6.6):
        cyl((x,y,H0+.3),(x+(.9 if x<0 else -.9),y,H0-.02),.05,'dkz',n=6)
    for s in(-1,1):
        with at(s*(XW-.45),y,H0-.45,ry=s*pi/4):box(0,0,-.42,.16,.18,.95,'dkz',.015)
for k in range(9):box(-8.8+k*2.2,DP/2+.2,H0+.30,.14,DP-.4,.16,'dky',.012)
tube([(-8.2,.7,H0-.25),(-8.2,12.6,H0-.25)],.045,'copper',n=10);tube([(-7.9,.7,H0-.2),(-7.9,12.6,H0-.2)],.03,'dsteel',n=8);tube([(8.9,.7,H0-.28),(8.9,12.8,H0-.28)],.16,'dsteel',n=16)
# lamps
LAMPS=[]
def pend(x,y,z,r=.30):
    cyl((x,y,H0+.4),(x,y,z+.20),.007,'black',n=6);lathe([(.03,.22),(.05,.20),(.055,.12),(r*.5,.06),(r*.92,-.06),(r,-.13),(r*1.02,-.135),(r*.97,-.125),(r*.88,-.06),(r*.46,.045),(0,.05)],'green',x=x,y=y,z=z,n=32);lathe([(r*.93,-.075),(r*.86,-.06),(r*.45,.04),(0,.045)],'white',x=x,y=y,z=z-.003,n=32);lathe([(0,.03),(.035,.01),(.06,-.05),(.045,-.10),(0,-.12)],'bulb',x=x,y=y,z=z,n=16);LAMPS.append((x,y,z-.14,r))
for x in(-1.9,0,1.9):pend(x,3.9,3.75);pend(x,8.7,3.75)
for y in(2.6,5.0,7.4):pend(-7.2,y,3.0,.24)
pend(-7.6,10.4,3.0,.28)
def tubel(x,y,z,l=2.2):
    box(x,y,z,.26,l,.05,'white',.01)
    for d in(-.06,.06):cyl((x+d,y-l/2+.05,z-.03),(x+d,y+l/2-.05,z-.03),.02,'tube',n=8)
    for d in(-l*.4,l*.4):cyl((x,y+d,H0+.4),(x,y+d,z+.05),.005,'black',n=5)
for y in(5.4,8.6):tubel(5.15,y,4.15);tubel(8.15,y,4.15)
# turntable
R=2.75
lathe([(R+.12,.012),(R+.10,.02),(R+.01,.02),(R+.01,0)],'brass',x=0,y=6.3,n=96)
def tt():
    lathe([(R,.0),(R,.022),(R-.03,.03),(R*.72,.03),(R*.70,.03)],'dsteel','turn',96);lathe([(R*.70,.03),(R*.69,.034),(R*.67,.034),(R*.66,.03)],'brass','turn',96);lathe([(R*.66,.03),(.32,.03)],'grey','turn',96);lathe([(.32,.03),(.30,.036),(0,.036)],'brass','turn',48)
    for k in range(48):
        a=k*2*pi/48
        with at(R*.86*math.cos(a),R*.86*math.sin(a),.03,rz=a):box(0,0,0,.42,.022,.004,'steel',.001,'turn')
with at(0,6.3,0):tt()
# rope posts
for a in(2.45,2.95,3.45):
    x,y=3.45*math.cos(a),6.3+3.45*math.sin(a);lathe([(.15,0),(.15,.02),(.05,.05),(.022,.08),(.022,.86),(.035,.88),(.02,.92),(.045,.96),(0,1.0)],'brass',x=x,y=y,n=20)
for a in(2.45,2.95):
    b=a+.5;P=[]
    for k in range(13):
        t=k/12;q=a+(b-a)*t;P.append((3.45*math.cos(a)*(1-t)+3.45*math.cos(b)*t,6.3+3.45*math.sin(a)*(1-t)+3.45*math.sin(b)*t,.84-.24*math.sin(pi*t)))
    tube(P,.018,'redm',n=8)
# ---- left: counter
with at(-6.55,6.3,0,rz=-pi/2):   # long side runs along the shop; front looks to +x
    pass
cx=-6.6
box(cx,6.1,.10,.62,3.9,.86,'mahoz',.012);box(cx,6.1,.0,.52,3.8,.10,'black',.005);box(cx+.03,6.1,.96,.82,4.1,.055,'oaky',.018)
for k in range(5):
    y=4.55+k*.775;box(cx+.32,y,.22,.03,.62,.62,'maho',.012);box(cx+.335,y,.30,.03,.46,.46,'mahoz',.02)
tube([(cx+.44,4.3,.17),(cx+.44,7.9,.17)],.022,'brass',n=10)
for y in(4.4,6.1,7.8):cyl((cx+.44,y,.17),(cx+.31,y,.17),.012,'brass',n=8)
with at(cx,7.3,1.015,rz=pi/2):   # cash register, front to -x.. customers see the crest
    box(0,0,0,.50,.44,.14,'maho',.015);box(0,.02,.14,.46,.38,.16,'brass',.03);box(0,.09,.30,.44,.24,.26,'brass',.05,seg=3);box(0,.09,.56,.36,.10,.12,'brass',.03);card('pl2',0,-.035,.43,.30,.12);card('pl2',0,.215,.43,.30,.12,rz=pi)
    for i in range(6):
        for j in range(3):cyl((-.17+i*.068,-.10-j*.035,.30-j*.03),(-.17+i*.068,-.12-j*.035,.335-j*.03),.014,'white',n=8)
    tube([(.24,0,.25),(.33,0,.27),(.33,-.05,.42)],.012,'chrome',n=8);lathe([(0,0),(.02,.01),(.022,.03),(0,.045)],'black',x=.33,y=-.05,z=.42,n=10)
with at(cx+.05,5.0,1.015):   # banker's lamp
    lathe([(.09,0),(.09,.015),(.03,.03),(.014,.05),(.014,.34),(0,.35)],'brass',n=20)
    bm=bmesh.new()
    for i in range(8):
        a0,a1=.15+i*.32,.15+(i+1)*.32
        bm.faces.new([bm.verts.new((.10*math.cos(a)-.02,y,.33+.085*math.sin(a))) for a,y in((a0,-.16),(a1,-.16),(a1,.16),(a0,.16))])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);emit(bm,'shade')
    cyl((-.02,-.12,.355),(-.02,.12,.355),.018,'bulb',n=8)
with at(cx+.08,5.75,1.015,rz=.3):   # phone
    box(0,0,0,.17,.22,.05,'black',.02);box(-.01,0,.05,.12,.16,.05,'black',.03);tube([(-.03,-.13,.13),(-.03,-.10,.15),(-.03,0,.155),(-.03,.10,.15),(-.03,.13,.13)],.016,'black',n=8);cyl((.055,0,.055),(.075,0,.085),.05,'chrome',n=20)
lathe([(0,0),(.035,0),(.04,.02),(.038,.09),(.034,.09),(.034,.02),(0,.02)],'white',x=cx+.2,y=6.25,z=1.015,n=18);card('papers',cx+.12,6.6,1.02,.21,.297,rz=.5,rx=-pi/2);card('papers',cx+.0,6.72,1.023,.21,.297,rz=.2,rx=-pi/2);lathe([(.06,0),(.06,.01),(.045,.04),(0,.055)],'brass',x=cx+.25,y=6.95,z=1.015,n=20)
# left wall shelving
sx=-9.72
for y in(3.4,5.3,7.2,9.1):box(sx,y,1.25,.46,.05,2.35,'dkz',.008)
for z in(1.25,1.78,2.31,2.84,3.55):box(sx,6.25,z,.48,5.75,.045,'oaky',.008)
def can(x,y,z,i,s=1):
    r,h=.075*s,.20*s;c=['red','blue','yellow','green','cream','grey'][i];lathe([(0,0),(r,0),(r,h),(r*.95,h+.006),(r*.4,h+.02*s),(r*.35,h+.05*s),(0,h+.05*s)],c,x=x,y=y,z=z,n=20);cardc('can%d'%i,x,y,z+.02*s,r+.002,h*.8)
for z in(1.295,1.825,2.355,2.885):
    y=3.62
    while y<8.95:
        if min(abs(y-q) for q in(3.4,5.3,7.2,9.1))<.16:y+=.08;continue
        t=random.random()
        if t<.52:can(sx+random.uniform(-.02,.08),y,z,random.randrange(6),random.uniform(.85,1.25));y+=.2
        elif t<.70:
            w=random.uniform(.22,.34);box(sx+.02,y+w/2,z,.30,w,random.uniform(.14,.26),'terra' if random.random()<.2 else 'cloth',.006);card('box',sx+.172,y+w/2,z+.09,w*.9,.15,rz=pi/2);y+=w+.05
        elif t<.80:   # trophy
            lathe([(.05,0),(.05,.05),(.015,.07),(.012,.14),(.05,.19),(.065,.28),(.06,.28),(0,.2)],'brass',x=sx+.05,y=y+.02,z=z,n=16);y+=.18
        elif t<.9:   # helmet
            lathe([(.11,0),(.135,.05),(.14,.12),(.11,.20),(.05,.245),(0,.25)],random.choice(['white','red','blue','yellow']),x=sx+.04,y=y+.08,z=z,n=24);y+=.34
        else:
            for k in range(4):box(sx,y+k*.045,z,.22,.036,random.uniform(.24,.31),random.choice(['red','blue','green','cream','black']),.004)
            y+=.24
card('chalk',-9.94,10.75,2.55,1.75,1.25,rz=pi/2);box(-9.965,10.75,1.88,.04,1.86,1.34,'oaky',.01)
card('clock',-9.9,1.95,3.1,.7,.7,rz=pi/2);torus(-9.92,1.95,3.1,.36,.035,'dkz',ax='x',n=40)
card('p3',-9.955,1.95,2.0,.66,.93,rz=pi/2);box(-9.975,1.95,1.5,.03,.74,1.0,'black',.006)
# lounge corner at the back left
with at(-7.9,11.75,0):
    flat(-1.7,1.3,-1.9,.6,.012,'rug')
    for x,w in((0,1.9),):
        box(x,.1,.12,w,.85,.24,'leather',.05,seg=3);box(x,.48,.30,w+.1,.26,.56,'leather',.10,seg=3)
        for s in(-1,1):box(s*(w/2+.02),.08,.12,.26,.9,.50,'leather',.10,seg=3)
        for s in(-1,1):box(s*.44,.02,.34,.84,.70,.17,'leather',.06,seg=3)
        for i in range(7):
            for j in range(2):lathe([(0,.0),(.02,.004),(0,.012)],'brass',n=8,x=-.78+i*.26,y=0,z=0) if False else None
        for s in(-1,1):
            for q in(-.3,.4):cyl((s*.85,q,0),(s*.85,q,.12),.03,'dkz',n=8)
    box(0,-1.05,.36,1.0,.55,.04,'oakx',.012)
    for s in(-1,1):
        for q in(-1.25,-.85):cyl((s*.43,q,0),(s*.43,q,.36),.022,'black',n=8)
    card('p0',.1,-1.0,.403,.21,.297,rz=.3,rx=-pi/2);lathe([(0,0),(.035,0),(.04,.09),(.034,.09),(0,.02)],'red',x=-.3,y=-1.0,z=.40,n=16)
card('p1',-8.4,DP-.03,2.35,.82,1.16);box(-8.4,DP-.012,1.74,.92,.03,1.24,'black',.008);card('p2',-7.2,DP-.03,2.35,.82,1.16);box(-7.2,DP-.012,1.74,.92,.03,1.24,'black',.008)
tub(-9.45,12.4,1.5,34)
# something under a sheet by the back wall (the secret)
with at(-4.3,12.25,0):
    bm=bmesh.new();n,k=46,22;q=[[None]*(k+1) for _ in range(n+1)]
    top=lambda u:max(.70-.05*abs(u),0)+.34*math.exp(-((u-.40)/.20)**2)+.24*math.exp(-((u+.24)/.17)**2)
    for i in range(n+1):
        u=-.92+1.84*i/n
        for j in range(k+1):
            v=j/k*2-1;h=top(u)*(1-max(0,(abs(u)-.84)/.08)*.96);a=abs(v);w=.16+.20*a**2*(1+.18*math.sin(u*31+v*2)+.12*math.sin(u*53));y=math.copysign(1,v)*w*min(1,a*3)*(.5+.5*a) if a>0 else 0;z=h*(1-max(0,a-.10)/.90)**.92+.012*math.sin(u*23+v*4);q[i][j]=bm.verts.new((u,y,max(.004,z)))
    for i in range(n):
        for j in range(k):bm.faces.new([q[i][j],q[i+1][j],q[i+1][j+1],q[i][j+1]])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);emit(bm,'cloth',sm=60)
card('jack',-4.3,DP-.02,2.55,1.5,.9)
# big sign over the garage door
box(0,DP-.10,3.50,3.9,.12,1.18,'dkx',.02);card('enamel',0,DP-.165,4.09,3.7,1.084,mat='printg')
for s in(-1,1):
    P=[(s*2.15,DP-.12,3.5),(s*2.15,DP-.12,4.65)];tube(P,.02,'neon',n=8)
for x,n in((3.05,'pl0'),(3.05,'pl1'),(3.05,'pl3')):pass
for k,n in enumerate(('pl0','pl1','pl3','pl2')):card(n,3.35,DP-.02,2.75-k*.24,.42,.21)
card('cal',3.35,DP-.02,1.55,.36,.51)
# ---- right: lift bay
LX,LY=6.65,7.0
for s in(-1,1):
    x=LX+s*1.55
    box(x,LY,0,.42,.52,.03,'redm',.006);box(x,LY,.03,.24,.30,3.35,'redm',.015);box(x-s*.10,LY,.10,.06,.16,3.2,'black',.004)
    for q in(-.2,.2):
        for r in(-.15,.15):cyl((x+q*.8,LY+r*1.4,.03),(x+q*.8,LY+r*1.4,.06),.018,'steel',n=6)
    box(x-s*.02,LY,.10,.36,.34,.75,'yellow',.015,'lift')
    for q in(-1,1):
        a,b=V((x-s*.12,LY+q*.16,.16)),V((LX+s*.62,LY+q*1.12,.16));d=b-a
        with at(*((a+b)/2),rz=math.atan2(d.y,d.x)):box(0,0,-.04,d.length,.11,.085,'yellow',.01,'lift');box(d.length*.22,0,-.035,d.length*.5,.09,.075,'steel',.008,'lift')
        lathe([(0,0),(.075,0),(.075,.035),(0,.045)],'rubber','lift',x=b.x,y=b.y,z=.205,n=20);cyl((b.x,b.y,.10),(b.x,b.y,.205),.03,'steel','lift',12)
box(LX,LY,3.38,3.34,.26,.16,'redm',.015);card('speed',LX,LY-.14,3.46,1.6,.27*.9)
box(LX+1.72,LY+.26,1.35,.14,.18,.30,'grey',.015);lathe([(0,0),(.03,.0),(.03,.02),(0,.03)],'red',x=LX+1.62,y=LY+.26,z=1.6,n=12)
flat(LX-1.9,LX+1.9,LY-2.9,LY+2.9,.004,'conc',3,4)
for s in(-1,1):flat(LX+s*1.9-.04,LX+s*1.9+.04,LY-2.9,LY+2.9,.007,'yellow',1,4);flat(LX-1.94,LX+1.94,LY+s*2.9-.04,LY+s*2.9+.04,.007,'yellow',4,1)
# tool wall (right wall): peg board, bench, chests
bx=9.72
box(9.955,8.6,1.35,.05,5.2,1.7,'oaky',.006)
for i in range(40):
    y=6.2+i*.123
    if i%13==12:continue
    r=i//13;t=(i*7)%5;x=9.90
    if r==0:   # spanners
        L=.16+.022*(i%13);z=2.86;cyl((x,y,z),(x,y,z-L),.008,'steel',n=6);torus(x,y,z+.018,.022,.007,'steel',ax='x',n=14,k=6);box(x,y,z-L-.035,.012,.045,.04,'steel',.004)
    elif r==1:  # drivers
        L=.12+.012*((i*5)%11);z=2.80;cyl((x,y,z),(x,y,z-.10),.016,random.choice(['red','yellow','black','blue']),n=8);cyl((x,y,z-.10),(x,y,z-.10-L),.005,'chrome',n=6)
    else:
        z=2.82;cyl((x,y,z),(x,y,z-.30),.014,'oakz',n=8);box(x,y,z-.02,.045,.13,.05,'dsteel',.008)
for i in range(12):
    y=6.3+i*.40;z=2.02;k=i%4
    if k==0:torus(9.90,y,z,.13,.012,'rubber',ax='x',n=26,k=8);torus(9.90,y,z,.10,.010,'rubber',ax='x',n=26,k=8)
    elif k==1:cyl((9.88,y-.12,z),(9.88,y+.14,z),.02,'chrome',n=10);cyl((9.88,y+.14,z-.05),(9.88,y+.14,z+.05),.03,'dsteel',n=12)
    elif k==2:box(9.89,y,z-.12,.03,.26,.05,'oaky',.006);box(9.89,y,z-.20,.006,.24,.10,'steel',.001)
    else:
        for q in range(5):lathe([(0,0),(.012+.004*q,0),(.012+.004*q,.05),(0,.05)],'chrome',x=9.88,y=y-.14+q*.065,z=z-.05,n=10)
box(bx-.10,8.9,.84,.72,4.4,.07,'oaky',.015)
for y in(6.8,8.2,9.6,11.0):
    for x in(9.35,9.9):box(x,y,0,.08,.08,.84,'dkz',.01)
box(bx-.05,8.9,.22,.55,4.2,.04,'oaky',.008)
with at(9.42,7.3,.91):   # vice
    box(0,0,0,.20,.20,.05,'blue',.01);box(0,0,.05,.12,.14,.10,'blue',.03);box(-.06,0,.13,.07,.20,.09,'blue',.012);box(.08,0,.13,.16,.20,.09,'blue',.012);cyl((-.24,0,.14),(.0,0,.14),.016,'chrome',n=10);cyl((-.23,-.12,.14),(-.23,.12,.14),.007,'chrome',n=8)
for k in range(9):can(9.55+random.uniform(-.1,.2),8.1+k*.19,.91,random.randrange(6),random.uniform(.6,1))
for k in range(8):box(9.62,7.1+k*.5,.26,.36,.34,random.uniform(.16,.28),random.choice(['cloth','red','grey','green']),.01)
def chest(x,y,rz,c,n=5):
    with at(x,y,0,rz):
        box(0,0,.12,.74,.48,.86,c,.02);z=.16
        for k in range(n):
            h=(.12,.12,.15,.17,.20)[k] if n==5 else .11;box(0,-.245,.96-sum((.12,.12,.15,.17,.20)[:k+1]),.68,.03,h-.02,c,.008);box(0,-.268,.96-sum((.12,.12,.15,.17,.20)[:k])-.045,.60,.02,.016,'chrome',.005)
        for s in(-1,1):
            for q in(-1,1):cyl((s*.31-.02,q*.18,.06),(s*.31+.02,q*.18,.06),.06,'rubber',n=16)
        box(0,.02,.98,.72,.44,.30,c,.03)
        for k in range(3):box(0,-.205,1.01+k*.085,.66,.02,.07,c,.006);box(0,-.222,1.055+k*.085,.5,.015,.012,'chrome',.004)
        card('gauge',.26,-.219,1.24,.0001,.0001)
chest(9.45,5.3,-pi/2,'red');chest(9.45,4.45,-pi/2,'redm')
card('p4',9.955,2.0,2.3,.82,1.16,rz=-pi/2);box(9.975,2.0,1.68,.03,.92,1.24,'black',.008);card('p0',9.955,3.2,2.3,.82,1.16,rz=-pi/2);box(9.975,3.2,1.68,.03,.92,1.24,'black',.008)
# tyre rack on the back wall, right
def tyre(x,y,z,ax='x',R=.30,w=.19,rim='steel',lo=0):
    M={'x':dict(ry=pi/2),'z':{},'y':dict(rx=pi/2)}[ax]
    with at(x,y,z,**M):
        lathe([(R*.62,-w*.42),(R*.70,-w*.5),(R*.92,-w*.47),(R*.99,-w*.36),(R,-w*.15),(R,w*.15),(R*.99,w*.36),(R*.92,w*.47),(R*.70,w*.5),(R*.62,w*.42)],'rubber',n=26 if lo else 40)
        for q in() if lo else (-.2,0,.2):torus(0,0,w*q,R*1.0,.006,'black',n=40,k=4)
        lathe([(R*.62,-w*.42),(R*.58,-w*.30),(R*.56,0),(R*.58,w*.30),(R*.62,w*.42)],rim,n=20 if lo else 36)
        for k in range(6 if lo else 10):
            a=k*pi/(3 if lo else 5)
            with at(0,0,0,rz=a):box(R*.32,0,w*.16,R*.50,.032,.03,rim,.01)
        lathe([(.0,w*.12),(.075,w*.12),(.07,w*.26),(.03,w*.32),(0,w*.32)],rim,n=16)
for i,z in enumerate((.36,1.06,1.76)):
    for q in(-.16,.16):tube([(4.7,12.55+q,z-.29),(9.0,12.55+q,z-.29)],.022,'dsteel',n=8)
    for k in range(17):tyre(4.95+k*.238,12.55,z,'x',rim=['steel','dsteel','brass','white'][(i*2+k//4)%4],lo=1)
for x in(4.7,6.85,9.0):
    for q in(-.24,.24):cyl((x,12.55+q,0),(x,12.55+q,2.15),.024,'dsteel',n=8)
card('jack',6.9,DP-.02,3.05,.0001,.0001)
box(6.9,DP-.05,2.85,3.7,.06,.70,'black',.01);card('speed',6.9,DP-.085,3.2,3.6,.612)
for k in range(4):tyre(3.6,11.9,.10+k*.2,'z',rim='white',lo=k<3)
# engine on a stand
with at(4.15,10.2,0,rz=.5):
    for s in(-1,1):tube([(s*.38,-.45,.06),(s*.38,.45,.06)],.03,'blue',n=8);[cyl((s*.38-.02,q,.05),(s*.38+.02,q,.05),.05,'rubber',n=14) for q in(-.45,.45)]
    tube([(-.38,.3,.06),(.38,.3,.06)],.03,'blue',n=8);tube([(0,.3,.06),(0,.3,.95)],.04,'blue',n=8);cyl((0,.34,.85),(0,.14,.85),.09,'blue',n=18)
    box(0,-.12,.62,.34,.52,.30,'dsteel',.02);box(0,-.12,.92,.30,.50,.12,'steel',.02);box(0,-.12,1.04,.20,.48,.08,'red',.025);box(0,-.12,.46,.28,.46,.17,'black',.03)
    for k in range(4):
        tube([(.15,-.30+k*.12,.97),(.27,-.30+k*.12,.96),(.33,-.26+k*.10,.80),(.30,-.16+k*.05,.60)],.022,'copper',n=8);tube([(-.15,-.30+k*.12,.98),(-.26,-.30+k*.12,1.04)],.022,'steel',n=8);lathe([(.0,0),(.035,0),(.045,.08),(0,.08)],'chrome',x=-.29,y=-.30+k*.12,z=1.02,n=14);cyl((0,-.30+k*.12,1.12),(0,-.30+k*.12,1.15),.012,'white',n=8)
    cyl((0,-.39,.72),(0,-.43,.72),.10,'steel',n=24);cyl((.09,-.39,.92),(.09,-.42,.92),.05,'steel',n=18);torus(0,-.41,.72,.105,.008,'rubber',ax='y',n=30,k=6);lathe([(0,0),(.05,.0),(.05,.13),(0,.14)],'yellow',x=-.20,y=-.2,z=.62,n=16)
# drum, jack, cones, compressor
for x,y,c in((9.2,11.6,'blue'),):
    lathe([(0,0),(.28,0),(.29,.02),(.28,.05),(.28,.28),(.295,.30),(.28,.32),(.28,.56),(.295,.58),(.28,.60),(.28,.84),(.29,.87),(.27,.86),(0,.86)],c,x=x,y=y,n=32)
with at(4.0,3.7,0,rz=-.5):
    box(0,0,.05,.30,.62,.10,'red',.02);[cyl((s*.17,q,.05),(s*.20,q,.05),.05,'dsteel',n=14) for s in(-1,1) for q in(-.24,.24)];tube([(0,-.2,.14),(0,.2,.24)],.03,'dsteel',n=8);lathe([(0,0),(.06,0),(.06,.03),(0,.03)],'steel',x=0,y=.2,z=.25,n=16);tube([(0,-.28,.12),(0,-.75,.80)],.016,'chrome',n=8);tube([(-.12,-.75,.80),(.12,-.75,.80)],.02,'black',n=8)
with at(8.9,3.0,0,rz=-pi/2):
    with at(0,0,.42,ry=pi/2):lathe([(0,-.52),(.12,-.50),(.19,-.44),(.20,-.38),(.20,.38),(.19,.44),(.12,.50),(0,.52)],'redm',n=28)
    box(-.1,0,.62,.5,.26,.03,'black',.005);box(-.2,0,.65,.2,.2,.24,'dsteel',.03);cyl((.0,0,.76),(.26,0,.76),.09,'grey',n=20);[cyl((x,q,0),(x,q,.3),.018,'black',n=8) for x in(-.35,.35) for q in(-.13,.13)]
for k in range(26):  # hose on the right wall
    pass
for r in(.16,.19,.22,.25):torus(9.90,3.9,1.75,r,.014,'yellow',ax='x',n=40,k=6)
# window displays: wheels, small table
for x in(-7.6,-6.2):tyre(x,1.0,.31,'y',rim='chrome')
box(-4.2,1.05,0,.9,.5,.74,'oakx',.015);
for k in range(5):can(-4.5+k*.15,1.05,.74,k,1)
for k,(x,y) in enumerate(((3.6,1.1),(4.4,1.0))):tyre(x,y,.31,'y',rim='brass' if k else 'steel')
box(6.6,1.05,0,2.0,.42,.42,'oakx',.015)
for k in range(4):lathe([(.11,0),(.135,.05),(.14,.12),(.11,.20),(.05,.245),(0,.25)],['red','white','green','yellow'][k],x=5.9+k*.45,y=1.05,z=.42,n=24)
print('geo',{k:(len(g['v']),len(g['f'])) for k,g in GR.items()},time.process_time())
# ================= to blender objects
IM=bpy.data.images.load(OUT+'atlas.png');BM=[]
for k,q in enumerate(ML):
    b=bpy.data.materials.new(q['n']);b.use_nodes=True;nt=b.node_tree;p=nt.nodes['Principled BSDF'];c=q['c'];BM.append(b)
    if q['k']==9:
        nt.nodes.remove(p);e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=q['r'];nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0])
    else:
        p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=max(.35,q['r']);p.inputs['Metallic'].default_value=0 if MODE!='view' else q['m']
        if q['k']==8:t=nt.nodes.new('ShaderNodeTexImage');t.image=IM;u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='a';nt.links.new(u.outputs[0],t.inputs[0]);nt.links.new(t.outputs[0],p.inputs['Base Color'])
        if q['k']==3:
            t=nt.nodes.new('ShaderNodeTexChecker');t.inputs['Scale'].default_value=2;t.inputs[1].default_value=(.62,.58,.48,1);t.inputs[2].default_value=(.02,.02,.022,1);g=nt.nodes.new('ShaderNodeNewGeometry');nt.links.new(g.outputs['Position'],t.inputs[0]);nt.links.new(t.outputs[0],p.inputs['Base Color'])
OB={}
for g,G in GR.items():
    me=bpy.data.meshes.new(g);
    # atlas v runs down: flip for blender
    me.from_pydata(G['v'],[],G['f']);me.update();a=me.uv_layers.new(name='a');fl=[(u,1-v) for f in G['u'] for u,v in f];a.data.foreach_set('uv',np.array(fl,'f').ravel())
    for b in BM:me.materials.append(b)
    me.polygons.foreach_set('material_index',G['m']);me.polygons.foreach_set('use_smooth',[True]*len(G['f']))
    o=bpy.data.objects.new(g,me);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(38)) if False else me.set_sharp_from_angle(angle=math.radians(38));o.select_set(False);OB[g]=o
    if g.startswith('glass'):o.hide_render=True
# lights
def area(x,y,z,sx,sy,w,c,rot=(0,0,0)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=w;l.color=c;o=bpy.data.objects.new('a',l);o.location=(x,y,z);o.rotation_euler=rot;sc.collection.objects.link(o);return o
warm=(1,.74,.46)
for x,y,z,r in LAMPS:area(x,y,z+.02,r*1.4,r*1.4,95 if r>=.3 else 55,warm)
for y in(5.4,8.6):
    for x in(5.15,8.15):area(x,y,4.10,.2,2.1,70,(.93,.97,1))
for x in(-7.6,-2.7,0,2.7,7.6):area(x,-1.32,6.98,.3,.3,60,warm,(-.55,0,0))
W=bpy.data.worlds.new('w');sc.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.36,.40,.58,1);W.node_tree.nodes['Background'].inputs[1].default_value=.55
sn=bpy.data.lights.new('sun','SUN');sn.energy=5.5;sn.angle=.02;sn.color=(1,.66,.36);so=bpy.data.objects.new('sun',sn);sc.collection.objects.link(so)
# evening sun over the street: comes from the left front. direction to sun in (x,y,z)
SD=V((-.52,-.80,.36)).normalized();so.rotation_euler=SD.to_track_quat('Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=5;sc.cycles.caustics_reflective=False;sc.cycles.caustics_refractive=False;sc.view_settings.view_transform='AgX'
if MODE=='view':
    sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.render.resolution_x=960;sc.render.resolution_y=540
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
    VW=dict(front=((-3.2,-11.5,1.7),(0,0,3.3),26),inn=((-3.4,1.6,1.7),(1.2,9,1.5),20),left=((2.2,3.4,1.7),(-8,7.5,1.5),22),right=((2.6,2.6,1.7),(7.6,9,1.7),22))
    for n in(sys.argv[2:] or VW):
        p,t,f=VW[n];cam.location=p;cam.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler();cam.data.lens=f;sc.render.filepath=OUT+'v_%s.png'%n;bpy.ops.render.render(write_still=True);print(n,time.time())
    sys.exit()
exec(open(os.path.dirname(os.path.abspath(__file__))+'/shop_bake.py').read())
