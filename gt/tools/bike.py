# the hidden Raleigh: the bicycle and rider of the first game -> car format, with new legs. python3 bike.py
import json,base64,numpy as np,gzip,struct
J=json.load(open('/root/repo/raleigh_game.json'));B=base64.b64decode(J['buffers'][0]['uri'].split(',')[1])
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);n=NC[a['type']];d=np.dtype(CT[a['componentType']]);st=v.get('byteStride') or d.itemsize*n
    r=np.stack([np.frombuffer(B,d,n,o+k*st) for k in range(a['count'])]) if st!=d.itemsize*n else np.frombuffer(B,d,a['count']*n,o).reshape(-1,n)
    r=r.astype('f4')if a['type']!='SCALAR' else r
    if a.get('normalized'):r=r/np.iinfo(d).max
    return r
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
M=[dict(n=m['name'],c=m['pbrMetallicRoughness'].get('baseColorFactor',[1]*4)[:3],r=m['pbrMetallicRoughness'].get('roughnessFactor',1),m=m['pbrMetallicRoughness'].get('metallicFactor',1)) for m in J['materials']]
for m in M:
    if m['n']=='Lens':m['n']='Goggle'
    if m['n']=='Gold':m['m']=1
ix={m['n']:i for i,m in enumerate(M)};M.append(dict(n='Shoe',c=[.82,.80,.76],r=.42,m=0));ix['Shoe']=len(M)-1;M.append(dict(n='Sock',c=[.80,.79,.75],r=.85,m=0));ix['Sock']=len(M)-1
def node(nm):
    N=next(n for n in J['nodes'] if n['name']==nm);R=quat(N.get('rotation',[0,0,0,1]))@np.diag(N.get('scale',[1,1,1]));t=np.array(N.get('translation',[0,0,0]));P,Q,I,A=[],[],[],[];o=0
    for p in J['meshes'][N['mesh']]['primitives']:
        a=acc(p['attributes']['POSITION'])@R.T;q=acc(p['attributes']['NORMAL'])@np.linalg.inv(R);q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;i=acc(p['indices']).ravel().astype('i8');P.append(a);Q.append(q);I.append(i+o);A.append(np.full(len(a),p['material']));o+=len(a)
    return [np.concatenate(P),np.concatenate(Q),np.concatenate(I),np.concatenate(A)],t
# lathe along +x with an elliptical, off-centre section: x, radius up, radius side, centre offset
def limb(S,mats,n=22):
    P,A=[],[];S=np.array(S,'f8');k=len(S)
    t=np.linspace(0,1,(k-1)*5+1)*(k-1);from numpy import interp as f
    def sm(c):
        a=S[:,c];i=np.clip(t.astype(int),0,k-2);u=t-i;p0=a[np.maximum(i-1,0)];p1=a[i];p2=a[i+1];p3=a[np.minimum(i+2,k-1)];return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3)
    X,U,Z,C=[sm(c) for c in range(4)];m=len(X);an=np.linspace(0,2*np.pi,n,endpoint=False)
    G=np.stack([np.repeat(X[:,None],n,1),C[:,None]+U[:,None]*np.sin(an),Z[:,None]*np.cos(an)],-1)
    du=np.gradient(G,axis=0);dv=np.roll(G,-1,1)-np.roll(G,1,1);N=np.cross(dv,du);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
    c=G-np.stack([X,C,0*X],-1)[:,None];N*=np.sign((N*c).sum(-1,keepdims=True)+1e-9)
    I=[]
    for i in range(m-1):
        for j in range(n):a,b=i*n+j,i*n+(j+1)%n;I+=[a,b,a+n,b,b+n,a+n]
    A=np.repeat([mats(x) for x in X],n);P=G.reshape(-1,3);N=N.reshape(-1,3)
    for e,s in((0,-1),(m-1,1)):
        o=len(P);P=np.vstack([P,[[X[e],C[e],0]]]);N=np.vstack([N,[[s,0,0]]]);A=np.append(A,A[e*n])
        for j in range(n):I+=[o,e*n+j,e*n+(j+1)%n]
    I=np.array(I).reshape(-1,3);fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);w=(fn*N[I].sum(1)).sum(1)<0;I[w]=I[w][:,::-1]
    return [P,N,I.ravel(),A]
sk,so,st,sh=ix['Skin'],ix['Shorts'],ix['Sock'],ix['Shoe']
thigh=limb([[-.05,.05,.05,0],[0,.082,.080,-.004],[.12,.084,.080,.004],[.26,.070,.066,.008],[.37,.058,.055,.006],[.44,.054,.052,.004],[.49,.050,.049,0],[.525,.02,.02,0]],lambda x:so if x<.345 else sk)
shin=limb([[-.05,.02,.02,0],[-.02,.047,.046,0],[.05,.050,.048,-.004],[.13,.058,.054,-.013],[.22,.050,.046,-.010],[.33,.035,.033,-.003],[.42,.030,.028,0],[.475,.034,.031,0],[.50,.012,.012,0]],lambda x:st if x>.31 else sk)
foot=limb([[-.095,.012,.012,.02],[-.088,.036,.030,.022],[-.045,.044,.035,.026],[.0,.040,.040,.018],[.06,.030,.046,.008],[.115,.022,.042,0],[.150,.014,.028,-.004],[.162,.004,.008,-.004]],lambda x:sh)
parts=[];body,bt=node('CarBody');rid,rt=node('Rider')
def mrg(L):
    o=0;r=[[],[],[],[]]
    for (p,n,i,a),t in L:r[0].append(p+t);r[1].append(n);r[2].append(i+o);r[3].append(a);o+=len(p)
    return [np.concatenate(x) for x in r]
parts.append(('CarBody',None,mrg([(body,bt),(rid,rt)])))
wf,tf=node('Wheel_F');wr,tr=node('Wheel_R');E=[np.zeros((3,3)),np.tile([0,1.,0],(3,1)),np.array([0,1,2]),np.zeros(3,int)]
for n,g,t in(('WheelFL',wf,tf),('WheelFR',E,tf+[0,0,.001]),('WheelRL',wr,tr),('WheelRR',E,tr+[0,0,.001])):parts.append((n,t,g))
ck,ct=node('Crank');parts.append(('_crank',ct,ck))
for n,g in(('_thigh',thigh),('_shin',shin),('_foot',foot)):parts.append((n,np.zeros(3),g))
# soft contact shade from the shape itself: rays are not needed, distance to the body axis is enough here
from scipy.spatial import cKDTree
H=dict(parts=[],mats=M,ground=0.0);out=[]
allp=np.concatenate([p+(t if t is not None else 0) for _,t,(p,n,i,a) in parts[:5]]);alln=np.concatenate([n for _,_,(p,n,i,a) in parts[:5]]);T=cKDTree(allp)
for nm,t,(P,N,I,A) in parts:
    o=np.full(len(P),1.);
    if nm=='CarBody':
        q=P+N*.05;d,j=T.query(q,k=24,distance_upper_bound=.11);ok=np.isfinite(d);v=allp[np.where(ok,j,0)]-P[:,None];l=np.linalg.norm(v,axis=2)+1e-6;c=np.where(ok,np.clip((v*N[:,None]).sum(2)/l-.15,0,1)*np.exp(-l/.09),0);o=np.clip(1-c.mean(1)*2.6,.3,1)
    s=max(np.abs(P).max()/32000,1e-6);r=np.zeros(len(P),dtype=[('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('x','u1')]);r['p']=np.round(P/s);r['m']=A;r['a']=np.round(o*240);r['n']=np.round(N*127)
    d=dict(n=nm,v=len(P),i=len(I),s=float(s));
    if t is not None:d['t']=[float(x) for x in t]
    H['parts'].append(d);out+=[r.tobytes(),I.astype('<u4').tobytes()];print(nm,len(P),len(I)//3,o.min())
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-(len(h)+4)%4)
open('/root/gt/public/assets/cars/raleigh_p.bin.gz','wb').write(gzip.compress(struct.pack('<I',len(h))+h+b''.join(out),9));import shutil,os;shutil.copy('/root/gt/public/assets/cars/raleigh_p.bin.gz','/root/gt/public/assets/cars/raleigh.bin.gz');print(os.path.getsize('/root/gt/public/assets/cars/raleigh_p.bin.gz'))
