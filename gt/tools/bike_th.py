# thumbnail of the bicycle for the car cards
import bpy,json,gzip,struct,numpy as np,math
from mathutils import Matrix,Vector
b=gzip.open('/root/gt/public/assets/cars/raleigh_p.bin.gz').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);o=4+n
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;MM=[]
for m in h['mats']:
    k=bpy.data.materials.new(m['n']);k.use_nodes=True;p=k.node_tree.nodes['Principled BSDF'];c=m['c'] if m['n']!='Paint_Body' else [.012,.09,.045];p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=m['r'];p.inputs['Metallic'].default_value=m['m'] if m['n'] in('Chrome','Gold','Rim_Silver') else 0;MM.append(k)
P={}
for p in h['parts']:
    a=np.frombuffer(b,np.dtype([('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('x','u1')]),p['v'],o);o+=p['v']*12;i=np.frombuffer(b,'<u4',p['i'],o);o+=p['i']*4
    me=bpy.data.meshes.new(p['n']);v=a['p']*p['s'];me.from_pydata([(x,-z,y) for x,y,z in v.tolist()],[],i.reshape(-1,3).tolist());[me.materials.append(m) for m in MM];me.polygons.foreach_set('material_index',a['m'][i[::3]].astype('i4'));me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.normals_split_custom_set_from_vertices([(x/127,-z/127,y/127) for x,y,z in a['n'].tolist()]);P[p['n']]=(me,p.get('t',[0,0,0]))
def add(n,t,r=0):
    e=bpy.data.objects.new(n,P[n][0]);S.collection.objects.link(e);e.location=(t[0],-t[2],t[1]);e.rotation_euler=(0,-r,0);return e
for n in('CarBody','WheelFL','WheelRL'):add(n,P[n][1])
th=.9;add('_crank',P['_crank'][1],th);A,L=.47,.475
for k in(0,1):
    s=-1 if k else 1;a=th+(math.pi if k else 0);fp=-.2+.2*math.sin(a);c,q=math.cos(fp),math.sin(fp);px=-.08+.17*math.cos(a)-.1*c-.045*q;py=.27+.17*math.sin(a)-.1*q+.052*c;dx,dy=px+.305,py-1.0;D=min(math.hypot(dx,dy),A+L-.003);t=math.atan2(dy,dx)+math.acos((A*A+D*D-L*L)/(2*A*D));kx,ky=-.305+A*math.cos(t),1+A*math.sin(t)
    add('_thigh',(-.305,1,s*.088),t);add('_shin',(kx,ky,s*.112),math.atan2(py-ky,px-kx));add('_foot',(px,py,s*.122),fp)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1);W.node_tree.nodes['Background'].inputs[1].default_value=.9
for loc,e,sz in(((2,2.6,3.2),190,2),((-2,3,1.4),70,2),((1,-3,2.5),120,1.5)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=sz;q=bpy.data.objects.new('l',l);S.collection.objects.link(q);q.location=loc;q.rotation_euler=(Vector((0,0,.8))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('c');c.lens=63;q=bpy.data.objects.new('c',c);S.collection.objects.link(q);q.location=(2.9,4.2,1.35);q.rotation_euler=(Vector((0.02,0,.80))-q.location).to_track_quat('-Z','Y').to_euler();S.camera=q
c.sensor_width=36;S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=True;S.render.film_transparent=True;S.render.resolution_x=640;S.render.resolution_y=380;S.view_settings.view_transform='Standard';S.render.filepath='/tmp/sh/th.png';bpy.ops.render.render(write_still=True)
from PIL import Image
i=Image.open('/tmp/sh/th.png').resize((320,190),Image.LANCZOS);i.save('/root/gt/public/assets/cars/th/raleigh.webp',quality=90);bg=Image.new('RGB',i.size,(70,70,75));bg.paste(i,(0,0),i);bg.resize((960,570)).save('/tmp/sh/th.jpg')
