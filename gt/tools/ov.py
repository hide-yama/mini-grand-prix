# overlay the model on the photographs
import numpy as np;from numba import njit;from PIL import Image,ImageDraw
import glob
@njit(cache=True)
def ras(S,F,C,w,h):
    zb=np.full((h,w),1e9);im=np.full((h,w),-1)
    for i in range(len(F)):
        a,b,c=F[i];x0,y0,z0=S[a];x1,y1,z1=S[b];x2,y2,z2=S[c]
        if z0<.1 or z1<.1 or z2<.1:continue
        A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(A)<1e-12:continue
        for y in range(max(0,int(min(y0,y1,y2))),min(h-1,int(max(y0,y1,y2))+1)+1):
            for x in range(max(0,int(min(x0,x1,x2))),min(w-1,int(max(x0,x1,x2))+1)+1):
                px=x+.5;py=y+.5;u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/A;v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/A;t=1-u-v
                if u>=-1e-6 and v>=-1e-6 and t>=-1e-6:
                    z=u*z0+v*z1+t*z2
                    if z<zb[y,x]:zb[y,x]=z;im[y,x]=i
    return im
def cam(pos,at,fpx,pp):
    pos=np.array(pos,float);d=np.array(at,float)-pos;d/=np.linalg.norm(d);r=np.cross(d,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,d)
    return lambda P:np.stack([pp[0]+fpx*((P-pos)@r)/((P-pos)@d),pp[1]-fpx*((P-pos)@u)/((P-pos)@d),(P-pos)@d],1)
def fit(P3,p2,x0,pp=None): # pose+focal from landmarks
    from scipy.optimize import least_squares
    P3=np.array(P3,float);p2=np.array(p2,float)
    def un(v):return cam(v[:3],v[3:6],v[6],(v[7],v[8]))
    def e(v):q=un(v)(P3)[:,:2]-p2;return np.r_[q.ravel(),(v[7:9]-[320,240])*.02,(v[3:6]-x0[3:6])*2,(np.log(v[6]/x0[6]))*3]
    r=least_squares(e,x0,x_scale=[1,1,1,.3,.3,.3,300,50,50]);print('fit',np.round(r.x,2),'rms',np.sqrt((e(r.x)[:len(p2)*2]**2).mean()).round(2));return un(r.x)
def shade(P,F,col,proj,photo,out,k=2,mix=.5,wire=True):
    im=Image.open(photo).convert('RGB');w,h=im.size[0]*k,im.size[1]*k;im=np.asarray(im.resize((w,h),3)).astype(float);S=proj(P)*[k,k,1];i=ras(S,F,0,w,h)
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];L=np.array([.4,.8,-.45]);L=L/np.linalg.norm(L);s=.45+.55*np.abs(n@L);c=(np.array(col)[:]*s[:,None])
    m=i>=0;o=im.copy();o[m]=o[m]*(1-mix)+c[i[m]]*255*mix;full=np.full_like(im,235.);full[m]=c[i[m]]*255
    Image.fromarray(np.vstack([o,full]).clip(0,255).astype(np.uint8)).save(out,quality=88)
SIDE=lambda P:np.stack([322-1485*P[:,0]/(P[:,2]+9.8),114-1485*(P[:,1]-1.49)/(P[:,2]+9.8),P[:,2]+9.8],1)
