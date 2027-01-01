# full-resolution player version of an old-game car: python3 carhi.py <blend name|alphard> <out id>
# windows become their own part, ragged material borders are re-cut along smoothed iso-lines, AO is baked
import sys,json,base64,gzip,numpy as np,os,time
from collections import defaultdict
src,name=sys.argv[1:3];K=int(os.environ.get('K','16'))
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
PF='/mnt/project-files/mini-grand-prix/'
parts=defaultdict(lambda:dict(P=[],N=[],M=[],I=[],n=0,T=np.zeros(3)));mats=[];mi={}
def mid(nm,c,r,m):
    nm=nm.split('.')[0]
    if nm not in mi: mi[nm]=len(mats);mats.append(dict(n=nm,c=[round(float(v),4) for v in c],r=round(float(r),3),m=round(float(m),3),e=[0,0,0]))
    return mi[nm]
def add(part,P,N,M,I):
    q=parts[part];q['P'].append(P);q['N'].append(N);q['M'].append(M);q['I'].append(I+q['n']);q['n']+=len(P)
def cut(V,F,L,it=4):
    """V welded verts, F tris, L label per tri -> new V,F,L with smooth borders"""
    labs=np.unique(L);nl=len(labs)
    if nl<2:return V,F,L
    ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)+1e-12
    f=np.zeros((len(V),nl));w=np.zeros(len(V))
    for k in range(3):
        np.add.at(w,F[:,k],ar)
        for j,l in enumerate(labs):
            s=L==l;np.add.at(f[:,j],F[s,k],ar[s])
    f/=np.maximum(w,1e-12)[:,None]
    E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0);el=1/np.maximum(np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1),.004)
    ws=np.zeros(len(V));np.add.at(ws,E[:,0],el);np.add.at(ws,E[:,1],el)
    for _ in range(it):
        g=np.zeros_like(f);np.add.at(g,E[:,0],f[E[:,1]]*el[:,None]);np.add.at(g,E[:,1],f[E[:,0]]*el[:,None]);f=.4*f+.6*g/np.maximum(ws,1e-9)[:,None]
    V=[tuple(v) for v in V];f=[r for r in f];outF=[];outL=[]
    touched=np.zeros(len(F),bool);am=np.array([int(np.argmax(r)) for r in f])
    mixed=(am[F[:,0]]!=am[F[:,1]])|(am[F[:,1]]!=am[F[:,2]])
    outF+=F[~mixed].tolist();outL+=labs[am[F[~mixed][:,0]]].tolist()
    todo=F[mixed].tolist();order=list(np.argsort([(L==l).sum() for l in labs]))
    for j in order[:-1]:
        o=[k for k in range(nl) if k!=j];nxt=[];ed={}
        gv={}
        def G(v):
            if v not in gv:
                g=f[v][j]-max(f[v][k] for k in o);gv[v]=0. if abs(g)<.02 else g
            return gv[v]
        for t in todo:
            g=[G(v) for v in t]
            if all(x>=0 for x in g) and any(x>0 for x in g): outF.append(t);outL.append(labs[j]);continue
            if all(x<=0 for x in g): nxt.append(t);continue
            pos=[];neg=[]
            for a in range(3):
                b=(a+1)%3;va,vb=t[a],t[b];ga,gb=g[a],g[b]
                if ga>=0:pos.append(va)
                if ga<=0:neg.append(va)
                if ga*gb<0:
                    k=(va,vb) if va<vb else (vb,va)
                    if k not in ed:
                        s=G(k[0])/(G(k[0])-G(k[1]));p=tuple(np.array(V[k[0]])*(1-s)+np.array(V[k[1]])*s);ed[k]=len(V);V.append(p);f.append(f[k[0]]*(1-s)+f[k[1]]*s);gv[ed[k]]=0.
                    pos.append(ed[k]);neg.append(ed[k])
            for i in range(1,len(pos)-1):outF.append([pos[0],pos[i],pos[i+1]]);outL.append(labs[j])
            for i in range(1,len(neg)-1):nxt.append([neg[0],neg[i],neg[i+1]])
        todo=nxt
    outF+=todo;outL+=[labs[order[-1]]]*len(todo)
    return np.array(V),np.array(outF),np.array(outL)
def vnorm(V,F):
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n=np.zeros_like(V)
    for k in range(3):
        a=V[F[:,(k+1)%3]]-V[F[:,k]];b=V[F[:,(k+2)%3]]-V[F[:,k]];an=np.arccos(np.clip((a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-15),-1,1));u=fn/(np.linalg.norm(fn,axis=1)[:,None]+1e-15);np.add.at(n,F[:,k],u*an[:,None])
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
PILN=float(os.environ.get('PILN','9'))
def split_body(V,F,L,N=None):
    g=mi.get('Glass',-1);pb=mi.get('Paint_Body',mi.get('Paint_Roof',-1));fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;C=V[F].mean(1)
    if (L==g).any():
        xm=C[L==g][:,0];xm=(xm.min()+xm.max())/2;pil=(L==g)&(C[:,0]>xm)&(np.abs(fn[:,2])>PILN);print('pillar faces',pil.sum());L=np.where(pil,pb,L)
    wl=mi.get('WheelWell',-1);a=L!=wl;V2,F2,L2=cut(V,F[a],L[a]);F2=np.concatenate([F2,F[~a].reshape(-1,3)]);L2=np.concatenate([L2,L[~a]])
    N2=vnorm(V2,F2) if N is None else N(V2,F2)
    g=mi.get('Glass',-1);u=np.unique(np.stack([F2.ravel(),np.repeat(L2,3)],1),axis=0,return_inverse=True)
    k,inv=u[0],u[1].ravel().reshape(-1,3)
    for part,s in(('CarBody',L2!=g),('Win',L2==g)):
        if not s.any():continue
        ii,iv=np.unique(inv[s],return_inverse=True);add(part,V2[k[ii,0]],N2[k[ii,0]],k[ii,1],iv.ravel())
JS=('alphard','n500','every','bus')
if src not in JS:
    bpy.ops.wm.open_mainfile(filepath=f'{PF}blender/{src}.blend');dg=bpy.context.evaluated_depsgraph_get()
    tyres=[o for o in bpy.data.objects if o.name.split('.')[0]=='Tire'];W={}
    def wv(o,m):
        a=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',a);a=a.reshape(-1,3);X=np.array(o.matrix_world);return a@X[:3,:3].T+X[:3,3],X[:3,:3]
    TL=dict(TailPanel=.006,TailSide=.009,Tail=.012,TurnR=.017,Back=.017);TY={};NOPUSH=('Liner','Muffler','MufflerIn','Exhaust','Bumper','Tire','Well')
    b=bpy.data.objects['Body'];bm=b.evaluated_get(dg).to_mesh();bv,_=wv(b,bm);bm.calc_loop_triangles();BT=BVHTree.FromPolygons(bv.tolist(),[tuple(t.vertices) for t in bm.loop_triangles],all_triangles=True)
    OUT={}
    for sg in(1,-1):
        z=bv[(bv[:,2]<bv[:,2].min()+.17)&(bv[:,0]*sg>0)];t=np.array([(z[np.abs(np.abs(z[:,1])-(i+.5)*.03)<.03][:,0]*sg).max(initial=-9) for i in range(40)]);t=np.where(t<0,(t[t>0].min() if (t>0).any() else 9)-.05,t);OUT[sg]=t
    sg_=[o for o in bpy.data.objects if o.name.split('.')[0]=='SideGlass' and src!='beetle'];SG=None
    if sg_:
        pv=[];pf=[];n=0
        for o in sg_:
            m=o.evaluated_get(dg).to_mesh();q,_=wv(o,m);m.calc_loop_triangles();pf+=[tuple(i+n for i in t.vertices) for t in m.loop_triangles if min(abs(q[i][1]) for i in t.vertices)>.3 or 1];pv+=q.tolist();n+=len(q)
        q2=np.array(pv);q2=[[a,0,c] for a,_,c in pv];SG=BVHTree.FromPolygons(q2,pf,all_triangles=True)
    def push(v,F,L,cn,LP,up,flat=False):
        # trim panels that dip into the curved bumper are lifted back onto its surface
        P=v[F];N=cn[LP].reshape(-1,3,3)
        for _ in range(5):
            e=np.linalg.norm(P-np.roll(P,-1,1),axis=2);b_=e.max(1)>.045
            if not b_.any() or len(P)>9000:break
            Q=P[b_];Nq=N[b_];Lq=L[b_];k=e[b_].argmax(1);i=np.arange(len(Q));a,c,d=Q[i,k],Q[i,(k+1)%3],Q[i,(k+2)%3];na,nc,nd=Nq[i,k],Nq[i,(k+1)%3],Nq[i,(k+2)%3];m=(a+c)/2;nm=(na+nc)/2
            P=np.concatenate([P[~b_],np.stack([a,m,d],1),np.stack([m,c,d],1)]);N=np.concatenate([N[~b_],np.stack([na,nm,nd],1),np.stack([nm,nc,nd],1)]);L=np.concatenate([L[~b_],Lq,Lq])
        P=P.reshape(-1,3);N=N.reshape(-1,3);n=0
        for i in range(len(P)):
            h=BT.find_nearest(P[i].tolist(),.07)
            if h[0] is None:continue
            q=np.array(h[0]);bn=np.array(h[1]);dd=(P[i]-q)@bn
            if flat and N[i]@bn>.3:P[i]=q+bn*(up+.002*np.clip(dd/.06,-1,1));continue
            if dd<up and N[i]@bn>.45:P[i]=q+bn*up;N[i]=bn*.7+N[i]*.3;n+=1
        return P,np.arange(len(P)).reshape(-1,3),L,N
    for o in tyres:
        m=o.evaluated_get(dg).to_mesh();v,_=wv(o,m);c=(v.min(0)+v.max(0))/2;TY[('F' if c[0]>0 else 'R')+('L' if c[1]>0 else 'R')]=(c,(v[:,2].max()-v[:,2].min())/2,(v[:,1].max()-v[:,1].min())/2)
    print({k:(np.round(c,3).tolist(),round(r,3)) for k,(c,r,_) in TY.items()})
    for o in bpy.data.objects:
        if src=='roadster' and o.name in('Torus','Column','Dash','DashTop','Hood_Dash'):continue
        if o.type not in('MESH','CURVE','FONT') or o.name.split('.')[0] in('Plane','Wall','Floor'):continue
        try:m=o.evaluated_get(dg).to_mesh()
        except RuntimeError:continue
        if not m or not len(m.polygons):continue
        v,R3=wv(o,m)
        if np.abs(v).max()>4:continue
        ml=[mid(x.name,*( (lambda b:(b.inputs['Base Color'].default_value[:],b.inputs['Roughness'].default_value,b.inputs['Metallic'].default_value))(next(n for n in x.node_tree.nodes if n.type=='BSDF_PRINCIPLED')) if x and x.node_tree and any(n.type=='BSDF_PRINCIPLED' for n in x.node_tree.nodes) else ((.5,.5,.5,1),.5,0))) if x else mid('None',(.1,.1,.1,1),.5,0) for x in m.materials] or [mid('None',(.1,.1,.1,1),.5,0)]
        m.calc_loop_triangles();nt=len(m.loop_triangles);F=np.empty(nt*3,int);m.loop_triangles.foreach_get('vertices',F);F=F.reshape(-1,3);LP=np.empty(nt*3,int);m.loop_triangles.foreach_get('loops',LP);L=np.empty(nt,int);m.loop_triangles.foreach_get('material_index',L);L=np.array(ml)[np.minimum(L,len(ml)-1)]
        cn=np.empty(len(m.loops)*3,np.float32);m.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3).astype(float)@np.linalg.inv(R3)
        if np.linalg.det(R3)<0:F=F[:,::-1];LP=LP.reshape(-1,3)[:,::-1].ravel()
        g=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
        if o.name=='Body':
            if SG:
                t=v[F];c=t.mean(1);n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12;gl=mid('Glass',(.02,.02,.02,1),.05,0);k=0;w0=c[L==gl];near=np.zeros(len(c),bool)
                if len(w0):
                    from mathutils.kdtree import KDTree
                    kd=KDTree(len(w0));[kd.insert(q.tolist(),i) for i,q in enumerate(w0)];kd.balance();near=np.array([kd.find(q.tolist())[2]<.062 if q[2]>.6 else False for q in c])
                for i in np.nonzero((np.abs(n[:,1])>.22)&(c[:,2]>.6)&~near)[0]:
                    if SG.find_nearest((c[i,0],0,c[i,2]),.004)[0] is not None:L[i]=gl;k+=1
                print('side glass faces',k)
            split_body(g(v),F,L);continue
        nb=o.name.split('.')[0]
        if SG and nb=='SideGlass':continue
        if SG and nb=='GlassRubber' and np.abs(v[:,1]).max()>.5:
            t=v[F];n=cn[LP].reshape(-1,3,3).mean(1);k=np.array([(lambda h:h[0] is not None and abs(h[1][1])>.30)(BT.find_nearest(c.tolist(),.035)) for c in t.mean(1)])
            F=F[k];LP=LP.reshape(-1,3)[k].ravel();L=L[k]
            if not len(F):continue
        if v[:,2].max()<.40 and np.ptp(v[:,1])>1.2 and np.abs(v[:,0]).min()>1.3:
            v,F,L,cn=push(v,F,L,cn,LP,-9);LP=np.arange(len(cn));sg=np.sign(v[:,0]);k=np.clip((np.abs(v[:,1])/.03).astype(int),0,39);ed=np.where(sg>0,OUT[1][k],OUT[-1][k])+.012;v[:,0]=np.minimum(v[:,0]*sg,ed)*sg
        if (np.abs(v[:,0]).min()>1.15 and v[:,2].min()>.12 and np.ptp(v[:,1])<1.7 and o.name.split('.')[0] not in NOPUSH):
            ab=np.ptp(v[:,1])*np.ptp(v[:,2]);v,F,L,cn=push(v,F,L,cn,LP,.0025+.0035*(ab<.10)+.0035*(ab<.025)+.002*(ab<.006) if o.name.split('.')[0] not in TL or src!='ae86' else TL[o.name.split('.')[0]],src in('ae86','roadster') and o.name.split('.')[0] in('Tail','TurnR','Back','TailPanel','TailSide','TurnF','TailR','TailR2'));LP=np.arange(len(cn))
        c=(v.min(0)+v.max(0))/2;wh=None
        for k,(tc,r,hw) in TY.items():
            d=np.hypot(v[:,0]-tc[0],v[:,2]-tc[2]).max()
            if d<r*1.01 and abs(c[1]-tc[1])<hw+.06 and np.abs(v[:,1]-tc[1]).max()<hw+.09:wh=k
        cn/=np.linalg.norm(cn,axis=1)[:,None]+1e-12
        key=np.concatenate([F.ravel()[:,None],np.round(cn[LP]*60).astype(int),np.repeat(L,3)[:,None]],1);_,ii,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);iv=iv.ravel()
        P=g(v[F.ravel()[ii]]);N=g(cn[LP[ii]]);M=key[ii,4]
        if wh:
            T=g(TY[wh][0][None])[0];parts['Wheel_'+wh]['T']=T;add('Wheel_'+wh,P-T,N,M,iv);W[wh]=W.get(wh,0)+1
        else:
            gl=mi.get('Glass',-1);ti=iv.reshape(-1,3);tg=M[ti[:,0]]==gl
            for part,s in(('CarBody',~tg),('Win',tg)):
                if s.any():jj,jv=np.unique(ti[s],return_inverse=True);add(part,P[jj],N[jj],M[jj],jv.ravel())
    print('wheel objs',W)
else:
    fj=PF+f'race3d/{src}_game.json';g=json.load(open(fj if os.path.exists(fj) else os.path.dirname(os.path.abspath(__file__))+f'/../../{src}_game.json'));buf=base64.b64decode(g['buffers'][0]['uri'].split(',',1)[1]);CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}
    def acc(i):
        a=g['accessors'][i];b=g['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=b.get('byteOffset',0)+a.get('byteOffset',0);st=b.get('byteStride') or n*np.dtype(t).itemsize
        v=np.ndarray((a['count'],n),t,buf,o,(st,np.dtype(t).itemsize)).astype(float);return np.maximum(v/np.iinfo(t).max,-1) if a.get('normalized') else v
    for m in g['materials']:
        b=m.get('pbrMetallicRoughness',{});m['k']=mid(m['name'],b.get('baseColorFactor',[1,1,1,1]),b.get('roughnessFactor',1),b.get('metallicFactor',1))
    for nd in g['nodes']:
        if 'mesh' not in nd:continue
        T=np.array(nd.get('translation',[0,0,0]),float)
        for q in g['meshes'][nd['mesh']]['primitives']:
            P=acc(q['attributes']['POSITION'])*np.array(nd.get('scale',[1,1,1]));N=acc(q['attributes']['NORMAL']);I=acc(q['indices']).astype(int).ravel();mt=g['materials'][q.get('material',0)];nm=nd['name']
            if nm!='CarBody' and not nm.startswith('Wheel'):P=P+T;T0=np.zeros(3);nm='CarBody'
            if nm=='CarBody' and mt['name'].split('.')[0]=='Glass':nm='Win'
            if nm.startswith('Wheel'):parts[nm]['T']=T
            add(nm,P,N,np.full(len(P),mt['k']),I)
for p in parts.values():
    for k in 'PNMI':p[k]=np.concatenate(p[k])
P=parts['CarBody'];gy=min((p['P'][:,1]+p['T'][1]).min() for p in parts.values());gy=min(p['P'][:,1].min()+p['T'][1] for n,p in parts.items() if n.startswith('Wheel'))
if src=='roadster':
    b=parts['CarBody'];t=b['I'].reshape(-1,3);q=b['P'][t];pl=[i for i,m in enumerate(mats) if m['n'].split('.')[0] in('Plastic_Black','WheelWell')];d=np.isin(b['M'][t[:,0]],pl)&(q[:,:,0].min(1)>.0)&(q[:,:,0].max(1)<.44)&(np.abs(q[:,:,2]).max(1)<.645)&(q[:,:,1].min(1)>.42);b['I']=t[~d].ravel();print('behind cowl',d.sum())
# body panels hidden right behind the glass: remove, so the driver can see out
if src!='roadster':
    b=parts['CarBody'];wp=parts['Win'];wb=BVHTree.FromPolygons(wp['P'].tolist(),wp['I'].reshape(-1,3).tolist(),all_triangles=True);tr=b['I'].reshape(-1,3);keep=np.ones(len(tr),bool);wl=wp['P'].min(0)-.05;wh_=wp['P'].max(0)+.05;Q=b['P'];cv={}
    def cov(j):
        if j not in cv:
            q=Q[j]
            if (q<wl).any() or (q>wh_).any():cv[j]=False
            else:
                h=wb.find_nearest(Vector(q.tolist()),.045);cv[j]=h[0] is not None and (Vector(q.tolist())-h[0]).dot(Vector([h[0].x*.0,h[0].y-1.0,h[0].z]))<.004 and abs((Vector(q.tolist())-h[0]).normalized().dot(h[1]))>.93 or (h[0] is not None and h[3]<.002)
        return cv[j]
    pi=[i for i,m in enumerate(mats) if m['n'].split('.')[0] in('Paint_Body','Paint_Roof','WheelWell','Seam','Gloss_Black')]
    Pn=list(b['P']);Nn=list(b['N']);Mn=list(b['M']);Q=Pn;md={};out_=[];nd=0;st=[]
    def mid2(i,j):
        k=(min(i,j),max(i,j))
        if k not in md:
            n=Nn[i]+Nn[j];Pn.append((Pn[i]+Pn[j])/2);Nn.append(n/(np.linalg.norm(n)+1e-9));Mn.append(Mn[i]);md[k]=len(Pn)-1
        return md[k]
    def cross(i,j):
        k=('x',min(i,j),max(i,j))
        if k not in md:
            a,c_=(i,j) if cov(i) else (j,i);A,B=Pn[a],Pn[c_]
            for _ in range(7):
                m=(A+B)/2;Pn.append(m);cv.pop(len(Pn)-1,None)
                if cov(len(Pn)-1):A=m
                else:B=m
                cv.pop(len(Pn)-1);Pn.pop()
            n=Nn[i]+Nn[j];Pn.append(B);Nn.append(n/(np.linalg.norm(n)+1e-9));Mn.append(Mn[i]);cv[len(Pn)-1]=False;md[k]=len(Pn)-1
        return md[k]
    for i in np.nonzero(np.isin(b['M'][tr[:,0]],pi))[0]:
        t=tr[i];q=b['P'][t]
        if q[:,0].min()<-1.0+.35*(src=='n500') or (q.max(0)<wl).any() or (q.min(0)>wh_).any() or q[:,1].max()<wl[1]+.03:continue
        keep[i]=False;st.append(tuple(int(x) for x in t))
    while st:
        t=st.pop();c=[cov(j) for j in t];n=sum(c)
        L_=[np.linalg.norm(Pn[t[k]]-Pn[t[(k+1)%3]]) for k in range(3)];k=int(np.argmax(L_))
        if n==3 and L_[k]<.12:nd+=1;continue
        if (n and L_[k]>.022) or L_[k]>.07:
            m=mid2(t[k],t[(k+1)%3]);st+=[(t[k],m,t[(k+2)%3]),(m,t[(k+1)%3],t[(k+2)%3])];continue
        if n==0:out_.append(t);continue
        if n==3:nd+=1;continue
        o1=[j for j in range(3) if c[j]==(n==1)][0];a,b1,b2=t[o1],t[(o1+1)%3],t[(o1+2)%3]
        p1,p2=cross(a,b1),cross(a,b2)
        if n==1:out_+=[(p1,b1,b2),(p1,b2,p2)]
        else:out_.append((a,p1,p2))
    b['P']=np.array(Pn);b['N']=np.array(Nn);b['M']=np.array(Mn);u,iv=np.unique(np.concatenate([tr[keep].ravel(),np.array(out_,int).ravel()]),return_inverse=True)
    for k in 'PNM':b[k]=b[k][u]
    b['I']=iv.ravel();print('behind glass',nd,'tris',len(iv)//3)
# licence plates -> decal
pk=mi.get('Plate',mi.get('Plate_Kei',-1));dec=[]
if pk>=0 and src!='alphard':
    b=parts['CarBody'];s=b['M']==pk;pp=b['P'][s]
    for sg in(1,-1):
        q=pp[pp[:,0]*sg>0]
        if not len(q):continue
        y0,y1=q[:,1].min(),q[:,1].max();z0,z1=q[:,2].min(),q[:,2].max();f=lambda yy:q[np.abs(q[:,1]-yy)<.02][:,0];xb=(f(y0).max() if sg>0 else f(y0).min());xt=(f(y1).max() if sg>0 else f(y1).min());e=.004*sg;bb=b['P'];r=(bb[:,1]>y0)&(bb[:,1]<y1)&(np.abs(bb[:,2]-(z0+z1)/2)<.17)&(bb[:,0]*sg>0);mx=(bb[r,0]*sg).max()*sg if r.any() else xb
        if mx*sg>max(xb*sg,xt*sg)+.003 and abs(mx-xb)<.12:xb=xt=mx
        zl,zr=(z1,z0) if sg>0 else(z0,z1)
        dec.append(dict(P=np.array([[xb+e,y0,zl],[xb+e,y0,zr],[xt+e,y1,zr],[xt+e,y1,zl]]),N=np.array([[sg,0,0]]*4,float),M=np.zeros(4,int),I=np.array([0,1,2,0,2,3]),uv=np.array([[0,0],[1,0],[1,1],[0,1]],np.float32),T=np.zeros(3)));print('plate',sg,np.round([xb,y0,y1,z0,z1],3))
# --- AO
aP=[];aI=[];o=0
for p in parts.values():aP.append(p['P']+p['T']);aI.append(p['I']+o);o+=len(p['P'])
aP.append(np.array([[-9,gy,-9],[9,gy,-9],[9,gy,9],[-9,gy,9]],float));aI.append(np.array([0,2,1,0,3,2])+o)
bvh=BVHTree.FromPolygons(np.concatenate(aP).tolist(),np.concatenate(aI).reshape(-1,3).tolist(),all_triangles=True)
k=np.arange(K)+.5;ph=k*2.39996;r=np.sqrt(k/K);D=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)],1);t0=time.time()
for nm,p in list(parts.items()):
    Wp=p['P']+p['T'];key=np.round(np.concatenate([Wp*160,p['N']*3],1)).astype(int);_,ui,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);ao=np.ones(len(ui))
    if nm!='Win':
        for a,j in enumerate(ui):
            n=p['N'][j];t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]);t/=np.linalg.norm(t)+1e-9;b=np.cross(n,t);dd=(D[:,0:1]*t+D[:,1:2]*b+D[:,2:3]*n).tolist();og=Vector((Wp[j]+n*.004).tolist());s=0
            for d in dd:
                h=bvh.ray_cast(og,d,2.2)[3];s+=1. if h is None else min(1,h/2.2)**.6*.75
            ao[a]=s/K
        inv=inv.ravel();t=inv[p['I'].reshape(-1,3)];E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);l=np.linalg.norm(Wp[ui[E[:,0]]]-Wp[ui[E[:,1]]],axis=1);E=E[(l<.09)&(E[:,0]!=E[:,1])]
        for _ in range(4):
            q=ao*1.;c=np.ones(len(ao));np.add.at(q,E[:,0],ao[E[:,1]]);np.add.at(c,E[:,0],1);np.add.at(q,E[:,1],ao[E[:,0]]);np.add.at(c,E[:,1],1);ao=q/c
    p['ao']=ao[inv.ravel()]
out=[];hd=dict(mats=mats,parts=[],ground=float(gy),kei=int('Plate_Kei' in mi))
P2=[(n,parts[n]) for n in ['CarBody','Win','Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR']]
for d in dec:d['ao']=np.ones(4);P2.append(('Decal',d))
for nm,p in P2:
    s=np.abs(p['P']).max()/32767;q=np.round(p['P']/s).astype(np.int16);n=np.round(np.clip(p['N'],-1,1)*127).astype(np.int8);V=np.zeros(len(q),dtype=[('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('z','u1')]);V['p']=q;V['m']=p['M'];V['a']=np.round(p['ao']*255);V['n']=n
    h=dict(n=nm,t=np.round(p['T'],4).tolist(),s=float(s),v=len(q),i=len(p['I']))
    if 'uv' in p:h['uv']=1;h['g']='plate'
    hd['parts'].append(h);out+=[V.tobytes(),p['I'].astype('<u4').tobytes()]
    if 'uv' in p:out.append(p['uv'].astype('<f4').tobytes())
j=json.dumps(hd,separators=(',',':')).encode();j+=b' '*((-len(j))%4);fn=f'/root/gt/public/assets/cars/{name}_p.bin.gz'
open(fn,'wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+b''.join(out),9))
print(name,os.path.getsize(fn)//1000,'KB','ground',round(gy,3),'mats',len(mats),[(h['n'],h['i']//3,h['t']) for h in hd['parts']],round(time.time()-t0,1),'s')
