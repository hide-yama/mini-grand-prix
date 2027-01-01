# Adds corners to a finished course: parts of the old centre line (tools/base/<id>.json) are replaced by polygons with rounded corners,
# the rest stays where it was. Everything the scenery code knows by its old sample number is carried over by the returned map
import numpy as np,json,os
from scipy.ndimage import gaussian_filter1d
D=os.path.dirname(os.path.abspath(__file__))
def fillet(V):
    """V: [(x,z,R)], first and last are plain points. Returns points about 1 m apart, warnings"""
    v=np.array([a[:2] for a in V],float);out=[v[0]];w=[];prev=0.
    for i in range(1,len(V)-1):
        a,b,c=v[i-1],v[i],v[i+1];la=np.hypot(*(a-b));lc=np.hypot(*(c-b));u=(a-b)/la;q=(c-b)/lc;al=np.arccos(np.clip(u@q,-1,1))
        if np.pi-al<.02: prev=0.;out.append(b);continue
        R=V[i][2];t=R/np.tan(al/2);room=la-prev
        if t>room or t>lc: w.append((i,V[i][:2],round(t-min(room,lc))));t=min(t,room,lc*.98);R=t*np.tan(al/2)
        m=u+q;m/=np.hypot(*m);C=b+m*np.hypot(R,t);p=b+u*t;e=b+q*t;a0=np.arctan2(*(p-C)[::-1]);a1=np.arctan2(*(e-C)[::-1]);d=(a1-a0+np.pi)%(2*np.pi)-np.pi
        for x in a0+np.linspace(0,d,max(int(R*abs(d)),2)):out.append(C+R*np.array([np.cos(x),np.sin(x)]))
        prev=t
    out.append(v[-1]);P=np.array(out);s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];k=max(int(round(s[-1])),2);t=np.linspace(0,s[-1],k+1);return np.stack([np.interp(t,s,P[:,j]) for j in(0,1)],1),w
def build(NM,bends,E,narrow,rad=45,verbose=1):
    B=json.load(open(f'{D}/base/{NM}.json'));R0=np.array(B['p']).reshape(-1,3);M0=len(R0);ds0=B['L']/B['M'];P=[];KO=[0];KN=[0.];s=0.;new=[];i=0
    for a,b,V in sorted(bends)+[(M0,M0,None)]:
        if V:
            def at(v):
                if len(v)<4:return v
                i0=int(np.floor(v[0]));u=v[0]-i0;A_=R0[i0%M0];B_=R0[(i0+1)%M0];t_=R0[(i0+4)%M0]-R0[(i0-4)%M0];t_/=np.hypot(t_[0],t_[1]);c=A_*(1-u)+B_*u;return (c[0]-t_[1]*v[1],c[1]+t_[0]*v[1],v[2])
            V=[at(v) for v in V]
        seg=R0[i:a];P.append(seg);new+=[0]*len(seg);s+=(a-i)*ds0
        if V is None:break
        KO.append(a);KN.append(s);g=12;p=lambda q:tuple(R0[q%M0][:2])
        q,w=fillet([(*p(a-g),0),(*p(a),rad),*V,(*p(b),rad),(*p(b+g),0)]);
        if w and verbose:print('tight fit',NM,(a,b),w)
        ia=int(np.argmin(np.hypot(*(q[:60]-R0[a%M0][:2]).T)));ib=len(q)-60+int(np.argmin(np.hypot(*(q[-60:]-R0[b%M0][:2]).T)));q=q[ia:ib]
        l=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];y=np.interp(l/l[-1],np.linspace(0,1,b-a+1),np.r_[R0,R0][a:b+1,2]);P.append(np.c_[q,y]);new+=[1]*len(q);s+=l[-1]+1;KO.append(b);KN.append(s);i=b
    KO.append(M0);KN.append(s);P=np.vstack(P);new=np.array(new,float);ds=np.hypot(*(np.roll(P,-1,0)-P)[:,:2].T);S=np.r_[0,np.cumsum(ds)];L=S[-1];M=int(round(L/2));sa=np.arange(M)*L/M;PP=np.vstack([P,P[:1]])
    R=np.stack([np.interp(sa,S,PP[:,k]) for k in range(3)],1);w=np.interp(sa,S,np.r_[new,new[:1]]);w=np.clip(gaussian_filter1d((gaussian_filter1d(w,6,mode='wrap')>.02).astype(float),4,mode='wrap'),0,1)[:,None]
    G=np.stack([gaussian_filter1d(R[:,0],3,mode='wrap'),gaussian_filter1d(R[:,1],3,mode='wrap'),gaussian_filter1d(R[:,2],8,mode='wrap')],1);R=R*(1-w)+G*w
    KN=np.array(KN)*M/KN[-1];o=np.ones(M0)
    for a,b in narrow:
        for q in range(a,b):o[q%M0]=0
    e=np.interp(np.arange(M),KN,KO);Ea=o[np.clip(e.astype(int),0,M0-1)]
    Ea=-np.array([(-Ea[np.arange(k-16,k+17)%M]).max() for k in range(M)]);Ea=E*gaussian_filter1d(Ea,7,mode='wrap')
    keep=[0]+[q for q in range(1,len(KO)) if KO[q]>KO[q-1]];return R,float(L),M,[[int(KO[q]) for q in keep],[round(float(KN[q]),3) for q in keep]],Ea,B
def zig(a,b,n,A,R,side=1,ends=.5):
    """n corners between old samples a and b: points left and right of the old line in turn (A metres, R radius). -> one entry for `bends`"""
    return (a,b,[(a+(b-a)*(q+ends)/(n-1+2*ends),A*side*(-1)**q,R,'i') for q in range(n)])
def stats(R):
    x,z,y=R.T;M=len(x);T=np.stack([np.roll(x,-1)-np.roll(x,1),np.roll(z,-1)-np.roll(z,1)]);h=np.unwrap(np.arctan2(T[1],T[0]));k=np.roll(h,-1)-np.roll(h,1);k=((k+np.pi)%(2*np.pi)-np.pi)/4;c=[];i=0
    while i<M:
        if abs(k[i])>1/80:
            j=i
            while j<M and abs(k[j])>1/80 and k[j]*k[i]>0:j+=1
            if (j-i)*2>12 and abs(k[i:j].sum()*2)>.35:c.append((i,j,1/abs(k[i:j]).max()))
            i=j
        else:i+=1
    g=[c[(q+1)%len(c)][0]-c[q][1]+(M if q==len(c)-1 else 0) for q in range(len(c))] if c else [0]
    from scipy.spatial import cKDTree
    t=cKDTree(np.c_[x,z]);mn=(1e9,0,0)
    for i in range(0,M,2):
        for j in t.query_ball_point((x[i],z[i]),40):
            if min(abs(i-j),M-abs(i-j))>60 and abs(y[i]-y[j])<5:mn=min(mn,(round(float(np.hypot(x[i]-x[j],z[i]-z[j])),1),round(x[i]),round(z[i])))
    return k,c,dict(km=round(M*2/1000,2),corners=len(c),per_km=round(len(c)/M*500,1),medR=round(float(np.median([q[2] for q in c])),0) if c else 0,minR=round(1/abs(k).max(),1),grade=round(float(abs(np.roll(y,-1)-np.roll(y,1)).max()/4),3),gaps=[2*q for q in sorted(g)[-4:]],self=mn)
def plan(NM,bends,E=2.2,narrow=[],view=None,px=1400):
    """picture for planning: old road with its numbers (grey), new road coloured by bend, everything that stands there"""
    import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as p
    R,L,M,MP,Ea,B=build(NM,bends,E,narrow);R0=np.array(B['p']).reshape(-1,3);k,c,st=stats(R);print(NM,st)
    f=f'/tmp/cz/occ_{NM}.bin';x0,x1=R0[:,0].min()-90,R0[:,0].max()+90;z0,z1=R0[:,1].min()-90,R0[:,1].max()+90
    if view:x0,x1,z0,z1=view
    W=px/100;fig=p.figure(figsize=(W,W*(z1-z0)/(x1-x0)));ax=p.axes([0,0,1,1])
    if os.path.exists(f):
        O=np.unpackbits(np.fromfile(f,np.uint8),bitorder='little').reshape(2000,2000);ax.imshow(1-O*.38,extent=(-1000,1000,1000,-1000),cmap='gray',vmin=0,vmax=1,interpolation='nearest')
    ax.plot(*np.vstack([R0,R0[:1]])[:,:2].T,color='#39f',lw=1);s=(st['km']*0+1)
    ax.scatter(R[:,0],R[:,1],c=np.abs(k),s=9,cmap='turbo',vmin=0,vmax=.035)
    for i in range(0,len(R0),25):
        if x0<R0[i,0]<x1 and z0<R0[i,1]<z1:ax.text(R0[i,0],R0[i,1],str(i),fontsize=6.5,color='#00a')
    ax.set_xlim(x0,x1);ax.set_ylim(z1,z0);ax.set_xticks(np.arange(x0//50*50,x1,50));ax.set_yticks(np.arange(z0//50*50,z1,50));ax.grid(lw=.3,color='#a55')
    for v in np.arange(x0//100*100+100,x1,100):ax.text(v,z0+12,int(v),fontsize=8,color='r')
    for v in np.arange(z0//100*100+100,z1,100):ax.text(x0+5,v,int(v),fontsize=8,color='r')
    p.savefig(f'/tmp/cz/plan_{NM}.png',dpi=100);p.close()
if __name__=='__main__':
    import sys,importlib
    for n in sys.argv[1:]:
        C=importlib.import_module('stage_'+n);plan(n,getattr(C,'bends',None) or [],getattr(C,'E',2.2),getattr(C,'narrow',[]))
