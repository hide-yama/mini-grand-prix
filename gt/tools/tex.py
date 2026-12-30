import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import os
E='/root/dl/aframe-enviropacks/package/asset/';T='/root/dl/_dgreenheck_ez-tree/package/src/'
O='../public/assets/tex/';os.makedirs(O,exist_ok=True)
S=1024
def L(p,s=S,m='RGB'): return np.asarray(Image.open(p).convert(m).resize((s,s),Image.LANCZOS)).astype(np.float32)/255
def save(n,a,q=90): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(O+n+'.webp',quality=q,method=5);print(n,os.path.getsize(O+n+'.webp')//1024)
def nh(n,h): # normal xy + height
    return np.dstack([n[...,0],n[...,1],h])
def nfromh(h,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    l=np.sqrt(gx*gx+gy*gy+1);return np.dstack([-gx/l*.5+.5,gy/l*.5+.5])
def norm01(h): a,b=np.percentile(h,[.5,99.5]);return np.clip((h-a)/(b-a),0,1)
def flat(a,s=140): # remove low-frequency shading so tiling hides
    m=gaussian_filter(a,(s,s,0),mode='wrap');return np.clip(a/m*a.mean((0,1)),0,1)
g=np.random.default_rng(3)
def vor(n,s,seed,jit=.9):
    r=np.random.default_rng(seed);c=int(np.sqrt(n));a,b=np.meshgrid(np.arange(c),np.arange(c))
    p=np.stack([(a+.5+jit*(r.random((c,c))-.5)).ravel()/c,(b+.5+jit*(r.random((c,c))-.5)).ravel()/c],1)%1*.999999
    t=cKDTree(p,boxsize=1.);y,x=np.mgrid[0:s,0:s]/s
    d,i=t.query(np.stack([x.ravel(),y.ravel()],1),k=2,workers=-1)
    return d[:,0].reshape(s,s)*c,d[:,1].reshape(s,s)*c,i[:,0].reshape(s,s)
def pn(s,f,seed,o=4):
    r=np.random.default_rng(seed);a=np.fft.fft2(r.normal(size=(s,s)));k=np.hypot(*np.meshgrid(np.fft.fftfreq(s)*s,np.fft.fftfreq(s)*s))
    b=np.real(np.fft.ifft2(a*np.exp(-((np.log2(np.maximum(k,.5))-np.log2(f))**2)/(2*(o/3)**2))/np.maximum(k,1)));return b/b.std()
# 0 meadow ground: moss/grass scan with extra blade detail
a=L(E+'aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg');gr=L(T+'app/public/grass.jpg')
a=flat(a,90);lum=gr.mean(2);lum=lum/gaussian_filter(lum,40,mode='wrap')
gg=np.array([.23,.27,.10])*(.72+.28*lum[...,None]*1.0)*1.0
m=np.clip(.55+.3*pn(S,7,5)[...,None],0.15,.95)
al=a*np.array([.75,.86,.75])*(1-m)+gg*(.55+.75*a.mean(2,keepdims=True)/a.mean())*m
h=norm01(lum+gaussian_filter(a.mean(2),1)*1.5)
save('g0a',al);save('g0n',nh(nfromh(h,1.6),h))
# 1 forest floor
p=E+'forrest_ground_03_2k_jpg/forrest_ground_03_';f=[x for x in os.listdir(E+'forrest_ground_03_2k_jpg')];print(f)
def scan(i,d,pre,dirn,disp=True,fl=120):
    fs=os.listdir(E+dirn);g_=lambda k:[E+dirn+'/'+x for x in fs if k in x]
    a=flat(L(g_('_diff')[0]),fl);n=L(g_('_nor')[0]) if g_('_nor') else None
    h=norm01(L(g_('_disp')[0],m='L')) if g_('_disp') else norm01(gaussian_filter(a.mean(2),1.2))
    if n is None:n=nfromh(h,2.5)
    save(f'g{i}a',a);save(f'g{i}n',nh(n,h));return a
scan(1,1,'','forrest_ground_03_2k_jpg');scan(2,1,'','rock_05_2k_jpg');scan(3,1,'','mossy_rock_2k_jpg');scan(4,1,'','sandstone_cracks_2k_jpg')
# 5 asphalt : 1.6 m tile, aggregate stones in binder
d1,d2,i=vor(150**2,S,1);e=d2-d1;r=np.random.default_rng(9)
nst=i.max()+1;tone=r.normal(0,1,nst);size=r.random(nst);kind=r.random(nst);hs=r.random(nst)
dome=np.clip(e*2.2,0,1)**.6*np.clip(1-d1*.55,0,1)
keep=(size>.16)[i]
h=np.where(keep,dome*(.55+.45*hs[i]),dome*.22)
d1b,d2b,ib=vor(330**2,S,2);h=np.maximum(h,np.clip((d2b-d1b)*2,0,1)*.36)
h=h+.05*pn(S,60,4)*.4;h=gaussian_filter(h,.7,mode='wrap')
base=np.array([.155,.152,.15]);st=np.array([.30,.295,.285])
warm=np.array([.36,.31,.255]);cool=np.array([.25,.27,.295])
sc=np.where((kind<.12)[i][...,None],warm,np.where((kind>.86)[i][...,None],cool,st))*(1+.22*tone[i][...,None])
mm=np.clip((h-.30)*2.4,0,1)[...,None]*np.where(keep,1,.35)[...,None]
al=base*(1-mm)+sc*mm;al=al*(1+.035*pn(S,5,6)[...,None])*(.72+.28*np.clip(h*2.2,0,1)[...,None])
h=norm01(h);save('g5a',al,92);save('g5n',nh(nfromh(h,2.0),h),92)
# 6 concrete (form-tied, weathered)
b=pn(S,4,20);c=pn(S,40,21);v=pn(S,200,22)
al=np.array([.50,.49,.465])*(1+.055*b[...,None]+.03*c[...,None]+.02*v[...,None])
d1,d2,i=vor(26**2,S,30);pit=np.clip((.09-d1)*14,0,1)*(np.random.default_rng(1).random(i.max()+1)[i]>.72)
al*=1-.55*pit[...,None];h=norm01(.5+.05*c+.05*v-1.2*pit);save('g6a',al);save('g6n',nh(nfromh(h,1.6),h))
for n,o in (('bark_brown_02_2k_jpg/bark_brown_02_','bark0'),):
    a=L(E+n+'diff_2k.jpg');nn=L(E+n+'nor_2k.jpg');save(o+'a',a);save(o+'n',nh(nn,L(E+n+'disp_2k.jpg',m='L')))
for k in('pine','birch'): save('bark_'+k,L(T+f'lib/assets/bark/{k}_color_1k.jpg',512))
# noise for shaders : 4 channel tiling
nz=np.dstack([norm01(pn(512,f,50+j,o)) for j,(f,o) in enumerate(((5,4),(14,4),(48,3),(110,3)))])
Image.fromarray((nz*255).astype(np.uint8),'RGBA').save(O+'noise.png')
