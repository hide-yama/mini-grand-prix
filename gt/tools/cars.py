# glTF(json) car -> compact binary with baked ambient occlusion.  usage: cars.py name [src]
import sys,json,base64,gzip,numpy as np,os,time
name=sys.argv[1];src=sys.argv[2] if len(sys.argv)>2 else f'/root/repo/{name}_game.json'
g=json.load(open(src));buf=base64.b64decode(g['buffers'][0]['uri'].split(',',1)[1])
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=g['accessors'][i];b=g['bufferViews'][a['bufferView']];o=b.get('byteOffset',0)+a.get('byteOffset',0);t=CT[a['componentType']];n=NC[a['type']]
    st=b.get('byteStride')
    if st and st!=n*np.dtype(t).itemsize: v=np.ndarray((a['count'],n),t,buf,o,(st,np.dtype(t).itemsize)).copy()
    else: v=np.frombuffer(buf,t,a['count']*n,o).reshape(-1,n)
    v=v.astype(np.float64)
    if a.get('normalized'): v=np.maximum(v/np.iinfo(t).max,-1)
    return v
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
parts=[]
for nd in g['nodes']:
    if 'mesh' not in nd: continue
    P=[];N=[];M=[];I=[];o=0
    for q in g['meshes'][nd['mesh']]['primitives']:
        p=acc(q['attributes']['POSITION']);n=acc(q['attributes']['NORMAL']);ix=acc(q['indices']).astype(int).ravel()
        P.append(p);N.append(n);M.append(np.full(len(p),q.get('material',0)));I.append(ix+o);o+=len(p)
    P=np.concatenate(P);N=np.concatenate(N);M=np.concatenate(M);I=np.concatenate(I)
    if 'scale' in nd:P=P*np.array(nd['scale'])
    if 'rotation' in nd:
        x,y,z,w=nd['rotation'];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);P=P@R.T;N=N@R.T
    parts.append(dict(name=nd['name'],P=P,N=N,M=M,I=I,T=np.array(nd.get('translation',[0,0,0]),float)))
gy=min((p['P'][:,1]+p['T'][1]).min() for p in parts)
allP=[];allI=[];o=0
for p in parts:
    allP.append(p['P']+p['T']);allI.append(p['I']+o);o+=len(p['P'])
gp=np.array([[-9,gy,-9],[9,gy,-9],[9,gy,9],[-9,gy,9]],float);allP.append(gp);allI.append(np.array([0,2,1,0,3,2])+o)
AP=np.concatenate(allP);AI=np.concatenate(allI).reshape(-1,3)
bvh=BVHTree.FromPolygons(AP.tolist(),AI.tolist(),all_triangles=True)
K=20;rng=np.random.default_rng(1);k=np.arange(K)+.5;ph=k*2.39996;r=np.sqrt(k/K);D=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)],1)
rc=bvh.ray_cast;t0=time.time()
for p in parts:
    W=p['P']+p['T'];key=np.round(np.concatenate([W*400,p['N']*4],1)).astype(int);_,ui,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    ao=np.zeros(len(ui))
    for a,j in enumerate(ui):
        n=p['N'][j];l=np.linalg.norm(n);n=n/l if l>0 else np.array([0,1.,0]);t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]);t/=np.linalg.norm(t);b=np.cross(n,t)
        dd=(D[:,0:1]*t+D[:,1:2]*b+D[:,2:3]*n).tolist();og=Vector((W[j]+n*.004).tolist());s=0
        for d in dd:
            h=rc(og,d,2.2)[3]
            s+=1. if h is None else min(1,h/2.2)**.6*.75
        ao[a]=s/K
    p['ao']=ao[inv]
print(name,'ao',round(time.time()-t0,1),'s')
out=[];hd=dict(mats=[],parts=[],ground=float(gy))
for m in g['materials']:
    b=m.get('pbrMetallicRoughness',{});hd['mats'].append(dict(n=m['name'],c=[round(v,4) for v in b.get('baseColorFactor',[1,1,1,1])],r=round(b.get('roughnessFactor',1),3),m=round(b.get('metallicFactor',1),3),e=m.get('emissiveFactor',[0,0,0])))
for p in parts:
    s=np.abs(p['P']).max()/32767;q=np.round(p['P']/s).astype(np.int16);n=np.round(np.clip(p['N'],-1,1)*127).astype(np.int8)
    V=np.zeros(len(q),dtype=[('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('z','u1')]);V['p']=q;V['m']=p['M'];V['a']=np.round(p['ao']*255);V['n']=n
    hd['parts'].append(dict(n=p['name'],t=p['T'].round(4).tolist(),s=float(s),v=len(q),i=len(p['I'])));out+=[V.tobytes(),p['I'].astype('<u4').tobytes()]
j=json.dumps(hd,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
open(f'/root/gt/public/assets/cars/{name}.bin.gz','wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+b''.join(out),9))
print(name,os.path.getsize(f'/root/gt/public/assets/cars/{name}.bin.gz')//1000,'KB',hd['ground'],[ (x['n'],x['t']) for x in hd['parts']])
