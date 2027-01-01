import numpy as np, json, sys
from numba import njit, prange
from scipy.interpolate import splprep, splev, CubicSpline
from scipy.ndimage import gaussian_filter, zoom, map_coordinates, gaussian_filter1d, distance_transform_edt
W=4096.; N=1024; C=W/N
rng=np.random.default_rng(7)
@njit(cache=True)
def h2(ix,iy,s):
    n=(ix*374761393+iy*668265263+s*1274126177)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffffff)/16777215.0
@njit(cache=True,parallel=True)
def noise(X,Y,s):
    o=np.empty(X.shape)
    for j in prange(X.shape[0]):
        for i in range(X.shape[1]):
            x=X[j,i];y=Y[j,i];ix=int(np.floor(x));iy=int(np.floor(y));fx=x-ix;fy=y-iy
            u=fx*fx*fx*(fx*(fx*6-15)+10);v=fy*fy*fy*(fy*(fy*6-15)+10)
            a=h2(ix,iy,s);b=h2(ix+1,iy,s);c=h2(ix,iy+1,s);d=h2(ix+1,iy+1,s)
            o[j,i]=(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1
    return o
def fbm(X,Y,f,o,s,g=.5):
    r=0;a=1.;t=0
    for k in range(o):
        r=r+a*noise(X*f+k*17.3,Y*f-k*9.1,s+k);t+=a;a*=g;f*=2.03
    return r/t
def ridge(X,Y,f,o,s):
    r=0;a=1.;t=0;w=1.
    for k in range(o):
        n=1-np.abs(noise(X*f+k*31.7,Y*f+k*7.7,s+k)); n=n*n*w; w=np.clip(n*1.6,0,1)
        r=r+a*n;t+=a;a*=.5;f*=2.05
    return r/t
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
@njit(cache=True)
def erode(h,drops,seed,wet):
    np.random.seed(seed);n=h.shape[0]
    for d in range(drops):
        x=np.random.random()*(n-3)+1;y=np.random.random()*(n-3)+1
        if h[int(y),int(x)]<-2: continue
        dx=0.;dy=0.;v=1.;w=1.;s=0.
        for it in range(70):
            ix=int(x);iy=int(y);u=x-ix;t=y-iy
            a=h[iy,ix];b=h[iy,ix+1];c=h[iy+1,ix];e=h[iy+1,ix+1]
            gx=(b-a)*(1-t)+(e-c)*t;gy=(c-a)*(1-u)+(e-b)*u
            hh=a*(1-u)*(1-t)+b*u*(1-t)+c*(1-u)*t+e*u*t
            dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;l=np.sqrt(dx*dx+dy*dy)
            if l<1e-6: break
            dx/=l;dy/=l;nx=x+dx;ny=y+dy
            if nx<1 or ny<1 or nx>=n-2 or ny>=n-2: break
            jx=int(nx);jy=int(ny);p=nx-jx;q=ny-jy
            h2_=h[jy,jx]*(1-p)*(1-q)+h[jy,jx+1]*p*(1-q)+h[jy+1,jx]*(1-p)*q+h[jy+1,jx+1]*p*q
            dh=h2_-hh
            cap=max(-dh,.02)*v*w*4.
            wet[iy,ix]+=w
            if s>cap or dh>0:
                am=min(dh,s) if dh>0 else (s-cap)*.25
                s-=am
                h[iy,ix]+=am*(1-u)*(1-t);h[iy,ix+1]+=am*u*(1-t);h[iy+1,ix]+=am*(1-u)*t;h[iy+1,ix+1]+=am*u*t
            else:
                am=min((cap-s)*.28,-dh)
                s+=am
                for oy in range(-2,3):
                    for ox in range(-2,3):
                        k=np.exp(-(ox*ox+oy*oy)*.5)/6.17
                        yy=iy+oy;xx=ix+ox
                        if yy>=0 and xx>=0 and yy<n and xx<n: h[yy,xx]-=am*k
            v=np.sqrt(max(v*v-dh*.6,.05));w*=.985
            x=nx;y=ny
            if hh<-3: break
@njit(cache=True)
def thermal(h,it,tal):
    n=h.shape[0]
    for k in range(it):
        for y in range(1,n-1):
            for x in range(1,n-1):
                for oy,ox in ((0,1),(1,0),(0,-1),(-1,0)):
                    d=h[y,x]-h[y+oy,x+ox]
                    if d>tal:
                        m=(d-tal)*.22;h[y,x]-=m;h[y+oy,x+ox]+=m
g=(np.arange(N)+.5)*C-W/2
X,Z=np.meshgrid(g,g)
import importlib,os
from scipy.spatial import cKDTree
NM=sys.argv[1];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));CF=importlib.import_module('stage_'+NM);P=CF.P;E=getattr(CF,'E',0.);rng=np.random.default_rng(getattr(CF,'seed',7))
os.makedirs(f'../work/{NM}',exist_ok=True);os.makedirs(f'../public/assets/{NM}',exist_ok=True)
def rivers(h,X,Z,C,rough=0):
    # valleys with a bed height along a polyline: pts (x,z,bed), half width, side slope
    for pts,w,sl in CF.rivers:
        p=np.array(pts,float);n=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))];t=np.arange(0,n[-1],4.);q=np.stack([np.interp(t,n,p[:,k]) for k in range(3)],1)
        q[:,:2]=gaussian_filter1d(q[:,:2],8,axis=0,mode='nearest')
        d,i=cKDTree(q[:,:2]).query(np.stack([X.ravel(),Z.ravel()],1),workers=-1);d=d.reshape(X.shape);b=q[i,2].reshape(X.shape)
        d=d+w*.5*fbm(X,Z,1/70,3,91)+rough*2.5*fbm(X,Z,1/16,3,92)
        v=b+np.clip(d-w,0,None)*sl*(1+rough*.35*fbm(X,Z,1/40,3,93))+np.clip(d/w,0,1)**2*1.2
        k=6.;m=np.clip(.5+.5*(h-v)/k,0,1);h=h*(1-m)+v*m-k*m*(1-m)
    return h
# --- road ---------------------------------------------------------------
BEND=getattr(CF,'bends',None)
if BEND is None:
 P=np.array(P,float)
 pc=np.vstack([P,P[:1]])
 tck,u=splprep(pc.T,s=0,per=1)
 uu=np.linspace(0,1,40001);q=np.array(splev(uu,tck)).T
 ds=np.hypot(*np.diff(q[:,:2],axis=0).T);S=np.r_[0,np.cumsum(ds)];L=S[-1]
 M=int(round(L/2));L2=L
 sa=np.arange(M)*L/M
 R=np.stack([np.interp(sa,S,q[:,k]) for k in range(3)],1)
 R[:,2]=gaussian_filter1d(R[:,2],30,mode='wrap')
def circ(a,sg): return gaussian_filter1d(a,sg,mode='wrap')
if BEND is None:
 R[:,0]=circ(R[:,0],3);R[:,1]=circ(R[:,1],3)
 # gentle local undulation for life
 R[:,2]+=.5*np.sin(sa/L*2*np.pi*17)*smooth(0,1,np.abs(np.sin(sa/L*np.pi*3)))
if BEND is None and hasattr(CF,'yf'): R[:,2]=CF.yf(sa,R[:,2],smooth)
MAP=None;Ea=None
if BEND is not None:
    from bend import build
    R,L,M,MAP,Ea,B0=build(NM,BEND,E,getattr(CF,'narrow',[]));sa=np.arange(M)*L/M;J=lambda i:int(round(np.interp(i,MAP[0],MAP[1])))
else: Ea=np.full(M,E)
T=np.roll(R,-1,0)-np.roll(R,1,0);T/=np.linalg.norm(T[:,:2],axis=1)[:,None]
hd=np.unwrap(np.arctan2(T[:,1],T[:,0]));k=(np.roll(hd,-1)-np.roll(hd,1));k=(k+np.pi)%(2*np.pi)-np.pi;k/=2*L/M
print('len',L,'M',M,'minR',1/np.abs(k).max(),'grade',np.abs(T[:,2]).max())
seg=lambda pt: int(np.argmin(np.hypot(R[:,0]-pt[0],R[:,1]-pt[1])))
flags=np.zeros(M,np.uint8)
rg=lambda a:tuple(seg(q) for q in a)
br=rg(CF.bridge) if CF.bridge else None;tn=rg(CF.tunnel) if CF.tunnel else None;gp=[rg(g) for g in CF.gaps]
if br:flags[br[0]:br[1]]=1
for g in getattr(CF,'via',[]):
    a,b=rg(g)
    if a<b:flags[a:b]=1
    else:flags[a:]=1;flags[:b]=1
if tn:flags[tn[0]:tn[1]]=2
for a,b in gp:flags[a:b]=4
if MAP:
    f0=np.array(B0['flags'],np.uint8);flags=f0[np.clip(np.round(np.interp(np.arange(M),MAP[1],MAP[0])).astype(int),0,len(f0)-1)];jj=lambda p:p and tuple(J(i) for i in p)
    br=jj(B0['bridge']);tn=jj(B0['tunnel']);gp=[jj(g) for g in B0['gaps'] or []]
print('bridge',br,'tunnel',tn,'gaps',gp,[(R[a,2],R[b,2]) for a,b in gp])
# --- base terrain ---------------------------------------------------------
wx=X+120*fbm(X,Z,1/700,4,11);wz=Z+120*fbm(X,Z,1/700,4,23)
inl=CF.inland(X,Z,lambda f,o,sd:fbm(X,Z,f,o,sd))
h=CF.base(X,Z,inl,wx,wz,smooth,fbm,ridge)
def rdist(X,Z,sub=1):
    from scipy.spatial import cKDTree
    t=cKDTree(R[:,:2]);d,i=t.query(np.stack([X.ravel(),Z.ravel()],1),workers=-1)
    return np.maximum(d-Ea[i],0).reshape(X.shape),i.reshape(X.shape)
D,I=rdist(X,Z)
# soft guide so mountains agree with the road, but gorge & tunnel hill stay
fl=flags.astype(float)
# target height field smooth-blend of road heights
wgt=np.zeros_like(h);acc=np.zeros_like(h)
yy=((R[:,1]+W/2)/C).astype(int);xx=((R[:,0]+W/2)/C).astype(int)
ok=fl==0
np.add.at(wgt,(yy[ok],xx[ok]),1);np.add.at(acc,(yy[ok],xx[ok]),R[ok,2])
tot=np.zeros_like(h);tw=np.zeros_like(h)
for sg,a in ((8,1.),(20,.25),(45,.04)):
    w_=gaussian_filter(wgt,sg)*sg*2;t_=gaussian_filter(acc,sg)*sg*2;tot+=a*t_;tw+=a*w_
tgt=tot/np.maximum(tw,1e-9)
land=inl>-5
bl=np.exp(-(np.clip(D-10,0,None)/120)**1.4)
isn=fl[I]
bl=np.where((isn==1)|((isn==2)&(CF.hill[2]>80 if CF.hill else False)),bl*np.clip(D/200,0,1),bl)
FLT=getattr(CF,'flat',0)
if FLT:bl=np.where((isn==0),np.exp(-(np.clip(D-6,0,None)/16)**2),0.)
h=h*(1-bl)+(tgt+ (h-tgt)*.18 + (0 if FLT else 6)*fbm(X,Z,1/90,4,77))*bl
if not FLT:h=np.where(inl<0,np.minimum(h,inl*.1+1),h)
h=rivers(h,X,Z,C)
if tn:
    tm=R[(tn[0]+tn[1])//2];a,b,c_=CF.hill;h+=c_*np.exp(-(((X-tm[0])/a)**2+((Z-tm[1])/b)**2)**1.3)
wet=np.zeros_like(h)
hh=(h/C).copy()
if not FLT:erode(hh,700000,3,wet);thermal(hh,14,.72)
h=hh*C
np.savez(f'../work/{NM}/base.npz',h=h,wet=wet,D=D,I=I)
# --- upsample to 2 m, carve the road ----------------------------------------
N2=2048;C2=W/N2
g2=(np.arange(N2)+.5)*C2-W/2;X2,Z2=np.meshgrid(g2,g2)
co=np.stack([(Z2+W/2)/C-.5,(X2+W/2)/C-.5])
H=map_coordinates(h,co,order=3,mode='nearest');WE=map_coordinates(np.log1p(wet),co,order=1,mode='nearest')
gy,gx=np.gradient(H,C2);sl=np.hypot(gx,gy)
if not FLT:H+=smooth(.35,1.0,sl)*(ridge(X2,Z2,1/38,4,60)-.4)*7+ .8*fbm(X2,Z2,1/22,4,61)*smooth(0,6,H)
if CF.rivers:H=rivers(H,X2,Z2,C2,1.)
D2,I2=rdist(X2,Z2)
# signed lateral
dx=X2-R[I2,0];dz=Z2-R[I2,1];lat=-dx*T[I2,1]+dz*T[I2,0]
rh=R[I2,2]
# smooth road height lookup along s
along=dx*T[I2,0]+dz*T[I2,1];rh=rh+along*T[I2,2]
f=fl[I2]
fs=circ((fl==1).astype(float),2)[I2]
HW=5.
flat=1-smooth(HW+3.5,HW+20,D2)
# cut banks steeper than fills: use asymmetric width
cut=H>rh
wide=np.where(cut,HW+11,HW+24)
wide=np.where(np.abs(H-rh)>9,np.maximum(wide,HW+14),wide)
flat=1-smooth(HW+3.0,wide,D2)
carve=np.where(f==0,flat,0)
H0=H.copy()
H=H*(1-carve)+(rh-.55)*carve
# tunnel portals: keep hill but never let bridge ground poke through deck
H=np.where((f==1)&(D2<14),np.minimum(H,rh-3.5),H)
H=np.where((f==4)&(D2<12),np.minimum(H,rh-5),H)
pad=np.zeros_like(H)
for x_,z_,rr_,hh_,sf in CF.pads:
    if hh_ is None:
        Q_=np.array(B0['p']).reshape(-1,3) if MAP else R;hh_=Q_[int(np.argmin(np.hypot(Q_[:,0]-x_,Q_[:,1]-z_))),2]-.35
    q_=1-smooth(rr_,rr_+sf,np.hypot(X2-x_,Z2-z_)+2*fbm(X2,Z2,1/14,2,31));q_*=np.where((f==0)|(D2>14),1,0);q_=q_*(smooth(6,11,D2) if MAP else 1);H=H*(1-q_)+hh_*q_;pad=np.maximum(pad,1-smooth(rr_-1,rr_+3,np.hypot(X2-x_,Z2-z_)))
if hasattr(CF,'keep'): H=np.where((D2>8.6)|(f==1)|(f==4),np.minimum(H,CF.keep(X2,Z2)),H)
# where the road passes over itself the ground must stay below the lowest deck, not only below the nearest one
if (fl==1).any():
    for i_ in np.where(fl==1)[0]:
        r_=9.5+Ea[i_];x0=int((R[i_,0]-r_+W/2)/C2);x1=int((R[i_,0]+r_+W/2)/C2)+2;z0=int((R[i_,1]-r_+W/2)/C2);z1=int((R[i_,1]+r_+W/2)/C2)+2
        b_=H[z0:z1,x0:x1];m_=((X2[z0:z1,x0:x1]-R[i_,0])**2+(Z2[z0:z1,x0:x1]-R[i_,1])**2<r_*r_)&((f[z0:z1,x0:x1]!=0)|(D2[z0:z1,x0:x1]>12));b_[m_]=np.minimum(b_[m_],R[i_,2]-2.5)
# sea bed
np.savez(f'../work/{NM}/world.npz',H=H.astype(np.float32),WE=WE.astype(np.float32),D=D2.astype(np.float32),lat=lat.astype(np.float32),I=I2,R=R,T=T,k=k,flags=flags,L=L,sl=sl)
print('H',H.min(),H.max())

import gzip,struct,os
out=f'../public/assets/{NM}/'
def dump(name,a):
    open(out+name,'wb').write(gzip.compress(a.tobytes(),9));print(name,os.path.getsize(out+name)//1024,'KB')
H=np.clip(H,-60,700)
u=np.round((H+64)/800*65535).astype(np.uint16)
d=np.diff(u.astype(np.int32),axis=1,prepend=0).astype(np.uint16)
u=np.where(D2>160,u//4*4,u).astype(np.uint16);d=np.diff(u.astype(np.int32),axis=1,prepend=0).astype(np.uint16)
dump('height.bin.gz',np.stack([d&255,d>>8]).astype(np.uint8))
gy,gx=np.gradient(H,C2);sl=np.hypot(gx,gy)
dens=smooth(-.5,.05,fbm(X2,Z2,1/260,4,101)+.35*fbm(X2,Z2,1/60,3,102))
s_of=I2*2.0
plate=pad;dens=np.maximum(dens,getattr(CF,'dmin',0));dens*=1-pad
coastal=1-smooth(3,14,H);dens*=1-coastal
if hasattr(CF,'green'):dens=np.maximum(dens,CF.green(X2,Z2)*.8)*CF.green(X2,Z2)
dens*=1-smooth(1.0,1.5,sl)
LKM=CF.lakem(X2,Z2)&(H<CF.lake+1.6) if hasattr(CF,'lake') else np.zeros(H.shape,bool)
dens=np.where(LKM,0,dens)
dens*=smooth(7,16,D2)
dens*=smooth(0,1,H)
flow=np.clip((WE-2.2)/3,0,1)
occ=np.clip(.5+(gaussian_filter(H,1)-gaussian_filter(H,9))/14,0,1)
dist=np.clip(np.abs(lat)*0+D2,0,63.75)*4
q=lambda a:(np.clip(a,0,1)*255).astype(np.uint8)

dump('mask.bin.gz',np.stack([dist.astype(np.uint8)]+[np.where(D2>160,q(gaussian_filter(m_,2.))//12*12,q(gaussian_filter(m_,1.2))//4*4).astype(np.uint8) for m_ in (dens,flow,occ)]))
rr=np.random.default_rng(5)
inst=[]
def scat(sp,fn,maxd,mind=0):
    n=int(W/sp);a,b=np.meshgrid(np.arange(n),np.arange(n))
    x=((a+rr.random((n,n)))*sp-W/2).ravel();z=((b+rr.random((n,n)))*sp-W/2).ravel()
    i=np.clip(((x+W/2)/C2).astype(int),0,N2-1);j=np.clip(((z+W/2)/C2).astype(int),0,N2-1)
    m=(D2[j,i]<maxd)&(D2[j,i]>=mind);x=x[m];z=z[m];i=i[m];j=j[m]
    ty,sc,ti=fn(x,z,i,j);k_=ty<255
    inst.append(np.stack([x[k_],z[k_],ty[k_],sc[k_],rr.random(k_.sum()),ti[k_]],1))
def forest(x,z,i,j):
    r=rr.random(x.size);d=dens[j,i];n1=noise(x[None]/140,z[None]/140,201)[0];n2=noise(x[None]/37,z[None]/37,202)[0]
    ty=CF.species(n1,n2,H[j,i],rr.random(x.size),x,z)
    sc=.72+.5*rr.random(x.size)+.12*n2
    ty=np.where((r<d)&(H[j,i]>3.5),ty,255);return ty,sc,rr.random(x.size)
scat(4.4,forest,55);scat(6.2,forest,420,55);scat(12,forest,1500,420)
def bush(x,z,i,j):
    r=rr.random(x.size);dd=D2[j,i];e=smooth(6.5,9,dd)*(1-smooth(16,60,dd)*.8)
    n=smooth(-.5,.3,noise(x[None]/18,z[None]/18,301)[0])
    ok=(~LKM[j,i])&(r<e*n*((0 if hasattr(CF,'green') else .25)+.75*dens[j,i])*.9)&(H[j,i]>2.5)&(sl[j,i]<1.2)&(f[j,i]==0)&(plate[j,i]<.5)
    return np.where(ok,4+(rr.random(x.size)<.4),255).astype(float),.6+.7*rr.random(x.size),rr.random(x.size)
scat(2.6,bush,60)
def rock(x,z,i,j):
    r=rr.random(x.size);co=(H[j,i]>-2.5)&(H[j,i]<4.)
    p=np.where(co,.5,np.where(sl[j,i]>.7,.12,.008))
    ok=(~LKM[j,i])&(r<p)&(D2[j,i]>8.5)&(f[j,i]==0)
    return np.where(ok,6,255).astype(float),(.35+1.5*rr.random(x.size)**3)*np.where(co,1.5,1),rr.random(x.size)
scat(4.5,rock,220)
for (a,b),sp_,l0,ty_,sc0,sc1 in CF.avenue: # rows of trees right beside the road
    a=seg(a);b=seg(b)
    for sg in (-1,1):
        for i_ in np.arange(a,b if b>a else b+M,sp_/2):
            k_=int(i_)%M;l_=sg*(Ea[k_]+l0+rr.random()*1.2)
            if f'{flags[k_]}' in '14':continue
            inst.append(np.array([[R[k_,0]-T[k_,1]*l_,R[k_,1]+T[k_,0]*l_,ty_,sc0+(sc1-sc0)*rr.random(),rr.random(),rr.random()]]))
A=np.concatenate(inst);
o=np.zeros((len(A),8),np.uint8)
xi=np.round((A[:,0]+2048)*15.99).astype(np.uint16);zi=np.round((A[:,1]+2048)*15.99).astype(np.uint16)
cell=(zi//2048)*64+(xi//2048);od=np.lexsort((A[:,2],cell));
o[:,0]=xi&255;o[:,1]=xi>>8;o[:,2]=zi&255;o[:,3]=zi>>8;o[:,4]=A[:,2];o[:,5]=np.clip(A[:,3]*80,0,255);o[:,6]=A[:,4]*255;o[:,7]=A[:,5]*255
o=o[od];print('inst',len(o),np.bincount(o[:,4]))
dump('inst.bin.gz',o)
json.dump(dict(**({'E':E} if E and not MAP else {}),**(dict(M0=len(B0['flags']),ds0=B0['L']/B0['M'],map=MAP,e=np.round(Ea,2).tolist()) if MAP else {}),L=float(L),M=M,p=np.round(R,3).ravel().tolist(),flags=flags.tolist(),bridge=br,tunnel=tn,gaps=gp),open(out+'road.json','w'))
if 'plot' in sys.argv:
    import matplotlib;matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.colors import LightSource
    ls=LightSource(315,35)
    im=ls.shade(np.where(H<0,H*2,H),plt.cm.gist_earth,vert_exag=1.5,dx=C2,dy=C2,blend_mode='soft')
    fig=plt.figure(figsize=(13,13));ax=plt.axes([0,0,1,1]);ax.imshow(im,extent=(-2048,2048,2048,-2048));ax.contour(X2[::4,::4],Z2[::4,::4],H[::4,::4],[0],colors='cyan',linewidths=1)
    c=np.array(['r','w','k','k','c'])[flags];ax.scatter(R[:,0],R[:,1],c=c,s=2)
    for i in range(0,M,100): ax.text(R[i,0],R[i,1],str(i*2),color='y',fontsize=7)
    ax.set_xlim(-1300,1300);ax.set_ylim(1300,-1300);plt.savefig('/tmp/w.jpg',dpi=80)
    fig=plt.figure(figsize=(13,3));plt.plot(sa,R[:,2]);plt.plot(sa,map_coordinates(H0,[(R[:,1]+2048)/2-.5,(R[:,0]+2048)/2-.5],order=1));plt.savefig('/tmp/p.jpg',dpi=70)
    