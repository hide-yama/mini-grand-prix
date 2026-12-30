import numpy as np;from PIL import Image;from scipy.ndimage import distance_transform_edt
T='/root/dl/_dgreenheck_ez-tree/package/src/lib/assets/leaves/';O='../public/assets/tex/'
ims=[]
for k in('pine','oak','ash','aspen'):
    a=np.asarray(Image.open(T+k+'_color.png').convert('RGBA').resize((768,768),Image.LANCZOS)).astype(float)
    i=distance_transform_edt(a[...,3]<200,return_distances=False,return_indices=True)
    c=a[...,:3][i[0],i[1]];al=a[...,3];print(k,c[al>200].mean(0),(al>128).mean())
    ims.append(np.hstack([c,np.repeat(al[...,None],3,2)]))
Image.fromarray(np.vstack(ims).clip(0,255).astype(np.uint8)).save(O+'leaf.webp',quality=88,method=5)
