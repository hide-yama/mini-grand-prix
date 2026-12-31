RES=int(sys.argv[2]) if len(sys.argv)>2 else 2048;SA=int(sys.argv[3]) if len(sys.argv)>3 else 200;t0=time.time()
objs=[o for g,o in OB.items() if not g.startswith('glass')]
for o in objs:
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    uv=o.data.uv_layers.new(name='lm');o.data.uv_layers.active=uv;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0,correct_aspect=False,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    # same texel size everywhere: rescale by true area
    me=o.data;n=len(me.loops);a=np.empty(n*2,'f');me.uv_layers['lm'].data.foreach_get('uv',a);a=a.reshape(-1,2);ls=np.empty(len(me.polygons),'i');lt=ls.copy();me.polygons.foreach_get('loop_start',ls);me.polygons.foreach_get('loop_total',lt);A=np.empty(len(ls),'f');me.polygons.foreach_get('area',A)
    U=0
    for s,t in zip(ls,lt):p=a[s:s+t];U+=abs(np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]))/2
    k=math.sqrt(A.sum()/max(U,1e-9))*(.30 if o.name=='far' else 1)*.01;a*=k;me.uv_layers['lm'].data.foreach_set('uv',a.ravel());print(o.name,'area',A.sum(),'t',time.time()-t0)
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True);o.data.uv_layers.active=o.data.uv_layers['lm']
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,rotate_method='CARDINAL',scale=True,margin_method='FRACTION',margin=1.6/RES,shape_method='AABB');bpy.ops.object.mode_set(mode='OBJECT');print('packed',time.time()-t0)
img=bpy.data.images.new('lm',RES,RES,float_buffer=True,alpha=True)
for b in BM:
    t=b.node_tree.nodes.new('ShaderNodeTexImage');t.image=img;b.node_tree.nodes.active=t
sc.cycles.use_denoising=False
def bake(sun,filt,spp):
    for o in sc.objects:
        if o.type=='LIGHT':o.hide_render=(o.data.type=='SUN')!=sun
    W.node_tree.nodes['Background'].inputs[1].default_value=0 if sun else .55
    for b,q in zip(BM,ML):
        if q['k']==9:b.node_tree.nodes['Emission'].inputs[1].default_value=0 if sun else (q['r'] if q['n'] in('neon','shade','win') else 0)
    sc.cycles.samples=spp;sc.render.bake.margin=3;sc.render.bake.use_clear=True;bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt,use_clear=True,margin=3);a=np.empty(RES*RES*4,'f');img.pixels.foreach_get(a);print('baked',sun,time.time()-t0);return a.reshape(RES,RES,4).copy()
A=bake(False,{'DIRECT','INDIRECT'},SA);B=bake(True,{'INDIRECT'},max(32,SA*2//3))
np.savez_compressed(OUT+'lm_raw.npz',a=A.astype('f2'),b=B.astype('f2'))
# ---- geometry out
HD=dict(mats=[[q['k'],*[round(c,4) for c in q['c']],q['r'],q['m'],q['ax']] for q in ML],names=[q['n'] for q in ML],g=[]);BL=[]
for g,o in OB.items():
    me=o.data;me.calc_loop_triangles();n=len(me.loops);vi=np.empty(n,'i');me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)[vi]
    nr=np.empty(n*3,'f');me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3)
    def uvs(k):
        a=np.zeros(n*2,'f')
        if k in me.uv_layers:me.uv_layers[k].data.foreach_get('uv',a)
        a=a.reshape(-1,2).copy();a[:,1]=1-a[:,1];return np.clip(a,0,1)
    mi=np.empty(len(me.polygons),'i');me.polygons.foreach_get('material_index',mi);lt=np.empty(len(me.polygons),'i');me.polygons.foreach_get('loop_total',lt);mt=np.repeat(mi,lt)
    P=np.round(np.stack([co[:,0],co[:,2],-co[:,1]],1)*1000).astype('<i2');N=np.round(np.stack([nr[:,0],nr[:,2],-nr[:,1]],1)*127).astype('i1');L_=np.round(uvs('lm')*65535).astype('<u2');A_=np.round(uvs('a')*65535).astype('<u2')
    row=np.zeros(n,dtype=[('p','<i2',3),('m','u1'),('x','u1'),('n','i1',3),('y','u1'),('l','<u2',2),('a','<u2',2)]);row['p']=P;row['m']=mt;row['n']=N;row['l']=L_;row['a']=A_
    u,inv=np.unique(row.view('V20').ravel(),return_inverse=True);T=np.empty(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('loops',T);T=inv[T].astype('<u4')
    # order vertices by first use (cache + gzip)
    f=np.full(len(u),-1);o_=[];_,fi=np.unique(T,return_index=True);od=T[np.sort(fi)];f[od]=np.arange(len(od));T=f[T].astype('<u4');u=u[od]
    HD['g'].append(dict(n=g,v=len(u),i=len(T)));BL+=[u.tobytes(),T.tobytes()];print(g,len(u),len(T)//3)
h=json.dumps(HD,separators=(',',':')).encode();h+=b' '*(-(len(h)+4)%4);open(OUT+'shop.bin.gz','wb').write(gzip.compress(struct.pack('<I',len(h))+h+b''.join(BL),9));print('bin',os.path.getsize(OUT+'shop.bin.gz') if 'os' in globals() else '')
