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
# --- road ---------------------------------------------------------------
P=[(-820,905,9),(-560,925,8),(-300,905,8),(-40,880,8),(200,890,9),(400,960,12),(580,1010,15),(760,960,19),(860,820,25),
 (850,650,33),(930,500,43),(1060,390,55),(1070,265,65),(960,225,73),(850,255,80),(750,225,87),(735,120,95),(840,55,103),(985,45,112),(1075,-30,120),(1040,-125,128),(920,-150,136),
 (800,-190,143),(720,-300,149),(600,-400,153),(430,-430,154),(270,-390,152),(110,-400,152),(-40,-480,154),(-220,-510,155),(-390,-450,152),(-560,-400,146),(-730,-400,139),
 (-880,-330,130),(-960,-190,120),(-1050,-70,109),(-1040,70,98),(-930,150,88),(-880,260,78),(-960,360,68),(-1080,430,58),(-1090,550,47),(-990,620,38),(-960,720,27),(-1010,820,17),(-960,890,11)]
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
R[:,0]=circ(R[:,0],3);R[:,1]=circ(R[:,1],3)
# gentle local undulation for life
R[:,2]+=1.1*np.sin(sa/L*2*np.pi*17)*smooth(0,1,np.abs(np.sin(sa/L*np.pi*3)))
# 2027/1: more corners and a wider road laid over that first shape
import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import stage_coast as CF
from bend import build
R_old=R;R,L,M,MAP,Ea,B0=build('coast',CF.bends,CF.E,CF.narrow);sa=np.arange(M)*L/M;J=lambda i:int(round(np.interp(i,MAP[0],MAP[1])))
T=np.roll(R,-1,0)-np.roll(R,1,0);T/=np.linalg.norm(T[:,:2],axis=1)[:,None]
hd=np.unwrap(np.arctan2(T[:,1],T[:,0]));k=(np.roll(hd,-1)-np.roll(hd,1));k=(k+np.pi)%(2*np.pi)-np.pi;k/=2*L/M
print('len',L,'M',M,'minR',1/np.abs(k).max(),'grade',np.abs(T[:,2]).max())
flags=np.array(B0['flags'],np.uint8)[np.clip(np.round(np.interp(np.arange(M),MAP[1],MAP[0])).astype(int),0,B0['M']-1)];br=tuple(J(i) for i in B0['bridge']);tn=tuple(J(i) for i in B0['tunnel'])
print('bridge',br,'tunnel',tn)
# --- base terrain ---------------------------------------------------------
wx=X+120*fbm(X,Z,1/700,4,11);wz=Z+120*fbm(X,Z,1/700,4,23)
coast=1010+120*np.sin(X/520+.6)+70*fbm(X,Z*0,1/300,4,5)
cx=np.interp(X.ravel(),[-2048,-1200,-800,0,300,580,900,1300,2048],[1180,1010,952,918,945,1046,1010,900,700]).reshape(X.shape)
coast=cx+35*fbm(X,Z,1/160,4,5)
inl=(coast-Z)
base=np.where(inl>0,5+34*smooth(0,260,inl)+.105*np.clip(inl-120,0,None),inl*.09)
m=ridge(wx,wz,1/900,6,3)
h=base+smooth(60,700,inl)*(m-.32)*290+smooth(0,200,inl)*12*fbm(X,Z,1/160,5,8)
h+=smooth(120,900,inl)*(ridge(wx,wz,1/380,5,55)-.35)*85
h+=smooth(900,2600,inl)*260*ridge(wx,wz,1/1300,5,40)
h=np.where(inl<0,np.minimum(h,inl*.1),h)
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
bl=np.where(isn>0,bl*np.clip(D/200,0,1),bl)
h=h*(1-bl)+(tgt+ (h-tgt)*.18 + 6*fbm(X,Z,1/90,4,77))*bl
h=np.where(inl<0,np.minimum(h,inl*.1+1),h)
# gorge under the bridge, hill above the tunnel
bm=R[(br[0]+br[1])//2];bt=T[(br[0]+br[1])//2]
al=(X-bm[0])*bt[0]+(Z-bm[1])*bt[1];ac=-(X-bm[0])*bt[1]+(Z-bm[1])*bt[0]
al2=al+35*np.sin(ac/130)+18*fbm(X,Z,1/80,3,91)
gorge=np.exp(-(al2/52)**2)*smooth(900,250,np.abs(ac-200))
h-=gorge*78*smooth(0,300,inl)
tm=R[(tn[0]+tn[1])//2]
h+=95*np.exp(-(((X-tm[0]-45)/125)**2+((Z-tm[1]+30)/105)**2)**1.3)
wet=np.zeros_like(h)
erode(h/C*1.0,1,1,wet)
hh=(h/C).copy();erode(hh,700000,3,wet);thermal(hh,14,.72);h=hh*C
np.savez('../work/base.npz',h=h,wet=wet,D=D,I=I)
# --- upsample to 2 m, carve the road ----------------------------------------
N2=2048;C2=W/N2
g2=(np.arange(N2)+.5)*C2-W/2;X2,Z2=np.meshgrid(g2,g2)
co=np.stack([(Z2+W/2)/C-.5,(X2+W/2)/C-.5])
H=map_coordinates(h,co,order=3,mode='nearest');WE=map_coordinates(np.log1p(wet),co,order=1,mode='nearest')
gy,gx=np.gradient(H,C2);sl=np.hypot(gx,gy)
H+=smooth(.35,1.0,sl)*(ridge(X2,Z2,1/38,4,60)-.4)*7+ .8*fbm(X2,Z2,1/22,4,61)*smooth(0,6,H)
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
wide=np.where((Z2>820)&(~cut),HW+15,wide)
flat=1-smooth(HW+3.0,wide,D2)
carve=np.where(f==0,flat,0)
H0=H.copy()
H=H*(1-carve)+(rh-.55)*carve
# tunnel portals: keep hill but never let bridge ground poke through deck
H=np.where((f==1)&(D2<14),np.minimum(H,rh-3.5+smooth(0,1,0)),H)
# sea bed
np.savez('../work/world.npz',H=H.astype(np.float32),WE=WE.astype(np.float32),D=D2.astype(np.float32),lat=lat.astype(np.float32),I=I2,R=R,T=T,k=k,flags=flags,L=L,sl=sl)
print('H',H.min(),H.max())

import gzip,struct,os
out='../public/assets/'
def dump(name,a):
    open(out+name,'wb').write(gzip.compress(a.tobytes(),9));print(name,os.path.getsize(out+name)//1024,'KB')
H=np.clip(H,-60,700)
u=np.round((H+64)/800*65535).astype(np.uint16)
d=np.diff(u.astype(np.int32),axis=1,prepend=0).astype(np.uint16)
dump('height.bin.gz',np.stack([d&255,d>>8]).astype(np.uint8))
gy,gx=np.gradient(H,C2);sl=np.hypot(gx,gy)
dens=smooth(-.5,.05,fbm(X2,Z2,1/260,4,101)+.35*fbm(X2,Z2,1/60,3,102))
s_of=np.interp(I2,MAP[1],MAP[0])*2.0
plate=smooth(4000,4200,s_of)*(1-smooth(5000,5150,s_of))*(1-smooth(120,300,D2))
dens*=1-.96*plate
coastal=1-smooth(3,14,H);dens*=1-coastal
dens*=1-smooth(1.0,1.5,sl)
dens*=smooth(7,16,D2)
dens*=smooth(0,1,H)
flow=np.clip((WE-2.2)/3,0,1)
occ=np.clip(.5+(gaussian_filter(H,1)-gaussian_filter(H,9))/14,0,1)
dist=np.clip(np.abs(lat)*0+D2,0,63.75)*4
q=lambda a:(np.clip(a,0,1)*255).astype(np.uint8)

dump('mask.bin.gz',np.stack([dist.astype(np.uint8)]+[q(gaussian_filter(m_,1.2))//4*4 for m_ in (dens,flow,occ)]))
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
    con=(n1*.7+n2*.35+(H[j,i]-90)/260)>.02
    ty=np.where(con,0,np.where(n2>.15,1,2)).astype(float)
    au=(rr.random(x.size)<.09)&(~con);ty=np.where(au,3,ty)
    sc=.72+.5*rr.random(x.size)+.12*n2
    ty=np.where((r<d)&(H[j,i]>3.5),ty,255);return ty,sc,rr.random(x.size)
scat(4.4,forest,55);scat(6.2,forest,420,55);scat(12,forest,1500,420)
def bush(x,z,i,j):
    r=rr.random(x.size);dd=D2[j,i];e=smooth(6.5,9,dd)*(1-smooth(16,60,dd)*.8)
    n=smooth(-.5,.3,noise(x[None]/18,z[None]/18,301)[0])
    ok=(r<e*n*(.25+.75*dens[j,i])*.9)&(H[j,i]>2.5)&(sl[j,i]<1.2)&(f[j,i]==0)&(plate[j,i]<.5)
    return np.where(ok,4+(rr.random(x.size)<.4),255).astype(float),.6+.7*rr.random(x.size),rr.random(x.size)
scat(2.6,bush,60)
def rock(x,z,i,j):
    r=rr.random(x.size);co=(H[j,i]>-2.5)&(H[j,i]<4.)
    p=np.where(co,.5,np.where(sl[j,i]>.7,.12,.008))
    ok=(r<p)&(D2[j,i]>8.5)&(f[j,i]==0)
    return np.where(ok,6,255).astype(float),(.35+1.5*rr.random(x.size)**3)*np.where(co,1.5,1),rr.random(x.size)
scat(4.5,rock,220)
A=np.concatenate(inst);
o=np.zeros((len(A),8),np.uint8)
xi=np.round((A[:,0]+2048)*15.99).astype(np.uint16);zi=np.round((A[:,1]+2048)*15.99).astype(np.uint16)
cell=(zi//2048)*64+(xi//2048);od=np.lexsort((A[:,2],cell));
o[:,0]=xi&255;o[:,1]=xi>>8;o[:,2]=zi&255;o[:,3]=zi>>8;o[:,4]=A[:,2];o[:,5]=np.clip(A[:,3]*80,0,255);o[:,6]=A[:,4]*255;o[:,7]=A[:,5]*255
o=o[od];print('inst',len(o),np.bincount(o[:,4]))
dump('inst.bin.gz',o)
json.dump(dict(M0=B0['M'],ds0=B0['L']/B0['M'],map=MAP,e=np.round(Ea,2).tolist(),L=float(L),M=M,p=np.round(R,3).ravel().tolist(),flags=flags.tolist(),bridge=br,tunnel=tn),open(out+'road.json','w'))
if 'plot' in sys.argv:
    import matplotlib;matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.colors import LightSource
    ls=LightSource(315,35)
    im=ls.shade(np.where(H<0,H*2,H),plt.cm.gist_earth,vert_exag=1.5,dx=C2,dy=C2,blend_mode='soft')
    fig=plt.figure(figsize=(13,13));ax=plt.axes([0,0,1,1]);ax.imshow(im,extent=(-2048,2048,2048,-2048));ax.contour(X2[::4,::4],Z2[::4,::4],H[::4,::4],[0],colors='cyan',linewidths=1)
    c=np.array(['r','w','k'])[flags];ax.scatter(R[:,0],R[:,1],c=c,s=2)
    for i in range(0,M,100): ax.text(R[i,0],R[i,1],str(i*2),color='y',fontsize=7)
    plt.savefig('/tmp/w.jpg',dpi=80)
    fig=plt.figure(figsize=(13,3));plt.plot(sa,R[:,2]);plt.plot(sa,map_coordinates(H0,[(R[:,1]+2048)/2-.5,(R[:,0]+2048)/2-.5],order=1));plt.savefig('/tmp/p.jpg',dpi=70)
    