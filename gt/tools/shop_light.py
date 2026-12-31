# lm_raw.npz -> denoise (Open Image Denoise that ships with bpy) -> shop_lm.webp ; python3 shop_light.py
import ctypes as C,numpy as np,sys,os
from PIL import Image
L='/usr/local/lib/python3.13/dist-packages/bpy/lib/';o=C.CDLL(L+'libOpenImageDenoise.so.2')
for f in('oidnNewDevice','oidnNewFilter','oidnNewSharedBuffer','oidnNewBuffer','oidnGetBufferData'):getattr(o,f).restype=C.c_void_p
p=C.c_void_p;z=np.load('/tmp/shop/lm_raw.npz')
def den(a):
    a=np.ascontiguousarray(a.astype('f4'));h,w=a.shape[:2];d=p(o.oidnNewDevice(0));o.oidnCommitDevice(d);f=p(o.oidnNewFilter(d,b'RT'));n=a.nbytes
    b=p(o.oidnNewBuffer(d,C.c_size_t(n)));q=o.oidnGetBufferData(b);C.memmove(q,a.ctypes.data,n)
    b2=p(o.oidnNewBuffer(d,C.c_size_t(n)))
    for nm,B in((b'color',b),(b'output',b2)):o.oidnSetFilterImage(f,nm,B,3,C.c_size_t(w),C.c_size_t(h),C.c_size_t(0),C.c_size_t(0),C.c_size_t(0))
    o.oidnSetFilterBool(f,b'hdr',C.c_bool(True));o.oidnCommitFilter(f);o.oidnExecuteFilter(f);m=C.c_char_p();o.oidnGetDeviceError(d,C.byref(m));print('oidn',m.value)
    r=np.empty_like(a);C.memmove(r.ctypes.data,o.oidnGetBufferData(b2),n);return r
A,B=[np.nan_to_num(z[k][...,:3].astype('f4')) for k in'ab'];print(A.mean(),np.percentile(A,[50,90,99,99.9]),B.mean(),np.percentile(B,[50,90,99,99.9]))
r=den(A)+den(B);MX=3.0;im=np.clip(np.sqrt(np.clip(r,0,MX)/MX),0,1)[::-1]
Image.fromarray((im*255+.5).astype('u1')).save('/tmp/shop/lm.webp',quality=88,method=6);Image.fromarray((im*255).astype('u1')).resize((1000,1000)).save('/tmp/shop/lm_s.jpg');print(os.path.getsize('/tmp/shop/lm.webp'))
