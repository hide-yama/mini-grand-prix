# Implicit-surface car body kit: smooth field -> mesh -> exact curve cuts -> regions / inlays
import numpy as np
from numba import njit,prange
from scipy.interpolate import RectBivariateSpline,CubicSpline,PchipInterpolator
from scipy.ndimage import gaussian_filter
@njit(cache=True,parallel=True)
def _sd(px,py,q):
    n=len(q);o=np.empty(len(px))
    for i in prange(len(px)):
        d=1e9;ins=False;x=px[i];y=py[i];j=n-1
        for k in range(n):
            ax=q[j,0];ay=q[j,1];bx=q[k,0];by=q[k,1];ex=bx-ax;ey=by-ay;l=ex*ex+ey*ey
            t=0. if l==0 else min(1.,max(0.,((x-ax)*ex+(y-ay)*ey)/l));dx=ax+ex*t-x;dy=ay+ey*t-y;d=min(d,dx*dx+dy*dy)
            if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax: ins=not ins
            j=k
        o[i]=-np.sqrt(d) if ins else np.sqrt(d)
    return o
@njit(cache=True,parallel=True)
def _ld(px,py,q):
    o=np.empty(len(px))
    for i in prange(len(px)):
        d=1e9;x=px[i];y=py[i]
        for k in range(1,len(q)):
            ax=q[k-1,0];ay=q[k-1,1];ex=q[k,0]-ax;ey=q[k,1]-ay;l=ex*ex+ey*ey+1e-18;t=min(1.,max(0.,((x-ax)*ex+(y-ay)*ey)/l));dx=ax+ex*t-x;dy=ay+ey*t-y;d=min(d,dx*dx+dy*dy)
        o[i]=np.sqrt(d)
    return o
def smooth(p,n=40,closed=True):
    p=np.array(p,float)
    if closed:p=np.vstack([p,p[:1]])
    d=np.sqrt(np.sqrt(((p[1:]-p[:-1])**2).sum(1)));t=np.r_[0,np.cumsum(d)];c=CubicSpline(t,p,bc_type='periodic' if closed else 'natural');return c(np.linspace(0,t[-1],n*(len(p)-1)+1))[:-1 if closed else None]
def rpoly(p,r,n=7): # polygon with rounded corners; r scalar or per point
    p=np.array(p,float);m=len(p);r=np.broadcast_to(r,(m,));o=[]
    for i in range(m):
        a,b,c=p[i-1],p[i],p[(i+1)%m];u=a-b;v=c-b;lu=np.linalg.norm(u);lv=np.linalg.norm(v);u/=lu;v/=lv;k=min(r[i],lu*.49,lv*.49)
        for t in np.linspace(0,1,n):o.append((1-t)**2*(b+u*k)+2*t*(1-t)*b+t*t*(b+v*k))
    return np.array(o)
def sdp(x,y,q):x,y=np.broadcast_arrays(x,y);return _sd(np.ravel(x).astype(float),np.ravel(y).astype(float),np.asarray(q,float)).reshape(x.shape)
def sdl(x,y,q):x,y=np.broadcast_arrays(x,y);return _ld(np.ravel(x).astype(float),np.ravel(y).astype(float),np.asarray(q,float)).reshape(x.shape)
class Grid2: # smooth signed distance to a profile curve
    def __init__(s,q,b,h=.006,sg=1.2):
        X=np.arange(b[0],b[1],h);Y=np.arange(b[2],b[3],h);gx,gy=np.meshgrid(X,Y,indexing='ij');s.f=RectBivariateSpline(X,Y,gaussian_filter(sdp(gx,gy,q),sg))
    def __call__(s,x,y):return s.f.ev(x,y)
def smax(a,b,r,p=2.3):
    u=np.maximum(a+r,0);v=np.maximum(b+r,0);return np.minimum(np.maximum(a,b),-r)+(u**p+v**p)**(1/p)
def smin(a,b,r):return -smax(-a,-b,r)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def grad(f,P,h=.0015):
    g=np.empty_like(P)
    for i in range(3):
        d=np.zeros(3);d[i]=h;g[:,i]=(f(P+d)-f(P-d))/(2*h)
    return g
def project(f,P,n=4):
    P=P.copy()
    for _ in range(n):
        g=grad(f,P);v=f(P);P-=(np.clip(v/np.maximum((g*g).sum(1),1e-3),-.02,.02))[:,None]*g
    return P
def normals(f,P,h=.002):
    g=grad(f,P,h);return g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
def cast(f,O,D,t0=0,t1=1.2,n=120): # first surface hit along rays from outside
    O=np.asarray(O,float);D=np.broadcast_to(np.asarray(D,float),O.shape);t=np.full(len(O),float(t0));hit=np.zeros(len(O),bool);st=(t1-t0)/n;v=f(O+D*t[:,None])
    for _ in range(n):
        a=~hit
        if not a.any():break
        t2=t+st;v2=f(O[a]+D[a]*t2[a,None]);h=v2<=0;ia=np.where(a)[0];hit[ia[h]]=True;t[ia[~h]]=t2[a][~h]
    lo=t.copy();hi=t+st
    for _ in range(14):
        m=(lo+hi)/2;v=f(O+D*m[:,None]);lo=np.where(v>0,m,lo);hi=np.where(v>0,hi,m)
    return O+D*hi[:,None]
def mesh(f,b,h):
    from skimage.measure import marching_cubes
    ax=[np.arange(b[2*i],b[2*i+1]+h/2,h) for i in range(3)];V=np.empty([len(a) for a in ax],np.float32);Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij')
    for i,x in enumerate(ax[0]):V[i]=f(np.stack([np.full(Y.size,x),Y.ravel(),Z.ravel()],1)).reshape(Y.shape)
    P,F,_,_=marching_cubes(V,0,spacing=(h,)*3);return P.astype(float)+np.array([b[0],b[2],b[4]]),F.astype(np.int64)
def cut(P,F,fn,keep=None,iso=0.,f=None):
    s=fn(P)-iso;s=np.where(np.abs(s)<1e-7,1e-7,s);sg=s>0;T=sg[F];n=T.sum(1);mx=(n==1)|(n==2)
    if not mx.any():return P,F,np.zeros(0)
    A=F[~mx];B=F[mx];TB=T[mx];odd=np.where(TB.sum(1)==1,TB.argmax(1),(~TB).argmax(1));r=np.arange(len(B));a=B[r,odd];b=B[r,(odd+1)%3];c=B[r,(odd+2)%3]
    e=np.concatenate([np.stack([a,b],1),np.stack([a,c],1)]);k=np.sort(e,1);u,inv=np.unique(k[:,0]*(len(P)+1)+k[:,1],return_inverse=True);inv=inv.ravel();i0=u//(len(P)+1);i1=u%(len(P)+1)
    lo=np.where(sg[i0],i1,i0);hi=np.where(sg[i0],i0,i1);a0=P[lo];a1=P[hi];l=np.zeros(len(u));h=np.ones(len(u));t=s[lo]/(s[lo]-s[hi])
    for _ in range(9):
        v=fn(a0+(a1-a0)*t[:,None])-iso;l=np.where(v<=0,t,l);h=np.where(v<=0,h,t);t=(l+h)/2
    Q=a0+(a1-a0)*t[:,None]
    if f is not None:Q=project(f,Q,1)
    m=len(P);ab=m+inv[:len(B)];ac=m+inv[len(B):];return np.vstack([P,Q]),np.vstack([A,np.stack([a,ab,ac],1),np.stack([ab,b,c],1),np.stack([ab,c,ac],1)]),None
class Out: # collected render mesh: position, normal, material
    def __init__(s):s.P=[];s.N=[];s.M=[];s.F=[];s.n=0;s.names=[]
    def mid(s,m):
        if m not in s.names:s.names.append(m)
        return s.names.index(m)
    def add(s,P,F,m,N=None,mirror=False,ang=40):
        P=np.asarray(P,float);F=np.asarray(F,np.int64)
        if len(F)==0:return
        if N is None:P,N,F=facen(P,F,ang)
        else:u,i=np.unique(F,return_inverse=True);P=P[u];N=N[u];F=i.reshape(-1,3)
        for k in ([1,-1] if mirror else [1]):
            s.P.append(P*[1,1,k]);s.N.append(N*[1,1,k]);s.M.append(np.full(len(P),s.mid(m)));s.F.append((F if k>0 else F[:,::-1])+s.n);s.n+=len(P)
    def get(s):return np.vstack(s.P),np.vstack(s.N),np.concatenate(s.M),np.vstack(s.F)
def facen(P,F,ang=40): # smooth normals split on creases
    k=np.round(P*20000).astype(np.int64);_,ix,w=np.unique(k,axis=0,return_index=True,return_inverse=True);w=w.ravel()[F]
    fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);ar=np.linalg.norm(fn,axis=1);ok=ar>1e-13;F=F[ok];w=w[ok];fn=fn[ok];ar=ar[ok];un=fn/ar[:,None]
    C=len(F)*3;cw=w.ravel();cf=np.repeat(np.arange(len(F)),3);o=np.argsort(cw,kind='stable');st=np.searchsorted(cw[o],np.arange(cw.max()+2));cos=np.cos(np.radians(ang));N=_cn(cw,cf,o,st,un,fn,cos);PP=P[F].reshape(-1,3)
    q=np.round(np.hstack([PP*20000,N*200])).astype(np.int64);_,i,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);return PP[i],N[i],inv.ravel().reshape(-1,3)
@njit(cache=True)
def _cn(cw,cf,o,st,un,fn,cos):
    N=np.zeros((len(cw),3))
    for c in range(len(cw)):
        w=cw[c];f=cf[c];a=np.zeros(3)
        for k in range(st[w],st[w+1]):
            g=cf[o[k]]
            if un[g,0]*un[f,0]+un[g,1]*un[f,1]+un[g,2]*un[f,2]>cos:a+=fn[g]
        l=np.sqrt((a*a).sum());N[c]=a/l if l>0 else un[f]
    return N
def gridF(n,m,wrap=False):
    F=[];mm=m if wrap else m-1
    i,j=np.meshgrid(np.arange(n-1),np.arange(mm),indexing='ij');i=i.ravel();j=j.ravel();a=i*m+j;b=i*m+(j+1)%m;c=(i+1)*m+(j+1)%m;d=(i+1)*m+j;return np.vstack([np.stack([a,b,c],1),np.stack([a,c,d],1)])
def revolve(prof,n=64,axis=2): # prof [(r,h)] around local z
    p=np.array(prof,float);t=np.arange(n)/n*2*np.pi;P=np.stack([np.outer(p[:,0],np.cos(t)),np.outer(p[:,0],np.sin(t)),np.repeat(p[:,1:2],n,1)],-1).reshape(-1,3);return P,gridF(len(p),n,True)
def tube(path,rad,n=10,closed=False,flat=1.,up=(0,1,0)):
    p=np.array(path,float);m=len(p);T=np.roll(p,-1,0)-np.roll(p,1,0) if closed else np.gradient(p,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];B=np.cross(T,up);B/=np.maximum(np.linalg.norm(B,axis=1),1e-6)[:,None];N=np.cross(B,T);r=np.broadcast_to(rad,(m,));t=np.arange(n)/n*2*np.pi
    P=(p[:,None]+r[:,None,None]*(np.cos(t)[None,:,None]*B[:,None]+flat*np.sin(t)[None,:,None]*N[:,None])).reshape(-1,3);F=gridF(m,n,True)
    if closed:
        a=(m-1)*n+np.arange(n);b=(m-1)*n+(np.arange(n)+1)%n;c=(np.arange(n)+1)%n;d=np.arange(n);F=np.vstack([F,np.stack([a,b,c],1),np.stack([a,c,d],1)])
    return P,F
def orient(P,F,c): # make faces point away from c (convexish parts)
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);m=P[F].mean(1)-np.asarray(c)
    return F if (n*m).sum()>0 else F[:,::-1]
def box(c,s,r=.01,n=3): # rounded box
    c=np.array(c,float);s=np.array(s,float)/2;r=min(r,s.min()*.98);u=np.linspace(-1,1,2*n+2);P=[];F=[];o=0
    for ax in range(3):
        for sg in(-1,1):
            a,b=np.meshgrid(u,u,indexing='ij');q=np.zeros(a.shape+(3,));q[...,ax]=sg;q[...,(ax+1)%3]=a;q[...,(ax+2)%3]=b;q=q.reshape(-1,3)
            k=np.sign(q)*np.minimum(np.abs(q),1);inner=np.where(np.abs(q)>=.999,np.sign(q),0)*0
            g=np.sign(q)*(s-r);w=np.array(q);core=np.clip(q*1.0001,-1,1)
            half=n;idx=lambda v:np.clip((np.abs(v)*(2*n+1)-1)/(2*n),0,1)
            d=np.sign(q)*np.stack([idx(q[:,i]) for i in range(3)],1);d/=np.linalg.norm(d,axis=1)[:,None];P.append(c+g+d*r);f=gridF(2*n+2,2*n+2);F.append((f if sg>0 else f[:,::-1])+o);o+=len(q)
    P=np.vstack(P);F=np.vstack(F);return P,orient(P,F,c)

@njit(cache=True,parallel=True)
def _sg(px,py,q):
    o=np.empty(len(px))
    for i in prange(len(px)):
        d=1e9;x=px[i];y=py[i];sg=0.
        for k in range(1,len(q)):
            ax=q[k-1,0];ay=q[k-1,1];ex=q[k,0]-ax;ey=q[k,1]-ay;l=ex*ex+ey*ey+1e-18;t0=((x-ax)*ex+(y-ay)*ey)/l;t=min(1.,max(0.,t0));dx=ax+ex*t-x;dy=ay+ey*t-y;e=dx*dx+dy*dy
            if e<d:
                d=e;sg=1. if ex*(y-ay)-ey*(x-ax)>0 else -1.
                if (k==1 and t0<0) or (k==len(q)-1 and t0>1): sg=2.
        o[i]=np.sqrt(d)*(abs(sg) if sg==2. else sg)
    return o
def sgl(x,y,q):return _sg(np.asarray(x,float),np.asarray(y,float),np.asarray(q,float))
