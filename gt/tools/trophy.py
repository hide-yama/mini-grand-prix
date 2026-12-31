import bpy,math,sys
from mathutils import Vector
kind=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=True;sc.render.film_transparent=True
sc.render.resolution_x=320;sc.render.resolution_y=400;sc.view_settings.view_transform='Filmic' if 0 else 'AgX'
sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.9
col={'g':(1.0,.58,.07),'s':(.80,.83,.88),'b':(.86,.40,.18)}[kind]
def mat(n,c,m,r):
    M=bpy.data.materials.new(n);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r;return M
G=mat('g',col,1,.13);GB=mat('gb',col,1,.34);K=mat('k',(.012,.012,.014),0,.12);R=mat('r',(.55,.01,.012),0,.18);Wh=mat('w',(.9,.9,.88),0,.25)
root=bpy.data.objects.new('root',None);sc.collection.objects.link(root)
def add(me,m,smooth=True,name='o'):
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);o.parent=root;me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def lathe(pts,m,n=96,flute=0):
    v=[];f=[]
    for (r,z) in pts:
        for i in range(n):
            a=i/n*math.tau;rr=r*(1+flute*math.cos(a*16));v.append((rr*math.cos(a),rr*math.sin(a),z))
    for j in range(len(pts)-1):
        for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    me=bpy.data.meshes.new('l');me.from_pydata(v,[],f);me.update();o=add(me,m);md=o.modifiers.new('e','EDGE_SPLIT');md.split_angle=.6;return o
def spl(P,k=8):
    out=[]
    for i in range(len(P)-1):
        p0=P[max(i-1,0)];p1=P[i];p2=P[i+1];p3=P[min(i+2,len(P)-1)]
        for j in range(k):
            t=j/k;out.append(tuple(.5*((2*p1[a])+(-p0[a]+p2[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(-p0[a]+3*p1[a]-3*p2[a]+p3[a])*t**3) for a in range(len(p1))))
    return out+[P[-1]]
# base
lathe([(0,0),(.58,0),(.58,.05),(.55,.07),(.55,.30),(.58,.32),(.58,.37),(0,.37)],K)
lathe([(.585,.055),(.592,.06),(.592,.085),(.56,.09)],G)
lathe([(0,.37),(.44,.37),(.45,.41),(.40,.44),(.26,.47)],G)
lathe(spl([(.26,.47),(.12,.58),(.075,.72),(.13,.80),(.135,.84),(.075,.90),(.09,.98),(.22,1.05)]),G)
# bowl (fluted lower part)
lathe(spl([(.22,1.05),(.40,1.16),(.52,1.36),(.555,1.62)]),G,192,.022)
lathe([(.565,1.62),(.585,1.63),(.585,1.665),(.565,1.68)],G)
lathe(spl([(.555,1.68),(.565,1.85),(.60,2.02),(.655,2.14)]),GB)
lathe([(.655,2.14),(.675,2.15),(.675,2.18),(.65,2.19),(.62,2.17),(.56,1.95),(.53,1.6),(.3,1.2),(0,1.12)],G)
# handles
for s in(1,-1):
    cu=bpy.data.curves.new('h','CURVE');cu.dimensions='3D';sp=cu.splines.new('POLY');P=spl([(.60,2.03),(.80,2.16),(1.00,2.06),(1.02,1.80),(.86,1.55),(.66,1.38),(.50,1.30)],10)
    sp.points.add(len(P)-1)
    for i,p in enumerate(P):sp.points[i].co=(s*p[0],0,p[1],1);sp.points[i].radius=1.0-.45*abs(i/len(P)-.45)*2
    cu.bevel_depth=.052;cu.bevel_resolution=8;o=bpy.data.objects.new('h',cu);sc.collection.objects.link(o);o.parent=root;cu.materials.append(G)
# number plate and star
def text(t,sz,loc,m,ex=.012,y=-1):
    cu=bpy.data.curves.new('t','FONT');cu.body=t;cu.size=sz;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=ex;cu.bevel_depth=.004;o=bpy.data.objects.new('t',cu);sc.collection.objects.link(o);o.parent=root;o.location=loc;o.rotation_euler=(math.pi/2,0,0 if y<0 else math.pi);cu.materials.append(m)
for y in(-1,1):
    W_={'I':.05,'M':.115,' ':.055};T_='MINI GRAND PRIX';w_=[W_.get(q,.093) for q in T_];x_=-sum(w_)/2
    for q,ww in zip(T_,w_):
        an=(x_+ww/2)/.555;x_+=ww
        if q==' ':continue
        text(q,.125,(math.sin(an)*.551,-math.cos(an)*.551,.185),G,.008,-1);o=bpy.context.scene.collection.objects[-1]
        o.rotation_euler=(math.pi/2,0,an)
        if y>0:o.location=(-o.location.x,-o.location.y,.185);o.rotation_euler=(math.pi/2,0,an+math.pi)
    text({'g':'1','s':'2','b':'3'}[kind],.46,(0,y*.575,1.86),G,.03,y)
# ribbon stripes on the base
root.rotation_euler=(0,0,0)
# lights: strip boxes give long reflections
W=bpy.data.worlds.new('w');sc.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.05,.07,.11,1);W.node_tree.nodes['Background'].inputs[1].default_value=.8
def area(loc,sx,sy,e,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-3.2,-2.2,2.2),.7,4,260);area((3.4,-1.6,2.0),.5,4,220,(1,.93,.82));area((0,-3.5,4.2),3,.8,160);area((-2.5,3,2.2),.8,4,240,(.75,.85,1));area((2.5,3,2.5),.8,4,240);area((0,-4,.2),3,.5,50,(1,.75,.6))
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);co.location=(0,-6.2,1.75);co.rotation_euler=(Vector((0,0,1.10))-co.location).to_track_quat('-Z','Y').to_euler();cam.lens=70;cam.sensor_width=36;cam.sensor_fit='VERTICAL';cam.lens=78;cam.sensor_height=36;sc.camera=co
N=int(sys.argv[-2])
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
for i in range(N):
    root.rotation_euler=(0,0,-i/N*math.pi) # half turn repeats (front = back)
    sc.render.filepath=f'/tmp/tro/{kind}_{i:02d}.png';bpy.ops.render.render(write_still=True)
