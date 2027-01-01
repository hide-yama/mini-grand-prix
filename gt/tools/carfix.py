import os
# small repairs on finished car files (both sizes): python3 carfix.py <file id> ...
import sys,gzip,json,struct,numpy as np
from body import cut,rpoly,sdp
D='/root/gt/public/assets/cars/';VT=np.dtype([('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('x','u1')])
def load(n):
    b=gzip.open(D+n+'.bin.gz').read();L=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+L]);o=4+L;R=[]
    for p in h['parts']:
        a=np.frombuffer(b,VT,p['v'],o).copy();o+=p['v']*12;i=np.frombuffer(b,'<u4',p['i'],o).reshape(-1,3).copy();o+=p['i']*4;u=None
        if p.get('uv'):u=b[o:o+p['v']*8];o+=p['v']*8
        R.append([p,a,i,u])
    return h,R
def save(n,h,R):
    out=[]
    for p,a,i,u in R:
        if u is None:k,iv=np.unique(i,return_inverse=True);a=a[k];i=iv.reshape(-1,3)
        p['v']=len(a);p['i']=int(i.size);out+=[a.tobytes(),i.astype('<u4').tobytes()]
        if u:out.append(u)
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*((-len(j))%4);open(D+n+'.bin.gz','wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+b''.join(out),9))
def mid(h,n):
    for k,m in enumerate(h['mats']):
        if m['n'].split('.')[0]==n:return k
    return -1
def geo(r):p,a,i,_=r;P=a['p']*p['s'];return P,i,P[i].mean(1),a['m'][i[:,0]]
def drop(h,R,fn):
    for r in R:
        if r[0]['n'] in('CarBody','Win'):P,i,c,m=geo(r);k=fn(c,m);r[2]=i[~k];print('drop',r[0]['n'],k.sum())
def fiat500(h,R):
    ids=[mid(h,q) for q in('LED','Lens','Reflector','Chrome','Gloss_Black')];drop(h,R,lambda c,m:np.isin(m,ids)&(c[:,0]>1.25)&(c[:,0]<1.52)&(c[:,1]>.78)&(np.abs(c[:,2])>.38)&(np.abs(c[:,2])<.68))
def carry(h,R):
    # the round side window becomes the real one: upright, with a slanted front edge
    # new vertices keep position, colour and shading interpolated from the triangle they sit on
    G=mid(h,'Glass');PB=mid(h,'Paint_Body');GB=mid(h,'Gloss_Black');Q=rpoly([(.330,1.205),(.330,1.690),(1.150,1.690),(1.470,1.205)],[.05,.05,.07,.05])
    f=lambda P:sdp(P[:,0],P[:,1],Q);body=next(r for r in R if r[0]['n']=='CarBody');win=next((r for r in R if r[0]['n']=='Win'),None);src=[];ks=[]
    for r in R:
        if r[0]['n'] not in('CarBody','Win'):continue
        P,i,c,m=geo(r);n=np.cross(P[i[:,1]]-P[i[:,0]],P[i[:,2]]-P[i[:,0]]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
        near=(np.abs(c[:,2])>.60)&(np.abs(n[:,2])>.55)&(f(c)<.09)&(c[:,0]>.27)&(n[:,2]*c[:,2]>0);k=near&np.isin(m,[G,PB]);bl=(np.abs(c[:,2])>.60)&(f(c)<.10)&(c[:,1]>1.17)&np.isin(m,[GB,mid(h,'Plastic_Black'),mid(h,'WheelWell')])&(c[:,0]<1.2)&(np.abs(c[:,2])<.80);
        src.append((P,i[k].astype(np.int64),r[1]));r[2]=i[~(k|bl)];print('carry side',k.sum(),'black',bl.sum())
    for P,i,a in src:
        if not len(i):continue
        N=a['n']/127.
        # weld nothing: cut each triangle soup, carry normals through a lookup on the nearest corner
        from scipy.spatial import cKDTree
        P2,F2,_=cut(P,i,f);P2,F2,_=cut(P2,F2,lambda q:f(q)-.016);t=cKDTree(P[np.unique(i)]);w=np.unique(i)[t.query(P2)[1]];c=f(P2[F2].mean(1));lab=np.where(c<0,G,np.where(c<.016,GB,PB))
        for L in(G,GB,PB):
            q=F2[lab==L]
            if not len(q):continue
            u,iv=np.unique(q,return_inverse=True);tgt=win if (L==G and win is not None) else body;s=tgt[0]['s'];b=np.zeros(len(u),VT);b['p']=np.clip(np.round(P2[u]/s),-32767,32767);b['m']=L;b['a']=np.maximum(a['a'][w[u]],150);b['n']=a['n'][w[u]];tgt[2]=np.vstack([tgt[2],iv.reshape(-1,3)+len(tgt[1])]);tgt[1]=np.concatenate([tgt[1],b])
def beat(h,R):
    # the inner fender is taller than the low bonnet: pull it in so that it stays under the paint
    r=next(r for r in R if r[0]['n']=='CarBody');p,a,i,_=r;P=a['p']*p['s'];W=(a['m']==mid(h,'WheelWell'))
    for x in(1.14,):
        dx=P[:,0]-x;dy=P[:,1]-.28;d=np.hypot(dx,dy);k=W&(d>.29)&(d<.45)&(np.abs(P[:,2])>.3);q=np.minimum(1,.292/np.maximum(d,1e-6));P[k,0]=x+dx[k]*q[k];P[k,1]=.28+dy[k]*q[k];print('liner',k.sum())
    a['p']=np.round(P/p['s'])
    # and a wing in body colour closes the gap between the wheel arch and the bonnet
    t=np.radians(np.linspace(8,158,46));Z=[(.44,-.030),(.50,-.008),(.56,.002),(.62,.004),(.665,-.001),(.685,-.010),(.690,-.022)];V=[];Nn=[];F=[];o=len(a)
    for sg in(1,-1):
        b=len(V)
        for z,e in Z:
            for q in t:
                rr=.338+e-.02*np.cos(q)**4*0;V.append((1.14+rr*np.cos(q),.28+rr*np.sin(q),sg*z));k=max(0,(z-.60)/.09);n=np.array([np.cos(q),np.sin(q),0])*(1-k)+np.array([0,0,sg*k]);Nn.append(n/np.linalg.norm(n))
        m=len(t)
        for u in range(len(Z)-1):
            for w in range(m-1):
                c=[b+u*m+w,b+u*m+w+1,b+(u+1)*m+w+1,b+(u+1)*m+w];F+=[(c[0],c[1],c[2]),(c[0],c[2],c[3])] if sg>0 else [(c[0],c[2],c[1]),(c[0],c[3],c[2])]
    b=np.zeros(len(V),VT);b['p']=np.round(np.array(V)/p['s']);b['m']=mid(h,'Paint_Body');b['a']=235;b['n']=np.round(np.array(Nn)*127);r[1]=np.concatenate([a,b]);r[2]=np.vstack([i.astype(np.int64),np.array(F)+o])
def drop(r,k):
    # leave out the triangles whose centre is in k(centres, material)
    P=r[1]['p']*r[0]['s'];t=r[2].reshape(-1,3);r[2]=t[~k(P[t].mean(1),r[1]['m'][t[:,0]])]
def beatwheel(h,R):
    # the model's own steering wheel sits in the driver's face: the cockpit draws the real one
    r=next(r for r in R if r[0]['n']=='CarBody');L=mid(h,'Leather');n=len(r[2].reshape(-1,3));drop(r,lambda c,m:(m==L)&(c[:,2]>.05)&(c[:,2]<.49)&(c[:,0]>.10)&(c[:,0]<.30)&(c[:,1]>.66));print('wheel',n-len(r[2]))
def rover(h,R):
    r=next(r for r in R if r[0]['n']=='CarBody');a=r[1];S=mid(h,'Stripe_White');B=mid(h,'Paint_Body');P=a['p']*r[0]['s'];t=r[2].reshape(-1,3).copy()
    # one bonnet stripe was mirrored without turning it round, and both lie too close to the paint
    k=(a['m']==S)&(P[:,2]>0)
    top=lambda q:a['n'][q&(P[:,0]<1.2),1].mean()
    if top(k)>0:k=(a['m']==S)&(P[:,2]<0)
    print('stripe',k.sum(),a['n'][k,1].mean());a['n'][k]=-a['n'][k];f=k[t[:,0]];g=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);bad=f&((g*a['n'][t[:,0]]).sum(1)<0);t[bad]=t[bad][:,::-1];r[2]=t
    k=a['m']==S;N=a['n'][k]/127.;P[k]+=np.where(N[:,1:2]>-.2,1,0)*N*.005;a['a'][k&(P[:,1]>.80)]=245;a['p']=np.round(P/r[0]['s'])
    # a lid in body colour closed the cabin at window height: from the driver's seat it hid the dashboard
    n=len(r[2]);drop(r,lambda c,m:(m==B)&(c[:,1]>.86)&(c[:,1]<.93)&(c[:,0]<.635)&(c[:,0]>-1.1)&(np.abs(c[:,2])<.50));print('lid',n-len(r[2]))
def rover2(h,R):
    r=next(r for r in R if r[0]['n']=='CarBody');a=r[1];S=mid(h,'Stripe_White');t=r[2].reshape(-1,3).copy();P=a['p']*r[0]['s']
    # stripes: every face looks away from the middle of the engine bay
    k=a['m']==S;N=a['n']/127.;out=P-np.array([.9,.35,0]);out[:,2]=0;w=k&((N*out).sum(1)<0);a['n'][w]=-a['n'][w];f=k[t[:,0]];g=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);b=f&((g*out[t[:,0]]).sum(1)<0);t[b]=t[b][:,::-1];a['a'][k]=np.maximum(a['a'][k],225)
    B=mid(h,'Paint_Body');C=P[t].mean(1);g=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);fl=np.abs(g[:,1])>.95*np.linalg.norm(g,axis=1);t=t[~((a['m'][t[:,0]]==B)&fl&(C[:,1]>.86)&(C[:,1]<.93)&(C[:,0]<.62)&(C[:,0]>-1.25)&(np.abs(C[:,2])<.62))];r[2]=t
    if r[0]['v']<60000:return
    # rubber seal with a chrome insert round the windscreen: covers the ragged edge left by the cut
    zz,y0,y1,rd=.517,.912,1.280,.045;Q=[]
    for cz,cy,a0 in((zz-rd,y1-rd,0),(-zz+rd,y1-rd,90),(-zz+rd,y0+rd,180),(zz-rd,y0+rd,270)):
        for q in np.radians(np.linspace(a0,a0+90,9)):Q.append((cz+rd*np.cos(q),cy+rd*np.sin(q),np.cos(q),np.sin(q)))
    L=[]
    for i,q in enumerate(Q):
        n=Q[(i+1)%len(Q)];d=np.hypot(n[0]-q[0],n[1]-q[1]);m=max(1,int(d/.04))
        for j in range(m):u=j/m;L.append([q[e]*(1-u)+n[e]*u for e in range(4)])
    X=lambda z,y:(.655-(y-.9)*.87)-(z/.52)**2*(.033+.02*max(0,(y-.9)/.35));nrm=np.array([.72,.69,0]);V=[];NN=[];M=[];F=[];o=len(a);pr=[(-.019,.001),(-.013,.007),(-.004,.008),(-.004,.0095),(.004,.0095),(.004,.008),(.013,.007),(.021,.000)]
    for sd in(1,-1):
      for lo,hi,mt in((0,3,'Plastic_Black'),(3,5,'Chrome'),(5,8,'Plastic_Black')) if sd>0 else ((0,8,'Plastic_Black'),):
        b=o+len(V);c=hi-lo
        for z,y,ez,ey in L:
            for e,u in pr[lo:hi]:
                Z=z+ez*e;Y=y+ey*e*.72;V.append(np.array([X(Z,Y),Y,Z])+nrm*(u if sd>0 else -.006));NN.append(nrm*sd);M.append(mt)
        for i in range(len(L)):
            for j in range(c-1):
                q=[b+i*c+j,b+i*c+j+1,b+(i+1)%len(L)*c+j+1,b+(i+1)%len(L)*c+j];F+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
    V=np.array(V);F=np.array(F);g=np.cross(V[F[:,1]-o]-V[F[:,0]-o],V[F[:,2]-o]-V[F[:,0]-o]);w=(g*np.array(NN)[F[:,0]-o]).sum(1)<0;F[w]=F[w][:,::-1]
    b=np.zeros(len(V),VT);b['p']=np.round(V/r[0]['s']);b['m']=[mid(h,x) for x in M];b['a']=240;b['n']=np.round(np.array(NN)*127);r[1]=np.concatenate([a,b]);r[2]=np.vstack([t.astype(np.int64),F])
def beatlamp(h,R):
    # bits of the indicator colour round the headlamp are paint, and a skin just under the bonnet closes the hole behind the lamp
    from scipy.interpolate import RBFInterpolator
    r=next(r for r in R if r[0]['n']=='CarBody');a=r[1];t=r[2].reshape(-1,3);P=a['p']*r[0]['s'];A=mid(h,'Amber');B=mid(h,'Paint_Body');C=P[t].mean(1);k=(a['m'][t[:,0]]==A)&(C[:,0]>1.2)&(C[:,1]>.497);u=np.unique(t[k]);print('amber',len(u));a['m'][u]=B
    q=(a['m']==B)&(P[:,0]>1.0)&(P[:,0]<1.56)&(np.abs(P[:,2])<.70)&(a['n'][:,1]>60)&(P[:,1]>.45);X=P[q];X=X[::max(1,len(X)//900)];Y=X[:,[0,2]].copy();Y[:,1]=np.abs(Y[:,1]);Y,i=np.unique(Y.round(3),axis=0,return_index=True);f=RBFInterpolator(Y,X[i,1],smoothing=.02,kernel='thin_plate_spline')
    nx,nz=22,20;xs=np.linspace(1.16,1.47,nx);zs=np.linspace(.34,.665,nz);G=np.array([(x,z) for x in xs for z in zs]);H=f(G)-.0045;e=.004;gx=(f(G+[e,0])-f(G-[e,0]))/2/e;gz=(f(G+[0,e])-f(G-[0,e]))/2/e;V=[];N=[];F=[]
    for sg in(1,-1):
        b=len(a)+len(V)
        for (x,z),y,p,q in zip(G,H,gx,gz):n=np.array([-p,1,-q*sg]);V.append((x,y,z*sg));N.append(n/np.linalg.norm(n))
        for i in range(nx-1):
            for j in range(nz-1):
                c=[b+i*nz+j,b+i*nz+j+1,b+(i+1)*nz+j+1,b+(i+1)*nz+j];F+=[(c[0],c[1],c[2]),(c[0],c[2],c[3])] if sg>0 else [(c[0],c[2],c[1]),(c[0],c[3],c[2])]
    b=np.zeros(len(V),VT);b['p']=np.round(np.array(V)/r[0]['s']);b['m']=B;b['a']=240;b['n']=np.round(np.array(N)*127);r[1]=np.concatenate([a,b]);r[2]=np.vstack([t.astype(np.int64),np.array(F)])
def mace(h,R):
    # the upper lip of the black bar on the tailgate is a tangle of tiny facets: give it the normal of the surface it lies on
    r=next(r for r in R if r[0]['n']=='CarBody');a=r[1];P=a['p']*r[0]['s'];k=(a['m']==mid(h,'Gloss_Black'))&(P[:,0]<-1.8)&(P[:,1]>.886)&(P[:,1]<.958)&(np.abs(P[:,2])<.55);z=P[k,2]*.35;n=np.stack([-.87+0*z,.45+0*z,z],1);a['n'][k]=np.round(n/np.linalg.norm(n,axis=1)[:,None]*127);a['a'][k]=np.maximum(a['a'][k],190);print('lip',k.sum())
if __name__=='__main__':
    for n in sys.argv[1:]:h,R=load(n);globals()[os.environ.get('FIX') or n.replace('_p','')](h,R);save(n,h,R)
