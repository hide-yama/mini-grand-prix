# a light MINI for the factory: body, glass, lamps and wheels, about 5k triangles
import gzip,json,struct,numpy as np,fast_simplification as fs
from scipy.spatial import cKDTree
b=gzip.open('../public/assets/cars/mini.bin.gz').read();L=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+L]);o=4+L
N=[m['n'] for m in h['mats']];print(N)
def cls(n):
    if n.startswith('Paint_White') or 'Roof' in n: return 1
    if n.startswith('Paint'): return 0
    if n.startswith('Glass') : return 3
    if 'Chrome' in n or 'Alloy' in n or 'Rim' in n or 'Metal' in n: return 4
    if 'LED' in n or 'Lamp_L' in n or n=='Lens': return 5
    if 'Tail' in n or 'Red' in n: return 6
    return 2
import sys
LV=int(sys.argv[1]);TB=[{0:620,1:90,2:300,3:130,4:40,5:60,6:30},{0:2000,1:300,2:1100,3:340,4:260,5:240,6:120}];TW=[{2:48,4:40},{2:150,4:170}];DROP=('Int_','Gap','Mesh_Black','Cowl','LED_Amb','Lamp_Bowl','Disc')
V=[];Q=[];C=[]
B={'CarBody':1,'Glass':.5}
# what can be seen from outside: splat every triangle from many directions
from numba import njit
@njit(cache=True)
def rast(T,Z,cnt,g,ps):
    n=Z.shape[0]
    for f in range(len(T)):
        x=T[f,:,0]/g+n/2;y=T[f,:,1]/g+n/2;z=T[f,:,2];D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(D)<1e-9: continue
        see=0
        for j in range(int(np.floor(y.min())),int(np.ceil(y.max()))+1):
            for i in range(int(np.floor(x.min())),int(np.ceil(x.max()))+1):
                a=((x[1]-i)*(y[2]-j)-(x[2]-i)*(y[1]-j))/D;b=((x[2]-i)*(y[0]-j)-(x[0]-i)*(y[2]-j))/D;c=1-a-b
                if a<-.02 or b<-.02 or c<-.02: continue
                q=a*z[0]+b*z[1]+c*z[2]
                if ps==0: Z[j,i]=max(Z[j,i],q)
                elif q>Z[j,i]-.006: see+=1
        if ps: cnt[f]+=see
def visible(tri):
    cnt=np.zeros(len(tri));A=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;g=.006
    for k in range(60):
        y=1-(k+.5)/60*1.12;r=np.sqrt(max(0,1-y*y));a=k*2.39996;d=np.array([r*np.cos(a),y,r*np.sin(a)]);u=np.cross(d,[0,1,0.01]);u/=np.linalg.norm(u);v=np.cross(d,u);T=np.stack([tri@u,tri@v,tri@d],-1)
        Z=np.full((900,900),-1e9);rast(T,Z,cnt,g,0);rast(T,Z,cnt,g,1)
    return cnt*g*g>A*1.2
parts={}
for p in h['parts']:
    a=np.frombuffer(b,np.int16,p['v']*6,o).reshape(-1,6);r=np.frombuffer(b,np.uint8,p['v']*12,o).reshape(-1,12);n=np.frombuffer(b,np.int8,p['v']*12,o).reshape(-1,12)[:,8:11]/127.;o+=p['v']*12
    ix=np.frombuffer(b,np.uint32,p['i'],o).reshape(-1,3);o+=p['i']*4
    if p.get('uv'): o+=p['v']*8;continue
    if p['n']=='Steer' or p['n'].startswith('Brake'): continue
    pos=a[:,:3]*p['s']+(0 if p['n'] in B else np.array(p['t']));m=r[:,6]
    kl=np.array([cls(x) for x in N])[m]
    drop=np.array([x.startswith(DROP) for x in N]);kl=np.where(drop[m],9,kl)
    wh=p['n'].startswith('Wheel')
    if not wh:
        keep=visible(pos[ix]);print('seen',keep.mean());ix=ix[keep]
    for c in range(7):
        t=ix[(kl[ix[:,0]]==c)]
        if len(t)<8: continue
        u=np.unique(t);T=(TW if wh else TB)[LV].get(c,30);vo=pos;fo=t
        for G in (.003,.008,.014,.022,.032,.045,.06):
            uu,inv=np.unique(fo,return_inverse=True);vv,back=np.unique(np.round(vo[uu]/G),axis=0,return_inverse=True);back=back.ravel();mv=np.zeros((len(vv),3));np.add.at(mv,back,vo[uu]);mv/=np.bincount(back)[:,None];tt=back[inv.ravel()].reshape(-1,3);tt=tt[(tt[:,0]!=tt[:,1])&(tt[:,1]!=tt[:,2])&(tt[:,0]!=tt[:,2])]
            _,q1=np.unique(np.sort(tt,1),axis=0,return_index=True);tt=tt[q1];vo,fo=mv,tt
            if len(tt)>T: vo,fo=fs.simplify(mv.astype(np.float32),tt.astype(np.int64),target_count=T,agg=8);vo=np.asarray(vo);fo=np.asarray(fo)
            if len(fo)<T*1.25: break
        fo=np.asarray(fo);vo=np.asarray(vo)
        # flat corners where the surface turns, so give each corner the source normal nearest to its face
        e=np.cross(vo[fo[:,1]]-vo[fo[:,0]],vo[fo[:,2]]-vo[fo[:,0]]);e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9
        kd=cKDTree(pos[u]);_,j=kd.query(vo[fo.ravel()],k=8);j=np.minimum(j,len(u)-1);nn=n[u][j];fe=np.repeat(e,3,0)[:,None];d=(nn*fe).sum(2);b1=np.abs(d).argmax(1);q=nn[np.arange(len(j)),b1]
        V.append(vo[fo.ravel()]);Q.append(q);C.append(np.full(len(q),7 if wh and c==2 else c))
        print(p['n'],c,len(t),len(fo))
V=np.vstack(V);Q=np.vstack(Q);C=np.concatenate(C)
K=np.concatenate([np.round(V*1000),np.round(Q*127),C[:,None]],1).astype(np.int16);U,I=np.unique(K,axis=0,return_inverse=True);I=I.ravel()
print('tri',len(I)//3,'v',len(U),V.min(0),V.max(0))
gzip.open('../public/assets/factory/mini%d.bin.gz'%LV,'wb').write(struct.pack('<II',len(U),len(I))+U.tobytes()+(b'\0\0' if len(U)*14%4 else b'')+I.astype(np.uint32).tobytes())
